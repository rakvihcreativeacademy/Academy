import { Activity, Briefcase, CreditCard, GraduationCap, Inbox, Mic, PlaySquare, ShieldCheck, Users, type LucideIcon, BellRing } from 'lucide-react';
import { canAccess, type AdminAccess, type AdminSection } from '@/lib/admin-access';
import { getPageContent } from '@/lib/cms/server';
import { isCourseEnabled, resolveCourseStatus } from '@/lib/cms/schema';
import { createServiceClient } from '@/lib/supabase/service';
import type { createAdminClient } from '@/lib/supabase/admin-server';
import styles from './DashboardReport.module.css';

type Db = Awaited<ReturnType<typeof createAdminClient>>;
type Stat = { label: string; value: number | string; tone?: 'ok' | 'warn' | 'info' };
type Seg = { label: string; value: number; kind: 'good' | 'warning' | 'critical' | 'c1' | 'c2' | 'c3' | 'neutral' };
type Card = { key: string; title: string; href: string; icon: LucideIcon; main: number | string; mainLabel: string; stats: Stat[];
  list?: { name: string; value: number }[]; daily?: { day: string; visitors: number }[]; split?: Seg[]; error?: boolean };

const istToday = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
const isToday = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 36e5).toISOString().slice(0, 10) === istToday();
const n = (v: number) => v.toLocaleString('en-IN');

