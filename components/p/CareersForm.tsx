'use client';
import { useState, type FormEvent } from 'react';
import { Loader2, Send } from 'lucide-react';
import { site } from '@/lib/site';
import { submitCareerEnquiry } from '@/actions/careers';
import styles from './CareersForm.module.css';

const interests = ['Career guidance', 'Course admission', 'Internship / live project', 'Job opportunity at RAKVIH', 'Something else'];

/** Careers enquiry form: saves the enquiry directly for the RAKVIH Digital team. */
export default function CareersForm() {
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    const phone = String(f.get('phone') || '').trim();
    const message = String(f.get('message') || '').trim();
    if (!name || !phone || !message) {
      setError('Please fill in your name, phone number and message.');
      return;
    }
    setError('');
    setSent(false);
    setBusy(true);
    try {
      const r = await submitCareerEnquiry({
        name,
        phone,
        email: String(f.get('email') || '').trim(),
        interest: String(f.get('interest') || ''),
        message,
      });
      if (r.ok) {
        setSent(true);
        form.reset();
      } else {
        setError(r.error || 'Could not send your enquiry. Please try again.');
      }
    } catch {
      setError('Something went wrong while sending your enquiry. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="careers-contact" className={styles.sec} aria-labelledby="careers-contact-title">
      <div className={`pm-wrap ${styles.grid}`}>
        <div className={styles.copy}>
          <span className={styles.pill}><i /> Talk to us</span>
          <h2 id="careers-contact-title">Let&rsquo;s talk about <em>your career.</em></h2>
          <p>Tell us where you want to go, whether that&rsquo;s guidance on a creative career, a course, or a live project. Share your details here and the {site.name} team will get back to you shortly.</p>
        </div>

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <div className={styles.row}>
            <label>Full name<input name="name" required maxLength={80} autoComplete="name" placeholder="Your full name" /></label>
            <label>Phone number<input name="phone" type="tel" required maxLength={20} autoComplete="tel" placeholder="+91 98765 43210" /></label>
          </div>
          <div className={styles.row}>
            <label><span className={styles.lbl}>Email <small>(optional)</small></span><input name="email" type="email" maxLength={120} autoComplete="email" placeholder="you@example.com" /></label>
            <label>I&rsquo;m interested in
              <select name="interest" defaultValue={interests[0]}>{interests.map(i => <option key={i}>{i}</option>)}</select>
            </label>
          </div>
          <label>Message<textarea name="message" required maxLength={1000} rows={5} placeholder="Tell us a little about yourself and what you're looking for" /></label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {sent && <p className={styles.sent} role="status">Thanks! Your message was sent to our team.</p>}
          <button type="submit" className={styles.submit} disabled={busy}>
            {busy ? <><Loader2 size={18} className="pm-spin" /> Sending…</> : <><Send size={18} /> Submit enquiry</>}
          </button>
          <p className={styles.note}>Your enquiry goes straight to our team.</p>
        </form>
      </div>
    </section>
  );
}
