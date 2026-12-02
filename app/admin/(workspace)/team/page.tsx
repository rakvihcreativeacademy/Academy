import TeamManager, { type SubAdmin } from '@/components/TeamManager';
import { requirePageAccess } from '@/lib/cms/server';
import { isSection } from '@/lib/admin-access';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Team & access' };

/** Owner only: add sub-admins and choose which sections each one can open. */
export default async function TeamPage() {
  const { db, user } = await requirePageAccess('owner', '/admin/team');
  const { data, error } = await db.from('admins')
    .select('user_id, role, permissions, edit_permissions, display_name, email, created_at')
    .order('created_at', { ascending: true });
  const setupNeeded = Boolean(error);
  const rows = (data ?? []) as { user_id: string; role: string; permissions: string[] | null; edit_permissions?: string[] | null; display_name: string | null; email: string | null; created_at: string }[];
  const subAdmins: SubAdmin[] = rows.filter(r => r.role === 'sub_admin').map(r => ({
    id: r.user_id,
    name: r.display_name || r.email || 'Sub-admin',
    email: r.email || '',
    permissions: (r.permissions ?? []).filter(isSection),
    edit: (r.edit_permissions ?? r.permissions ?? []).filter(isSection),
    createdAt: r.created_at,
  }));
  const owners = rows.filter(r => r.role === 'owner').map(r => r.email || (r.user_id === user.id ? user.email : '') || 'Owner');
  return <TeamManager subAdmins={subAdmins} owners={owners} setupNeeded={setupNeeded} />;
}
