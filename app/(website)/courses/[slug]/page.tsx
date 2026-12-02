import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowUpRight, Award, BookOpen, CalendarDays, Check, ChevronRight, Clock, IndianRupee, LockKeyhole, MapPin, MessageCircle, Wrench } from 'lucide-react';
import Link from '@/components/SiteLink';
import NeonHero from '@/components/p/NeonHero';
import NeonScene, { type SceneVariant } from '@/components/p/NeonScene';
import NotifyButton from '@/components/p/NotifyButton';
import OpenAuthButton from '@/components/p/OpenAuthButton';
import JsonLd from '@/components/JsonLd';
import { courses } from '@/lib/courses';
import { formatInr } from '@/lib/payments';
import { getVideoEditingOffering } from '@/lib/payments-server';
import { site, whatsappLink } from '@/lib/site';
import { abs, breadcrumbSchema, faqSchema, pageMeta } from '@/lib/seo';
import styles from './course.module.css';

// Public course pages (search engines can read them). The detailed day-by-day syllabus stays for logged-in students.
export const revalidate = 300;
export const dynamicParams = false;
export function generateStaticParams() { return courses.map(c => ({ slug: c.slug })); }

const scenes: SceneVariant[] = ['flowBlue', 'flowViolet', 'flowPink', 'flowTeal', 'flowMesh', 'flowRibbon', 'flowSpiral', 'flow'];
const short = (t: string) => t.replace(/^Professional /, '').replace(/ & .*/, '');

const SEO: Record<string, string> = {
  'video-editing': 'Learn editing, colour grading and sound in Adobe Premiere Pro. 45-day course with a live project, trainer support and certificate in Bengaluru.',
  cinematography: 'Camera handling, exposure, lenses, composition and movement. Hands-on cinematography training in Bengaluru. View the topics and enquire.',
  photography: 'Portrait, product, event and studio photography with Lightroom and Photoshop. Practical photography course in Bengaluru. See the topics.',
  filmmaking: 'Story, scriptwriting, storyboarding, direction and short film production. Hands-on filmmaking course in Bengaluru. View the topics.',
  'motion-graphics': 'Adobe After Effects, logo and title animation, green screen and VFX basics. Motion graphics course in Bengaluru. View the topics.',
  'lighting-sound': 'Studio and natural lighting, microphones, audio recording, mixing and noise reduction. Lighting and sound course in Bengaluru.',
  'content-creation': 'Reels, YouTube, influencer, corporate and product videos. Practical digital content creation course in Bengaluru. View the topics.',
  'ai-creative': 'AI-assisted editing, video and image generation, voiceovers and captions. AI for creative professionals course in Bengaluru.',
};

