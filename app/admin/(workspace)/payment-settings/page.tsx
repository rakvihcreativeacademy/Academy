import AdminPaymentSettings from '@/components/AdminPaymentSettings';
import { requirePageAccess } from '@/lib/cms/server';
import { getPaymentSettings } from '@/lib/payment-settings-server';

export const metadata = { title: 'QR & Bank Settings' };
export const dynamic = 'force-dynamic';

export default async function AdminPaymentSettingsPage() {
  await requirePageAccess(['registrations', 'podcast-studio'], '/admin/payment-settings');
  const { settings, setupNeeded } = await getPaymentSettings();

  return <AdminPaymentSettings initialSettings={settings} setupNeeded={setupNeeded} />;
}
