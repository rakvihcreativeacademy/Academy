'use client';
import { useEffect, useRef } from 'react';

const DOTS = 12;

/**
 * Single-canvas glowing cursor trail — GPU-lightweight and delta-time normalized so it stays
 * butter-smooth in Safari, Chrome and Firefox without DOM box-shadow compositing lag.
 * Desktop (fine pointer) only; disabled for reduced-motion users.
 */
export default function CursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pts = Array.from({ length: DOTS }, () => ({ x: -100, y: -100 }));
    const mouse = { x: -100, y: -100 };
    let raf = 0;
    let lastTime = 0;
    let shown = false;
    let pressed = false;
    let idleFrames = 0;

    const draw = (now: number) => {
      raf = 0;
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;

      // Frame-rate independent exponential smoothing (works identically at 60Hz, 120Hz, or under Safari throttling)
      const leadFollow = 1 - Math.exp(-38 * dt);
      const trailFollow = 1 - Math.exp(-26 * dt);

      let tx = mouse.x;
      let ty = mouse.y;
      let moving = false;

      for (let i = 0; i < DOTS; i++) {
        const p = pts[i];
        const k = i === 0 ? leadFollow : trailFollow;
        const nx = p.x + (tx - p.x) * k;
        const ny = p.y + (ty - p.y) * k;
        if (Math.abs(nx - p.x) > 0.15 || Math.abs(ny - p.y) > 0.15) moving = true;
        p.x = nx;
        p.y = ny;
        tx = nx;
        ty = ny;
      }

      ctx.clearRect(0, 0, width, height);

      if (shown) {
        // Draw back-to-front so the lead dot sits cleanly on top
        for (let i = DOTS - 1; i >= 0; i--) {
          const p = pts[i];
          const t = i / (DOTS - 1);
          const baseRadius = i === 0 ? (pressed ? 8.5 : 6) : Math.max(1.6, 5.6 - t * 3.8);
          const alpha = Math.max(0.08, 1 - t * 0.85);

          // Soft halo (no expensive ctx.shadowBlur in Safari)
          ctx.beginPath();
          ctx.arc(p.x, p.y, baseRadius * 2.1, 0, Math.PI * 2);
          ctx.fillStyle =
            i === 0
              ? `rgba(58, 214, 255, ${(pressed ? 0.3 : 0.22).toFixed(2)})`
              : `rgba(139, 92, 255, ${(alpha * 0.22).toFixed(3)})`;
          ctx.fill();

          // Core dot
          ctx.beginPath();
          ctx.arc(p.x, p.y, baseRadius, 0, Math.PI * 2);
          if (i === 0) {
            ctx.fillStyle = pressed ? '#3ad6ff' : '#ffffff';
          } else {
            const r = Math.round(196 + (58 - 196) * t);
            const g = Math.round(176 + (214 - 176) * t);
            ctx.fillStyle = `rgba(${r}, ${g}, 255, ${alpha.toFixed(3)})`;
          }
          ctx.fill();
        }
      }

      if (shown && (moving || idleFrames++ < 4)) {
        raf = requestAnimationFrame(draw);
      } else {
        lastTime = 0;
      }
    };

    const schedule = () => {
      idleFrames = 0;
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!shown) {
        shown = true;
        for (let i = 0; i < DOTS; i++) {
          pts[i].x = mouse.x;
          pts[i].y = mouse.y;
        }
      }
      schedule();
    };

    const onLeave = () => {
      shown = false;
      ctx.clearRect(0, 0, width, height);
    };

    const onDown = () => {
      pressed = true;
      if (shown) schedule();
    };

    const onUp = () => {
      pressed = false;
      if (shown) schedule();
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="rk-cursor-canvas" aria-hidden="true" />;
}
