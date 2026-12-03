'use client';
import { useEffect, useState } from 'react';
import { ArrowUpRight, GraduationCap, Lock, LogIn, X } from 'lucide-react';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';
import styles from './CourseGate.module.css';

const open = (mode: 'register' | 'login') => window.dispatchEvent(new CustomEvent('rk:open-auth', { detail: mode }));

/**
 * Shown on Courses / Upcoming to visitors who aren't signed in: a blurred, content-free preview
 * plus a popup asking them to register. No course details are sent to the browser.
 */
export default function CourseGate({ what = 'courses', count, withPopup = true, title }: { what?: 'courses' | 'upcoming courses'; count?: number; withPopup?: boolean; title?: string }) {
  const [popup, setPopup] = useState(false);

  // Immediately reload into the unlocked server-rendered course list as soon as the visitor signs in
  useEffect(() => {
    if (!configured || !withPopup) return;
    let reloading = false;
    const triggerReload = () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };
    const supabase = createClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
        triggerReload();
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [withPopup]);

  // auto-open shortly after load, but never on top of the login / register popup
  useEffect(() => {
    if (!withPopup) return;
    const t = window.setTimeout(() => { if (!document.documentElement.classList.contains('rk-auth-open')) setPopup(true); }, 700);
    return () => clearTimeout(t);
  }, [withPopup]);
  // login / register opened (from the header, bottom bar, anywhere): hide this popup and keep it closed
  useEffect(() => {
    const onAuth = (e: Event) => { if ((e as CustomEvent<boolean>).detail) setPopup(false); };
    window.addEventListener('rk:auth-state', onAuth);
    return () => window.removeEventListener('rk:auth-state', onAuth);
  }, []);
  useEffect(() => {
    if (!popup) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPopup(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [popup]);
  const label = count ? `${count} ${what}` : what;

  return (
    <section id={withPopup ? 'courses' : 'home-courses'} data-course-gate={withPopup || undefined} className={styles.sec} aria-labelledby="gate-title">
      <div className={`pm-wrap ${styles.wrap}`}>
        <div className={styles.preview} aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={styles.card}><span className={styles.img} /><span className={styles.l1} /><span className={styles.l2} /><span className={styles.l3} /></div>
          ))}
        </div>
        <div className={styles.lockPanel}>
          <span className={styles.lockIco}><Lock size={22} /></span>
          <h2 id="gate-title">{title ?? `Register to view the ${what}`}</h2>
          <p>Create a free student account to see all {label}: the syllabus, duration, batches and fees.</p>
          <div className={styles.btns}>
            <button type="button" className={styles.primary} onClick={() => open('register')}>Register free <ArrowUpRight size={17} /></button>
            <button type="button" className={styles.ghost} onClick={() => open('login')}><LogIn size={16} /> I have an account</button>
          </div>
        </div>
      </div>

      {popup && (
        <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="gate-pop-title" onClick={e => { if (e.target === e.currentTarget) setPopup(false); }}>
          <div className={styles.pop}>
            <button type="button" className={styles.close} aria-label="Close" onClick={() => setPopup(false)}><X size={16} /></button>
            <span className={styles.badge}><GraduationCap size={14} /> Free student account</span>
            <h2 id="gate-pop-title">Register to view <em>the {what}</em></h2>
            <p>It takes less than a minute. Once you&rsquo;re registered you can explore every course, syllabus and batch.</p>
            <ul>
              <li>Full course details and syllabus</li>
              <li>Batch dates and fees</li>
              <li>Quick course registration &amp; studio booking</li>
            </ul>
            <button type="button" className={styles.primary} onClick={() => { setPopup(false); open('register'); }}>Register now <ArrowUpRight size={17} /></button>
            <button type="button" className={styles.link} onClick={() => { setPopup(false); open('login'); }}>Already registered? Log in</button>
          </div>
        </div>
      )}
    </section>
  );
}
