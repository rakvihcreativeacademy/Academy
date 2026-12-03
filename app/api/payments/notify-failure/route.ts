import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { sendPaymentFailedEmails } from '@/lib/email';

const NotifyFailureSchema = z.object({
  kind: z.enum(['course', 'podcast']),
  recordId: z.string().uuid('Invalid reference ID.'),
  orderId: z.string().trim().min(5),
  outcome: z.enum(['failed', 'cancelled']),
  reason: z.string().trim().max(400).optional(),
});

export async function POST(req: Request) {
  try {
    const authDb = await createClient();
    const {
      data: { user },
    } = await authDb.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = NotifyFailureSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
    }

    const { kind, recordId, orderId, outcome, reason } = parsed.data;
    const db = createServiceClient();

    if (kind === 'course') {
      const { data: rec } = await db
        .from('course_payments')
        .select('id, status, course_title, student_name, student_email, student_phone, amount_paise, razorpay_order_id')
        .eq('id', recordId)
        .eq('razorpay_order_id', orderId)
        .single();

      if (!rec || rec.status === 'paid') {
        return NextResponse.json({ ok: true, skipped: true });
      }

      if (outcome === 'failed') {
        await db.from('course_payments').update({ status: 'failed' }).eq('id', rec.id).neq('status', 'paid');
        revalidatePath('/admin/course-registrations');
      }

      try {
        await sendPaymentFailedEmails({
          kind: 'course',
          outcome,
          customerName: rec.student_name,
          customerEmail: rec.student_email || user.email,
          customerPhone: rec.student_phone,
          itemTitle: rec.course_title,
          amountPaise: rec.amount_paise,
          orderId: rec.razorpay_order_id || orderId,
          reason,
        });
      } catch {
        // Do not surface SMTP errors to client checkout UI
      }

      return NextResponse.json({ ok: true });
    }

    const { data: rec } = await db
      .from('podcast_bookings')
      .select('*')
      .eq('id', recordId)
      .eq('razorpay_order_id', orderId)
      .single();

    if (!rec || rec.payment_status === 'paid') {
      return NextResponse.json({ ok: true, skipped: true });
    }

    if (outcome === 'failed') {
      await db
        .from('podcast_bookings')
        .update({ payment_status: 'failed' })
        .eq('id', rec.id)
        .neq('payment_status', 'paid');
      revalidatePath('/admin/podcast-bookings');
    }

    try {
      await sendPaymentFailedEmails({
        kind: 'podcast',
        outcome,
        customerName: rec.name,
        customerEmail: rec.email || user.email,
        customerPhone: rec.phone,
        altPhone: rec.alt_phone,
        companyName: rec.company_name,
        gstin: rec.gstin,
        itemTitle: rec.package_name,
        slotInfo: `${rec.preferred_date} · ${rec.preferred_time} (${rec.slot_duration})`,
        amountPaise: rec.amount_paise ?? Math.round(rec.package_price_inr * 100),
        orderId: rec.razorpay_order_id || orderId,
        reason,
      });
    } catch {
      // Do not surface SMTP errors to client checkout UI
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
