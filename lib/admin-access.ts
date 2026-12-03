/** Admin sections a sub-admin can be given. Keys must match supabase/008_sub_admins.sql. */
export const ADMIN_SECTIONS = [
  { key: 'dashboard', label: 'Dashboard', hint: 'Today’s report: counts and charts for their sections' },
  { key: 'visitors', label: 'Visitors', hint: 'Live website traffic and page views' },
  { key: 'courses', label: 'Courses', hint: 'Courses page, curriculum and the course fee' },
  { key: 'registrations', label: 'Course Registrations', hint: 'Enrolments, payments and Aadhaar documents' },
  { key: 'students', label: 'Students', hint: 'Approved students and their details' },
  { key: 'video-feeds', label: 'Video Feeds', hint: 'Videos shown on the website' },
  { key: 'podcast-studio', label: 'Podcast Studio', hint: 'Podcast Studio page & bookings' },
  { key: 'production', label: 'Production', hint: 'Production page' },
  { key: 'student-work', label: 'Student Work', hint: 'Student projects and the showcase page' },
  { key: 'careers', label: 'Careers', hint: 'Careers page' },
  { key: 'enquiries', label: 'Enquiries', hint: 'Admission, studio and production enquiries' },
] as const;

export type AdminSection = typeof ADMIN_SECTIONS[number]['key'];
export type AdminRole = 'owner' | 'sub_admin';
/** permissions = sections they can open; edit = sections they can also change (subset). */
export type AdminAccess = { role: AdminRole; permissions: AdminSection[]; edit: AdminSection[] };

/** Sections that only show numbers: there is nothing to change, so they have no Edit level. */
export const VIEW_ONLY_SECTIONS: AdminSection[] = ['dashboard', 'visitors'];
export const isViewOnly = (k: AdminSection) => VIEW_ONLY_SECTIONS.includes(k);

export const SECTION_KEYS = ADMIN_SECTIONS.map(s => s.key) as AdminSection[];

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
