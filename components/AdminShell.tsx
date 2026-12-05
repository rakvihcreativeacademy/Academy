'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  GraduationCap,
  Mic,
  Percent,
  Inbox,
  CreditCard,
  Users,
  PlaySquare,
  ExternalLink,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Activity,
  Bell,
  BellRing,
} from 'lucide-react';
import { toast } from 'sonner';
import Link from '@/components/SiteLink';
import { AdminConfirmProvider } from '@/components/AdminConfirm';
import { adminSignOut } from '@/actions/auth';
import { canAccess, type AdminAccess, type AdminSection } from '@/lib/admin-access';
import type { AdminNotification } from '@/lib/admin-notifications';
import {
  isNotificationRead,
  onNotificationsReadChange,
} from '@/lib/admin-notifications-storage';

/** Podcast Studio, Production and Student Work are hidden from the sidebar for now (their pages still exist). */
const nav: {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  section?: AdminSection | AdminSection[];
  owner?: boolean;
  isNotifications?: boolean;
}[] = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, section: 'dashboard' },
  {
    label: 'Notifications',
    href: '/admin/notifications',
    icon: Bell,
    section: ['registrations', 'podcast-studio', 'enquiries'],
    isNotifications: true,
  },
  { label: 'Visitors', href: '/admin/visitors', icon: Activity, section: 'visitors' },
  { label: 'Courses', href: '/admin/content?page=courses', icon: GraduationCap, section: 'courses' },
  { label: 'Notify Requests', href: '/admin/notify-requests', icon: BellRing, section: 'notify-requests' },
  { label: 'Course Registrations', href: '/admin/course-registrations', icon: CreditCard, section: 'registrations' },
  { label: 'Website Registrations', href: '/admin/students', icon: Users, section: 'students' },
  { label: 'Video Feeds', href: '/admin/video-feeds', icon: PlaySquare, section: 'video-feeds' },
  { label: 'Podcast Bookings', href: '/admin/podcast-bookings', icon: Mic, section: 'podcast-studio' },
  { label: 'Podcast Offers', href: '/admin/podcast-offers', icon: Percent, section: 'podcast-offers' },
  { label: 'Career Enquiries', href: '/admin/career-enquiries', icon: Inbox, section: 'careers' },
  { label: 'Enquiries', href: '/admin/enquiries', icon: Inbox, section: 'enquiries' },
  { label: 'Team & access', href: '/admin/team', icon: ShieldCheck, owner: true },
];

