"use server";
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/cms/server';
import type { AdminSection } from '@/lib/admin-access';
import { createServiceClient } from '@/lib/supabase/service';
import { DEFAULT_OFFERINGS, PAYABLE_COURSE_SLUGS, type PayableCourseSlug } from '@/lib/payments';

type Result = { ok: true } | { ok: false; error: string };

/** Registrations and Students both work with course_payments; fee settings also belong to Courses. */
async function adminDb(section: AdminSection | AdminSection[] = ['registrations', 'students'], mode: 'edit' | 'view' = 'edit') {
  return requireAdmin(section, mode);
}

const OfferingSchema = z.object({
  price_inr: z.coerce.number().int().min(1, 'Fee must be at least ₹1.').max(500000, 'Fee must be under ₹5,00,000.'),
  mrp_inr: z.coerce.number().int().min(0).max(1000000, 'MRP must be under ₹10,00,000.').nullable().default(null),
  batch_label: z.string().trim().max(120).default('Next batch enrolling now'),
  duration_label: z.string().trim().max(120).default('8 weeks · Hands-on studio training'),
  is_live: z.boolean(),
  enrollments_enabled: z.boolean(),
});

export async function saveCourseOffering(slug: PayableCourseSlug, input: {
  price_inr: number;
  mrp_inr: number | null;
  batch_label: string;
  duration_label: string;
  is_live: boolean;
  enrollments_enabled: boolean;
}): Promise<Result> {
  if (!(PAYABLE_COURSE_SLUGS as readonly string[]).includes(slug)) return { ok: false, error: 'Unknown course.' };
  const parsed = OfferingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid course settings.' };
  if (parsed.data.mrp_inr && parsed.data.mrp_inr <= parsed.data.price_inr) return { ok: false, error: 'MRP must be higher than the course fee (or leave it empty for no discount).' };
  try {
    const { db, user } = await adminDb(['courses', 'registrations']);
    const { error } = await db.from('course_offerings').upsert(
      {
        slug,
        title: DEFAULT_OFFERINGS[slug].title,
        currency: 'INR',
        ...parsed.data,
        updated_by: user.id,
      },
      { onConflict: 'slug' },
    );
    if (error) return { ok: false, error: slug === 'video-editing' ? 'Could not save fee settings. Ensure supabase/004_payments.sql and 020_advanced_video_editing.sql have been run.' : 'Could not save fee settings. Run supabase/020_advanced_video_editing.sql in Supabase first.' };
    revalidatePath('/');
    revalidatePath('/courses');
    revalidatePath('/admissions');
    revalidatePath('/admin/course-registrations');
    revalidatePath('/admin');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong.' };
  }
}

const idSchema = z.uuid();
const paymentPatch = z.object({
  status: z.enum(['created', 'paid', 'failed', 'refunded']).optional(),
  notes: z.string().max(2000).optional(),
});

export async function updateCoursePayment(paymentId: string, patch: { status?: string; notes?: string }): Promise<Result> {
  const parsed = paymentPatch.safeParse(patch);
  if (!idSchema.safeParse(paymentId).success || !parsed.success) return { ok: false, error: 'Invalid payment update.' };
  try {
    const { db } = await adminDb();
    const { error } = await db.from('course_payments').update(parsed.data).eq('id', paymentId);
    if (error) return { ok: false, error: 'Could not update registration record.' };
    revalidatePath('/admin/course-registrations');
    revalidatePath('/admin/students');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong.' };
  }
}

export async function deleteCoursePayment(paymentId: string): Promise<Result> {
  if (!idSchema.safeParse(paymentId).success) return { ok: false, error: 'Invalid registration ID.' };
  try {
    const { db } = await adminDb('registrations');
    const { error } = await db.from('course_payments').delete().eq('id', paymentId);
    if (error) return { ok: false, error: 'Could not delete registration record.' };
    revalidatePath('/admin/course-registrations');
    revalidatePath('/admin/students');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong.' };
  }
}

export async function getAadhaarSignedUrl(docPath: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!docPath || !docPath.startsWith('aadhaar/')) return { ok: false, error: 'Invalid document path.' };
  try {
    await adminDb(['registrations', 'students'], 'view'); // opening a document is read-only
    const service = createServiceClient();
    const { data, error } = await service.storage.from('student-documents').createSignedUrl(docPath, 300);
    if (error || !data?.signedUrl) return { ok: false, error: 'Could not open Aadhaar document.' };
    return { ok: true, url: data.signedUrl };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Unable to generate secure document link.' };
  }
}

/** Approve a course registration & mark payment verified (no student login/password generation). */
export async function approveCourseRegistration(paymentId: string, notes?: string): Promise<Result> {
  if (!idSchema.safeParse(paymentId).success) return { ok: false, error: 'Invalid registration ID.' };
  try {
    const { db, user: adminUser } = await adminDb();
    const patch: {
      status: 'paid';
      approval_status: 'approved';
      approved_at: string;
      approved_by: string;
      notes?: string;
    } = {
      status: 'paid',
      approval_status: 'approved',
      approved_at: new Date().toISOString(),
      approved_by: adminUser.id,
    };
    if (notes !== undefined) patch.notes = notes.slice(0, 2000);
    const { error } = await db.from('course_payments').update(patch).eq('id', paymentId);
    if (error) return { ok: false, error: 'Could not approve registration.' };
    revalidatePath('/admin/course-registrations');
    revalidatePath('/admin/students');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong during approval.' };
  }
}

