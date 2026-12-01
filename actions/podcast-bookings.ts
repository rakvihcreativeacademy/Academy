'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { configured } from '@/lib/supabase/config';
import { createServiceClient } from '@/lib/supabase/service';
import { requireAdmin } from '@/lib/cms/server';
import { PODCAST_PACKAGES, podcastBookingSchema } from '@/lib/podcast-studio';
import {
  BOOKED_SLOT_CONFLICT_MESSAGE,
  isPodcastSlotBooked,
  isSlotUniqueViolation,
} from '@/lib/podcast-slots';

/** Public fallback action: validate and save a Podcast Studio booking without online checkout. */
export async function submitPodcastBooking(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = podcastBookingSchema.safeParse(input);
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
    if (await isPodcastSlotBooked(db, parsed.data.preferredDate, parsed.data.preferredTime)) {
      return { ok: false, error: BOOKED_SLOT_CONFLICT_MESSAGE };
    }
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
  patch: { status?: string; admin_notes?: string; payment_status?: string },
): Promise<ActionResult> {
  const parsed = z
    .object({
      status: z.enum(['new', 'contacted', 'confirmed', 'completed', 'cancelled']).optional(),
      admin_notes: z.string().max(2000).optional(),
      payment_status: z.enum(['unpaid', 'created', 'paid', 'failed', 'refunded']).optional(),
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
    if (error) {
      if (isSlotUniqueViolation(error)) {
        return { ok: false, error: 'Another active booking already holds that date and time slot.' };
      }
      return { ok: false, error: 'Could not save booking update.' };
    }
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
