'use client';
import { useReadOnly } from '@/components/AdminReadOnly';
import { useAdminConfirm } from '@/components/AdminConfirm';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import Link from '@/components/SiteLink';
import { saveContent } from '@/actions/content';
import { Field, ImageField } from '@/components/CmsFields';
import CourseManager from '@/components/CourseManager';
import { defaultContent } from '@/lib/cms/defaults';
import { pageKeys, type PageKey, type PageContent, type ContentRecord, type CourseStatus } from '@/lib/cms/schema';
const names:Record<PageKey,string>={courses:'Courses','podcast-studio':'Podcast Studio',production:'Production',projects:'Student Work',careers:'Careers'};
const emptyItem={slug:'',title:'New item',description:'',image:'',details:[] as string[],href:'',status:'upcoming' as CourseStatus,enabled:true};
export default function ContentEditor({records,connected,initialPage='courses',embedded=false}:{records:ContentRecord[];connected:boolean;initialPage?:PageKey;embedded?:boolean}) {
  const ro = useReadOnly();
  const confirmAction = useAdminConfirm();
  const [key,setKey]=useState<PageKey>(initialPage);
  const [drafts,setDrafts]=useState<Record<PageKey,PageContent>>(()=>Object.fromEntries(pageKeys.map(k=>[k,records.find(r=>r.key===k)?.draft??defaultContent[k]])) as Record<PageKey,PageContent>);
  const [revisions,setRevisions]=useState(()=>Object.fromEntries(pageKeys.map(k=>[k,records.find(r=>r.key===k)?.revision??0])));
  const [dirty,setDirty]=useState<Partial<Record<PageKey,boolean>>>({});
  const [busy,setBusy]=useState(false);
  const [uploadCount,setUploadCount]=useState(0);
  const onUploadBusy=(value:boolean)=>setUploadCount(count=>Math.max(0,count+(value?1:-1)));
  const [status,setStatus]=useState('');
  const doc=drafts[key];
  useEffect(()=>{if(!Object.values(dirty).some(Boolean))return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
  function change(fn:(d:PageContent)=>void){setDrafts(prev=>{const next=structuredClone(prev);fn(next[key]);return next;});setDirty(d=>({...d,[key]:true}));setStatus('Unsaved changes');}
  async function save(publish:boolean){const ok=await confirmAction({title:publish?`Publish ${names[key]} changes?`:'Save draft?',message:publish?`Are you sure you want to publish your edits on ${names[key]} to the live website?`:`Save your current ${names[key]} draft?`,confirmLabel:publish?'Yes, Publish':'Yes, Save Draft',tone:'primary'});if(!ok)return;setBusy(true);try{const r=await saveContent(key,doc,revisions[key],publish);if(!r.ok){toast.error(r.error);return;}setRevisions(v=>({...v,[key]:r.revision}));setDirty(d=>({...d,[key]:false}));setStatus(publish?'Published to the website':'Saved — website unchanged');toast.success(publish?'Page published':'Draft saved');}catch{toast.error('The connection was interrupted. Reload to check the saved draft before retrying.');}finally{setBusy(false);}}


  return <div className={embedded?"cms-layout cms-embedded":"cms-layout"}>{!embedded&&<aside className="cms-sidebar"><p className="v-eyebrow">WEBSITE MANAGER</p><h1>Make it<br /><em>your own.</em></h1><nav aria-label="Content pages">{pageKeys.map(k=><button key={k} type="button" className={key===k?'active':''} onClick={()=>{setKey(k);setStatus('');}}>{names[k]}{dirty[k]?' •':''}</button>)}</nav><Link href="/admin">← Enquiries & projects</Link><Link href="/admin/projects/new">+ Add student work</Link><p>Drafts stay private. Publish when your page is ready.</p></aside>}<div className="cms-editor"><header className="cms-toolbar"><div><span className="v-eyebrow">WEBSITE CONTENT</span><h1>{names[key]}</h1><p role="status">{uploadCount?'Uploading image…':status||'Make your changes, then publish them to the website.'}</p></div><div><Link href={'/'+key} target="_blank" rel="noopener noreferrer">View page ↗</Link><button className="button" disabled={ro||busy||uploadCount>0||!connected} onClick={()=>save(true)}>{busy?'Saving…':'Publish page'}</button></div></header>{!connected&&<p className="notice">Setup preview: add credentials to .env.local and run supabase/SETUP_ALL.sql to enable saving and uploads. You can explore the editor now.</p>}
    {key === 'courses' ? <>
      <CourseManager doc={doc} change={change} readOnly={ro || busy} connected={connected} onUploadBusy={onUploadBusy} />
      {dirty[key] && <div className="cms-unsaved"><span style={{color:"#fff",WebkitTextFillColor:"#fff",opacity:1}}><i />You have unpublished changes</span><div><button type="button" className="button" disabled={ro||busy||uploadCount>0||!connected} onClick={()=>save(true)}>{busy?'Publishing…':'Publish to website'}</button></div></div>}
    </> : <fieldset disabled={ro || busy}>
    {doc.sections.map((section,si)=><details className="cms-block" key={key+'-'+si} open={si===0}><summary>{String(si+2).padStart(2,'0')} — {section.title||'Content section'}</summary><div className="cms-fields">{(['eyebrow','title','description'] as const).map(f=><Field key={f} label={f} value={section[f]} multiline={f==='description'} onChange={v=>change(d=>{d.sections[si][f]=v;})}/>)}<div className="cms-inline-actions"><button type="button" disabled={si===0} onClick={()=>change(d=>{[d.sections[si-1],d.sections[si]]=[d.sections[si],d.sections[si-1]];})}>Move section up</button><button type="button" onClick={async()=>{if(await confirmAction({title:'Remove section?',message:'Are you sure you want to remove this section from the draft? Publish to apply this change.',confirmLabel:'Yes, Remove',tone:'danger'}))change(d=>{d.sections.splice(si,1);});}}>Remove section</button></div>
    {section.items.map((item,ii)=>{
      return <details className="cms-item" key={key+'-'+si+'-'+ii}><summary>{item.image&&<img src={item.image} alt=""/>}<span>{ii+1}. {item.title||'Untitled item'}</span></summary><div className="cms-fields"><Field label="Anchor / slug (lowercase letters, numbers, hyphens)" value={item.slug??''} onChange={v=>change(d=>{d.sections[si].items[ii].slug=v;})}/><Field label="Title" value={item.title} onChange={v=>change(d=>{d.sections[si].items[ii].title=v;})}/><Field label="Description" multiline value={item.description} onChange={v=>change(d=>{d.sections[si].items[ii].description=v;})}/><Field label="Details / modules (one per line)" multiline value={item.details.join('\n')} onChange={v=>change(d=>{d.sections[si].items[ii].details=v.split('\n');})}/><Field label="Link (local path, #anchor or HTTPS)" value={item.href} onChange={v=>change(d=>{d.sections[si].items[ii].href=v;})}/><ImageField onBusy={onUploadBusy} value={item.image} disabled={!connected} onChange={v=>change(d=>{d.sections[si].items[ii].image=v;})}/><div className="cms-inline-actions"><button type="button" disabled={ii===0} onClick={()=>change(d=>{const list=d.sections[si].items;[list[ii-1],list[ii]]=[list[ii],list[ii-1]];})}>Move up</button><button type="button" onClick={async()=>{if(await confirmAction({title:'Remove item?',message:'Are you sure you want to remove this item from the draft?',confirmLabel:'Yes, Remove',tone:'danger'}))change(d=>{d.sections[si].items.splice(ii,1);});}}>Remove item</button></div></div></details>;
    })}<button type="button" className="button secondary" onClick={()=>change(d=>{d.sections[si].items.push(structuredClone(emptyItem));})}>+ Add {key==='careers'?'career opportunity':key==='podcast-studio'?'studio item':key==='production'?'production service':'showcase item'}</button></div></details>)}
    <button type="button" className="button secondary" onClick={()=>change(d=>{d.sections.push({eyebrow:'',title:'New section',description:'',items:[]});})}>+ Add section</button>
    </fieldset>}</div></div>;
}
