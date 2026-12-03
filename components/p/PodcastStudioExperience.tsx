'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Film,
  GraduationCap,
  AlertCircle,
  Loader2,
  Lock,
  LogIn,
  MapPin,
  Megaphone,
  MessageCircle,
  Mic2,
  Phone,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { loadRazorpayCheckout } from '@/lib/razorpay-client';
import {
  APPLICANT_ROLES,
  DURATION_OPTIONS,
  PODCAST_PACKAGES,
  SETUP_ADDONS,
  STUDIO_FACILITY_PILLARS,
  STUDIO_SERVICES,
  STUDIO_SESSION_FLOW,
  TIME_SLOTS,
  computeStudioPricing,
  formatExactInr,
  formatPackageInr,
  isCompanyRole,
  validateIndianGstin,
  type FacilityPillar,
  type PackageId,
  type StudioAudienceCard,
} from '@/lib/podcast-studio';
import { applyPodcastDiscount, type PodcastDiscountMap } from '@/lib/podcast-discounts';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';
import { site, whatsappLink } from '@/lib/site';
import TermsConsent from '@/components/TermsConsent';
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
      return <Film size={20} strokeWidth={1.85} />;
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
      return <Video size={21} strokeWidth={1.85} />;
    case 'megaphone':
      return <Megaphone size={21} strokeWidth={1.85} />;
  }
}

type BookingConfirmation = {
  name: string;
  packageName: string;
  packagePrice: number;
  applicantRole: string;
  altPhone?: string;
  companyName?: string;
  gstin?: string;
  preferred: string;
  orderId: string;
  paymentId: string;
  whatsappText: string;
};

function splitSlotLabel(slot: string) {
  const m = slot.match(/^([^(]+)\(([^)]+)\)$/);
  if (m) return { title: m[1].trim(), windowText: m[2].trim() };
  return { title: 'Weekend / Flexible', windowText: 'Flexible studio hours' };
}