function faqsFor(title: string, isVideo: boolean, fee: string) {
  const where = `Classes are held offline at our Bengaluru studio: ${site.address}.`;
  return isVideo ? [
    { q: 'What software will I learn?', a: 'The course is built around Adobe Premiere Pro, covering editing, colour correction and grading, and sound editing.' },
    { q: 'How long is the course and what does it cost?', a: `It is a 45-day training program. The current course fee is ${fee}. Message us on WhatsApp for the next batch dates.` },
    { q: 'What is the live project?', a: 'You edit a real project from raw footage to final export, with your trainer guiding and reviewing your work at each stage.' },
    { q: 'Do I get a certificate?', a: 'Yes. When you complete the program you receive a RAKVIH Digital course-completion certificate.' },
    { q: 'Where are the classes held?', a: where },
    { q: 'Is a job guaranteed after the course?', a: 'No. We offer placement assistance, subject to available opportunities. The live project and your final edits give you portfolio work to show.' },
    { q: 'How do I join?', a: 'Use the Enroll now button on this page to apply and pay online, or message us on WhatsApp and our team will help you.' },
  ] : [
    { q: `When does the ${title} course start?`, a: 'This course is coming soon. Tap Notify me on this page and we will tell you as soon as admissions open.' },
    { q: 'What will I learn?', a: 'The topics are listed on this page. The full schedule, duration and fee are shared when the batch is announced.' },
    { q: 'Where are the classes held?', a: where },
    { q: 'Is a job guaranteed after the course?', a: 'No. We offer placement assistance, subject to available opportunities, and help you build portfolio work during training.' },
    { q: 'How can I ask a question before admissions open?', a: `Message us on WhatsApp at ${site.whatsappDisplay} or use the contact page.` },
  ];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = courses.find(x => x.slug === slug);
  if (!c) return {};
  return pageMeta({ title: `${short(c.title)} Course in Bengaluru`, path: `/courses/${slug}`, description: SEO[slug] || `${c.description} Hands-on training in Bengaluru.` });
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const idx = courses.findIndex(x => x.slug === slug);
  if (idx < 0) notFound();
  const c = courses[idx];
  const isVideo = slug === 'video-editing';
  const offering = isVideo ? await getVideoEditingOffering() : null;
  const live = Boolean(offering?.is_live);
  const canEnroll = live && Boolean(offering?.enrollments_enabled);
  const fee = offering ? formatInr(offering.price_inr) : '';
  const faqs = faqsFor(c.title, isVideo, fee);
  const related = courses.filter(x => x.slug !== slug).slice(0, 4);
  const path = `/courses/${slug}`;

  const facts = [
    { icon: CalendarDays, label: 'Duration', value: isVideo ? '45 days' : 'Shared when the batch opens' },
    { icon: MapPin, label: 'Mode', value: 'Offline · Bengaluru studio' },
    { icon: IndianRupee, label: 'Course fee', value: isVideo ? fee : 'Announced with the batch' },
    { icon: Award, label: 'Certificate', value: isVideo ? 'Course-completion certificate' : 'Details with the batch' },
  ];

  const courseLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: c.title,
    description: SEO[slug] || c.description,
    url: abs(path),
    inLanguage: 'en-IN',
    teaches: c.modules,
    provider: { '@type': 'EducationalOrganization', name: site.name, url: abs('/') },
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Onsite', ...(isVideo ? { courseWorkload: 'P45D' } : {}),
      location: { '@type': 'Place', name: `${site.name}, Bengaluru`, address: site.address } },
    ...(isVideo && offering ? { offers: { '@type': 'Offer', category: 'Paid', priceCurrency: 'INR', price: String(offering.price_inr), availability: canEnroll ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder', url: abs(path) } } : {}),
  };

  return <main className="pm-page">
    <JsonLd data={[courseLd, breadcrumbSchema([{ name: 'Courses', path: '/courses' }, { name: c.title, path }]), faqSchema(faqs)]} />
    <NeonHero
      word={short(c.title)}
      pill={live ? 'Live course · Enrolling now' : 'Coming soon'}
      title={`${short(c.title)} Course`}
      italic="in Bengaluru"
      lede={c.description}
      visual={<NeonScene variant={scenes[idx % scenes.length]} />}
    >
      {canEnroll
        ? <Link href="/admissions#apply" className="pm-btn">Enroll now <ArrowUpRight size={15} /></Link>
        : !isVideo && <NotifyButton course={c.title} className="pm-btn" />}
      <a href={whatsappLink(`Hello ${site.name}, I'd like to know more about the ${c.title} course.`)} target="_blank" rel="noopener noreferrer" className="pm-btn ghost on-dark"><MessageCircle size={15} /> Ask on WhatsApp</a>
    </NeonHero>

    <section className={styles.sec}>
      <div className="pm-wrap">
        <nav className={styles.crumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link><ChevronRight size={14} aria-hidden="true" />
          <Link href="/courses">Courses</Link><ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{c.title}</span>
        </nav>

        <div className={styles.facts}>
          {facts.map(f => <div key={f.label} className={styles.fact}><f.icon size={18} aria-hidden="true" /><span>{f.label}</span><b>{f.value}</b></div>)}
        </div>

        <div className={styles.grid}>
          <div className={styles.main}>
            <article className={styles.card}>
              <p className={styles.eyebrow}>{c.tag}</p>
              <h2>About this {short(c.title).toLowerCase()} course</h2>
              <p>{c.description} This is hands-on, offline training at the {site.name} studio in Bengaluru, with practical assignments using professional equipment and software{isVideo ? ', a live project with trainer assistance and a course-completion certificate at the end of 45 days' : ''}.</p>
              <p>It suits beginners starting a creative career, content creators who want to level up, and working professionals adding a new skill.</p>
            </article>

            <article className={styles.card}>
              <h2><BookOpen size={20} aria-hidden="true" /> What you will learn</h2>
              <ul className={styles.topics}>{c.modules.map(m => <li key={m}><Check size={16} aria-hidden="true" />{m}</li>)}</ul>
              {isVideo && (
                <div className={styles.locked}>
                  <LockKeyhole size={18} aria-hidden="true" />
                  <p><b>Full 45-day syllabus</b>The day-by-day class schedule is visible to registered, logged-in students.</p>
                  <OpenAuthButton mode="login" className={styles.lockBtn}>Log in to view</OpenAuthButton>
                </div>
              )}
            </article>

            <article className={styles.card}>
              <h2><Wrench size={20} aria-hidden="true" /> Tools and skills</h2>
              <ul className={styles.chips}>{c.skills.map(s => <li key={s}>{s}</li>)}</ul>
            </article>

            <article className={styles.card} id="faq">
              <h2>Frequently asked questions</h2>
              <div className={styles.faq}>
                {faqs.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
              </div>
            </article>
          </div>

          <aside className={styles.side}>
            <div className={styles.cta}>
              <span className={live ? styles.live : styles.soon}>{live ? <><i /> Live · Enrolling now</> : <><Clock size={13} /> Coming soon</>}</span>
              <h2>{c.title}</h2>
              {isVideo && <p className={styles.price}><b>{fee}</b><span>course fee</span></p>}
              <p className={styles.note}>{isVideo ? '45-day training · Live project with trainer assistance · Certificate' : 'Get a message when admissions open for this course.'}</p>
              {canEnroll
                ? <Link href="/admissions#apply" className={styles.primary}>Enroll now <ArrowUpRight size={16} /></Link>
                : !isVideo && <NotifyButton course={c.title} className={styles.primary} />}
              <a href={whatsappLink(`Hello ${site.name}, I have a question about the ${c.title} course.`)} target="_blank" rel="noopener noreferrer" className={styles.ghost}><MessageCircle size={15} /> WhatsApp {site.whatsappDisplay}</a>
              <p className={styles.addr}><MapPin size={14} aria-hidden="true" /> {site.address}</p>
            </div>

            <nav className={styles.related} aria-label="Other courses">
              <h2>Other courses</h2>
              {related.map(r => <Link key={r.slug} href={`/courses/${r.slug}`}>{r.title} <ArrowUpRight size={14} /></Link>)}
              <Link href="/podcast-studio">Podcast studio in Bengaluru <ArrowUpRight size={14} /></Link>
            </nav>
          </aside>
        </div>
      </div>
    </section>
  </main>;
}
