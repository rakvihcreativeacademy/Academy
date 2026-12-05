'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/cms/server';
import { createServiceClient } from '@/lib/supabase/service';

const idsSchema = z.array(z.string().uuid('Invalid user ID')).min(1).max(200);

type DeleteResult =
  | { ok: true; deletedIds: string[]; failedCount: number }
  | { ok: false; error: string };

/**
 * Permanently deletes one or more student website registration accounts from Supabase Auth.
 * Protected against deleting any admin/sub-admin account or the currently signed-in user.
 */
export async function deleteWebsiteRegistrants(rawIds: string[]): Promise<DeleteResult> {
  const parsed = idsSchema.safeParse(rawIds);
  if (!parsed.success) {
    return { ok: false, error: 'Please select at least one valid account to delete.' };
  }

  try {
    const { user } = await requireAdmin('students', 'edit');
    const service = createServiceClient();

    // Never allow deleting any admin / sub-admin account or yourself.
    const { data: admins, error: adminErr } = await service.from('admins').select('user_id');
    if (adminErr) {
      return { ok: false, error: 'Could not verify admin accounts before deleting.' };
    }
    const protectedIds = new Set<string>((admins ?? []).map(a => a.user_id as string));
    protectedIds.add(user.id);

    const targets = parsed.data.filter(id => !protectedIds.has(id));
    if (targets.length === 0) {
      return { ok: false, error: 'Admin accounts cannot be deleted from Website Registrations.' };
    }

    const deletedIds: string[] = [];
    let failedCount = 0;

    for (const id of targets) {
      const { error } = await service.auth.admin.deleteUser(id);
      if (error) {
        failedCount++;
      } else {
        deletedIds.push(id);
      }
    }

    revalidatePath('/admin/students');
    revalidatePath('/admin');

    if (deletedIds.length === 0) {
      return { ok: false, error: 'Could not delete the selected account(s). Check SUPABASE_SERVICE_ROLE_KEY.' };
    }

    return { ok: true, deletedIds, failedCount };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not delete account(s).' };
  }
}
