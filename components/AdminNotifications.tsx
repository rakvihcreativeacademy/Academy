'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  Clock,
  GraduationCap,
  IndianRupee,
  Mic,
  Phone,
  RefreshCw,
  Search,
} from 'lucide-react';
import Link from '@/components/SiteLink';
import type { AdminNotification } from '@/lib/admin-notifications';
import {
  isNotificationRead,
  markAllNotificationsRead,
  markNotificationRead,
  onNotificationsReadChange,
} from '@/lib/admin-notifications-storage';
import styles from './AdminNotifications.module.css';

type Filter = 'all' | 'unread' | 'payment' | 'admission';

const formatInr = (amount: number) => '₹' + Math.round(amount).toLocaleString('en-IN');

function formatWhen(iso: string) {
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isTodayIst(iso: string) {
  const ist = (t: number) => new Date(t + 5.5 * 36e5).toISOString().slice(0, 10);
  return ist(new Date(iso).getTime()) === ist(Date.now());
}

export default function AdminNotifications({
  initialItems,
  adminEmail,
}: {
  initialItems: AdminNotification[];
  adminEmail: string;
}) {
  const [items, setItems] = useState<AdminNotification[]>(initialItems);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    setVersion(v => v + 1);
    return onNotificationsReadChange(() => setVersion(v => v + 1));
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/notifications', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data?.ok && Array.isArray(data.items)) {
        setItems(data.items);
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refresh();
      }
    }, 25000);
    return () => window.clearInterval(id);
  }, []);

  const enriched = useMemo(() => {
    void version;
    return items.map(item => ({
      ...item,
      read: isNotificationRead(adminEmail, item.id, item.createdAt),
    }));
  }, [items, adminEmail, version]);

  const unreadCount = useMemo(() => enriched.filter(i => !i.read).length, [enriched]);
  const paymentItems = useMemo(() => enriched.filter(i => i.category === 'payment'), [enriched]);
  const admissionItems = useMemo(() => enriched.filter(i => i.category === 'admission'), [enriched]);
  const todayCount = useMemo(() => enriched.filter(i => isTodayIst(i.createdAt)).length, [enriched]);
  const paymentSumInr = useMemo(
    () => paymentItems.reduce((sum, i) => sum + (i.amountInr ?? 0), 0),
    [paymentItems],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter(i => {
      if (filter === 'unread' && i.read) return false;
      if (filter === 'payment' && i.category !== 'payment') return false;
      if (filter === 'admission' && i.category !== 'admission') return false;
      if (!q) return true;
      return [i.title, i.subtitle, i.personName, i.phone ?? '', i.email ?? '', i.reference ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [enriched, filter, query]);

  return (
    <main className="admin-overview">
      <header className="overview-heading">
        <div>
          <span className="overview-breadcrumb">WORKSPACE / NOTIFICATIONS</span>
          <h1>Notifications</h1>
          <p>Instant alerts whenever a student registers for admission or a payment is received.</p>
        </div>
        <span className={styles.liveNote}>
          <span className={styles.liveDot} aria-hidden="true" />
          Live · auto-checks every 25s
        </span>
      </header>

      <div className="overview-stats">
        <article>
          <div>
            <span>Unread alerts</span>
            <Bell size={17} />
          </div>
          <strong>{unreadCount}</strong>
          <p>New admissions &amp; payments</p>
        </article>
        <article>
          <div>
            <span>Payments received</span>
            <IndianRupee size={17} />
          </div>
          <strong>{paymentItems.length}</strong>
          <p>{paymentSumInr > 0 ? `${formatInr(paymentSumInr)} in recent alerts` : 'Verified Razorpay payments'}</p>
        </article>
        <article>
          <div>
            <span>Admissions &amp; bookings</span>
            <GraduationCap size={17} />
          </div>
          <strong>{admissionItems.length}</strong>
          <p>Course registrations &amp; enquiries</p>
        </article>
        <article>
          <div>
            <span>Today</span>
            <Clock size={17} />
          </div>
          <strong>{todayCount}</strong>
          <p>Received today (IST)</p>
        </article>
      </div>

      <section className="overview-content-panel adm-table-panel">
        <div className={styles.toolbar}>
          <div className={styles.tabs} role="group" aria-label="Filter notifications">
            <button
              type="button"
              className={`${styles.tab} ${filter === 'all' ? styles.tabOn : ''}`}
              onClick={() => setFilter('all')}
            >
              All <b>{enriched.length}</b>
            </button>
            <button
              type="button"
              className={`${styles.tab} ${filter === 'unread' ? styles.tabOn : ''}`}
              onClick={() => setFilter('unread')}
            >
              Unread <b>{unreadCount}</b>
            </button>
            <button
              type="button"
              className={`${styles.tab} ${filter === 'payment' ? styles.tabOn : ''}`}
              onClick={() => setFilter('payment')}
            >
              Payments Received <b>{paymentItems.length}</b>
            </button>
            <button
              type="button"
              className={`${styles.tab} ${filter === 'admission' ? styles.tabOn : ''}`}
              onClick={() => setFilter('admission')}
            >
              Admissions <b>{admissionItems.length}</b>
            </button>
          </div>

          <div className={styles.actions}>
            <label className={styles.search}>
              <Search size={14} />
              <input
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search name, payment ID…"
              />
            </label>
            <button
              type="button"
              className={styles.actionBtn}
              disabled={refreshing}
              onClick={refresh}
            >
              <RefreshCw size={14} className={refreshing ? 'pm-spin' : undefined} />
              {refreshing ? 'Checking…' : 'Refresh'}
            </button>
            <button
              type="button"
              className={styles.actionBtn}
              disabled={unreadCount === 0}
              onClick={() =>
                markAllNotificationsRead(
                  adminEmail,
                  enriched.map(i => i.id),
                )
              }
            >
              <CheckCheck size={14} />
              Mark all read
            </button>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className={styles.empty}>
            <Bell size={28} />
            <strong>
              {filter === 'unread' ? 'You are all caught up!' : 'No notifications match this filter.'}
            </strong>
            <p>New course admissions, enquiries, and verified payments will appear here automatically.</p>
          </div>
        ) : (
          <div className={styles.list}>
            {visible.map(item => {
              const isPayment = item.category === 'payment';
              const isPodcast = item.kind === 'podcast_payment' || item.kind === 'podcast_booking';
              const iconCls = isPayment
                ? styles.icon_payment
                : isPodcast
                  ? styles.icon_podcast
                  : styles.icon_admission;

              return (
                <article
                  key={item.id}
                  className={`${styles.card} ${!item.read ? styles.unread : ''}`}
                >
                  <span className={`${styles.icon} ${iconCls}`} aria-hidden="true">
                    {isPayment ? (
                      <IndianRupee size={19} />
                    ) : isPodcast ? (
                      <Mic size={19} />
                    ) : (
                      <GraduationCap size={19} />
                    )}
                  </span>

                  <div className={styles.body}>
                    <div className={styles.titleRow}>
                      {!item.read && <span className={styles.unreadDot} aria-label="Unread" />}
                      <strong>{item.title}</strong>
                      {item.amountInr ? (
                        <span className={styles.amountPill}>{formatInr(item.amountInr)}</span>
                      ) : null}
                    </div>
                    <p className={styles.subtitle}>{item.subtitle}</p>
                    <div className={styles.meta}>
                      <span>{formatWhen(item.createdAt)}</span>
                      {item.phone && (
                        <a href={`tel:${item.phone.replace(/\s+/g, '')}`}>
                          <Phone size={11} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 3 }} />
                          {item.phone}
                        </a>
                      )}
                      {item.email && <a href={`mailto:${item.email}`}>{item.email}</a>}
                      {item.reference && <span className={styles.mono}>{item.reference}</span>}
                    </div>
                  </div>

                  <div className={styles.right}>
                    {!item.read && (
                      <button
                        type="button"
                        className={styles.readBtn}
                        onClick={() => markNotificationRead(adminEmail, item.id)}
                      >
                        <Check size={13} /> Mark read
                      </button>
                    )}
                    <Link
                      href={item.href}
                      className={styles.openLink}
                      onClick={() => markNotificationRead(adminEmail, item.id)}
                    >
                      View <ArrowUpRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
