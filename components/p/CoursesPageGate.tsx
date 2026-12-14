'use client';

import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import CourseListing from '@/components/CourseListing';
import CourseGate from '@/components/p/CourseGate';
import type { CourseOffering } from '@/lib/payments';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';

/**
 * Client-side auth gate for /courses so the page itself can be statically cached (ISR)
 * instead of forcing dynamic SSR on every visitor request.
 */
export default function CoursesPageGate({
  sections,
  videoEditingOffering,
  advancedOffering,
  count,
  publicList,
}: {
  sections: ComponentProps<typeof CourseListing>['sections'];
  videoEditingOffering?: CourseOffering;
  advancedOffering?: CourseOffering;
  count: number;
  /** Server-rendered course list for visitors (and Google) who aren't signed in. */
  publicList?: ReactNode;
}) {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(() => (configured ? null : false));

  useEffect(() => {
    if (!configured) {
      setIsLoggedIn(false);
      return;
    }
    let active = true;
    const supabase = createClient();

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (active) setIsLoggedIn(Boolean(session?.user));
      })
      .catch(() => {
        if (active) setIsLoggedIn(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setIsLoggedIn(Boolean(session?.user));
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (isLoggedIn === null) {
    return <>{publicList}<section className="pm-sec pm-paper" id="course-list" style={{ minHeight: '20vh' }} aria-busy="true" /></>;
  }

  if (!isLoggedIn) {
    return <>{publicList}<CourseGate what="courses" count={count} title="Register to see fees, batches and the full syllabus" /></>;
  }

  return <CourseListing sections={sections} videoEditingOffering={videoEditingOffering} advancedOffering={advancedOffering} isLoggedIn={isLoggedIn} />;
}
