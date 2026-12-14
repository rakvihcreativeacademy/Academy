'use client';
import { useReadOnly } from '@/components/AdminReadOnly';
import { useMemo, useState } from 'react';
import {
  CheckCircle2, CreditCard, IndianRupee, Search, Trash2, Save, Clock,
  AlertCircle, XCircle, RotateCcw, Eye, EyeOff, FileText,
  ShieldCheck, UserCheck, UserX, SlidersHorizontal, X, Phone, MessageCircle,
} from 'lucide-react';
import { formatAadhaar, formatInr, type CourseOffering, type CoursePayment } from '@/lib/payments';
import { whatsappLink } from '@/lib/site';
import { AdminModal, ExportButtons, type ExportColumn } from '@/components/AdminTableKit';
import { useAdminConfirm } from '@/components/AdminConfirm';
import {
  saveCourseOffering,
  updateCoursePayment,
  deleteCoursePayment,
  getAadhaarSignedUrl,
  approveCourseRegistration,
  rejectCourseRegistration,
} from '@/actions/payments';

type ApprovalFilter = 'all' | 'pending' | 'approved' | 'rejected';
type PaymentFilter = 'all' | CoursePayment['status'];

const PAYMENT_META: Record<CoursePayment['status'], { label: string; cls: string }> = {
  paid: { label: 'Payment Done', cls: 'green' },
  created: { label: 'Not Paid', cls: 'amber' },
  failed: { label: 'Failed', cls: 'red' },
  refunded: { label: 'Refunded', cls: 'muted' },
};

const APPROVAL_META: Record<CoursePayment['approval_status'], { label: string; cls: string }> = {
  pending: { label: 'Pending Review', cls: 'amber' },
  approved: { label: 'Approved', cls: 'green' },
  rejected: { label: 'Rejected', cls: 'red' },
};

const waNumber = (phone: string) => phone.replace(/\D/g, '').replace(/^(?!91)(\d{10})$/, '91$1');

/** Fee & on/off settings for one payable course (collapsible). */
function OfferingSettings({ initialOffering }: { initialOffering: CourseOffering }) {
  const ro = useReadOnly();
  const confirmAction = useAdminConfirm();
  const [priceInr, setPriceInr] = useState(String(initialOffering.price_inr));
  const [mrpInr, setMrpInr] = useState(initialOffering.mrp_inr ? String(initialOffering.mrp_inr) : '');
  const [batchLabel, setBatchLabel] = useState(initialOffering.batch_label);
  const [durationLabel, setDurationLabel] = useState(initialOffering.duration_label);
  const [isLive, setIsLive] = useState(initialOffering.is_live);
  const [enrollmentsEnabled, setEnrollmentsEnabled] = useState(initialOffering.enrollments_enabled);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const onSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: 'Save course fee settings?',
      message: `Are you sure you want to update the ${initialOffering.title} fee to ${formatInr(Number(priceInr) || initialOffering.price_inr)} and save these registration settings?`,
      confirmLabel: 'Yes, Save Settings',
      tone: 'primary',
    });
    if (!ok) return;
    setSavingSettings(true);
    setSettingsMsg(null);
    const res = await saveCourseOffering(initialOffering.slug, {
      price_inr: Number(priceInr),
      mrp_inr: mrpInr.trim() ? Number(mrpInr) : null,
      batch_label: batchLabel,
      duration_label: durationLabel,
      is_live: isLive,
      enrollments_enabled: enrollmentsEnabled,
    });
    setSavingSettings(false);
    setSettingsMsg(res.ok ? { ok: true, text: 'Fee & registration settings saved.' } : { ok: false, text: res.error });
  };

  const on = isLive && enrollmentsEnabled;
  return (
    <details className="cms-block adm-fee-collapse">
      <summary>
        <span className="adm-fee-summary">
          <SlidersHorizontal size={15} />
          <span>{initialOffering.title} — <strong>{formatInr(Number(priceInr) || initialOffering.price_inr)}</strong></span>
          <span className={'adm-badge ' + (on ? 'green' : 'amber')}>
            {on ? 'Enrollment On' : 'Paused'}
          </span>
        </span>
      </summary>
      <form onSubmit={onSaveSettings} className="adm-fee-form">
        <div className="adm-fee-grid">
          <label>
            Course fee (INR)
            <input type="number" min={1} max={500000} required value={priceInr} onChange={e => setPriceInr(e.target.value)} />
          </label>
          <label>
            MRP, shown crossed out (INR)
            <input type="number" min={0} max={1000000} placeholder="Empty = no discount" value={mrpInr} onChange={e => setMrpInr(e.target.value)} />
          </label>
          <label>
            Batch label
            <input type="text" maxLength={120} value={batchLabel} onChange={e => setBatchLabel(e.target.value)} />
          </label>
          <label>
            Duration / format label
            <input type="text" maxLength={120} value={durationLabel} onChange={e => setDurationLabel(e.target.value)} />
          </label>
        </div>
        <div className="adm-fee-foot">
          <label className="cms-checkbox"><input type="checkbox" checked={isLive} onChange={e => setIsLive(e.target.checked)} />Course is Live</label>
          <label className="cms-checkbox"><input type="checkbox" checked={enrollmentsEnabled} onChange={e => setEnrollmentsEnabled(e.target.checked)} />Enable online enrollment</label>
          <button type="submit" className="button small" disabled={ro || savingSettings} style={{ marginLeft: 'auto' }}>
            <Save size={14} /> {savingSettings ? 'Saving…' : 'Save settings'}
          </button>
        </div>
        {settingsMsg && <p className={settingsMsg.ok ? 'adm-msg ok' : 'adm-msg err'}>{settingsMsg.text}</p>}
      </form>
    </details>
  );
}

