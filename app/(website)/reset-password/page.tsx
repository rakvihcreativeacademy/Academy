import { pageMeta } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from '@/components/SiteLink';
import { ArrowLeft, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
import ResetPasswordForm from '@/components/ResetPasswordForm';
import { configured } from '@/lib/supabase/config';

export const metadata: Metadata = pageMeta({
  title: 'Set New Password',
  path: '/reset-password',
  description: 'Choose a new password for your RAKVIH Digital account.',
  noindex: true,
});

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const expired = error === 'expired';

  return (
    <main className="lg-page">
      <section className="lg-visual" aria-hidden="true">
        <img src="/images/banners/neon-register.jpg" alt="" />
        <div className="lg-visual-copy">
          <p className="pm-label on-dark"><span className="pm-dot" /> RAKVIH Digital · Secure Reset</p>
          <h2>Choose a fresh<br /><em>password.</em></h2>
          <ul>
            <li><KeyRound size={16} /> Use at least 8 characters for strong security</li>
            <li><ShieldCheck size={16} /> One-time verified recovery session</li>
          </ul>
        </div>
      </section>
      <section className="lg-form" aria-labelledby="rp-title">
        <div className="lg-card">
          <h1 id="rp-title">Set a new <em>password.</em></h1>
          <p className="lg-desc">Enter your new password below, then sign back in to your account.</p>
          {configured ? (
            <ResetPasswordForm expired={expired} />
          ) : (
            <p className="lg-notice" role="status">
              <LockKeyhole size={15} /> Password recovery is currently unavailable. Please contact RAKVIH Digital.
            </p>
          )}
          <div className="lg-foot">
            <span>Ready to sign in?</span>
            <Link href="/login" className="pm-link">
              <ArrowLeft size={13} /> Back to Sign In
            </Link>
          </div>
          <p className="lg-secure"><ShieldCheck size={13} /> Encrypted session · RAKVIH Digital</p>
        </div>
      </section>
    </main>
  );
}
