'use client';
import DigitalWordmark from './DigitalWordmark';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  ChevronDown,
  CalendarDays,
  GraduationCap,
  House,
  LayoutGrid,
  LogIn,
  LogOut,
  MessageCircle,
  Mic,
  Briefcase,
  UserPlus,
  X,
} from 'lucide-react';
import Link from '@/components/SiteLink';
import StudentAuthDialog, { type StudentAuthMode } from './StudentAuthDialog';
import CoursesWelcome from './CoursesWelcome';
import { nav, site } from '@/lib/site';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;
// '/projects' (Student Work) is hidden from the header for now — the page itself still works. Remove it here to show it again.
const hiddenInHeader = new Set(['/about', '/projects']);
const headerNav = nav.filter(l => !hiddenInHeader.has(l.href));
const NAV_ICONS: Record<string, typeof House> = {
  '/': House,
  '/courses': GraduationCap,
  '/podcast-studio': Mic,
  '/upcoming': CalendarDays,
  '/careers': Briefcase,
  '/contact': MessageCircle,
};

const BOTTOM_PRIMARY = [
  { href: '/', label: 'Home', icon: House },
  { href: '/courses', label: 'Courses', icon: GraduationCap },
  { href: '/podcast-studio', label: 'Studio', icon: Mic },
  { href: '/upcoming', label: 'Upcoming', icon: CalendarDays },
];

const BOTTOM_MORE = [
  { href: '/careers', label: 'Careers', icon: Briefcase },
  { href: '/contact', label: 'Contact', icon: MessageCircle },
];

type LoggedInStudent = {
  email: string;
  name: string;
  initials: string;
};

