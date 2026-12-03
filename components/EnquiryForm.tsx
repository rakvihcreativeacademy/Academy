"use client";
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Send, CheckCircle2, Loader2 } from 'lucide-react';
import { courses } from '@/lib/courses';
import { submitEnquiry } from '@/actions/enquiries';
import { enquiryTypes, type EnquiryType } from '@/lib/site';

const optionsFor: Record<EnquiryType, string[]> = {
  admission: courses.map(c =>
    c.slug === 'video-editing'
      ? `${c.title} (Live — Enrolling Now)`
      : `${c.title} (Coming Soon)`,
  ),
  studio: [
    'Podcast studio rental (Hourly / Half-days / Full-days)',
    'Audio podcast recording',
    'Multi-camera video podcast recording',
    'Podcast editing, mixing & mastering',
    'Corporate / interview podcast production',
    'Complete end-to-end podcast package',
  ],
  production: [
    'Corporate & brand promotional videos',
    'Product advertisements',
    'Event videography & photography',
    'YouTube & social media reels production',
    'Documentary & short film production',
    'Commercial photography',
    'Post-production & video editing services',
  ],
  general: [
    'Course admission & batch details',
    'Podcast studio booking & availability',
    'Production services enquiry',
    'Workshop / college collaboration',
    'Brand partnership / sponsorship',
    'Careers / trainer opportunity',
    'General question',
  ],
};

const interestLabel: Record<EnquiryType, string> = {
  admission: 'Course interested in',
  studio: 'Studio service interested in',
  production: 'Production service interested in',
  general: 'What are you interested in?',
};

/** Direct website enquiry form: validates and stores submissions straight into Admin Panel -> Enquiries. */
export default function EnquiryForm({
  course: initialCourse = '',
  type: initialType = 'admission',
  allowTypeSwitch = false,
  courseOptions,
  fromUrl = false,
}: {
  course?: string;
  type?: EnquiryType;
  allowTypeSwitch?: boolean;
  courseOptions?: string[];
  fromUrl?: boolean;
}) {
  const [type, setType] = useState<EnquiryType>(initialType);
  const [course, setCourse] = useState(initialCourse);
  const [prefill, setPrefill] = useState('');

  useEffect(() => {
    if (!fromUrl) return;
    const q = new URLSearchParams(window.location.search);
    const t = q.get('type') as EnquiryType | null;
    if (t && t in enquiryTypes) setType(t);
    const c = q.get('course');
    if (c) setCourse(c);
    // "Notify me" from the courses page lands here with the course pre-selected and a ready message
    if (c && q.get('notify')) {
      setType('admission');
      setPrefill(`Please notify me as soon as ${c} opens for enrolment. I'd like to know the batch dates, duration and fees.`);
    }
  }, [fromUrl]);

  const [busy, setBusy] = useState(false);
  const [sentInfo, setSentInfo] = useState<{ name: string; interest: string } | null>(null);
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    data.type = type;

    setBusy(true);
    setError('');
    try {
      const result = await submitEnquiry(data);
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      setSentInfo({ name: data.name, interest: data.interest });
      form.reset();
      toast.success('Enquiry received! Our team will get back to you shortly.');
    } catch {
      const msg = 'Something went wrong while sending your enquiry. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  if (sentInfo) {
    return (
      <div className="pm-pay-success" style={{ padding: '18px 4px' }}>
        <div className="pm-pay-check"><CheckCircle2 size={32} /></div>
        <h3>Enquiry received!</h3>
        <p className="pm-small" style={{ maxWidth: 420 }}>
          Thank you, <strong>{sentInfo.name}</strong>. Your enquiry for <strong>{sentInfo.interest}</strong> has been
          saved with our team — we’ll reach out to you shortly.
        </p>
        <button type="button" className="pm-btn sm" style={{ marginTop: 8 }} onClick={() => setSentInfo(null)}>
          Send another enquiry
        </button>
      </div>
    );
  }

  const baseOptions = type === 'admission' && courseOptions && courseOptions.length > 0 ? courseOptions : optionsFor[type];
  // match the requested course to an option (options may carry a suffix such as "(Live — Enrolling Now)")
  const matched = type === 'admission' && course ? baseOptions.find(o => o === course) ?? baseOptions.find(o => o.toLowerCase().startsWith(course.toLowerCase())) : undefined;
  const options = type === 'admission' && course && !matched ? [course, ...baseOptions] : baseOptions;
  const selected = type === 'admission' ? (matched ?? course) : '';
  const liveCourses = options.filter(o => /live/i.test(o));
  const comingSoonCourses = options.filter(o => !/live/i.test(o));

  return (
    <form className="panel enquiry-form" onSubmit={onSubmit}>
      {allowTypeSwitch && (
        <div className="type-switch" role="radiogroup" aria-label="Enquiry category">
          {(Object.keys(enquiryTypes) as EnquiryType[]).map(t => (
            <button
              type="button"
              role="radio"
              aria-checked={type === t}
              key={t}
              className={type === t ? 'active' : ''}
              onClick={() => { setType(t); setError(''); }}
            >
              {enquiryTypes[t]}
            </button>
          ))}
        </div>
      )}

      <label>
        Full name
        <input name="name" required maxLength={120} autoComplete="name" placeholder="Your full name" />
      </label>

      <div className="form-row">
        <label>
          Mobile number
          <input
            name="phone"
            type="tel"
            required
            minLength={8}
            maxLength={20}
            pattern="[+()0-9\s\-]{8,20}"
            title="Digits, spaces, +, - and brackets only"
            autoComplete="tel"
            placeholder="+91 98765 43210"
          />
        </label>
        <label>
          Email address
          <input type="email" name="email" required autoComplete="email" placeholder="you@example.com" />
        </label>
      </div>

      {type === 'admission' ? (
        <label>
          {interestLabel.admission}
          <select name="interest" key={type + course} defaultValue={selected} required>
            <option value="">Select a course</option>
            {liveCourses.length > 0 && (
              <optgroup label="Live — Enrolling Now">
                {liveCourses.map(c => <option key={c} value={c}>{c}</option>)}
              </optgroup>
            )}
            {comingSoonCourses.length > 0 && (
              <optgroup label="Coming Soon">
                {comingSoonCourses.map(c => <option key={c} value={c}>{c}</option>)}
              </optgroup>
            )}
          </select>
        </label>
      ) : allowTypeSwitch ? (
        // the category buttons at the top already say what this is about, so no second dropdown
        <input type="hidden" name="interest" value={course || enquiryTypes[type]} />
      ) : (
        <label>
          {interestLabel[type]}
          <select name="interest" key={type + course} defaultValue={selected} required>
            <option value="">Select what you’re interested in</option>
            {options.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      )}

      {type === 'studio' && (
        <label>
          Preferred recording date / time
          <input
            name="preferred"
            maxLength={120}
            placeholder="e.g. This Saturday, afternoon"
          />
        </label>
      )}

      <label>
        Message / details
        <textarea
          name="message"
          key={prefill}
          defaultValue={prefill}
          rows={3}
          maxLength={3000}
          placeholder="Tell us about your goals, preferred schedule, or project details"
        />
      </label>

      {error && <p className="pm-pay-error" role="alert">{error}</p>}

      <button disabled={busy} className="button w-full whatsapp-submit">
        {busy ? <><Loader2 size={18} className="pm-spin" /> Submitting enquiry…</> : <><Send size={17} /> Submit enquiry</>}
      </button>

      <p className="form-note">
        Your enquiry goes straight to the RAKVIH Digital team — no external app redirect required.
      </p>
    </form>
  );
}
