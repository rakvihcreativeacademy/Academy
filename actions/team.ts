"use server";
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireOwner } from '@/lib/cms/server';
import { createServiceClient } from '@/lib/supabase/service';
import { SECTION_KEYS, isViewOnly, type AdminSection } from '@/lib/admin-access';

type Result = { ok: true; message?: string } | { ok: false; error: string };

const sections = z.array(z.enum(SECTION_KEYS as [AdminSection, ...AdminSection[]])).max(SECTION_KEYS.length);
const createSchema = z.object({
  name: z.string().trim().min(2, 'Enter the sub-admin’s name.').max(80),
  email: z.email('Enter a valid email address.').max(254).transform(v => v.toLowerCase()),
  password: z.string().min(10, 'Password must be at least 10 characters.').max(128),
  permissions: sections.min(1, 'Choose at least one section they can open.'),
  edit: sections.default([]),
});

function fail(e: unknown): Result {
  if (e instanceof z.ZodError) return { ok: false, error: e.issues[0]?.message ?? 'Check the form.' };
  return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong.' };
}

/** Owner creates a new sub-admin login with the chosen sections. */
export async function createSubAdmin(input: { name: string; email: string; password: string; permissions: string[]; edit?: string[] }): Promise<Result> {
  try {
    const data = createSchema.parse(input);
    const { db, user: owner } = await requireOwner();
    const service = createServiceClient();

    const { data: created, error: createError } = await service.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.name, admin_role: 'sub_admin' },
    });
    if (createError || !created.user) {
      const exists = /already|registered|exists/i.test(createError?.message ?? '');
      return { ok: false, error: exists ? 'This email already has an account. Use a different email for the sub-admin.' : 'The login could not be created. Please try again.' };
    }

    // Insert with the owner's own session, so the database rules (owner only, role = sub_admin) apply.
    const { error } = await db.from('admins').insert({
      user_id: created.user.id,
      role: 'sub_admin',
      permissions: data.permissions,
      edit_permissions: data.edit.filter(k => data.permissions.includes(k) && !isViewOnly(k)),
      display_name: data.name,
      email: data.email,
      created_by: owner.id,
    });
    if (error) {
      await service.auth.admin.deleteUser(created.user.id); // don't leave an orphan login behind
      return { ok: false, error: 'Access could not be saved. Have supabase/008_sub_admins.sql and 015_access_levels.sql been run?' };
    }
    revalidatePath('/admin/team');
    return { ok: true, message: `${data.name} can now sign in at /admin/login.` };
  } catch (e) { return fail(e); }
}

/** Owner changes which sections a sub-admin can open. */
export async function updateSubAdminAccess(userId: string, permissions: string[], edit: string[] = []): Promise<Result> {
  try {
    const id = z.uuid().parse(userId);
    const perms = sections.parse(permissions);
    const editPerms = sections.parse(edit).filter(k => perms.includes(k) && !isViewOnly(k));
    const { db } = await requireOwner();
    const { data, error } = await db.from('admins')
      .update({ permissions: perms, edit_permissions: editPerms, updated_at: new Date().toISOString() })
      .eq('user_id', id).eq('role', 'sub_admin').select('user_id');
    if (error || !data?.length) return { ok: false, error: 'Access could not be updated. Has supabase/015_access_levels.sql been run?' };
    revalidatePath('/admin/team');
    return { ok: true, message: 'Access updated.' };
  } catch (e) { return fail(e); }
}

/** Owner sets a new password for a sub-admin. */
export async function resetSubAdminPassword(userId: string, password: string): Promise<Result> {
  try {
    const id = z.uuid().parse(userId);
    const pw = z.string().min(10, 'Password must be at least 10 characters.').max(128).parse(password);
    const { db } = await requireOwner();
    const { data: row } = await db.from('admins').select('role').eq('user_id', id).maybeSingle();
    if (row?.role !== 'sub_admin') return { ok: false, error: 'Sub-admin not found.' };
    const { error } = await createServiceClient().auth.admin.updateUserById(id, { password: pw });
    if (error) return { ok: false, error: 'Password could not be changed.' };
    return { ok: true, message: 'Password changed. Share it with them securely.' };
  } catch (e) { return fail(e); }
}

/** Owner removes a sub-admin: access is revoked and their login is deleted. */
export async function removeSubAdmin(userId: string): Promise<Result> {
  try {
    const id = z.uuid().parse(userId);
    const { db } = await requireOwner();
    const { data, error } = await db.from('admins').delete().eq('user_id', id).eq('role', 'sub_admin').select('user_id');
    if (error || !data?.length) return { ok: false, error: 'Sub-admin could not be removed.' };
    await createServiceClient().auth.admin.deleteUser(id);
    revalidatePath('/admin/team');
    return { ok: true, message: 'Sub-admin removed.' };
  } catch (e) { return fail(e); }
}