export default function AdminShell({
  children,
  email,
  access,
}: {
  children: React.ReactNode;
  email: string;
  access: AdminAccess;
}) {
  const items = nav.filter(i =>
    i.owner ? access.role === 'owner' : !i.section || canAccess(access, i.section),
  );
  const canSeeNotifs = items.some(i => i.isNotifications);

  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(pathname || '');
  const [notifItems, setNotifItems] = useState<AdminNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const knownIdsRef = useRef<Set<string> | null>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sync = () => {
      setCurrent(window.location.pathname + window.location.search);
      document.documentElement.classList.remove('adm-nav');
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [pathname]);

  // Recompute unread badge whenever items or localStorage read-state changes.
  useEffect(() => {
    const recompute = () => {
      const count = notifItems.filter(n => !isNotificationRead(email, n.id, n.createdAt)).length;
      setUnreadCount(count);
    };
    recompute();
    return onNotificationsReadChange(recompute);
  }, [notifItems, email]);

  // Live poll /api/admin/notifications every 25s for badge + real-time toast alerts.
  useEffect(() => {
    if (!canSeeNotifs) return;
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await fetch('/api/admin/notifications', { cache: 'no-store' });
        const data = await res.json();
        if (cancelled || !res.ok || !data?.ok || !Array.isArray(data.items)) return;

        const fetched = data.items as AdminNotification[];
        if (knownIdsRef.current === null) {
          knownIdsRef.current = new Set(fetched.map(x => x.id));
        } else {
          const fresh = fetched.filter(x => !knownIdsRef.current!.has(x.id));
          for (const n of fresh.slice(0, 3)) {
            knownIdsRef.current.add(n.id);
            const show = n.category === 'payment' ? toast.success : toast.info;
            show(n.title, {
              description: n.subtitle,
              duration: 7000,
              action: {
                label: 'View',
                onClick: () => {
                  window.location.assign(n.href);
                },
              },
            });
          }
          for (const x of fetched) knownIdsRef.current.add(x.id);
        }
        setNotifItems(fetched);
      } catch {
        // Silent background poll retry on next tick
      }
    };

    void poll();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void poll();
      }
    }, 25000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [canSeeNotifs]);

  // No loading screen between tabs: the current page stays put and a thin progress line runs until the next one arrives.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('adm-nav');
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest('a');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      root.classList.add('adm-nav');
    };
    const onShow = () => root.classList.remove('adm-nav');
    document.addEventListener('click', onClick);
    window.addEventListener('pageshow', onShow);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('pageshow', onShow);
    };
  }, []);

  useEffect(() => {
    const dialog = drawer.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const navigation = (
    <>
      <Link href="/admin" className="workspace-brand">
        <img
          className="wb-logo"
          src="/brand/rakvih-digital-neon.png"
          alt="RAKVIH Digital"
          width={1600}
          height={533}
        />
        <span className="wb-name">
          <small>{access.role === 'owner' ? 'Admin console' : 'Sub-admin'}</small>
        </span>
      </Link>
      <p className="workspace-nav-label">YOUR WORKSPACE</p>
      <nav aria-label="Admin navigation">
        {items.map(item => {
          const isActive = item.href.includes('?')
            ? current === item.href
            : pathname === item.href || current === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={isActive ? 'active' : ''}
              onClick={() => {
                setCurrent(item.href);
                setOpen(false);
              }}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
              {item.isNotifications && unreadCount > 0 && (
                <span className="wa-notif-badge" aria-label={`${unreadCount} unread notifications`}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="workspace-account">
        <Link href="/" target="_blank" rel="noopener noreferrer" className="wa-site">
          <span className="wa-dot" aria-hidden="true" />
          View live website
          <ExternalLink size={14} className="wa-ext" />
        </Link>
        <div className="wa-user">
          <span className="wa-avatar" aria-hidden="true">
            {(email || 'A').charAt(0).toUpperCase()}
          </span>
          <span className="wa-who">
            <b title={email}>{email || 'Administrator'}</b>
            <small>{access.role === 'owner' ? 'Owner' : 'Sub-admin'}</small>
          </span>
          <form action={adminSignOut}>
            <button className="wa-out" aria-label="Sign out" title="Sign out">
              <LogOut size={16} />
            </button>
          </form>
        </div>
      </div>
    </>
  );

  return (
    <AdminConfirmProvider>
      <div className="workspace">
        <div className="adm-progress" aria-hidden="true" />
        <aside className="workspace-sidebar">{navigation}</aside>
        <div className="workspace-mbar">
          <Link href="/admin" className="workspace-mlogo" aria-label="Admin dashboard">
            <img src="/brand/rakvih-digital-neon.png" alt="RAKVIH Digital" width={1439} height={360} />
          </Link>
          <button
            ref={trigger}
            className="workspace-menu"
            aria-label="Open admin navigation"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu size={19} />
            <span>Admin menu</span>
            {unreadCount > 0 && <span className="wa-notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </button>
        </div>
        <dialog
          ref={drawer}
          className="workspace-drawer"
          onCancel={() => setOpen(false)}
          onClose={() => {
            setOpen(false);
            trigger.current?.focus();
          }}
          onClick={e => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <button className="workspace-menu-close" aria-label="Close admin navigation" onClick={() => setOpen(false)}>
            <X size={21} />
          </button>
          {navigation}
        </dialog>
        <div className="workspace-content">{children}</div>
      </div>
    </AdminConfirmProvider>
  );
}
