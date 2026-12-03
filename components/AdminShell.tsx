'use client';
import {useEffect,useRef,useState} from 'react';
import { LayoutDashboard, GraduationCap, Mic, Percent, Clapperboard, FolderOpen, Briefcase, Inbox, CreditCard, Users, PlaySquare, ExternalLink, LogOut, Menu, X, ShieldCheck, Activity, BellRing } from 'lucide-react';
import Link from '@/components/SiteLink';
import {adminSignOut} from '@/actions/auth';
import {canAccess,canEdit,isViewOnly,type AdminAccess,type AdminSection} from '@/lib/admin-access';
/** Podcast Studio, Production and Student Work are hidden from the sidebar for now (their pages still exist). */
const nav:{label:string;href:string;icon:typeof LayoutDashboard;section?:AdminSection|AdminSection[];owner?:boolean}[]=[
 {label:'Dashboard',href:'/admin',icon:LayoutDashboard},
 {label:'Visitors',href:'/admin/visitors',icon:Activity,section:'visitors'},
 {label:'Courses',href:'/admin/content?page=courses',icon:GraduationCap,section:'courses'},
 {label:'Notify Requests',href:'/admin/notify-requests',icon:BellRing,section:'courses'},
 {label:'Course Registrations',href:'/admin/course-registrations',icon:CreditCard,section:'registrations'},
 {label:'Website Registrations',href:'/admin/students',icon:Users,section:'students'},
 {label:'Video Feeds',href:'/admin/video-feeds',icon:PlaySquare,section:'video-feeds'},
 {label:'Podcast Bookings',href:'/admin/podcast-bookings',icon:Mic,section:'podcast-studio'},
 {label:'Podcast Offers',href:'/admin/podcast-offers',icon:Percent,section:'podcast-studio'},
 {label:'Career Enquiries',href:'/admin/career-enquiries',icon:Inbox,section:'careers'},
 {label:'Enquiries',href:'/admin/enquiries',icon:Inbox,section:'enquiries'},
 {label:'Team & access',href:'/admin/team',icon:ShieldCheck,owner:true},
];
export default function AdminShell({children,email,access}:{children:React.ReactNode;email:string;access:AdminAccess}){
 const items=nav.filter(i=>i.owner?access.role==='owner':!i.section||canAccess(access,i.section));
 const [open,setOpen]=useState(false);const [current,setCurrent]=useState('');const drawer=useRef<HTMLDialogElement>(null);const trigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{setCurrent(window.location.pathname+window.location.search);},[]);
 // No loading screen between tabs: the current page stays put and a thin progress line runs until the next one arrives.
 useEffect(()=>{const root=document.documentElement;root.classList.remove('adm-nav');
  const onClick=(e:MouseEvent)=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=(e.target as Element|null)?.closest('a');if(!a||a.target==='_blank'||a.hasAttribute('download'))return;const url=new URL(a.href,location.href);if(url.origin!==location.origin||(url.pathname===location.pathname&&url.search===location.search))return;root.classList.add('adm-nav');};
  const onShow=()=>root.classList.remove('adm-nav');
  document.addEventListener('click',onClick);window.addEventListener('pageshow',onShow);
  return()=>{document.removeEventListener('click',onClick);window.removeEventListener('pageshow',onShow);};},[]);
 useEffect(()=>{const dialog=drawer.current;if(!dialog)return;if(open&&!dialog.open)dialog.showModal();else if(!open&&dialog.open)dialog.close();},[open]);
 const navigation=<><Link href="/admin" className="workspace-brand"><img className="wb-logo" src="/brand/rakvih-digital-neon.png" alt="RAKVIH Digital" width={1600} height={533}/><span className="wb-name"><small>{access.role==='owner'?'Admin console':'Sub-admin'}</small></span></Link><p className="workspace-nav-label">YOUR WORKSPACE</p><nav aria-label="Admin navigation">{items.map(item=><Link key={item.href} href={item.href} aria-current={current===item.href?'page':undefined} className={current===item.href?'active':''}><item.icon size={18}/>{item.label}{item.section&&!(typeof item.section==='string'&&isViewOnly(item.section))&&!canEdit(access,item.section)&&<span className="wb-ro" title="View only">view</span>}</Link>)}</nav><div className="workspace-account"><Link href="/" target="_blank" rel="noopener noreferrer" className="wa-site"><span className="wa-dot" aria-hidden="true"/>View live website<ExternalLink size={14} className="wa-ext"/></Link><div className="wa-user"><span className="wa-avatar" aria-hidden="true">{(email||'A').charAt(0).toUpperCase()}</span><span className="wa-who"><b title={email}>{email||'Administrator'}</b><small>{access.role==='owner'?'Owner':'Sub-admin'}</small></span><form action={adminSignOut}><button className="wa-out" aria-label="Sign out" title="Sign out"><LogOut size={16}/></button></form></div></div></>;
 return <div className="workspace"><div className="adm-progress" aria-hidden="true"/><aside className="workspace-sidebar">{navigation}</aside><div className="workspace-mbar"><Link href="/admin" className="workspace-mlogo" aria-label="Admin dashboard"><img src="/brand/rakvih-digital-neon.png" alt="RAKVIH Digital" width={1439} height={360}/></Link><button ref={trigger} className="workspace-menu" aria-label="Open admin navigation" aria-expanded={open} onClick={()=>setOpen(true)}><Menu size={19}/><span>Admin menu</span></button></div><dialog ref={drawer} className="workspace-drawer" onCancel={()=>setOpen(false)} onClose={()=>{setOpen(false);trigger.current?.focus();}} onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}}><button className="workspace-menu-close" aria-label="Close admin navigation" onClick={()=>setOpen(false)}><X size={21}/></button>{navigation}</dialog><div className="workspace-content">{children}</div></div>;
}
