"use client";
import { useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail } from 'lucide-react';

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Please enter your email address.');
      return;
    }

    setBusy(true);
    setError('');
    setSentMessage('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Could not send reset link. Please try again.');
        return;
      }
      setSentMessage(
        data.message ||
          'If an account exists for that email, we have sent a password reset link. Please check your inbox and spam folder.',
      );
    } catch {
      setError('Network error while sending reset link. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel af-form" onSubmit={handleSubmit}>
      <label className="af-field">
        <span className="af-label">Email address</span>
        <span className="af-input-wrap">
          <Mail size={16} className="af-ico" aria-hidden="true" />
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </span>
      </label>

      {error && (
        <p role="alert" className="notice af-notice">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {sentMessage && (
        <p role="status" className="notice af-notice is-success">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{sentMessage}</span>
        </p>
      )}

      <button disabled={busy} className="button af-submit w-full">
        {busy ? (
          <span className="af-submit-inner">
            <Loader2 size={17} className="pm-spin" />
            <span>Sending reset link…</span>
          </span>
        ) : (
          <span className="af-submit-inner">
            <span>{sentMessage ? 'Send Reset Link Again' : 'Send Reset Link'}</span>
            <ArrowRight size={16} className="af-submit-arrow" aria-hidden="true" />
          </span>
        )}
      </button>
    </form>
  );
}
