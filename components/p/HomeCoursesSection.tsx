'use client';

import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import Link from '@/components/SiteLink';
import CourseRail, { type RailCourse } from '@/components/p/CourseRail';
import HomeCoursesCta from '@/components/p/HomeCoursesCta';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';
import styles from '@/app/(website)/home-motion.module.css';

/**
 * Client-side signed-in check so the homepage itself can be statically cached (ISR)
 * without calling cookies() / auth.getUser() on every server request.
 */
export default function HomeCoursesSection({ courses }: { courses: RailCourse[] }) {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    if (!configured) return;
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

  if (!signedIn) {
    return <HomeCoursesCta count={courses.length} />;
  }

  return (
    <section className={`${styles.sec} ${styles.coursesSec}`} aria-labelledby="courses-title" data-media>
      <div className="pm-wrap">
        <header className={`${styles.head} ${styles.headCenter} ${styles.headStack} ${styles.headGlow}`} data-v data-shown="">
          <div>
            <span className={styles.eyebrow}><i />{`${courses.length} courses · live & upcoming`}</span>
            <h2 id="courses-title">The right course for any story.</h2>
          </div>
          <div className={styles.headSide}>
            <p>Professional training across editing, camera, photography, film and more. Start with our live course, and see what&apos;s coming next.</p>
            <Link className={styles.textLink} href="/courses">View all courses <ArrowRight size={16} /></Link>
          </div>
        </header>
        <CourseRail courses={courses} />
      </div>
    </section>
  );
}
