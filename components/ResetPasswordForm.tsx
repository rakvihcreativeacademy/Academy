"use client";
import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
} from 'lucide-react';
import Link from '@/components/SiteLink';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';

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

export default function ResetPasswordForm({ expired = false }: { expired?: boolean }) {
  const [checking, setChecking] = useState(!expired && configured);
  const [hasSession, setHasSession] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  const strength = getPasswordStrength(password);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  useEffect(() => {
    if (expired || !configured) {
      setChecking(false);
      setHasSession(false);
      return;
    }

    let active = true;
    const supabase = createClient();

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active) return;
        setHasSession(Boolean(session));
        setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        setHasSession(false);
        setChecking(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        setHasSession(Boolean(session));
        setChecking(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [expired]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback('');

    if (password.length < 8) {
      setFeedback('Use at least 8 characters for your new password.');
      return;
    }
    if (password !== confirmPassword) {
      setFeedback('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setFeedback(error.message || 'Could not update your password. Please request a fresh reset link.');
        return;
      }
      await supabase.auth.signOut().catch(() => {});
      window.location.assign('/login?reset=success');
    } catch {
      setFeedback('Something went wrong while updating your password. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return (
      <div className="panel af-form">
        <p role="status" className="notice af-notice">
          <Loader2 size={16} className="pm-spin" aria-hidden="true" />
          <span>Verifying your reset link…</span>
        </p>
      </div>
    );
  }

  if (expired || !hasSession) {
    return (
      <div className="panel af-form">
        <p role="alert" className="notice af-notice">
          <AlertCircle size={16} aria-hidden="true" />
          <span>
            This password reset link is invalid or has expired. Please request a new reset link to continue.
          </span>
        </p>
        <Link href="/forgot-password" className="button af-submit w-full" style={{ textDecoration: 'none' }}>
          <span className="af-submit-inner">
            <span>Request New Reset Link</span>
            <ArrowRight size={16} className="af-submit-arrow" aria-hidden="true" />
          </span>
        </Link>
      </div>
    );
  }

  return (
    <form className="panel af-form" onSubmit={handleSubmit}>
      <label className="af-field">
        <span className="af-label">New password</span>
        <span className="af-input-wrap has-trail">
          <Lock size={16} className="af-ico" aria-hidden="true" />
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            maxLength={128}
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="Min 8 characters"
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
        {password.length > 0 && (
          <span className={`af-strength is-${strength.tone}`} aria-live="polite">
            <span className="af-strength-bars" aria-hidden="true">
              {[1, 2, 3, 4].map(step => (
                <i key={step} className={step <= strength.score ? 'on' : ''} />
              ))}
            </span>
            <span className="af-strength-txt">{strength.label}</span>
          </span>
        )}
      </label>

      <label className="af-field">
        <span className="af-label">Confirm new password</span>
        <span className={`af-input-wrap${passwordsMatch ? ' is-valid' : passwordsMismatch ? ' is-invalid' : ''}`}>
          <KeyRound size={16} className="af-ico" aria-hidden="true" />
          <input
            type={showPassword ? 'text' : 'password'}
            name="confirmPassword"
            required
            minLength={8}
            maxLength={128}
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="Re-enter new password"
          />
          {passwordsMatch && <CheckCircle2 size={16} className="af-match-ico ok" aria-label="Passwords match" />}
          {passwordsMismatch && <AlertCircle size={16} className="af-match-ico err" aria-label="Passwords do not match" />}
        </span>
      </label>

      {feedback && (
        <p role="alert" className="notice af-notice">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{feedback}</span>
        </p>
      )}

      <button disabled={busy} className="button af-submit w-full">
        {busy ? (
          <span className="af-submit-inner">
            <Loader2 size={17} className="pm-spin" />
            <span>Updating password…</span>
          </span>
        ) : (
          <span className="af-submit-inner">
            <span>Update Password</span>
            <ArrowRight size={16} className="af-submit-arrow" aria-hidden="true" />
          </span>
        )}
      </button>
    </form>
  );
}
