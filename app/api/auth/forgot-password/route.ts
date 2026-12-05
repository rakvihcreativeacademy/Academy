import { NextResponse } from 'next/server';
import { z } from 'zod';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { sendPasswordResetEmail } from '@/lib/email';

const ForgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(254),
});

function resolveOrigin(req: Request): string {
  const reqUrl = new URL(req.url);
  if (reqUrl.hostname === 'localhost' || reqUrl.hostname === '127.0.0.1') {
    return reqUrl.origin;
  }
  const envSite = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  if (envSite && /^https?:\/\//i.test(envSite)) return envSite;
  return reqUrl.origin;
}

const GENERIC_SUCCESS =
  'If an account exists for that email, we have sent a password reset link. Please check your inbox and spam folder.';

export async function POST(req: Request) {
  try {
    if (!configured) {
      return NextResponse.json(
        { error: 'Account recovery is currently unavailable. Please contact RAKVIH Digital.' },
        { status: 503 },
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = ForgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please enter a valid email address.' },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const origin = resolveOrigin(req);
    const hasServiceKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

    if (hasServiceKey) {
      const adminDb = createServiceClient();
      const { data, error } = await adminDb.auth.admin.generateLink({
        type: 'recovery',
        email,
        options: { redirectTo: `${origin}/reset-password` },
      });

      if (error) {
        // Do not leak whether the email exists in Supabase Auth.
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('user not found') || msg.includes('not found') || error.status === 404) {
          return NextResponse.json({ ok: true, message: GENERIC_SUCCESS });
        }
        return NextResponse.json(
          { error: 'Unable to process your reset request right now. Please try again shortly.' },
          { status: 500 },
        );
      }

      const tokenHash = data?.properties?.hashed_token;
      if (tokenHash) {
        const resetUrl = `${origin}/auth/confirm?token_hash=${encodeURIComponent(tokenHash)}&type=recovery&next=%2Freset-password`;
        const sentViaSmtp = await sendPasswordResetEmail(email, resetUrl);
        if (sentViaSmtp) {
          return NextResponse.json({ ok: true, message: GENERIC_SUCCESS });
        }
      }
    }

    // Fallback when SMTP or service key is not configured: use Supabase's built-in recovery email.
    const db = await createClient();
    await db.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/confirm?next=%2Freset-password`,
    });

    return NextResponse.json({ ok: true, message: GENERIC_SUCCESS });
  } catch (err) {
    console.error('[forgot-password] error:', err);
    return NextResponse.json(
      { error: 'Unable to send reset link right now. Please try again in a moment.' },
      { status: 500 },
    );
  }
}
