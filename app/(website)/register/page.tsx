import { pageMeta } from '@/lib/seo';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ArrowUpRight, GraduationCap, LogIn, Mic, ShieldCheck, UserPlus } from 'lucide-react';
import AuthForm from '@/components/AuthForm';
import Link from '@/components/SiteLink';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = pageMeta({ title: 'Register', path: '/register', description: 'Create your RAKVIH Digital student account.', noindex: true });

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

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = '' } = await searchParams;
  if (configured) {
    const db = await createClient();
    const { data: { user } } = await db.auth.getUser();
    if (user) redirect(safeNext(next));
  }

  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : '/login';

  return (
    <main className="lg-page">
      <section className="lg-visual" aria-hidden="true">
        <img src="/images/banners/neon-register.jpg" alt="" />
        <div className="lg-visual-copy">
          <p className="pm-label on-dark"><span className="pm-dot" /> RAKVIH Digital · Studio &amp; Academy</p>
          <h2>Create, record &amp;<br /><em>grow with us.</em></h2>
          <ul>
            <li><GraduationCap size={16} /> Unlock live &amp; upcoming course syllabi</li>
            <li><Mic size={16} /> Reserve 4K Podcast Studio slots online</li>
            <li><ShieldCheck size={16} /> Instant enrollment &amp; GST receipts</li>
          </ul>
        </div>
      </section>
      <section className="lg-form" aria-labelledby="register-title">
        <div className="lg-card">
          <div className="lg-mode-tabs" role="navigation" aria-label="Account mode">
            <Link href={loginHref} className="lg-mode-tab">
              <LogIn size={14} aria-hidden="true" /> Sign In
            </Link>
            <span className="lg-mode-tab active" aria-current="page">
              <UserPlus size={14} aria-hidden="true" /> Sign Up
            </span>
          </div>
          <h1 id="register-title">Create your <em>account.</em></h1>
          <p className="lg-desc">Set up your free RAKVIH Digital account in seconds.</p>
          {configured ? (
            <AuthForm registerMode next={next} />
          ) : (
            <p className="lg-notice" role="status">Registration is currently unavailable.</p>
          )}
          <div className="lg-foot">
            <span>Already have an account?</span>
            <Link href={loginHref} className="pm-link">
              Sign in <ArrowUpRight size={13} />
            </Link>
          </div>
          <p className="lg-secure"><ShieldCheck size={13} /> Encrypted session · RAKVIH Digital</p>
        </div>
      </section>
    </main>
  );
}
