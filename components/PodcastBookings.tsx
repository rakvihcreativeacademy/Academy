'use client';

import { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Download, Mail, MessageCircle, Mic, Phone, Search, Trash2 } from 'lucide-react';
import { deletePodcastBooking, updatePodcastBooking } from '@/actions/podcast-bookings';
import { formatPackageInr } from '@/lib/podcast-studio';
import { whatsappLink } from '@/lib/site';
import styles from './WebsiteRegistrations.module.css';
import own from './PodcastBookings.module.css';

export type PodcastBooking = {
  id: string;
  package_id: string;
  package_name: string;
  package_price_inr: number;
  name: string;
  phone: string;
  email: string;
  applicant_role: string;
  show_name: string | null;
  recording_format: string;
  speakers_count: string;
  slot_duration: string;
  preferred_date: string;
  preferred_time: string;
  addons: string[];
  notes: string | null;
  status: 'new' | 'contacted' | 'confirmed' | 'completed' | 'cancelled';
  admin_notes: string | null;
  created_at: string;
};

const STATUSES = ['new', 'contacted', 'confirmed', 'completed', 'cancelled'] as const;
const fmt = (d: string) =>
  new Date(d).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
const fmtDate = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
const waNumber = (phone: string) => phone.replace(/\D/g, '').replace(/^(?!91)(\d{10})$/, '91$1');
const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export default function PodcastBookings({
  rows: initial,
  setupNeeded,
}: {
  rows: PodcastBooking[];
  setupNeeded: boolean;
}) {
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState('');
  const [view, setView] = useState<'all' | PodcastBooking['status']>('all');
  const [msg, setMsg] = useState('');
  const [pending, start] = useTransition();

  const counts = useMemo(
    () => ({
      all: rows.length,
      new: rows.filter(r => r.status === 'new').length,
      contacted: rows.filter(r => r.status === 'contacted').length,
      confirmed: rows.filter(r => r.status === 'confirmed').length,
      completed: rows.filter(r => r.status === 'completed').length,
      cancelled: rows.filter(r => r.status === 'cancelled').length,
    }),
    [rows],
  );

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter(r => {
      if (view !== 'all' && r.status !== view) return false;
      if (!s) return true;
      return [
        r.name,
        r.phone,
        r.email,
        r.package_name,
        r.applicant_role,
        r.show_name ?? '',
        r.recording_format,
        r.notes ?? '',
      ].some(v => v.toLowerCase().includes(s));
    });
  }, [rows, q, view]);

  const setStatus = (r: PodcastBooking, status: PodcastBooking['status']) =>
    start(async () => {
      const res = await updatePodcastBooking(r.id, { status });
      if (res.ok) {
        setRows(x => x.map(y => (y.id === r.id ? { ...y, status } : y)));
        toast.success('Booking status updated');
      } else {
        setMsg(res.error);
        toast.error(res.error);
      }
    });

  const saveAdminNotes = (r: PodcastBooking, admin_notes: string) => {
    if (admin_notes === (r.admin_notes ?? '')) return;
    start(async () => {
      const res = await updatePodcastBooking(r.id, { admin_notes });
      if (res.ok) {
        setRows(x => x.map(y => (y.id === r.id ? { ...y, admin_notes } : y)));
        toast.success('Internal notes saved');
      } else {
        setMsg(res.error);
        toast.error(res.error);
      }
    });
  };

  const remove = (r: PodcastBooking) => {
    if (!confirm(`Delete the podcast booking from ${r.name}?`)) return;
    start(async () => {
      const res = await deletePodcastBooking(r.id);
      if (res.ok) {
        setRows(x => x.filter(y => y.id !== r.id));
        toast.success('Booking deleted');
      } else {
        setMsg(res.error);
        toast.error(res.error);
      }
    });
  };

  function exportCsv() {
    const head = [
      'Submitted',
      'Status',
      'Package',
      'Price (INR)',
      'Name',
      'Phone',
      'Email',
      'Role',
      'Show / Brand',
      'Format',
      'Speakers',
      'Duration',
      'Preferred Date',
      'Preferred Time',
      'Preferences',
      'Visitor Notes',
      'Internal Notes',
    ];
    const body = shown.map(r =>
      [
        fmt(r.created_at),
        r.status,
        r.package_name,
        r.package_price_inr,
        r.name,
        r.phone,
        r.email,
        r.applicant_role,
        r.show_name,
        r.recording_format,
        r.speakers_count,
        r.slot_duration,
        r.preferred_date,
        r.preferred_time,
        r.addons.join('; '),
        r.notes,
        r.admin_notes,
      ]
        .map(csvCell)
        .join(','),
    );
    const blob = new Blob(['\ufeff' + [head.map(csvCell).join(','), ...body].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `rakvih-podcast-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <section className={styles.wrap} aria-labelledby="pb-title">
      <header className={styles.head}>
        <p className={styles.eyebrow}>PODCAST STUDIO</p>
        <h2 id="pb-title">Podcast studio bookings</h2>
        <p>Session requests submitted from the Podcast Studio page, separate from general website enquiries.</p>
      </header>

      {setupNeeded && (
        <p className={styles.error}>
          Run <code>supabase/011_podcast_bookings.sql</code> in the Supabase SQL editor, then reload.
        </p>
      )}
      {msg && (
        <p className={styles.error} role="alert">
          {msg}
        </p>
      )}

      <div className={styles.stats}>
        <article>
          <Mic size={20} />
          <b>{counts.all}</b>
          <span>Total bookings</span>
        </article>
        <article>
          <Mic size={20} />
          <b>{counts.new}</b>
          <span>New requests</span>
        </article>
        <article>
          <Mic size={20} />
          <b>{counts.confirmed}</b>
          <span>Confirmed slots</span>
        </article>
        <article>
          <Mic size={20} />
          <b>{counts.completed}</b>
          <span>Completed shoots</span>
        </article>
      </div>

      <div className={styles.panel}>
        <div className={styles.tools}>
          <label className={styles.search}>
            <Search size={16} />
            <input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search name, package, show, phone…"
            />
          </label>
          <div className={styles.filter} role="group" aria-label="Filter by status">
            {(['all', ...STATUSES] as const).map(k => (
              <button
                key={k}
                type="button"
                aria-pressed={view === k}
                className={view === k ? styles.on : undefined}
                onClick={() => setView(k)}
              >
                {k[0].toUpperCase() + k.slice(1)}
                <b>{counts[k]}</b>
              </button>
            ))}
          </div>
          <button type="button" className={own.exportBtn} onClick={exportCsv}>
            <Download size={15} /> Export CSV
          </button>
        </div>

        <div className={own.list}>
          {shown.map(r => (
            <article key={r.id} className={own.item}>
              <div className={own.top}>
                <span className={styles.av}>{r.name.slice(0, 1).toUpperCase()}</span>
                <div className={own.who}>
                  <b>{r.name}</b>
                  <small>
                    {fmt(r.created_at)} · {r.applicant_role}
                    {r.show_name ? ` · Show: ${r.show_name}` : ''}
                  </small>
                </div>
                <span className={own.pkgBadge}>
                  {r.package_name} · {formatPackageInr(r.package_price_inr)}
                </span>
                <select
                  value={r.status}
                  disabled={pending}
                  onChange={e => setStatus(r, e.target.value as PodcastBooking['status'])}
                  className={own[r.status]}
                  aria-label={`Status for ${r.name}`}
                >
                  {STATUSES.map(s => (
                    <option key={s} value={s}>
                      {s[0].toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <dl className={own.specs}>
                <div>
                  <dt>Preferred Date</dt>
                  <dd>{fmtDate(r.preferred_date)}</dd>
                </div>
                <div>
                  <dt>Time Window</dt>
                  <dd>{r.preferred_time}</dd>
                </div>
                <div>
                  <dt>Format &amp; Mics</dt>
                  <dd>
                    {r.recording_format} · {r.speakers_count}
                  </dd>
                </div>
                <div>
                  <dt>Duration</dt>
                  <dd>{r.slot_duration}</dd>
                </div>
              </dl>

              {r.addons.length > 0 && (
                <div className={own.addons} aria-label="Setup and deliverable preferences">
                  {r.addons.map(a => (
                    <span key={a}>{a}</span>
                  ))}
                </div>
              )}

              {r.notes && <p className={own.msg}>{r.notes}</p>}

              <label className={own.adminNotes}>
                Internal studio notes
                <textarea
                  defaultValue={r.admin_notes ?? ''}
                  maxLength={2000}
                  rows={2}
                  placeholder="e.g. Slot confirmed for Studio Room A, assigned technician…"
                  onBlur={e => saveAdminNotes(r, e.target.value)}
                />
              </label>

              <div className={own.links}>
                <a href={`tel:${r.phone.replace(/\s/g, '')}`}>
                  <Phone size={14} /> {r.phone}
                </a>
                <a href={`mailto:${r.email}`}>
                  <Mail size={14} /> {r.email}
                </a>
                <a
                  href={whatsappLink(
                    `Hello ${r.name}, thank you for booking the RAKVIH Digital Podcast Studio (${r.package_name} on ${fmtDate(r.preferred_date)}). `,
                    waNumber(r.phone),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={own.wa}
                >
                  <MessageCircle size={14} /> Reply on WhatsApp
                </a>
                <button
                  type="button"
                  className={own.del}
                  disabled={pending}
                  onClick={() => remove(r)}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </article>
          ))}
          {shown.length === 0 && (
            <p className={styles.empty}>
              {rows.length ? 'No podcast bookings match this filter.' : 'No podcast studio bookings yet.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
