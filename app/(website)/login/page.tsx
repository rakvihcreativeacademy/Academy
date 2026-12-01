import type { Metadata } from 'next';
import Link from '@/components/SiteLink';
import { ArrowUpRight, LockKeyhole, GraduationCap, Mic, ShieldCheck } from 'lucide-react';
import AuthForm from '@/components/AuthForm';
import { redirect } from 'next/navigation';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Login' };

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

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = '' } = await searchParams;
  if (next.startsWith('/admin')) redirect('/admin/login?next=' + encodeURIComponent(next));

  if (configured) {
    const db = await createClient();
    const { data: { user } } = await db.auth.getUser();
    if (user) {
      redirect(safeNext(next));
    }
  }

  return (
    <main className="lg-page">
      <section className="lg-visual" aria-hidden="true">
        <img src="/images/banners/neon-login.jpg" alt="" />
        <div className="lg-visual-copy">
          <p className="pm-label on-dark"><span className="pm-dot" /> The RAKVIH Digital creative space</p>
          <h2>Your next chapter<br /><em>starts with you.</em></h2>
          <ul>
            <li><GraduationCap size={16} /> Enroll in live hands-on courses</li>
            <li><Mic size={16} /> Book Podcast Studio recording slots</li>
            <li><ShieldCheck size={16} /> Quick verification &amp; direct team support</li>
          </ul>
        </div>
      </section>
      <section className="lg-form" aria-labelledby="lg-title">
        <div className="lg-card">
          <p className="pm-label"><span className="pm-dot" /> Account login</p>
          <h1 id="lg-title">Good to have you back.</h1>
          <p className="lg-desc">Sign in to register for courses or book the Podcast Studio.</p>
          {!configured && (
            <p className="lg-notice" role="status">
              <LockKeyhole size={15} /> Account sign-in is being prepared. Please contact RAKVIH Digital.
            </p>
          )}
          <AuthForm next={next} />
          <div className="lg-foot">
            <span>New to RAKVIH Digital?</span>
            <Link href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="pm-link">
              Create an account <ArrowUpRight size={13} />
            </Link>
          </div>
          <p className="lg-secure"><LockKeyhole size={13} /> RAKVIH Digital</p>
        </div>
      </section>
    </main>
  );
}
