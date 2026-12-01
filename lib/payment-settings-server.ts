import 'server-only';
import { configured } from '@/lib/supabase/config';
import { createPublicClient } from '@/lib/supabase/public';
import { createServiceClient } from '@/lib/supabase/service';
import { DEFAULT_PAYMENT_SETTINGS, type PaymentSettings } from '@/lib/payment-settings';

/** Fetch live QR scanner & bank/UPI payment details from Supabase (safe fallback before migration runs). */
export async function getPaymentSettings(): Promise<{ settings: PaymentSettings; setupNeeded: boolean }> {
  if (!configured) {
    return { settings: DEFAULT_PAYMENT_SETTINGS, setupNeeded: false };
  }
  try {
    const db = process.env.SUPABASE_SERVICE_ROLE_KEY ? createServiceClient() : createPublicClient();
    const { data, error } = await db
      .from('payment_settings')
      .select(
        'id, qr_image_url, qr_image_path, account_holder, account_number, branch_ifsc, upi_id, upi_number, branch_name, branch_address, updated_at',
      )
      .eq('id', 'default')
      .maybeSingle();

    if (error) {
      return { settings: DEFAULT_PAYMENT_SETTINGS, setupNeeded: true };
    }
    if (!data) {
      return { settings: DEFAULT_PAYMENT_SETTINGS, setupNeeded: false };
    }

    return {
      setupNeeded: false,
      settings: {
        id: 'default',
        qr_image_url: data.qr_image_url || null,
        qr_image_path: data.qr_image_path || null,
        account_holder: data.account_holder || DEFAULT_PAYMENT_SETTINGS.account_holder,
        account_number: data.account_number || DEFAULT_PAYMENT_SETTINGS.account_number,
        branch_ifsc: data.branch_ifsc || DEFAULT_PAYMENT_SETTINGS.branch_ifsc,
        upi_id: data.upi_id || DEFAULT_PAYMENT_SETTINGS.upi_id,
        upi_number: data.upi_number || DEFAULT_PAYMENT_SETTINGS.upi_number,
        branch_name: data.branch_name || DEFAULT_PAYMENT_SETTINGS.branch_name,
        branch_address: data.branch_address || DEFAULT_PAYMENT_SETTINGS.branch_address,
        updated_at: data.updated_at,
      },
    };
  } catch {
    return { settings: DEFAULT_PAYMENT_SETTINGS, setupNeeded: true };
  }
}
