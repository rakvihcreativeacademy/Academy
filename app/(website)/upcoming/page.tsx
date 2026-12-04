import { pageMeta } from '@/lib/seo';
import { ArrowUpRight } from 'lucide-react';
import Link from '@/components/SiteLink';
import { isCourseEnabled, resolveCourseStatus } from '@/lib/cms/schema';
import { getPageContent } from '@/lib/cms/server';
import { courseImages } from '@/lib/course-images';
import { fontVars, heroFontVars } from '@/lib/fonts';
import styles from './upcoming.module.css';
import NeonHero from '@/components/p/NeonHero';
import NeonLoader from '@/components/p/NeonLoader';
import UpcomingCoursesSection, { type UpcomingCourseCard } from '@/components/p/UpcomingCoursesSection';

export const metadata = pageMeta({ title: 'Upcoming Creative Courses and Batches', path: '/upcoming', description: 'See which RAKVIH Digital courses open next in Bengaluru: camera, photography, film, motion graphics, sound, content and AI. Get notified.' });

// Statically cached and refreshed on admin publish or every 5 minutes.
export const revalidate = 3600;

export default async function UpcomingPage() {
  const { sections } = await getPageContent('courses');
  const all = sections.flatMap(section => section.items).filter(isCourseEnabled);
  const courses = all.filter(course => resolveCourseStatus(course) === 'upcoming');
  const live = all.find(course => resolveCourseStatus(course) === 'live');

  const cards: UpcomingCourseCard[] = courses.map((course, index) => {
    const artwork = courseImages[course.slug ?? ''];
    return {
      id: course.slug || `upcoming-${index}`,
      title: course.title,
      description: course.description,
      image: course.image || artwork?.src,
      imageAlt: artwork?.alt ?? '',
      topics: (course.details ?? []).slice(0, 4),
    };
  });

  return (
    <main className={`pm-page upcoming-page ${styles.page} ${fontVars} ${heroFontVars}`}>
      <NeonHero
        word="Upcoming"
        pill={`${courses.length} new courses on the way`}
        title="What's coming"
        italic="next at RAKVIH"
        lede="New programmes in camera, photography, film, motion, sound, content and AI. Tap Notify me on any course and we'll tell you the moment admissions open."
        visual={<NeonLoader variant="tiles" />}
        jumps={[]}
      >
        <a className={styles.btn} href="#courses">See upcoming courses <ArrowUpRight size={18} /></a>
        {live && <Link className={styles.ghost} href={`/courses${live.slug ? `#${live.slug}` : ''}`}>Join our live course</Link>}
      </NeonHero>

      <UpcomingCoursesSection courses={cards} />
    </main>
  );
}
