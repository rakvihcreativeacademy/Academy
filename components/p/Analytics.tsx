'use client';
import Script from 'next/script';
import { useEffect } from 'react';

const GA = process.env.NEXT_PUBLIC_GA_ID;
type Gtag = (...args: unknown[]) => void;

/** Google Analytics 4 (only when NEXT_PUBLIC_GA_ID is set) plus a whatsapp_click event on every WhatsApp link. */
export default function Analytics() {
  useEffect(() => {
    if (!GA) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href*="wa.me"]');
      if (!a) return;
      (window as unknown as { gtag?: Gtag }).gtag?.('event', 'whatsapp_click', { page_path: location.pathname, link_text: (a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 60) });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  if (!GA) return null;
  return <>
    <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
    <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}');`}</Script>
  </>;
}

/** Fire a GA4 conversion event from anywhere (no-op when analytics is off). */
export function track(name: string, params: Record<string, unknown> = {}) {
  if (typeof window !== 'undefined') (window as unknown as { gtag?: Gtag }).gtag?.('event', name, params);
}
