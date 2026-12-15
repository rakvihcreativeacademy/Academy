import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { sendCoursePurchaseEmails } from '@/lib/email';
import { verifyRazorpaySignature } from '@/lib/razorpay-server';

const CourseVerifySchema = z.object({
  enrollmentId: z.string().uuid('Invalid enrollment reference.'),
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
    const parsed = CourseVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid Razorpay payment verification payload.' },
        { status: 400 },
      );
    }

    const { enrollmentId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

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
      .from('course_payments')
      .update({
        razorpay_payment_id,
        payment_method: 'razorpay',
        status: 'paid',
        paid_at: new Date().toISOString(),
      })
      .eq('id', enrollmentId)
      .eq('razorpay_order_id', razorpay_order_id)
      .select('*')
      .single();

    if (updateErr || !record) {
      return NextResponse.json(
        { error: 'Payment was verified, but we could not match your registration record. Please contact support with your Payment ID.' },
        { status: 404 },
      );
    }

    try {
      await sendCoursePurchaseEmails({
        studentName: record.student_name,
        studentEmail: record.student_email || user.email,
        studentPhone: record.student_phone,
        courseTitle: record.payment_kind === 'reservation' ? `${record.course_title} (Seat reservation)` : record.course_title,
        amountPaise: record.amount_paise,
        orderId: record.razorpay_order_id || razorpay_order_id,
        paymentId: record.razorpay_payment_id || razorpay_payment_id,
      });
    } catch {
      // Never fail payment verification if SMTP email delivery has a transient error.
    }

    revalidatePath('/admin/course-registrations');
    revalidatePath('/admin/students');

    return NextResponse.json({
      ok: true,
      enrollment: {
        id: record.id,
        course_title: record.course_title,
        student_name: record.student_name,
        amount_paise: record.amount_paise,
        razorpay_order_id: record.razorpay_order_id || razorpay_order_id,
        razorpay_payment_id: record.razorpay_payment_id || razorpay_payment_id,
        payment_kind: record.payment_kind ?? 'full',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected error while verifying Razorpay payment.' },
      { status: 500 },
    );
  }
}
