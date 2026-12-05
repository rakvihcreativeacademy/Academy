import { requirePageAccess } from '@/lib/cms/server';
import { canEdit } from '@/lib/admin-access';
import { configured } from '@/lib/supabase/config';
import type { CoursePayment } from '@/lib/payments';
import WebsiteRegistrations, { type Registrant } from '@/components/WebsiteRegistrations';
import { createServiceClient } from '@/lib/supabase/service';

/** All website sign-ups (auth users), minus admin accounts. Read with the server-only service key. */
async function loadRegistrants(enrolledIds: Set<string>): Promise<{ people: Registrant[]; error?: string }> {
  try {
    const service = createServiceClient();
    const { data: admins } = await service.from('admins').select('user_id');
    const adminIds = new Set((admins ?? []).map(a => a.user_id as string));
    const people: Registrant[] = [];
    for (let page = 1; page <= 20; page++) {
      const { data, error } = await service.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return { people, error: 'Could not load website registrations. Check SUPABASE_SERVICE_ROLE_KEY.' };
      for (const u of data.users) {
        if (adminIds.has(u.id)) continue;
        const meta = (u.user_metadata ?? {}) as { full_name?: string; name?: string; phone?: string };
        people.push({
          id: u.id,
          name: meta.full_name || meta.name || '',
          email: u.email ?? '',
          phone: meta.phone || u.phone || '',
          registeredAt: u.created_at,
          lastSignInAt: u.last_sign_in_at ?? null,
          enrolled: enrolledIds.has(u.id) || false,
        });
      }
      if (data.users.length < 1000) break;
    }
    people.sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
    return { people };
  } catch {
    return { people: [], error: 'Website registrations need SUPABASE_SERVICE_ROLE_KEY in .env.local.' };
  }
}

export const metadata = { title: 'Website registrations' };
export const dynamic = 'force-dynamic';

export default async function AdminStudentsPage() {
  if (!configured) {
    return <WebsiteRegistrations people={[]} error="Add your Supabase details to .env.local to see website registrations." />;
  }

  const admin = await requirePageAccess('students', '/admin/students');

  // only used to mark which registered people are enrolled in a course
  const { data } = await admin.db
    .from('course_payments')
    .select('*')
    .order('approved_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(500);

  const payments = (data ?? []) as CoursePayment[];
  const enrolledIds = new Set(payments.filter(p => p.approval_status === 'approved' && p.student_user_id).map(p => p.student_user_id as string));
  const registrants = await loadRegistrants(enrolledIds);

  return <WebsiteRegistrations people={registrants.people} error={registrants.error} canDelete={canEdit(admin.access, 'students')} />;
}
