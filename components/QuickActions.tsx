import { Activity, CreditCard, GraduationCap, Inbox, Mic, PlaySquare, ShieldCheck, UserPlus, Users, type LucideIcon } from 'lucide-react';
import { canAccess, canEdit, type AdminAccess, type AdminSection } from '@/lib/admin-access';
import styles from './QuickActions.module.css';

type Action = { label: string; hint: string; href: string; icon: LucideIcon; section?: AdminSection; edit?: boolean; owner?: boolean };
const ACTIONS: Action[] = [
  { label: 'Edit courses', hint: 'Fees, status & content', href: '/admin/content?page=courses', icon: GraduationCap, section: 'courses', edit: true },
  { label: 'Review registrations', hint: 'Approve pending seats', href: '/admin/payments', icon: CreditCard, section: 'registrations' },
  { label: 'Podcast bookings', hint: 'Confirm studio slots', href: '/admin/podcast-bookings', icon: Mic, section: 'podcast-studio' },
  { label: 'Enquiries', hint: 'Reply to new messages', href: '/admin/enquiries', icon: Inbox, section: 'enquiries' },
  { label: 'Website registrations', hint: 'Who signed up', href: '/admin/students', icon: Users, section: 'students' },
  { label: 'Add a video', hint: 'Update video feeds', href: '/admin/video-feeds', icon: PlaySquare, section: 'video-feeds', edit: true },
  { label: 'Visitors', hint: 'Live traffic', href: '/admin/visitors', icon: Activity },
  { label: 'Add sub-admin', hint: 'Team & access', href: '/admin/team', icon: UserPlus, owner: true },
  { label: 'Database setup', hint: 'SQL & connection', href: '/admin/setup', icon: ShieldCheck, owner: true },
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
