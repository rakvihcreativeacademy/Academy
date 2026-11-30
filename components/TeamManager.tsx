'use client';
import { useState, useTransition, type FormEvent } from 'react';
import { Check, KeyRound, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import { ADMIN_SECTIONS, type AdminSection } from '@/lib/admin-access';
import { createSubAdmin, removeSubAdmin, resetSubAdminPassword, updateSubAdminAccess } from '@/actions/team';
import styles from './TeamManager.module.css';

export type SubAdmin = { id: string; name: string; email: string; permissions: AdminSection[]; createdAt: string };
type Notice = { kind: 'ok' | 'error'; text: string } | null;

function SectionPicker({ value, onChange, name }: { value: AdminSection[]; onChange: (v: AdminSection[]) => void; name: string }) {
  const toggle = (k: AdminSection) => onChange(value.includes(k) ? value.filter(x => x !== k) : [...value, k]);
  return (
    <div className={styles.picker} role="group" aria-label="Sections they can open">
      {ADMIN_SECTIONS.map(s => {
        const on = value.includes(s.key);
        return (
          <label key={s.key} className={on ? styles.on : undefined}>
            <input type="checkbox" name={name} checked={on} onChange={() => toggle(s.key)} />
            <span className={styles.tick} aria-hidden="true">{on && <Check size={13} />}</span>
            <span><b>{s.label}</b><small>{s.hint}</small></span>
          </label>
        );
      })}
    </div>
  );
}

function SubAdminCard({ admin, onNotice }: { admin: SubAdmin; onNotice: (n: Notice) => void }) {
  const [perms, setPerms] = useState<AdminSection[]>(admin.permissions);
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pending, start] = useTransition();
  const dirty = perms.slice().sort().join() !== admin.permissions.slice().sort().join();
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => { const r = await fn(); onNotice(r.ok ? { kind: 'ok', text: r.message ?? 'Saved.' } : { kind: 'error', text: r.error ?? 'Failed.' }); });

  return (
    <article className={styles.card}>
      <header>
        <span className={styles.avatar}>{admin.name.slice(0, 1).toUpperCase()}</span>
        <div><h3>{admin.name}</h3><p>{admin.email}</p></div>
        <span className={styles.badge}>Sub-admin</span>
      </header>
      <SectionPicker value={perms} onChange={setPerms} name={`perm-${admin.id}`} />
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={!dirty || pending} onClick={() => run(() => updateSubAdminAccess(admin.id, perms))}>
          <ShieldCheck size={16} /> Save access
        </button>
        <button type="button" className={styles.ghost} disabled={pending} onClick={() => setShowPw(v => !v)}><KeyRound size={16} /> Reset password</button>
        <button type="button" className={styles.danger} disabled={pending}
          onClick={() => { if (confirm(`Remove ${admin.name}? Their login will be deleted.`)) run(() => removeSubAdmin(admin.id)); }}>
          <Trash2 size={16} /> Remove
        </button>
      </div>
      {showPw && (
        <div className={styles.pwRow}>
          <input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="New password (min 10 characters)" autoComplete="new-password" />
          <button type="button" className={styles.primary} disabled={pending || pw.length < 10}
            onClick={() => run(async () => { const r = await resetSubAdminPassword(admin.id, pw); if (r.ok) { setPw(''); setShowPw(false); } return r; })}>Set password</button>
        </div>
      )}
    </article>
  );
}

export default function TeamManager({ subAdmins, owners, setupNeeded }: { subAdmins: SubAdmin[]; owners: string[]; setupNeeded: boolean }) {
  const [perms, setPerms] = useState<AdminSection[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  const [pending, start] = useTransition();

  const onCreate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    start(async () => {
      const r = await createSubAdmin({ name: String(f.get('name') ?? ''), email: String(f.get('email') ?? ''), password: String(f.get('password') ?? ''), permissions: perms });
      if (r.ok) { form.reset(); setPerms([]); setNotice({ kind: 'ok', text: r.message ?? 'Sub-admin added.' }); }
      else setNotice({ kind: 'error', text: r.error });
    });
  };

  return (
    <main className={styles.page}>
      <header className={styles.head}>
        <div>
          <p className={styles.eyebrow}>WORKSPACE / TEAM &amp; ACCESS</p>
          <h1>Team &amp; access</h1>
          <p>Add sub-admins and choose exactly which sections each one can open. Only you, the main admin, can see this page. Sub-admins can&rsquo;t add people or change anyone&rsquo;s access.</p>
        </div>
        <div className={styles.owners}><Users size={16} /> Main admin: {owners.join(', ') || '—'}</div>
      </header>

      {setupNeeded && <p className={`${styles.notice} ${styles.error}`}>Run <code>supabase/008_sub_admins.sql</code> (also included in SETUP_ALL.sql) in the Supabase SQL editor, then reload this page.</p>}
      {notice && <p className={`${styles.notice} ${notice.kind === 'ok' ? styles.ok : styles.error}`} role="status">{notice.text}</p>}

      <div className={styles.grid}>
        <form className={styles.create} onSubmit={onCreate}>
          <h2><UserPlus size={20} /> Add a sub-admin</h2>
          <div className={styles.fields}>
            <label>Full name<input name="name" required maxLength={80} placeholder="e.g. Priya Sharma" autoComplete="off" /></label>
            <label>Email (their login)<input name="email" type="email" required maxLength={254} placeholder="name@example.com" autoComplete="off" /></label>
            <label>Password<input name="password" type="password" required minLength={10} maxLength={128} placeholder="At least 10 characters" autoComplete="new-password" /></label>
          </div>
          <p className={styles.label}>Sections they can open</p>
          <SectionPicker value={perms} onChange={setPerms} name="perm-new" />
          <button className={styles.primary} disabled={pending || setupNeeded}><UserPlus size={16} /> {pending ? 'Adding…' : 'Add sub-admin'}</button>
          <p className={styles.small}>Share the email and password with them yourself. They sign in at /admin/login and only see the sections you ticked.</p>
        </form>

        <section className={styles.list} aria-label="Sub-admins">
          <h2>Sub-admins <span>{subAdmins.length}</span></h2>
          {subAdmins.length === 0 ? <p className={styles.empty}>No sub-admins yet. Add one with the form.</p>
            : subAdmins.map(a => <SubAdminCard key={a.id + a.permissions.join()} admin={a} onNotice={setNotice} />)}
        </section>
      </div>
    </main>
  );
}
