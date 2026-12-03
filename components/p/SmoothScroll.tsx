'use client';
import { useEffect } from 'react';
import Lenis from 'lenis';

declare global { interface Window { __lenis?: Lenis } }

function isSafariBrowser() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/i.test(ua);
}

/**
 * Weighted, inertial page scrolling on Chromium/Firefox.
 * On macOS/iOS Safari, native CoreAnimation momentum scrolling is already hardware-accelerated
 * at 60/120Hz; hijacking wheel events with Lenis on Safari causes main-thread scroll stutter,
 * so we keep native scroll + smooth anchor jumps on Safari.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (isSafariBrowser()) {
      const onAnchorClick = (e: MouseEvent) => {
        const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
        if (!a) return;
        const hash = a.getAttribute('href');
        if (!hash || hash.length < 2) return;
        const target = document.querySelector<HTMLElement>(hash);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        history.pushState(null, '', hash);
      };
      document.addEventListener('click', onAnchorClick);
      return () => document.removeEventListener('click', onAnchorClick);
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: t => 1 - Math.pow(1 - t, 4),
      smoothWheel: true,
      anchors: { offset: -90 },
    });
    window.__lenis = lenis;
    let raf = requestAnimationFrame(function loop(t) {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      delete window.__lenis;
    };
  }, []);
  return null;
}
