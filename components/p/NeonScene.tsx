import styles from './NeonScene.module.css';

export type SceneVariant = 'silk' | 'silkViolet' | 'bloom' | 'bloomPink' | 'aurora' | 'prism' | 'dunes' | 'orbs' | 'flow' | 'flowBlue' | 'flowPink' | 'flowViolet' | 'flowTeal' | 'flowSpiral' | 'flowRibbon' | 'flowMesh' | 'flowInfinity' | 'flowSeal';

/** Wavy-edged circle path: r(θ) = R · (1 + a · sin(kθ)) */
function scallopPath(cx: number, cy: number, r: number, amp: number, lobes: number) {
  const pts: string[] = [];
  for (let i = 0; i <= 240; i++) {
    const t = (i / 240) * Math.PI * 2;
    const rr = r * (1 + amp * Math.sin(lobes * t));
    pts.push(`${(cx + rr * Math.cos(t)).toFixed(1)},${(cy + rr * Math.sin(t)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

const PALETTES = {
  silk: { a: '#0418ff', b: '#2f6bff', c: '#8fd0ff', edge: '#6fb4ff' },
  silkViolet: { a: '#3b0bd6', b: '#7b39fc', c: '#e09cff', edge: '#c49bff' },
  bloom: { bg1: '#d9a9de', bg2: '#7a5fc6', bg3: '#1b1442', f1: '#c7a6ff', f2: '#6f7dff', f3: '#1c1f8f', f4: '#05051f', lobes: 11 },
  bloomPink: { bg1: '#f0a8d8', bg2: '#9a4fd0', bg3: '#220c3c', f1: '#ffb3e6', f2: '#b06bff', f3: '#4a1fb8', f4: '#0a0420', lobes: 9 },
};


/** Aurora curtains, prism light, layered dunes, or soft glowing orbs. */
function SoftScene({ variant }: { variant: 'aurora' | 'prism' | 'dunes' | 'orbs' }) {
  const id = variant;
  if (variant === 'aurora') return (
    <div className={styles.stage} aria-hidden="true">
      <svg className={styles.svg} viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`${id}-a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3ad6ff" stopOpacity="0" /><stop offset=".45" stopColor="#3ad6ff" /><stop offset="1" stopColor="#7b39fc" stopOpacity="0" /></linearGradient>
          <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c04bff" stopOpacity="0" /><stop offset=".5" stopColor="#8b5cff" /><stop offset="1" stopColor="#3a8bff" stopOpacity="0" /></linearGradient>
          <filter id={`${id}-blur`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="34" /></filter>
        </defs>
        <rect width="800" height="1000" fill="#020311" />
        <g filter={`url(#${id}-blur)`} className={styles.wave1}>
          <path fill={`url(#${id}-a)`} opacity=".85" d="M120 80 C260 260 160 460 320 640 C420 760 380 880 460 980 L560 980 C480 860 540 740 440 620 C300 450 380 270 240 80 Z" />
        </g>
        <g filter={`url(#${id}-blur)`} className={styles.wave2}>
          <path fill={`url(#${id}-b)`} opacity=".9" d="M380 40 C520 240 420 440 580 620 C680 740 640 880 720 980 L820 980 C740 860 800 720 700 600 C560 430 640 250 500 40 Z" />
        </g>
        <g filter={`url(#${id}-blur)`} className={styles.wave1}>
          <path fill={`url(#${id}-a)`} opacity=".5" d="M600 120 C700 300 640 480 760 660 L840 660 C740 480 800 300 700 120 Z" />
        </g>
      </svg>
      <span className={styles.vignette} />
    </div>
  );
  if (variant === 'prism') return (
    <div className={styles.stage} aria-hidden="true">
      <svg className={styles.svg} viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset=".4" stopColor="#bfe8ff" stopOpacity=".9" /><stop offset="1" stopColor="#ffffff" stopOpacity=".2" /></linearGradient>
          <linearGradient id={`${id}-spec`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3ad6ff" /><stop offset=".35" stopColor="#8b5cff" /><stop offset=".7" stopColor="#ff6ad5" /><stop offset="1" stopColor="#ffb86a" /></linearGradient>
          <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".22" /><stop offset="1" stopColor="#8b5cff" stopOpacity=".06" /></linearGradient>
          <filter id={`${id}-blur`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22" /></filter>
          <filter id={`${id}-soft`}><feGaussianBlur stdDeviation="6" /></filter>
        </defs>
        <rect width="800" height="1000" fill="#03020c" />
        <path d="M-40 520 L420 500 L420 530 L-40 560 Z" fill={`url(#${id}-beam)`} filter={`url(#${id}-soft)`} />
        <g className={styles.fan}><path d="M470 500 L900 260 L900 900 L470 540 Z" fill={`url(#${id}-spec)`} opacity=".75" filter={`url(#${id}-blur)`} /></g>
        <polygon className={styles.prismShape} points="440,330 600,640 280,640" fill={`url(#${id}-glass)`} stroke="#d9ccff" strokeOpacity=".55" strokeWidth="2" />
        <polygon points="440,330 600,640 280,640" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1" filter={`url(#${id}-soft)`} />
      </svg>
      <span className={styles.vignette} />
    </div>
  );
  if (variant === 'dunes') return (
    <div className={styles.stage} style={{ background: 'linear-gradient(180deg, #0b0628 0%, #1a0f4a 45%, #05030d 100%)' }} aria-hidden="true">
      <svg className={styles.svg} viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          {[['d1', '#5b3fd6', '#2a1a7a'], ['d2', '#7b39fc', '#1f1260'], ['d3', '#3a8bff', '#14104a'], ['d4', '#c04bff', '#120a36']].map(([k, a, b]) => (
            <linearGradient key={k} id={`${id}-${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} stopOpacity=".2" /></linearGradient>
          ))}
          <radialGradient id={`${id}-moon`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffe6ff" /><stop offset=".5" stopColor="#c49bff" stopOpacity=".6" /><stop offset="1" stopColor="#8b5cff" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx="560" cy="300" r="150" fill={`url(#${id}-moon)`} className={styles.pulse} />
        <path className={styles.wave2} fill={`url(#${id}-d1)`} opacity=".7" d="M-60 520 C140 440 300 600 480 520 C620 460 720 500 860 450 L860 1000 L-60 1000 Z" />
        <path className={styles.wave1} fill={`url(#${id}-d2)`} opacity=".8" d="M-60 620 C120 560 280 700 460 630 C620 570 740 640 860 590 L860 1000 L-60 1000 Z" />
        <path className={styles.wave2} fill={`url(#${id}-d3)`} opacity=".85" d="M-60 730 C160 670 320 800 520 740 C660 700 760 760 860 720 L860 1000 L-60 1000 Z" />
        <path className={styles.wave1} fill={`url(#${id}-d4)`} d="M-60 840 C140 790 340 900 540 850 C680 815 780 870 860 840 L860 1000 L-60 1000 Z" />
      </svg>
    </div>
  );
  return (
    <div className={styles.stage} style={{ background: '#04030e' }} aria-hidden="true">
      <span className={`${styles.orb} ${styles.o1}`} />
      <span className={`${styles.orb} ${styles.o2}`} />
      <span className={`${styles.orb} ${styles.o3}`} />
      <span className={`${styles.orb} ${styles.o4}`} />
      <span className={styles.grain} />
      <span className={styles.vignette} />
    </div>
  );
}

/** Moving neon-thread banners, one arrangement per page. */
type Shape = 'converge' | 'vortex' | 'warp' | 'sine' | 'fountain' | 'spiral' | 'ribbon' | 'mesh' | 'infinity' | 'seal';
const FLOWS = {
  flow:       { shape: 'converge', c: ['#3ad6ff', '#8b5cff', '#ff6ad5'], core: '#c49bff', bg: '#120a33' }, // Contact
  flowBlue:   { shape: 'vortex',   c: ['#2f6bff', '#3ad6ff', '#bfe8ff'], core: '#9be8ff', bg: '#06123a' },
  flowPink:   { shape: 'warp',     c: ['#8b5cff', '#ff6ad5', '#ffb3e6'], core: '#ffc4ef', bg: '#220a33' }, // Upcoming
  flowViolet: { shape: 'sine',     c: ['#5b3fd6', '#a98bff', '#e6d6ff'], core: '#d9c8ff', bg: '#150a3a' }, // Podcast
  flowTeal:   { shape: 'fountain', c: ['#3ad6ff', '#3a8bff', '#8b5cff'], core: '#aef1ff', bg: '#04182a' },
  flowInfinity: { shape: 'infinity', c: ['#3ad6ff', '#8b5cff', '#ff6ad5'], core: '#c49bff', bg: '#120a33' },
  flowSeal:   { shape: 'seal',     c: ['#3ad6ff', '#8b5cff', '#ffc4ef'], core: '#e6d6ff', bg: '#0f0a35' }, // Terms (guilloché seal)
  flowSpiral: { shape: 'spiral',   c: ['#3ad6ff', '#8b5cff', '#c04bff'], core: '#d9c8ff', bg: '#0e0a33' }, // About
  flowRibbon: { shape: 'ribbon',   c: ['#7b39fc', '#3a8bff', '#9be8ff'], core: '#bfe8ff', bg: '#08103a' }, // Privacy
  flowMesh:   { shape: 'mesh',     c: ['#8b5cff', '#ff6ad5', '#3ad6ff'], core: '#ffc4ef', bg: '#1a0a33' }, // Courses
} as const satisfies Record<string, { shape: Shape; c: readonly [string, string, string]; core: string; bg: string }>;
type FlowKey = keyof typeof FLOWS;
const isFlow = (v: string): v is FlowKey => v in FLOWS;
const f1 = (n: number) => n.toFixed(1);

/** Paths for each arrangement, plus where the glowing core sits (null = no core). */
function shapePaths(shape: Shape): { d: string[]; core: [number, number] | null; spin?: boolean } {
  const d: string[] = [];
  switch (shape) {
    case 'converge':
      for (let i = 0; i < 22; i++) { const t = i / 21, y0 = 120 + t * 760, y1 = 470 + (t - .5) * 120, y2 = 60 + t * 880;
        d.push(`M-60 ${f1(y0)} C220 ${f1(y0)} 300 ${f1(y1)} 420 ${f1(y1)} S620 ${f1(y2)} 860 ${f1(y2)}`); }
      return { d, core: [420, 470] };
    case 'vortex': // tilted orbit ellipses around a core, slowly spinning
      for (let i = 0; i < 18; i++) { const rx = 90 + i * 22, ry = rx * .32, a = -24 + i * 6;
        d.push(`M${f1(420 - rx)} 500 a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0 a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0` + `|${a}`); }
      return { d, core: [420, 500], spin: true };
    case 'warp': // radial rays shooting out of a centre point
      for (let i = 0; i < 48; i++) { const t = (i / 48) * Math.PI * 2, r0 = 40 + (i % 3) * 20, r1 = 900;
        d.push(`M${f1(460 + Math.cos(t) * r0)} ${f1(480 + Math.sin(t) * r0)} L${f1(460 + Math.cos(t) * r1)} ${f1(480 + Math.sin(t) * r1)}`); }
      return { d, core: [460, 480] };
    case 'sine': // stacked sound waves
      for (let i = 0; i < 20; i++) { const y = 200 + i * 32, amp = 30 + Math.sin(i * .5) * 60, k = .012 + (i % 4) * .002; let p = `M-40 ${f1(y)}`;
        for (let x = -40; x <= 860; x += 20) p += ` L${x} ${f1(y + Math.sin(x * k + i * .6) * amp * Math.sin((x + 40) / 900 * Math.PI))}`; d.push(p); }
      return { d, core: null };
    case 'fountain': // curves spraying up and out from the bottom
      for (let i = 0; i < 26; i++) { const t = (i / 25) * 2 - 1, ex = 440 + t * 560, ey = 40 + Math.abs(t) * 320;
        d.push(`M440 1040 C440 760 ${f1(440 + t * 200)} 420 ${f1(ex)} ${f1(ey)}`); }
      return { d, core: [440, 980] };
    case 'spiral': // galaxy arms
      for (let arm = 0; arm < 6; arm++) for (let j = 0; j < 3; j++) { let p = ''; const off = arm * (Math.PI / 3) + j * .09;
        for (let s2 = 0; s2 <= 60; s2++) { const th = s2 * .11 + off, r = 18 * Math.exp(.055 * s2 * 1.1) + j * 6; p += `${s2 ? 'L' : 'M'}${f1(430 + Math.cos(th) * r)} ${f1(500 + Math.sin(th) * r * .8)} `; }
        d.push(p.trim()); }
      return { d, core: [430, 500], spin: true };
    case 'ribbon': // one twisting bundle running diagonally
      for (let i = 0; i < 24; i++) { const o = (i - 12) * 9;
        d.push(`M-60 ${f1(900 + o)} C200 ${f1(860 - o * 2)} 260 ${f1(300 + o * 2)} 480 ${f1(380 + o)} S760 ${f1(-20 - o)} 880 ${f1(60 + o)}`); }
      return { d, core: null };
    case 'infinity': // two bundles of threads looping through a glowing centre (lemniscate)
      for (let i = 0; i < 22; i++) {
        const a = 200 + i * 6, sy = .56 + (i % 5) * .06, rot = (i - 11) * 1.2; let p = '';
        for (let k = 0; k <= 140; k++) { const t = (k / 140) * Math.PI * 2, den = 1 + Math.sin(t) ** 2;
          p += `${k ? 'L' : 'M'}${f1(420 + (a * Math.cos(t)) / den)} ${f1(520 + ((a * Math.sin(t) * Math.cos(t)) / den) * sy * 1.5)} `; }
        d.push(p.trim() + `|${f1(rot)}`);
      }
      return { d, core: [420, 520] };
    case 'seal': { // guilloché rosette, like the fine woven pattern on certificates and banknotes
      const bands: [number, number, number][] = [[92, 16, 10], [168, 24, 16], [246, 28, 22]]; // [base radius, wave depth, waves per turn]
      bands.forEach(([rb, amp, k], bi) => {
        for (let ph = 0; ph < 6; ph++) { let p = '';
          for (let s2 = 0; s2 <= 360; s2++) { const t = (s2 / 360) * Math.PI * 2, r = rb + amp * Math.sin(k * t + (ph / 6) * Math.PI * 2 / 1.5 + bi);
            p += `${s2 ? 'L' : 'M'}${f1(420 + Math.cos(t) * r)} ${f1(500 + Math.sin(t) * r)} `; }
          d.push(p.trim() + 'Z'); }
      });
      [56, 130, 210, 290].forEach(r => d.push(`M${420 - r} 500 a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0`)); // fine framing rings
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; // short ticks round the outside, like a seal edge
        d.push(`M${f1(420 + Math.cos(a) * 300)} ${f1(500 + Math.sin(a) * 300)} L${f1(420 + Math.cos(a) * 318)} ${f1(500 + Math.sin(a) * 318)}`); }
      return { d, core: [420, 500], spin: true };
    }
    case 'mesh': // perspective wavy grid
      for (let i = 0; i < 14; i++) { const y = 380 + Math.pow(i / 13, 1.6) * 660; let p = '';
        for (let x = -40; x <= 860; x += 20) p += `${x === -40 ? 'M' : 'L'}${x} ${f1(y + Math.sin(x * .012 + i * .5) * (10 + i * 3))} `; d.push(p.trim()); }
      for (let i = 0; i < 16; i++) { const t = i / 15; d.push(`M${f1(400 + (t - .5) * 160)} 380 L${f1(400 + (t - .5) * 1800)} 1040`); }
      return { d, core: [400, 330] };
  }
}

function FlowScene({ variant }: { variant: FlowKey }) {
  const f = FLOWS[variant];
  const id = `fl-${variant}`;
  const { d, core, spin } = shapePaths(f.shape);
  return (
    <div className={styles.stage} style={{ background: `radial-gradient(70% 60% at 55% 50%, ${f.bg} 0%, #04030e 70%)` }} aria-hidden="true">
      <svg className={styles.svg} viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={f.c[0]} stopOpacity=".15" />
            <stop offset=".3" stopColor={f.c[0]} />
            <stop offset=".6" stopColor={f.c[1]} />
            <stop offset="1" stopColor={f.c[2]} stopOpacity=".5" />
          </linearGradient>
          <radialGradient id={`${id}-core`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffffff" stopOpacity=".9" /><stop offset=".25" stopColor={f.core} stopOpacity=".6" /><stop offset="1" stopColor={f.c[1]} stopOpacity="0" /></radialGradient>
          <filter id={`${id}-glow`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        {core && <circle cx={core[0]} cy={core[1]} r="160" fill={`url(#${id}-core)`} className={styles.pulse} />}
        <g filter={`url(#${id}-glow)`} fill="none" stroke={`url(#${id}-g)`} className={spin ? styles.spinSlow : undefined} style={core ? { transformOrigin: `${core[0]}px ${core[1]}px` } : undefined}>
          {d.map((raw, i) => {
            const [path, rot] = raw.split('|');
            return <path key={i} d={path} strokeWidth={i % 4 === 0 ? 1.6 : .9} opacity={.35 + (i % 5) * .13} className={f.shape === 'warp' ? styles.ray : styles.thread}
              transform={rot && core ? `rotate(${rot} ${core[0]} ${core[1]})` : undefined} style={{ animationDelay: `${(i % 7) * -1.3}s` }} />;
          })}
        </g>
      </svg>
      <span className={styles.vignette} />
    </div>
  );
}

/** Soft, code-drawn banner art (SVG + CSS, no image files). */
export default function NeonScene({ variant }: { variant: SceneVariant }) {
  if (isFlow(variant)) return <FlowScene variant={variant} />;
  if (variant === 'aurora' || variant === 'prism' || variant === 'dunes' || variant === 'orbs') return <SoftScene variant={variant} />;
  if (variant === 'silk' || variant === 'silkViolet') {
    const p = PALETTES[variant];
    const id = variant;
    return (
      <div className={styles.stage} aria-hidden="true">
        <svg className={styles.svg} viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={`${id}-band`} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor={p.a} stopOpacity=".2" />
              <stop offset=".38" stopColor={p.a} />
              <stop offset=".62" stopColor={p.b} />
              <stop offset=".85" stopColor={p.c} />
              <stop offset="1" stopColor={p.c} stopOpacity=".3" />
            </linearGradient>
            <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#02030c" stopOpacity=".7" />
              <stop offset=".35" stopColor="#000" />
            </linearGradient>
            <filter id={`${id}-blur`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="46" /></filter>
            <filter id={`${id}-soft`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.5" /></filter>
          </defs>
          <rect width="800" height="1000" fill="#000" />
          <g className={styles.drift}>
            <path filter={`url(#${id}-blur)`} fill={`url(#${id}-band)`} d="M-140 980 C120 760 360 360 940 120 L940 520 C640 600 340 900 60 1160 Z" />
            <path filter={`url(#${id}-blur)`} fill={p.c} opacity=".35" d="M420 470 C520 420 640 380 760 360 L760 520 C640 540 520 600 430 650 Z" />
          </g>
          {/* crisp curved edges, like light falling over folded silk */}
          <path className={styles.sway} fill={`url(#${id}-dark)`} stroke={p.edge} strokeOpacity=".35" strokeWidth="1.5" filter={`url(#${id}-soft)`}
            d="M940 470 C720 500 520 690 300 1080 L940 1080 Z" />
          <path className={styles.swayB} fill="#000" fillOpacity=".86" stroke={p.edge} strokeOpacity=".22" strokeWidth="1.2" filter={`url(#${id}-soft)`}
            d="M-140 560 C120 540 360 330 600 -40 L-140 -40 Z" />
        </svg>
      </div>
    );
  }

  const p = PALETTES[variant];
  const id = variant;
  return (
    <div className={styles.stage} style={{ background: `radial-gradient(120% 90% at 0% 0%, ${p.bg1} 0%, ${p.bg2} 32%, ${p.bg3} 62%, #000 100%)` }} aria-hidden="true">
      <svg className={styles.svg} viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`${id}-fill`} x1=".15" y1="0" x2=".7" y2="1">
            <stop offset="0" stopColor={p.f1} />
            <stop offset=".35" stopColor={p.f2} />
            <stop offset=".7" stopColor={p.f3} />
            <stop offset="1" stopColor={p.f4} />
          </linearGradient>
          <radialGradient id={`${id}-shine`} cx=".72" cy=".2" r=".5">
            <stop offset="0" stopColor="#fff" stopOpacity=".35" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <filter id={`${id}-glow`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="30" /></filter>
        </defs>
        <g className={styles.spin}>
          <path d={scallopPath(560, 500, 270, 0.045, p.lobes)} fill={p.f2} opacity=".35" filter={`url(#${id}-glow)`} />
          <path d={scallopPath(560, 500, 252, 0.05, p.lobes)} fill={`url(#${id}-fill)`} />
          <path d={scallopPath(560, 500, 252, 0.05, p.lobes)} fill={`url(#${id}-shine)`} />
        </g>
      </svg>
      <span className={styles.vignette} />
    </div>
  );
}
