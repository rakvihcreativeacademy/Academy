import 'server-only';
import { cache } from 'react';
import { configured } from '@/lib/supabase/config';
import { createAdminClient } from '@/lib/supabase/admin-server';
import { createPublicClient } from '@/lib/supabase/public';
import { contentSchema, type PageKey } from './schema';
import { defaultContent } from './defaults';
import { redirect } from 'next/navigation';
import { canAccess, canEdit, isSection, type AdminAccess, type AdminRole, type AdminSection } from '@/lib/admin-access';
export async function getPageContent(key: PageKey) {
  if (!configured) return defaultContent[key];
  try {
    const db = createPublicClient();
    const { data, error } = await db.from('site_content').select('published').eq('key', key).maybeSingle();
    if (error) return defaultContent[key];
    const result = contentSchema.safeParse(data?.published);
    return result.success ? result.data : defaultContent[key];
  } catch {
    return defaultContent[key];
  }
}
type AdminDb = Awaited<ReturnType<typeof createAdminClient>>;

/** Role + sections for a signed-in admin. Before 008_sub_admins.sql is run every admin counts as an owner. */
export async function getAdminAccess(db: AdminDb, userId: string): Promise<AdminAccess> {
  type Row = { role?: string; permissions?: string[] | null; edit_permissions?: string[] | null };
  let res = await db.from('admins').select('role, permissions, edit_permissions').eq('user_id', userId).maybeSingle();
  if (res.error) res = await db.from('admins').select('role, permissions').eq('user_id', userId).maybeSingle(); // before 015_access_levels.sql
  const data = res.data as Row | null;
  if (res.error || !data || !data.role) return { role: 'owner', permissions: [], edit: [] };
  const role: AdminRole = data.role === 'sub_admin' ? 'sub_admin' : 'owner';
  const permissions = (data.permissions ?? []).filter(isSection);
  // before 015 every section they could open was also editable
  const edit = 'edit_permissions' in data ? (data.edit_permissions ?? []).filter(isSection) : permissions;
  return { role, permissions, edit };
}

/** Per-request cached admin auth + access lookup (shared between layout and page). */
export const getAdminSession = cache(async () => {
  const db = await createAdminClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { db, user: null, isAdmin: false, access: null as AdminAccess | null };
  const [{ data, error }, access] = await Promise.all([
    db.rpc('is_admin'),
    getAdminAccess(db, user.id),
  ]);
  const isAdmin = !error && Boolean(data);
  return { db, user, isAdmin, access: isAdmin ? access : null };
});

/**
 * Signed-in admin check for server actions and pages.
 * Pass a section (or any of several) to also require access to it; owners always pass.
 */
export async function requireAdmin(section?: AdminSection | AdminSection[], mode: 'edit' | 'view' = 'edit') {
  if (!configured) throw new Error('Add Supabase credentials to .env.local first.');
  const { db, user, isAdmin, access } = await getAdminSession();
  if (!user) throw new Error('Please sign in with your admin account.');
  if (!isAdmin || !access) throw new Error('Admin access is required.');
  if (section && !canAccess(access, section)) throw new Error('You do not have access to this section. Ask the main admin to give you access.');
  if (section && mode === 'edit' && !canEdit(access, section)) throw new Error('You have view-only access to this section. Ask the main admin for edit access.');
  return { db, user, access };
}

/** Only the main admin (owner) — e.g. managing sub-admins or the database setup page. */
export async function requireOwner() {
  const admin = await requireAdmin();
  if (admin.access.role !== 'owner') throw new Error('Only the main admin can do this.');
  return admin;
}

/** For admin pages: signed out -> login; no access -> dashboard with a notice. */
export async function requirePageAccess(section: AdminSection | AdminSection[] | 'owner', next = '/admin') {
  let admin;
  try { admin = await requireAdmin(); } catch { redirect('/admin/login?next=' + encodeURIComponent(next)); }
  const ok = section === 'owner' ? admin.access.role === 'owner' : canAccess(admin.access, section);
  if (!ok) redirect('/admin?denied=1');
  return admin;
}
