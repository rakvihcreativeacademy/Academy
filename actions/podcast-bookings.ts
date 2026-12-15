'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { configured } from '@/lib/supabase/config';
import { createServiceClient } from '@/lib/supabase/service';
import { requireAdmin } from '@/lib/cms/server';
import {
  PODCAST_PACKAGES,
  isCompanyRole,
  podcastBookingSchema,
  validateIndianGstin,
} from '@/lib/podcast-studio';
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
    const d = parsed.data;
    const companySelected = isCompanyRole(d.applicantRole);
    const gstCheck = d.gstin ? validateIndianGstin(d.gstin) : { valid: false, normalized: '' };
    const companyName = companySelected ? d.companyName.trim() || null : null;
    const companyAddress = companySelected ? d.companyAddress.trim() || null : null;
    const gstin = gstCheck.normalized || null;
    const gstinValid = Boolean(gstin && gstCheck.valid);

    const basePayload = {
      package_id: pkg.id,
      package_name: pkg.name,
      package_price_inr: pkg.priceInr,
      name: d.name,
      phone: d.phone,
      email: d.email,
      applicant_role: d.applicantRole,
      show_name: d.showName || null,
      recording_format: d.recordingFormat || 'Not specified',
      speakers_count: d.speakersCount || 'Not specified',
      slot_duration: d.slotDuration,
      preferred_date: d.preferredDate,
      preferred_time: d.preferredTime,
      addons: d.addons,
      notes: d.notes || null,
    };

    let { error } = await db.from('podcast_bookings').insert({
      ...basePayload,
      alt_phone: d.altPhone || null,
      company_name: companyName,
      company_address: companyAddress,
      gstin,
      gstin_valid: gstinValid,
    });

    if (error && error.code === '42703') {
      const extraLines = [
        d.altPhone ? `Alt Phone: ${d.altPhone}` : '',
        companyName ? `Company: ${companyName}` : '',
        companyAddress ? `Company Address: ${companyAddress}` : '',
        gstin ? `GSTIN: ${gstin}${gstinValid ? ' (Verified for ITC)' : ''}` : '',
      ].filter(Boolean);
      const mergedNotes = [extraLines.join(' | '), d.notes || ''].filter(Boolean).join('\n\n').slice(0, 1500);
      ({ error } = await db.from('podcast_bookings').insert({ ...basePayload, notes: mergedNotes || null }));
    }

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

const CashPodcastSchema = z.object({
  packageId: z.enum(PODCAST_PACKAGES.map(p => p.id) as [string, ...string[]]),
  amountInr: z.coerce.number().int().min(1, 'Enter the cash amount received.').max(1000000),
  name: z.string().trim().min(2, 'Enter the customer name.').max(120),
  phone: z.string().trim().regex(/^[+()0-9 -]{8,20}$/, 'Enter a valid phone number.'),
  email: z.union([z.literal(''), z.email('Enter a valid email or leave it empty.').max(254)]).default(''),
  applicantRole: z.string().trim().min(1).max(80),
  slotDuration: z.string().trim().min(1).max(80),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick the recording date.'),
  preferredTime: z.string().trim().min(1).max(80),
  notes: z.string().trim().max(2000).default(''),
});
export type CashPodcastInput = z.input<typeof CashPodcastSchema>;

/** Admin records a podcast studio booking paid in cash at the studio (saved as paid + confirmed). */
export async function addCashPodcastBooking(input: CashPodcastInput): Promise<{ ok: true; row: Record<string, unknown> } | { ok: false; error: string }> {
  const parsed = CashPodcastSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || 'Please check the cash entry.' };
  const d = parsed.data;
  const pkg = PODCAST_PACKAGES.find(p => p.id === d.packageId)!;
  try {
    await requireAdmin('podcast-studio');
    const db = createServiceClient(); // bookings are inserted by the server only
    const now = new Date().toISOString();
    const { data, error } = await db.from('podcast_bookings').insert({
      package_id: pkg.id,
      package_name: pkg.name,
      package_price_inr: pkg.priceInr,
      name: d.name,
      phone: d.phone,
      email: d.email,
      applicant_role: d.applicantRole,
      recording_format: 'Not specified',
      speakers_count: 'Not specified',
      slot_duration: d.slotDuration,
      preferred_date: d.preferredDate,
      preferred_time: d.preferredTime,
      addons: [],
      notes: null,
      status: 'confirmed',
      admin_notes: d.notes || 'Cash received at studio',
      amount_paise: d.amountInr * 100,
      currency: 'INR',
      payment_method: 'cash',
      payment_status: 'paid',
      paid_at: now,
    }).select('*').single();
    if (error || !data) {
      if (isSlotUniqueViolation(error)) return { ok: false, error: 'Another paid or confirmed booking already holds that date and time slot.' };
      return { ok: false, error: 'Could not save the cash booking.' };
    }
    revalidatePath('/admin/podcast-bookings');
    return { ok: true, row: data };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not save the cash booking.' };
  }
}
