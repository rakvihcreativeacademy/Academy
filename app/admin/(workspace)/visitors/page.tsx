import { redirect } from 'next/navigation';
import VisitorsDashboard from '@/components/VisitorsDashboard';
import { getSiteStats } from '@/actions/analytics';
import { requireAdmin } from '@/lib/cms/server';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Visitors' };

/** Any signed-in admin can see visitor numbers. */
export default async function VisitorsPage() {
  let signedIn = true;
  try { await requireAdmin(); } catch { signedIn = false; }
  if (!signedIn) redirect('/admin/login?next=/admin/visitors');
  const r = await getSiteStats();
  return <VisitorsDashboard initial={r.ok ? r.stats : null} initialError={r.ok ? '' : r.error} />;
}
