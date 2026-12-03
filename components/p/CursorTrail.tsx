'use client';
import { useEffect, useRef } from 'react';

const DOTS = 10;

/**
 * Pure GPU-composited cursor trail using tiny radial-gradient transform3d layers.
 * Zero full-viewport canvas uploads, zero box-shadow, zero CSS filter blur — stays
 * buttery 60/120fps on macOS Safari Retina displays as well as Chrome and Firefox.
 * Desktop (fine pointer) only; disabled for touch and reduced-motion users.
 */
export default function CursorTrail() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    if (
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const els = Array.from(layer.children) as HTMLSpanElement[];
    if (els.length !== DOTS) return;

    const pts = Array.from({ length: DOTS }, () => ({ x: -120, y: -120 }));
    const mouse = { x: -120, y: -120 };
    let raf = 0;
    let lastTime = 0;
    let shown = false;
    let pressed = false;
    let idleFrames = 0;

    const setVisibility = (visible: boolean) => {
      layer.style.opacity = visible ? '1' : '0';
    };

    const draw = (now: number) => {
      raf = 0;
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;

      // Frame-rate independent exponential smoothing (60Hz / 120Hz ProMotion identical)
      const leadFollow = 1 - Math.exp(-42 * dt);
      const trailFollow = 1 - Math.exp(-28 * dt);

      let tx = mouse.x;
      let ty = mouse.y;
      let moving = false;

      for (let i = 0; i < DOTS; i++) {
        const p = pts[i];
        const k = i === 0 ? leadFollow : trailFollow;
        const nx = p.x + (tx - p.x) * k;
        const ny = p.y + (ty - p.y) * k;
        if (Math.abs(nx - p.x) > 0.12 || Math.abs(ny - p.y) > 0.12) moving = true;
        p.x = nx;
        p.y = ny;
        tx = nx;
        ty = ny;

        const scale = i === 0 && pressed ? 1.32 : 1;
        els[i].style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0) scale(${scale})`;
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

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!shown) {
        shown = true;
        for (let i = 0; i < DOTS; i++) {
          pts[i].x = mouse.x;
          pts[i].y = mouse.y;
          els[i].style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0) scale(1)`;
        }
        setVisibility(true);
      }
      schedule();
    };

    const onLeave = () => {
      shown = false;
      setVisibility(false);
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pressed = true;
      if (shown) schedule();
    };

    const onUp = () => {
      pressed = false;
      if (shown) schedule();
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
    <div ref={layerRef} className="rk-cursor-layer" aria-hidden="true">
      {Array.from({ length: DOTS }, (_, i) => {
        const t = i / (DOTS - 1);
        const size = i === 0 ? 24 : Math.round(22 - t * 12);
        const opacity = i === 0 ? 1 : Number(Math.max(0.14, 0.92 - t * 0.78).toFixed(2));
        return (
          <span
            key={i}
            className={i === 0 ? 'rk-cursor-dot rk-cursor-dot--lead' : 'rk-cursor-dot'}
            style={{
              width: `${size}px`,
              height: `${size}px`,
              marginLeft: `${-size / 2}px`,
              marginTop: `${-size / 2}px`,
              opacity,
            }}
          />
        );
      })}
    </div>
  );
}
