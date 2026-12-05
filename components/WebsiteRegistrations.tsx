'use client';
import { useMemo, useState, useTransition } from 'react';
import { CalendarPlus, GraduationCap, Search, Trash2, UserRound, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminConfirm } from '@/components/AdminConfirm';
import { deleteWebsiteRegistrants } from '@/actions/students';
import styles from './WebsiteRegistrations.module.css';

export type Registrant = {
  id: string;
  name: string;
  email: string;
  phone: string;
  registeredAt: string;
  lastSignInAt: string | null;
  enrolled: boolean;
};

const fmt = (d: string | null) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

/** Everyone who created a student account on the website (/register or the header popup). */
export default function WebsiteRegistrations({
  people: initialPeople,
  error,
  canDelete = false,
}: {
  people: Registrant[];
  error?: string;
  canDelete?: boolean;
}) {
  const confirmAction = useAdminConfirm();
  const [people, setPeople] = useState<Registrant[]>(initialPeople);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [q, setQ] = useState('');
  const [view, setView] = useState<'all' | 'week' | 'enrolled' | 'not'>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const weekAgo = Date.now() - 7 * 864e5;
  const counts = {
    all: people.length,
    week: people.filter(p => new Date(p.registeredAt).getTime() >= weekAgo).length,
    enrolled: people.filter(p => p.enrolled).length,
    not: people.filter(p => !p.enrolled).length,
  };

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return people.filter(
      p =>
        (view === 'all' ||
          (view === 'week'
            ? new Date(p.registeredAt).getTime() >= weekAgo
            : view === 'enrolled'
              ? p.enrolled
              : !p.enrolled)) &&
        (!s || [p.name, p.email, p.phone].some(v => v.toLowerCase().includes(s))),
    );
  }, [people, q, view, weekAgo]);

  const allShownSelected = shown.length > 0 && shown.every(p => selected.has(p.id));

  const toggleOne = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllShown = () => {
    setSelected(prev => {
      const next = new Set(prev);
      if (allShownSelected) {
        for (const p of shown) next.delete(p.id);
      } else {
        for (const p of shown) next.add(p.id);
      }
      return next;
    });
  };

  const handleDelete = async (ids: string[], label: string) => {
    if (!canDelete || ids.length === 0) return;
    const ok = await confirmAction({
      title: 'Delete website registration?',
      message: `Are you sure you want to permanently delete ${label}? This removes their login account and cannot be undone.`,
      confirmLabel: 'Yes, Delete',
      tone: 'danger',
    });
    if (!ok) return;

    setDeletingId(ids.length === 1 ? ids[0] : '__bulk__');
    start(async () => {
      const res = await deleteWebsiteRegistrants(ids);
      setDeletingId(null);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const removed = new Set(res.deletedIds);
      setPeople(prev => prev.filter(p => !removed.has(p.id)));
      setSelected(prev => {
        const next = new Set(prev);
        for (const id of removed) next.delete(id);
        return next;
      });
      toast.success(
        res.deletedIds.length === 1
          ? 'Website registration deleted.'
          : `${res.deletedIds.length} website registrations deleted.`,
      );
      if (res.failedCount > 0) {
        toast.error(`${res.failedCount} account(s) could not be deleted.`);
      }
    });
  };

  return (
    <section className={styles.wrap} aria-labelledby="regs-title">
      <header className={styles.head}>
        <div>
          <p className={styles.eyebrow}>WEBSITE REGISTRATIONS</p>
          <h2 id="regs-title">Registered on the website</h2>
          <p>Everyone who created a student account on the website. Course enrolments are listed further down.</p>
        </div>
      </header>

      <div className={styles.stats}>
        <article>
          <Users size={18} />
          <b>{counts.all}</b>
          <span>Total registered</span>
        </article>
        <article>
          <CalendarPlus size={18} />
          <b>{counts.week}</b>
          <span>Joined in the last 7 days</span>
        </article>
        <article>
          <GraduationCap size={18} />
          <b>{counts.enrolled}</b>
          <span>Enrolled in a course</span>
        </article>
        <article>
          <UserRound size={18} />
          <b>{counts.not}</b>
          <span>Not enrolled yet</span>
        </article>
      </div>

      {error ? (
        <p className={styles.error}>{error}</p>
      ) : (
        <div className={styles.panel}>
          <div className={styles.tools}>
            <label className={styles.search}>
              <Search size={16} />
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search name, email or phone"
              />
            </label>
            <div className={styles.filter} role="group" aria-label="Filter registrations">
              {(
                [
                  ['all', 'All'],
                  ['week', 'This week'],
                  ['enrolled', 'Enrolled'],
                  ['not', 'Not enrolled'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={view === k}
                  className={view === k ? styles.on : undefined}
                  onClick={() => setView(k)}
                >
                  {label}
                  <b>{counts[k]}</b>
                </button>
              ))}
            </div>
            {canDelete && selected.size > 0 && (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  handleDelete(
                    Array.from(selected),
                    `${selected.size} selected ${selected.size === 1 ? 'account' : 'accounts'}`,
                  )
                }
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  minHeight: 36,
                  padding: '0 14px',
                  borderRadius: 10,
                  border: '1px solid rgba(248, 113, 113, .55)',
                  background: 'rgba(239, 68, 68, .16)',
                  color: '#fca5a5',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: pending ? 'default' : 'pointer',
                  marginLeft: 'auto',
                }}
              >
                <Trash2 size={14} />
                {deletingId === '__bulk__' ? 'Deleting…' : `Delete selected (${selected.size})`}
              </button>
            )}
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {canDelete && (
                    <th style={{ width: 38 }}>
                      <input
                        type="checkbox"
                        aria-label="Select all visible registrations"
                        checked={allShownSelected}
                        disabled={shown.length === 0 || pending}
                        onChange={toggleAllShown}
                      />
                    </th>
                  )}
                  <th>Student</th>
                  <th>Phone</th>
                  <th>Registered</th>
                  <th>Last sign-in</th>
                  <th>Status</th>
                  {canDelete && <th style={{ textAlign: 'right' }}>Action</th>}
                </tr>
              </thead>
              <tbody>
                {shown.map(p => (
                  <tr key={p.id}>
                    {canDelete && (
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.name || p.email}`}
                          checked={selected.has(p.id)}
                          disabled={pending}
                          onChange={() => toggleOne(p.id)}
                        />
                      </td>
                    )}
                    <td>
                      <span className={styles.av}>{(p.name || p.email).slice(0, 1).toUpperCase()}</span>
                      <span>
                        <b>{p.name || '—'}</b>
                        <small>{p.email}</small>
                      </span>
                    </td>
                    <td>{p.phone ? <a href={`tel:${p.phone.replace(/\s/g, '')}`}>{p.phone}</a> : '—'}</td>
                    <td>{fmt(p.registeredAt)}</td>
                    <td>{fmt(p.lastSignInAt)}</td>
                    <td>
                      <span className={p.enrolled ? styles.yes : styles.no}>
                        {p.enrolled ? 'Enrolled' : 'Registered'}
                      </span>
                    </td>
                    {canDelete && (
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          disabled={pending}
                          title={`Delete ${p.name || p.email}`}
                          aria-label={`Delete ${p.name || p.email}`}
                          onClick={() => handleDelete([p.id], p.name || p.email)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '6px 10px',
                            borderRadius: 8,
                            border: '1px solid rgba(248, 113, 113, .38)',
                            background: 'rgba(239, 68, 68, .1)',
                            color: '#fca5a5',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: pending ? 'default' : 'pointer',
                          }}
                        >
                          <Trash2 size={13} />
                          {deletingId === p.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {shown.length === 0 && (
              <p className={styles.empty}>
                {people.length ? 'No one matches this filter.' : 'No one has registered on the website yet.'}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
