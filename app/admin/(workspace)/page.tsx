import Link from '@/components/SiteLink';
import QuickActions from '@/components/QuickActions';
import DashboardReport from '@/components/DashboardReport';
import {requireAdmin} from '@/lib/cms/server';
import {canAccess} from '@/lib/admin-access';
export const metadata={title:'Dashboard'};
export default async function AdminDashboard({searchParams}:{searchParams:Promise<{denied?:string}>}){
 const {denied}=await searchParams;
 const {db,access}=await requireAdmin();
 const showReport=canAccess(access,'dashboard');
 const {error}=await db.from('enquiries').select('id',{count:'exact',head:true});
 return <main className="admin-overview">
  {denied&&<p className="adm-denied" role="alert">You don&rsquo;t have access to that section. Ask the main admin to give you access.</p>}
  {access.role==='sub_admin'&&!denied&&<p className="adm-role-note">You&rsquo;re signed in as a sub-admin. The sidebar shows the sections you can open.</p>}
 <header className="overview-heading"><div><span className="overview-breadcrumb">WORKSPACE / OVERVIEW</span><h1>Dashboard</h1><p>A clear view of your academy, content and conversations.</p></div></header>
 {error&&access.role==='owner'&&<div className="notice">Database setup needs attention. <Link href="/admin/setup">Complete setup →</Link></div>}
 {showReport?<DashboardReport db={db} access={access} />:<p className="adm-role-note">The dashboard report isn&rsquo;t part of your access. Use the quick actions or the sidebar to open your sections.</p>}
 <div className="overview-columns"><QuickActions access={access} /></div>
 <div className="overview-bottom-note"><span className="overview-live-dot"/>Your changes are saved securely in your RAKVIH Digital workspace.</div>
 </main>;
}
