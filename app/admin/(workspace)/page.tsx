import Link from '@/components/SiteLink';
import {ArrowUpRight,GraduationCap,Mic,Clapperboard,FolderOpen,Briefcase,Inbox,CheckCircle2,FileText} from 'lucide-react';
import DashboardRail from '@/components/DashboardRail';
import {requireAdmin} from '@/lib/cms/server';
import {defaultContent} from '@/lib/cms/defaults';
import {pageKeys,type ContentRecord} from '@/lib/cms/schema';
export const metadata={title:'Dashboard'};
const pages=[{key:'courses',title:'Courses',description:'Programmes, photos, curriculum, fees and batches.',icon:GraduationCap},{key:'podcast-studio',title:'Podcast Studio',description:'Studio photos, facilities, audiences and services.',icon:Mic},{key:'production',title:'Production',description:'Services, portfolio images and your production process.',icon:Clapperboard},{key:'projects',title:'Student Work',description:'Showcase page content, student projects and approvals.',icon:FolderOpen},{key:'careers',title:'Careers',description:'Career paths, opportunities and application links.',icon:Briefcase}] as const;
export default async function AdminDashboard({searchParams}:{searchParams:Promise<{denied?:string}>}){
 const {denied}=await searchParams;
 const {db,access}=await requireAdmin();
 const [enquiries,projects,content,latest]=await Promise.all([db.from('enquiries').select('id',{count:'exact',head:true}),db.from('projects').select('id',{count:'exact',head:true}).eq('status','published'),db.rpc('admin_content'),db.from('enquiries').select('id,name,interest,type,created_at').order('created_at',{ascending:false}).limit(4)]);
 const records=(content.data??[]) as ContentRecord[];
/** Podcast Studio, Production and Student Work are hidden from the admin for now. */
const HIDDEN=['podcast-studio','production','projects'];
const shownPages=pages.filter(p=>!HIDDEN.includes(p.key));const visible=records.filter(r=>!HIDDEN.includes(r.key));const published=visible.filter(r=>r.published).length;
 const pending=visible.filter(r=>!r.published||JSON.stringify(r.draft)!==JSON.stringify(r.published)).length;
 return <main className="admin-overview">
  {denied&&<p className="adm-denied" role="alert">You don&rsquo;t have access to that section. Ask the main admin to give you access.</p>}
  {access.role==='sub_admin'&&!denied&&<p className="adm-role-note">You&rsquo;re signed in as a sub-admin. The sidebar shows the sections you can open.</p>}
 <header className="overview-heading"><div><span className="overview-breadcrumb">WORKSPACE / OVERVIEW</span><h1>Dashboard</h1><p>A clear view of your academy, content and conversations.</p></div><Link className="overview-primary" href="/admin/projects/new">Add student work <ArrowUpRight size={16}/></Link></header>
 {(enquiries.error||projects.error||content.error)&&<div className="notice">Database setup needs attention. <Link href="/admin/setup">Complete setup →</Link></div>}
 <div className="overview-stats">{[{title:'Total enquiries',value:enquiries.count??'—',icon:Inbox,note:'Admissions, studio & production'},{title:'Published projects',value:projects.count??'—',icon:FolderOpen,note:'Visible in the student showcase'},{title:'Published pages',value:`${published} / ${shownPages.length}`,icon:CheckCircle2,note:'Managed from your workspace'},{title:'Unpublished drafts',value:pending,icon:FileText,note:'Saved changes ready for review'}].map(m=><article key={m.title}><div><span>{m.title}</span><m.icon size={17}/></div><strong>{m.value}</strong><p>{m.note}</p></article>)}</div>
 <div className="overview-columns"><section className="overview-content-panel"><header><div><h2>Website content</h2><p>Everything your audience sees, organised in one place.</p></div><span className="overview-count">{shownPages.length} pages</span></header><div className="overview-table-labels"><span>PAGE</span><span>STATUS</span><span>ITEMS</span><span/></div><div className="overview-content-rows">{shownPages.map(page=>{const record=records.find(r=>r.key===page.key);const doc=record?.draft??defaultContent[page.key];const count=doc.sections.reduce((n,s)=>n+s.items.length,0);const changed=record?.published&&JSON.stringify(record.draft)!==JSON.stringify(record.published);return <Link className="overview-content-row" key={page.key} href={'/admin/content?page='+page.key}><div className="overview-page-info"><span className="overview-page-thumb">{doc.banner.image?<img src={doc.banner.image} alt=""/>:<page.icon size={22}/>}</span><span><strong>{page.title}</strong><small>{page.description}</small></span></div><span className={'overview-status'+(record?.published&&!changed?' live':'')}><i/>{changed?'Draft changes':record?.published?'Published':record?'Draft':'Not published'}</span><span className="overview-item-count">{count}</span><span className="overview-edit">Edit <ArrowUpRight size={15}/></span></Link>;})}</div><footer><CheckCircle2 size={14}/><span>Changes go live only when you publish a page.</span></footer></section>
 <DashboardRail pages={shownPages.map(page=>{const record=records.find(r=>r.key===page.key);const changed=record?.published&&JSON.stringify(record.draft)!==JSON.stringify(record.published);return {key:page.key,title:page.title,state:changed?'changed':record?.published?'live':record?'draft':'empty'} as const;})} enquiries={latest.data??[]} enquiriesFailed={!!latest.error}/></div>
 <div className="overview-bottom-note"><span className="overview-live-dot"/>Your changes are saved securely in your RAKVIH Digital workspace.</div>
 </main>;
}
