/** Active admin sidebar tabs a sub-admin can be given (all sidebar tabs except Team & access). */
export const ADMIN_SECTIONS = [
  { key: 'dashboard', label: 'Dashboard', hint: 'Today’s report: counts and charts for their sections' },
  { key: 'visitors', label: 'Visitors', hint: 'Live website traffic and page views' },
  { key: 'courses', label: 'Courses', hint: 'Courses page, curriculum and the course fee' },
  { key: 'notify-requests', label: 'Notify Requests', hint: 'Upcoming course notification sign-ups' },
  { key: 'registrations', label: 'Course Registrations', hint: 'Enrolments, payments and Aadhaar documents' },
  { key: 'students', label: 'Website Registrations', hint: 'Registered students and their account details' },
  { key: 'video-feeds', label: 'Video Feeds', hint: 'Videos shown on the website' },
  { key: 'podcast-studio', label: 'Podcast Bookings', hint: 'Podcast Studio slot bookings and payments' },
  { key: 'podcast-offers', label: 'Podcast Offers', hint: 'Podcast Studio package discounts and offers' },
  { key: 'careers', label: 'Career Enquiries', hint: 'Career enquiries and applications' },
  { key: 'enquiries', label: 'Enquiries', hint: 'Admission, studio and general enquiries' },
] as const;

/** Hidden legacy sections kept for backwards compatibility with older routes/rows. */
const LEGACY_SECTIONS = ['production', 'student-work'] as const;

export type ActiveAdminSection = typeof ADMIN_SECTIONS[number]['key'];
export type AdminSection = ActiveAdminSection | typeof LEGACY_SECTIONS[number];
export type AdminRole = 'owner' | 'sub_admin';
/** permissions = sections they can open; edit = sections they can also change (subset). */
export type AdminAccess = { role: AdminRole; permissions: AdminSection[]; edit: AdminSection[] };

/** Sections that only show numbers: there is nothing to change, so they have no Edit level. */
export const VIEW_ONLY_SECTIONS: AdminSection[] = ['dashboard', 'visitors'];
export const isViewOnly = (k: AdminSection) => VIEW_ONLY_SECTIONS.includes(k);

export const SECTION_KEYS = [
  ...ADMIN_SECTIONS.map(s => s.key),
  ...LEGACY_SECTIONS,
] as AdminSection[];

export function isSection(v: string): v is AdminSection {
  return (SECTION_KEYS as string[]).includes(v);
}

/** Website page key (site_content) -> admin section. */
export function sectionForContent(page: string): AdminSection | null {
  const key = page === 'projects' ? 'student-work' : page;
  return isSection(key) ? key : null;
}

export function canAccess(access: AdminAccess, section: AdminSection | AdminSection[]) {
  if (access.role === 'owner') return true;
  return (Array.isArray(section) ? section : [section]).some(s => access.permissions.includes(s));
}

/** Can change (save / approve / delete) in this section. */
export function canEdit(access: AdminAccess, section: AdminSection | AdminSection[]) {
  if (access.role === 'owner') return true;
  return (Array.isArray(section) ? section : [section]).some(s => access.edit.includes(s));
}
