'use client';
import { useEffect } from 'react';
import { ArrowUpRight, CalendarDays, GraduationCap, X } from 'lucide-react';
import Link from '@/components/SiteLink';
import { courses } from '@/lib/courses';
import styles from './CourseGate.module.css';

/** Shown once, right after a student finishes logging in or registering: points them to the courses. */
export default function CoursesWelcome({ name, onClose }: { name: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="welcome-pop-title" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={styles.pop}>
        <button type="button" className={styles.close} aria-label="Close" onClick={onClose}><X size={16} /></button>
        <span className={styles.badge}><GraduationCap size={14} /> Welcome, {name}</span>
        <h2 id="welcome-pop-title">You&rsquo;re signed in. <em>Explore our courses</em></h2>
        <p>All {courses.length} courses are now open to you: syllabus, duration, batches and fees.</p>
        <ul>
          {courses.slice(0, 4).map(c => <li key={c.slug}><Link href={`/courses/${c.slug}`} onClick={onClose} style={{ color: 'inherit' }}>{c.title}</Link></li>)}
        </ul>
        <Link href="/courses" className={styles.primary} onClick={onClose}>View all {courses.length} courses <ArrowUpRight size={17} /></Link>
        <Link href="/upcoming" className={styles.link} onClick={onClose}><CalendarDays size={14} style={{ verticalAlign: '-2px' }} /> See upcoming batches</Link>
      </div>
    </div>
  );
}
