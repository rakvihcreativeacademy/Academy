import AdminPodcastOffers from '@/components/AdminPodcastOffers';
import { ReadOnlyProvider } from '@/components/AdminReadOnly';
import { canEdit } from '@/lib/admin-access';
import { requirePageAccess } from '@/lib/cms/server';
import { getPodcastDiscounts } from '@/lib/podcast-discounts-server';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Podcast Offers & Discounts' };

export default async function PodcastOffersPage() {
  const { access } = await requirePageAccess('podcast-studio', '/admin/podcast-offers');
  const { discounts, setupNeeded } = await getPodcastDiscounts();

  return (
    <ReadOnlyProvider readOnly={!canEdit(access, 'podcast-studio')}>
      <AdminPodcastOffers initialDiscounts={discounts} setupNeeded={setupNeeded} />
    </ReadOnlyProvider>
  );
}
