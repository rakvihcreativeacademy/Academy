import { pageMeta } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from '@/components/SiteLink';
import { ArrowUpRight, CheckCircle2, LockKeyhole, GraduationCap, LogIn, Mic, ShieldCheck, UserPlus } from 'lucide-react';
import AuthForm from '@/components/AuthForm';
import { redirect } from 'next/navigation';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = pageMeta({ title: 'Login', path: '/login', description: 'Log in to your RAKVIH Digital student account.', noindex: true });

function safeNext(next: string) {
  if (
    next.startsWith('/') &&
    !next.startsWith('//') &&
    !next.startsWith('/admin') &&
    !next.startsWith('/dashboard') &&
    !next.startsWith('/login') &&
    !next.startsWith('/register')
  ) {
    return next;
  }
  return '/';
}

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string }> }) {
  const { next = '', reset = '' } = await searchParams;
  if (next.startsWith('/admin')) redirect('/admin/login?next=' + encodeURIComponent(next));

  if (configured) {
    const db = await createClient();
    const { data: { user } } = await db.auth.getUser();
    if (user) {
      redirect(safeNext(next));
    }
  }

  const registerHref = next ? `/register?next=${encodeURIComponent(next)}` : '/register';

  return (
    <main className="lg-page">
      <section className="lg-visual" aria-hidden="true">
        <img src="/images/banners/neon-login.jpg" alt="" />
        <div className="lg-visual-copy">
          <p className="pm-label on-dark"><span className="pm-dot" /> RAKVIH Digital · Studio &amp; Academy</p>
          <h2>Your next chapter<br /><em>starts with you.</em></h2>
          <ul>
            <li><GraduationCap size={16} /> Enroll in live hands-on courses</li>
            <li><Mic size={16} /> Book 4K Podcast Studio recording slots</li>
            <li><ShieldCheck size={16} /> Quick verification &amp; direct team support</li>
          </ul>
        </div>
      </section>
      <section className="lg-form" aria-labelledby="lg-title">
        <div className="lg-card">
          <div className="lg-mode-tabs" role="navigation" aria-label="Account mode">
            <span className="lg-mode-tab active" aria-current="page">
              <LogIn size={14} aria-hidden="true" /> Sign In
            </span>
            <Link href={registerHref} className="lg-mode-tab">
              <UserPlus size={14} aria-hidden="true" /> Sign Up
            </Link>
          </div>
          <h1 id="lg-title">Welcome <em>back.</em></h1>
          <p className="lg-desc">Sign in to access courses, syllabi, and Podcast Studio bookings.</p>
          {reset === 'success' && (
            <p className="notice af-notice is-success" role="status" style={{ marginBottom: 14 }}>
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>Your password has been updated. Sign in with your new password.</span>
            </p>
          )}
          {!configured && (
            <p className="lg-notice" role="status">
              <LockKeyhole size={15} /> Account sign-in is being prepared. Please contact RAKVIH Digital.
            </p>
          )}
          <AuthForm next={next} />
          <div className="lg-foot">
            <span>New to RAKVIH Digital?</span>
            <Link href={registerHref} className="pm-link">
              Create an account <ArrowUpRight size={13} />
            </Link>
          </div>
          <p className="lg-secure"><ShieldCheck size={13} /> Encrypted session · RAKVIH Digital</p>
        </div>
      </section>
    </main>
  );
}
