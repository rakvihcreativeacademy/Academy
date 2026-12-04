import { ArrowUpRight } from 'lucide-react';
import Link from '@/components/SiteLink';
import { courses } from '@/lib/courses';
import { isCourseEnabled, resolveCourseStatus } from '@/lib/cms/schema';
import type { PageContent } from '@/lib/cms/schema';
import styles from './CoursesIndex.module.css';

/**
 * Plain, server-rendered list of every course (title, one line, link to its public page).
 * Shown to everyone so Google sees real content on /courses; fees and syllabus stay behind login.
 */
export default function CoursesIndex({ sections }: { sections: PageContent['sections'] }) {
  const known = new Set(courses.map(c => c.slug));
  const items = sections.flatMap(s => s.items).filter(it => it.slug && known.has(it.slug) && isCourseEnabled(it));
  if (!items.length) return null;
  return (
    <section className={styles.sec} aria-labelledby="course-index-title">
      <div className={`pm-wrap ${styles.wrap}`}>
        <h2 id="course-index-title" className={styles.title}>All {items.length} courses</h2>
        <ul className={styles.list}>
          {items.map(it => {
            const live = resolveCourseStatus(it) === 'live';
            const line = courses.find(c => c.slug === it.slug)?.description || it.description;
            return (
              <li key={it.slug}>
                <Link href={`/courses/${it.slug}`} className={styles.item}>
                  <span className={`${styles.status} ${live ? styles.live : ''}`}>{live ? 'Live now' : 'Upcoming'}</span>
                  <strong>{it.title}</strong>
                  <span className={styles.line}>{line}</span>
                  <span className={styles.more}>Course details <ArrowUpRight size={15} aria-hidden="true" /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
