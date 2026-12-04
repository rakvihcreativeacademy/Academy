"use server";
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { configured } from '@/lib/supabase/config';
import { createServiceClient } from '@/lib/supabase/service';
import { requireAdmin } from '@/lib/cms/server';

const schema = z.object({
  course: z.string().trim().min(2).max(160),
  name: z.string().trim().min(2, 'Please enter your full name.').max(80),
  phone: z.string().trim().regex(/^[+()\d\s-]{6,20}$/, 'Please enter a valid phone number.'),
  email: z.email('Please enter a valid email.').max(120),
  city: z.string().trim().max(80).default(''),
  preferred_mode: z.enum(['Weekday', 'Weekend', 'Either']).nullish(),
});

/** Public: save a "Notify me" request from the Upcoming page. */
export async function submitNotifyRequest(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? 'Please check the form.' };
  if (!configured) return { ok: false, error: 'Saving is not set up yet.' };
  try {
    const { email, city, ...rest } = p.data;
    const { error } = await createServiceClient().from('course_notify_requests').insert({ ...rest, preferred_mode: rest.preferred_mode ?? null, email: email || null, city: city || null });
    if (error) return { ok: false, error: 'We couldn’t save your request. Please try again.' };
    revalidatePath('/admin/notify-requests');
    return { ok: true };
  } catch { return { ok: false, error: 'We couldn’t save your request. Please try again.' }; }
}

type Result = { ok: true } | { ok: false; error: string };
const id = z.uuid();
export async function updateNotifyRequest(reqId: string, patch: { status?: string; notes?: string }): Promise<Result> {
  const p = z.object({ status: z.enum(['new', 'notified', 'enrolled', 'closed']).optional(), notes: z.string().max(2000).optional() }).safeParse(patch);
  if (!id.safeParse(reqId).success || !p.success) return { ok: false, error: 'Invalid update.' };
  try {
    const { db } = await requireAdmin('notify-requests');
    const { error } = await db.from('course_notify_requests').update({ ...p.data, updated_at: new Date().toISOString() }).eq('id', reqId);
    return error ? { ok: false, error: 'Could not save.' } : { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : 'Could not save.' }; }
}
export async function deleteNotifyRequest(reqId: string): Promise<Result> {
  if (!id.safeParse(reqId).success) return { ok: false, error: 'Invalid request.' };
  try {
    const { db } = await requireAdmin('notify-requests');
    const { error } = await db.from('course_notify_requests').delete().eq('id', reqId);
    return error ? { ok: false, error: 'Could not delete.' } : { ok: true };
  } catch (e) { return { ok: false, error: e instanceof Error ? e.message : 'Could not delete.' }; }
}
