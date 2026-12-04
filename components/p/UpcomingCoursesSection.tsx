'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowUpRight, CalendarClock, Clapperboard } from 'lucide-react';
import Link from '@/components/SiteLink';
import NotifyButton from '@/components/p/NotifyButton';
import CourseGate from '@/components/p/CourseGate';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';
import styles from '@/app/(website)/upcoming/upcoming.module.css';

export type UpcomingCourseCard = {
  id: string;
  title: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  topics: string[];
};

/**
 * Client-side signed-in gate so /upcoming can be statically cached (ISR)
 * instead of forcing dynamic SSR on every visit.
 */
export default function UpcomingCoursesSection({ courses }: { courses: UpcomingCourseCard[] }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(() => (configured ? null : false));

  useEffect(() => {
    if (!configured) {
      setSignedIn(false);
      return;
    }
    let active = true;
    const supabase = createClient();

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (active) setSignedIn(Boolean(session?.user));
      })
      .catch(() => {
        if (active) setSignedIn(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setSignedIn(Boolean(session?.user));
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (signedIn === null) {
    return <section id="courses" className={styles.list} style={{ minHeight: '60vh' }} aria-busy="true" />;
  }

  if (!signedIn) {
    return <CourseGate what="upcoming courses" count={courses.length} />;
  }

  return (
    <section id="courses" className={styles.list}>
      <div className="pm-wrap">
        {courses.length > 0 ? (
          <div className={styles.cards}>
            {courses.map((course, index) => (
              <article key={course.id} id={course.id} className={styles.card} style={{ '--i': index } as CSSProperties}>
                <div className={styles.media}>
                  {course.image && <img src={course.image} alt={course.imageAlt ?? ''} loading="lazy" decoding="async" />}
                  <span className={styles.num}>{String(index + 1).padStart(2, '0')}</span>
                  <span className={styles.soon}><CalendarClock size={13} /> Coming soon</span>
                </div>
                <div className={styles.body}>
                  <h2>{course.title}</h2>
                  {course.description && <p>{course.description}</p>}
                  {course.topics.length > 0 && <ul>{course.topics.map(t => <li key={t}>{t}</li>)}</ul>}
                  <NotifyButton course={course.title} className={styles.notify} />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className={styles.empty}>No upcoming courses are listed right now.</p>
        )}

        <div className={styles.cta}>
          <Clapperboard size={22} aria-hidden="true" />
          <h2>Don&rsquo;t want to wait?</h2>
          <p>Start today with our live Professional Video Editing course: 45 days, live project training and trainer assistance.</p>
          <Link className={styles.btn} href="/courses/video-editing">View the live course <ArrowUpRight size={18} /></Link>
        </div>
      </div>
    </section>
  );
}
