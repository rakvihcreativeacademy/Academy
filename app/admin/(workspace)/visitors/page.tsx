import VisitorsDashboard from '@/components/VisitorsDashboard';
import { getSiteStats } from '@/actions/analytics';
import { requirePageAccess } from '@/lib/cms/server';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Visitors' };

/** Main admins, and sub-admins given "Visitors" access in Team & access. */
export default async function VisitorsPage() {
  await requirePageAccess('visitors', '/admin/visitors');
  const r = await getSiteStats();
  return <VisitorsDashboard initial={r.ok ? r.stats : null} initialError={r.ok ? '' : r.error} />;
}
