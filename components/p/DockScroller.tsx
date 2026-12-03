'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Horizontal "Jump to" link row with ‹ › buttons.
 * Each button only shows when there are more links hidden on that side.
 */
export default function DockScroller({ className, btnClass, prevClass, nextClass, children }: {
  className: string; btnClass: string; prevClass: string; nextClass: string; children: ReactNode;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () => setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', update); ro.disconnect(); };
  }, []);

  const go = (dir: 1 | -1) => {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * Math.max(160, el.clientWidth * 0.7), behavior: 'smooth' });
  };

  return (
    <>
      {!edge.start && <button type="button" className={`${btnClass} ${prevClass}`} aria-label="Show previous sections" onClick={() => go(-1)}><ChevronLeft size={18} /></button>}
      <div ref={row} className={className}>{children}</div>
      {!edge.end && <button type="button" className={`${btnClass} ${nextClass}`} aria-label="Show more sections" onClick={() => go(1)}><ChevronRight size={18} /></button>}
    </>
  );
}
