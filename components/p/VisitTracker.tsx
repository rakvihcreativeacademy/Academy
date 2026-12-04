'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const KEY = 'rk-vid';
function visitorId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(KEY, id); }
    return id;
  } catch { return null; } // storage blocked: don't count
}

/**
 * Anonymous visit counter: one single deferred ping per page view (no 45s heartbeat or tab-switch pings),
 * keeping /admin/visitors accurate while protecting Vercel Function Invocations and Fluid Active CPU.
 */
export default function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if ((navigator as Navigator & { webdriver?: boolean }).webdriver) return;
    const v = visitorId();
    if (!v) return;
    const path = pathname || location.pathname;

    const timer = window.setTimeout(() => {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ v, p: path, view: true }),
      }).catch(() => {});
    }, 1500);

    return () => clearTimeout(timer);
  }, [pathname]);
  return null;
}
