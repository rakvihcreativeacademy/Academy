import type { CSSProperties, ReactNode } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { heroFontVars } from '@/lib/fonts';
import styles from './NeonHero.module.css';
import DockScroller from './DockScroller';

export type HeroJump = { id: string; label: string };
export type HeroOffer = {
  badge: string;
  text: string;
  href?: string;
};

/**
 * Shared banner for the inner pages (Courses, Podcast Studio, Upcoming, Careers):
 * full-bleed neon photo, giant outlined watermark word, centred headline, and a frosted-glass
 * "jump to" dock floating over the bottom edge (replaces the old tab strip).
 */
export default function NeonHero({ word, pill, title, italic, lede, image, visual, noWaves = false, jumps = [], offer = null, children }: {
  /** hide the drifting background wave lines */
  noWaves?: boolean;
  word: string; pill: string; title: string; italic?: string; lede?: string; image?: string;
  /** custom code-drawn visual shown instead of the photo */
  visual?: ReactNode;
  jumps?: HeroJump[];
  /** optional compact offer tab shown next to the eyebrow pill when an offer is active */
  offer?: HeroOffer | null;
  children?: ReactNode;
}) {
  return (
    <section className={`${styles.hero} ${jumps.length ? '' : styles.noDock} ${heroFontVars}`} data-hero data-dark data-media>
      <div className={`${styles.media} ${visual ? styles.mediaVisual : ''}`} aria-hidden="true">{visual ?? (image && <img src={image} alt="" fetchPriority="high" decoding="async" />)}</div>
      <span className={styles.shade} aria-hidden="true" />
      {!noWaves && <span className={styles.waves} aria-hidden="true" />}

      <div className={`pm-wrap ${styles.inner}`}>
        <div className={styles.pillRow}>
          <span className={styles.pill}><i /> {pill}</span>
          {offer && (
            <a href={offer.href || '#packages'} className={styles.offerTab}>
              <span className={styles.offerDot} aria-hidden="true" />
              <span className={styles.offerBadge}>{offer.badge}</span>
              <span className={styles.offerText}>{offer.text}</span>
              <ArrowUpRight size={14} className={styles.offerArrow} aria-hidden="true" />
            </a>
          )}
        </div>
        <h1 className={styles.title}>{title}{italic && <> <em>{italic}</em></>}</h1>
        {lede && <p className={styles.lede}>{lede}</p>}
        {children && <div className={styles.actions}>{children}</div>}
      </div>

      {jumps.length > 0 && (
        <nav className={`pm-wrap ${styles.dockWrap}`} aria-label={`${word}: jump to`}>
          <div className={styles.dock}>
            <span className={styles.dockLabel}><ArrowDown size={14} /> Jump to</span>
            <div className={styles.dockRow}>
              <DockScroller className={styles.dockLinks} btnClass={styles.dockBtn} prevClass={styles.dockPrev} nextClass={styles.dockNext}>
                {jumps.map((j, i) => (
                  <a key={j.id} href={`#${j.id}`} style={{ '--i': i } as CSSProperties}>
                    <b>{String(i + 1).padStart(2, '0')}</b>{j.label}
                  </a>
                ))}
              </DockScroller>
            </div>
          </div>
        </nav>
      )}
    </section>
  );
}
