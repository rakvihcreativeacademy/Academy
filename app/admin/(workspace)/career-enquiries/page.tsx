import CareerEnquiries, { type CareerEnquiry } from '@/components/CareerEnquiries';
import { ReadOnlyProvider } from '@/components/AdminReadOnly';
import { canEdit } from '@/lib/admin-access';
import { requirePageAccess } from '@/lib/cms/server';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Career enquiries' };

export default async function CareerEnquiriesPage() {
  const { db, access } = await requirePageAccess('careers', '/admin/career-enquiries');
  const { data, error } = await db.from('career_enquiries').select('*').order('created_at', { ascending: false }).limit(2000);
  return <ReadOnlyProvider readOnly={!canEdit(access, 'careers')}><CareerEnquiries rows={(data ?? []) as CareerEnquiry[]} setupNeeded={Boolean(error)} /></ReadOnlyProvider>;
}
