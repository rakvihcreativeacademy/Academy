'use client';
import { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Loader2, QrCode, ShieldCheck, Upload } from 'lucide-react';
import { formatInr, type CourseOffering } from '@/lib/payments';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';
import BookingAuthGate from '@/components/BookingAuthGate';
import ScanAndPayPanel, { type ScanAndPaySubmission } from '@/components/ScanAndPayPanel';

const DEFAULT_LEARNING_MODE = 'In-studio (Bengaluru)';
const GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];
const OCCUPATIONS = ['Student', 'Working Professional', 'Freelancer', 'Content Creator', 'Business Owner', 'Other'];
const EXPERIENCE_LEVELS = ['Complete Beginner', 'Some Basic Editing', 'Intermediate', 'Advanced'];

type Receipt = {
  id: string;
  course_title: string;
  student_name: string;
  amount_paise: number;
  reference_id: string;
  payment_utr: string;
  payment_proof_name?: string;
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
  const [authChecked, setAuthChecked] = useState(!configured);
  const [isSignedIn, setIsSignedIn] = useState(!configured);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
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
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [goals, setGoals] = useState('');

  const [step, setStep] = useState<'details' | 'pay'>('details');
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

  const proceedToPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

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

    if (!uploadedAadhaar && aadhaarFile) {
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
        setUploadedAadhaar({ path: upData.path, name: upData.name });
      } catch {
        setError('Could not upload Aadhaar document. Please try again.');
        setBusyState(false);
        return;
      }
      setBusyState(false);
    }

    setStep('pay');
  };

  const confirmPayment = async ({ paymentUtr, paymentProofPath, paymentProofName }: ScanAndPaySubmission) => {
    if (!uploadedAadhaar) {
      setError('Please upload your Aadhaar document first.');
      setStep('details');
      return;
    }

    setError('');
    setBusyState(true, 'Submitting registration & payment…');
    try {
      const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
      const res = await fetch('/api/payments/course-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseSlug: 'video-editing',
          name,
          email,
          phone,
          dateOfBirth,
          gender,
          address,
          city,
          state: stateName,
          pincode,
          aadhaarNumber: cleanAadhaar,
          aadhaarDocPath: uploadedAadhaar.path,
          aadhaarDocName: uploadedAadhaar.name,
          education,
          occupation,
          experienceLevel,
          learningMode: DEFAULT_LEARNING_MODE,
          emergencyContactName,
          emergencyContactPhone,
          goals,
          paymentUtr,
          paymentProofPath,
          paymentProofName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Could not submit your registration. Please review your details.');
        setBusyState(false);
        return;
      }
      setReceipt(data.enrollment);
      setBusyState(false);
    } catch {
      setError('Something went wrong while submitting your enrollment. Please try again.');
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
        heading={`Sign in to enroll in ${offering.title}`}
        description="Please log in or create an account first to complete your course registration and payment."
      />
    );
  }

  if (receipt) {
    return (
      <div className="pm-pay-success">
        <span className="pm-pay-check"><CheckCircle2 size={34} /></span>
        <p className="pm-label">Payment submitted · Under review</p>
        <h3>Registration received for {receipt.course_title}</h3>
        <p className="pm-small">
          Thank you, <strong>{receipt.student_name}</strong>! Your payment proof and registration details have been
          submitted. <strong>Our team will review your payment shortly and get back to you via call or WhatsApp</strong>{' '}
          to confirm your seat and batch schedule.
        </p>
        <dl className="pm-pay-receipt">
          <div><dt>Programme fee</dt><dd>{formatInr(Math.round(receipt.amount_paise / 100))}</dd></div>
          {receipt.payment_utr && <div><dt>UTR / Transaction ID</dt><dd className="pm-num">{receipt.payment_utr}</dd></div>}
          {receipt.payment_proof_name && <div><dt>Payment proof</dt><dd>{receipt.payment_proof_name}</dd></div>}
          <div><dt>Reference ID</dt><dd className="pm-num">{receipt.reference_id}</dd></div>
          <div><dt>Status</dt><dd>Under Team Review</dd></div>
        </dl>
        {onDone && <button type="button" className="pm-btn" onClick={onDone}>Done</button>}
      </div>
    );
  }

  if (step === 'pay') {
    return (
      <ScanAndPayPanel
        title={offering.title}
        subtitle={`${name} · ${offering.batch_label}`}
        amountLabel={formatInr(offering.price_inr)}
        submitLabel="Confirm & Submit Registration"
        busy={busy}
        stageText={stageText}
        error={error}
        onBack={() => {
          setError('');
          setStep('details');
        }}
        onConfirm={confirmPayment}
      />
    );
  }

  const disabled = !offering.is_live || !offering.enrollments_enabled;

  return (
    <form className="pm-pay-form pm-enroll-form" onSubmit={proceedToPay}>
      <div className="pm-enroll-summary">
        <div>
          <span className="cs-pill is-live"><i aria-hidden="true" />Live enrollment</span>
          <strong>{offering.title}</strong>
          <small>{offering.batch_label} · {offering.duration_label}</small>
        </div>
        <div className="pm-enroll-fee">
          <b>{formatInr(offering.price_inr)}</b>
          <span>Programme fee</span>
        </div>
      </div>

      <fieldset className="pm-enroll-group">
        <legend>01 · Personal details</legend>
        <label>
          Full name (as on Aadhaar) *
          <input required minLength={2} maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="Your full legal name" />
        </label>
        <div className="pm-pay-row">
          <label>
            Email address *
            <input type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label>
            Phone / WhatsApp *
            <input type="tel" required pattern="^[+()0-9 -]{8,20}$" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" />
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
        <div className="pm-pay-row">
          <label>
            Emergency contact name *
            <input required minLength={2} maxLength={120} value={emergencyContactName} onChange={e => setEmergencyContactName(e.target.value)} placeholder="Parent / guardian name" />
          </label>
          <label>
            Emergency contact phone *
            <input type="tel" required pattern="^[+()0-9 -]{8,20}$" value={emergencyContactPhone} onChange={e => setEmergencyContactPhone(e.target.value)} placeholder="+91 98765 43210" />
          </label>
        </div>
        <label>
          Creative goals (optional)
          <textarea rows={2} maxLength={1500} value={goals} onChange={e => setGoals(e.target.value)} placeholder="Tell us what you'd like to create or build after this programme…" />
        </label>
      </fieldset>

      {error && <p className="pm-pay-error" role="alert">{error}</p>}

      <button type="submit" className="pm-btn pm-pay-submit" disabled={busy || disabled}>
        {busy ? <><Loader2 size={16} className="pm-spin" /> {stageText || 'Processing…'}</>
          : disabled ? 'Online enrollment currently paused'
            : <><QrCode size={16} /> Proceed to Scan &amp; Pay {formatInr(offering.price_inr)}</>}
      </button>

      <p className="pm-pay-trust"><ShieldCheck size={15} /> Aadhaar stored privately for admin verification · Direct Scan &amp; Pay via UPI</p>
    </form>
  );
}
