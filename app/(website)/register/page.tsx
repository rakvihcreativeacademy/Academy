import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/AuthForm';
import Link from '@/components/SiteLink';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Register' };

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

  return (
    <main className="lg-page">
      <section className="lg-visual" aria-hidden="true">
        <img src="/images/banners/neon-register.jpg" alt="" />
      </section>
      <section className="lg-form" aria-labelledby="register-title">
        <div className="lg-card">
          <p className="pm-label">Create account</p>
          <h1 id="register-title">Create your account.</h1>
          <p className="lg-desc">Sign up to register for courses or book the Podcast Studio.</p>
          {configured ? (
            <AuthForm registerMode next={next} />
          ) : (
            <p className="lg-notice" role="status">Registration is currently unavailable.</p>
          )}
          <div className="lg-foot">
            <span>Already have an account?</span>
            <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="pm-link">
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
