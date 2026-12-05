import { NextResponse } from 'next/server';
import { configured } from '@/lib/supabase/config';
import { createAdminClient } from '@/lib/supabase/admin-server';
import { getAdminAccess } from '@/lib/cms/server';
import { fetchAdminNotifications } from '@/lib/admin-notifications';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!configured) {
      return NextResponse.json({ ok: false, items: [] }, { status: 503 });
    }
    const db = await createAdminClient();
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }
    const { data: isAdmin, error } = await db.rpc('is_admin');
    if (error || !isAdmin) {
      return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
    }
    const access = await getAdminAccess(db, user.id);
    const items = await fetchAdminNotifications(db, access, 60);
    return NextResponse.json({
      ok: true,
      items,
      fetchedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ ok: false, items: [] }, { status: 500 });
  }
}
