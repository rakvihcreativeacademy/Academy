'use client';
import { useId, useState, useTransition, type FormEvent } from 'react';
import { Eye, KeyRound, Pencil, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import { useAdminConfirm } from '@/components/AdminConfirm';
import { ADMIN_SECTIONS, isViewOnly, type AdminSection } from '@/lib/admin-access';
import { createSubAdmin, removeSubAdmin, resetSubAdminPassword, updateSubAdminAccess } from '@/actions/team';
import styles from './TeamManager.module.css';

export type SubAdmin = { id: string; name: string; email: string; permissions: AdminSection[]; edit: AdminSection[]; createdAt: string };
type Level = 'none' | 'view' | 'edit';
type AccessMap = Partial<Record<AdminSection, Level>>;
const toMap = (view: AdminSection[], edit: AdminSection[]): AccessMap => Object.fromEntries(view.map(k => [k, edit.includes(k) ? 'edit' : 'view']));
const fromMap = (m: AccessMap) => ({ view: (Object.keys(m) as AdminSection[]).filter(k => m[k] && m[k] !== 'none'), edit: (Object.keys(m) as AdminSection[]).filter(k => m[k] === 'edit') });
type Notice = { kind: 'ok' | 'error'; text: string } | null;

function SectionPicker({ value, onChange }: { value: AccessMap; onChange: (v: AccessMap) => void; name?: string }) {
  const uid = useId();
  const set = (k: AdminSection, l: Level) => onChange({ ...value, [k]: l });
  return (
    <div className={styles.levels} role="group" aria-label="Access for each section">
      <div className={styles.bulk}>
        <span>Select all:</span>
        <button type="button" onClick={() => onChange(Object.fromEntries(ADMIN_SECTIONS.map(x => [x.key, 'view'])))}><Eye size={13} /> View all</button>
        <button type="button" onClick={() => onChange(Object.fromEntries(ADMIN_SECTIONS.map(x => [x.key, isViewOnly(x.key) ? 'view' : 'edit'])))}><Pencil size={13} /> Edit all</button>
        <button type="button" className={styles.bulkClear} onClick={() => onChange({})}>Clear</button>
      </div>
      <div className={styles.levelsHead}><span>Section</span><span>View only</span><span>Edit</span></div>
      {ADMIN_SECTIONS.map(s => {
        const cur = value[s.key] ?? 'none';
        return (
          <div key={s.key} className={`${styles.levelRow} ${cur !== 'none' ? styles.on : ''}`}>
            <span><b>{s.label}</b><small>{s.hint}</small></span>
            {(['view', 'edit'] as const).map(l => l === 'edit' && isViewOnly(s.key) ? <span key={l} className={styles.lvlNa} title="Numbers only, nothing to edit">—</span> : (
              <label key={l} className={`${styles.lvl} ${cur === l ? styles[`lvl_${l}`] : ''}`} title={cur === l ? 'Click again to remove access' : l === 'view' ? 'Can open and read, cannot change anything' : 'Can view and make changes'}>
                <input type="checkbox" name={`${uid}-${s.key}-${l}`} checked={cur === l} onChange={() => set(s.key, cur === l ? 'none' : l)} />
                {l === 'view' ? <><Eye size={13} /> View</> : <><Pencil size={13} /> Edit</>}
              </label>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function SubAdminCard({ admin, onNotice }: { admin: SubAdmin; onNotice: (n: Notice) => void }) {
  const confirmAction = useAdminConfirm();
  const [perms, setPerms] = useState<AccessMap>(() => toMap(admin.permissions, admin.edit));
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pending, start] = useTransition();
  const now = fromMap(perms);
  const dirty = now.view.slice().sort().join() !== admin.permissions.slice().sort().join() || now.edit.slice().sort().join() !== admin.edit.slice().sort().join();
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => { const r = await fn(); onNotice(r.ok ? { kind: 'ok', text: r.message ?? 'Saved.' } : { kind: 'error', text: r.error ?? 'Failed.' }); });

  return (
    <article className={styles.card}>
      <header>
        <span className={styles.avatar}>{admin.name.slice(0, 1).toUpperCase()}</span>
        <div><h3>{admin.name}</h3><p>{admin.email}</p></div>
        <span className={styles.badge}>Sub-admin</span>
      </header>
      <SectionPicker value={perms} onChange={setPerms} />
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={!dirty || pending} onClick={async () => {
          const ok = await confirmAction({
            title: 'Save access changes?',
            message: `Are you sure you want to update section permissions for ${admin.name}?`,
            confirmLabel: 'Yes, Save Access',
            tone: 'primary',
          });
          if (ok) run(() => updateSubAdminAccess(admin.id, now.view, now.edit));
        }}>
          <ShieldCheck size={16} /> Save access
        </button>
        <button type="button" className={styles.ghost} disabled={pending} onClick={() => setShowPw(v => !v)}><KeyRound size={16} /> Reset password</button>
        <button type="button" className={styles.danger} disabled={pending}
          onClick={async () => {
            const ok = await confirmAction({
              title: 'Remove sub-admin?',
              message: `Are you sure you want to remove ${admin.name}? Their admin login will be permanently deleted.`,
              confirmLabel: 'Yes, Remove',
              tone: 'danger',
            });
            if (ok) run(() => removeSubAdmin(admin.id));
          }}>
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
  const [perms, setPerms] = useState<AccessMap>({});
  const [notice, setNotice] = useState<Notice>(null);
  const [pending, start] = useTransition();

  const onCreate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    start(async () => {
      const r = await createSubAdmin({ name: String(f.get('name') ?? ''), email: String(f.get('email') ?? ''), password: String(f.get('password') ?? ''), ...(() => { const m = fromMap(perms); return { permissions: m.view, edit: m.edit }; })() });
      if (r.ok) { form.reset(); setPerms({}); setNotice({ kind: 'ok', text: r.message ?? 'Sub-admin added.' }); }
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
          <div className={styles.createHead}><h2><UserPlus size={20} /> Add a sub-admin</h2><button className={styles.primary} disabled={pending || setupNeeded}><UserPlus size={16} /> {pending ? 'Adding…' : 'Add sub-admin'}</button></div>
          <div className={styles.fields}>
            <label>Full name<input name="name" required maxLength={80} placeholder="e.g. Priya Sharma" autoComplete="off" /></label>
            <label>Email (their login)<input name="email" type="email" required maxLength={254} placeholder="name@example.com" autoComplete="off" /></label>
            <label>Password<input name="password" type="password" required minLength={10} maxLength={128} placeholder="At least 10 characters" autoComplete="new-password" /></label>
          </div>
          <p className={styles.label}>Access for each section</p>
          <SectionPicker value={perms} onChange={setPerms} />
          <p className={styles.small}>Share the email and password with them yourself. They sign in at /admin/login. <b>View only</b> sections open read-only; <b>Edit</b> lets them make changes.</p>
        </form>

        <section className={styles.list} aria-label="Sub-admins">
          <h2>Sub-admins <span>{subAdmins.length}</span></h2>
          {subAdmins.length === 0 ? <p className={styles.empty}>No sub-admins yet. Add one with the form.</p>
            : subAdmins.map(a => <SubAdminCard key={a.id + a.permissions.join() + '|' + a.edit.join()} admin={a} onNotice={setNotice} />)}
        </section>
      </div>
    </main>
  );
}
