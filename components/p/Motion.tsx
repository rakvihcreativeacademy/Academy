'use client';
import { useEffect } from 'react';

/*
 * Lean motion layer for the public site. Only toggles classes on change or writes transforms to
 * individual elements, so scrolling never restyles the whole document.
 *  - [data-v] reveals (IntersectionObserver → data-shown)
 *  - html.scrolled (header glass), scroll progress bar, [data-parallax]
 *  - page changes are native (no interception); pages are warmed on hover so they open instantly.
 */

/** Sections that stay cinematic-dark in both themes (photographs, film, the 3D camera). */
const MEDIA = '[data-media], .pm-hero-simple, .pm-hx, .pm-banner, .pm-se:not(.pm-st), .pm-prod, .ap-hero, .lg-visual';

export default function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ua = navigator.userAgent;
    const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/i.test(ua);
    if (isSafari) root.classList.add('is-safari');

    const cleanups: (() => void)[] = [];

    /* reveals */
    const show = (el: Element) => el.setAttribute('data-shown', '');
    const pending = Array.from(document.querySelectorAll('[data-v]:not([data-shown])'));
    if (reduce || !('IntersectionObserver' in window)) pending.forEach(show);
    else {
      const io = new IntersectionObserver(
        es =>
          es.forEach(e => {
            if (e.isIntersecting) {
              show(e.target);
              io.unobserve(e.target);
            }
          }),
        { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
      );
      pending.forEach(el => io.observe(el));
      cleanups.push(() => io.disconnect());
    }

    /* scroll-linked: header glass, progress, parallax */
    root.classList.remove('hdr-hide');
    const bar = document.querySelector<HTMLElement>('.scroll-progress');
    const parallax = reduce ? [] : Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    let scrolled = false;
    let raf = 0;
    let overMedia: boolean | null = null;
    let cachedProbeY = (parseFloat(getComputedStyle(root).getPropertyValue('--pm-head')) || 84) + 6;
    let cachedMaxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
    let cachedVh = window.innerHeight;
    const mediaEls = Array.from(document.querySelectorAll<HTMLElement>(MEDIA));

    const refreshMetrics = () => {
      cachedProbeY = (parseFloat(getComputedStyle(root).getPropertyValue('--pm-head')) || 84) + 6;
      cachedVh = window.innerHeight;
      cachedMaxScroll = Math.max(0, root.scrollHeight - cachedVh);
    };

    // Invalidate spotlight rect cache on scroll/resize
    let activeSpotCard: HTMLElement | null = null;
    let activeSpotRect: DOMRect | null = null;

    const update = () => {
      raf = 0;
      activeSpotRect = null;
      const y = window.scrollY;
      const s = y > 40;
      if (s !== scrolled) {
        scrolled = s;
        root.classList.toggle('scrolled', s);
      }
      const onMedia = mediaEls.some(el => {
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.top <= cachedProbeY && r.bottom > cachedProbeY;
      });
      if (onMedia !== overMedia) {
        overMedia = onMedia;
        root.classList.toggle('hdr-media', onMedia);
      }
      if (bar) {
        bar.style.transform = `scaleX(${cachedMaxScroll > 0 ? Math.min(1, y / cachedMaxScroll).toFixed(4) : 0})`;
      }
      for (const el of parallax) {
        const r = (el.parentElement || el).getBoundingClientRect();
        if (r.bottom < -50 || r.top > cachedVh + 50) continue;
        const k = Number(el.dataset.parallax || 0.08);
        el.style.transform = `translate3d(0, ${((r.top + r.height / 2 - cachedVh / 2) * -k).toFixed(1)}px, 0)`;
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      refreshMetrics();
      onScroll();
    };
    update();
    const settle = [120, 450, 1000].map(ms =>
      window.setTimeout(() => {
        refreshMetrics();
        update();
      }, ms),
    );
    const onShow = () => {
      overMedia = null;
      refreshMetrics();
      update();
    };
    window.addEventListener('load', onShow);
    window.addEventListener('pageshow', onShow);
    cleanups.push(() => {
      settle.forEach(clearTimeout);
      window.removeEventListener('load', onShow);
      window.removeEventListener('pageshow', onShow);
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    cleanups.push(() => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
    });

    /* warm the next page on hover/touch so navigation is near-instant */
    if (!reduce) {
      const warmed = new Set<string>();
      const warm = (e: Event) => {
        const a = (e.target as Element | null)?.closest?.('a');
        if (!a || a.target === '_blank') return;
        const url = new URL(a.href, location.href);
        if (url.origin !== location.origin || url.pathname.startsWith('/admin') || url.pathname === location.pathname) return;
        const key = url.pathname + url.search;
        if (warmed.has(key)) return;
        warmed.add(key);
        const l = document.createElement('link');
        l.rel = 'prefetch';
        l.href = key;
        l.as = 'document';
        document.head.appendChild(l);
      };
      document.addEventListener('pointerover', warm, { passive: true });
      document.addEventListener('touchstart', warm, { passive: true });
      cleanups.push(() => {
        document.removeEventListener('pointerover', warm);
        document.removeEventListener('touchstart', warm);
      });
    }

    root.classList.add('motion-ready');

    // Spotlight: rAF-throttled + cached rect so pointermove never forces layout thrashing in Safari
    let spotRaf = 0;
    let spotX = 0;
    let spotY = 0;
    let spotTarget: EventTarget | null = null;

    const flushSpot = () => {
      spotRaf = 0;
      const card = (spotTarget as Element | null)?.closest?.(
        '.pm-cell, .bento-card, .ap-course, .pm-pillar, .cs-card, .pm-cover, .pm-form-card, .lp-content section',
      ) as HTMLElement | null;
      if (!card) {
        activeSpotCard = null;
        activeSpotRect = null;
        return;
      }
      if (card !== activeSpotCard || !activeSpotRect) {
        activeSpotCard = card;
        activeSpotRect = card.getBoundingClientRect();
      }
      card.style.setProperty('--mx', `${(spotX - activeSpotRect.left).toFixed(0)}px`);
      card.style.setProperty('--my', `${(spotY - activeSpotRect.top).toFixed(0)}px`);
    };

    const spot = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      spotX = e.clientX;
      spotY = e.clientY;
      spotTarget = e.target;
      if (!spotRaf) spotRaf = requestAnimationFrame(flushSpot);
    };
    document.addEventListener('pointermove', spot, { passive: true });
    cleanups.push(() => {
      document.removeEventListener('pointermove', spot);
      cancelAnimationFrame(spotRaf);
    });

    return () => cleanups.forEach(f => f());
  }, []);

  return <div className="scroll-progress" aria-hidden="true" />;
}
