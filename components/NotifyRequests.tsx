'use client';
import { useMemo, useState, useTransition } from 'react';
import { BellRing, MessageCircle, Phone, Search, Trash2 } from 'lucide-react';
import { deleteNotifyRequest, updateNotifyRequest } from '@/actions/notify';
import { useReadOnly } from '@/components/AdminReadOnly';
import { useAdminConfirm } from '@/components/AdminConfirm';
import { ExportButtons } from '@/components/AdminTableKit';
import { whatsappLink } from '@/lib/site';
import styles from './WebsiteRegistrations.module.css';

export type NotifyRequest = { id: string; course: string; name: string; phone: string; email: string | null; city: string | null; preferred_mode: string | null; status: 'new' | 'notified' | 'enrolled' | 'closed'; notes: string | null; created_at: string };
const STATUSES = ['new', 'notified', 'enrolled', 'closed'] as const;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const fmt = (d: string) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const wa = (p: string) => { const d = p.replace(/\D/g, ''); return d.length === 10 ? '91' + d : d; };

/** Admin list of "Notify me" requests from the Upcoming page. */
export default function NotifyRequests({ rows: initial, setupNeeded }: { rows: NotifyRequest[]; setupNeeded: boolean }) {
  const ro = useReadOnly();
  const confirmAction = useAdminConfirm();
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState('');
  const [course, setCourse] = useState('all');
  const [view, setView] = useState<'all' | NotifyRequest['status']>('all');
  const [msg, setMsg] = useState('');
  const [pending, start] = useTransition();
  const courses = useMemo(() => Array.from(new Set(rows.map(r => r.course))).sort(), [rows]);
  const counts = { all: rows.length, ...Object.fromEntries(STATUSES.map(s => [s, rows.filter(r => r.status === s).length])) } as Record<string, number>;
  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return rows.filter(r =>
    (view === 'all' || r.status === view) && (course === 'all' || r.course === course) &&
    (!s || [r.name, r.phone, r.email ?? '', r.city ?? '', r.course].some(v => v.toLowerCase().includes(s)))); }, [rows, q, view, course]);

  const setStatus = (r: NotifyRequest, status: NotifyRequest['status']) => start(async () => {
    const res = await updateNotifyRequest(r.id, { status });
    if (res.ok) setRows(x => x.map(y => y.id === r.id ? { ...y, status } : y)); else setMsg(res.error);
  });
  const remove = async (r: NotifyRequest) => {
    const ok = await confirmAction({
      title: 'Delete notify request?',
      message: `Are you sure you want to delete the notify request from ${r.name}?`,
      confirmLabel: 'Yes, Delete',
      tone: 'danger',
    });
    if (!ok) return;
    start(async () => {
      const res = await deleteNotifyRequest(r.id); if (res.ok) setRows(x => x.filter(y => y.id !== r.id)); else setMsg(res.error);
    });
  };

  return (
    <section className={styles.wrap} aria-labelledby="nr-title">
      <header className={styles.head}>
        <p className={styles.eyebrow}>UPCOMING COURSES</p>
        <h2 id="nr-title">Notify requests</h2>
        <p>People who tapped <b>Notify me</b> on an upcoming course. Contact them when admissions open.</p>
      </header>
      {setupNeeded && <p className={styles.error}>Run <code>supabase/016_course_notify_requests.sql</code> in the Supabase SQL editor, then reload.</p>}
      {msg && <p className={styles.error} role="alert">{msg}</p>}
      <div className={styles.stats}>
        <article><BellRing size={18} /><b>{rows.length}</b><span>Total requests</span></article>
        <article><BellRing size={18} /><b>{counts.new}</b><span>Not contacted yet</span></article>
        <article><BellRing size={18} /><b>{courses.length}</b><span>Courses requested</span></article>
        <article><BellRing size={18} /><b>{counts.enrolled}</b><span>Enrolled</span></article>
      </div>
      <div className={styles.panel}>
        <div className={styles.tools}>
          <div style={{ display: 'flex', flex: '1 1 420px', gap: 8, minWidth: 0 }}>
            <label className={styles.search} style={{ maxWidth: 'none' }}><Search size={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, phone, course" /></label>
            <select value={course} onChange={e => setCourse(e.target.value)} aria-label="Filter by course" style={{ flex: '0 1 220px', minWidth: 0, minHeight: 42, borderRadius: 12, background: '#0a0818', color: '#fff', border: '1px solid #8b5cff55', padding: '0 12px', font: 'inherit' }}>
              <option value="all">All courses</option>{courses.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className={styles.filter} role="group" aria-label="Filter by status">
            {(['all', ...STATUSES] as const).map(k => <button key={k} type="button" aria-pressed={view === k} className={view === k ? styles.on : undefined} onClick={() => setView(k)}>{cap(k)}<b>{counts[k]}</b></button>)}
          </div>
          <ExportButtons rows={shown} filename="rakvih-notify-requests" title="Notify Requests" cols={[
            { label: 'Requested', value: r => fmt(r.created_at) }, { label: 'Course', value: r => r.course }, { label: 'Name', value: r => r.name },
            { label: 'Phone', value: r => r.phone }, { label: 'Email', value: r => r.email }, { label: 'City', value: r => r.city }, { label: 'Status', value: r => r.status }]} />
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr><th>Name</th><th>Course</th><th>City</th><th>Requested</th><th>Status</th><th aria-label="Actions" /></tr></thead>
            <tbody>{shown.map(r => (
              <tr key={r.id}>
                <td><span className={styles.av}>{r.name.slice(0, 1).toUpperCase()}</span><span><b>{r.name}</b><small style={{ color: '#9aefff' }}>{r.phone}</small>{r.email && <small>{r.email}</small>}</span></td>
                <td>{r.course}</td>
                <td>{r.city || '—'}</td>
                <td>{fmt(r.created_at)}</td>
                <td><select value={r.status} disabled={ro || pending} onChange={e => setStatus(r, e.target.value as NotifyRequest['status'])} aria-label="Status" style={{ minHeight: 34, borderRadius: 10, background: '#0a0818', color: '#fff', border: '1px solid #8b5cff55', padding: '0 10px' }}>
                  {STATUSES.map(s => <option key={s} value={s}>{cap(s)}</option>)}</select></td>
                <td style={{ display: 'flex', gap: 6 }}>
                  <a href={`tel:${r.phone.replace(/\s/g, '')}`} title="Call" style={{ color: '#9aefff' }}><Phone size={16} /></a>
                  <a href={whatsappLink(`Hello ${r.name}, admissions for ${r.course} at RAKVIH Digital are now open!`, wa(r.phone))} target="_blank" rel="noopener noreferrer" title="WhatsApp" style={{ color: '#86efac' }}><MessageCircle size={16} /></a>
                  <button type="button" disabled={ro || pending} onClick={() => remove(r)} title="Delete" style={{ border: 0, background: 'none', color: '#ffb3c1', cursor: 'pointer' }}><Trash2 size={16} /></button>
                </td>
              </tr>))}</tbody>
          </table>
          {shown.length === 0 && <p className={styles.empty}>{rows.length ? 'No requests match this filter.' : 'No notify requests yet.'}</p>}
        </div>
      </div>
    </section>
  );
}
