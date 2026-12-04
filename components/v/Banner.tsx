import Link from '@/components/SiteLink';
import { bannerImages } from '@/lib/banner-images';
import Words from '@/components/v/Words';
import ViewfinderHud from '@/components/p/ViewfinderHud';

const SCENES: Record<string, string> = { About: '01', Courses: '02', 'Podcast Studio': '03', Production: '04', 'Student Work': '05', Careers: '06', Contact: '07' };

/** Each inner page opens with its own banner design (all compact, all on the dark "film" ground). */
type Variant = 'split' | 'onair' | 'cine' | 'mosaic' | 'compact' | 'careers';
const VARIANTS: Record<string, Variant> = {
  About: 'split', Courses: 'split', 'Podcast Studio': 'onair', Production: 'cine', 'Student Work': 'mosaic', Careers: 'split', Contact: 'compact',
};
<<<<<<< Updated upstream
=======
const REEL = bannerImages.map(image => image.src);
>>>>>>> Stashed changes
const POOL = ['/images/banners/editing-colour.webp', '/images/course-motion-graphics.webp', '/images/academy-photography.webp', '/images/course-cinematography.webp', '/images/academy-studio.webp', '/images/course-content-creation.webp'];

type Fact = { icon?: string; label: string };

export default function Banner({ crumb, eyebrow, title, italic, lede, image, imageAlt, position = '60% 45%', facts = [], children, side }: {
  crumb: string; eyebrow: string; title: string; italic?: string; lede?: string;
  image: string; imageAlt: string; position?: string; facts?: Fact[];
  children?: React.ReactNode; side?: React.ReactNode; band?: string[];
}) {
  const v = VARIANTS[crumb] ?? 'cine';
  const n = title.split(' ').length;
  const fullBleed = v === 'onair' || v === 'cine' || v === 'careers';
  // home-page style: title bottom-left, description + buttons on the right, no breadcrumb / eyebrow
  const homeLayout = v === 'onair' || v === 'careers';
  const extras = POOL.filter(p => p !== image).slice(0, 2);
  const img = <img src={image} alt={imageAlt} fetchPriority="high" decoding="async" style={{ objectPosition: position }} />;

  if (crumb === 'Production') return <section className="pm-banner pm-bn pm-bn--cine pm-bn--production" data-hero data-dark>
    <div className="pm-banner-frame">
      <div className="pm-banner-media">{img}</div>
      <ViewfinderHud scene={SCENES.Production} />
    </div>
    <div className="pm-banner-inner">
      <div className="pm-bn-copy" data-v>
        <h1 className="pm-h1"><Words text={title} />{italic && <> <em><Words text={italic} start={n} /></em></>}</h1>
        {lede && <p className="pm-lede">{lede}</p>}
      </div>
      <div className="pm-production-side" data-v>
        {children && <div className="pm-production-action pm-row on-dark">{children}</div>}
      </div>
    </div>
  </section>;

  if (homeLayout) return <section className={`pm-banner pm-bn pm-bn--${v} pm-bn--home`} data-hero data-dark>
    <div className="pm-banner-frame"><div className="pm-banner-media">{img}</div></div>
    <div className="pm-banner-inner">
      <div className="pm-bn-home-content">
        <div className="pm-bn-copy">
          <div data-v><h1 className="pm-h1"><Words text={title} />{italic && <> <em><Words text={italic} start={n} /></em></>}</h1></div>
        </div>
        <div className="pm-bn-side" data-v>
          {lede && <p className="pm-lede">{lede}</p>}
          {children && <div className="pm-row on-dark">{children}</div>}
        </div>
      </div>
    </div>
    {v === 'onair' && <div className="pm-bn-wave" aria-hidden="true">{Array.from({ length: 64 }, (_, k) => <i key={k} style={{ '--k': k } as React.CSSProperties} />)}</div>}
  </section>;

  return <section className={`pm-banner pm-bn pm-bn--${v}${crumb === 'Careers' ? ' pm-bn--career-contact-tone' : ''}`} data-hero data-dark>
    {fullBleed && <div className="pm-banner-frame">
      <div className="pm-banner-media">{img}</div>
      {v === 'cine' && <ViewfinderHud scene={SCENES[crumb] ?? '08'} />}
    </div>}
    {!fullBleed && <span className="pm-bn-ground" aria-hidden="true" />}

    <div className="pm-banner-inner">
      <div className="pm-bn-copy">
        {crumb !== 'Courses' && <nav className="pm-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><i aria-hidden="true" /><span aria-current="page">{crumb}</span></nav>}
        <div data-v>
          <h1 className="pm-h1"><Words text={title} />{italic && <> <em><Words text={italic} start={n} /></em></>}</h1>
        </div>
        <div className="pm-banner-copy" data-v>
          {crumb !== 'Courses' && <p className="pm-label on-dark"><span className="pm-dot" /> {eyebrow}</p>}
          {lede && <p className="pm-lede">{lede}</p>}
          {children && <div className="pm-row on-dark">{children}</div>}
          {facts.length > 0 && <ul className="pm-facts">{facts.map(f => <li key={f.label}>{f.label}</li>)}</ul>}
        </div>
      </div>

      {v === 'split' && <figure className="pm-bn-figure" data-v>
        {img}
        {side && <div className="pm-bn-figure-note">{side}</div>}
      </figure>}
      {v === 'mosaic' && <div className="pm-bn-mosaic" aria-hidden="true" data-v>
        <span className="a">{img}</span>
        <span className="b"><img src={extras[0]} alt="" decoding="async" /></span>
        <span className="c"><img src={extras[1]} alt="" decoding="async" /></span>
      </div>}
<<<<<<< Updated upstream
=======
      {v === 'reel' && <div className="pm-bn-reel" aria-hidden="true">
        {[REEL.slice(0, 2), REEL.slice(2)].map((col, c) => <div key={c} className={'pm-bn-reel-col ' + (c ? 'down' : 'up')}>
          {[...col, ...col].map((src, k) => <span key={k}><img src={src} alt="" decoding="async" /><small>▸ {String((k % 2) + 1 + c * 2).padStart(2, '0')}</small></span>)}
        </div>)}
      </div>}
>>>>>>> Stashed changes
      {v === 'compact' && <div className="pm-bn-strip" data-v>{img}<span className="pm-bn-strip-tag">{SCENES[crumb] ?? '00'} · Bengaluru</span></div>}
      {v === 'cine' && side && <div className="pm-banner-side">{side}</div>}
    </div>

  </section>;
}
