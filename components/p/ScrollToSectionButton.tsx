'use client';
import type { ReactNode } from 'react';

export default function ScrollToSectionButton({
  targetId,
  className,
  children,
}: {
  targetId: string;
  className?: string;
  children: ReactNode;
}) {
  const handleClick = () => {
    const el = document.getElementById(targetId);
    if (!el) return;

    // Ensure reveal elements inside the target section are immediately visible before measuring/scrolling
    el.querySelectorAll('[data-v]:not([data-shown])').forEach(node => {
      node.setAttribute('data-shown', '');
    });

    const headHeight = document.querySelector<HTMLElement>('.pm-head')?.getBoundingClientRect().height ?? 84;
    const rect = el.getBoundingClientRect();
    const elTop = rect.top + window.scrollY;
    const availHeight = window.innerHeight - headHeight;

    // On desktop, center the whole section in the visible area if it fits; otherwise align right under the header
    let targetY = elTop - headHeight - 10;
    if (window.innerWidth > 760 && rect.height > 0 && rect.height <= availHeight) {
      targetY = elTop - headHeight - Math.max(8, (availHeight - rect.height) / 2);
    }
    targetY = Math.max(0, Math.round(targetY));

    if (window.__lenis) {
      window.__lenis.scrollTo(targetY, { duration: 0.95 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  return (
    <button type="button" className={className} onClick={handleClick}>
      {children}
    </button>
  );
}
