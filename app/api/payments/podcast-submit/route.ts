import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { PODCAST_PACKAGES, podcastBookingSchema } from '@/lib/podcast-studio';
import {
  BOOKED_SLOT_CONFLICT_MESSAGE,
  isPodcastSlotBooked,
  isSlotUniqueViolation,
  podcastDbErrorMessage,
} from '@/lib/podcast-slots';

const PodcastSubmitSchema = podcastBookingSchema.extend({
  paymentUtr: z.string().trim().max(120).optional().default(''),
  paymentProofPath: z
    .string()
    .trim()
    .refine(v => v.startsWith('proofs/'), 'Please upload your payment proof screenshot.')
    .refine(v => v.length <= 400),
  paymentProofName: z.string().trim().min(1, 'Please upload your payment proof screenshot.').max(200),
});

export async function POST(req: Request) {
  try {
    if (!configured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: 'Supabase credentials are not configured on the server.' }, { status: 500 });
    }

    const authDb = await createClient();
    const {
      data: { user },
    } = await authDb.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Please log in or sign up before booking the Podcast Studio.' },
        { status: 401 },
      );
    }

    const body = await req.json();
    const parsed = PodcastSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please complete all required booking fields.' },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const pkg = PODCAST_PACKAGES.find(p => p.id === d.packageId);
    if (!pkg) {
      return NextResponse.json({ error: 'Invalid podcast package selected.' }, { status: 400 });
    }

    const db = createServiceClient();
    const alreadyBooked = await isPodcastSlotBooked(db, d.preferredDate, d.preferredTime);
    if (alreadyBooked) {
      return NextResponse.json(
        { error: BOOKED_SLOT_CONFLICT_MESSAGE, code: 'SLOT_BOOKED' },
        { status: 409 },
      );
    }

    const amountPaise = Math.round(pkg.priceInr * 100);
    const refId = `UPI-POD-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const { data: record, error: insertErr } = await db
      .from('podcast_bookings')
      .insert({
        package_id: pkg.id,
        package_name: pkg.name,
        package_price_inr: pkg.priceInr,
        name: d.name,
        phone: d.phone,
        email: d.email,
        applicant_role: d.applicantRole,
        show_name: d.showName || null,
        recording_format: d.recordingFormat,
        speakers_count: d.speakersCount,
        slot_duration: d.slotDuration,
        preferred_date: d.preferredDate,
        preferred_time: d.preferredTime,
        addons: d.addons,
        notes: d.notes || null,
        amount_paise: amountPaise,
        currency: 'INR',
        razorpay_order_id: refId,
        razorpay_payment_id: d.paymentUtr || null,
        payment_utr: d.paymentUtr || null,
        payment_method: 'upi_qr',
        payment_proof_path: d.paymentProofPath,
        payment_proof_name: d.paymentProofName,
        payment_status: 'created',
        status: 'new',
        paid_at: new Date().toISOString(),
      })
      .select('id, package_name, package_price_inr, preferred_date, preferred_time, razorpay_order_id, payment_utr, payment_proof_name')
      .single();

    if (insertErr) {
      if (isSlotUniqueViolation(insertErr)) {
        return NextResponse.json(
          { error: BOOKED_SLOT_CONFLICT_MESSAGE, code: 'SLOT_BOOKED' },
          { status: 409 },
        );
      }
      if (insertErr.code === '23505') {
        return NextResponse.json(
          { error: 'This UPI Transaction ID / UTR has already been submitted. Please check your transaction reference.' },
          { status: 409 },
        );
      }
      return NextResponse.json({ error: podcastDbErrorMessage(insertErr) }, { status: 500 });
    }

    revalidatePath('/admin/podcast-bookings');

    return NextResponse.json({
      ok: true,
      booking: {
        id: record.id,
        packageName: record.package_name,
        packagePrice: record.package_price_inr,
        referenceId: record.razorpay_order_id || refId,
        paymentUtr: record.payment_utr || d.paymentUtr || '',
        paymentProofName: record.payment_proof_name || d.paymentProofName,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected error while saving podcast studio booking.' },
      { status: 500 },
    );
  }
}
