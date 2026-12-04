import NotifyRequests, { type NotifyRequest } from '@/components/NotifyRequests';
import { ReadOnlyProvider } from '@/components/AdminReadOnly';
import { canEdit } from '@/lib/admin-access';
import { requirePageAccess } from '@/lib/cms/server';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notify requests' };

export default async function NotifyRequestsPage() {
  const { db, access } = await requirePageAccess('notify-requests', '/admin/notify-requests');
  const { data, error } = await db.from('course_notify_requests').select('*').order('created_at', { ascending: false }).limit(5000);
  return <ReadOnlyProvider readOnly={!canEdit(access, 'notify-requests')}><NotifyRequests rows={(data ?? []) as NotifyRequest[]} setupNeeded={Boolean(error)} /></ReadOnlyProvider>;
}
