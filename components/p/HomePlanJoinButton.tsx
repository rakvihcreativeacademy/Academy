'use client';

import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import VideoEditingCheckout from '@/components/VideoEditingCheckout';
import type { CourseOffering } from '@/lib/payments';

export default function HomePlanJoinButton({
  offering,
  className,
}: {
  offering: CourseOffering;
  className: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        Join now <ArrowUpRight size={18} />
      </button>
      <VideoEditingCheckout offering={offering} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
