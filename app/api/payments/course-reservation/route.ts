import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { PAYABLE_COURSE_SLUGS } from '@/lib/payments';
import { findOpenReservation } from '@/lib/course-reservations-server';

export const dynamic = 'force-dynamic';

/** The signed-in student's unused ₹500 seat reservations, per course: { reservations: { 'video-editing': 50000 } }. */
export async function GET() {
  try {
    const authDb = await createClient();
    const { data: { user } } = await authDb.auth.getUser();
    if (!user) return NextResponse.json({ reservations: {} });

    const db = createServiceClient();
    const entries = await Promise.all(
      PAYABLE_COURSE_SLUGS.map(async slug => {
        const r = await findOpenReservation(db, slug, { userId: user.id, email: user.email });
        return [slug, r ? r.amount_paise : 0] as const;
      }),
    );
    return NextResponse.json({ reservations: Object.fromEntries(entries.filter(([, paise]) => paise > 0)) });
  } catch {
    return NextResponse.json({ reservations: {} });
  }
}