export default function AdminPayments({
  initialOfferings,
  initialPayments,
  setupNeeded,
}: {
  initialOfferings: CourseOffering[];
  initialPayments: CoursePayment[];
  setupNeeded: boolean;
}) {
  const ro = useReadOnly();
  const confirmAction = useAdminConfirm();
  const liveOfferings = initialOfferings.filter(o => o.is_live && o.enrollments_enabled);

  const [payments, setPayments] = useState<CoursePayment[]>(initialPayments);
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>(
    Object.fromEntries(initialPayments.map(p => [p.id, p.notes ?? ''])),
  );
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const paidPayments = useMemo(() => payments.filter(p => p.status === 'paid'), [payments]);
  const pendingApprovalCount = useMemo(() => payments.filter(p => (p.approval_status ?? 'pending') === 'pending').length, [payments]);
  const approvedCount = useMemo(() => payments.filter(p => p.approval_status === 'approved').length, [payments]);
  const rejectedCount = useMemo(() => payments.filter(p => p.approval_status === 'rejected').length, [payments]);
  const totalRevenueInr = useMemo(() => Math.round(paidPayments.reduce((sum, p) => sum + p.amount_paise, 0) / 100), [paidPayments]);
  const modesList = useMemo(
    () => Array.from(new Set(payments.map(p => p.learning_mode).filter((v): v is string => Boolean(v)))),
    [payments],
  );

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => {
    return payments.filter(p => {
      const app = p.approval_status ?? 'pending';
      if (approvalFilter !== 'all' && app !== approvalFilter) return false;
      if (paymentFilter !== 'all' && p.status !== paymentFilter) return false;
      if (modeFilter !== 'all' && (p.learning_mode || '') !== modeFilter) return false;
      if (!q) return true;
      return [
        p.student_name, p.student_email, p.student_phone, p.city ?? '', p.aadhaar_number ?? '',
        p.razorpay_order_id ?? '', p.payment_utr ?? '', p.razorpay_payment_id ?? '', p.learning_mode ?? '', p.course_title,
      ].join(' ').toLowerCase().includes(q);
    });
  }, [payments, approvalFilter, paymentFilter, modeFilter, q]);

  const hasFilters = Boolean(q || approvalFilter !== 'all' || paymentFilter !== 'all' || modeFilter !== 'all');
  const resetFilters = () => {
    setApprovalFilter('all');
    setPaymentFilter('all');
    setModeFilter('all');
    setQuery('');
  };

  const onStatusChange = async (id: string, status: CoursePayment['status']) => {
    setBusyId(id);
    const res = await updateCoursePayment(id, { status });
    setBusyId(null);
    if (res.ok) setPayments(prev => prev.map(p => (p.id === id ? { ...p, status } : p)));
  };

  const onSaveNotes = async (id: string) => {
    setBusyId(id);
    const notes = notesDraft[id] ?? '';
    const res = await updateCoursePayment(id, { notes });
    setBusyId(null);
    if (res.ok) {
      setPayments(prev => prev.map(p => (p.id === id ? { ...p, notes } : p)));
      setFeedback(prev => ({ ...prev, [id]: { ok: true, text: 'Admin note saved.' } }));
    }
  };

  const onViewAadhaar = async (id: string, docPath: string) => {
    setBusyId(id);
    const res = await getAadhaarSignedUrl(docPath);
    setBusyId(null);
    if (res.ok) {
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } else {
      setFeedback(prev => ({ ...prev, [id]: { ok: false, text: res.error } }));
    }
  };



  const onApprove = async (p: CoursePayment) => {
    const ok = await confirmAction({
      title: 'Approve registration?',
      message: `Are you sure you want to approve ${p.student_name}'s registration and mark payment as done?`,
      confirmLabel: 'Yes, Approve',
      tone: 'primary',
    });
    if (!ok) return;
    setBusyId(p.id);
    const res = await approveCourseRegistration(p.id, notesDraft[p.id]);
    setBusyId(null);
    if (!res.ok) {
      setFeedback(prev => ({ ...prev, [p.id]: { ok: false, text: res.error } }));
      return;
    }
    setPayments(prev => prev.map(item => (
      item.id === p.id
        ? { ...item, status: 'paid', approval_status: 'approved', approved_at: new Date().toISOString() }
        : item
    )));
    setFeedback(prev => ({
      ...prev,
      [p.id]: {
        ok: true,
        text: `Approved & marked Payment Done for ${p.student_name}. You can now call or WhatsApp them directly.`,
      },
    }));
  };

  const onReject = async (id: string) => {
    const ok = await confirmAction({
      title: 'Reject registration?',
      message: 'Are you sure you want to mark this course registration as Rejected?',
      confirmLabel: 'Yes, Reject',
      tone: 'danger',
    });
    if (!ok) return;
    setBusyId(id);
    const res = await rejectCourseRegistration(id, notesDraft[id]);
    setBusyId(null);
    if (res.ok) {
      setPayments(prev => prev.map(p => (p.id === id ? { ...p, approval_status: 'rejected' } : p)));
      setFeedback(prev => ({ ...prev, [id]: { ok: true, text: 'Application marked as rejected.' } }));
    } else {
      setFeedback(prev => ({ ...prev, [id]: { ok: false, text: res.error } }));
    }
  };

  const onDelete = async (id: string) => {
    const ok = await confirmAction({
      title: 'Delete registration?',
      message: 'Are you sure you want to delete this registration record permanently? This cannot be undone.',
      confirmLabel: 'Yes, Delete',
      tone: 'danger',
    });
    if (!ok) return;
    setBusyId(id);
    const res = await deleteCoursePayment(id);
    setBusyId(null);
    if (res.ok) setPayments(prev => prev.filter(p => p.id !== id));
  };

  /** Full registration card, shown inside the View popup. */
  const renderReg = (p: CoursePayment) => {
            const payMeta = PAYMENT_META[p.status];
            const appStatus = p.approval_status ?? 'pending';
            const appMeta = APPROVAL_META[appStatus];
            const open = true; // always expanded inside the View popup
            const fb = feedback[p.id];

            return <article key={p.id} className={'adm-reg-row' + (open ? ' open' : '')}>
              <div className="adm-reg-head">
                <div className="adm-reg-main">
                  <div className="adm-reg-title">
                    <strong>{p.student_name}</strong>
                    <span className={'adm-badge ' + payMeta.cls}>
                      {p.status === 'paid' ? <CheckCircle2 size={12} /> : p.status === 'failed' ? <XCircle size={12} /> : p.status === 'refunded' ? <RotateCcw size={12} /> : <Clock size={12} />}
                      {payMeta.label}
                    </span>
                    <span className={'adm-badge ' + appMeta.cls}>
                      {appStatus === 'approved' ? <UserCheck size={12} /> : appStatus === 'rejected' ? <UserX size={12} /> : <ShieldCheck size={12} />}
                      {appMeta.label}
                    </span>
                  </div>
                  <div className="adm-reg-sub">
                    <span>{p.student_email}</span>
                    <span>{p.student_phone}</span>
                    <span>{p.learning_mode || 'Standard batch'}</span>
                    <span>{new Date(p.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>

                <div className="adm-reg-actions">
                  <strong className="adm-reg-fee">{formatInr(Math.round(p.amount_paise / 100))}</strong>
                  <button type="button" className="act danger" aria-label="Delete record" disabled={ro || busyId === p.id} onClick={() => onDelete(p.id)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {open && (
                <div className="adm-reg-detail">
                  <dl className="adm-detail-grid">
                    <div><dt>Date of birth / Gender</dt><dd>{p.date_of_birth || '—'} · {p.gender || '—'}</dd></div>
                    <div><dt>Address</dt><dd>{[p.address, p.city, p.state, p.pincode].filter(Boolean).join(', ') || '—'}</dd></div>
                    <div><dt>Education / Role</dt><dd>{p.education || '—'} · {p.occupation || '—'}</dd></div>
                    <div><dt>Editing experience</dt><dd>{p.experience_level || '—'}</dd></div>
                    <div><dt>Alt phone</dt><dd>{p.emergency_contact_phone || '—'}</dd></div>
                    <div><dt>Razorpay Payment ID</dt><dd className="mono">{p.razorpay_payment_id || 'Pending'}{p.razorpay_order_id ? ` (${p.razorpay_order_id})` : ''}</dd></div>
                    {p.goals && <div className="full"><dt>Creative goals</dt><dd>{p.goals}</dd></div>}
                  </dl>

                  <div className="adm-kyc-box">
                    <div>
                      <small>Aadhaar KYC</small>
                      <strong>{formatAadhaar(p.aadhaar_number)}</strong>
                      {p.aadhaar_doc_name && <span className="adm-kyc-file">({p.aadhaar_doc_name})</span>}
                    </div>
                    {p.aadhaar_doc_path ? (
                      <button type="button" className="button secondary small" disabled={busyId === p.id || false} onClick={() => onViewAadhaar(p.id, p.aadhaar_doc_path!)}>
                        <FileText size={14} /> View Aadhaar Card
                      </button>
                    ) : (
                      <small>No Aadhaar file uploaded</small>
                    )}
                  </div>

                  <div className="adm-approve-box">
                    <div className="adm-approve-head">
                      <strong><ShieldCheck size={15} /> {appStatus === 'approved' ? 'Registration Approved' : 'Approve Registration'}</strong>
                      <span>Review Razorpay payment &amp; Aadhaar KYC, approve, then call or WhatsApp the student.</span>
                    </div>
                    <div className="adm-approve-row" style={{ flexWrap: 'wrap' }}>
                      {appStatus !== 'approved' && (
                        <button type="button" className="button small" disabled={ro || busyId === p.id} onClick={() => onApprove(p)}>
                          <UserCheck size={14} /> Approve Payment &amp; Seat
                        </button>
                      )}
                      {appStatus !== 'rejected' && (
                        <button type="button" className="button danger small" disabled={ro || busyId === p.id} onClick={() => onReject(p.id)}>
                          <UserX size={14} /> Reject
                        </button>
                      )}
                      <a href={`tel:${p.student_phone.replace(/\s/g, '')}`} className="button secondary small">
                        <Phone size={14} /> Call {p.student_phone}
                      </a>
                      <a
                        href={whatsappLink(
                          `Hello ${p.student_name}, your registration for ${p.course_title} at RAKVIH Digital has been reviewed and approved!`,
                          waNumber(p.student_phone),
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="button secondary small"
                      >
                        <MessageCircle size={14} /> WhatsApp
                      </a>
                    </div>
                  </div>

                  <div className="adm-notes-row">
                    <select
                      aria-label="Payment status"
                      value={p.status}
                      disabled={ro || busyId === p.id}
                      onChange={e => onStatusChange(p.id, e.target.value as CoursePayment['status'])}
                    >
                      <option value="created">Not Paid / Pending Verify</option>
                      <option value="paid">Payment Done</option>
                      <option value="failed">Payment Failed</option>
                      <option value="refunded">Refunded</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Add admin notes (batch slot, call remark, etc.)…"
                      disabled={ro}
                      value={notesDraft[p.id] ?? ''}
                      onChange={e => setNotesDraft(prev => ({ ...prev, [p.id]: e.target.value }))}
                    />
                    <button type="button" className="button secondary small" disabled={ro || busyId === p.id} onClick={() => onSaveNotes(p.id)}>
                      Save note
                    </button>
                  </div>

                  {fb && (
                    <div className={'adm-fb ' + (fb.ok ? 'ok' : 'err')}>
                      <span>{fb.text}</span>
                    </div>
                  )}
                </div>
              )}
            </article>;
  };
  const viewing = payments.find(x => x.id === expandedId) ?? null;
  const exportCols: ExportColumn<CoursePayment>[] = [
    { label: 'Registered', value: p => new Date(p.created_at).toLocaleString('en-IN') },
    { label: 'Student', value: p => p.student_name },
    { label: 'Email', value: p => p.student_email },
    { label: 'Phone', value: p => p.student_phone },
    { label: 'Course', value: p => p.course_title },
    { label: 'Batch mode', value: p => p.learning_mode || 'Standard batch' },
    { label: 'Amount (INR)', value: p => Math.round(p.amount_paise / 100) },
    { label: 'Payment', value: p => PAYMENT_META[p.status].label },
    { label: 'Approval', value: p => APPROVAL_META[p.approval_status ?? 'pending'].label },
    { label: 'Razorpay Payment ID', value: p => p.razorpay_payment_id },
    { label: 'Razorpay Order ID', value: p => p.razorpay_order_id },
    { label: 'Date of birth', value: p => p.date_of_birth },
    { label: 'Gender', value: p => p.gender },
    { label: 'Address', value: p => [p.address, p.city, p.state, p.pincode].filter(Boolean).join(', ') },
    { label: 'Education', value: p => p.education },
    { label: 'Occupation', value: p => p.occupation },
    { label: 'Experience', value: p => p.experience_level },
    { label: 'Alt phone', value: p => p.emergency_contact_phone || '' },
    { label: 'Goals', value: p => p.goals },
    { label: 'Admin notes', value: p => p.notes },
  ];

  return <main className="admin-overview">
    <header className="overview-heading">
      <div>
        <span className="overview-breadcrumb">WORKSPACE / COURSE REGISTRATIONS</span>
        <h1>Course Registrations</h1>
        <p>Inspect Razorpay payments and Aadhaar KYC, approve verified registrations, and call or WhatsApp students directly.</p>
      </div>
    </header>

    {setupNeeded && (
      <div className="notice" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
        <AlertCircle size={17} />
        <span>Run <strong>supabase/004_payments.sql</strong> and <strong>005_enrollment_kyc.sql</strong> in Supabase SQL Editor.</span>
      </div>
    )}

    <div className="overview-stats">
      <article>
        <div><span>Payment done</span><CheckCircle2 size={17} /></div>
        <strong>{paidPayments.length}</strong>
        <p>Verified Razorpay payments</p>
      </article>
      <article>
        <div><span>Pending review</span><ShieldCheck size={17} /></div>
        <strong>{pendingApprovalCount}</strong>
        <p>Waiting for admin approval</p>
      </article>
      <article>
        <div><span>Total collected</span><IndianRupee size={17} /></div>
        <strong>{formatInr(totalRevenueInr)}</strong>
        <p>All courses</p>
      </article>
      <article>
        <div><span>Online enrollment</span><CreditCard size={17} /></div>
        <strong>{liveOfferings.length} / {initialOfferings.length}</strong>
        <p>{liveOfferings.length ? `On: ${liveOfferings.map(o => formatInr(o.price_inr)).join(' · ')}` : 'All paused'}</p>
      </article>
    </div>

    {/* Collapsible fee settings, one per payable course */}
    {initialOfferings.map(o => <OfferingSettings key={o.slug} initialOffering={o} />)}

    {/* Filter bar + registrations list */}
    <section className="overview-content-panel adm-table-panel">
      <div className="adm-mini-bar">
        <ExportButtons rows={visible} cols={exportCols} filename="rakvih-course-registrations" title="Course Registrations" />
        <div className="adm-mini-title">
          <strong>Registrations</strong>
          <span>{visible.length}{visible.length !== payments.length ? ` / ${payments.length}` : ''}</span>
        </div>

        <div className="adm-mini-controls">
          <label className="adm-mini-search">
            <Search size={14} />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search student, Razorpay ID…"
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery('')}>
                <X size={13} />
              </button>
            )}
          </label>

          <select aria-label="Approval status" value={approvalFilter} onChange={e => setApprovalFilter(e.target.value as ApprovalFilter)}>
            <option value="all">All status ({payments.length})</option>
            <option value="pending">Pending ({pendingApprovalCount})</option>
            <option value="approved">Approved ({approvedCount})</option>
            <option value="rejected">Rejected ({rejectedCount})</option>
          </select>

          <select aria-label="Payment status" value={paymentFilter} onChange={e => setPaymentFilter(e.target.value as PaymentFilter)}>
            <option value="all">All payments</option>
            <option value="paid">Payment Done</option>
            <option value="created">Not Paid / Verify</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>

          {modesList.length > 1 && (
            <select aria-label="Batch mode" value={modeFilter} onChange={e => setModeFilter(e.target.value)}>
              <option value="all">All batches</option>
              {modesList.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          )}

          {hasFilters && (
            <button type="button" className="adm-mini-reset" title="Reset filters" aria-label="Reset filters" onClick={resetFilters}>
              <RotateCcw size={13} />
            </button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="adm-empty-box">
          <CreditCard size={28} />
          <p>No course registrations match your current filters.</p>
          {hasFilters && <button type="button" className="button secondary small" onClick={resetFilters}>Reset filters</button>}
        </div>
      ) : (<>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Student</th><th>Course</th><th>Date</th><th>Amount</th><th>Payment</th><th>Approval</th><th aria-label="Actions" /></tr></thead>
            <tbody>
              {visible.map(p => {
                const payMeta = PAYMENT_META[p.status];
                const appMeta = APPROVAL_META[p.approval_status ?? 'pending'];
                return (
                  <tr key={p.id}>
                    <td><strong>{p.student_name}</strong><small className="adm-phone">{p.student_phone}</small><small>{p.student_email}</small></td>
                    <td>{p.course_title}<small>{p.learning_mode || 'Standard batch'}</small></td>
                    <td>{new Date(p.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td className="num">{formatInr(Math.round(p.amount_paise / 100))}</td>
                    <td><span className={'adm-badge ' + payMeta.cls}>{payMeta.label}</span></td>
                    <td><span className={'adm-badge ' + appMeta.cls}>{appMeta.label}</span></td>
                    <td><button type="button" className="adm-view-btn" onClick={() => setExpandedId(p.id)}><Eye size={14} /> View</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {viewing && <AdminModal title={`Registration · ${viewing.student_name}`} onClose={() => setExpandedId(null)}>{renderReg(viewing)}</AdminModal>}
      </>)}
    </section>
  </main>;
}
