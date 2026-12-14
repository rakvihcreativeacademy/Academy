'use client';

import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import VideoEditingCheckout from '@/components/VideoEditingCheckout';
import VideoEditingDetailsModal from '@/components/VideoEditingDetailsModal';
import { COURSE_PROGRAMS } from '@/lib/course-programs';
import type { CourseOffering } from '@/lib/payments';

/** "Course details" button: opens the syllabus window for a payable course, with an enroll shortcut when it's open. */
export default function CourseDetailsButton({ offering, className }: { offering: CourseOffering; className?: string }) {
  const [details, setDetails] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const canEnroll = offering.is_live && offering.enrollments_enabled;

  return (
    <>
      <button type="button" className={className} onClick={() => setDetails(true)}>
        <BookOpen size={15} aria-hidden="true" /> Course details
      </button>
      <VideoEditingDetailsModal
        program={COURSE_PROGRAMS[offering.slug]}
        open={details}
        onClose={() => setDetails(false)}
        onOpenEnroll={canEnroll ? () => { setDetails(false); setCheckout(true); } : undefined}
      />
      {canEnroll && <VideoEditingCheckout offering={offering} open={checkout} onClose={() => setCheckout(false)} />}
    </>
  );
}
