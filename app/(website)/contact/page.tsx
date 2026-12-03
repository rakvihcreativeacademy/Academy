import { pageMeta } from '@/lib/seo';
import type { Metadata } from 'next';
import { ArrowUpRight, Clock, Globe, Mail, MapPin, Phone } from 'lucide-react';
import EnquiryForm from '@/components/EnquiryForm';
import NeonHero from '@/components/p/NeonHero';
import NeonScene from '@/components/p/NeonScene';
import { fontVars, heroFontVars } from '@/lib/fonts';
import { site } from '@/lib/site';
import styles from './contact.module.css';

export const metadata: Metadata = pageMeta({
  title: 'Contact RAKVIH Digital, Bengaluru',
  path: '/contact',
  description: 'Ask about courses, book the podcast studio or brief our production team. Visit RAKVIH Digital at Yeshwanthpur, Bengaluru, call or send an enquiry.',
});

export default function Contact() {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.name}, ${site.address}`)}`;

  return (
    <main className={`pm-page pm-contact ${styles.page} ${fontVars} ${heroFontVars}`}>
      <NeonHero
        word="Contact"
        pill="Get in touch"
        title="Let’s"
        italic="talk."
        lede="Ask about a course, book the podcast studio, or visit our Yeshwanthpur studio in Bengaluru."
        visual={<NeonScene variant="flow" />}
      >
        <a href="#enquire" className="pm-btn">Send an enquiry <ArrowUpRight size={15} /></a>
        <a href="#visit" className="pm-btn ghost on-dark">Studio address</a>
      </NeonHero>

      {/* ── Direct Contact & Full Studio Address Bento ── */}
      <section id="visit" className={styles.channelsSec} aria-labelledby="contact-channels-heading">
        <div className="pm-wrap">
          <header className={styles.channelsHead}>
            <span className={styles.pill}><i aria-hidden="true" /> Reach RAKVIH Digital</span>
            <h2 id="contact-channels-heading" className={styles.h2}>
              Visit our studio or <em>connect directly.</em>
            </h2>
            <p className={styles.sub}>
              Drop by our Bengaluru creative academy and podcast studio, or reach our desk by phone or email.
            </p>
          </header>

          <div className={styles.bento}>
            {/* Row 1 Left: Full Address Feature Card */}
            <article className={`${styles.card} ${styles.addressCard}`}>
              <div className={styles.cardTop}>
                <span className={styles.ico} aria-hidden="true"><MapPin size={21} /></span>
                <span className={styles.kicker}>Studio &amp; Academy Address</span>
              </div>
              <h3 className={styles.cardTitle}>{site.name} — Yeshwanthpur, Bengaluru</h3>
              <p className={styles.addressText}>{site.address}</p>
              <p className={styles.metaText}>{site.legalName} · {site.location}</p>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={styles.cardAction}>
                <span>Open in Google Maps</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </article>

            {/* Row 1 Right: Studio Hours Card */}
            <article className={`${styles.card} ${styles.hoursCard}`}>
              <div className={styles.cardTop}>
                <span className={styles.ico} aria-hidden="true"><Clock size={21} /></span>
                <span className={styles.kicker}>Studio Hours</span>
              </div>
              <h3 className={styles.cardTitle}>Mon – Sun · 10:00 AM – 8:00 PM</h3>
              <p className={styles.metaText}>
                Open all 7 days by scheduled slot. Weekday, weekend and flexible training batches are available for students and creators.
              </p>
              <a href="#enquire" className={styles.cardAction}>
                <span>Book a visit or slot</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </article>

            {/* Row 2 Left: Phone Bookings Card */}
            <article className={`${styles.card} ${styles.phoneCard}`}>
              <div className={styles.cardTop}>
                <span className={styles.ico} aria-hidden="true"><Phone size={20} /></span>
                <span className={styles.kicker}>Call &amp; Bookings</span>
              </div>
              <a href={`tel:${site.bookingPhone.replace(/\s+/g, '')}`} className={styles.cardLinkValue}>
                {site.bookingPhone}
              </a>
              <p className={styles.metaText}>
                Direct phone line for course admissions, Podcast Studio reservations and production enquiries.
              </p>
              <a href={`tel:${site.bookingPhone.replace(/\s+/g, '')}`} className={styles.cardAction}>
                <Phone size={15} aria-hidden="true" />
                <span>Call studio desk</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </article>

            {/* Row 2 Right: Email & Website Card */}
            <article className={`${styles.card} ${styles.emailCard}`}>
              <div className={styles.cardTop}>
                <span className={styles.ico} aria-hidden="true"><Mail size={20} /></span>
                <span className={styles.kicker}>Email &amp; Web</span>
              </div>
              <div className={styles.emailStack}>
                <a href={`mailto:${site.email}`} className={styles.cardLinkValue}>
                  {site.email}
                </a>
                <a href={`mailto:${site.secondaryEmail}`} className={styles.cardLinkSub}>
                  {site.secondaryEmail}
                </a>
              </div>
              <p className={styles.metaText}>
                Write to our desk for course admissions, corporate collaborations, syllabus details or official correspondence.
              </p>
              <div className={styles.cardActionRow}>
                <a href={`mailto:${site.email}`} className={styles.cardAction}>
                  <Mail size={15} aria-hidden="true" />
                  <span>Send an email</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
                <a href={site.website} target="_blank" rel="noopener noreferrer" className={styles.cardActionGhost}>
                  <Globe size={14} aria-hidden="true" />
                  <span>{site.websiteDisplay}</span>
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ── Direct Enquiry Section ── */}
      <section id="enquire" className={styles.enquireSec} aria-labelledby="contact-enquire-heading">
        <div className={`pm-wrap ${styles.enquireGrid}`}>
          <div className={styles.enquireCopy}>
            <span className={styles.pill}><i aria-hidden="true" /> Send an enquiry</span>
            <h2 id="contact-enquire-heading" className={styles.h2}>
              Tell us how we <em>can help.</em>
            </h2>
            <p className={styles.sub}>
              Pick what you’re interested in — course admission, podcast studio booking, production services, or a general question — and our team will review it right away.
            </p>

            <ol className={styles.stepsList}>
              <li>
                <span>01</span>
                <div>
                  <b>Choose your enquiry category</b>
                  <small>Switch between course admission, podcast studio booking, production services or a general question.</small>
                </div>
              </li>
              <li>
                <span>02</span>
                <div>
                  <b>Share your details &amp; schedule</b>
                  <small>Add your contact info, preferred timing and anything you’d like our team to prepare.</small>
                </div>
              </li>
              <li>
                <span>03</span>
                <div>
                  <b>Hear back from our team</b>
                  <small>Your enquiry goes straight to the {site.name} desk — we’ll reach out promptly.</small>
                </div>
              </li>
            </ol>

            <div className={styles.officeStrip}>
              <strong><MapPin size={14} aria-hidden="true" /> Full Studio Address</strong>
              <p>{site.address}</p>
            </div>
          </div>

          <div className={styles.formShell}>
            <div className={styles.formShellHead}>
              <span className={styles.pill}><i aria-hidden="true" /> Direct enquiry</span>
              <h3>A little about you.</h3>
              <p>Choose your enquiry type below and share a few details — our Bengaluru desk will get back to you promptly.</p>
            </div>
            <EnquiryForm
              type="general"
              allowTypeSwitch
              fromUrl
            />
            <p className={styles.formFine}>Beginners welcome — no prior creative experience needed.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
