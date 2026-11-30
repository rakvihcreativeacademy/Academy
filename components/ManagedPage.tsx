import Link from '@/components/SiteLink';
import { ArrowUpRight, Mic } from 'lucide-react';
import Banner from '@/components/v/Banner';
import FormSection from '@/components/v/FormSection';
import CourseListing from '@/components/CourseListing';
import BrandCard from '@/components/BrandCard';
import { getPageContent } from '@/lib/cms/server';
import { defaultContent } from '@/lib/cms/defaults';
import { getVideoEditingOffering } from '@/lib/payments-server';
import type { PageKey } from '@/lib/cms/schema';
import { configured } from '@/lib/supabase/config';
import { createPublicClient } from '@/lib/supabase/public';
import { createClient as createServerClient } from '@/lib/supabase/server';
import type { Project } from '@/lib/types';
import { podcastImage, podcastItemImage } from '@/lib/podcast-images';
import { itemImages } from '@/lib/item-images';
import { productionItemImage } from '@/lib/production-images';
import ChapterNav, { type Chapter } from '@/components/p/ChapterNav';
import ShootEdit from '@/components/p/ShootEdit';
import PodcastConsole from '@/components/p/PodcastConsole';
import NeonHero from '@/components/p/NeonHero';
import NeonLoader from '@/components/p/NeonLoader';
import CourseGate from '@/components/p/CourseGate';
import NeonScene, { type SceneVariant } from '@/components/p/NeonScene';

const labels = { courses: 'Courses', 'podcast-studio': 'Podcast Studio', production: 'Production', projects: 'Student Work', careers: 'Careers' };
const legacyBannerImages: Partial<Record<PageKey, string[]>> = {
  courses: ['/images/banners/editing-colour.webp', '/images/banners/courses-editing-mentor.webp'],
  'podcast-studio': ['/images/academy-studio.webp', '/images/banners/podcast-banner.webp'],
  careers: ['/images/course-motion-graphics.webp'],
};
const tones = ['pm-paper', 'pm-dark', 'pm-paper2'];
/** Pages that use the new neon banner + glass jump dock instead of Banner + ChapterNav. */
const neonHero: Partial<Record<PageKey, { word: string; image: string; scene?: SceneVariant }>> = {
  courses: { word: 'Courses', image: '/images/banners/neon-courses.jpg', scene: 'flowBlue' },
  'podcast-studio': { word: 'Studio', image: '/images/banners/neon-podcast.jpg', scene: 'flowViolet' },
  careers: { word: 'Careers', image: '/images/banners/neon-careers.jpg' },
  projects: { word: 'Work', image: '/images/banners/editing-podcast-workstation.jpg' },
};
/** Pages with their own card design + hover motion (everything else uses the shared photo tile). */
const cardVariants: Partial<Record<PageKey, 'st' | 'cr' | 'gp' | 'tl'>> = { 'podcast-studio': 'st', careers: 'cr' };

