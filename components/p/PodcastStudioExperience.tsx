'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  MapPin,
  Megaphone,
  MessageCircle,
  Mic2,
  Phone,
  Scissors,
  Send,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Users,
  Video,
} from 'lucide-react';
import { submitEnquiry } from '@/actions/enquiries';
import {
  APPLICANT_ROLES,
  DURATION_OPTIONS,
  PODCAST_PACKAGES,
  RECORDING_FORMATS,
  SETUP_ADDONS,
  SPEAKER_COUNTS,
  STUDIO_AUDIENCES,
  STUDIO_FACILITY_PILLARS,
  STUDIO_HIGHLIGHTS,
  STUDIO_SESSION_FLOW,
  TIME_SLOTS,
  formatPackageInr,
  type FacilityPillar,
  type PackageId,
  type StudioAudienceCard,
} from '@/lib/podcast-studio';
import { site, whatsappLink } from '@/lib/site';
import styles from './PodcastStudioExperience.module.css';

function FacilityIcon({ name }: { name: FacilityPillar['icon'] }) {
  switch (name) {
    case 'mic':
      return <Mic2 size={20} strokeWidth={1.85} />;
    case 'video':
      return <Video size={20} strokeWidth={1.85} />;
    case 'sun':
      return <Sun size={20} strokeWidth={1.85} />;
    case 'users':
      return <Users size={20} strokeWidth={1.85} />;
    case 'sliders':
      return <SlidersHorizontal size={20} strokeWidth={1.85} />;
    case 'scissors':
      return <Scissors size={20} strokeWidth={1.85} />;
  }
}

function AudienceIcon({ name }: { name: StudioAudienceCard['icon'] }) {
  switch (name) {
    case 'mic':
      return <Mic2 size={21} strokeWidth={1.85} />;
    case 'briefcase':
      return <Briefcase size={21} strokeWidth={1.85} />;
    case 'building':
      return <Building2 size={21} strokeWidth={1.85} />;
    case 'graduation':
      return <GraduationCap size={21} strokeWidth={1.85} />;
    case 'sparkles':
      return <Sparkles size={21} strokeWidth={1.85} />;
    case 'megaphone':
      return <Megaphone size={21} strokeWidth={1.85} />;
  }
}

type BookingConfirmation = {
  name: string;
  packageName: string;
  packagePrice: number;
  applicantRole: string;
  format: string;
  speakers: string;
  preferred: string;
  whatsappText: string;
};

