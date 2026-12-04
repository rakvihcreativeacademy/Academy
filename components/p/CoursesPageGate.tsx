'use client';

import { useEffect, useState, type ComponentProps } from 'react';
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
  count,
}: {
  sections: ComponentProps<typeof CourseListing>['sections'];
  videoEditingOffering?: CourseOffering;
  count: number;
}) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    if (!configured) return;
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

  if (!isLoggedIn) {
    return <CourseGate what="courses" count={count} />;
  }

  return <CourseListing sections={sections} videoEditingOffering={videoEditingOffering} isLoggedIn={isLoggedIn} />;
}
