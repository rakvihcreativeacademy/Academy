import CareerEnquiries, { type CareerEnquiry } from '@/components/CareerEnquiries';
import { requirePageAccess } from '@/lib/cms/server';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Career enquiries' };

export default async function CareerEnquiriesPage() {
  const { db } = await requirePageAccess('careers', '/admin/career-enquiries');
  const { data, error } = await db.from('career_enquiries').select('*').order('created_at', { ascending: false }).limit(2000);
  return <CareerEnquiries rows={(data ?? []) as CareerEnquiry[]} setupNeeded={Boolean(error)} />;
}
