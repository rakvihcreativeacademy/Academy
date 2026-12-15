'use client';
import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, CreditCard, FileText, Loader2, ShieldCheck, Upload, Wifi } from 'lucide-react';
import { DEFAULT_OFFERINGS, EXPERIENCE_LEVELS, GENDERS, OCCUPATIONS, PAYABLE_COURSE_SLUGS, RESERVATION_INR, discountPercent, formatInr, toCourseOffering, type CourseOffering, type PayableCourseSlug } from '@/lib/payments';
import { loadRazorpayCheckout } from '@/lib/razorpay-client';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';
import { site } from '@/lib/site';
import BookingAuthGate from '@/components/BookingAuthGate';
import MrpTag from '@/components/p/MrpTag';
import TermsConsent from '@/components/TermsConsent';

const LEARNING_MODES = [
  { value: 'Offline (In-studio, Bengaluru)', label: 'Offline', hint: 'At our Bengaluru studio' },
  { value: 'Online', label: 'Online', hint: 'Live classes from home' },
];

type Receipt = {
  id: string;
  course_title: string;
  student_name: string;
  amount_paise: number;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  payment_kind?: 'full' | 'reservation' | 'balance';
};

export default function EnrollmentForm({
  offering,
  onBusyChange,
  onDone,
}: {
  offering: CourseOffering;
  onBusyChange?: (busy: boolean) => void;
  onDone?: () => void;
}) {
  // Plan picker: starts on the plan the visitor clicked, then loads live fees/status for every payable plan.
  const [plans, setPlans] = useState<CourseOffering[]>(() =>
    PAYABLE_COURSE_SLUGS.map(slug => (slug === offering.slug ? offering : DEFAULT_OFFERINGS[slug])),
  );
  const [selectedSlug, setSelectedSlug] = useState<PayableCourseSlug>(offering.slug);
  const selected = plans.find(p => p.slug === selectedSlug) ?? offering;
  const isOpen = (p: CourseOffering) => p.is_live && p.enrollments_enabled;

  useEffect(() => {
    if (!configured) return;
    let cancelled = false;
    createClient()
      .from('course_offerings')
      .select('*')
      .in('slug', [...PAYABLE_COURSE_SLUGS])
      .then(({ data, error }) => {
        if (cancelled || error || !data) return;
        setPlans(PAYABLE_COURSE_SLUGS.map(slug => {
          const row = data.find(r => r.slug === slug);
          return row ? toCourseOffering(slug, row) : slug === offering.slug ? offering : DEFAULT_OFFERINGS[slug];
        }));
      });
    return () => { cancelled = true; };
  }, [offering]);

  const [authChecked, setAuthChecked] = useState(!configured);
  const [isSignedIn, setIsSignedIn] = useState(!configured);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState(GENDERS[0]);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [uploadedAadhaar, setUploadedAadhaar] = useState<{ path: string; name: string } | null>(null);
  const [education, setEducation] = useState('');
  const [occupation, setOccupation] = useState(OCCUPATIONS[0]);
  const [experienceLevel, setExperienceLevel] = useState(EXPERIENCE_LEVELS[0]);
  const [goals, setGoals] = useState('');
  const [learningMode, setLearningMode] = useState('');
  const [payType, setPayType] = useState<'full' | 'reserve'>('full');
  /** Unused ₹500 reservations already paid, per course (paise). */
  const [reservations, setReservations] = useState<Partial<Record<PayableCourseSlug, number>>>({});

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stageText, setStageText] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    const supabase = createClient();

    const applyUser = (user: { email?: string | null; user_metadata?: Record<string, unknown> } | null) => {
      if (!active) return;
      setIsSignedIn(Boolean(user));
      setAuthChecked(true);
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

  useEffect(() => {
    if (!isSignedIn || !configured) return;
    let cancelled = false;
    fetch('/api/payments/course-reservation', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => { if (!cancelled && d?.reservations) setReservations(d.reservations); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isSignedIn]);

  const reservedPaise = reservations[selected.slug] ?? 0;
  const canReserve = !reservedPaise && selected.price_inr > RESERVATION_INR;
  const effectivePayType = payType === 'reserve' && canReserve ? 'reserve' : 'full';
  const payNowInr = effectivePayType === 'reserve'
    ? RESERVATION_INR
    : Math.max(1, selected.price_inr - Math.round(reservedPaise / 100));

  const setBusyState = (v: boolean, text = '') => {
    setBusy(v);
    setStageText(text);
    onBusyChange?.(v);
  };

  const handleAadhaarInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 12);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    setAadhaarNumber(formatted);
  };

  const startRazorpayPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!learningMode) {
      setError('Please choose Online or Offline classes.');
      return;
    }

    if (!termsAccepted) {
      setError('Please read and agree to the Terms & Conditions before proceeding to payment.');
      return;
    }

    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
    if (cleanAadhaar.length !== 12) {
      setError('Please enter a valid 12-digit Aadhaar number.');
      return;
    }
    if (!uploadedAadhaar && !aadhaarFile) {
      setError('Please upload a clear copy of your Aadhaar card (JPG, PNG, WebP, or PDF).');
      return;
    }
    if (aadhaarFile && aadhaarFile.size > 5 * 1024 * 1024) {
      setError('Aadhaar file must be smaller than 5 MB.');
      return;
    }

    let aadhaarDoc = uploadedAadhaar;
    if (!aadhaarDoc && aadhaarFile) {
      setBusyState(true, 'Uploading Aadhaar document…');
      try {
        const uploadBody = new FormData();
        uploadBody.append('file', aadhaarFile);
        const upRes = await fetch('/api/enrollments/upload-aadhaar', { method: 'POST', body: uploadBody });
        const upData = await upRes.json();
        if (!upRes.ok || !upData?.path) {
          setError(upData?.error || 'Could not upload Aadhaar document. Please try again.');
          setBusyState(false);
          return;
        }
        aadhaarDoc = { path: upData.path, name: upData.name };
        setUploadedAadhaar(aadhaarDoc);
      } catch {
        setError('Could not upload Aadhaar document. Please try again.');
        setBusyState(false);
        return;
      }
    }

    if (!aadhaarDoc) {
      setError('Please upload your Aadhaar document first.');
      setBusyState(false);
      return;
    }

    setBusyState(true, 'Opening Razorpay checkout…');
    try {
      const [RazorpayCtor, orderRes] = await Promise.all([
        loadRazorpayCheckout(),
        fetch('/api/payments/course-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseSlug: selected.slug,
            payType: effectivePayType,
            name,
            email,
            phone,
            altPhone,
            dateOfBirth,
            gender,
            address,
            city,
            state: stateName,
            pincode,
            aadhaarNumber: cleanAadhaar,
            aadhaarDocPath: aadhaarDoc.path,
            aadhaarDocName: aadhaarDoc.name,
            education,
            occupation,
            experienceLevel,
            learningMode,
            goals,
          }),
        }),
      ]);

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData?.ok) {
        setError(orderData?.error || 'Could not initialize Razorpay checkout. Please review your details.');
        setBusyState(false);
        return;
      }

      let paymentOutcomeSent = false;
      const notifyFailure = (outcome: 'failed' | 'cancelled', reason?: string) => {
        if (paymentOutcomeSent || !orderData.enrollmentId || !orderData.orderId) return;
        paymentOutcomeSent = true;
        void fetch('/api/payments/notify-failure', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'course',
            recordId: orderData.enrollmentId,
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
        description: `${orderData.courseTitle || selected.title} — ${orderData.paymentKind === 'reservation' ? 'Seat reservation' : 'Course Registration'}`,
        image: '/brand/rakvih-mark.png?v=3',
        order_id: orderData.orderId,
        prefill: {
          name,
          email,
          contact: phone,
        },
        theme: { color: '#7b39fc' },
        modal: {
          ondismiss: () => {
            notifyFailure('cancelled', 'Checkout window closed before completing payment.');
            setBusyState(false);
          },
        },
        handler: async response => {
          paymentOutcomeSent = true;
          setBusyState(true, 'Verifying Razorpay payment…');
          try {
            const verifyRes = await fetch('/api/payments/course-verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                enrollmentId: orderData.enrollmentId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData?.ok) {
              setError(verifyData?.error || 'Payment verification failed. Please contact support with your Payment ID.');
              setBusyState(false);
              return;
            }
            setReceipt(verifyData.enrollment);
            if (verifyData.enrollment?.payment_kind === 'reservation') {
              setReservations(prev => ({ ...prev, [selected.slug]: verifyData.enrollment.amount_paise }));
            } else {
              setReservations(prev => ({ ...prev, [selected.slug]: 0 }));
            }
            setBusyState(false);
          } catch {
            setError('Could not verify your Razorpay payment. Please contact support if money was debited.');
            setBusyState(false);
          }
        },
      });

      rzp.on('payment.failed', fail => {
        const msg = fail?.error?.description || 'Payment failed or was declined. Please try again.';
        notifyFailure('failed', msg);
        setError(msg);
        setBusyState(false);
      });

      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while opening Razorpay. Please try again.');
      setBusyState(false);
    }
  };

  if (!authChecked) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '32px 16px' }}>
        <Loader2 size={18} className="pm-spin" />
        <span>Checking your account…</span>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <BookingAuthGate
        heading={`Sign in to enroll in ${selected.title}`}
        description="Please log in or create an account first to complete your course registration and payment."
      />
    );
  }

  if (receipt) {
    return (
      <div className="pm-pay-success">
        <span className="pm-pay-check"><CheckCircle2 size={34} /></span>
        <p className="pm-label">Payment verified · {receipt.payment_kind === 'reservation' ? 'Seat reserved' : 'Registration received'}</p>
        <h3>{receipt.payment_kind === 'reservation' ? `Seat reserved for ${receipt.course_title}` : `Registration confirmed for ${receipt.course_title}`}</h3>
        {receipt.payment_kind === 'reservation' && (
          <p className="pm-small">
            Your seat is held. When you are ready, click <strong>Join now</strong> again and choose this plan:{' '}
            you will pay only <strong>{formatInr(Math.max(1, selected.price_inr - Math.round(receipt.amount_paise / 100)))}</strong>{' '}
            ({formatInr(selected.price_inr)} − {formatInr(Math.round(receipt.amount_paise / 100))} already paid).
          </p>
        )}
        <p className="pm-small">
          Thank you, <strong>{receipt.student_name}</strong>! Your Razorpay payment has been verified.{' '}
          <strong>Our team will reach out via call or email</strong> with your batch onboarding details.
        </p>
        <dl className="pm-pay-receipt">
          <div><dt>{receipt.payment_kind === 'reservation' ? 'Reservation paid' : 'Programme fee paid'}</dt><dd>{formatInr(Math.round(receipt.amount_paise / 100))}</dd></div>
          <div><dt>Razorpay Payment ID</dt><dd className="pm-num">{receipt.razorpay_payment_id}</dd></div>
          <div><dt>Razorpay Order ID</dt><dd className="pm-num">{receipt.razorpay_order_id}</dd></div>
          <div><dt>Status</dt><dd>Paid · Confirmed</dd></div>
        </dl>
        {onDone && <button type="button" className="pm-btn" onClick={onDone}>Done</button>}
      </div>
    );
  }

  const disabled = !isOpen(selected);

  return (
    <form className="pm-pay-form pm-enroll-form" onSubmit={startRazorpayPayment}>
      <div className="ck">
        <section className="ck-step" aria-labelledby="ck-plan">
          <h4 id="ck-plan" className="ck-label">Choose your plan</h4>
          <div className="ck-plans" role="radiogroup" aria-labelledby="ck-plan">
            {plans.map(p => {
              const open = isOpen(p);
              const current = p.slug === selected.slug;
              const off = discountPercent(p);
              return (
                <button
                  key={p.slug}
                  type="button"
                  role="radio"
                  aria-checked={current}
                  disabled={!open && !current}
                  className={`ck-plan${current ? ' is-on' : ''}${open ? '' : ' is-soon'}`}
                  onClick={() => { if (open) { setSelectedSlug(p.slug); setPayType('full'); } }}
                >
                  <span className="ck-radio" aria-hidden="true" />
                  <span className="ck-plan-main">
                    <strong>{p.title}</strong>
                    <small>{open ? <><i className="ck-live" aria-hidden="true" />Live enrollment</> : 'Coming soon'} · {p.duration_label.split('·')[0].trim()}</small>
                  </span>
                  <span className="ck-plan-price">
                    {off > 0 && <span className="ck-mrp"><s>{formatInr(Number(p.mrp_inr))}</s><em>{off}% off</em></span>}
                    <b>{formatInr(p.price_inr)}</b>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="ck-step" aria-labelledby="ck-mode">
          <h4 id="ck-mode" className="ck-label">Class mode <span aria-hidden="true">*</span></h4>
          <div className="ck-seg" role="radiogroup" aria-labelledby="ck-mode">
            {LEARNING_MODES.map(m => (
              <label key={m.value} className={`ck-seg-opt${learningMode === m.value ? ' is-on' : ''}`}>
                <input
                  type="radio"
                  name="learningMode"
                  value={m.value}
                  required
                  checked={learningMode === m.value}
                  onChange={() => { setLearningMode(m.value); setError(''); }}
                />
                {m.label === 'Offline' ? <Building2 size={16} aria-hidden="true" /> : <Wifi size={16} aria-hidden="true" />}
                <span><strong>{m.label}</strong><small>{m.hint}</small></span>
              </label>
            ))}
          </div>
        </section>

        <section className="ck-step" aria-labelledby="ck-pay">
          <h4 id="ck-pay" className="ck-label">How you pay <span aria-hidden="true">*</span></h4>
          {reservedPaise > 0 ? (
            <div className="ck-reserved">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>
                <strong>Seat reserved</strong>
                <small>{formatInr(Math.round(reservedPaise / 100))} already paid · deducted from your fee</small>
              </span>
            </div>
          ) : (
            <div className="ck-pays" role="radiogroup" aria-labelledby="ck-pay">
              <label className={`ck-pay${effectivePayType === 'full' ? ' is-on' : ''}`}>
                <input type="radio" name="payType" value="full" checked={effectivePayType === 'full'} onChange={() => setPayType('full')} />
                <span className="ck-radio" aria-hidden="true" />
                <span className="ck-pay-name">Pay full fee</span>
                <b>{formatInr(selected.price_inr)}</b>
                <small>One-time payment</small>
              </label>
              {canReserve && (
                <label className={`ck-pay${effectivePayType === 'reserve' ? ' is-on' : ''}`}>
                  <input type="radio" name="payType" value="reserve" checked={effectivePayType === 'reserve'} onChange={() => setPayType('reserve')} />
                  <span className="ck-radio" aria-hidden="true" />
                  <span className="ck-pay-name">Reserve seat <em className="ck-norefund">No refund</em></span>
                  <b>{formatInr(RESERVATION_INR)}</b>
                  <small>Pay {formatInr(selected.price_inr - RESERVATION_INR)} later</small>
                </label>
              )}
            </div>
          )}

          <div className="ck-total">
            <span>
              To pay now
              {effectivePayType === 'reserve' && <small>The {formatInr(RESERVATION_INR)} reservation is non-refundable</small>}
              {reservedPaise > 0 && <small>{formatInr(selected.price_inr)} − {formatInr(Math.round(reservedPaise / 100))} reserved</small>}
            </span>
            <b>{formatInr(payNowInr)}</b>
          </div>
        </section>
      </div>

      <fieldset className="pm-enroll-group">
        <legend>01 · Personal details</legend>
        <label>
          Full name (as on Aadhaar) *
          <input required minLength={2} maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="Your full legal name" />
        </label>
        <label>
          Email address *
          <input type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
        </label>
        <div className="pm-pay-row">
          <label>
            Phone number *
            <input type="tel" required pattern="^[+()0-9 -]{8,20}$" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" />
          </label>
          <label>
            Alt phone number (optional)
            <input type="tel" pattern="^[+()0-9 -]{8,20}$" value={altPhone} onChange={e => setAltPhone(e.target.value)} placeholder="+91 98765 43210" />
          </label>
        </div>
        <div className="pm-pay-row">
          <label>
            Date of birth *
            <input type="date" required value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} />
          </label>
          <label>
            Gender *
            <select value={gender} onChange={e => setGender(e.target.value)}>
              {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset className="pm-enroll-group">
        <legend>02 · Residential address</legend>
        <label>
          Street address *
          <input required minLength={5} maxLength={400} value={address} onChange={e => setAddress(e.target.value)} placeholder="House / flat no., street, area" />
        </label>
        <div className="pm-pay-row three">
          <label>
            City *
            <input required minLength={2} maxLength={100} value={city} onChange={e => setCity(e.target.value)} placeholder="Bengaluru" />
          </label>
          <label>
            State *
            <input required minLength={2} maxLength={100} value={stateName} onChange={e => setStateName(e.target.value)} placeholder="Karnataka" />
          </label>
          <label>
            Pincode *
            <input required pattern="^[0-9]{6}$" maxLength={6} inputMode="numeric" value={pincode} onChange={e => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="560001" />
          </label>
        </div>
      </fieldset>

      <fieldset className="pm-enroll-group">
        <legend>03 · Aadhaar KYC verification</legend>
        <label>
          Aadhaar number (12 digits) *
          <input
            required
            inputMode="numeric"
            maxLength={14}
            value={aadhaarNumber}
            onChange={e => handleAadhaarInput(e.target.value)}
            placeholder="XXXX XXXX XXXX"
          />
        </label>
        <label>
          Upload Aadhaar card (JPG, PNG, WebP, or PDF · max 5 MB) *
          <span className={'pm-upload-box' + (aadhaarFile || uploadedAadhaar ? ' has-file' : '')}>
            {aadhaarFile || uploadedAadhaar ? <FileText size={18} /> : <Upload size={18} />}
            <span>
              {aadhaarFile
                ? `${aadhaarFile.name} (${(aadhaarFile.size / 1024).toFixed(0)} KB)`
                : uploadedAadhaar
                  ? `${uploadedAadhaar.name} (Uploaded)`
                  : 'Choose Aadhaar card file'}
            </span>
            <input
              type="file"
              required={!uploadedAadhaar}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={e => {
                setAadhaarFile(e.target.files?.[0] ?? null);
                setUploadedAadhaar(null);
              }}
            />
          </span>
        </label>
      </fieldset>

      <fieldset className="pm-enroll-group">
        <legend>04 · Background</legend>
        <div className="pm-pay-row">
          <label>
            Highest qualification *
            <input required minLength={2} maxLength={120} value={education} onChange={e => setEducation(e.target.value)} placeholder="e.g. B.Sc / 12th / Diploma" />
          </label>
          <label>
            Current role *
            <select value={occupation} onChange={e => setOccupation(e.target.value)}>
              {OCCUPATIONS.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
        </div>
        <div className="pm-pay-row single">
          <label>
            Video editing experience *
            <select value={experienceLevel} onChange={e => setExperienceLevel(e.target.value)}>
              {EXPERIENCE_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
        </div>
        <label>
          Creative goals (optional)
          <textarea rows={2} maxLength={1500} value={goals} onChange={e => setGoals(e.target.value)} placeholder="Tell us what you'd like to create or build after this programme…" />
        </label>
      </fieldset>

      <TermsConsent
        variant="training"
        checked={termsAccepted}
        onChange={next => {
          setTermsAccepted(next);
          if (next) setError('');
        }}
      />

      {error && <p className="pm-pay-error" role="alert">{error}</p>}

      <button type="submit" className="pm-btn pm-pay-submit" disabled={busy || disabled || !termsAccepted}>
        {busy ? <><Loader2 size={16} className="pm-spin" /> {stageText || 'Processing…'}</>
          : disabled ? 'Online enrollment currently paused'
            : <><CreditCard size={16} /> {effectivePayType === 'reserve' ? `Reserve seat · Pay ${formatInr(payNowInr)}` : `Pay ${formatInr(payNowInr)} with Razorpay`}</>}
      </button>

      <p className="pm-pay-trust"><ShieldCheck size={15} /> Aadhaar stored privately for admin verification · Secure payment via Razorpay</p>
    </form>
  );
}
