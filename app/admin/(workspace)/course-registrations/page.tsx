import AdminPayments from '@/components/AdminPayments';
import { ReadOnlyProvider } from '@/components/AdminReadOnly';
import { canEdit } from '@/lib/admin-access';
import { requirePageAccess } from '@/lib/cms/server';
import { PAYABLE_COURSE_SLUGS, toCourseOffering, type CourseOffering, type CoursePayment } from '@/lib/payments';

export const metadata = { title: 'Course Registrations' };
export const dynamic = 'force-dynamic';

export default async function AdminPaymentsPage() {
  const { db, access } = await requirePageAccess('registrations', '/admin/course-registrations');
  const [offeringRes, paymentsRes] = await Promise.all([
    db.from('course_offerings').select('*').in('slug', [...PAYABLE_COURSE_SLUGS]),
    db.from('course_payments').select('*').order('created_at', { ascending: false }).limit(200),
  ]);

  const setupNeeded = Boolean(offeringRes.error || paymentsRes.error);
  const rows = offeringRes.data ?? [];
  const initialOfferings: CourseOffering[] = PAYABLE_COURSE_SLUGS.map(slug => toCourseOffering(slug, rows.find(r => r.slug === slug)));

  const initialPayments = (paymentsRes.data ?? []) as CoursePayment[];

  return (
    <ReadOnlyProvider readOnly={!canEdit(access, 'registrations')}>
    <AdminPayments
      initialOfferings={initialOfferings}
      initialPayments={initialPayments}
      setupNeeded={setupNeeded}
    />
    </ReadOnlyProvider>
  );
}
