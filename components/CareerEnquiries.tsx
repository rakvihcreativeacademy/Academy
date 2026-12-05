'use client';
import { useReadOnly } from '@/components/AdminReadOnly';
import { useAdminConfirm } from '@/components/AdminConfirm';
import { useMemo, useState, useTransition } from 'react';
import { Briefcase, CalendarDays, CheckCircle2, MessageCircle, Phone, Search, Sparkles, Trash2 } from 'lucide-react';
import { deleteCareerEnquiry, updateCareerEnquiry } from '@/actions/careers';
import { whatsappLink } from '@/lib/site';
import styles from './WebsiteRegistrations.module.css';
import own from './CareerEnquiries.module.css';

export type CareerEnquiry = { id: string; name: string; phone: string; email: string | null; interest: string; message: string; status: 'new' | 'contacted' | 'closed'; notes: string | null; created_at: string };
const STATUSES = ['new', 'contacted', 'closed'] as const;
const fmt = (d: string) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function CareerEnquiries({ rows: initial, setupNeeded }: { rows: CareerEnquiry[]; setupNeeded: boolean }) {
  const ro = useReadOnly();
  const confirmAction = useAdminConfirm();
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState('');
  const [view, setView] = useState<'all' | CareerEnquiry['status']>('all');
  const [msg, setMsg] = useState('');
  const [pending, start] = useTransition();
  const counts = { all: rows.length, new: rows.filter(r => r.status === 'new').length, contacted: rows.filter(r => r.status === 'contacted').length, closed: rows.filter(r => r.status === 'closed').length };
  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return rows.filter(r => (view === 'all' || r.status === view) && (!s || [r.name, r.phone, r.email ?? '', r.interest, r.message].some(v => v.toLowerCase().includes(s)))); }, [rows, q, view]);

  const setStatus = (r: CareerEnquiry, status: CareerEnquiry['status']) => start(async () => {
    const res = await updateCareerEnquiry(r.id, { status });
    if (res.ok) setRows(x => x.map(y => y.id === r.id ? { ...y, status } : y)); else setMsg(res.error);
  });
  const remove = async (r: CareerEnquiry) => {
    const ok = await confirmAction({
      title: 'Delete career enquiry?',
      message: `Are you sure you want to delete the career enquiry from ${r.name}?`,
      confirmLabel: 'Yes, Delete',
      tone: 'danger',
    });
    if (!ok) return;
    start(async () => {
      const res = await deleteCareerEnquiry(r.id); if (res.ok) setRows(x => x.filter(y => y.id !== r.id)); else setMsg(res.error);
    });
  };

  return (
    <section className={styles.wrap} aria-labelledby="ce-title">
      <header className={styles.head}>
        <p className={styles.eyebrow}>CAREERS PAGE</p>
        <h2 id="ce-title">Career enquiries</h2>
        <p>Messages sent from the Careers form on the website. Each one also opened in WhatsApp for the visitor.</p>
      </header>
      <div className={styles.stats}>
        <article><Briefcase size={18} /><b>{rows.length}</b><span>Total enquiries</span></article>
        <article><Sparkles size={18} /><b>{counts.new}</b><span>New (not contacted)</span></article>
        <article><CheckCircle2 size={18} /><b>{counts.contacted}</b><span>Contacted</span></article>
        <article><CalendarDays size={18} /><b>{rows.filter(r => Date.now() - new Date(r.created_at).getTime() < 7 * 864e5).length}</b><span>Last 7 days</span></article>
      </div>
      {setupNeeded && <p className={styles.error}>Run <code>supabase/009_career_enquiries.sql</code> in the Supabase SQL editor, then reload.</p>}
      {msg && <p className={styles.error} role="alert">{msg}</p>}
      <div className={styles.panel}>
        <div className={styles.tools}>
          <label className={styles.search}><Search size={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, phone, message" /></label>
          <div className={styles.filter} role="group" aria-label="Filter by status">
            {(['all', ...STATUSES] as const).map(k => (
              <button key={k} type="button" aria-pressed={view === k} className={view === k ? styles.on : undefined} onClick={() => setView(k)}>{k[0].toUpperCase() + k.slice(1)}<b>{counts[k]}</b></button>
            ))}
          </div>
        </div>
        <div className={own.list}>
          {shown.map(r => (
            <article key={r.id} className={own.item}>
              <div className={own.top}>
                <span className={styles.av}>{r.name.slice(0, 1).toUpperCase()}</span>
                <div><b>{r.name}</b><small>{fmt(r.created_at)} · {r.interest}</small></div>
                <select value={r.status} disabled={ro || pending} onChange={e => setStatus(r, e.target.value as CareerEnquiry['status'])} className={own[r.status]} aria-label="Status">
                  {STATUSES.map(s => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <p className={own.msg}>{r.message}</p>
              <div className={own.links}>
                <a href={`tel:${r.phone.replace(/\s/g, '')}`}><Phone size={14} /> {r.phone}</a>
                {r.email && <a href={`mailto:${r.email}`}>{r.email}</a>}
                <a href={whatsappLink(`Hello ${r.name}, thanks for contacting RAKVIH Digital about careers.`, r.phone.replace(/\D/g, '').replace(/^(?!91)(\d{10})$/, '91$1'))} target="_blank" rel="noopener noreferrer" className={own.wa}><MessageCircle size={14} /> Reply on WhatsApp</a>
                <button type="button" className={own.del} disabled={ro || pending} onClick={() => remove(r)}><Trash2 size={14} /> Delete</button>
              </div>
            </article>
          ))}
          {shown.length === 0 && <p className={styles.empty}>{rows.length ? 'No enquiries match this filter.' : 'No career enquiries yet.'}</p>}
        </div>
      </div>
    </section>
  );
}
