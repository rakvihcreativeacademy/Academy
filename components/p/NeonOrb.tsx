import styles from './NeonOrb.module.css';

/**
 * Glowing planet / eclipse visual made only with CSS (no image):
 * dark sphere, bright pink-violet rim, outer halo, a highlight that travels along the rim,
 * and soft blue/pink light streaks drifting inside.
 */
export default function NeonOrb({ className }: { className?: string }) {
  return (
    <div className={`${styles.stage} ${className ?? ''}`} aria-hidden="true">
      <span className={styles.haze} />
      <span className={styles.orb}>
        <span className={styles.rim} />
        <span className={styles.sweep} />
        <span className={styles.inner} />
        <span className={`${styles.streak} ${styles.s1}`} />
        <span className={`${styles.streak} ${styles.s2}`} />
        <span className={`${styles.streak} ${styles.s3}`} />
      </span>
      <span className={styles.stars} />
    </div>
  );
}
