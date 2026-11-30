"use server";
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { configured } from '@/lib/supabase/config';
import { createServiceClient } from '@/lib/supabase/service';
import { requireAdmin } from '@/lib/cms/server';

const INTERESTS = ['Career guidance', 'Course admission', 'Internship / live project', 'Job opportunity at RAKVIH', 'Something else'] as const;

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name.').max(80),
  phone: z.string().trim().regex(/^[+()\d\s-]{6,20}$/, 'Please enter a valid phone number.'),
  email: z.union([z.literal(''), z.email('Please enter a valid email.').max(120)]).default(''),
  interest: z.enum(INTERESTS),
  message: z.string().trim().min(1, 'Please write a message.').max(1000),
});

/** Public: save a Careers form message. The form still opens WhatsApp either way. */
export async function submitCareerEnquiry(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the form.' };
  if (!configured) return { ok: false, error: 'Saving is not set up yet.' };
  try {
    const { email, ...rest } = parsed.data;
    const { error } = await createServiceClient().from('career_enquiries').insert({ ...rest, email: email || null });
    if (error) return { ok: false, error: 'Your message could not be saved.' };
    revalidatePath('/admin/career-enquiries');
    return { ok: true };
  } catch {
    return { ok: false, error: 'Your message could not be saved.' };
  }
}

type Result = { ok: true } | { ok: false; error: string };
const id = z.uuid();

export async function updateCareerEnquiry(enquiryId: string, patch: { status?: string; notes?: string }): Promise<Result> {
  const p = z.object({ status: z.enum(['new', 'contacted', 'closed']).optional(), notes: z.string().max(2000).optional() }).safeParse(patch);
  if (!id.safeParse(enquiryId).success || !p.success) return { ok: false, error: 'Invalid update.' };
  try {
    const { db } = await requireAdmin('careers');
    const { error } = await db.from('career_enquiries').update({ ...p.data, updated_at: new Date().toISOString() }).eq('id', enquiryId);
    if (error) return { ok: false, error: 'Could not save.' };
    revalidatePath('/admin/career-enquiries');
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : 'Could not save.' }; }
}

export async function deleteCareerEnquiry(enquiryId: string): Promise<Result> {
  if (!id.safeParse(enquiryId).success) return { ok: false, error: 'Invalid enquiry.' };
  try {
    const { db } = await requireAdmin('careers');
    const { error } = await db.from('career_enquiries').delete().eq('id', enquiryId);
    if (error) return { ok: false, error: 'Could not delete.' };
    revalidatePath('/admin/career-enquiries');
    return { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : 'Could not delete.' }; }
}
