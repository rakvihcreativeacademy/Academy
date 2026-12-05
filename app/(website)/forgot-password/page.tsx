import { pageMeta } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from '@/components/SiteLink';
import { ArrowLeft, KeyRound, LockKeyhole, MailCheck, ShieldCheck } from 'lucide-react';
import ForgotPasswordForm from '@/components/ForgotPasswordForm';
import { configured } from '@/lib/supabase/config';

export const metadata: Metadata = pageMeta({
  title: 'Forgot Password',
  path: '/forgot-password',
  description: 'Reset your RAKVIH Digital account password.',
  noindex: true,
});

export default function ForgotPasswordPage() {
  return (
    <main className="lg-page">
      <section className="lg-visual" aria-hidden="true">
        <img src="/images/banners/neon-login.jpg" alt="" />
        <div className="lg-visual-copy">
          <p className="pm-label on-dark"><span className="pm-dot" /> RAKVIH Digital · Account Recovery</p>
          <h2>Back in action<br /><em>in seconds.</em></h2>
          <ul>
            <li><MailCheck size={16} /> One-time reset link sent straight to your inbox</li>
            <li><KeyRound size={16} /> Choose a new password securely</li>
            <li><ShieldCheck size={16} /> Your enrollments &amp; bookings stay intact</li>
          </ul>
        </div>
      </section>
      <section className="lg-form" aria-labelledby="fp-title">
        <div className="lg-card">
          <h1 id="fp-title">Reset your <em>password.</em></h1>
          <p className="lg-desc">Enter the email linked to your account and we&rsquo;ll send you a secure reset link.</p>
          {configured ? (
            <ForgotPasswordForm />
          ) : (
            <p className="lg-notice" role="status">
              <LockKeyhole size={15} /> Password recovery is currently unavailable. Please contact RAKVIH Digital.
            </p>
          )}
          <div className="lg-foot">
            <span>Remembered your password?</span>
            <Link href="/login" className="pm-link">
              <ArrowLeft size={13} /> Back to Sign In
            </Link>
          </div>
          <p className="lg-secure"><ShieldCheck size={13} /> Encrypted recovery · RAKVIH Digital</p>
        </div>
      </section>
    </main>
  );
}
