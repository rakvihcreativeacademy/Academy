import { pageMeta } from '@/lib/seo';
import type { CSSProperties } from 'react';
import {
  ArrowRight, ArrowUpRight, Award, AudioLines, CalendarDays, Clapperboard, Film, MonitorPlay,
  Palette, Play, Scissors, Smartphone, UserCheck,
} from 'lucide-react';
import { fontVars, heroFontVars } from '@/lib/fonts';
import Link from '@/components/SiteLink';
import HomeCoursesCta from '@/components/p/HomeCoursesCta';
import HomeHeroVideo from '@/components/p/HomeHeroVideo';
import HomePlanJoinButton from '@/components/p/HomePlanJoinButton';
import NotifyButton from '@/components/p/NotifyButton';
import ScrollToSectionButton from '@/components/p/ScrollToSectionButton';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import CourseRail, { type RailCourse } from '@/components/p/CourseRail';
import { getPageContent } from '@/lib/cms/server';
import { isCourseEnabled, resolveCourseStatus } from '@/lib/cms/schema';
import { formatInr } from '@/lib/payments';
import { getVideoEditingOffering } from '@/lib/payments-server';
import EditingImagePreview from './EditingImagePreview';
import styles from './home-motion.module.css';

export const metadata = pageMeta({ title: 'Video Editing Course in Bengaluru | RAKVIH Digital', absoluteTitle: true, path: '/', description: '45-day Adobe Premiere Pro video editing course in Bengaluru with live project training and a certificate. Also: podcast studio and video production.' });


/** Shared section header: yellow pill label, big heading, short description. */
function Head({ id, eyebrow, title, text, center, className, children }: { id: string; eyebrow: string; title: string; text?: string; center?: boolean; className?: string; children?: React.ReactNode }) {
  return (
    <header className={`${styles.head} ${center ? styles.headCenter : ''} ${className || ''}`} data-v>
      <div>
        <span className={styles.eyebrow}><i />{eyebrow}</span>
        <h2 id={id}>{title}</h2>
      </div>
      {(text || children) && <div className={styles.headSide}>{text && <p>{text}</p>}{children}</div>}
    </header>
  );
}

/* Premiere Pro video used in the 45-days course section */

/* fallback pictures for courses that have no image set in the admin panel */
const courseImages: Record<string, string> = {
  'video-editing': '/images/banners/editing-timeline.webp',
  cinematography: '/images/course-cinematography.webp',
  photography: '/images/academy-photography.webp',
  filmmaking: '/images/academy-filmmaking.webp',
  'motion-graphics': '/images/course-motion-graphics.webp',
  'lighting-sound': '/images/course-lighting-sound.webp',
  'content-creation': '/images/course-content-creation.webp',
  'ai-creative': '/images/course-ai-creative.webp',
};

const phases = [
  { icon: MonitorPlay, title: 'Foundations', text: 'Premiere Pro interface, media management and your first clean cuts.' },
  { icon: Scissors, title: 'Story & pace', text: 'Editing techniques, transitions, rhythm and structure.' },
  { icon: Palette, title: 'Colour & sound', text: 'Colour correction and grading, audio sync and sound editing.' },
  { icon: Smartphone, title: 'Real formats', text: 'Reels, YouTube, wedding and commercial edits.' },
  { icon: Award, live: true, title: 'Live project', text: 'Edit a real project with trainer assistance, then receive your certificate.' },
];

const included = [
  { icon: CalendarDays, text: '45-days training program' },
  { icon: Clapperboard, text: 'Live project training' },
  { icon: UserCheck, text: 'Trainer assistance throughout' },
  { icon: MonitorPlay, text: 'Adobe Premiere Pro workflow' },
  { icon: Film, text: 'Portfolio-ready final edit' },
  { icon: Award, text: 'RAKVIH course-completion certificate' },
];

const advancedEditingTopics = [
  'Advanced timeline, multicam & proxy workflows',
  'Cinematic colour grading and shot matching',
  'Motion graphics, titles & visual effects',
  'Professional audio mixing and delivery',
];

const faqs = [
  { q: 'What software will I learn?', a: 'The course is built around Adobe Premiere Pro, covering editing, colour correction and grading, and sound editing.' },
  { q: 'What is the live project?', a: 'You will edit a real project from raw footage to final export, with your trainer guiding and reviewing your work at each stage.' },
  { q: 'Do I get a certificate?', a: 'Yes. When you complete the program you receive a RAKVIH course-completion certificate.' },
  { q: 'Is a job guaranteed after the course?', a: 'No. We offer placement assistance, subject to available opportunities. The live project and your final edits give you portfolio work to show.' },
  { q: 'How do I join the next batch?', a: 'Use the Join button on this page, or reach out via our Contact page and we will share the batch dates.' },
];

