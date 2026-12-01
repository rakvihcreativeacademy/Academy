'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/cms/server';
import { createServiceClient } from '@/lib/supabase/service';

type Result = { ok: true } | { ok: false; error: string };

const PaymentSettingsSchema = z.object({
  account_holder: z.string().trim().min(2, 'Enter the account holder name.').max(200),
  account_number: z.string().trim().min(4, 'Enter a valid account number.').max(60),
  branch_ifsc: z.string().trim().min(4, 'Enter a valid IFSC code.').max(40),
  upi_id: z.string().trim().min(3, 'Enter a valid UPI ID.').max(120),
  upi_number: z.string().trim().min(6, 'Enter a valid UPI number.').max(40),
  branch_name: z.string().trim().min(2, 'Enter the branch name.').max(120),
  branch_address: z.string().trim().min(5, 'Enter the branch address.').max(600),
});

export async function savePaymentSettings(input: {
  account_holder: string;
  account_number: string;
  branch_ifsc: string;
  upi_id: string;
  upi_number: string;
  branch_name: string;
  branch_address: string;
}): Promise<Result> {
  const parsed = PaymentSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'Invalid payment account details.' };
  }

  try {
    const { db, user } = await requireAdmin(['registrations', 'podcast-studio']);
    const { error } = await db.from('payment_settings').upsert(
      {
        id: 'default',
        ...parsed.data,
        updated_by: user.id,
      },
      { onConflict: 'id' },
    );

    if (error) {
      return {
        ok: false,
        error: 'Could not save account details. Make sure supabase/014_upi_qr_payments.sql has been run.',
      };
    }

    revalidatePath('/admin/payment-settings');
    revalidatePath('/admin/payments');
    revalidatePath('/admissions');
    revalidatePath('/courses');
    revalidatePath('/podcast-studio');
    revalidatePath('/');
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong.' };
  }
}

export async function getPaymentProofSignedUrl(
  docPath: string,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!docPath || !docPath.startsWith('proofs/')) {
    return { ok: false, error: 'Invalid payment proof path.' };
  }
  try {
    await requireAdmin(['registrations', 'students', 'podcast-studio']);
    const service = createServiceClient();
    const { data, error } = await service.storage.from('payment-proofs').createSignedUrl(docPath, 300);
    if (error || !data?.signedUrl) {
      return { ok: false, error: 'Could not open payment proof.' };
    }
    return { ok: true, url: data.signedUrl };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Unable to generate secure payment proof link.' };
  }
}
