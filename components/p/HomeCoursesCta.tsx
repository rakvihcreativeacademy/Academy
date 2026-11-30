'use client';
import { ArrowUpRight, BookOpen, CalendarDays, IndianRupee, LogIn, MapPin } from 'lucide-react';
import styles from './HomeCoursesCta.module.css';

const open = (mode: 'register' | 'login') => window.dispatchEvent(new CustomEvent('rk:open-auth', { detail: mode }));

/** Home page section for visitors who aren't signed in: explains what an account unlocks. */
export default function HomeCoursesCta({ count }: { count: number }) {
  const tiles = [
    { icon: BookOpen, title: `${count} courses`, text: 'Editing, camera, photography, film, motion and more.' },
    { icon: CalendarDays, title: '45-day programs', text: 'Focused 45-day training with live project work and a certificate.' },
    { icon: IndianRupee, title: 'Syllabus & fees', text: 'Full curriculum, duration and course fees.' },
    { icon: MapPin, title: 'Offline classes', text: 'In-person training at our Bengaluru studio, with a trainer beside you.' },
  ];
  return (
    <section className={styles.sec} aria-labelledby="home-courses-title">
      <div className={`pm-wrap ${styles.grid}`}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}><i /> Our courses</span>
          <h2 id="home-courses-title">Log in to see <em>our courses</em></h2>
          <p>Create a free student account to see all {count} courses: the syllabus, duration, batches and fees.</p>
          <div className={styles.btns}>
            <button type="button" className={styles.primary} onClick={() => open('register')}>Register free <ArrowUpRight size={17} /></button>
            <button type="button" className={styles.ghost} onClick={() => open('login')}><LogIn size={16} /> I have an account</button>
          </div>
          <small className={styles.note}>Free · takes less than a minute</small>
        </div>
        <ul className={styles.tiles}>
          {tiles.map(({ icon: Icon, title, text }, i) => (
            <li key={title} style={{ animationDelay: `${i * 0.08}s` }}>
              <span className={styles.ico}><Icon size={20} aria-hidden="true" /></span>
              <strong>{title}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
