import 'server-only';
import { canAccess, type AdminAccess } from '@/lib/admin-access';
import type { createAdminClient } from '@/lib/supabase/admin-server';

type Db = Awaited<ReturnType<typeof createAdminClient>>;

export type NotificationKind =
  | 'course_payment'
  | 'course_admission'
  | 'podcast_payment'
  | 'podcast_booking'
  | 'admission_enquiry';

export type AdminNotification = {
  id: string;
  kind: NotificationKind;
  category: 'payment' | 'admission';
  title: string;
  subtitle: string;
  personName: string;
  phone: string | null;
  email: string | null;
  amountInr: number | null;
  reference: string | null;
  href: string;
  createdAt: string;
};

const formatInr = (amount: number) => '₹' + Math.round(amount).toLocaleString('en-IN');

/**
 * Fetches live admin notifications (payments received, course admissions, podcast bookings,
 * and admission enquiries) directly from existing Supabase tables — no extra migration required.
 */
export async function fetchAdminNotifications(
  db: Db,
  access: AdminAccess,
  limit = 60,
): Promise<AdminNotification[]> {
  const canCourse = canAccess(access, 'registrations');
  const canPodcast = canAccess(access, 'podcast-studio');
  const canEnquiries = canAccess(access, 'enquiries');

  const [courseRes, podcastRes, enquiryRes] = await Promise.all([
    canCourse
      ? db
          .from('course_payments')
          .select(
            'id, course_title, student_name, student_email, student_phone, amount_paise, status, razorpay_payment_id, paid_at, created_at',
          )
          .order('created_at', { ascending: false })
          .limit(40)
      : Promise.resolve({ data: null }),
    canPodcast
      ? db
          .from('podcast_bookings')
          .select(
            'id, package_name, package_price_inr, name, email, phone, preferred_date, amount_paise, payment_status, status, razorpay_payment_id, paid_at, created_at',
          )
          .order('created_at', { ascending: false })
          .limit(40)
      : Promise.resolve({ data: null }),
    canEnquiries
      ? db
          .from('enquiries')
          .select('id, name, email, phone, interest, type, status, created_at')
          .eq('type', 'admission')
          .order('created_at', { ascending: false })
          .limit(30)
      : Promise.resolve({ data: null }),
  ]);

  const items: AdminNotification[] = [];

  type CourseRow = {
    id: string;
    course_title: string;
    student_name: string;
    student_email: string | null;
    student_phone: string | null;
    amount_paise: number | null;
    status: string;
    razorpay_payment_id: string | null;
    paid_at: string | null;
    created_at: string;
  };

  for (const r of (courseRes.data ?? []) as CourseRow[]) {
    const amountInr = r.amount_paise ? Math.round(r.amount_paise / 100) : null;
    if (r.status === 'paid') {
      items.push({
        id: `cp_paid_${r.id}`,
        kind: 'course_payment',
        category: 'payment',
        title: 'Course Payment Received',
        subtitle: `${r.student_name} paid ${amountInr ? formatInr(amountInr) : 'course fee'} for ${r.course_title}`,
        personName: r.student_name,
        phone: r.student_phone,
        email: r.student_email,
        amountInr,
        reference: r.razorpay_payment_id,
        href: '/admin/course-registrations',
        createdAt: r.paid_at || r.created_at,
      });
    } else if (r.status !== 'failed' && r.status !== 'refunded') {
      items.push({
        id: `cp_adm_${r.id}`,
        kind: 'course_admission',
        category: 'admission',
        title: 'New Course Admission',
        subtitle: `${r.student_name} submitted registration for ${r.course_title} (payment pending)`,
        personName: r.student_name,
        phone: r.student_phone,
        email: r.student_email,
        amountInr,
        reference: null,
        href: '/admin/course-registrations',
        createdAt: r.created_at,
      });
    }
  }

  type PodcastRow = {
    id: string;
    package_name: string;
    package_price_inr: number;
    name: string;
    email: string | null;
    phone: string | null;
    preferred_date: string | null;
    amount_paise: number | null;
    payment_status: string | null;
    status: string;
    razorpay_payment_id: string | null;
    paid_at: string | null;
    created_at: string;
  };

  for (const r of (podcastRes.data ?? []) as PodcastRow[]) {
    const amountInr = r.amount_paise ? Math.round(r.amount_paise / 100) : r.package_price_inr;
    if (r.payment_status === 'paid') {
      items.push({
        id: `pb_paid_${r.id}`,
        kind: 'podcast_payment',
        category: 'payment',
        title: 'Podcast Payment Received',
        subtitle: `${r.name} paid ${formatInr(amountInr)} for ${r.package_name}${r.preferred_date ? ` (${r.preferred_date})` : ''}`,
        personName: r.name,
        phone: r.phone,
        email: r.email,
        amountInr,
        reference: r.razorpay_payment_id,
        href: '/admin/podcast-bookings',
        createdAt: r.paid_at || r.created_at,
      });
    } else if (r.status !== 'cancelled' && r.payment_status !== 'failed' && r.payment_status !== 'refunded') {
      items.push({
        id: `pb_new_${r.id}`,
        kind: 'podcast_booking',
        category: 'admission',
        title: 'New Podcast Booking',
        subtitle: `${r.name} requested ${r.package_name}${r.preferred_date ? ` on ${r.preferred_date}` : ''}`,
        personName: r.name,
        phone: r.phone,
        email: r.email,
        amountInr,
        reference: null,
        href: '/admin/podcast-bookings',
        createdAt: r.created_at,
      });
    }
  }

  type EnquiryRow = {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    interest: string;
    status: string;
    created_at: string;
  };

  for (const r of (enquiryRes.data ?? []) as EnquiryRow[]) {
    items.push({
      id: `enq_adm_${r.id}`,
      kind: 'admission_enquiry',
      category: 'admission',
      title: 'New Admission Enquiry',
      subtitle: `${r.name} enquired about ${r.interest}`,
      personName: r.name,
      phone: r.phone,
      email: r.email,
      amountInr: null,
      reference: null,
      href: '/admin/enquiries',
      createdAt: r.created_at,
    });
  }

  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return items.slice(0, limit);
}
