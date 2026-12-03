import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { sendPodcastBookingEmails } from '@/lib/email';
import { verifyRazorpaySignature } from '@/lib/razorpay-server';
import { BOOKED_SLOT_CONFLICT_MESSAGE, isSlotUniqueViolation } from '@/lib/podcast-slots';

const PodcastVerifySchema = z.object({
  bookingId: z.string().uuid('Invalid booking reference.'),
  razorpay_order_id: z.string().trim().min(5),
  razorpay_payment_id: z.string().trim().min(5),
  razorpay_signature: z.string().trim().min(10),
});

export async function POST(req: Request) {
  try {
    const authDb = await createClient();
    const {
      data: { user },
    } = await authDb.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Please log in to verify your payment.' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = PodcastVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid Razorpay payment verification payload.' },
        { status: 400 },
      );
    }

    const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

    const valid = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!valid) {
      return NextResponse.json(
        { error: 'Razorpay payment signature verification failed. Please contact support if money was debited.' },
        { status: 400 },
      );
    }

    const db = createServiceClient();
    const { data: record, error: updateErr } = await db
      .from('podcast_bookings')
      .update({
        razorpay_payment_id,
        payment_method: 'razorpay',
        payment_status: 'paid',
        paid_at: new Date().toISOString(),
      })
      .eq('id', bookingId)
      .eq('razorpay_order_id', razorpay_order_id)
      .select('*')
      .single();

    if (updateErr || !record) {
      if (isSlotUniqueViolation(updateErr)) {
        return NextResponse.json(
          { error: BOOKED_SLOT_CONFLICT_MESSAGE, code: 'SLOT_BOOKED' },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { error: 'Payment was verified, but we could not match your studio booking record. Please contact support with your Payment ID.' },
        { status: 404 },
      );
    }

    try {
      await sendPodcastBookingEmails({
        name: record.name,
        email: record.email || user.email || '',
        phone: record.phone,
        altPhone: record.alt_phone,
        applicantRole: record.applicant_role,
        companyName: record.company_name,
        companyAddress: record.company_address,
        gstin: record.gstin,
        gstinValid: record.gstin_valid,
        showName: record.show_name,
        packageName: record.package_name,
        slotDuration: record.slot_duration,
        preferredDate: record.preferred_date,
        preferredTime: record.preferred_time,
        amountPaise: record.amount_paise ?? Math.round(record.package_price_inr * 100),
        orderId: record.razorpay_order_id || razorpay_order_id,
        paymentId: record.razorpay_payment_id || razorpay_payment_id,
      });
    } catch {
      // Never fail payment verification if SMTP email delivery has a transient error.
    }

    revalidatePath('/admin/podcast-bookings');

    return NextResponse.json({
      ok: true,
      booking: {
        id: record.id,
        packageName: record.package_name,
        packagePrice: record.package_price_inr,
        orderId: record.razorpay_order_id || razorpay_order_id,
        paymentId: record.razorpay_payment_id || razorpay_payment_id,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected error while verifying Razorpay payment.' },
      { status: 500 },
    );
  }
}
