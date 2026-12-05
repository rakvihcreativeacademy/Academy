'use client';
import { useEffect, useRef } from 'react';

const DOTS = 14;

/**
 * Glowing 14-dot neon comet cursor trail (white/cyan lead shifting from lavender #c4b0ff
 * to electric cyan #3ad6ff with soft violet glow). Frame-rate normalized so it feels
 * silky at both 60Hz and 120Hz. Desktop (fine pointer) only; off for reduced-motion users.
 */
export default function CursorTrail() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const dots = Array.from(el.children) as HTMLElement[];
    if (dots.length !== DOTS) return;

    const pts = dots.map(() => ({ x: -120, y: -120 }));
    const mouse = { x: -120, y: -120 };
    let raf = 0;
    let lastTime = 0;
    let shown = false;
    let idle = 0;

    const tick = (now: number) => {
      raf = 0;
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.0166;
      lastTime = now;

      // Matches the original 0.55 / 0.42 per-60Hz-frame feel across 60Hz and 120Hz displays
      const leadK = 1 - Math.pow(1 - 0.55, dt * 60);
      const trailK = 1 - Math.pow(1 - 0.42, dt * 60);

      let x = mouse.x;
      let y = mouse.y;
      let moving = false;

      for (let i = 0; i < DOTS; i++) {
        const p = pts[i];
        const k = i === 0 ? leadK : trailK;
        const nx = p.x + (x - p.x) * k;
        const ny = p.y + (y - p.y) * k;
        if (Math.abs(nx - p.x) > 0.1 || Math.abs(ny - p.y) > 0.1) moving = true;
        p.x = nx;
        p.y = ny;
        dots[i].style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0) translate(-50%, -50%)`;
        x = nx;
        y = ny;
      }

      if (shown && (moving || idle++ < 4)) {
        raf = requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    };

    const schedule = () => {
      idle = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!shown) {
        shown = true;
        for (let i = 0; i < DOTS; i++) {
          pts[i].x = mouse.x;
          pts[i].y = mouse.y;
          dots[i].style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0) translate(-50%, -50%)`;
        }
        el.classList.add('on');
      }
      schedule();
    };

    const onLeave = () => {
      shown = false;
      el.classList.remove('on');
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      el.classList.add('press');
    };

    const onUp = () => {
      el.classList.remove('press');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <div ref={hostRef} className="rk-cursor" aria-hidden="true">
      {Array.from({ length: DOTS }, (_, i) => (
        <i key={i} style={{ ['--n' as string]: i }} />
      ))}
    </div>
  );
}
