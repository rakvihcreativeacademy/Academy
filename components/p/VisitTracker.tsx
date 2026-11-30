'use client';
import { useEffect } from 'react';

const KEY = 'rk-vid';
function visitorId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(KEY, id); }
    return id;
  } catch { return null; } // storage blocked: don't count
}

/** Anonymous visit counter: one ping per page view, then a heartbeat every 45s while the tab is visible. */
export default function VisitTracker() {
  useEffect(() => {
    if ((navigator as Navigator & { webdriver?: boolean }).webdriver) return;
    const v = visitorId();
    if (!v) return;
    const send = (view: boolean) => fetch('/api/track', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ v, p: location.pathname, view }),
    }).catch(() => {});
    send(true);
    const t = window.setInterval(() => { if (document.visibilityState === 'visible') send(false); }, 45000);
    const onVis = () => { if (document.visibilityState === 'visible') send(false); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  return null;
}