export default function PodcastStudioExperience({
  facilitiesEyebrow = 'Studio facilities',
  facilitiesTitle = 'Everything you need to record like a pro.',
  facilitiesDescription = 'Whether you are starting your first podcast or producing professional business content, walk in to an acoustically treated space with broadcast audio, 4K multi-camera video, studio lighting and technical support ready.',
  audienceEyebrow = 'Our community',
  audienceTitle = 'Who can book our studio?',
  audienceDescription = 'Designed for every voice and story — from first-time podcasters and solo educators to founders, creators and corporate teams.',
  discounts = {},
}: {
  facilitiesEyebrow?: string;
  facilitiesTitle?: string;
  facilitiesDescription?: string;
  audienceEyebrow?: string;
  audienceTitle?: string;
  audienceDescription?: string;
  discounts?: PodcastDiscountMap;
}) {
  const [authChecked, setAuthChecked] = useState(!configured);
  const [isSignedIn, setIsSignedIn] = useState(!configured);
  const [authWarning, setAuthWarning] = useState(false);

  const openAuthModal = useCallback((mode: 'login' | 'register') => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('rk:open-auth', { detail: mode }));
    }
  }, []);

  const flagAuthIfNeeded = useCallback(() => {
    if (authChecked && !isSignedIn) {
      setAuthWarning(true);
    }
  }, [authChecked, isSignedIn]);

  const [selectedPkgId, setSelectedPkgId] = useState<PackageId>('creator-growth');
  const [applicantRole, setApplicantRole] = useState<string>(APPLICANT_ROLES[1]);
  const [showName, setShowName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [duration, setDuration] = useState<string>(PODCAST_PACKAGES[3].defaultDuration);
  const [preferredDate, setPreferredDate] = useState('');
  const [timeSlot, setTimeSlot] = useState<string>(TIME_SLOTS[1]);
  const [addons, setAddons] = useState<string[]>(PODCAST_PACKAGES[3].defaultAddons);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stageText, setStageText] = useState('');
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<BookingConfirmation | null>(null);
  const [formPulse, setFormPulse] = useState(false);
  const [todayIso, setTodayIso] = useState('');
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState('');
  const [activeFacility, setActiveFacility] = useState(0);
  const [facilityPaused, setFacilityPaused] = useState(false);

  const formRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setTodayIso(new Date().toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    if (facilityPaused) return;
    const total = STUDIO_FACILITY_PILLARS.length;
    const timer = window.setInterval(() => {
      setActiveFacility(prev => (prev + 1) % total);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [facilityPaused]);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    const supabase = createClient();

    const applyUser = (user: { email?: string | null; user_metadata?: Record<string, unknown> } | null) => {
      if (!active) return;
      const signedIn = Boolean(user);
      setIsSignedIn(signedIn);
      setAuthChecked(true);
      if (signedIn) setAuthWarning(false);
      if (user) {
        if (user.email) setEmail(prev => prev || user.email || '');
        const metaName =
          typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.trim() : '';
        const metaPhone =
          typeof user.user_metadata?.phone === 'string' ? user.user_metadata.phone.trim() : '';
        if (metaName) setName(prev => prev || metaName);
        if (metaPhone) setPhone(prev => prev || metaPhone);
      }
    };

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => applyUser(session?.user ?? null))
      .catch(() => {
        if (active) {
          setIsSignedIn(false);
          setAuthChecked(true);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      applyUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const loadSlotsForDate = useCallback(async (date: string, signal?: AbortSignal) => {
    if (!date) {
      setBookedSlots([]);
      setSlotsLoading(false);
      setSlotsError('');
      return;
    }
    setSlotsLoading(true);
    setSlotsError('');
    try {
      const res = await fetch(`/api/podcast-slots?date=${encodeURIComponent(date)}`, {
        cache: 'no-store',
        signal,
      });
      const data = await res.json();
      if (signal?.aborted) return;
      if (!res.ok || !Array.isArray(data?.bookedSlots)) {
        setSlotsError(data?.error || 'Could not verify live slots right now.');
        setBookedSlots([]);
        return;
      }
      const taken: string[] = data.bookedSlots;
      setBookedSlots(taken);
      setTimeSlot(prev => {
        if (prev && !taken.includes(prev)) return prev;
        return TIME_SLOTS.find(slot => !taken.includes(slot)) ?? '';
      });
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError' || signal?.aborted) return;
      setSlotsError('Could not verify live slots right now.');
      setBookedSlots([]);
    } finally {
      if (!signal?.aborted) setSlotsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!preferredDate) {
      setBookedSlots([]);
      setSlotsLoading(false);
      setSlotsError('');
      return;
    }
    const ctrl = new AbortController();
    void loadSlotsForDate(preferredDate, ctrl.signal);
    return () => ctrl.abort();
  }, [preferredDate, loadSlotsForDate]);

  const selectedPackage = useMemo(
    () => PODCAST_PACKAGES.find(p => p.id === selectedPkgId) ?? PODCAST_PACKAGES[3],
    [selectedPkgId],
  );
  const selectedOffer = useMemo(
    () => applyPodcastDiscount(selectedPackage.priceInr, discounts[selectedPackage.id]),
    [selectedPackage.id, selectedPackage.priceInr, discounts],
  );
  const selectedPricing = useMemo(
    () => computeStudioPricing(selectedOffer.finalBaseInr),
    [selectedOffer.finalBaseInr],
  );
  const isCompanyBooking = isCompanyRole(applicantRole);
  const gstinCheck = useMemo(
    () => (gstin.trim() ? validateIndianGstin(gstin) : null),
    [gstin],
  );

  const freeSlotsCount = useMemo(
    () => TIME_SLOTS.filter(slot => !bookedSlots.includes(slot)).length,
    [bookedSlots],
  );
  const allSlotsBooked = Boolean(preferredDate) && !slotsLoading && freeSlotsCount === 0;

  function applyPackage(pkgId: PackageId, scrollToForm = false) {
    const pkg = PODCAST_PACKAGES.find(p => p.id === pkgId);
    if (!pkg) return;
    setSelectedPkgId(pkg.id);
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

  function toggleAddon(item: string) {
    setAddons(prev => (prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!isSignedIn) {
      setAuthWarning(true);
      setError('Please log in to book the Podcast Studio. Sign in or create an account before submitting.');
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim().replace(/\s+/g, ' ');
    const cleanAltPhone = altPhone.trim().replace(/\s+/g, ' ');
    const cleanCompanyName = isCompanyBooking ? companyName.trim() : '';
    const cleanCompanyAddress = isCompanyBooking ? companyAddress.trim() : '';
    const cleanGstin = gstin.trim().toUpperCase().replace(/\s+/g, '');

    if (cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[+()0-9 -]{8,20}$/.test(cleanPhone)) {
      setError('Please enter a valid mobile / WhatsApp number (digits, +, spaces or hyphens).');
      return;
    }
    if (cleanAltPhone && !/^[+()0-9 -]{8,20}$/.test(cleanAltPhone)) {
      setError('Please enter a valid alternative phone number or leave it blank.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (isCompanyBooking && cleanCompanyName.length < 2) {
      setError('Please enter your company name.');
      return;
    }
    if (cleanGstin) {
      const check = validateIndianGstin(cleanGstin);
      if (!check.valid) {
        setError(check.error || 'Please enter a valid 15-character GSTIN or leave it blank.');
        return;
      }
    }
    if (!preferredDate) {
      setError('Please pick your preferred recording date.');
      return;
    }
    if (slotsLoading) {
      setError('Checking slot availability for that date — please wait a moment.');
      return;
    }
    if (!timeSlot || bookedSlots.includes(timeSlot)) {
      setError('That time slot is already booked on this date. Please choose a free slot.');
      return;
    }
    if (!termsAccepted) {
      setError('Please read and agree to the Terms & Conditions before proceeding to payment.');
      return;
    }

    setBusy(true);
    setStageText('Opening Razorpay checkout…');
    try {
      const [RazorpayCtor, orderRes] = await Promise.all([
        loadRazorpayCheckout(),
        fetch('/api/payments/podcast-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            packageId: selectedPackage.id,
            name: cleanName,
            phone: cleanPhone,
            altPhone: cleanAltPhone,
            email: cleanEmail,
            applicantRole,
            companyName: cleanCompanyName,
            companyAddress: cleanCompanyAddress,
            gstin: cleanGstin,
            showName: showName.trim(),
            slotDuration: duration,
            preferredDate,
            preferredTime: timeSlot,
            addons,
            notes: notes.trim(),
          }),
        }),
      ]);

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData?.ok) {
        const msg = orderData?.error || 'Could not start Razorpay checkout. Please review your details.';
        if (orderRes.status === 409 || orderData?.code === 'SLOT_BOOKED') {
          void loadSlotsForDate(preferredDate);
        }
        setError(msg);
        toast.error(msg);
        setBusy(false);
        setStageText('');
        return;
      }

      let paymentOutcomeSent = false;
      const notifyFailure = (outcome: 'failed' | 'cancelled', reason?: string) => {
        if (paymentOutcomeSent || !orderData.bookingId || !orderData.orderId) return;
        paymentOutcomeSent = true;
        void fetch('/api/payments/notify-failure', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'podcast',
            recordId: orderData.bookingId,
            orderId: orderData.orderId,
            outcome,
            reason,
          }),
        }).catch(() => {});
      };

      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || 'INR',
        name: site.name,
        description: `Podcast Studio — ${selectedPackage.name}`,
        image: '/brand/rakvih-mark.png?v=3',
        order_id: orderData.orderId,
        prefill: {
          name: cleanName,
          email: cleanEmail,
          contact: cleanPhone,
        },
        theme: { color: '#7b39fc' },
        modal: {
          ondismiss: () => {
            notifyFailure('cancelled', 'Checkout window closed before completing payment.');
            setBusy(false);
            setStageText('');
          },
        },
        handler: async response => {
          paymentOutcomeSent = true;
          setBusy(true);
          setStageText('Verifying Razorpay payment…');
          try {
            const verifyRes = await fetch('/api/payments/podcast-verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                bookingId: orderData.bookingId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData?.ok) {
              const msg = verifyData?.error || 'Payment verification failed. Please contact support with your Payment ID.';
              setError(msg);
              toast.error(msg);
              setBusy(false);
              setStageText('');
              return;
            }

            void loadSlotsForDate(preferredDate);

            const orderId = verifyData.booking?.orderId || response.razorpay_order_id;
            const paymentId = verifyData.booking?.paymentId || response.razorpay_payment_id;
            const whatsappText = [
              `Hello ${site.name}, I just booked and paid for the Podcast Studio via Razorpay:`,
              `Name: ${cleanName}`,
              cleanAltPhone ? `Alt Phone: ${cleanAltPhone}` : '',
              cleanCompanyName ? `Company: ${cleanCompanyName}` : '',
              cleanGstin ? `GSTIN: ${cleanGstin}` : '',
              `Package: ${selectedPackage.name} (Total paid: ${formatExactInr(selectedPricing.totalInr)} incl. 18% GST)`,
              `Razorpay Payment ID: ${paymentId}`,
              `Order ID: ${orderId}`,
              `Preferred Slot: ${preferredDate} (${timeSlot})`,
            ]
              .filter(Boolean)
              .join('\n');

            setConfirmed({
              name: cleanName,
              packageName: selectedPackage.name,
              packagePrice: selectedPricing.totalInr,
              applicantRole,
              altPhone: cleanAltPhone || undefined,
              companyName: cleanCompanyName || undefined,
              gstin: cleanGstin || undefined,
              preferred: `${preferredDate} · ${timeSlot}`,
              orderId,
              paymentId,
              whatsappText,
            });
            toast.success('Payment verified! Your Podcast Studio slot is booked.');
          } catch {
            const msg = 'Could not verify your Razorpay payment. Please contact support if money was debited.';
            setError(msg);
            toast.error(msg);
          } finally {
            setBusy(false);
            setStageText('');
          }
        },
      });

      rzp.on('payment.failed', fail => {
        const msg = fail?.error?.description || 'Payment failed or was declined. Please try again.';
        notifyFailure('failed', msg);
        setError(msg);
        toast.error(msg);
        setBusy(false);
        setStageText('');
      });

      rzp.open();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong while opening Razorpay. Please try again.';
      setError(msg);
      toast.error(msg);
      setBusy(false);
      setStageText('');
    }
  }

  return (
    <>
      {/* ── SECTION 01 (After Banner): Studio Workflow ── */}
      <section className={styles.sec} id="workflow" aria-label="How a studio session works">
        <div className={`pm-wrap ${styles.inner}`}>
          <div className={styles.flowStrip} style={{ marginTop: 0 }}>
            <div className={styles.flowHead}>
              <span className={styles.flowKicker}>
                <i aria-hidden="true" /> Studio workflow
              </span>
              <strong>Walk in with your topic. Leave with broadcast-ready media.</strong>
            </div>
            <ol className={styles.flowSteps}>
              {STUDIO_SESSION_FLOW.map((s, idx) => (
                <li key={s.step} className={styles.flowCard}>
                  <div className={styles.flowCardTop}>
                    <span className={styles.flowStepPill}>Step {s.step}</span>
                    <span className={styles.flowStepGhost} aria-hidden="true">
                      {s.step}
                    </span>
                  </div>
                  <div className={styles.flowCardBody}>
                    <b>{s.title}</b>
                    <small>{s.detail}</small>
                  </div>
                  {idx < STUDIO_SESSION_FLOW.length - 1 && (
                    <span className={styles.flowArrow} aria-hidden="true" />
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── SECTION 02: Podcast Studio Packages ── */}
      <section className={`${styles.sec} ${styles.secAlt} ${styles.secPackages}`} id="packages" aria-labelledby="packages-heading">
        <div className={styles.packagesBackdrop} aria-hidden="true">
          <span className={styles.pkgOrbA} />
          <span className={styles.pkgOrbB} />
          <span className={styles.pkgOrbC} />
          <span className={styles.pkgBeam} />
          <span className={styles.pkgWaveTop} />
          <span className={styles.pkgWaveMid} />
          <span className={styles.pkgWaveBot} />
          <span className={styles.pkgGridMesh} />
        </div>
        <div className={`pm-wrap ${styles.inner}`}>
          <header className={styles.packagesHeader}>
            <span className={styles.eyebrow}>
              <i aria-hidden="true" /> Customer packages
            </span>
            <h2 id="packages-heading" className={styles.h2}>
              Choose the right plan for your <em>production requirements.</em>
            </h2>
            <p className={styles.lede}>
              All prices exclude 18% GST.
            </p>
          </header>

          <div className={styles.packagesGrid}>
            {PODCAST_PACKAGES.map(pkg => {
              const isSelected = selectedPkgId === pkg.id;
              const offer = applyPodcastDiscount(pkg.priceInr, discounts[pkg.id]);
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
                    {offer.hasDiscount ? (
                      <span className={styles.offerPill}>{offer.promoLabel}</span>
                    ) : (
                      <span className={styles.packageCode}>{pkg.code}</span>
                    )}
                  </div>

                  <div className={styles.packageTitleBlock}>
                    <h3>{pkg.name}</h3>
                    <p>{pkg.summary}</p>
                  </div>

                  <div className={styles.packagePriceRow}>
                    <div className={styles.priceStack}>
                      {offer.hasDiscount && (
                        <s className={styles.strikePrice}>{formatPackageInr(offer.originalInr)}</s>
                      )}
                      <strong>{formatPackageInr(offer.finalBaseInr)}</strong>
                    </div>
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
                      {isSelected ? `Book ${pkg.name}` : pkg.ctaLabel} · {formatPackageInr(offer.finalBaseInr)}
                    </span>
                    <ArrowDownRight size={17} aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>

          <div className={styles.packageFootnote}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            <p>
              <strong>Post-production included:</strong> Professional, Growth and Elite post-production includes audio enhancement and noise reduction, colour correction and grading, intro and outro integration, and basic graphics and branding. All prices exclude 18% GST.
            </p>
          </div>

          {/* Compare packages side-by-side table */}
          <div id="compare-packages" className={styles.compareTableWrap}>
            <div className={styles.compareTableHead}>
              <span className={styles.eyebrow}>
                <i aria-hidden="true" /> Side-by-side comparison
              </span>
              <h3>Compare packages</h3>
              <p>Quickly compare studio hours, cameras, edited episodes, reels and support across all 5 plans.</p>
            </div>
            <div className={styles.compareTableScroll}>
              <table className={styles.compareTable}>
                <thead>
                  <tr>
                    <th scope="col">Feature</th>
                    <th scope="col" className={selectedPkgId === 'studio-essential' ? styles.compareColActive : undefined} onClick={() => applyPackage('studio-essential', false)}>Essential</th>
                    <th scope="col" className={selectedPkgId === 'creator-basic' ? styles.compareColActive : undefined} onClick={() => applyPackage('creator-basic', false)}>Basic</th>
                    <th scope="col" className={selectedPkgId === 'podcast-professional' ? styles.compareColActive : undefined} onClick={() => applyPackage('podcast-professional', false)}>Professional</th>
                    <th scope="col" className={`${styles.compareColFeatured} ${selectedPkgId === 'creator-growth' ? styles.compareColActive : ''}`} onClick={() => applyPackage('creator-growth', false)}>Growth <span>Popular</span></th>
                    <th scope="col" className={selectedPkgId === 'elite-production' ? styles.compareColActive : undefined} onClick={() => applyPackage('elite-production', false)}>Elite</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Price (₹)</th>
                    {PODCAST_PACKAGES.map(pkg => {
                      const offer = applyPodcastDiscount(pkg.priceInr, discounts[pkg.id]);
                      return (
                        <td
                          key={pkg.id}
                          className={`${styles.comparePriceCell} ${pkg.featured ? styles.compareColFeatured : ''}`}
                        >
                          {offer.hasDiscount && (
                            <s className={styles.compareStrike}>
                              {offer.originalInr.toLocaleString('en-IN')}
                            </s>
                          )}
                          {offer.finalBaseInr.toLocaleString('en-IN')}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row">Studio hours</th>
                    <td>1</td>
                    <td>1</td>
                    <td>1</td>
                    <td className={styles.compareColFeatured}>3</td>
                    <td>8</td>
                  </tr>
                  <tr>
                    <th scope="row">Cameras</th>
                    <td className={styles.compareDash}>—</td>
                    <td>2</td>
                    <td>3</td>
                    <td className={styles.compareColFeatured}>3</td>
                    <td>3</td>
                  </tr>
                  <tr>
                    <th scope="row">Edited episodes</th>
                    <td className={styles.compareDash}>—</td>
                    <td>1</td>
                    <td>1</td>
                    <td className={styles.compareColFeatured}>2</td>
                    <td>4</td>
                  </tr>
                  <tr>
                    <th scope="row">Reels</th>
                    <td className={styles.compareDash}>—</td>
                    <td>2</td>
                    <td>2</td>
                    <td className={styles.compareColFeatured}>4</td>
                    <td>8</td>
                  </tr>
                  <tr>
                    <th scope="row">Lighting &amp; audio</th>
                    <td className={styles.compareDash}>—</td>
                    <td><span className={styles.compareYes}><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Yes</span></td>
                    <td><span className={styles.compareYes}><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Yes</span></td>
                    <td className={styles.compareColFeatured}><span className={styles.compareYes}><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Yes</span></td>
                    <td><span className={styles.compareYes}><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Yes</span></td>
                  </tr>
                  <tr>
                    <th scope="row">Technical support</th>
                    <td><span className={styles.compareYes}><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Yes</span></td>
                    <td><span className={styles.compareYes}><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Yes</span></td>
                    <td><span className={styles.compareYes}><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Yes</span></td>
                    <td className={styles.compareColFeatured}><span className={styles.compareYes}><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Yes</span></td>
                    <td><span className={styles.compareYes}><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Yes</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Pricing including GST summary table */}
          <div id="gst-pricing" className={styles.gstTableWrap}>
            <div className={styles.gstTableHead}>
              <span className={styles.eyebrow}>
                <i aria-hidden="true" /> Transparent billing
              </span>
              <h3>Pricing including GST</h3>
            </div>
            <div className={styles.gstTableScroll}>
              <table className={styles.gstTable}>
                <thead>
                  <tr>
                    <th scope="col">Package</th>
                    <th scope="col">Base price</th>
                    <th scope="col">GST (18%)</th>
                    <th scope="col">Total payable</th>
                  </tr>
                </thead>
                <tbody>
                  {PODCAST_PACKAGES.map(pkg => {
                    const offer = applyPodcastDiscount(pkg.priceInr, discounts[pkg.id]);
                    const pricing = computeStudioPricing(offer.finalBaseInr);
                    const isSelected = selectedPkgId === pkg.id;
                    return (
                      <tr
                        key={pkg.id}
                        className={isSelected ? styles.gstRowActive : undefined}
                        onClick={() => applyPackage(pkg.id, false)}
                      >
                        <td>
                          <strong>{pkg.name}</strong>
                          {offer.hasDiscount && (
                            <span className={styles.gstOfferTag}>{offer.promoLabel}</span>
                          )}
                        </td>
                        <td>
                          {offer.hasDiscount && (
                            <s className={styles.tableStrike}>{formatExactInr(offer.originalInr)}</s>
                          )}
                          {formatExactInr(pricing.baseInr)}
                        </td>
                        <td>{formatExactInr(pricing.gstInr)}</td>
                        <td className={styles.gstTotalCell}>{formatExactInr(pricing.totalInr)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Editing and additional services */}
          <div className={styles.additionalWrap}>
            <div className={styles.additionalHead}>
              <span className={styles.eyebrow}>
                <i aria-hidden="true" /> Editing &amp; additional services
              </span>
              <h3>Editing and additional services</h3>
            </div>
            <div className={styles.additionalGrid}>
              <article className={styles.additionalCard}>
                <div className={styles.additionalCardTop}>
                  <span className={styles.additionalIcon} aria-hidden="true">
                    <Film size={18} />
                  </span>
                  <span className={styles.additionalBadge}>Standalone editing</span>
                </div>
                <div className={styles.additionalPriceRow}>
                  <strong>₹5,999</strong>
                  <span>per episode · excl. 18% GST</span>
                  <span className={styles.durationHighlight}>Up to 45 mins / episode</span>
                </div>
                <p>
                  Includes one edited podcast <strong>up to 45 minutes</strong>, audio enhancement, colour correction, intro and outro integration, one thumbnail and three reels.
                </p>
              </article>

              <article className={styles.additionalCard}>
                <div className={styles.additionalCardTop}>
                  <span className={styles.additionalIcon} aria-hidden="true">
                    <SlidersHorizontal size={18} />
                  </span>
                  <span className={styles.additionalBadge}>Custom quotations</span>
                </div>
                <h4>Tailored studio &amp; monthly retainers</h4>
                <p>
                  Custom quotations are available for additional reels, editing, custom sets, product photography, model shoots, corporate and brand videos, and monthly content production. Teleprompter requirements are subject to confirmation.
                </p>
                <a
                  href={whatsappLink(
                    `Hello ${site.name}, I'd like a custom quotation for podcast editing or additional studio production services.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.additionalCta}
                >
                  <MessageCircle size={15} aria-hidden="true" />
                  <span>Request a custom quote on WhatsApp</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 03: (01) — Our Studio Facilities (Concise 6 Cards, No Top Spec Bar) ── */}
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

          {/* Auto-rotating 6-card spotlight carousel (advances from right every 3s) */}
          <div
            className={styles.facilityCarousel}
            onMouseEnter={() => setFacilityPaused(true)}
            onMouseLeave={() => setFacilityPaused(false)}
            onFocusCapture={() => setFacilityPaused(true)}
            onBlurCapture={() => setFacilityPaused(false)}
          >
            <div className={styles.facilityStage}>
              {STUDIO_FACILITY_PILLARS.map((item, idx) => {
                const total = STUDIO_FACILITY_PILLARS.length;
                const diff = (idx - activeFacility + total) % total;
                const pos =
                  diff === 0
                    ? 'active'
                    : diff === 1
                      ? 'next'
                      : diff === total - 1
                        ? 'prev'
                        : diff === 2
                          ? 'farNext'
                          : 'farPrev';
                return (
                  <article
                    key={item.id}
                    className={`${styles.facilityCard} ${styles.facilitySlide} ${styles[`slide_${pos}`]}`}
                    aria-hidden={pos !== 'active'}
                    onClick={() => {
                      if (pos !== 'active') setActiveFacility(idx);
                    }}
                  >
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
                    {pos === 'active' && (
                      <span
                        key={`${activeFacility}-${facilityPaused ? 'p' : 'r'}`}
                        className={`${styles.slideProgress} ${facilityPaused ? styles.slideProgressPaused : ''}`}
                        aria-hidden="true"
                      />
                    )}
                  </article>
                );
              })}
            </div>

            <div className={styles.carouselControls}>
              <button
                type="button"
                className={styles.carouselArrow}
                aria-label="Previous studio facility"
                onClick={() =>
                  setActiveFacility(prev => (prev - 1 + STUDIO_FACILITY_PILLARS.length) % STUDIO_FACILITY_PILLARS.length)
                }
              >
                <ChevronLeft size={18} />
              </button>

              <div className={styles.carouselDots} role="tablist" aria-label="Studio facilities">
                {STUDIO_FACILITY_PILLARS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeFacility}
                    aria-label={`${item.number} ${item.title}`}
                    className={`${styles.carouselDot} ${idx === activeFacility ? styles.carouselDotActive : ''}`}
                    onClick={() => setActiveFacility(idx)}
                  >
                    <span>{item.number}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                className={styles.carouselArrow}
                aria-label="Next studio facility"
                onClick={() => setActiveFacility(prev => (prev + 1) % STUDIO_FACILITY_PILLARS.length)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Our Services strip */}
          <div id="services" className={styles.servicesStrip}>
            <div className={styles.servicesHead}>
              <span className={styles.eyebrow}>
                <i aria-hidden="true" /> Our services
              </span>
              <h3>Everything we produce under one roof.</h3>
            </div>
            <ul className={styles.servicesGrid} aria-label="Our studio services">
              {STUDIO_SERVICES.map(service => (
                <li key={service} className={styles.servicePill}>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>{service}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>



      {/* ── SECTION 05: Podcast Studio Booking & Application Form ── */}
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
              <i aria-hidden="true" /> Apply &amp; Book
            </span>
            <h2 id="booking-heading" className={styles.h2}>
              Reserve your <em>recording slot.</em>
            </h2>
            <p className={styles.lede}>
              Tell us your package, speaker count, recording format and preferred timing. Your studio booking goes straight to the {site.name} studio team.
            </p>

            {/* Live Selected Package Preview */}
            <div className={styles.selectedSummary}>
              <div className={styles.selectedSummaryTop}>
                <span>Selected Package</span>
                <div>
                  {selectedOffer.hasDiscount && (
                    <s className={styles.summaryStrike}>{formatPackageInr(selectedOffer.originalInr)}</s>
                  )}
                  <b>{formatPackageInr(selectedOffer.finalBaseInr)}</b>
                </div>
              </div>
              <strong>
                {selectedPackage.name}
                {selectedOffer.hasDiscount && (
                  <span className={styles.gstOfferTag}>{selectedOffer.promoLabel}</span>
                )}
              </strong>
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
                  <b>Pay securely with Razorpay</b>
                  <small>Complete payment via UPI, Card, or NetBanking on Razorpay and lock your studio slot instantly.</small>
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
                <span className={styles.successTag}>Payment verified · Slot booked</span>
                <h3>Booking confirmed, {confirmed.name}!</h3>
                <p>
                  Thank you! Your Razorpay payment has been verified and your studio slot is reserved.{' '}
                  <strong>Our studio team will reach out via call or WhatsApp</strong> ahead of your session.
                </p>

                <dl className={styles.receiptGrid}>
                  <div>
                    <dt>Package &amp; total paid (incl. 18% GST)</dt>
                    <dd>
                      {confirmed.packageName} ({formatExactInr(confirmed.packagePrice)})
                    </dd>
                  </div>
                  <div>
                    <dt>Razorpay Payment ID</dt>
                    <dd>{confirmed.paymentId}</dd>
                  </div>
                  <div>
                    <dt>Applicant profile</dt>
                    <dd>{confirmed.applicantRole}{confirmed.companyName ? ` · ${confirmed.companyName}` : ''}</dd>
                  </div>
                  {(confirmed.gstin || confirmed.altPhone) && (
                    <div>
                      <dt>{confirmed.gstin ? 'GSTIN (ITC Invoice)' : 'Alternative Phone'}</dt>
                      <dd>{confirmed.gstin || confirmed.altPhone}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Preferred slot</dt>
                    <dd>{confirmed.preferred}</dd>
                  </div>
                  <div>
                    <dt>Razorpay Order ID</dt>
                    <dd>{confirmed.orderId}</dd>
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
                    <span>Share confirmation on WhatsApp</span>
                    <ArrowUpRight size={15} />
                  </a>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    onClick={() => {
                      setConfirmed(null);
                      setNotes('');
                      if (preferredDate) void loadSlotsForDate(preferredDate);
                    }}
                  >
                    Book another studio slot
                  </button>
                </div>
              </div>
            ) : (
              <form
                className={styles.form}
                onSubmit={onSubmit}
                onFocusCapture={flagAuthIfNeeded}
                onChangeCapture={flagAuthIfNeeded}
                noValidate
              >
                <div className={styles.formHeader}>
                  <div>
                    <span className={styles.formDotLabel}>
                      <i aria-hidden="true" /> Podcast Studio Booking Form
                    </span>
                    <h3>Tell us about your session.</h3>
                  </div>
                </div>

                {authWarning && !isSignedIn && (
                  <div className={styles.authAlert} role="alert" aria-live="assertive">
                    <div className={styles.authAlertHead}>
                      <AlertCircle size={17} aria-hidden="true" />
                      <span>Please log in to book the Podcast Studio</span>
                    </div>
                    <p className={styles.authAlertBody}>
                      You need to log in or create an account before submitting your studio booking.
                    </p>
                    <div className={styles.authAlertActions}>
                      <button type="button" className={styles.authAlertBtn} onClick={() => openAuthModal('login')}>
                        <LogIn size={15} aria-hidden="true" /> Log in
                      </button>
                      <button type="button" className={styles.authAlertBtnGhost} onClick={() => openAuthModal('register')}>
                        <UserPlus size={15} aria-hidden="true" /> Create account
                      </button>
                    </div>
                  </div>
                )}

                {/* Package Switcher */}
                <div className={styles.fieldGroup}>
                  <span className={styles.groupLabel}>01 · Select package *</span>
                  <div className={styles.packageSwitch} role="radiogroup" aria-label="Select podcast studio package">
                    {PODCAST_PACKAGES.map(pkg => {
                      const active = selectedPkgId === pkg.id;
                      const offer = applyPodcastDiscount(pkg.priceInr, discounts[pkg.id]);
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
                            {offer.hasDiscount && (
                              <s className={styles.optStrike}>{formatPackageInr(offer.originalInr)}</s>
                            )}
                            <b>{formatPackageInr(offer.finalBaseInr)}</b> · {pkg.billingLabel}
                            {offer.hasDiscount && (
                              <em className={styles.optOfferTag}>{offer.promoLabel}</em>
                            )}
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
                      <span>Alternative phone number <small>(optional)</small></span>
                      <input
                        name="altPhone"
                        type="tel"
                        maxLength={20}
                        autoComplete="tel"
                        value={altPhone}
                        onChange={e => setAltPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                      />
                    </label>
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
                  </div>

                  <div className={styles.row}>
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
                    <label>
                      <span>Podcast / Show or Brand Name <small>(optional)</small></span>
                      <input
                        name="showName"
                        maxLength={120}
                        value={showName}
                        onChange={e => setShowName(e.target.value)}
                        placeholder="e.g. The Founder Table / Channel name"
                      />
                    </label>
                  </div>

                  <label>
                    <span>GSTIN number <small>(optional)</small></span>
                    <input
                      name="gstin"
                      maxLength={15}
                      value={gstin}
                      onChange={e => setGstin(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, ''))}
                      placeholder="e.g. 29ABCDE1234F1Z5"
                      style={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}
                    />
                  </label>
                  {gstin.trim() && (
                    gstinCheck?.valid ? (
                      <p className={styles.gstBadgeOk}>
                        <CheckCircle2 size={14} aria-hidden="true" />
                        <span>
                          Valid GSTIN · {gstinCheck.stateName} ({gstinCheck.stateCode})
                        </span>
                      </p>
                    ) : (
                      <p className={styles.gstBadgeErr} role="alert">
                        <AlertCircle size={14} aria-hidden="true" />
                        <span>{gstinCheck?.error}</span>
                      </p>
                    )
                  )}

                  {isCompanyBooking && (
                    <div className={styles.companyBox}>
                      <div className={styles.companyBoxHead}>
                        <Building2 size={15} aria-hidden="true" />
                        <span>Company Details</span>
                      </div>
                      <div className={styles.row}>
                        <label>
                          Company name *
                          <input
                            name="companyName"
                            required
                            maxLength={150}
                            autoComplete="organization"
                            value={companyName}
                            onChange={e => setCompanyName(e.target.value)}
                            placeholder="e.g. Acme Media Pvt. Ltd."
                          />
                        </label>
                        <label>
                          <span>Company billing address <small>(optional)</small></span>
                          <input
                            name="companyAddress"
                            maxLength={300}
                            autoComplete="street-address"
                            value={companyAddress}
                            onChange={e => setCompanyAddress(e.target.value)}
                            placeholder="Registered office / billing address"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* Session & Schedule */}
                <div className={styles.fieldGroup}>
                  <span className={styles.groupLabel}>03 · Session schedule &amp; preferences</span>

                  <div className={styles.row}>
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
                  </div>

                  <div className={styles.slotPickerWrap}>
                    <div className={styles.slotPickerHead}>
                      <span className={styles.addonsLabel}>Preferred time slot *</span>
                      <span
                        className={`${styles.slotSummary} ${
                          slotsLoading
                            ? styles.slotSummaryBusy
                            : allSlotsBooked
                              ? styles.slotSummaryFull
                              : ''
                        }`}
                      >
                        {!preferredDate
                          ? 'Pick a date above to see live Booked vs Free slots'
                          : slotsLoading
                            ? 'Checking live slot availability…'
                            : slotsError
                              ? slotsError
                              : allSlotsBooked
                                ? 'All slots booked on this date — pick another date'
                                : `${freeSlotsCount} of ${TIME_SLOTS.length} slots free`}
                      </span>
                    </div>

                    <div className={styles.slotGrid} role="radiogroup" aria-label="Preferred time slot">
                      {TIME_SLOTS.map(slot => {
                        const isBooked = Boolean(preferredDate) && bookedSlots.includes(slot);
                        const isSelected = timeSlot === slot && !isBooked;
                        const { title, windowText } = splitSlotLabel(slot);
                        return (
                          <button
                            key={slot}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            disabled={isBooked || slotsLoading}
                            className={`${styles.slotCard} ${isSelected ? styles.slotCardActive : ''} ${
                              isBooked ? styles.slotCardBooked : ''
                            }`}
                            onClick={() => {
                              setTimeSlot(slot);
                              setError('');
                            }}
                          >
                            <span className={styles.slotCardText}>
                              <strong>{title}</strong>
                              <small>{windowText}</small>
                            </span>
                            {isBooked ? (
                              <span className={styles.slotBadgeBooked}>
                                <Lock size={11} aria-hidden="true" />
                                Booked
                              </span>
                            ) : preferredDate ? (
                              <span className={styles.slotBadgeFree}>Free</span>
                            ) : (
                              <span className={styles.slotBadgeIdle}>Pick date</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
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
                    <span>Episode topic, seating preference or special requests <small>(optional)</small></span>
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

                {authWarning && !isSignedIn && (
                  <div className={styles.authAlert} role="alert">
                    <div className={styles.authAlertHead}>
                      <AlertCircle size={17} aria-hidden="true" />
                      <span>Please log in to submit your booking</span>
                    </div>
                    <div className={styles.authAlertActions}>
                      <button type="button" className={styles.authAlertBtn} onClick={() => openAuthModal('login')}>
                        <LogIn size={15} aria-hidden="true" /> Log in to book
                      </button>
                      <button type="button" className={styles.authAlertBtnGhost} onClick={() => openAuthModal('register')}>
                        <UserPlus size={15} aria-hidden="true" /> Create account
                      </button>
                    </div>
                  </div>
                )}

                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}

                <div className={styles.paymentBreakdown} aria-label="Payment summary with GST">
                  <div className={styles.payBreakdownHead}>
                    <span>Payment summary</span>
                    <small>{selectedPackage.name}</small>
                  </div>
                  <div className={styles.payBreakdownRows}>
                    {selectedOffer.hasDiscount ? (
                      <>
                        <div>
                          <span>Original base price</span>
                          <span>{formatExactInr(selectedOffer.originalInr)}</span>
                        </div>
                        <div className={styles.payBreakdownDiscount}>
                          <span>Offer ({selectedOffer.promoLabel})</span>
                          <span>−{formatExactInr(selectedOffer.discountInr)}</span>
                        </div>
                        <div>
                          <span>Discounted base price</span>
                          <span>{formatExactInr(selectedPricing.baseInr)}</span>
                        </div>
                      </>
                    ) : (
                      <div>
                        <span>Base price</span>
                        <span>{formatExactInr(selectedPricing.baseInr)}</span>
                      </div>
                    )}
                    <div>
                      <span>GST (18%)</span>
                      <span>{formatExactInr(selectedPricing.gstInr)}</span>
                    </div>
                    {gstinCheck?.valid && (
                      <div className={styles.payBreakdownGstin}>
                        <span>GSTIN</span>
                        <span>{gstinCheck.normalized}</span>
                      </div>
                    )}
                    <div className={styles.payBreakdownTotal}>
                      <strong>Total payable</strong>
                      <strong>{formatExactInr(selectedPricing.totalInr)}</strong>
                    </div>
                  </div>
                </div>

                <TermsConsent
                  variant="studio"
                  checked={termsAccepted}
                  onChange={next => {
                    setTermsAccepted(next);
                    if (next) setError('');
                  }}
                />

                <button
                  type="submit"
                  disabled={busy || !termsAccepted || (authChecked && !isSignedIn) || (Boolean(preferredDate) && (slotsLoading || allSlotsBooked))}
                  className={styles.submit}
                >
                  {busy ? (
                    <>
                      <Loader2 size={18} className={styles.spin} />
                      <span>{stageText || 'Processing…'}</span>
                    </>
                  ) : authChecked && !isSignedIn ? (
                    <>
                      <Lock size={17} />
                      <span>Please log in to book</span>
                    </>
                  ) : (
                    <>
                      <CreditCard size={17} />
                      <span>
                        Pay {formatExactInr(selectedPricing.totalInr)} with Razorpay
                      </span>
                    </>
                  )}
                </button>

                <p className={styles.note}>
                  <ShieldCheck size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
                  Secure Razorpay checkout (UPI, Cards &amp; NetBanking) · Instant slot confirmation.
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
