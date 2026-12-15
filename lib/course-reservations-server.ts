import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PayableCourseSlug } from '@/lib/payments';

export type OpenReservation = { id: string; amount_paise: number; payment_method: string | null; created_at: string };

/**
 * The student's paid ₹500 seat reservation for this course that has not been used yet.
 * Matched by their account, or by email (cash reservations entered by an admin have no account).
 * Needs the service-role client: students cannot read course_payments.
 */
export async function findOpenReservation(
  db: SupabaseClient,
  slug: PayableCourseSlug,
  who: { userId?: string | null; email?: string | null; phone?: string | null },
): Promise<OpenReservation | null> {
  const cols = 'id, amount_paise, payment_method, created_at';
  const base = () => db.from('course_payments').select(cols).eq('course_slug', slug).eq('payment_kind', 'reservation').eq('status', 'paid');

  const lookups = [];
  if (who.userId) lookups.push(base().eq('student_user_id', who.userId));
  if (who.email) lookups.push(base().ilike('student_email', who.email.trim()));
  if (who.phone) lookups.push(base().eq('student_phone', who.phone.trim()));
  if (!lookups.length) return null;

  const results = await Promise.all(lookups);
  const seen = new Map<string, OpenReservation>();
  for (const r of results) {
    if (r.error) return null; // 021 not run yet: no reservations
    for (const row of (r.data ?? []) as OpenReservation[]) seen.set(row.id, row);
  }
  if (!seen.size) return null;

  const ids = [...seen.keys()];
  const { data: used, error } = await db
    .from('course_payments')
    .select('reservation_id')
    .in('reservation_id', ids)
    .eq('status', 'paid');
  if (error) return null;
  const usedIds = new Set((used ?? []).map(u => u.reservation_id as string));

  // Oldest unused reservation first.
  return [...seen.values()]
    .filter(r => !usedIds.has(r.id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))[0] ?? null;
}
