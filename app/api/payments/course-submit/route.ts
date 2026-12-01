import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createServiceClient } from '@/lib/supabase/service';
import { DEFAULT_VIDEO_EDITING_OFFERING } from '@/lib/payments';

const CourseSubmitSchema = z.object({
  courseSlug: z.literal('video-editing'),
  name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  phone: z.string().trim().regex(/^[+()0-9 -]{8,20}$/, 'Please enter a valid phone number.'),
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
  learningMode: z.string().trim().min(2).max(60).default('In-studio (Bengaluru)'),
  emergencyContactName: z.string().trim().min(2, 'Please enter an emergency contact name.').max(120),
  emergencyContactPhone: z
    .string()
    .trim()
    .regex(/^[+()0-9 -]{8,20}$/, 'Please enter a valid emergency contact phone.'),
  goals: z.string().trim().max(1500).optional().default(''),
  paymentUtr: z.string().trim().max(120).optional().default(''),
  paymentProofPath: z
    .string()
    .trim()
    .refine(v => v.startsWith('proofs/'), 'Please upload your payment proof screenshot.')
    .refine(v => v.length <= 400),
  paymentProofName: z.string().trim().min(1, 'Please upload your payment proof screenshot.').max(200),
});

import { createClient } from '@/lib/supabase/server';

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
    const parsed = CourseSubmitSchema.safeParse(body);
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
      .eq('slug', 'video-editing')
      .maybeSingle();

    if (offeringErr && offeringErr.code !== 'PGRST116') {
      return NextResponse.json(
        { error: 'Payment tables are not initialized yet. Run supabase/004_payments.sql and 014_upi_qr_payments.sql.' },
        { status: 500 },
      );
    }

    const offering = offeringRow ?? DEFAULT_VIDEO_EDITING_OFFERING;
    if (!offering.is_live || !offering.enrollments_enabled) {
      return NextResponse.json(
        { error: 'Online enrollment for Professional Video Editing is currently paused.' },
        { status: 400 },
      );
    }

    const amountPaise = Math.round(Number(offering.price_inr) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return NextResponse.json({ error: 'Invalid course fee configured.' }, { status: 500 });
    }

    const refId = `UPI-VE-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const { data: record, error: insertErr } = await db
      .from('course_payments')
      .insert({
        course_slug: 'video-editing',
        course_title: offering.title,
        student_name: d.name,
        student_email: d.email,
        student_phone: d.phone,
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
        emergency_contact_name: d.emergencyContactName,
        emergency_contact_phone: d.emergencyContactPhone,
        goals: d.goals || null,
        amount_paise: amountPaise,
        currency: 'INR',
        razorpay_order_id: refId,
        razorpay_payment_id: d.paymentUtr || null,
        payment_utr: d.paymentUtr || null,
        payment_method: 'upi_qr',
        payment_proof_path: d.paymentProofPath,
        payment_proof_name: d.paymentProofName,
        status: 'created',
        approval_status: 'pending',
        paid_at: new Date().toISOString(),
      })
      .select('id, course_title, student_name, amount_paise, razorpay_order_id, payment_utr, payment_proof_name, paid_at')
      .single();

    if (insertErr) {
      if (insertErr.code === '23505') {
        return NextResponse.json(
          { error: 'This UPI Transaction ID / UTR has already been submitted. Please check your transaction reference.' },
          { status: 409 },
        );
      }
      return NextResponse.json(
        {
          error:
            'Unable to save registration in database. Ensure supabase/005_enrollment_kyc.sql and 014_upi_qr_payments.sql have been run.',
        },
        { status: 500 },
      );
    }

    revalidatePath('/admin/payments');
    revalidatePath('/admin/students');

    return NextResponse.json({
      ok: true,
      enrollment: {
        id: record.id,
        course_title: record.course_title,
        student_name: record.student_name,
        amount_paise: record.amount_paise,
        reference_id: record.razorpay_order_id || refId,
        payment_utr: record.payment_utr || d.paymentUtr || '',
        payment_proof_name: record.payment_proof_name || d.paymentProofName,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unexpected server error while submitting enrollment.' },
      { status: 500 },
    );
  }
}
