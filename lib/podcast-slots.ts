import type { SupabaseClient } from '@supabase/supabase-js';

export const BOOKED_SLOT_CONFLICT_MESSAGE =
  'This time slot is already booked for the selected date. Please pick a free slot.';

/** Map PostgreSQL and PostgREST setup error codes to clear operator instructions. */
export function podcastDbErrorMessage(err: { code?: string; message?: string }) {
  const msg = err.message ?? '';
  if (
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    /column .* does not exist|could not find the .* column/i.test(msg)
  ) {
    return 'Run supabase/012_podcast_booking_payments.sql in Supabase SQL Editor to enable payment columns.';
  }
  if (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    /relation .* does not exist|could not find the table/i.test(msg)
  ) {
    return 'Run supabase/011_podcast_bookings.sql and 012_podcast_booking_payments.sql in Supabase SQL Editor.';
  }
  return 'Unable to save studio booking in database.';
}

/** Return true if a DB error indicates a duplicate active slot conflict. */
export function isSlotUniqueViolation(err: { code?: string; message?: string } | null | undefined) {
  if (!err) return false;
  return err.code === '23505' && /podcast_bookings_active_slot_idx|preferred_date/i.test(err.message ?? '');
}

/** Query which time slots are actively booked for a given YYYY-MM-DD date. */
export async function getBookedSlotsForDate(db: SupabaseClient, date: string): Promise<string[]> {
  const { data, error } = await db
    .from('podcast_bookings')
    .select('preferred_time')
    .eq('preferred_date', date)
    .neq('status', 'cancelled')
    .or('payment_status.eq.paid,status.in.(confirmed,completed)');

  if (error) {
    // Support databases that have 011 without 012 payment columns yet.
    if (error.code === '42703' || error.code === 'PGRST204') {
      const fallback = await db
        .from('podcast_bookings')
        .select('preferred_time')
        .eq('preferred_date', date)
        .in('status', ['confirmed', 'completed']);
      if (fallback.error) throw fallback.error;
      return Array.from(new Set((fallback.data ?? []).map(r => r.preferred_time)));
    }
    throw error;
  }

  return Array.from(new Set((data ?? []).map(r => r.preferred_time)));
}

/** Return true if a specific date + time slot is already held by another active booking. */
export async function isPodcastSlotBooked(
  db: SupabaseClient,
  date: string,
  timeSlot: string,
  excludeBookingId?: string,
): Promise<boolean> {
  let query = db
    .from('podcast_bookings')
    .select('id')
    .eq('preferred_date', date)
    .eq('preferred_time', timeSlot)
    .neq('status', 'cancelled')
    .or('payment_status.eq.paid,status.in.(confirmed,completed)')
    .limit(1);

  if (excludeBookingId) {
    query = query.neq('id', excludeBookingId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}
