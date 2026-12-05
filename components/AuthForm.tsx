"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import { authenticate } from '@/actions/auth';
import Link from '@/components/SiteLink';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';

function safeNextPath(next: string) {
  const trimmed = next.trim();
  if (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('//') &&
    !trimmed.startsWith('/admin') &&
    !trimmed.startsWith('/dashboard') &&
    !trimmed.startsWith('/login') &&
    !trimmed.startsWith('/register')
  ) {
    return trimmed;
  }
  return '/';
}

function getPasswordStrength(pw: string): { score: number; label: string; tone: 'weak' | 'fair' | 'good' | 'strong' } {
  if (!pw) return { score: 0, label: '', tone: 'weak' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;
  if (pw.length < 8) return { score: 1, label: 'Min 8 characters', tone: 'weak' };
  if (score <= 1) return { score: 1, label: 'Weak', tone: 'weak' };
  if (score === 2) return { score: 2, label: 'Fair', tone: 'fair' };
  if (score === 3) return { score: 3, label: 'Good', tone: 'good' };
  return { score: 4, label: 'Strong', tone: 'strong' };
}

export default function AuthForm({
  next = '',
  adminMode = false,
  registerMode = false,
  onSuccess,
}: {
  next?: string;
  adminMode?: boolean;
  registerMode?: boolean;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [passwordValue, setPasswordValue] = useState('');
  const [confirmValue, setConfirmValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  const strength = registerMode ? getPasswordStrength(passwordValue) : null;
  const passwordsMatch = registerMode && confirmValue.length > 0 && passwordValue === confirmValue;
  const passwordsMismatch = registerMode && confirmValue.length > 0 && passwordValue !== confirmValue;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setFeedback('');

    const formData = new FormData(e.currentTarget);

    try {
      // Admin login still runs through the server action with admin cookie + is_admin check.
      if (adminMode) {
        const result = await authenticate(formData);
        if (result?.error) setFeedback(result.error);
        return;
      }

      if (!configured) {
        setFeedback('Account sign-in is not connected yet. Please contact the academy.');
        return;
      }

      const email = String(formData.get('email') ?? '').trim();
      const password = String(formData.get('password') ?? '');
      const supabase = createClient();

      if (registerMode) {
        const name = String(formData.get('name') ?? '').trim();
        const rawPhone = String(formData.get('phone') ?? '').trim();
        const confirmPassword = String(formData.get('confirmPassword') ?? '');
        const cleanPhone = rawPhone.replace(/[ ()-]/g, '');

        if (!name) {
          setFeedback('Enter your name');
          return;
        }
        if (!/^\+?[0-9 ()-]+$/.test(rawPhone) || !/^\+?\d{10,15}$/.test(cleanPhone)) {
          setFeedback('Enter a valid phone number with 10 to 15 digits');
          return;
        }
        if (password.length < 8) {
          setFeedback('Use at least 8 characters for your password');
          return;
        }
        if (password !== confirmPassword) {
          setFeedback('Passwords do not match');
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name, phone: cleanPhone, registration_source: 'student_portal' },
          },
        });

        if (error) {
          if (error.code === 'user_already_exists') {
            setFeedback('An account already exists. Sign in with your existing password.');
          } else {
            setFeedback(error.message);
          }
          return;
        }

        if (data.session) {
          if (onSuccess) {
            onSuccess();
            if (document.querySelector('[data-course-gate]')) {
              window.location.reload();
            } else {
              router.refresh();
            }
          } else {
            window.location.assign(safeNextPath(next));
          }
          return;
        }

        setFeedback('Check your inbox for a confirmation link, then sign in.');
        return;
      }

      // Direct browser sign-in: single round-trip to Supabase, instant session sync across all open forms.
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setFeedback('Invalid email or password. If you just registered, check whether your email needs confirmation.');
        return;
      }

      if (onSuccess) {
        onSuccess();
        if (document.querySelector('[data-course-gate]')) {
          window.location.reload();
        } else {
          router.refresh();
        }
      } else {
        window.location.assign(safeNextPath(next));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className={`panel af-form${registerMode ? ' auth-form--register' : ''}`}
      onSubmit={handleSubmit}
    >
      <input type="hidden" name="mode" value={adminMode ? 'admin' : 'signin'} />
      <input type="hidden" name="next" value={next} />

      {registerMode && (
        <label className="af-field af-field--full">
          <span className="af-label">Full name</span>
          <span className="af-input-wrap">
            <User size={16} className="af-ico" aria-hidden="true" />
            <input name="name" required maxLength={100} autoComplete="name" placeholder="Your full name" />
          </span>
        </label>
      )}

      <label className="af-field">
        <span className="af-label">Email address</span>
        <span className="af-input-wrap">
          <Mail size={16} className="af-ico" aria-hidden="true" />
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
        </span>
      </label>

      {registerMode && (
        <label className="af-field">
          <span className="af-label">Phone number</span>
          <span className="af-input-wrap">
            <Phone size={16} className="af-ico" aria-hidden="true" />
            <input type="tel" name="phone" required maxLength={32} autoComplete="tel" placeholder="+91 98765 43210" />
          </span>
        </label>
      )}

      <div className="af-field">
        <div className="af-label-row">
          <label className="af-label" htmlFor={registerMode ? 'af-reg-password' : 'af-login-password'}>Password</label>
          {!registerMode && !adminMode && (
            <Link href="/forgot-password" className="af-forgot">
              Forgot password?
            </Link>
          )}
        </div>
        <span className="af-input-wrap has-trail">
          <Lock size={16} className="af-ico" aria-hidden="true" />
          <input
            id={registerMode ? 'af-reg-password' : 'af-login-password'}
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            maxLength={128}
            value={passwordValue}
            onChange={e => setPasswordValue(e.target.value)}
            autoComplete={registerMode ? 'new-password' : 'current-password'}
            placeholder={registerMode ? 'Min 8 characters' : 'Enter your password'}
          />
          <button
            type="button"
            className="af-eye"
            onClick={() => setShowPassword(v => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </span>
        {registerMode && strength && passwordValue.length > 0 && (
          <span className={`af-strength is-${strength.tone}`} aria-live="polite">
            <span className="af-strength-bars" aria-hidden="true">
              {[1, 2, 3, 4].map(step => (
                <i key={step} className={step <= strength.score ? 'on' : ''} />
              ))}
            </span>
            <span className="af-strength-txt">{strength.label}</span>
          </span>
        )}
      </div>

      {registerMode && (
        <label className="af-field">
          <span className="af-label">Confirm password</span>
          <span className={`af-input-wrap${passwordsMatch ? ' is-valid' : passwordsMismatch ? ' is-invalid' : ''}`}>
            <KeyRound size={16} className="af-ico" aria-hidden="true" />
            <input
              type={showPassword ? 'text' : 'password'}
              name="confirmPassword"
              required
              minLength={8}
              maxLength={128}
              value={confirmValue}
              onChange={e => setConfirmValue(e.target.value)}
              autoComplete="new-password"
              placeholder="Re-enter password"
            />
            {passwordsMatch && <CheckCircle2 size={16} className="af-match-ico ok" aria-label="Passwords match" />}
            {passwordsMismatch && <AlertCircle size={16} className="af-match-ico err" aria-label="Passwords do not match" />}
          </span>
        </label>
      )}

      {feedback && (
        <p role="status" className="notice af-notice">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{feedback}</span>
        </p>
      )}

      <button disabled={busy} className="button af-submit w-full">
        {busy ? (
          <span className="af-submit-inner">
            <Loader2 size={17} className="pm-spin" />
            <span>{registerMode ? 'Creating account…' : 'Signing in…'}</span>
          </span>
        ) : (
          <span className="af-submit-inner">
            <span>{registerMode ? 'Create Account' : adminMode ? 'Sign in to Admin Panel' : 'Sign In'}</span>
            <ArrowRight size={16} className="af-submit-arrow" aria-hidden="true" />
          </span>
        )}
      </button>
    </form>
  );
}