function toStudent(user: { email?: string | null; user_metadata?: Record<string, unknown> } | null): LoggedInStudent | null {
  if (!user?.email) return null;
  const metaName =
    (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === 'string' && user.user_metadata.name.trim()) ||
    '';
  const fallbackName = user.email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const name = metaName || fallbackName || 'Student';
  const parts = name.split(/\s+/).filter(Boolean);
  const initials = (parts.length >= 2 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
  return { email: user.email, name, initials };
}

/** Masthead: brand · desktop glass nav capsule · Account / Apply · mobile Swiggy-style bottom navigation bar. */
export default function Masthead() {
  const router = useRouter();
  const [path, setPath] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const pathname = usePathname();
  const [authMode, setAuthMode] = useState<StudentAuthMode | null>(null);

  useEffect(() => {
    setAuthMode(null);
    setMoreOpen(false);
    setPath(pathname || window.location.pathname);
  }, [pathname]);

  const openAuth = (mode: StudentAuthMode) => {
    setMoreOpen(false);
    setAuthMode(mode);
  };

  // other components (e.g. the course gate) can open the popup: window.dispatchEvent(new CustomEvent('rk:open-auth', { detail: 'register' }))
  useEffect(() => {
    const onOpen = (e: Event) => openAuth((e as CustomEvent).detail === 'login' ? 'login' : 'register');
    window.addEventListener('rk:open-auth', onOpen);
    return () => window.removeEventListener('rk:open-auth', onOpen);
  }, []);

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [student, setStudent] = useState<LoggedInStudent | null>(null);

  // tell other popups (e.g. the course gate) when login/register is showing, so they stay out of the way
  const authShowing = Boolean(authMode && !student);
  useEffect(() => {
    document.documentElement.classList.toggle('rk-auth-open', authShowing);
    window.dispatchEvent(new CustomEvent('rk:auth-state', { detail: authShowing }));
  }, [authShowing]);

  // after a successful login / register, show the courses popup once.
  // The flag lives in sessionStorage so it survives the reload the course gate does on sign-in.
  const [welcome, setWelcome] = useState(false);
  const prevAuth = useRef(false);
  useEffect(() => {
    try {
      if (authShowing) sessionStorage.setItem('rk-courses-pop', 'pending');
      else if (prevAuth.current && !student) sessionStorage.removeItem('rk-courses-pop'); // closed without signing in
    } catch {}
    prevAuth.current = authShowing;
  }, [authShowing, student]);
  useEffect(() => {
    if (!student) return;
    try {
      if (sessionStorage.getItem('rk-courses-pop') === 'pending') { sessionStorage.removeItem('rk-courses-pop'); setWelcome(true); }
    } catch {}
  }, [student]);

  const [signingOut, setSigningOut] = useState(false);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const [glide, setGlide] = useState(false);
  const capsule = useRef<HTMLElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setPath(window.location.pathname); }, []);
  const active = (href: string) => href === '/' ? path === '/' : path === href || path.startsWith(href + '/');
  const moreActive = moreOpen || BOTTOM_MORE.some(item => active(item.href));

  // Detect signed-in student via Supabase auth (instant local session check, zero network delay) and stay synced across login/logout
  useEffect(() => {
    if (!configured) return;
    let activeFlag = true;
    const supabase = createClient();

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (activeFlag) setStudent(toStudent(session?.user ?? null));
    }).catch(() => {
      if (activeFlag) setStudent(null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (activeFlag) setStudent(toStudent(session?.user ?? null));
    });

    return () => {
      activeFlag = false;
      subscription.unsubscribe();
    };
  }, []);

  // Close user dropdown on outside click or Escape
  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [userMenuOpen]);

  // Close mobile More sheet on Escape or desktop resize
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 1240) setMoreOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [moreOpen]);

  const handleSignOut = async () => {
    if (!configured || signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setStudent(null);
      setUserMenuOpen(false);
      setMoreOpen(false);
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  // Sliding pill: sits under the current page, glides to whichever item is hovered (desktop).
  const place = (el: HTMLElement | null | undefined) => {
    if (!el || !capsule.current) { setPill(null); return; }
    const c = capsule.current.getBoundingClientRect(), r = el.getBoundingClientRect();
    setPill({ x: r.left - c.left, w: r.width });
  };
  const home = () => place(capsule.current?.querySelector<HTMLElement>('a[aria-current="page"]'));
  useIso(() => {
    home();
    const f = () => home();
    window.addEventListener('resize', f);
    document.fonts?.ready.then(f);
    const t = window.setTimeout(() => setGlide(true), 400);
    return () => { window.removeEventListener('resize', f); clearTimeout(t); };
  }, [path]);

  const firstName = student?.name.split(/\s+/)[0] || 'Student';

  return <>
    {welcome && student && <CoursesWelcome name={student.name.split(/\s+/)[0] || 'Student'} onClose={() => setWelcome(false)} />}
    {authMode && !student && <StudentAuthDialog mode={authMode} onChange={setAuthMode} onClose={() => setAuthMode(null)} />}
    <header className="pm-head">
      <Link href="/" className="pm-brand" aria-label={`${site.name} — home`}>
        <DigitalWordmark />
      </Link>
      <nav className="pm-nav" aria-label="Main" ref={capsule} onMouseLeave={home}>
        <span className={'pm-nav-pill' + (glide ? ' glide' : '')} aria-hidden="true" style={pill ? { transform: `translateX(${pill.x}px)`, width: pill.w, opacity: 1 } : { opacity: 0 }} />
        {headerNav.map(l => <Link key={l.href} href={l.href} className={(active(l.href) ? 'active ' : '') + (l.href === '/' ? 'home' : '')}
          aria-current={active(l.href) ? 'page' : undefined} onMouseEnter={e => place(e.currentTarget)} onFocus={e => place(e.currentTarget)}>
          {(() => { const Icon = NAV_ICONS[l.href]; return Icon ? <Icon size={14} strokeWidth={1.7} className="pm-nav-ico" aria-hidden="true" /> : null; })()}
          {l.label}
        </Link>)}
      </nav>
      <div className="pm-head-actions">
        {student ? (
          <div className="pm-user-wrap" ref={userMenuRef}>
            <button
              type="button"
              className={'pm-head-user' + (userMenuOpen ? ' open' : '')}
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              aria-label="Student account menu"
              onClick={() => setUserMenuOpen(v => !v)}
            >
              <span className="pm-user-av" aria-hidden="true">{student.initials}</span>
              <span className="pm-user-name">{firstName}</span>
              <ChevronDown size={14} className="pm-user-chev" aria-hidden="true" />
            </button>

            {userMenuOpen && (
              <div className="pm-user-drop" role="menu" aria-label="Student account details">
                <div className="pm-user-drop-head">
                  <span className="pm-user-av lg" aria-hidden="true">{student.initials}</span>
                  <div className="pm-user-meta">
                    <span className="pm-user-status"><i aria-hidden="true" /> Signed in</span>
                    <strong>{student.name}</strong>
                    <small>{student.email}</small>
                  </div>
                </div>

                <div className="pm-user-drop-foot">
                  <button
                    type="button"
                    role="menuitem"
                    className="pm-user-signout"
                    disabled={signingOut}
                    onClick={handleSignOut}
                  >
                    <LogOut size={15} />
                    <span>{signingOut ? 'Signing out…' : 'Sign Out'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <button type="button" className="pm-head-login" aria-haspopup="dialog" onClick={() => openAuth('login')}>
              <LogIn size={14} strokeWidth={2} /> <span>Login</span>
            </button>
            <button type="button" className="pm-mob-login" aria-haspopup="dialog" onClick={() => openAuth('login')}>
              <LogIn size={13} strokeWidth={2} /> <span>Login</span>
            </button>
          </>
        )}
        {!student && <button type="button" className="pm-btn sm" aria-haspopup="dialog" onClick={() => openAuth('register')}>Register <ArrowUpRight size={14} /></button>}
      </div>
    </header>

    {/* Mobile More Bottom Sheet (Careers, Contact, Account — clean icon + label only, no descriptions) */}
    {moreOpen && (
      <div
        className="pm-bnav-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="More navigation"
        onClick={e => { if (e.target === e.currentTarget) setMoreOpen(false); }}
      >
        <div className="pm-bnav-sheet">
          <div className="pm-bnav-sheet-head">
            <span className="pm-bnav-sheet-handle" aria-hidden="true" />
            <button type="button" className="pm-bnav-sheet-close" aria-label="Close" onClick={() => setMoreOpen(false)}>
              <X size={16} />
            </button>
          </div>
          <div className="pm-bnav-sheet-grid">
            {BOTTOM_MORE.map(({ href, label, icon: Icon }) => {
              const on = active(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={'pm-bnav-sheet-tile' + (on ? ' active' : '')}
                  aria-current={on ? 'page' : undefined}
                  onClick={() => setMoreOpen(false)}
                >
                  <span className="pm-bnav-sheet-ico" aria-hidden="true"><Icon size={19} strokeWidth={1.9} /></span>
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
          {student ? (
            <div className="pm-bnav-sheet-account">
              <div className="pm-bnav-sheet-user">
                <span className="pm-user-av" aria-hidden="true">{student.initials}</span>
                <div>
                  <strong>{student.name}</strong>
                  <small>{student.email}</small>
                </div>
              </div>
              <button type="button" className="pm-bnav-sheet-signout" disabled={signingOut} onClick={handleSignOut}>
                <LogOut size={15} /> {signingOut ? 'Signing out…' : 'Sign Out'}
              </button>
            </div>
          ) : (
            <div className="pm-bnav-sheet-auth">
              <button type="button" className="pm-bnav-auth-primary" onClick={() => openAuth('register')}>
                <UserPlus size={15} /> Register
              </button>
              <button type="button" className="pm-bnav-auth-ghost" onClick={() => openAuth('login')}>
                <LogIn size={15} /> Login
              </button>
            </div>
          )}
        </div>
      </div>
    )}

    {/* Swiggy-style Mobile Bottom Navigation Bar (≤ 1240px only, desktop untouched) */}
    <nav className="pm-bnav" aria-label="Mobile bottom navigation">
      {BOTTOM_PRIMARY.map(({ href, label, icon: Icon }) => {
        const on = !moreOpen && active(href);
        return (
          <Link
            key={href}
            href={href}
            className={'pm-bnav-item' + (on ? ' active' : '')}
            aria-current={on ? 'page' : undefined}
            onClick={() => setMoreOpen(false)}
          >
            <span className="pm-bnav-ico" aria-hidden="true">
              <Icon size={20} strokeWidth={on ? 2.2 : 1.8} />
            </span>
            <span className="pm-bnav-label">{label}</span>
          </Link>
        );
      })}
      <button
        type="button"
        className={'pm-bnav-item' + (moreActive ? ' active' : '')}
        aria-expanded={moreOpen}
        onClick={() => setMoreOpen(v => !v)}
      >
        <span className="pm-bnav-ico" aria-hidden="true">
          <LayoutGrid size={20} strokeWidth={moreActive ? 2.2 : 1.8} />
        </span>
        <span className="pm-bnav-label">More</span>
      </button>
    </nav>
  </>;
}
