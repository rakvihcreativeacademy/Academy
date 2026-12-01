import { NextResponse } from 'next/server';
import { configured } from '@/lib/supabase/config';
import { createServiceClient } from '@/lib/supabase/service';
import { getBookedSlotsForDate } from '@/lib/podcast-slots';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get('date')?.trim() ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Invalid date format. Use YYYY-MM-DD.' }, { status: 400 });
  }

  if (!configured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ date, bookedSlots: [] }, { headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    const db = createServiceClient();
    const bookedSlots = await getBookedSlotsForDate(db, date);
    return NextResponse.json(
      { date, bookedSlots },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to check studio slot availability right now.' },
      { status: 500 },
    );
  }
}
