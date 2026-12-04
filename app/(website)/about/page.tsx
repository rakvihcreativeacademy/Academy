import { pageMeta } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from '@/components/SiteLink';
import { ArrowUpRight } from 'lucide-react';
import NeonHero from '@/components/p/NeonHero';
import NeonScene from '@/components/p/NeonScene';
import Words from '@/components/v/Words';
import { mission } from '@/lib/site';
import styles from './about.module.css';

export const metadata: Metadata = pageMeta({ title: 'About RAKVIH Digital, Creative Education in Bengaluru', path: '/about', description: 'RAKVIH Digital is a creative education and media production brand of RAKVIH Solutions Pvt. Ltd. in Bengaluru. Our mission, vision and approach.' });

export default function About() {
  return <main className="pm-page about-page">
    <NeonHero
      word="About"
      pill="About RAKVIH Digital"
      title="Your Story. Your Voice."
      italic="Your Stage. Your Studio."
      lede="Premium Podcast Studio | Content Creation | Photography | Videography | Digital Production"
      visual={<NeonScene variant="flowSpiral" />}
    >
      <Link href="/contact" className="pm-btn">Talk to us <ArrowUpRight size={15} /></Link>
    </NeonHero>

    <section className="pm-sec pm-paper">
<<<<<<< Updated upstream
      <div className={`pm-wrap pm-split ${styles.aboutSplit}`}>
        <figure className={`pm-plate ${styles.aboutPlate}`} data-v>
          <div className={`pm-plate-img ${styles.aboutPlateImg}`}>
            <img src="/abouts.jpeg" alt="Colourist grading a film using a professional control panel in the RAKVIH Digital studio" loading="eager" decoding="async" data-parallax="0.05" />
          </div>
=======
      <div className="pm-wrap pm-split">
        <figure className="pm-plate" data-v>
          <div className="pm-plate-img"><img src="/images/banners/editing-colour.webp" alt="Colourist grading a film using a professional control panel" loading="lazy" data-parallax="0.05" /></div>
>>>>>>> Stashed changes
          <figcaption><span>Plate 01 — The edit suite </span><span>RAKVIH Solutions Pvt. Ltd.</span></figcaption>
        </figure>
        <div className={`pm-stack ${styles.aboutText}`}>
          <div data-v>
            <p className={`pm-label rule ${styles.aboutLabel}`} style={{ marginBottom: 20 }}>(01) — <b>About us</b></p>
            <h2 className={`pm-h2 ${styles.aboutTitle}`}><Words text="Your Story. Your Voice." /> <em><Words text="Your Stage. Your Studio." start={4} /></em></h2>
          </div>
          <ul className={styles.aboutTagline} aria-label="What we do">
            {['Premium Podcast Studio', 'Content Creation', 'Photography', 'Videography', 'Digital Production'].map(t => <li key={t}>{t}</li>)}
          </ul>
          <p className={`pm-lede ${styles.aboutBody}`}>RAKVIH Digital, a sub-brand of RAKVIH Solutions Private Limited, provides a professionally designed creative production environment for creators, influencers, entrepreneurs, educators, doctors, brands and businesses. From podcasts and interviews to product shoots and brand campaigns, we offer infrastructure, equipment, technical assistance and post-production under one roof.</p>
        </div>
      </div>
    </section>

    <section className="pm-sec pm-paper2">
      <div className="pm-wrap pm-vm">
        <div className="pm-stack" data-v>
          <p className={`pm-label rule ${styles.aboutLabel}`}>(02) — <b>Our Parent Company</b></p>
          <h2 className="pm-h2" style={{ fontSize: 'clamp(28px,3.2vw,46px)' }}>RAKVIH SOLUTIONS <em>PRIVATE LIMITED</em></h2>
          <p className={`pm-lede ${styles.aboutBody}`}>RAKVIH Digital operates as a specialised sub-brand of RAKVIH SOLUTIONS PRIVATE LIMITED, bringing together corporate expertise, technology, professional training and industry-oriented learning.</p>
          <p className={`pm-lede ${styles.aboutBody}`}>Our objective is to develop a skilled workforce capable of meeting the growing demands of the digital and creative industries.</p>
        </div>
        <div className="pm-stack" data-v>
          <p className={`pm-label rule ${styles.aboutLabel}`}>(03) — <b>Our Social Responsibility</b></p>
          <h2 className="pm-h2" style={{ fontSize: 'clamp(28px,3.2vw,46px)' }}>Part of <em>RAKVIH Foundation</em></h2>
          <p className={`pm-lede ${styles.aboutBody}`}>As part of RAKVIH Foundation, we believe education and skill development are powerful instruments for social transformation.</p>
          <p className={`pm-lede ${styles.aboutBody}`}>We are committed to promoting digital literacy, youth empowerment, accessible education, career development and entrepreneurship opportunities.</p>
          <p className={`pm-lede ${styles.aboutBody}`}>Through our initiatives, we aim to support aspiring individuals from diverse backgrounds in developing professional skills, becoming self-reliant and building sustainable futures.</p>
        </div>
      </div>
    </section>

    <section className="pm-sec pm-dark" data-dark>
      <div className="pm-wrap pm-vm">
        <div className="pm-stack" data-v>
          <p className={`pm-label rule ${styles.aboutLabel}`}>(04) — <b>Our vision</b></p>
          <h2 className="pm-h2" style={{ fontSize: 'clamp(32px,3.6vw,54px)' }}>To become a trusted destination for creative media education, professional production and <em>digital content innovation.</em></h2>
        </div>
        <div className="pm-stack">
          <p className={`pm-label rule ${styles.aboutLabel}`}>Our mission</p>
          <ol className={styles.aboutMissionList}>{mission.map((m, i) => <li key={m}><span>{String(i + 1).padStart(2, '0')}</span>{m}</li>)}</ol>
        </div>
      </div>
    </section>

    <section className="pm-sec pm-dark2" data-dark>
      <div className="pm-wrap" data-v>
        <div className={styles.cta}>
          <span className={styles.ctaGlow} aria-hidden="true" />
          <span className={styles.ctaGrid} aria-hidden="true" />
          <span className={styles.ctaLines} aria-hidden="true" />
          <ul className={styles.ctaBadges}>
            <li><span className={styles.ctaDot} />A sub-brand of <b>RAKVIH Solutions Pvt. Ltd.</b></li>
            <li>Part of <b>RAKVIH Foundation</b></li>
          </ul>
          <h2 className={styles.ctaTitle}>Empowering Individuals Through Digital Education, <em>Creativity and Innovation.</em></h2>
          <Link href="/contact" className={styles.ctaBtn}>Contact us <span className={styles.ctaBtnIco}><ArrowUpRight size={16} /></span></Link>
        </div>
      </div>
    </section>
  </main>;
}