const editingSkills = [
  { key: 'edit', icon: Scissors, title: 'Edit', text: 'Trim clips and arrange them into a sequence that tells a clear story.' },
  { key: 'audio', icon: AudioLines, title: 'Audio', text: 'Clean up dialogue and balance music and sound effects.' },
  { key: 'coloring', icon: Palette, title: 'Coloring', text: 'Correct exposure, match shots, and grade colour to set the mood.' },
  { key: 'effects', icon: Film, title: 'Effects', text: 'Add titles, transitions and motion where they support the edit.' },
];

export default async function Home() {
<<<<<<< Updated upstream
  const [catalogue, offering] = await Promise.all([getPageContent('courses'), getVideoEditingOffering()]);
  // the full course list on the home page is only for signed-in students
  let signedIn = false;
  if (configured) {
    try { const db = await createClient(); signedIn = Boolean((await db.auth.getUser()).data.user); } catch { signedIn = false; }
  }
  const course = catalogue.sections.flatMap(section => section.items)
    .find(item => item.slug === offering.slug && isCourseEnabled(item));
  const canJoin = Boolean(course && resolveCourseStatus(course) === 'live' && offering.is_live && offering.enrollments_enabled);
  const detailsHref = course ? '/courses/video-editing' : '/upcoming';
  const fee = formatInr(offering.price_inr);
  const allCourses = catalogue.sections.flatMap(section => section.items).filter(isCourseEnabled);
  const scrollCourses: RailCourse[] = allCourses.map(item => {
    const upcoming = resolveCourseStatus(item) === 'upcoming';
    return {
      name: item.title,
      caption: item.description,
      image: item.image || courseImages[item.slug || ''] || '/images/banners/home-editing-first-v2.webp',
      href: upcoming ? '/upcoming' : `/courses${item.slug ? `#${item.slug}` : ''}`,
      upcoming,
    };
  });

  return (
    <main className={`${styles.home} ${fontVars} ${heroFontVars}`} data-home-page>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className={styles.hero} aria-labelledby="home-title" data-media>
        <HomeHeroVideo className={styles.heroScene} />
        <span className={styles.heroGrid} aria-hidden="true" />
        <div className={`pm-wrap ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <h1 id="home-title" className={`${styles.heroTitle} ${styles.heroTitleMerged}`}>
              <span className={styles.heroLine}>Professional <em>Video Editing</em> &amp;</span> <span className={styles.heroLine}><em>Podcast Studio</em></span>
            </h1>
            <p className={styles.heroSub}>
              Learn Premiere Pro on a live project and earn a certificate. Record in our multi&#8209;camera studio in Bengaluru.
            </p>
            <div className={styles.heroBtns}>
              {canJoin
                ? <HomePlanJoinButton offering={offering} className={styles.heroPrimary} />
                : <Link className={styles.heroPrimary} href="/contact?type=admission#enquire">Ask about training <ArrowUpRight size={18} /></Link>}
              <Link className={styles.heroSecondary} href={detailsHref}>Explore the course</Link>
              <Link className={styles.heroSecondary} href="/podcast-studio">Podcast Studio <ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>
            <ul className={styles.heroStats}>
              <li><strong>45</strong><span>Days program</span></li>
              <li><strong>Live</strong><span>Project training</span></li>
              <li><strong>{fee}</strong><span>Course fee</span></li>
            </ul>
          </div>
        </div>
        <span className={styles.scrollCue} aria-hidden="true"><i /></span>
      </section>

      {/* ── How the 45 days flow ─────────────────────────────── */}
      <section className={`${styles.sec} ${styles.secB}`} aria-labelledby="roadmap-title" data-media>
        <div className="pm-wrap">
          <Head id="roadmap-title" eyebrow="The 45-days journey" title="How the 45 days flow." text="Each stage builds on the last, and ends with a real project and your certificate." />
          <ol className={styles.phases}>
            {phases.map(({ icon: Icon, title, text, live }, i) => (
              <li key={title} className={styles.reveal} data-live={live} data-v style={{ '--i': i } as CSSProperties}>
                <div className={styles.phaseTop}>
                  <span className={styles.phaseNum}>{String(i + 1).padStart(2, '0')}</span>
                  <Icon size={20} aria-hidden="true" />
                </div>
                <h3>{live && <span className={styles.projectLiveDot} aria-hidden="true" />}{title}</h3>
                <p>{text}</p>
                <span className={styles.phaseBar} aria-hidden="true"><i style={{ width: `${((i + 1) / phases.length) * 100}%` }} /></span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {signedIn && <>
      {/* ── Courses: horizontal neon poster rail ───────────────── */}
      <section className={`${styles.sec} ${styles.coursesSec}`} aria-labelledby="courses-title" data-media>
        <div className="pm-wrap">
          <Head id="courses-title" className={`${styles.headStack} ${styles.headGlow}`} center eyebrow={`${scrollCourses.length} courses · live & upcoming`} title="The right course for any story." text="Professional training across editing, camera, photography, film and more. Start with our live course, and see what's coming next.">
            <Link className={styles.textLink} href="/courses">View all courses <ArrowRight size={16} /></Link>
          </Head>
          <CourseRail courses={scrollCourses} />
        </div>
      </section>
      </>}
      {!signedIn && <HomeCoursesCta count={scrollCourses.length} />}

      {/* ── 45-days Video Editing course (middle of the page) ─── */}
      <section id="course-plan" className={`${styles.sec} ${styles.secB}`} aria-labelledby="course-title" data-media>
        <div className="pm-wrap">
          <div className={`${styles.showcase} ${styles.reveal}`} data-v>
            <div className={styles.showVideo}>
              <EditingImagePreview />
            </div>
            <div className={styles.showCopy}>
              <div className={styles.showEyebrowRow}>
                <span className={`${styles.eyebrow} ${styles.eyebrowLive}`}><i />{canJoin ? 'Live course · Enrolling now' : 'Live course · Next batch'}</span>
                <ScrollToSectionButton targetId="plans" className={styles.showJoinBtn}>Join now <ArrowUpRight size={15} aria-hidden="true" /></ScrollToSectionButton>
              </div>
              <h2 id="course-title">{course?.title || offering.title}</h2>
              <p className={styles.showSub}>Find the story in every frame. Turn raw footage into work that moves people.</p>
              <ul className={styles.showList}>
                <li><span><CalendarDays size={18} aria-hidden="true" /></span><div><strong>45-Days Training Program</strong>From your first cut to a finished edit</div></li>
                <li><span><Clapperboard size={18} aria-hidden="true" /></span><div><strong>Live project training</strong>Edit a real project, start to export</div></li>
                <li><span><UserCheck size={18} aria-hidden="true" /></span><div><strong>Trainer assistance</strong>Guidance and feedback at every stage</div></li>
                <li><span><Award size={18} aria-hidden="true" /></span><div><strong>Certificate in 45 days</strong>RAKVIH course-completion certificate</div></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── Plans: live + upcoming, two columns ─────────────── */}
      <section id="plans" className={`${styles.sec} ${styles.secB} ${styles.plansSec}`} aria-labelledby="plans-title" data-media>
        <div className="pm-wrap">
          <Head id="plans-title" className={`${styles.headStack} ${styles.headGlow}`} center eyebrow="Plans" title="Choose your plan." text="Start with our live course today, or reserve your place in the upcoming program." />
          <div className={styles.plans}>
            <article className={`${styles.planCard} ${styles.planLive} ${styles.reveal}`} data-v>
              <span className={styles.planTagLive}><i /> Live now</span>
              <h3>{course?.title || offering.title}</h3>
              <p className={styles.planText}>45-Day Training Program · Live Project Training with Trainer Assistance</p>
              <div className={styles.planPrice}><strong>{fee}</strong><span>one-time course fee</span></div>
              <ul className={styles.simpleList}>
                <li>Adobe Premiere Pro workflow</li>
                <li>Colour grading &amp; sound editing</li>
                <li>Live project with trainer assistance</li>
                <li>RAKVIH course-completion certificate</li>
              </ul>
              {canJoin
                ? <HomePlanJoinButton offering={offering} className={styles.btnSun} />
                : <Link className={styles.btnSun} href="/contact?type=admission#enquire">Enquire about this course <ArrowUpRight size={18} /></Link>}
            </article>
            <article className={`${styles.planCard} ${styles.reveal}`} data-v style={{ '--i': 1 } as CSSProperties}>
              <span className={styles.planTagSoon}>Upcoming</span>
              <h3>Advanced Professional Video Editing</h3>
              <p className={styles.planText}>60-day advanced program to build professional editing, finishing and delivery workflows.</p>
              <div className={styles.planPrice}><strong>₹59,999</strong><span>course fee</span></div>
              <ul className={styles.simpleList}>
                {advancedEditingTopics.map(topic => <li key={topic}>{topic}</li>)}
              </ul>
              <NotifyButton course="Advanced Professional Video Editing" className={styles.planNotifyBtn} />
            </article>
          </div>
        </div>
      </section>
      <section id="start-creating" className={`${styles.sec} ${styles.creating}`} aria-labelledby="start-creating-title">
        <div className="pm-wrap">
          <h2 id="start-creating-title">Start Creating in a Simple Way</h2>
          <p className={styles.creatingIntro}>Build a polished video in Adobe Premiere Pro, one step at a time. Start with the cut, then refine the sound, colour and effects.</p>
          <div className={styles.creatingGrid}>
            {editingSkills.map(({ key, icon: Icon, title, text }) => (
              <article key={key} className={styles.creatingCard}>
                <img src={`/images/banners/creating-${key}.jpg`} alt="" width={1536} height={1024} loading="lazy" decoding="async" />
                <div>
                  <h3><Icon size={19} aria-hidden="true" />{title}</h3>
                  <p>{text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
=======
  const [courseDoc, videoEditingOffering, videoFeeds] = await Promise.all([
    getPageContent('courses'),
    getVideoEditingOffering(),
    getPublicVideoFeeds(),
  ]);

  const cmsItems = courseDoc.sections.flatMap(s => s.items);
  const activeItems = cmsItems.filter(it => isCourseEnabled(it));

  const courseIndexItems: CourseIndexItem[] = activeItems.map((it, idx) => {
    const fallback = staticCourses.find(c => c.slug === it.slug) ?? staticCourses[idx];
    const slug = it.slug || fallback?.slug || `course-${idx + 1}`;
    const imgFallback = courseImages[slug];
    return {
      slug,
      title: it.title,
      tag: fallback?.tag || 'Creative discipline',
      symbol: String(idx + 1).padStart(2, '0'),
      description: it.description,
      skills: fallback?.skills ?? it.details.filter(Boolean).slice(0, 3),
      image: it.image || imgFallback?.src || '/images/banners/editing-colour.webp',
      imageAlt: imgFallback?.alt || it.title,
      live: resolveCourseStatus(it) === 'live',
    };
  });

  const liveCourses: LiveCourseCardItem[] = activeItems
    .filter(it => resolveCourseStatus(it) === 'live')
    .map((it, idx) => {
      const slug = it.slug || `course-${idx + 1}`;
      return {
        slug,
        title: it.title,
        description: it.description,
        highlights: it.details.filter(Boolean).slice(0, 6),
        image: it.image || undefined,
        href: it.href || `/admissions?course=${encodeURIComponent(it.title)}`,
      };
    });

  const disciplineCount = activeItems.length || staticCourses.length;

  return <main className="pm-home">
    <Hero />

    {/* Key stats strip */}
    <section className="pm-sec pm-paper pm-stats-band">
      <div className="pm-wrap">
        <StatsStrip stats={[
          { value: disciplineCount, label: 'Professional courses', note: 'Editing, cinema, photo, motion & AI', href: '/courses', icon: 'course' },
          { value: 1, label: 'Premium podcast studio', note: 'Multi-camera, treated, ready to record', href: '/podcast-studio', icon: 'mic' },
          { value: productionServices.length, label: 'Production services', note: 'From brand films to social reels', href: '/production', icon: 'clap' },
        ]} />
      </div>
    </section>

    {/* Programmes */}
    <section className="pm-sec pm-dark" data-dark>
      <div className="pm-wrap">
        <div className="pm-head-row pm-head-row--ci">
          <div data-v>
            <p className="pm-label rule">(01) — <b>The Programmes</b></p>
            <h2 className="pm-h2"><Words text="Eight disciplines." /> <em><Words text="One creative career." start={2} /></em></h2>
          </div>
          <Link href="/courses" className="pm-viewall">
            <span className="pm-viewall-count">{String(disciplineCount).padStart(2, '0')}</span>
            <span className="pm-viewall-t">View all courses</span>
            <span className="pm-viewall-go"><ArrowUpRight size={16} /></span>
          </Link>
        </div>
        <CourseIndex items={courseIndexItems} />
      </div>
    </section>

    <LiveCourseCard courses={liveCourses} videoEditingOffering={videoEditingOffering} />

    <VideographyStage label="(03)" />

    {/* Standard */}
    <section className="pm-sec pm-paper">
      <div className="pm-wrap">
        <div className="pm-head-row">
          <div data-v>
            <p className="pm-label rule">(04) — <b>Why choose RAKVIH Digital?</b></p>
            <h2 className="pm-h2"><Words text="Everything you need" /> <em><Words text="to grow as a creator." start={3} /></em></h2>
          </div>
        </div>
        <Pillars />
      </div>
    </section>
    <ShootEdit label="(05)" />

    <VideoFeeds feeds={videoFeeds} label="(06)" />
  </main>;
>>>>>>> Stashed changes
}
