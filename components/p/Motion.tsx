'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/*
 * Lean, route-aware motion layer for the public site.
 *  - Syncs dark/neon theme & header media classes on client-side SPA navigations
 *  - [data-v] reveals (IntersectionObserver → data-shown)
 *  - html.scrolled (header glass), scroll progress bar, [data-parallax]
 *  - rAF-throttled card spotlight without layout thrashing
 */

const MEDIA = '[data-media], .pm-hero-simple, .pm-hx, .pm-banner, .pm-se:not(.pm-st), .pm-prod, .ap-hero, .lg-visual';
const DARK_NEON_RE = /^\/(courses|podcast-studio|upcoming|careers|contact|login|register|about|projects|admissions|privacy|terms)(\/|$)/;
const NON_MEDIA_HDR_RE = /^\/(login|privacy|terms|dashboard|admin|auth)/;

export default function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ua = navigator.userAgent;
    const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/i.test(ua);
    if (isSafari) root.classList.add('is-safari');

    // Keep document theme & neon classes synced across fast client-side route transitions.
    const currentPath = pathname || window.location.pathname;
    const isDarkNeon = DARK_NEON_RE.test(currentPath);
    root.setAttribute('data-theme', isDarkNeon ? 'dark' : 'light');
    root.classList.toggle('neon', isDarkNeon);
    root.classList.toggle('hdr-media', !NON_MEDIA_HDR_RE.test(currentPath));
    const tc = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', isDarkNeon ? '#05040d' : '#f2efe6');
    const cs = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (cs) cs.setAttribute('content', isDarkNeon ? 'dark' : 'light');

    const cleanups: (() => void)[] = [];

    /* reveals (including dynamically mounted client components) */
    const show = (el: Element) => el.setAttribute('data-shown', '');
    if (reduce || !('IntersectionObserver' in window)) {
      document.querySelectorAll('[data-v]:not([data-shown])').forEach(show);
    } else {
      const io = new IntersectionObserver(
        es =>
          es.forEach(e => {
            if (e.isIntersecting) {
              show(e.target);
              io.unobserve(e.target);
            }
          }),
        { rootMargin: '0px 0px -4% 0px', threshold: 0.05 },
      );
      const observePending = (container: ParentNode) => {
        if (container instanceof Element && container.matches('[data-v]:not([data-shown])')) {
          io.observe(container);
        }
        container.querySelectorAll('[data-v]:not([data-shown])').forEach(el => io.observe(el));
      };
      observePending(document);
      const mo = new MutationObserver(mutations => {
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (node instanceof Element) observePending(node);
          }
        }
      });
      mo.observe(document.body, { childList: true, subtree: true });
      cleanups.push(() => {
        mo.disconnect();
        io.disconnect();
      });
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
    const settle = [120, 450].map(ms =>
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

    root.classList.add('motion-ready');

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
  }, [pathname]);

  return <div className="scroll-progress" aria-hidden="true" />;
}
