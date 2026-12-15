/** Courses that can be bought online. Each has a row in course_offerings (fee, labels, on/off switches). */
export const PAYABLE_COURSE_SLUGS = ['video-editing', 'advanced-video-editing'] as const;
export type PayableCourseSlug = (typeof PAYABLE_COURSE_SLUGS)[number];

export type CourseOffering = {
  slug: PayableCourseSlug;
  title: string;
  price_inr: number;
  /** Full price (MRP), shown crossed out next to price_inr with the % off. Empty = no discount shown. */
  mrp_inr?: number | null;
  currency: 'INR';
  batch_label: string;
  duration_label: string;
  is_live: boolean;
  enrollments_enabled: boolean;
  updated_at?: string;
};

export type CoursePayment = {
  id: string;
  course_slug: string;
  course_title: string;
  student_name: string;
  student_email: string;
  student_phone: string;
  learning_mode: string | null;
  date_of_birth: string | null;
  gender: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  aadhaar_number: string | null;
  aadhaar_doc_path: string | null;
  aadhaar_doc_name: string | null;
  education: string | null;
  occupation: string | null;
  experience_level: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  goals: string | null;
  amount_paise: number;
  currency: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  payment_utr?: string | null;
  payment_method?: string | null;
  payment_proof_path?: string | null;
  payment_proof_name?: string | null;
  status: 'created' | 'paid' | 'failed' | 'refunded';
  approval_status: 'pending' | 'approved' | 'rejected';
  student_user_id: string | null;
  approved_at: string | null;
  notes: string | null;
  paid_at: string | null;
  created_at: string;
  /** full = whole fee, reservation = ₹500 seat hold, balance = rest of the fee after a reservation. Missing before 021 runs. */
  payment_kind?: PaymentKind | null;
  reservation_id?: string | null;
  credit_paise?: number | null;
};

export type PaymentKind = 'full' | 'reservation' | 'balance';

/** Choices shared by the website enrollment form and the admin cash entry form. */
export const GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];
export const OCCUPATIONS = ['Student', 'Working Professional', 'Freelancer', 'Content Creator', 'Business Owner', 'Other'];
export const EXPERIENCE_LEVELS = ['Complete Beginner', 'Some Basic Editing', 'Intermediate', 'Advanced'];

/** Paid to hold a seat; taken off the course fee when the student pays the rest. */
export const RESERVATION_INR = 500;

export const PAYMENT_KIND_LABEL: Record<PaymentKind, string> = {
  full: 'Full fee',
  reservation: 'Seat reservation',
  balance: 'Balance after reservation',
};

/** "Cash", "Razorpay", "UPI" … for an admin list. */
export function paymentMethodLabel(method: string | null | undefined) {
  if (method === 'cash') return 'Cash';
  if (method === 'razorpay') return 'Razorpay';
  if (method === 'upi_qr') return 'UPI';
  return method || '—';
}

export const DEFAULT_VIDEO_EDITING_OFFERING: CourseOffering = {
  slug: 'video-editing',
  title: 'Professional Video Editing',
  price_inr: 15000,
  mrp_inr: 30000,
  currency: 'INR',
  batch_label: 'Next batch enrolling now',
  duration_label: '45-Days Training Program · Live project training with trainer assistance',
  is_live: true,
  enrollments_enabled: true,
};

/** Used until supabase/020_advanced_video_editing.sql has run: stays off so nobody reaches a checkout the database would reject. */
export const DEFAULT_ADVANCED_EDITING_OFFERING: CourseOffering = {
  slug: 'advanced-video-editing',
  title: 'Advanced Professional Video Editing',
  price_inr: 60000,
  mrp_inr: 120000,
  currency: 'INR',
  batch_label: 'Admissions open',
  duration_label: '60-day advanced program',
  is_live: false,
  enrollments_enabled: false,
};

export const DEFAULT_OFFERINGS: Record<PayableCourseSlug, CourseOffering> = {
  'video-editing': DEFAULT_VIDEO_EDITING_OFFERING,
  'advanced-video-editing': DEFAULT_ADVANCED_EDITING_OFFERING,
};

/** Turns a course_offerings row into a CourseOffering, filling gaps from the defaults. */
export function toCourseOffering(slug: PayableCourseSlug, row: Record<string, unknown> | null | undefined): CourseOffering {
  const d = DEFAULT_OFFERINGS[slug];
  if (!row) return d;
  return {
    slug,
    title: (row.title as string) || d.title,
    price_inr: Number(row.price_inr) || d.price_inr,
    // Before supabase/020_advanced_video_editing.sql runs the column is missing: fall back to the default MRP.
    mrp_inr: 'mrp_inr' in row ? Number(row.mrp_inr) || null : d.mrp_inr,
    currency: 'INR',
    batch_label: (row.batch_label as string) || d.batch_label,
    duration_label: (row.duration_label as string) || d.duration_label,
    is_live: Boolean(row.is_live),
    enrollments_enabled: Boolean(row.enrollments_enabled),
    updated_at: row.updated_at as string | undefined,
  };
}

/** Whole-number % off the MRP, or 0 when there is no real discount. */
export function discountPercent(o: Pick<CourseOffering, 'price_inr' | 'mrp_inr'>) {
  const mrp = Number(o.mrp_inr) || 0;
  return mrp > o.price_inr ? Math.round((1 - o.price_inr / mrp) * 100) : 0;
}

export function formatInr(amountInr: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amountInr);
}

export function formatAadhaar(raw: string | null | undefined) {
  if (!raw) return '—';
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 12) return raw;
  return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
}
