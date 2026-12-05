import AdminNotifications from '@/components/AdminNotifications';
import { requireAdmin } from '@/lib/cms/server';
import { fetchAdminNotifications } from '@/lib/admin-notifications';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notifications' };

export default async function AdminNotificationsPage() {
  const { db, user, access } = await requireAdmin();
  const items = await fetchAdminNotifications(db, access, 60);

  return <AdminNotifications initialItems={items} adminEmail={user.email ?? ''} />;
}
