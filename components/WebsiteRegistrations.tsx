'use client';
import { useMemo, useState } from 'react';
import { CalendarPlus, GraduationCap, Search, UserRound, Users } from 'lucide-react';
import styles from './WebsiteRegistrations.module.css';

export type Registrant = {
  id: string; name: string; email: string; phone: string;
  registeredAt: string; lastSignInAt: string | null; enrolled: boolean;
};

const fmt = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

/** Everyone who created a student account on the website (/register or the header popup). */
export default function WebsiteRegistrations({ people, error }: { people: Registrant[]; error?: string }) {
  const [q, setQ] = useState('');
  const [view, setView] = useState<'all' | 'week' | 'enrolled' | 'not'>('all');
  const weekAgo = Date.now() - 7 * 864e5;
  const counts = {
    all: people.length,
    week: people.filter(p => new Date(p.registeredAt).getTime() >= weekAgo).length,
    enrolled: people.filter(p => p.enrolled).length,
    not: people.filter(p => !p.enrolled).length,
  };
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return people.filter(p =>
      (view === 'all' || (view === 'week' ? new Date(p.registeredAt).getTime() >= weekAgo : view === 'enrolled' ? p.enrolled : !p.enrolled)) &&
      (!s || [p.name, p.email, p.phone].some(v => v.toLowerCase().includes(s))));
  }, [people, q, view, weekAgo]);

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
        <article><Users size={18} /><b>{counts.all}</b><span>Total registered</span></article>
        <article><CalendarPlus size={18} /><b>{counts.week}</b><span>Joined in the last 7 days</span></article>
        <article><GraduationCap size={18} /><b>{counts.enrolled}</b><span>Enrolled in a course</span></article>
        <article><UserRound size={18} /><b>{counts.not}</b><span>Not enrolled yet</span></article>
      </div>

      {error ? <p className={styles.error}>{error}</p> : (
        <div className={styles.panel}>
          <div className={styles.tools}>
            <label className={styles.search}><Search size={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, email or phone" /></label>
            <div className={styles.filter} role="group" aria-label="Filter registrations">
              {([['all', 'All'], ['week', 'This week'], ['enrolled', 'Enrolled'], ['not', 'Not enrolled']] as const).map(([k, label]) => (
                <button key={k} type="button" aria-pressed={view === k} className={view === k ? styles.on : undefined} onClick={() => setView(k)}>{label}<b>{counts[k]}</b></button>
              ))}
            </div>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>Student</th><th>Phone</th><th>Registered</th><th>Last sign-in</th><th>Status</th></tr></thead>
              <tbody>
                {shown.map(p => (
                  <tr key={p.id}>
                    <td><span className={styles.av}>{(p.name || p.email).slice(0, 1).toUpperCase()}</span><span><b>{p.name || '—'}</b><small>{p.email}</small></span></td>
                    <td>{p.phone ? <a href={`tel:${p.phone.replace(/\s/g, '')}`}>{p.phone}</a> : '—'}</td>
                    <td>{fmt(p.registeredAt)}</td>
                    <td>{fmt(p.lastSignInAt)}</td>
                    <td><span className={p.enrolled ? styles.yes : styles.no}>{p.enrolled ? 'Enrolled' : 'Registered'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {shown.length === 0 && <p className={styles.empty}>{people.length ? 'No one matches this filter.' : 'No one has registered on the website yet.'}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