export async function rejectCourseRegistration(paymentId: string, notes?: string): Promise<Result> {
  if (!idSchema.safeParse(paymentId).success) return { ok: false, error: 'Invalid registration ID.' };
  try {
    const { db } = await adminDb();
    const patch: { approval_status: 'rejected'; notes?: string } = { approval_status: 'rejected' };
    if (notes !== undefined) patch.notes = notes.slice(0, 2000);
    const { error } = await db.from('course_payments').update(patch).eq('id', paymentId);
    if (error) return { ok: false, error: 'Could not reject registration.' };
    revalidatePath('/admin/course-registrations');
    revalidatePath('/admin/students');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong.' };
  }
}

const CashCourseSchema = z.object({
  courseSlug: z.enum(PAYABLE_COURSE_SLUGS),
  paymentKind: z.enum(['full', 'reservation', 'balance']),
  amountInr: z.coerce.number().int().min(1, 'Enter the cash amount received.').max(500000),
  name: z.string().trim().min(2, 'Enter the student name.').max(120),
  phone: z.string().trim().regex(/^[+()0-9 -]{8,20}$/, 'Enter a valid phone number.'),
  email: z.string().trim().email('Enter a valid email address.').max(254),
  altPhone: z.string().trim().refine(v => v === '' || /^[+()0-9 -]{8,20}$/.test(v), 'Enter a valid alternate phone number.').default(''),
  learningMode: z.enum(['Offline (In-studio, Bengaluru)', 'Online']),
  dateOfBirth: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter the date of birth.'),
  gender: z.string().trim().min(1, 'Select gender.').max(40),
  address: z.string().trim().min(5, 'Enter the residential address.').max(400),
  city: z.string().trim().min(2, 'Enter the city.').max(100),
  state: z.string().trim().min(2, 'Enter the state.').max(100),
  pincode: z.string().trim().regex(/^[0-9]{6}$/, 'Enter a valid 6-digit pincode.'),
  aadhaarNumber: z.string().transform(v => v.replace(/\D/g, '')).refine(v => /^[0-9]{12}$/.test(v), 'Enter a valid 12-digit Aadhaar number.'),
  aadhaarDocPath: z.string().trim().max(400).default(''),
  aadhaarDocName: z.string().trim().max(200).default(''),
  education: z.string().trim().min(2, 'Enter the highest qualification.').max(120),
  occupation: z.string().trim().min(2, 'Select the current role.').max(120),
  experienceLevel: z.string().trim().min(2, 'Select editing experience.').max(60),
  goals: z.string().trim().max(1500).default(''),
  receiptNo: z.string().trim().max(120).default(''),
  paidOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter the date the cash was received.'),
  notes: z.string().trim().max(1500).default(''),
});
export type CashCourseInput = z.input<typeof CashCourseSchema>;

/** Admin records a course fee (or ₹500 reservation, or the balance) received in cash at the studio. */
export async function addCashCourseRegistration(input: CashCourseInput): Promise<{ ok: true; row: Record<string, unknown> } | { ok: false; error: string }> {
  const parsed = CashCourseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || 'Please check the cash entry.' };
  const d = parsed.data;
  try {
    const { user } = await adminDb('registrations');
    const db = createServiceClient(); // students/admins cannot insert into course_payments directly

    // A cash balance uses up the student's open ₹500 reservation (matched by email or phone).
    let reservation: { id: string; amount_paise: number } | null = null;
    if (d.paymentKind === 'balance') {
      const { findOpenReservation } = await import('@/lib/course-reservations-server');
      reservation = await findOpenReservation(db, d.courseSlug, { email: d.email, phone: d.phone });
    }

    if (d.aadhaarDocPath && !d.aadhaarDocPath.startsWith('aadhaar/')) return { ok: false, error: 'Invalid Aadhaar document.' };
    const now = new Date().toISOString();
    const paidAt = new Date(`${d.paidOn}T12:00:00+05:30`).toISOString();
    const noteText = [d.receiptNo && `Cash receipt no. ${d.receiptNo}`, d.notes].filter(Boolean).join(' · ') || 'Cash received at studio';
    const { data, error } = await db.from('course_payments').insert({
      course_slug: d.courseSlug,
      course_title: DEFAULT_OFFERINGS[d.courseSlug].title,
      student_name: d.name,
      student_email: d.email,
      student_phone: d.phone,
      learning_mode: d.learningMode,
      emergency_contact_name: null,
      emergency_contact_phone: d.altPhone || null,
      date_of_birth: d.dateOfBirth,
      gender: d.gender,
      address: d.address,
      city: d.city,
      state: d.state,
      pincode: d.pincode,
      aadhaar_number: d.aadhaarNumber,
      aadhaar_doc_path: d.aadhaarDocPath || null,
      aadhaar_doc_name: d.aadhaarDocName || null,
      education: d.education,
      occupation: d.occupation,
      experience_level: d.experienceLevel,
      goals: d.goals || null,
      payment_utr: d.receiptNo || null,
      amount_paise: d.amountInr * 100,
      currency: 'INR',
      payment_method: 'cash',
      payment_kind: d.paymentKind,
      reservation_id: reservation?.id ?? null,
      credit_paise: reservation?.amount_paise ?? 0,
      status: 'paid',
      paid_at: paidAt,
      approval_status: 'approved',
      approved_at: now,
      approved_by: user.id,
      notes: noteText,
    }).select('*').single();
    if (error || !data) return { ok: false, error: 'Could not save the cash entry. Run supabase/021_seat_reservation_and_cash.sql in Supabase first.' };
    revalidatePath('/admin/course-registrations');
    revalidatePath('/admin/students');
    return { ok: true, row: data };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong.' };
  }
}
