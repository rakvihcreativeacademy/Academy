'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, BellRing, CheckCircle2, X } from 'lucide-react';
import { submitNotifyRequest } from '@/actions/notify';
import styles from './NotifyButton.module.css';

/** "Notify me" button on an upcoming course: opens a short form and saves the request. */
export default function NotifyButton({ course, className }: { course: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (open && d && !d.open) d.showModal(); }, [open]);
  const close = () => { ref.current?.close(); };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    const r = await submitNotifyRequest({ course, name: f.get('name'), phone: f.get('phone'), email: f.get('email'), city: f.get('city'), preferred_mode: f.get('mode') });
    setBusy(false);
    if (r.ok) setDone(true); else setError(r.error);
  };

  return <>
    <button type="button" className={className} onClick={() => { setDone(false); setError(''); setOpen(true); }}>
      <BellRing size={16} /> Notify me <ArrowUpRight size={16} />
    </button>
    {open && (
      <dialog ref={ref} className={styles.dlg} aria-labelledby="notify-title" onClose={() => setOpen(false)} onClick={e => { if (e.target === e.currentTarget) close(); }} data-lenis-prevent>
        <button type="button" className={styles.x} aria-label="Close" onClick={close}><X size={16} /></button>
        {done ? (
          <div className={styles.done}>
            <CheckCircle2 size={40} />
            <h2>You&rsquo;re on the list!</h2>
            <p>We&rsquo;ll let you know as soon as <b>{course}</b> opens for admission.</p>
            <button type="button" className={styles.submit} onClick={close}>Done</button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className={styles.form}>
            <span className={styles.pill}><BellRing size={13} /> Notify me</span>
            <h2 id="notify-title">Get notified for <em>{course}</em></h2>
            <p className={styles.sub}>Leave your details and we&rsquo;ll tell you the moment admissions open.</p>
            <div className={styles.row}>
              <label>Full name<input name="name" required maxLength={80} autoComplete="name" placeholder="Your full name" /></label>
              <label>Phone number<input name="phone" type="tel" required maxLength={20} autoComplete="tel" placeholder="+91 98765 43210" /></label>
            </div>
            <div className={`${styles.row} ${styles.keep}`}>
              <label>Email<input name="email" type="email" required maxLength={120} autoComplete="email" placeholder="you@example.com" /></label>
              <label>City <small>(optional)</small><input name="city" maxLength={80} autoComplete="address-level2" placeholder="e.g. Bengaluru" /></label>
            </div>
            <label>Preferred batch
              <select name="mode" defaultValue="Either"><option>Either</option><option>Weekday</option><option>Weekend</option></select>
            </label>
            {error && <p className={styles.err} role="alert">{error}</p>}
            <button className={styles.submit} disabled={busy}>{busy ? 'Saving…' : <>Notify me <ArrowUpRight size={16} /></>}</button>
          </form>
        )}
      </dialog>
    )}
  </>;
}
