'use client';

import { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  IndianRupee,
  Mail,
  MessageCircle,
  Mic,
  Phone,
  RotateCcw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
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
  amount_paise?: number | null;
  currency?: string | null;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  payment_utr?: string | null;
  payment_method?: string | null;
  payment_proof_path?: string | null;
  payment_proof_name?: string | null;
  payment_status?: 'unpaid' | 'created' | 'paid' | 'failed' | 'refunded' | null;
  paid_at?: string | null;
  created_at: string;
};

type PayStatus = NonNullable<PodcastBooking['payment_status']>;
type PayFilter = 'all' | 'paid' | 'unpaid';

const STATUSES = ['new', 'contacted', 'confirmed', 'completed', 'cancelled'] as const;

const PAYMENT_META: Record<PayStatus, { badge: string; detail: string }> = {
  paid: { badge: 'Paid', detail: 'Paid via Razorpay' },
  created: { badge: 'Not Paid', detail: 'Checkout started · Not paid yet' },
  unpaid: { badge: 'Not Paid', detail: 'Awaiting payment' },
  failed: { badge: 'Failed', detail: 'Payment failed' },
  refunded: { badge: 'Refunded', detail: 'Payment refunded' },
};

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
  const [payFilter, setPayFilter] = useState<PayFilter>('all');
  const [copiedKey, setCopiedKey] = useState('');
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

  const paidRows = useMemo(() => rows.filter(r => r.payment_status === 'paid'), [rows]);
  const unpaidCount = useMemo(() => rows.filter(r => r.payment_status !== 'paid').length, [rows]);
  const totalCollectedInr = useMemo(
    () =>
      paidRows.reduce(
        (sum, r) => sum + (r.amount_paise ? Math.round(r.amount_paise / 100) : r.package_price_inr),
        0,
      ),
    [paidRows],
  );

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter(r => {
      if (view !== 'all' && r.status !== view) return false;
      if (payFilter === 'paid' && r.payment_status !== 'paid') return false;
      if (payFilter === 'unpaid' && r.payment_status === 'paid') return false;
      if (!s) return true;
      return [
        r.name,
        r.phone,
        r.email,
        r.package_name,
        r.applicant_role,
        r.show_name ?? '',
        r.recording_format,
        r.razorpay_order_id ?? '',
        r.razorpay_payment_id ?? '',
        r.notes ?? '',
      ].some(v => v.toLowerCase().includes(s));
    });
  }, [rows, q, view, payFilter]);

  const copyId = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success('Copied to clipboard');
      window.setTimeout(() => setCopiedKey(prev => (prev === key ? '' : prev)), 1800);
    } catch {
      toast.error('Could not copy');
    }
  };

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

  const setPaymentStatus = (r: PodcastBooking, payment_status: PayStatus) =>
    start(async () => {
      const res = await updatePodcastBooking(r.id, { payment_status });
      if (res.ok) {
        setRows(x =>
          x.map(y =>
            y.id === r.id
              ? {
                  ...y,
                  payment_status,
                  paid_at: payment_status === 'paid' ? y.paid_at || new Date().toISOString() : y.paid_at,
                }
              : y,
          ),
        );
        toast.success('Payment status updated');
      } else {
        setMsg(res.error);
        toast.error(res.error);
      }
    });

  const approveBooking = (r: PodcastBooking) =>
    start(async () => {
      const res = await updatePodcastBooking(r.id, { payment_status: 'paid', status: 'confirmed' });
      if (res.ok) {
        setRows(x =>
          x.map(y =>
            y.id === r.id
              ? {
                  ...y,
                  payment_status: 'paid',
                  status: 'confirmed',
                  paid_at: y.paid_at || new Date().toISOString(),
                }
              : y,
          ),
        );
        toast.success('Booking approved & marked Paid');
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
      'Booking Status',
      'Payment Status',
      'Paid At',
      'Package',
      'Amount (INR)',
      'Razorpay Order ID',
      'Razorpay Payment ID',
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
        r.payment_status ?? 'unpaid',
        r.paid_at ? fmt(r.paid_at) : '',
        r.package_name,
        r.amount_paise ? Math.round(r.amount_paise / 100) : r.package_price_inr,
        r.razorpay_order_id ?? '',
        r.razorpay_payment_id ?? '',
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
        <p>Track Razorpay payments, session slots, and booking approvals clearly in one place.</p>
      </header>

      {setupNeeded && (
        <p className={styles.error}>
          Run <code>supabase/011_podcast_bookings.sql</code> and <code>supabase/012_podcast_booking_payments.sql</code> in the Supabase SQL editor, then reload.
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
          <CheckCircle2 size={20} />
          <b>{paidRows.length}</b>
          <span>Paid bookings</span>
        </article>
        <article>
          <IndianRupee size={20} />
          <b>{formatPackageInr(totalCollectedInr)}</b>
          <span>Total collected</span>
        </article>
        <article>
          <Calendar size={20} />
          <b>{counts.confirmed}</b>
          <span>Confirmed slots</span>
        </article>
      </div>

      <div className={styles.panel}>
        <div className={own.toolbar}>
          <label className={styles.search}>
            <Search size={16} />
            <input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search name, package, Razorpay ID, phone…"
            />
          </label>

          <div className={own.payFilter} role="group" aria-label="Filter by payment status">
            <button
              type="button"
              aria-pressed={payFilter === 'all'}
              className={payFilter === 'all' ? own.payFilterOn : undefined}
              onClick={() => setPayFilter('all')}
            >
              All <b>{rows.length}</b>
            </button>
            <button
              type="button"
              aria-pressed={payFilter === 'paid'}
              className={payFilter === 'paid' ? own.payFilterPaidOn : undefined}
              onClick={() => setPayFilter('paid')}
            >
              Paid <b>{paidRows.length}</b>
            </button>
            <button
              type="button"
              aria-pressed={payFilter === 'unpaid'}
              className={payFilter === 'unpaid' ? own.payFilterUnpaidOn : undefined}
              onClick={() => setPayFilter('unpaid')}
            >
              Not Paid <b>{unpaidCount}</b>
            </button>
          </div>

          <button type="button" className={own.exportBtn} onClick={exportCsv}>
            <Download size={15} /> Export CSV
          </button>

          <div className={`${styles.filter} ${own.statusTabs}`} role="group" aria-label="Filter by booking status">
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
        </div>

        <div className={own.list}>
          {shown.map(r => {
            const pStatus = (r.payment_status ?? 'unpaid') as PayStatus;
            const isPaid = pStatus === 'paid';
            const isApproved = isPaid && (r.status === 'confirmed' || r.status === 'completed');
            const amountInr = r.amount_paise ? Math.round(r.amount_paise / 100) : r.package_price_inr;
            const payMeta = PAYMENT_META[pStatus];

            return (
              <article key={r.id} className={`${own.card} ${own[`card_${pStatus}`]}`}>
                {/* ── Row 1: Header with Person + Clear Payment & Booking Status Pills ── */}
                <div className={own.cardHead}>
                  <div className={own.person}>
                    <span className={styles.av}>{r.name.slice(0, 1).toUpperCase()}</span>
                    <div className={own.who}>
                      <div className={own.nameRow}>
                        <b>{r.name}</b>
                        <span className={own.roleTag}>{r.applicant_role}</span>
                      </div>
                      <small>
                        Booked {fmt(r.created_at)}
                        {r.show_name ? ` · Show: ${r.show_name}` : ''}
                      </small>
                    </div>
                  </div>

                  <div className={own.badges}>
                    <span className={`${own.payPill} ${own[`pay_${pStatus}`]}`}>
                      {isPaid ? (
                        <CheckCircle2 size={14} />
                      ) : pStatus === 'failed' ? (
                        <XCircle size={14} />
                      ) : pStatus === 'refunded' ? (
                        <RotateCcw size={14} />
                      ) : (
                        <Clock size={14} />
                      )}
                      <span>
                        {payMeta.badge} · {formatPackageInr(amountInr)}
                      </span>
                    </span>
                    <span className={`${own.statusPill} ${own[`st_${r.status}`]}`}>
                      {r.status[0].toUpperCase() + r.status.slice(1)}
                    </span>
                  </div>
                </div>

                {/* ── Row 2: Always-visible Payment Details Bar (even after approval) ── */}
                <div className={`${own.payStrip} ${own[`payStrip_${pStatus}`]}`}>
                  <div className={own.payCell}>
                    <span className={own.cellLabel}>Payment Status</span>
                    <strong className={own.payStateText}>
                      {isPaid ? (
                        <CheckCircle2 size={15} />
                      ) : pStatus === 'failed' ? (
                        <AlertCircle size={15} />
                      ) : (
                        <CreditCard size={15} />
                      )}
                      <span>{payMeta.detail}</span>
                    </strong>
                  </div>

                  <div className={own.payCell}>
                    <span className={own.cellLabel}>Amount &amp; Package</span>
                    <strong>
                      {formatPackageInr(amountInr)} · {r.package_name}
                    </strong>
                  </div>

                  <div className={own.payCell}>
                    <span className={own.cellLabel}>{isPaid ? 'Paid On' : 'Payment Time'}</span>
                    <strong>{r.paid_at ? fmt(r.paid_at) : isPaid ? 'Marked paid by admin' : 'Not paid yet'}</strong>
                  </div>

                  <div className={own.payCell}>
                    <span className={own.cellLabel}>Razorpay Payment / Order ID</span>
                    <div className={own.idStack}>
                      {r.razorpay_payment_id ? (
                        <button
                          type="button"
                          className={own.copyPill}
                          title="Copy Razorpay Payment ID"
                          onClick={() => copyId(r.razorpay_payment_id!, `${r.id}-pay`)}
                        >
                          <span className={own.mono}>{r.razorpay_payment_id}</span>
                          {copiedKey === `${r.id}-pay` ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      ) : (
                        <span className={own.mutedVal}>No payment ID yet</span>
                      )}
                      {r.razorpay_order_id && (
                        <button
                          type="button"
                          className={own.copySub}
                          title="Copy Razorpay Order ID"
                          onClick={() => copyId(r.razorpay_order_id!, `${r.id}-ord`)}
                        >
                          <span className={own.mono}>Order: {r.razorpay_order_id}</span>
                          {copiedKey === `${r.id}-ord` ? <Check size={11} /> : <Copy size={11} />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* ── Row 3: Session Schedule & Technical Setup Grid ── */}
                <dl className={own.specs}>
                  <div>
                    <dt>Preferred Date</dt>
                    <dd>{fmtDate(r.preferred_date)}</dd>
                  </div>
                  <div>
                    <dt>Time Slot</dt>
                    <dd>{r.preferred_time}</dd>
                  </div>
                  <div>
                    <dt>Duration</dt>
                    <dd>{r.slot_duration}</dd>
                  </div>
                  <div>
                    <dt>Format &amp; Speakers</dt>
                    <dd>
                      {r.recording_format} · {r.speakers_count}
                    </dd>
                  </div>
                </dl>

                {r.addons.length > 0 && (
                  <div className={own.addons} aria-label="Setup and deliverable preferences">
                    {r.addons.map(a => (
                      <span key={a}>{a}</span>
                    ))}
                  </div>
                )}

                {r.notes && (
                  <div className={own.visitorNote}>
                    <span className={own.cellLabel}>Customer Request / Notes</span>
                    <p>{r.notes}</p>
                  </div>
                )}

                <label className={own.adminNotes}>
                  <span>Internal studio notes</span>
                  <textarea
                    defaultValue={r.admin_notes ?? ''}
                    maxLength={2000}
                    rows={2}
                    placeholder="e.g. Slot confirmed for Studio Room A, assigned technician…"
                    onBlur={e => saveAdminNotes(r, e.target.value)}
                  />
                </label>

                {/* ── Row 4: Clean Aligned Footer (Contacts Left, Controls Right) ── */}
                <div className={own.footer}>
                  <div className={own.contactLinks}>
                    <a href={`tel:${r.phone.replace(/\s/g, '')}`} className={own.contactBtn}>
                      <Phone size={14} /> {r.phone}
                    </a>
                    <a href={`mailto:${r.email}`} className={own.contactBtn}>
                      <Mail size={14} /> {r.email}
                    </a>
                    <a
                      href={whatsappLink(
                        `Hello ${r.name}, thank you for booking the RAKVIH Digital Podcast Studio (${r.package_name} on ${fmtDate(r.preferred_date)}). `,
                        waNumber(r.phone),
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={own.waBtn}
                    >
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                  </div>

                  <div className={own.controls}>
                    <label className={own.controlField}>
                      <span>Payment</span>
                      <select
                        value={pStatus}
                        disabled={pending}
                        onChange={e => setPaymentStatus(r, e.target.value as PayStatus)}
                        className={`${own.select} ${own[`sel_${pStatus}`]}`}
                        aria-label={`Payment status for ${r.name}`}
                      >
                        <option value="paid">Paid</option>
                        <option value="created">Pending</option>
                        <option value="unpaid">Not Paid</option>
                        <option value="failed">Failed</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </label>

                    <label className={own.controlField}>
                      <span>Booking</span>
                      <select
                        value={r.status}
                        disabled={pending}
                        onChange={e => setStatus(r, e.target.value as PodcastBooking['status'])}
                        className={`${own.select} ${own[r.status]}`}
                        aria-label={`Booking status for ${r.name}`}
                      >
                        {STATUSES.map(s => (
                          <option key={s} value={s}>
                            {s[0].toUpperCase() + s.slice(1)}
                          </option>
                        ))}
                      </select>
                    </label>

                    {isApproved ? (
                      <span className={own.approvedTag}>
                        <CheckCircle2 size={14} /> Approved &amp; Paid
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={own.approveBtn}
                        disabled={pending}
                        onClick={() => approveBooking(r)}
                      >
                        <CheckCircle2 size={14} /> {isPaid ? 'Confirm Slot' : 'Approve & Mark Paid'}
                      </button>
                    )}

                    <button
                      type="button"
                      className={own.del}
                      disabled={pending}
                      onClick={() => remove(r)}
                      title="Delete booking"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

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
