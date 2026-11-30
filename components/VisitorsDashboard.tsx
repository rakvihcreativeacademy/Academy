'use client';
import { useEffect, useState } from 'react';
import { Activity, CalendarDays, Eye, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { getSiteStats, type SiteStats } from '@/actions/analytics';
import styles from './VisitorsDashboard.module.css';

const n = (v: number) => v.toLocaleString('en-IN');
const dayLabel = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const weekday = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' });

function Change({ now, before, label }: { now: number; before: number; label: string }) {
  if (!before) return <small className={styles.flat}>{label}</small>;
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct >= 0;
  return <small className={up ? styles.up : styles.down}>{up ? <TrendingUp size={13} /> : <TrendingDown size={13} />} {up ? '+' : ''}{pct}% {label}</small>;
}

export default function VisitorsDashboard({ initial, initialError }: { initial: SiteStats | null; initialError: string }) {
  const [s, setS] = useState(initial);
  const [error, setError] = useState(initialError);
  const [updated, setUpdated] = useState(() => new Date());
  const [table, setTable] = useState(false);

  useEffect(() => {
    const t = window.setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      const r = await getSiteStats();
      if (r.ok) { setS(r.stats); setError(''); setUpdated(new Date()); } else setError(r.error);
    }, 30000);
    return () => clearInterval(t);
  }, []);

  const daily = s?.daily ?? [];
  const max = Math.max(1, ...daily.map(d => d.visitors));
  const ticks = [max, Math.round(max / 2), 0];

  return (
    <main className={styles.page}>
      <header className={styles.head}>
        <div>
          <p className={styles.eyebrow}>WORKSPACE / VISITORS</p>
          <h1>Website visitors</h1>
          <p>Live and recent visitors to the public website. Admin pages aren&rsquo;t counted. Updates every 30 seconds.</p>
        </div>
        <span className={styles.updated}><i /> Updated {updated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
      </header>

      {error && <p className={styles.error}>{error}</p>}

      {s && <>
        <div className={styles.tiles}>
          <article className={styles.live}>
            <span className={styles.tLabel}><Activity size={16} /> On the site now</span>
            <b>{n(s.active_now)}</b>
            <small className={styles.flat}>active in the last 2 minutes</small>
          </article>
          <article>
            <span className={styles.tLabel}><Users size={16} /> Visitors today</span>
            <b>{n(s.today)}</b>
            <Change now={s.today} before={s.yesterday} label={`vs yesterday (${n(s.yesterday)})`} />
          </article>
          <article>
            <span className={styles.tLabel}><CalendarDays size={16} /> Last 7 days</span>
            <b>{n(s.week)}</b>
            <Change now={s.week} before={s.prev_week} label="vs previous 7 days" />
          </article>
          <article>
            <span className={styles.tLabel}><Eye size={16} /> Page views</span>
            <b>{n(s.views_today)}</b>
            <small className={styles.flat}>today · {n(s.views_week)} in 7 days · {n(s.month)} visitors in 30 days</small>
          </article>
        </div>

        <div className={styles.grid}>
          <section className={styles.panel} aria-labelledby="daily-title">
            <header className={styles.panelHead}>
              <div><h2 id="daily-title">Visitors per day</h2><p>Last 14 days · unique visitors</p></div>
              <button type="button" className={styles.toggle} onClick={() => setTable(t => !t)} aria-pressed={table}>{table ? 'Show chart' : 'Show table'}</button>
            </header>
            {table ? (
              <table className={styles.table}>
                <thead><tr><th>Day</th><th>Visitors</th><th>Page views</th></tr></thead>
                <tbody>{[...daily].reverse().map(d => <tr key={d.day}><td>{weekday(d.day)}, {dayLabel(d.day)}</td><td>{n(d.visitors)}</td><td>{n(d.views)}</td></tr>)}</tbody>
              </table>
            ) : (
              <div className={styles.chart} role="img" aria-label={`Visitors per day, last 14 days. Today ${s.today}.`}>
                <div className={styles.axis}>{ticks.map((t, i) => <span key={i}>{n(t)}</span>)}</div>
                <div className={styles.plot}>
                  <div className={styles.gridLines}><i /><i /><i /></div>
                  <div className={styles.bars}>
                    {daily.map((d, i) => {
                      const last = i === daily.length - 1;
                      return (
                        <div key={d.day} className={styles.col} tabIndex={0}>
                          <span className={styles.tip}><b>{weekday(d.day)}, {dayLabel(d.day)}</b>{n(d.visitors)} visitors · {n(d.views)} views</span>
                          <span className={`${styles.bar} ${last ? styles.today : ''}`} style={{ height: `${(d.visitors / max) * 100}%` }} />
                          {last && d.visitors > 0 && <em className={styles.val} style={{ bottom: `calc(${(d.visitors / max) * 100}% + 4px)` }}>{n(d.visitors)}</em>}
                        </div>
                      );
                    })}
                  </div>
                  <div className={styles.xLabels}>{daily.map((d, i) => <span key={d.day}>{i % 2 === 1 || i === daily.length - 1 ? (i === daily.length - 1 ? 'Today' : dayLabel(d.day)) : ''}</span>)}</div>
                </div>
              </div>
            )}
          </section>

          <div className={styles.side}>
            <section className={styles.panel} aria-labelledby="live-title">
              <header className={styles.panelHead}><div><h2 id="live-title">Being viewed right now</h2><p>Pages open in the last 2 minutes</p></div></header>
              {s.active_pages.length ? <ul className={styles.list}>{s.active_pages.map(p => <li key={p.path}><span>{p.path === '/' ? 'Home' : p.path}</span><b>{n(p.visitors)}</b></li>)}</ul>
                : <p className={styles.empty}>No one on the site right now.</p>}
            </section>
            <section className={styles.panel} aria-labelledby="top-title">
              <header className={styles.panelHead}><div><h2 id="top-title">Top pages</h2><p>Last 7 days · views</p></div></header>
              {s.top_pages.length ? <ul className={styles.list}>{s.top_pages.map(p => <li key={p.path}><span>{p.path === '/' ? 'Home' : p.path}</span><b>{n(p.views)}</b></li>)}</ul>
                : <p className={styles.empty}>No page views yet.</p>}
            </section>
          </div>
        </div>
      </>}
    </main>
  );
}
