import type { CSSProperties } from 'react';
import styles from './NeonLoader.module.css';

export type LoaderVariant = 'waveform' | 'growth' | 'frames' | 'tiles';

/** One sine period repeated, so the path can scroll seamlessly (width 1600 = 2 × 800). */
function wavePath(amp: number, len: number, y: number) {
  let d = `M0 ${y}`;
  for (let x = 0; x <= 1600; x += 10) d += ` L${x} ${(y + Math.sin((x / len) * Math.PI * 2) * amp).toFixed(1)}`;
  return d;
}

/**
 * Pure CSS/SVG banner art (no images, no circles):
 *  waveform – layered glowing audio waves scrolling at different speeds (Podcast Studio)
 *  growth   – neon bars rising one after another with a trend line climbing above them (Careers)
 *  frames   – rounded screens flying out of a 3D tunnel toward the viewer (Upcoming)
 */
export default function NeonLoader({ variant }: { variant: LoaderVariant }) {
  if (variant === 'waveform') {
    const waves = [
      { amp: 140, len: 400, c: '#ff6ad5', w: 3, s: 7 },
      { amp: 100, len: 800, c: '#8b5cff', w: 2.5, s: 11 },
      { amp: 170, len: 533.33, c: '#3ad6ff', w: 2, s: 9 },
      { amp: 60, len: 266.67, c: '#c49bff', w: 1.5, s: 5 },
      { amp: 120, len: 800, c: '#ff9cf2', w: 1, s: 14 },
    ];
    return (
      <div className={`${styles.stage} ${styles.wfStage}`} aria-hidden="true">
        <span className={styles.wfGlow} />
        {waves.map((w, i) => (
          <svg key={i} className={styles.wave} viewBox="0 0 1600 600" preserveAspectRatio="none" style={{ '--s': `${w.s}s`, '--o': i % 2 ? 'reverse' : 'normal' } as CSSProperties}>
            <path d={wavePath(w.amp, w.len, 300)} fill="none" stroke={w.c} strokeWidth={w.w} strokeLinecap="round" />
          </svg>
        ))}
        <div className={styles.meter}>{Array.from({ length: 40 }, (_, i) => <i key={i} style={{ '--d': `${(i % 10) * -0.13}s`, '--h': `${25 + Math.round(Math.abs(Math.sin(i * 0.55)) * 75)}%` } as CSSProperties} />)}</div>
      </div>
    );
  }

  if (variant === 'growth') {
    const bars = [18, 26, 22, 34, 31, 44, 40, 55, 52, 66, 63, 78];
    const pts = bars.map((h, i) => `${(i + 0.5) * (100 / bars.length)},${100 - h - 6}`).join(' ');
    return (
      <div className={`${styles.stage} ${styles.grStage}`} aria-hidden="true">
        <div className={styles.chart}>
          <div className={styles.gridLines}><i /><i /><i /><i /></div>
          <div className={styles.bars}>
            {bars.map((h, i) => <span key={i} className={styles.gBar} style={{ '--h': `${h}%`, '--d': `${i * 0.12}s` } as CSSProperties}><b /></span>)}
          </div>
          <svg className={styles.trend} viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline points={pts} fill="none" stroke="url(#gr-line)" strokeWidth="0.8" vectorEffect="non-scaling-stroke" pathLength={1} className={styles.trendLine} />
            <defs><linearGradient id="gr-line" x1="0" x2="1"><stop offset="0" stopColor="#3ad6ff" /><stop offset="1" stopColor="#ff9cf2" /></linearGradient></defs>
          </svg>
          <span className={styles.arrow}>▲</span>
        </div>
        {Array.from({ length: 16 }, (_, i) => <span key={i} className={styles.rise} style={{ left: `${8 + ((i * 41) % 86)}%`, animationDelay: `${(i * 0.6) % 7}s` } as CSSProperties} />)}
      </div>
    );
  }

  if (variant === 'tiles') {
    const cols = 9, rows = 6;
    return (
      <div className={`${styles.stage} ${styles.tlStage}`} aria-hidden="true">
        <div className={styles.tileGrid} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols * rows }, (_, i) => {
            const c = i % cols, r = Math.floor(i / cols);
            const soon = i === 3 * cols + 5 || i === 1 * cols + 2 || i === 4 * cols + 7;
            return <span key={i} className={`${styles.tile} ${soon ? styles.tileSoon : ''}`} style={{ '--d': `${(c + r) * 0.18}s` } as CSSProperties}>{soon && <b>SOON</b>}</span>;
          })}
        </div>
        <span className={styles.tlGlow} />
      </div>
    );
  }

  return (
    <div className={`${styles.stage} ${styles.frStage}`} aria-hidden="true">
      <div className={styles.tunnel}>
        {Array.from({ length: 9 }, (_, i) => <span key={i} className={styles.frame} style={{ animationDelay: `${i * -0.9}s` } as CSSProperties} />)}
      </div>
      <span className={styles.frGlow} />
    </div>
  );
}
