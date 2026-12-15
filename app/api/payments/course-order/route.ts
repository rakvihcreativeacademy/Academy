import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { DEFAULT_OFFERINGS, PAYABLE_COURSE_SLUGS, RESERVATION_INR } from '@/lib/payments';
import { findOpenReservation } from '@/lib/course-reservations-server';
import { createRazorpayOrder } from '@/lib/razorpay-server';

const CourseOrderSchema = z.object({
  courseSlug: z.enum(PAYABLE_COURSE_SLUGS),
  /** full = pay the whole fee (minus any ₹500 reservation already paid); reserve = pay ₹500 now to hold a seat. */
  payType: z.enum(['full', 'reserve']).default('full'),
  name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  phone: z.string().trim().regex(/^[+()0-9 -]{8,20}$/, 'Please enter a valid phone number.'),
  altPhone: z
    .string()
    .trim()
    .refine(v => v === '' || /^[+()0-9 -]{8,20}$/.test(v), 'Please enter a valid alternate phone number.')
    .optional()
    .default(''),
  dateOfBirth: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please enter your date of birth.'),
  gender: z.string().trim().min(1, 'Please select your gender.').max(40),
  address: z.string().trim().min(5, 'Please enter your residential address.').max(400),
  city: z.string().trim().min(2, 'Please enter your city.').max(100),
  state: z.string().trim().min(2, 'Please enter your state.').max(100),
  pincode: z.string().trim().regex(/^[0-9]{6}$/, 'Please enter a valid 6-digit pincode.'),
  aadhaarNumber: z
    .string()
    .transform(v => v.replace(/\D/g, ''))
    .refine(v => /^[0-9]{12}$/.test(v), 'Please enter a valid 12-digit Aadhaar number.'),
  aadhaarDocPath: z.string().trim().min(5, 'Please upload your Aadhaar card copy.').max(400),
  aadhaarDocName: z.string().trim().min(1).max(200),
  education: z.string().trim().min(2, 'Please enter your highest qualification.').max(120),
  occupation: z.string().trim().min(2, 'Please select your current role.').max(120),
  experienceLevel: z.string().trim().min(2, 'Please select your editing experience level.').max(60),
  learningMode: z.enum(['Offline (In-studio, Bengaluru)', 'Online'], { message: 'Please choose Online or Offline classes.' }),
  goals: z.string().trim().max(1500).optional().default(''),
});

export async function POST(req: Request) {
  try {
    const authDb = await createClient();
    const {
      data: { user },
    } = await authDb.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Please log in or sign up before registering for a course.' },
        { status: 401 },
      );
    }

    const body = await req.json();
    const parsed = CourseOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please complete all required enrollment fields.' },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const db = createServiceClient();

    const { data: offeringRow, error: offeringErr } = await db
      .from('course_offerings')
      .select('*')
      .eq('slug', d.courseSlug)
      .maybeSingle();

    if (offeringErr && offeringErr.code !== 'PGRST116') {
      return NextResponse.json(
        { error: 'Payment tables are not initialized yet. Run supabase/004_payments.sql in Supabase SQL Editor.' },
        { status: 500 },
      );
    }

    const offering = offeringRow ?? DEFAULT_OFFERINGS[d.courseSlug];
    if (!offering.is_live || !offering.enrollments_enabled) {
      return NextResponse.json(
        { error: `Online enrollment for ${offering.title} is currently paused.` },
        { status: 400 },
      );
    }

    const feePaise = Math.round(Number(offering.price_inr) * 100);
    if (!Number.isFinite(feePaise) || feePaise < 100) {
      return NextResponse.json({ error: 'Invalid course fee configured.' }, { status: 500 });
    }

    // A ₹500 reservation already paid for this course is taken off the fee (₹15,000 → ₹14,500).
    const reservation = await findOpenReservation(db, d.courseSlug, { userId: user.id, email: user.email });
    const reservationPaise = RESERVATION_INR * 100;
    let amountPaise = feePaise;
    let paymentKind: 'full' | 'reservation' | 'balance' = 'full';
    if (d.payType === 'reserve') {
      if (reservation) {
        return NextResponse.json(
          { error: `Your seat is already reserved. Choose "Pay full fee" to pay the remaining amount.` },
          { status: 400 },
        );
      }
      if (feePaise <= reservationPaise) {
        return NextResponse.json({ error: 'Seat reservation is not available for this course.' }, { status: 400 });
      }
      amountPaise = reservationPaise;
      paymentKind = 'reservation';
    } else if (reservation) {
      amountPaise = Math.max(100, feePaise - reservation.amount_paise);
      paymentKind = 'balance';
    }

    const receipt = `${d.courseSlug === 'video-editing' ? 've' : 'ave'}${paymentKind === 'reservation' ? 'r' : paymentKind === 'balance' ? 'b' : ''}_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
    const order = await createRazorpayOrder({
      amountPaise,
      currency: 'INR',
      receipt,
      notes: {
        type: paymentKind === 'reservation' ? 'course_seat_reservation' : 'course_enrollment',
        payment_kind: paymentKind,
        course_slug: d.courseSlug,
        student_name: d.name,
        student_email: d.email,
      },
    });

    const { data: record, error: insertErr } = await db
      .from('course_payments')
      .insert({
        course_slug: d.courseSlug,
        course_title: offering.title,
        student_name: d.name,
        student_email: d.email,
        student_phone: d.phone,
        student_user_id: user.id,
        date_of_birth: d.dateOfBirth,
        gender: d.gender,
        address: d.address,
        city: d.city,
        state: d.state,
        pincode: d.pincode,
        aadhaar_number: d.aadhaarNumber,
        aadhaar_doc_path: d.aadhaarDocPath,
        aadhaar_doc_name: d.aadhaarDocName,
        education: d.education,
        occupation: d.occupation,
        experience_level: d.experienceLevel,
        learning_mode: d.learningMode,
        emergency_contact_name: null,
        emergency_contact_phone: d.altPhone || null,
        goals: d.goals || null,
        amount_paise: order.amount,
        currency: order.currency,
        razorpay_order_id: order.id,
        payment_method: 'razorpay',
        status: 'created',
        approval_status: 'pending',
        // Only sent when it is not a plain full payment, so full payments still work before 021 runs.
        ...(paymentKind !== 'full' ? {
          payment_kind: paymentKind,
          reservation_id: paymentKind === 'balance' ? reservation?.id ?? null : null,
          credit_paise: paymentKind === 'balance' ? reservation?.amount_paise ?? 0 : 0,
        } : {}),
      })
      .select('id, course_title, amount_paise, razorpay_order_id')
      .single();

    if (insertErr || !record) {
      return NextResponse.json(
        { error: 'Unable to save registration in database. Ensure supabase/004_payments.sql, 005_enrollment_kyc.sql and 021_seat_reservation_and_cash.sql have been run.' },
        { status: 500 },
      );
    }

    revalidatePath('/admin/course-registrations');

    return NextResponse.json({
      ok: true,
      keyId: order.keyId,
      orderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
      enrollmentId: record.id,
      courseTitle: record.course_title,
      paymentKind,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to start Razorpay checkout.' },
      { status: 500 },
    );
  }
}
