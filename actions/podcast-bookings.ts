'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { configured } from '@/lib/supabase/config';
import { createServiceClient } from '@/lib/supabase/service';
import { requireAdmin } from '@/lib/cms/server';
import {
  APPLICANT_ROLES,
  DURATION_OPTIONS,
  PODCAST_PACKAGES,
  RECORDING_FORMATS,
  SETUP_ADDONS,
  SPEAKER_COUNTS,
  TIME_SLOTS,
} from '@/lib/podcast-studio';

const bookingSchema = z.object({
  packageId: z.enum(['starter-session', 'complete-production']),
  name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  phone: z.string().trim().regex(/^[+()0-9 -]{8,20}$/, 'Please enter a valid mobile / WhatsApp number.'),
  email: z.email('Please enter a valid email address.').max(254),
  applicantRole: z.enum(APPLICANT_ROLES),
  showName: z.string().trim().max(120).default(''),
  recordingFormat: z.enum(RECORDING_FORMATS),
  speakersCount: z.enum(SPEAKER_COUNTS),
  slotDuration: z.enum(DURATION_OPTIONS),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please pick a valid recording date.'),
  preferredTime: z.enum(TIME_SLOTS),
  addons: z.array(z.enum(SETUP_ADDONS)).max(10).default([]),
  notes: z.string().trim().max(1500).default(''),
});

export type PodcastBookingInput = z.infer<typeof bookingSchema>;

/** Public: validate and save a Podcast Studio booking directly to `public.podcast_bookings`. */
export async function submitPodcastBooking(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please review the booking form.' };
  }
  if (!configured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, error: 'Podcast booking database is not configured yet.' };
  }

  const pkg = PODCAST_PACKAGES.find(p => p.id === parsed.data.packageId);
  if (!pkg) {
    return { ok: false, error: 'Selected package is invalid.' };
  }

  try {
    const db = createServiceClient();
    const { error } = await db.from('podcast_bookings').insert({
      package_id: pkg.id,
      package_name: pkg.name,
      package_price_inr: pkg.priceInr,
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      applicant_role: parsed.data.applicantRole,
      show_name: parsed.data.showName || null,
      recording_format: parsed.data.recordingFormat,
      speakers_count: parsed.data.speakersCount,
      slot_duration: parsed.data.slotDuration,
      preferred_date: parsed.data.preferredDate,
      preferred_time: parsed.data.preferredTime,
      addons: parsed.data.addons,
      notes: parsed.data.notes || null,
    });

    if (error) {
      if (error.code === '42P01') {
        return { ok: false, error: 'Podcast bookings table is not created yet. Run supabase/011_podcast_bookings.sql first.' };
      }
      return { ok: false, error: 'Could not save your studio booking right now. Please try again.' };
    }

    revalidatePath('/admin/podcast-bookings');
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not save your studio booking right now. Please try again.' };
  }
}

type ActionResult = { ok: true } | { ok: false; error: string };
const idSchema = z.uuid();

export async function updatePodcastBooking(
  bookingId: string,
  patch: { status?: string; admin_notes?: string },
): Promise<ActionResult> {
  const parsed = z
    .object({
      status: z.enum(['new', 'contacted', 'confirmed', 'completed', 'cancelled']).optional(),
      admin_notes: z.string().max(2000).optional(),
    })
    .safeParse(patch);

  if (!idSchema.safeParse(bookingId).success || !parsed.success) {
    return { ok: false, error: 'Invalid booking update.' };
  }

  try {
    const { db } = await requireAdmin('podcast-studio');
    const { error } = await db
      .from('podcast_bookings')
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq('id', bookingId);
    if (error) return { ok: false, error: 'Could not save booking update.' };
    revalidatePath('/admin/podcast-bookings');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not save booking update.' };
  }
}

export async function deletePodcastBooking(bookingId: string): Promise<ActionResult> {
  if (!idSchema.safeParse(bookingId).success) {
    return { ok: false, error: 'Invalid booking ID.' };
  }

  try {
    const { db } = await requireAdmin('podcast-studio');
    const { error } = await db.from('podcast_bookings').delete().eq('id', bookingId);
    if (error) return { ok: false, error: 'Could not delete booking.' };
    revalidatePath('/admin/podcast-bookings');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not delete booking.' };
  }
}