/** CMS-driven inner page rendered as numbered editorial chapters. Content comes from the admin workspace. */
export default async function ManagedPage({ page }: { page: PageKey }) {
  const doc = await getPageContent(page);
  const courseDoc = page === 'courses' ? doc : await getPageContent('courses');
  const videoEditingOffering = page === 'courses' ? await getVideoEditingOffering() : undefined;
  let isLoggedIn = false;
  if (page === 'courses' && configured) {
    try {
      const db = await createServerClient();
      const { data: { user } } = await db.auth.getUser();
      isLoggedIn = Boolean(user);
    } catch {
      isLoggedIn = false;
    }
  }
  const courseOptions = courseDoc.sections.flatMap(s => s.items.map(i => i.title));
  let projects: Project[] = [];
  if (page === 'projects' && configured) {
    try {
      const db = createPublicClient();
      const { data } = await db.from('projects').select('*').eq('status', 'published').order('created_at', { ascending: false });
      projects = data ?? [];
    } catch {
      projects = [];
    }
  }
  const b = doc.banner;
  const replaceBanner = !b.image || legacyBannerImages[page]?.includes(b.image);
  const bannerImage = replaceBanner ? defaultContent[page].banner.image : b.image;
  const variant = cardVariants[page];
  const short = (t: string) => t.replace(/^Professional\s+/i, '').replace(/\s*&\s*/g, ' & ');
  const chapters: Chapter[] = page === 'courses'
    ? doc.sections.flatMap((s, si) => s.items.map((it, i) => ({ id: it.slug || `course-${si}-${i}`, label: short(it.title) })))
    : [
      ...doc.sections.map((s, si) => ({ id: `ch-${si + 1}`, label: s.eyebrow || s.title })),
      ...(page === 'projects' ? [{ id: 'showcase', label: 'Student showcase' }] : []),
      ...(doc.enquiry.enabled ? [{ id: 'enquire', label: page === 'podcast-studio' ? 'Book the studio' : page === 'production' ? 'Start a project' : 'Enquire' }] : []),
    ];
  return <main className="pm-page managed-page">
    {neonHero[page] ? (
      <NeonHero
        word={neonHero[page]!.word}
        pill={page === 'courses' ? `${chapters.length} programmes · live & upcoming` : (b.eyebrow || labels[page])}
        title={b.title}
        italic={b.italic}
        lede={b.description}
        image={neonHero[page]!.image}
        visual={page === 'podcast-studio' ? <NeonLoader variant="waveform" /> : neonHero[page]!.scene ? <NeonScene variant={neonHero[page]!.scene!} /> : undefined}
        jumps={page === 'courses' && !isLoggedIn ? [] : chapters}
        noWaves={page === 'podcast-studio'}
      >
        {b.button_label && b.button_link && <Link className="pm-btn" href={b.button_link}>{b.button_label}<ArrowUpRight size={15} /></Link>}
        {page === 'podcast-studio' && <Link className="pm-btn ghost on-dark" href="/admissions?type=studio#apply">Enquire About Packages</Link>}
      </NeonHero>
    ) : <>
    <Banner crumb={labels[page]} eyebrow={b.eyebrow} title={b.title} italic={b.italic} lede={b.description} image={bannerImage} imageAlt={replaceBanner ? '' : b.image_alt} band={doc.sections[0]?.items.map(i => i.title)}>
        {b.button_label && b.button_link && <Link className="pm-btn" href={b.button_link}>{b.button_label}<ArrowUpRight size={15} /></Link>}
        {page === 'podcast-studio' && <Link className="pm-btn ghost on-dark" href="/admissions?type=studio#apply">Enquire About Packages</Link>}
      </Banner>
  
      <ChapterNav items={chapters} title={page === 'courses' ? 'Programmes' : labels[page]} />
    </>}

    {page === 'production' && <ShootEdit label="On set" variant="production" />}

    {page === 'courses' ? (isLoggedIn
      ? <CourseListing sections={doc.sections} videoEditingOffering={videoEditingOffering} isLoggedIn={isLoggedIn} />
      : <CourseGate what="courses" count={chapters.length} />) : doc.sections.map((section, si) => {
      const tone = tones[si % tones.length];
      const dark = tone === 'pm-dark';
      const sectionItems = page === 'production' ? section.items.map(item => ({ ...item, image: productionItemImage(item.title, item.image) })) : section.items;
      const withMedia = page === 'production' ? false : sectionItems.some(i => i.image);
      const n = section.items.length;
      const imageDefaults = page === 'podcast-studio' ? section.items.map(it => podcastImage(it.title)) : itemImages(section.items.map(it => it.title));
      const bgs = withMedia ? [] : page === 'production' ? sectionItems.map((item, i) => item.image || imageDefaults[i]) : imageDefaults;
      // Podcast bento: a 2×2 feature tile, then singles; the last tile widens to close the final row.
      const stFill4 = 1 + ((4 - ((n + 3) % 4)) % 4);
      const stOdd2 = (n - 1) % 2 === 1;
      const variantImgs = imageDefaults;
      const cols = n <= 4 ? Math.max(n, 1) : [4, 5, 3].find(c => n % c === 0) ?? 4;
      // Podcast Studio gives each chapter its own look: live-studio bento → guest passes → episode tracklist
      const sv = page === 'podcast-studio' ? (['st', 'gp', 'tl'] as const)[Math.min(si, 2)] : variant;
      return <section className={`pm-sec ${tone}`} key={si} id={`ch-${si + 1}`} data-dark={dark || undefined}>
        <div className="pm-wrap">
          <div className="pm-head-row">
            <div data-v>
              <p className="pm-label rule">({String(si + 1).padStart(2, '0')}) — <b>{section.eyebrow}</b></p>
              <h2 className="pm-h2">{section.title}</h2>
            </div>
          </div>
          {sv === 'tl' ? <PodcastConsole items={section.items.map((it, i) => ({ title: it.title, description: it.description, image: page === 'podcast-studio' ? podcastItemImage(it.title, it.image) : it.image || variantImgs[i], href: it.href || '#enquire' }))} />
          : sv ? <div className={`${sv}-grid` + (sv === 'st' && n >= 6 ? ' st-bento' : '')} style={{ '--cols': cols } as React.CSSProperties}>
            {(() => { const cards = section.items.map((item, i) => {
              const img = page === 'podcast-studio' ? podcastItemImage(item.title, item.image) : item.image || variantImgs[i];
              const num = String(i + 1).padStart(2, '0');
              const details = item.details.filter(Boolean);
              const bento = sv === 'st' && n >= 6;
              const hero = bento && i === 0;
              const body = sv === 'gp' ? <>
                <span className="gp-top"><span className="gp-label">Guest pass · {num}</span><span className="gp-live" aria-hidden="true"><i />Rec</span></span>
                <span className="gp-avatar" aria-hidden="true"><span className="gp-ring" /><img src={img} alt="" loading="lazy" decoding="async" /></span>
                <h3>{item.title}</h3>
                {item.description && <p>{item.description}</p>}
                <span className="gp-foot"><Mic size={14} strokeWidth={2} /> Book a session <ArrowUpRight size={14} /></span>
              </> : sv === 'st' ? <>
                <span className="st-media" aria-hidden="true"><img src={img} alt="" loading="lazy" decoding="async" /></span>
                <span className="st-glow" aria-hidden="true" />
                <span className="st-top">
                  <span className="st-onair"><i />{hero ? 'Live studio' : 'On air'}</span>
                  <span className="st-n">{num}<small>/{String(n).padStart(2, '0')}</small></span>
                </span>
                <span className="st-panel">
                  <span className="st-mic" aria-hidden="true"><Mic size={hero ? 20 : 16} strokeWidth={1.8} /></span>
                  <span className="st-copy">
                    <h3>{item.title}</h3>
                    {(item.description || details.length > 0) && <span className="st-more"><span>
                      {item.description && <p>{item.description}</p>}
                      {details.length > 0 && <ul>{details.map((d, j) => <li key={j}>{d}</li>)}</ul>}
                    </span></span>}
                  </span>
                </span>
              </> : <>
                <span className="cr-flip">
                  <span className="cr-face cr-front">
                    <span className="cr-media" aria-hidden="true"><img src={img} alt="" loading="lazy" decoding="async" /></span>
                    <span className="cr-body">
                      <span className="cr-step">Path {num}</span>
                      <h3>{item.title}</h3>
                    </span>
                    <span className="cr-hint" aria-hidden="true">Hover to explore</span>
                  </span>
                  <span className="cr-face cr-back">
                    <span className="cr-back-bg" aria-hidden="true"><img src={img} alt="" loading="lazy" decoding="async" /></span>
                    <span className="cr-n" aria-hidden="true">{num}</span>
                    <span className="cr-step">Path {num}</span>
                    <h3>{item.title}</h3>
                    <p>{item.description || 'Build this career with hands-on training, real projects and a portfolio that shows what you can do.'}</p>
                    {details.length > 0 && <ul>{details.map((d, j) => <li key={j}>{d}</li>)}</ul>}
                    <span className="cr-cta">Start your journey <ArrowUpRight size={15} /></span>
                  </span>
                </span>
              </>;
              const props = { id: item.slug || undefined, className: `${sv}-card` + (hero ? ' st-hero' : '') + (bento && i === n - 1 ? ` st-last-${stFill4}` + (stOdd2 ? ' st-last2' : '') : ''), 'data-v': '', style: { '--d': `${(i % 4) * 80}ms` } as React.CSSProperties };
              const href = item.href || (sv === 'gp' ? '#enquire' : sv === 'cr' ? '/admissions' : '');
              return href ? <Link key={i} href={href} {...props}>{body}</Link> : <article key={i} {...props}>{body}</article>;
            });
              return cards;
            })()}
          </div> : <div className="pm-grid" style={{ '--cols': cols } as React.CSSProperties}>
            {sectionItems.map((item, i) => {
              const bg = withMedia ? '' : bgs[i];
              const cls = 'pm-cell' + (bg ? ` has-bg fx-${(i + si * 3) % 7}` : '');
              const body = <>
                {bg && <span className="pm-cell-bg" aria-hidden="true"><img src={bg} alt="" loading="lazy" decoding="async" /></span>}
                {withMedia && item.image && <img className="cover" src={item.image} alt={item.title} loading="lazy" />}
                <span className="n pm-num">{String(i + 1).padStart(2, '0')}</span>
                <h3 style={{ marginTop: withMedia ? 0 : 36 }}>{item.title}</h3>
                {item.description && <p>{item.description}</p>}
                {item.details.filter(Boolean).length > 0 && <ul>{item.details.filter(Boolean).map((d, j) => <li key={j}>{d}</li>)}</ul>}
              </>;
              return item.href
                ? <Link key={i} id={item.slug || undefined} href={item.href} className={cls} data-v style={{ '--d': `${(i % 4) * 70}ms` } as React.CSSProperties}>{body}<ArrowUpRight size={18} className="arrow" /></Link>
                : <article key={i} id={item.slug || undefined} className={cls} data-v style={{ '--d': `${(i % 4) * 70}ms` } as React.CSSProperties}>{body}</article>;
            })}
          </div>}
        </div>
      </section>;
    })}

    {page === 'projects' && <section className="pm-sec pm-paper" id="showcase">
      <div className="pm-wrap">
        <div className="pm-head-row"><div><p className="pm-label rule" style={{ marginBottom: 28 }}>Student showcase</p><h2 className="pm-h2">Work by <em>our students.</em></h2></div></div>
        {projects.length
          ? <div className="project-grid">{projects.map(p => <Link key={p.id} href={'/projects/' + p.id}><BrandCard project={p} /></Link>)}</div>
          : <div className="pm-empty"><p className="pm-label">Darkroom</p><h3>Student work is <em>developing.</em></h3><p className="pm-small">Approved, published student projects will appear here.</p></div>}
      </div>
    </section>}

    {page === 'courses' && doc.enquiry.enabled && <div className="pm-divider-sec pm-paper" aria-hidden="true">
      <div className="pm-wrap pm-divider"><i /><span><img src="/brand/rakvih-mark.png" alt="" width={331} height={373} />Still deciding? Talk to us</span><i /></div>
    </div>}
    {doc.enquiry.enabled && <FormSection eyebrow="Get in touch" title={doc.enquiry.title} sub={doc.enquiry.description}
      courseOptions={courseOptions} type={page === 'podcast-studio' ? 'studio' : page === 'production' ? 'production' : 'admission'} />}
  </main>;
}
