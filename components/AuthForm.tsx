"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { authenticate } from '@/actions/auth';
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
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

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
            router.refresh();
          } else {
            router.replace(safeNextPath(next));
            router.refresh();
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
        router.refresh();
      } else {
        router.replace(safeNextPath(next));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className={`panel space-y-5${registerMode ? ' auth-form--register' : ''}`}
      onSubmit={handleSubmit}
    >
      <input type="hidden" name="mode" value={adminMode ? 'admin' : 'signin'} />
      <input type="hidden" name="next" value={next} />

      {registerMode && (
        <label>
          Name
          <input name="name" required maxLength={100} autoComplete="name" placeholder="Your full name" />
        </label>
      )}

      <label>
        Email
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
        />
      </label>

      {registerMode && (
        <label>
          Phone number
          <input type="tel" name="phone" required maxLength={32} autoComplete="tel" placeholder="+91 98765 43210" />
        </label>
      )}

      <label>
        Password
        <span style={{ position: 'relative', display: 'block' }}>
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            maxLength={128}
            autoComplete={registerMode ? 'new-password' : 'current-password'}
            placeholder="Enter your password"
            style={{ width: '100%', paddingRight: 48 }}
          />
          <button
            type="button"
            onClick={() => setShowPassword(v => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            style={{
              position: 'absolute',
              right: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              display: 'grid',
              placeItems: 'center',
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: 0,
              background: 'transparent',
              color: 'var(--pm-mute)',
              cursor: 'pointer',
            }}
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </span>
      </label>

      {registerMode && (
        <label>
          Confirm password
          <input
            type={showPassword ? 'text' : 'password'}
            name="confirmPassword"
            required
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
            placeholder="Enter your password again"
          />
        </label>
      )}

      {feedback && (
        <p role="status" className="notice">
          {feedback}
        </p>
      )}

      <button disabled={busy} className="button w-full">
        {busy ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Loader2 size={17} className="pm-spin" /> {registerMode ? 'Creating account…' : 'Signing in…'}
          </span>
        ) : registerMode ? (
          'Create account'
        ) : adminMode ? (
          'Sign in to admin panel ↗'
        ) : (
          'Sign in ↗'
        )}
      </button>
    </form>
  );
}