/** Dashboard summary: one report card per admin section the signed-in admin can open. */
export default async function DashboardReport({ db, access }: { db: Db; access: AdminAccess }) {
  const can = (s: AdminSection | AdminSection[]) => canAccess(access, s);
  const jobs: Promise<Card | null>[] = [];

  // Visitors (owner, or sub-admins with Visitors access)
  if (can('visitors')) jobs.push((async () => {
    const { data, error } = await db.rpc('admin_site_stats');
    const s = (data ?? {}) as { active_now?: number; today?: number; week?: number; daily?: { day: string; visitors: number }[] };
    return { key: 'visitors', title: 'Visitors', href: '/admin/visitors', icon: Activity, main: n(s.active_now ?? 0), mainLabel: 'on the site now', error: Boolean(error),
      stats: [{ label: 'Today', value: n(s.today ?? 0), tone: 'info' }, { label: 'Last 7 days', value: n(s.week ?? 0) }], daily: s.daily ?? [] };
  })());

  // Courses + Course registrations share course_payments
  const payments = can(['courses', 'registrations', 'students'])
    ? db.from('course_payments').select('course_title, approval_status, status').limit(5000)
    : null;

  if (can('courses')) jobs.push((async () => {
    const [doc, pay] = await Promise.all([getPageContent('courses'), payments]);
    const items = doc.sections.flatMap(s => s.items).filter(isCourseEnabled);
    const live = items.filter(i => resolveCourseStatus(i) === 'live').length;
    const per = new Map<string, number>();
    for (const p of (pay?.data ?? []) as { course_title: string }[]) per.set(p.course_title, (per.get(p.course_title) ?? 0) + 1);
    return { key: 'courses', title: 'Courses', href: '/admin/content?page=courses', icon: GraduationCap, main: items.length, mainLabel: 'courses on the website',
      stats: [{ label: 'Live', value: live, tone: 'ok' }, { label: 'Upcoming', value: items.length - live }],
      list: items.map(i => ({ name: i.title, value: per.get(i.title) ?? 0 })).sort((a, b) => b.value - a.value) };
  })());

  if (can('registrations')) jobs.push((async () => {
    const pay = await payments;
    const rows = (pay?.data ?? []) as { approval_status: string | null; status: string }[];
    const approved = rows.filter(r => r.approval_status === 'approved').length;
    const rejected = rows.filter(r => r.approval_status === 'rejected').length;
    return { key: 'registrations', title: 'Course Registrations', href: '/admin/course-registrations', icon: CreditCard, main: rows.length, mainLabel: 'registrations', error: Boolean(pay?.error),
      stats: [{ label: 'Paid', value: rows.filter(r => r.status === 'paid').length }],
      split: [{ label: 'Approved', value: approved, kind: 'good' }, { label: 'Pending', value: rows.length - approved - rejected, kind: 'warning' }, { label: 'Rejected', value: rejected, kind: 'critical' }] };
  })());

  if (can('students')) jobs.push((async () => {
    let total = 0, today = 0, error = false;
    try {
      const service = createServiceClient();
      const { data: admins } = await service.from('admins').select('user_id');
      const adminIds = new Set((admins ?? []).map(a => a.user_id as string));
      for (let page = 1; page <= 20; page++) {
        const { data, error: e } = await service.auth.admin.listUsers({ page, perPage: 1000 });
        if (e) { error = true; break; }
        for (const u of data.users) { if (adminIds.has(u.id)) continue; total++; if (isToday(u.created_at)) today++; }
        if (data.users.length < 1000) break;
      }
    } catch { error = true; }
    return { key: 'students', title: 'Website Registrations', href: '/admin/students', icon: Users, main: today, mainLabel: 'registered today', error,
      stats: [{ label: 'Total registered', value: n(total), tone: 'info' }] };
  })());

  if (can('video-feeds')) jobs.push((async () => {
    const { data, error } = await db.from('video_feeds').select('enabled');
    const rows = (data ?? []) as { enabled: boolean }[];
    return { key: 'feeds', title: 'Video Feeds', href: '/admin/video-feeds', icon: PlaySquare, main: rows.length, mainLabel: 'video links', error: Boolean(error),
      stats: [],
      split: [{ label: 'Showing', value: rows.filter(r => r.enabled).length, kind: 'good' }, { label: 'Hidden', value: rows.filter(r => !r.enabled).length, kind: 'neutral' }] };
  })());

  if (can('podcast-studio')) jobs.push((async () => {
    const { data, error } = await db.from('podcast_bookings').select('status, payment_status');
    const rows = (data ?? []) as { status: string; payment_status: string | null }[];
    const approved = rows.filter(r => r.status === 'confirmed' || r.status === 'completed').length;
    const pending = rows.filter(r => r.status === 'new' || r.status === 'contacted').length;
    return { key: 'podcast', title: 'Podcast Bookings', href: '/admin/podcast-bookings', icon: Mic, main: rows.length, mainLabel: 'bookings received', error: Boolean(error),
      stats: [{ label: 'Paid', value: rows.filter(r => r.payment_status === 'paid').length }],
      split: [{ label: 'Approved', value: approved, kind: 'good' }, { label: 'Pending', value: pending, kind: 'warning' }, { label: 'Cancelled', value: rows.length - approved - pending, kind: 'critical' }] };
  })());

  if (can('careers')) jobs.push((async () => {
    const { data, error } = await db.from('career_enquiries').select('status');
    const rows = (data ?? []) as { status: string }[];
    return { key: 'careers', title: 'Career Enquiries', href: '/admin/career-enquiries', icon: Briefcase, main: rows.length, mainLabel: 'applications', error: Boolean(error),
      stats: [],
      split: [{ label: 'Contacted', value: rows.filter(r => r.status === 'contacted').length, kind: 'good' }, { label: 'New', value: rows.filter(r => r.status === 'new').length, kind: 'warning' }, { label: 'Closed', value: rows.filter(r => r.status === 'closed').length, kind: 'neutral' }] };
  })());

  if (can('enquiries')) jobs.push((async () => {
    const { data, error } = await db.from('enquiries').select('status');
    const rows = (data ?? []) as { status: string }[];
    return { key: 'enquiries', title: 'Enquiries', href: '/admin/enquiries', icon: Inbox, main: rows.length, mainLabel: 'enquiries', error: Boolean(error),
      stats: [],
      split: [{ label: 'Enrolled', value: rows.filter(r => r.status === 'enrolled').length, kind: 'good' }, { label: 'New', value: rows.filter(r => r.status === 'new').length, kind: 'warning' }, { label: 'Contacted', value: rows.filter(r => r.status === 'contacted').length, kind: 'critical' }, { label: 'Closed', value: rows.filter(r => r.status === 'closed').length, kind: 'neutral' }] };
  })());

  if (access.role === 'owner') jobs.push((async () => {
    const { data, error } = await db.from('admins').select('role, permissions, edit_permissions');
    const rows = (data ?? []) as { role: string; permissions?: string[]; edit_permissions?: string[] }[];
    const subs = rows.filter(r => r.role === 'sub_admin');
    return { key: 'team', title: 'Team & access', href: '/admin/team', icon: ShieldCheck, main: rows.length, mainLabel: 'people with access', error: Boolean(error),
      stats: [],
      split: (() => { const ro = subs.filter(s => (s.permissions?.length ?? 0) > 0 && (s.edit_permissions?.length ?? 0) === 0).length;
        return [{ label: 'Main admins', value: rows.length - subs.length, kind: 'good' as const }, { label: 'Sub-admins (edit)', value: subs.length - ro, kind: 'warning' as const }, { label: 'Sub-admins (view only)', value: ro, kind: 'critical' as const }]; })() };
  })());

  // Notify requests ("Notify me" on upcoming courses) — sits next to Team & access
  if (can('courses')) jobs.push((async () => {
    const { data, error } = await db.from('course_notify_requests').select('status, created_at').limit(5000);
    const rows = (data ?? []) as { status: string; created_at: string }[];
    return { key: 'notify', title: 'Notify Requests', href: '/admin/notify-requests', icon: BellRing, main: rows.length, mainLabel: 'people waiting', error: Boolean(error),
      stats: [{ label: 'Today', value: rows.filter(r => isToday(r.created_at)).length, tone: 'info' }],
      split: [{ label: 'New', value: rows.filter(r => r.status === 'new').length, kind: 'warning' }, { label: 'Notified', value: rows.filter(r => r.status === 'notified').length, kind: 'good' }, { label: 'Enrolled', value: rows.filter(r => r.status === 'enrolled').length, kind: 'critical' }, { label: 'Closed', value: rows.filter(r => r.status === 'closed').length, kind: 'neutral' }] };
  })());

  const all = (await Promise.all(jobs)).filter((c): c is Card => Boolean(c));
  // Courses first, Visitors last
  // Courses + Visitors side by side in the first row, then the rest
  const cards = [...all.filter(c => c.key === 'courses'), ...all.filter(c => c.key === 'visitors'), ...all.filter(c => c.key !== 'courses' && c.key !== 'visitors')];
  const printed = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <section className={styles.report} aria-labelledby="report-title">
      <header className={styles.head}>
        <div><h2 id="report-title">Today&rsquo;s report</h2><p>Live numbers from every section · {printed}</p></div>
      </header>
      <div className={styles.grid}>
        {cards.map(c => (
          <article key={c.key} className={`${styles.card} ${c.daily || c.list ? styles.wide : ''}`}>
            <a href={c.href} className={styles.cardTop}><span className={styles.ico}><c.icon size={18} /></span><h3>{c.title}</h3>{c.key === 'visitors' && <i className={styles.live} aria-label="live" />}<span className={styles.open}>Open ↗</span></a>
            {c.error ? <p className={styles.err}>Not set up yet — run the SQL setup.</p> : <>
              <div className={styles.main}><strong>{c.main}</strong><span>{c.mainLabel}</span></div>
              {c.stats.length > 0 && <ul className={styles.stats}>{c.stats.map(s => <li key={s.label} className={s.tone ? styles[s.tone] : undefined}><b>{s.value}</b><span>{s.label}</span></li>)}</ul>}
              {c.daily && c.daily.length > 0 && <DailyBars data={c.daily} />}
              {c.list && c.list.length > 0 && <CourseColumns rows={c.list} />}
              {c.split && <SegmentBar parts={c.split} />}
            </>}
          </article>
        ))}
      </div>
    </section>
  );
}

