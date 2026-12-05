import { type EmailOtpType } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

function safeNext(next: string | null, fallback = '/') {
  if (next && next.startsWith('/') && !next.startsWith('//')) {
    return next;
  }
  return fallback;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const code = searchParams.get('code');
  const isRecovery = type === 'recovery' || searchParams.get('next') === '/reset-password';
  const targetPath = safeNext(searchParams.get('next'), isRecovery ? '/reset-password' : '/');

  const db = await createClient();

  if (token_hash && type) {
    const { error } = await db.auth.verifyOtp({ token_hash, type });
    if (!error) {
      return NextResponse.redirect(new URL(targetPath, request.url));
    }
    if (isRecovery) {
      return NextResponse.redirect(new URL('/reset-password?error=expired', request.url));
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(targetPath, request.url));
    }
    if (isRecovery) {
      return NextResponse.redirect(new URL('/reset-password?error=expired', request.url));
    }
  }

  if (isRecovery) {
    return NextResponse.redirect(new URL('/reset-password?error=expired', request.url));
  }
  return NextResponse.redirect(new URL('/login', request.url));
}
