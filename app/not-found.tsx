import Link from '@/components/SiteLink';
import { fontVars, heroFontVars } from '@/lib/fonts';
import styles from './not-found.module.css';

/** 404 — "out of frame": a camera viewfinder that has lost its subject. */
export default function NotFound() {
  return (
    <main className={`${styles.page} ${fontVars} ${heroFontVars}`}>
      <span className={styles.glowA} aria-hidden="true" />
      <span className={styles.glowB} aria-hidden="true" />
      <span className={styles.grid} aria-hidden="true" />

      <Link href="/" className={styles.logo} aria-label="RAKVIH Digital home">
        <img src="/brand/rakvih-digital-neon.png" alt="RAKVIH Digital" width={1600} height={533} />
      </Link>

      <section className={styles.frame} aria-labelledby="nf-title">
        <i className={`${styles.corner} ${styles.tl}`} aria-hidden="true" />
        <i className={`${styles.corner} ${styles.tr}`} aria-hidden="true" />
        <i className={`${styles.corner} ${styles.bl}`} aria-hidden="true" />
        <i className={`${styles.corner} ${styles.br}`} aria-hidden="true" />
        <div className={styles.hud} aria-hidden="true">
          <span className={styles.rec}><b /> REC</span>
          <span>00:04:04:04</span>
        </div>

        <p className={styles.code} aria-hidden="true">404</p>
        <p className={styles.kicker}>404 / OUT OF FRAME</p>
        <h1 id="nf-title">Let&rsquo;s find <em>your way back.</em></h1>
        <p className={styles.lede}>This shot didn&rsquo;t make the final cut. The page may have moved, or the link may be wrong.</p>

        <div className={styles.actions}>
          <Link href="/" className={styles.primary}>Back to the academy ↗</Link>
          <Link href="/contact" className={styles.ghost}>Contact us</Link>
        </div>
        <nav className={styles.links} aria-label="Popular pages">
          <Link href="/courses">Courses</Link><Link href="/upcoming">Upcoming</Link><Link href="/podcast-studio">Podcast Studio</Link><Link href="/about">About</Link>
        </nav>
        <div className={styles.hudBottom} aria-hidden="true"><span>ISO 800</span><span>f/2.8</span><span>1/50</span><span>4K · 24fps</span></div>
      </section>
    </main>
  );
}
