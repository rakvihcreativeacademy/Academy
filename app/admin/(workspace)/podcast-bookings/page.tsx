import PodcastBookings, { type PodcastBooking } from '@/components/PodcastBookings';
import { ReadOnlyProvider } from '@/components/AdminReadOnly';
import { canEdit } from '@/lib/admin-access';
import { requirePageAccess } from '@/lib/cms/server';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Podcast Bookings' };

export default async function PodcastBookingsPage() {
  const { db, access } = await requirePageAccess('podcast-studio', '/admin/podcast-bookings');
  const { data, error } = await db
    .from('podcast_bookings')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(2000);
  return <ReadOnlyProvider readOnly={!canEdit(access, 'podcast-studio')}><PodcastBookings rows={(data ?? []) as PodcastBooking[]} setupNeeded={Boolean(error)} /></ReadOnlyProvider>;
}