export default function PodcastStudioExperience({
  facilitiesEyebrow = 'Our studio facilities',
  facilitiesTitle = 'Everything you need to record like a pro.',
  facilitiesDescription = 'Whether you are starting your first podcast or producing professional business content, walk in to an acoustically treated space with broadcast audio, 4K multi-camera video, studio lighting and technical support ready.',
  audienceEyebrow = 'Who can apply',
  audienceTitle = 'Who can book our studio?',
  audienceDescription = 'Designed for every voice and story — from first-time podcasters and solo educators to founders, creators and corporate teams.',
}: {
  facilitiesEyebrow?: string;
  facilitiesTitle?: string;
  facilitiesDescription?: string;
  audienceEyebrow?: string;
  audienceTitle?: string;
  audienceDescription?: string;
}) {
  const [selectedPkgId, setSelectedPkgId] = useState<PackageId>('complete-production');
  const [applicantRole, setApplicantRole] = useState<string>(APPLICANT_ROLES[0]);
  const [showName, setShowName] = useState('');
  const [format, setFormat] = useState<string>(PODCAST_PACKAGES[1].defaultFormat);
  const [speakers, setSpeakers] = useState<string>(SPEAKER_COUNTS[1]);
  const [duration, setDuration] = useState<string>(PODCAST_PACKAGES[1].defaultDuration);
  const [preferredDate, setPreferredDate] = useState('');
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[1]);
  const [addons, setAddons] = useState<string[]>(PODCAST_PACKAGES[1].defaultAddons);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<BookingConfirmation | null>(null);
  const [formPulse, setFormPulse] = useState(false);
  const [todayIso, setTodayIso] = useState('');

  const formRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setTodayIso(new Date().toISOString().slice(0, 10));
  }, []);

  const selectedPackage = useMemo(
    () => PODCAST_PACKAGES.find(p => p.id === selectedPkgId) ?? PODCAST_PACKAGES[1],
    [selectedPkgId],
  );

  function applyPackage(pkgId: PackageId, scrollToForm = false) {
    const pkg = PODCAST_PACKAGES.find(p => p.id === pkgId);
    if (!pkg) return;
    setSelectedPkgId(pkg.id);
    setFormat(pkg.defaultFormat);
    setDuration(pkg.defaultDuration);
    setAddons(pkg.defaultAddons);
    setConfirmed(null);
    setError('');
    if (scrollToForm) {
      setFormPulse(true);
      window.setTimeout(() => setFormPulse(false), 1100);
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function selectAudienceAndJump(audience: StudioAudienceCard) {
    setApplicantRole(audience.roleLabel);
    applyPackage(audience.recommendedPackage, true);
  }

  function toggleAddon(item: string) {
    setAddons(prev => (prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim().replace(/\s+/g, ' ');

    if (cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[+()0-9 -]{8,20}$/.test(cleanPhone)) {
      setError('Please enter a valid mobile / WhatsApp number (digits, +, spaces or hyphens).');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!preferredDate) {
      setError('Please pick your preferred recording date.');
      return;
    }

    const interest = `${selectedPackage.name} (${formatPackageInr(selectedPackage.priceInr)})`.slice(0, 150);
    const preferred = `${preferredDate} · ${timeSlot} · ${duration}`.slice(0, 120);

    const summaryLines = [
      `Package Selected: ${selectedPackage.name} (${formatPackageInr(selectedPackage.priceInr)} ${selectedPackage.billingLabel})`,
      `Booking As: ${applicantRole}`,
      showName.trim() ? `Show / Brand Name: ${showName.trim()}` : '',
      `Recording Format: ${format}`,
      `Speakers / Mics Needed: ${speakers}`,
      `Duration: ${duration}`,
      `Preferred Schedule: ${preferredDate} (${timeSlot})`,
      addons.length > 0 ? `Setup & Deliverables: ${addons.join(', ')}` : '',
      notes.trim() ? `Additional Notes: ${notes.trim()}` : '',
    ].filter(Boolean);

    const formattedMessage = summaryLines.join('\n').slice(0, 3000);

    setBusy(true);
    try {
      const res = await submitEnquiry({
        type: 'studio',
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        interest,
        preferred,
        learning_mode: '',
        message: formattedMessage,
      });

      if (!res.ok) {
        setError(res.error);
        toast.error(res.error);
        return;
      }

      const whatsappText = [
        `Hello ${site.name}, I just submitted a Podcast Studio booking request:`,
        `Name: ${cleanName}`,
        `Package: ${selectedPackage.name} (${formatPackageInr(selectedPackage.priceInr)})`,
        `Format: ${format} · ${speakers}`,
        `Preferred Slot: ${preferredDate} (${timeSlot})`,
      ].join('\n');

      setConfirmed({
        name: cleanName,
        packageName: selectedPackage.name,
        packagePrice: selectedPackage.priceInr,
        applicantRole,
        format,
        speakers,
        preferred: `${preferredDate} · ${timeSlot}`,
        whatsappText,
      });
      toast.success('Podcast studio application received! Our team will confirm your slot shortly.');
    } catch {
      const msg = 'Something went wrong while submitting your studio application. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* ── SECTION 01: Content-Oriented Facilities (Zero Images) ── */}
      <section className={styles.sec} id="facilities" aria-labelledby="facilities-heading">
        <div className={`pm-wrap ${styles.inner}`}>
          <header className={styles.sectionHead}>
            <div className={styles.headMain}>
              <span className={styles.eyebrow}>
                <i aria-hidden="true" /> (01) — {facilitiesEyebrow}
              </span>
              <h2 id="facilities-heading" className={styles.h2}>
                {facilitiesTitle.includes('record like a pro') ? (
                  <>
                    Everything you need to <em>record like a pro.</em>
                  </>
                ) : (
                  facilitiesTitle
                )}
              </h2>
            </div>
            <p className={styles.lede}>{facilitiesDescription}</p>
          </header>

          {/* Studio quick-spec metrics */}
          <div className={styles.specsBar} aria-label="Studio core capabilities">
            {STUDIO_HIGHLIGHTS.map(item => (
              <div key={item.label} className={styles.specTile}>
                <strong>{item.value}</strong>
                <div>
                  <span>{item.label}</span>
                  <small>{item.detail}</small>
                </div>
              </div>
            ))}
          </div>

          {/* 6 content-oriented facility & production modules (no images) */}
          <div className={styles.facilityGrid}>
            {STUDIO_FACILITY_PILLARS.map(item => (
              <article key={item.id} className={styles.facilityCard}>
                <div className={styles.facilityTop}>
                  <span className={styles.facilityIcon} aria-hidden="true">
                    <FacilityIcon name={item.icon} />
                  </span>
                  <span className={styles.facilityTag}>{item.tag}</span>
                  <span className={styles.facilityNum}>{item.number}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <ul className={styles.specList}>
                  {item.specs.map(spec => (
                    <li key={spec}>
                      <Check size={14} aria-hidden="true" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          {/* 4-step studio session flow */}
          <div className={styles.flowStrip} aria-label="How a studio session works">
            <div className={styles.flowHead}>
              <span className={styles.flowKicker}>Studio workflow</span>
              <strong>Walk in with your topic. Leave with broadcast-ready media.</strong>
            </div>
            <ol className={styles.flowSteps}>
              {STUDIO_SESSION_FLOW.map(s => (
                <li key={s.step}>
                  <span>{s.step}</span>
                  <div>
                    <b>{s.title}</b>
                    <small>{s.detail}</small>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── SECTION 02: Who Can Apply / Book (Attractive Interactive Cards, Zero Stock Avatars) ── */}
      <section className={`${styles.sec} ${styles.secAlt}`} id="who-can-book" aria-labelledby="audience-heading">
        <div className={`pm-wrap ${styles.inner}`}>
          <header className={styles.sectionHead}>
            <div className={styles.headMain}>
              <span className={styles.eyebrow}>
                <i aria-hidden="true" /> (02) — {audienceEyebrow}
              </span>
              <h2 id="audience-heading" className={styles.h2}>
                {/book our studio/i.test(audienceTitle) ? (
                  <>
                    Who can <em>book our studio?</em>
                  </>
                ) : (
                  audienceTitle
                )}
              </h2>
            </div>
            <div className={styles.headSide}>
              <p className={styles.lede}>{audienceDescription}</p>
              <div className={styles.welcomePills}>
                <span>Beginners &amp; first-time hosts welcome</span>
                <span>No personal equipment required</span>
                <span>Dedicated technician included</span>
              </div>
            </div>
          </header>

          <div className={styles.audienceGrid}>
            {STUDIO_AUDIENCES.map((aud, index) => (
              <article
                key={aud.id}
                className={styles.audienceCard}
                style={{ '--idx': index } as CSSProperties}
              >
                <div className={styles.audienceTop}>
                  <span className={styles.audiencePass}>PASS · {aud.number}</span>
                  <span className={styles.eqMini} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                </div>

                <div className={styles.audienceIdentity}>
                  <span className={styles.audienceIcon} aria-hidden="true">
                    <AudienceIcon name={aud.icon} />
                  </span>
                  <div>
                    <span className={styles.audienceTag}>{aud.tag}</span>
                    <h3>{aud.title}</h3>
                  </div>
                </div>

                <p className={styles.audienceDesc}>{aud.description}</p>

                <ul className={styles.fitTags} aria-label={`Recommended setup for ${aud.title}`}>
                  {aud.fit.map(tag => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>

                <button
                  type="button"
                  className={styles.audienceCta}
                  onClick={() => selectAudienceAndJump(aud)}
                >
                  <span>Apply as {aud.roleLabel.split('/')[0].trim()}</span>
                  <ArrowDownRight size={16} aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 03: Two Podcast Studio Packages ── */}
      <section className={styles.sec} id="packages" aria-labelledby="packages-heading">
        <div className={`pm-wrap ${styles.inner}`}>
          <header className={styles.packagesHeader}>
            <span className={styles.eyebrow}>
              <i aria-hidden="true" /> (03) — Studio Packages
            </span>
            <h2 id="packages-heading" className={styles.h2}>
              Two clear packages. <em>Choose what fits.</em>
            </h2>
            <p className={styles.lede}>
              Transparent Bengaluru studio pricing — whether you want a plug-and-play multi-camera recording slot or complete end-to-end editing and social reels.
            </p>
          </header>

          <div className={styles.packagesGrid}>
            {PODCAST_PACKAGES.map(pkg => {
              const isSelected = selectedPkgId === pkg.id;
              return (
                <article
                  key={pkg.id}
                  className={`${styles.packageCard} ${pkg.featured ? styles.packageFeatured : ''} ${isSelected ? styles.packageSelected : ''}`}
                >
                  <div className={styles.packageTopRow}>
                    <span className={styles.packageBadge}>
                      {pkg.featured && <i aria-hidden="true" />}
                      {pkg.badge}
                    </span>
                    <span className={styles.packageCode}>{pkg.code}</span>
                  </div>

                  <div className={styles.packageTitleBlock}>
                    <h3>{pkg.name}</h3>
                    <p>{pkg.summary}</p>
                  </div>

                  <div className={styles.packagePriceRow}>
                    <strong>{formatPackageInr(pkg.priceInr)}</strong>
                    <div>
                      <span>{pkg.billingLabel}</span>
                      <small>{pkg.durationLabel}</small>
                    </div>
                  </div>

                  <div className={styles.idealBox}>
                    <span>Best for:</span>
                    <b>{pkg.idealFor}</b>
                  </div>

                  <ul className={styles.packageFeatures}>
                    {pkg.features.map(feat => (
                      <li key={feat}>
                        <span className={styles.featCheck} aria-hidden="true">
                          <Check size={13} strokeWidth={2.5} />
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    className={`${styles.packageBtn} ${pkg.featured ? styles.packageBtnPrimary : styles.packageBtnSecondary}`}
                    onClick={() => applyPackage(pkg.id, true)}
                  >
                    <span>
                      {isSelected ? `Book ${pkg.name}` : pkg.ctaLabel} · {formatPackageInr(pkg.priceInr)}
                    </span>
                    <ArrowDownRight size={17} aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>

          <div className={styles.packageFootnote}>
            <Clock size={16} aria-hidden="true" />
            <p>
              <strong>Flexible durations &amp; custom retainers:</strong> Need audio-only recording, a half-day (4 hrs), full-day (8 hrs), or a monthly multi-episode season? Pick your preferred slot duration in the application form below and our team will share a custom quote.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 04: Podcast Studio Booking & Application Form ── */}
      <section
        ref={formRef}
        className={`${styles.sec} ${styles.secForm}`}
        id="enquire"
        aria-labelledby="booking-heading"
      >
        <div className={`pm-wrap ${styles.inner} ${styles.bookingGrid}`}>
          {/* Left column: Booking guide + Live selected package summary */}
          <div className={styles.bookingCopy}>
            <span className={styles.eyebrow}>
              <i aria-hidden="true" /> (04) — Apply &amp; Book
            </span>
            <h2 id="booking-heading" className={styles.h2}>
              Reserve your <em>recording slot.</em>
            </h2>
            <p className={styles.lede}>
              Tell us your package, speaker count, recording format and preferred timing. Your studio application goes straight to the {site.name} studio team.
            </p>

            {/* Live Selected Package Preview */}
            <div className={styles.selectedSummary}>
              <div className={styles.selectedSummaryTop}>
                <span>Selected Package</span>
                <b>{formatPackageInr(selectedPackage.priceInr)}</b>
              </div>
              <strong>{selectedPackage.name}</strong>
              <small>{selectedPackage.durationLabel}</small>
            </div>

            <ol className={styles.bookingSteps}>
              <li>
                <span>01</span>
                <div>
                  <b>Choose package &amp; session format</b>
                  <small>Pick Studio Session or Complete Episode Production, plus audio or 4K multi-cam video.</small>
                </div>
              </li>
              <li>
                <span>02</span>
                <div>
                  <b>Share speakers, schedule &amp; setup</b>
                  <small>Let us know how many mics, your preferred date/time and any teleprompter or editing needs.</small>
                </div>
              </li>
              <li>
                <span>03</span>
                <div>
                  <b>Get slot confirmation from our team</b>
                  <small>We verify calendar availability and confirm setup details over phone or WhatsApp.</small>
                </div>
              </li>
            </ol>

            <div className={styles.contactStrip}>
              <a href={`tel:+${site.whatsapp}`}>
                <Phone size={15} aria-hidden="true" />
                <span>{site.whatsappDisplay}</span>
              </a>
              <a
                href={whatsappLink(
                  `Hello ${site.name}, I'd like to enquire about booking the Podcast Studio (${selectedPackage.name}).`,
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={15} aria-hidden="true" />
                <span>WhatsApp Studio Desk</span>
              </a>
              <span>
                <MapPin size={15} aria-hidden="true" />
                <span>{site.location}</span>
              </span>
            </div>
          </div>

          {/* Right column: Dedicated Podcast Application Form */}
          <div className={`${styles.formCard} ${formPulse ? styles.formPulse : ''}`}>
            {confirmed ? (
              <div className={styles.successBox} role="status" aria-live="polite">
                <div className={styles.successIcon}>
                  <CheckCircle2 size={32} />
                </div>
                <span className={styles.successTag}>Studio application received</span>
                <h3>We&rsquo;ve got your request, {confirmed.name}!</h3>
                <p>
                  Our Bengaluru studio coordinator will review your slot request and reach out shortly to confirm your session.
                </p>

                <dl className={styles.receiptGrid}>
                  <div>
                    <dt>Package</dt>
                    <dd>
                      {confirmed.packageName} ({formatPackageInr(confirmed.packagePrice)})
                    </dd>
                  </div>
                  <div>
                    <dt>Applicant profile</dt>
                    <dd>{confirmed.applicantRole}</dd>
                  </div>
                  <div>
                    <dt>Format &amp; speakers</dt>
                    <dd>
                      {confirmed.format} · {confirmed.speakers}
                    </dd>
                  </div>
                  <div>
                    <dt>Preferred slot</dt>
                    <dd>{confirmed.preferred}</dd>
                  </div>
                </dl>

                <div className={styles.successActions}>
                  <a
                    href={whatsappLink(confirmed.whatsappText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.waBtn}
                  >
                    <MessageCircle size={17} />
                    <span>Also notify on WhatsApp</span>
                    <ArrowUpRight size={15} />
                  </a>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    onClick={() => {
                      setConfirmed(null);
                      setNotes('');
                    }}
                  >
                    Submit another request
                  </button>
                </div>
              </div>
            ) : (
              <form className={styles.form} onSubmit={onSubmit} noValidate>
                <div className={styles.formHeader}>
                  <div>
                    <span className={styles.formDotLabel}>
                      <i aria-hidden="true" /> Podcast Studio Booking Form
                    </span>
                    <h3>Tell us about your session.</h3>
                  </div>
                </div>

                {/* Package Switcher */}
                <div className={styles.fieldGroup}>
                  <span className={styles.groupLabel}>01 · Select package *</span>
                  <div className={styles.packageSwitch} role="radiogroup" aria-label="Select podcast studio package">
                    {PODCAST_PACKAGES.map(pkg => {
                      const active = selectedPkgId === pkg.id;
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`${styles.pkgOption} ${active ? styles.pkgOptionActive : ''}`}
                          onClick={() => applyPackage(pkg.id, false)}
                        >
                          <span className={styles.pkgOptionTop}>
                            <strong>{pkg.name}</strong>
                            <span className={styles.pkgOptionCheck} aria-hidden="true">
                              {active && <Check size={13} strokeWidth={2.8} />}
                            </span>
                          </span>
                          <span className={styles.pkgOptionMeta}>
                            <b>{formatPackageInr(pkg.priceInr)}</b> · {pkg.billingLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Applicant Details */}
                <div className={styles.fieldGroup}>
                  <span className={styles.groupLabel}>02 · Contact &amp; profile</span>
                  <div className={styles.row}>
                    <label>
                      Full name *
                      <input
                        name="name"
                        required
                        maxLength={120}
                        autoComplete="name"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="Your full name"
                      />
                    </label>
                    <label>
                      Mobile / WhatsApp number *
                      <input
                        name="phone"
                        type="tel"
                        required
                        maxLength={20}
                        autoComplete="tel"
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                      />
                    </label>
                  </div>

                  <div className={styles.row}>
                    <label>
                      Email address *
                      <input
                        name="email"
                        type="email"
                        required
                        maxLength={254}
                        autoComplete="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </label>
                    <label>
                      Who are you booking as? *
                      <select
                        name="applicantRole"
                        value={applicantRole}
                        onChange={e => setApplicantRole(e.target.value)}
                      >
                        {APPLICANT_ROLES.map(role => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label>
                    Podcast / Show or Brand Name <small>(optional)</small>
                    <input
                      name="showName"
                      maxLength={120}
                      value={showName}
                      onChange={e => setShowName(e.target.value)}
                      placeholder="e.g. The Founder Table / Company or Channel name"
                    />
                  </label>
                </div>

                {/* Session & Technical Specs */}
                <div className={styles.fieldGroup}>
                  <span className={styles.groupLabel}>03 · Session &amp; technical setup</span>
                  <div className={styles.row}>
                    <label>
                      Recording format *
                      <select name="format" value={format} onChange={e => setFormat(e.target.value)}>
                        {RECORDING_FORMATS.map(item => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Speakers / mics needed *
                      <select name="speakers" value={speakers} onChange={e => setSpeakers(e.target.value)}>
                        {SPEAKER_COUNTS.map(count => (
                          <option key={count} value={count}>
                            {count}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className={styles.rowThree}>
                    <label>
                      Slot duration *
                      <select name="duration" value={duration} onChange={e => setDuration(e.target.value)}>
                        {DURATION_OPTIONS.map(opt => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Preferred date *
                      <span className={styles.dateInputWrap}>
                        <Calendar size={15} aria-hidden="true" />
                        <input
                          name="preferredDate"
                          type="date"
                          required
                          min={todayIso || undefined}
                          value={preferredDate}
                          onChange={e => setPreferredDate(e.target.value)}
                        />
                      </span>
                    </label>
                    <label>
                      Preferred time window *
                      <select name="timeSlot" value={timeSlot} onChange={e => setTimeSlot(e.target.value)}>
                        {TIME_SLOTS.map(slot => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className={styles.addonsWrap}>
                    <span className={styles.addonsLabel}>Setup &amp; deliverables preferences</span>
                    <div className={styles.addonsGrid}>
                      {SETUP_ADDONS.map(item => {
                        const checked = addons.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            aria-pressed={checked}
                            className={`${styles.addonChip} ${checked ? styles.addonChipOn : ''}`}
                            onClick={() => toggleAddon(item)}
                          >
                            <Check size={13} aria-hidden="true" />
                            <span>{item}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label>
                    Episode topic, seating preference or special requests <small>(optional)</small>
                    <textarea
                      name="notes"
                      rows={3}
                      maxLength={1500}
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="Tell us about table vs lounge seating, backdrop mood, remote guest call-in, or number of episodes planned…"
                    />
                  </label>
                </div>

                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}

                <button type="submit" disabled={busy} className={styles.submit}>
                  {busy ? (
                    <>
                      <Loader2 size={18} className={styles.spin} />
                      <span>Submitting studio application…</span>
                    </>
                  ) : (
                    <>
                      <Send size={17} />
                      <span>
                        Apply for {selectedPackage.name} · {formatPackageInr(selectedPackage.priceInr)}
                      </span>
                    </>
                  )}
                </button>

                <p className={styles.note}>
                  Your booking request is sent straight to the {site.name} team — we confirm slot availability before any payment.
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
