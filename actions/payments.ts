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
    if (error) return { ok: false, error: slug === 'video-editing' ? 'Could not save fee settings. Ensure supabase/004_payments.sql and 021_course_mrp.sql have been run.' : 'Could not save fee settings. Run supabase/020_advanced_video_editing.sql and 021_course_mrp.sql in Supabase first.' };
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
