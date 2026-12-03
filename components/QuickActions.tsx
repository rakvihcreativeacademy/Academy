import { BellRing, Briefcase, CreditCard, GraduationCap, Inbox, Mic, PlaySquare, Users, type LucideIcon } from 'lucide-react';
import { canAccess, canEdit, type AdminAccess, type AdminSection } from '@/lib/admin-access';
import styles from './QuickActions.module.css';

type Action = { label: string; hint: string; href: string; icon: LucideIcon; section?: AdminSection; edit?: boolean; owner?: boolean };
const ACTIONS: Action[] = [
  { label: 'Courses', hint: 'Fees, status & content', href: '/admin/content?page=courses', icon: GraduationCap, section: 'courses' },
  { label: 'Notify Requests', hint: 'People waiting for a course', href: '/admin/notify-requests', icon: BellRing, section: 'courses' },
  { label: 'Course Registrations', hint: 'Approve pending seats', href: '/admin/course-registrations', icon: CreditCard, section: 'registrations' },
  { label: 'Website Registrations', hint: 'Who signed up', href: '/admin/students', icon: Users, section: 'students' },
  { label: 'Video Feeds', hint: 'Videos on the website', href: '/admin/video-feeds', icon: PlaySquare, section: 'video-feeds' },
  { label: 'Podcast Bookings', hint: 'Confirm studio slots', href: '/admin/podcast-bookings', icon: Mic, section: 'podcast-studio' },
  { label: 'Career Enquiries', hint: 'Careers form messages', href: '/admin/career-enquiries', icon: Briefcase, section: 'careers' },
  { label: 'Enquiries', hint: 'Reply to new messages', href: '/admin/enquiries', icon: Inbox, section: 'enquiries' },
];

/** Shortcut tiles on the dashboard, limited to what the signed-in admin can use. */
export default function QuickActions({ access }: { access: AdminAccess }) {
  const items = ACTIONS.filter(a => a.owner ? access.role === 'owner' : !a.section || (a.edit ? canEdit(access, a.section) : canAccess(access, a.section)));
  return (
    <aside className={styles.wrap} aria-labelledby="qa-title">
      <h2 id="qa-title">Quick actions</h2>
      <div className={styles.grid}>
        {items.map(a => (
          <a key={a.label} href={a.href} className={styles.tile}>
            <span className={styles.ico}><a.icon size={18} /></span>
            <span><b>{a.label}</b><small>{a.hint}</small></span>
          </a>
        ))}
      </div>
    </aside>
  );
}
