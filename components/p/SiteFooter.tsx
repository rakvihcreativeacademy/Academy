import DigitalWordmark from './DigitalWordmark';
import { ArrowUpRight, Facebook, Globe, Instagram, Linkedin, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import Link from '@/components/SiteLink';
import { nav, site } from '@/lib/site';
import { courses } from '@/lib/courses';
import styles from './SiteFooter.module.css';

const socialIcons: Record<string, React.ReactNode> = {
  Instagram: <Instagram size={17} />,
  Facebook: <Facebook size={17} />,
  YouTube: <Youtube size={17} />,
  LinkedIn: <Linkedin size={17} />,
  Google: <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 12h-8.5" /></svg>,
};

/** Site-wide black footer. */
export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.foot} data-media>
      <div className={styles.wrap}>
        {/* help prompt */}
        <div className={styles.cta}>
          <div>
            <p className={styles.kicker}><span /> Need a hand?</p>
            <p className={styles.ctaTitle}>Not sure which course fits you? <em>Ask us.</em></p>
          </div>
          <div className={styles.ctaBtns}>
            <Link className={styles.btnSun} href="/contact">Contact us <ArrowUpRight size={18} /></Link>
          </div>
        </div>

        {/* columns */}
        <div className={styles.grid}>
          <div className={styles.about}>
            <Link href="/" className={styles.brand} aria-label={`${site.name} — home`}>
              <span className={styles.originalLogo}>
                <img src="/brand/rakvih-logo.png" alt="RAKVIH Solutions Private Limited" width={1052} height={373} loading="lazy" />
              </span>
              <span className={styles.digitalLogo}>
                <DigitalWordmark lazy />
              </span>
            </Link>
            <p className={styles.tagline}>Your Story. Your Voice. Your Stage. Your Studio.</p>
            <p className={styles.services}>
              Premium Podcast Studio | Content Creation | Photography | Videography | Digital Production
            </p>
            <p className={styles.desc}>
              RAKVIH Digital, a sub-brand of RAKVIH Solutions Private Limited, provides a professionally designed creative production environment for creators, influencers, entrepreneurs, educators, doctors, brands and businesses. From podcasts and interviews to product shoots and brand campaigns, we offer infrastructure, equipment, technical assistance and post-production under one roof.
            </p>
            <div className={styles.social}>
              {site.social.filter(s => s.href).map(s => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}>{socialIcons[s.label]}</a>
              ))}
            </div>
          </div>

          <nav aria-label="Footer" className={styles.col}>
            <h3>Explore</h3>
            {nav.map(l => <Link key={l.href} href={l.href}>{l.href === '/about' ? 'About Us' : l.label}</Link>)}
          </nav>

          <nav aria-label="Courses" className={styles.col}>
            <h3>Courses</h3>
            {courses.map(c => <Link key={c.slug} href={`/courses/${c.slug}`}>{c.title}</Link>)}
            <Link href="/courses" className={styles.all}>All {courses.length} courses <ArrowUpRight size={14} /></Link>
          </nav>

          <div className={styles.col}>
            <h3>Contact and bookings</h3>
            <p className={styles.addressLine}>
              <MapPin size={16} aria-hidden="true" />
              <span>{site.address}</span>
            </p>
            <a href={`tel:${site.bookingPhone.replace(/\s+/g, '')}`}>
              <Phone size={16} aria-hidden="true" />
              <span>{site.bookingPhone}</span>
            </a>
            <a href={`tel:${site.secondPhone.replace(/\s+/g, '')}`}>
              <Phone size={16} aria-hidden="true" />
              <span>{site.secondPhone}</span>
            </a>
            <a href={`mailto:${site.email}`}>
              <Mail size={15} aria-hidden="true" />
              <span>{site.email}</span>
            </a>
            <a href={`mailto:${site.secondaryEmail}`}>
              <Mail size={15} aria-hidden="true" />
              <span>{site.secondaryEmail}</span>
            </a>
            <a href={site.website} target="_blank" rel="noopener noreferrer">
              <Globe size={15} aria-hidden="true" />
              <span>{site.websiteDisplay}</span>
            </a>
            <Link href="/contact#enquire" className={styles.apply}>Contact us <ArrowUpRight size={16} /></Link>
          </div>
        </div>

        {/* brand closing strip */}
        <div className={styles.closingStrip}>
          <p className={styles.closingLine}>
            Create. Record. Inspire. <em>Grow with RAKVIH Digital.</em>
          </p>
          <p className={styles.closingMeta}>
            <span>RAKVIH DIGITAL</span>
            <i aria-hidden="true">•</i>
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <i aria-hidden="true">•</i>
            <a href={`mailto:${site.secondaryEmail}`}>{site.secondaryEmail}</a>
            <i aria-hidden="true">•</i>
            <a href={`tel:${site.bookingPhone.replace(/\s+/g, '')}`}>{site.bookingPhone}</a>
            <i aria-hidden="true">•</i>
            <a href={`tel:${site.secondPhone.replace(/\s+/g, '')}`}>{site.secondPhone}</a>
          </p>
        </div>

        {/* bottom bar */}
        <div className={styles.bottom}>
          <span>© {year} RAKVIH Solutions Pvt. Ltd. All rights reserved.</span>
          <span className={styles.legal}><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms &amp; Conditions</Link></span>
          <span>Designed and powered by <a href="https://www.rakvih.in" target="_blank" rel="noopener noreferrer">RAKVIH</a></span>
        </div>
      </div>
    </footer>
  );
}