/* ── charts ─────────────────────────────────────────────── */
const ICON: Record<Seg['kind'], string> = { good: '✓', warning: '⏱', critical: '✕', c1: '', c2: '', c3: '', neutral: '' };

/** Tall segmented bar: one whole split into parts, legend with counts underneath. */
function SegmentBar({ parts }: { parts: Seg[] }) {
  const total = parts.reduce((t, p) => t + p.value, 0);
  return (
    <div className={styles.seg}>
      <div className={styles.segBar} role="img" aria-label={parts.map(p => `${p.label} ${p.value}`).join(', ')}>
        {total === 0 ? <span className={styles.segEmpty}>No data yet</span> : parts.filter(p => p.value > 0).map(p => {
          const pct = Math.round((p.value / total) * 100);
          return <span key={p.label} className={`${styles.segPart} ${styles['k_' + p.kind]}`} style={{ flexGrow: p.value }} tabIndex={0}>
            {pct >= 14 && <em>{pct}%</em>}<span className={styles.tip}><b>{p.label}</b>{p.value} · {pct}%</span>
          </span>;
        })}
      </div>
      <ul className={styles.legend}>
        {parts.map(p => <li key={p.label}><i className={styles['k_' + p.kind]}>{ICON[p.kind]}</i>{p.label}<b>{p.value}</b></li>)}
      </ul>
    </div>
  );
}

