'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { uploadContentImage } from '@/actions/content';

export function Field({label,value,onChange,multiline=false}:{label:string;value:string;onChange:(v:string)=>void;multiline?:boolean}) {return <label>{label}{multiline?<textarea rows={3} value={value} onChange={e=>onChange(e.target.value)} />:<input value={value} onChange={e=>onChange(e.target.value)} />}</label>;}
export function ImageField({value,onChange,disabled,onBusy}:{value:string;onChange:(v:string)=>void;disabled:boolean;onBusy?:(busy:boolean)=>void}) {
  const [busy,setBusy]=useState(false);
  return <div className="cms-image-field"><Field label="Image path or HTTPS URL" value={value} onChange={onChange}/>{value&&<img src={value} alt="Selected content preview" />}<label className="cms-upload">{busy?'Uploading…':'Upload JPG, PNG or WEBP · max 5 MB'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled||busy} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>5242880||!['image/jpeg','image/png','image/webp'].includes(file.type)){toast.error('Use JPG, PNG or WEBP up to 5 MB.');return;}setBusy(true);onBusy?.(true);try{const f=new FormData();f.set('file',file);const r=await uploadContentImage(f);if(r.ok)onChange(r.url);else toast.error(r.error);}catch{toast.error('Upload failed. Please retry.');}finally{setBusy(false);onBusy?.(false);e.target.value='';}}}/></label></div>;
}