/** Ranked horizontal bars, one hue, largest first. */
function RankedBars({ rows, unit }: { rows: { name: string; value: number }[]; unit: string }) {
  const max = Math.max(1, ...rows.map(r => r.value));
  return (
    <ul className={styles.ranked}>
      {rows.map(r => (
        <li key={r.name} tabIndex={0}>
          <span className={styles.rName}>{r.name}</span>
          <span className={styles.rTrack}>{r.value > 0 && <span className={styles.rBar} style={{ width: `${(r.value / max) * 100}%` }} />}</span>
          <b>{r.value}</b>
          <span className={styles.tip}><b>{r.name}</b>{r.value} {unit}</span>
        </li>
      ))}
    </ul>
  );
}

/** 14-day visitor columns, today highlighted. */
function DailyBars({ data }: { data: { day: string; visitors: number }[] }) {
  const max = Math.max(1, ...data.map(d => d.visitors));
  const label = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return (
    <div className={styles.daily}>
      <div className={styles.dCols} role="img" aria-label={`Visitors per day, last ${data.length} days`}>
        {data.map((d, i) => {
          const last = i === data.length - 1;
          return <span key={d.day} className={styles.dCol} tabIndex={0}>
            <span className={`${styles.dBar} ${last ? styles.dToday : ''}`} style={{ height: `${Math.max(2, (d.visitors / max) * 100)}%` }} />
            <span className={styles.tip}><b>{last ? 'Today' : label(d.day)}</b>{d.visitors} visitors</span>
          </span>;
        })}
      </div>
      <div className={styles.dAxis}><span>{label(data[0].day)}</span><span>Today</span></div>
    </div>
  );
}

/** Vertical column chart: registrations per course (one hue, values on top). */
function CourseColumns({ rows }: { rows: { name: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map(r => r.value));
  const short = (t: string) => t.replace(/^Professional\s+/i, '').replace(/\s*&.*$/, '').replace(/ for .*$/i, '');
  const ticks = [max, Math.round(max / 2), 0];
  return (
    <div className={styles.cc}>
      <div className={styles.ccAxis}>{ticks.map((t, i) => <span key={i}>{t}</span>)}</div>
      <div className={styles.ccPlot}>
        <div className={styles.ccGrid}><i /><i /><i /></div>
        <div className={styles.ccCols} role="img" aria-label={rows.map(r => `${r.name}: ${r.value}`).join(', ')}>
          {rows.map(r => (
            <span key={r.name} className={styles.ccCol} tabIndex={0}>
              <em style={{ bottom: `calc(${(r.value / max) * 100}% + 4px)` }}>{r.value}</em>
              <span className={styles.ccBar} style={{ height: `${(r.value / max) * 100}%` }} />
              <span className={styles.tip}><b>{r.name}</b>{r.value} registered</span>
            </span>
          ))}
        </div>
        <div className={styles.ccLabels}>{rows.map(r => <span key={r.name} title={r.name}>{short(r.name)}</span>)}</div>
      </div>
    </div>
  );
}
