'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, BookOpen, Eye, EyeOff, GraduationCap, ImageOff, Layers, Pencil, Plus, Radio, Search, Trash2, X } from 'lucide-react';
import { Field, ImageField } from '@/components/CmsFields';
import { isCourseEnabled, resolveCourseStatus, type CourseStatus, type PageContent } from '@/lib/cms/schema';
import styles from './CourseManager.module.css';

type Filter = 'all' | 'live' | 'upcoming' | 'off';
type Props = {
  doc: PageContent;
  change: (fn: (d: PageContent) => void) => void;
  readOnly: boolean;
  connected: boolean;
  onUploadBusy: (busy: boolean) => void;
};
const emptyCourse = { slug: '', title: 'New course', description: '', image: '', details: [] as string[], href: '', status: 'upcoming' as CourseStatus, enabled: true };
const slugify = (t: string) => t.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);

/** Admin → Courses: cards for every course, quick Live / Upcoming / On-Off controls, and a side panel to edit details. */
export default function CourseManager({ doc, change, readOnly, connected, onUploadBusy }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<{ si: number; ii: number } | null>(null);
  // a new course lives here until "Add course" is pressed in the panel, so just opening the form changes nothing
  const [draft, setDraft] = useState<typeof emptyCourse | null>(null);
  const panel = useRef<HTMLDialogElement>(null);

  const all = doc.sections.flatMap((sec, si) => sec.items.map((item, ii) => ({ si, ii, item, status: resolveCourseStatus(item), on: isCourseEnabled(item) })));
  const counts = { all: all.length, live: all.filter(c => c.on && c.status === 'live').length, upcoming: all.filter(c => c.on && c.status === 'upcoming').length, off: all.filter(c => !c.on).length };
  const term = q.trim().toLowerCase();
  const shown = all.filter(c => (filter === 'all' || (filter === 'off' ? !c.on : c.on && c.status === filter)) && (!term || `${c.item.title} ${c.item.description}`.toLowerCase().includes(term)));

  const cur = editing ? doc.sections[editing.si]?.items[editing.ii] : draft ?? undefined;
  const closePanel = () => { setEditing(null); setDraft(null); };
  useEffect(() => { const d = panel.current; if (!d) return; if (cur && !d.open) d.showModal(); else if (!cur && d.open) d.close(); }, [cur]);

  const set = (si: number, ii: number, patch: Partial<typeof emptyCourse>) => change(d => { Object.assign(d.sections[si].items[ii], patch); });
  /** Panel edits: straight into the page for an existing course, into the unsaved draft for a new one. */
  const upd = (patch: Partial<typeof emptyCourse>) => { if (editing) set(editing.si, editing.ii, patch); else setDraft(d => d && { ...d, ...patch }); };
  const addCourse = () => { setEditing(null); setDraft({ ...structuredClone(emptyCourse), title: '' }); };
  const confirmAdd = () => {
    if (!draft) return;
    if (!draft.title.trim()) { alert('Please enter a course title.'); return; }
    const item = { ...draft, title: draft.title.trim(), details: draft.details.filter(x => x.trim()), slug: draft.slug || slugify(draft.title) };
    change(d => { if (!d.sections.length) d.sections.push({ eyebrow: '', title: 'Our courses', description: '', items: [] }); d.sections[d.sections.length - 1].items.push(item); });
    setDraft(null);
  };
  const move = (dir: -1 | 1) => {
    if (!editing) return;
    const { si, ii } = editing; const to = ii + dir;
    if (to < 0 || to >= doc.sections[si].items.length) return;
    change(d => { const list = d.sections[si].items; [list[ii], list[to]] = [list[to], list[ii]]; });
    setEditing({ si, ii: to });
  };
  const remove = () => {
    if (!editing || !cur || !confirm(`Remove "${cur.title || 'this course'}" ? It disappears from the website after you publish.`)) return;
    const { si, ii } = editing; setEditing(null);
    change(d => { d.sections[si].items.splice(ii, 1); });
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.stats}>
        <article><GraduationCap size={18} /><b>{counts.all}</b><span>Total courses</span></article>
        <article className={styles.statLive}><Radio size={18} /><b>{counts.live}</b><span>Live · open for admission</span></article>
        <article><Layers size={18} /><b>{counts.upcoming}</b><span>Upcoming · coming soon</span></article>
        <article><EyeOff size={18} /><b>{counts.off}</b><span>Hidden from website</span></article>
      </div>

      <div className={styles.toolbar}>
        <label className={styles.search}><Search size={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search courses" /></label>
        <div className={styles.filter} role="group" aria-label="Filter courses">
          {(['all', 'live', 'upcoming', 'off'] as const).map(k => (
            <button key={k} type="button" aria-pressed={filter === k} className={filter === k ? styles.on : undefined} onClick={() => setFilter(k)}>
              {k === 'all' ? 'All' : k === 'live' ? 'Live' : k === 'upcoming' ? 'Upcoming' : 'Hidden'}<b>{counts[k]}</b>
            </button>
          ))}
        </div>
        <div className={styles.toolBtns}>
          <button type="button" className={styles.primary} onClick={addCourse} disabled={readOnly}><Plus size={15} /> Add course</button>
        </div>
      </div>


      <div className={styles.grid}>
        {shown.map(({ si, ii, item, status, on }) => (
          <article key={`${si}-${ii}`} className={`${styles.card} ${!on ? styles.cardOff : status === 'live' ? styles.cardLive : ''}`}>
            <button type="button" className={styles.cover} onClick={() => setEditing({ si, ii })} aria-label={`Edit ${item.title}`}>
              {item.image ? <img src={item.image} alt="" loading="lazy" /> : <span className={styles.noImg}><ImageOff size={22} /> No image</span>}
              <span className={`${styles.chip} ${!on ? styles.chipOff : status === 'live' ? styles.chipLive : styles.chipSoon}`}>
                {!on ? 'Hidden' : status === 'live' ? <><i /> Live</> : 'Upcoming'}
              </span>
            </button>
            <div className={styles.body}>
              <h3>{item.title || 'Untitled course'}</h3>
              <p>{item.description || 'No description yet.'}</p>
              <span className={styles.meta}><BookOpen size={13} /> {item.details.filter(Boolean).length} topics</span>
            </div>
            <div className={styles.controls}>
              <div className={styles.seg} role="group" aria-label={`Status for ${item.title}`}>
                <button type="button" disabled={readOnly || !on} className={status === 'live' ? styles.segLive : undefined} onClick={() => set(si, ii, { status: 'live' })}>Live</button>
                <button type="button" disabled={readOnly || !on} className={status === 'upcoming' ? styles.segSoon : undefined} onClick={() => set(si, ii, { status: 'upcoming' })}>Upcoming</button>
              </div>
              <button type="button" role="switch" aria-checked={on} disabled={readOnly} className={`${styles.switch} ${on ? styles.switchOn : ''}`} onClick={() => set(si, ii, { enabled: !on })} title={on ? 'Shown on website' : 'Hidden from website'}>
                <span className={styles.track}><span /></span>{on ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button type="button" className={styles.edit} onClick={() => setEditing({ si, ii })}><Pencil size={14} /> Edit</button>
            </div>
          </article>
        ))}
        {shown.length === 0 && <p className={styles.empty}>{all.length ? 'No courses match this filter.' : 'No courses yet. Click "Add course" to create one.'}</p>}
      </div>

      <dialog ref={panel} className={styles.panel} onClose={closePanel} onClick={e => { if (e.target === e.currentTarget) closePanel(); }} aria-labelledby="cm-edit-title">
        {cur && (
          <div className={styles.panelIn}>
            <header className={styles.panelHead}>
              <div><span>{editing ? 'Edit course' : 'New course'}</span><h2 id="cm-edit-title">{cur.title || (editing ? 'Untitled course' : 'Add a new course')}</h2></div>
              <button type="button" className={styles.close} onClick={closePanel} aria-label="Close"><X size={18} /></button>
            </header>
            <fieldset disabled={readOnly} className={styles.form}>
              <div className={styles.statusRow}>
                <div className={styles.seg} role="group" aria-label="Course status">
                  <button type="button" className={resolveCourseStatus(cur) === 'live' ? styles.segLive : undefined} onClick={() => upd({ status: 'live' })}>Live</button>
                  <button type="button" className={resolveCourseStatus(cur) === 'upcoming' ? styles.segSoon : undefined} onClick={() => upd({ status: 'upcoming' })}>Upcoming</button>
                </div>
                <label className={styles.check}><input type="checkbox" checked={isCourseEnabled(cur)} onChange={e => upd({ enabled: e.target.checked })} /> Show on website</label>
              </div>
              <Field label="Course title" value={cur.title} onChange={v => upd({ title: v })} />
              <Field label="Short description" multiline value={cur.description} onChange={v => upd({ description: v })} />
              <Field label="What students learn (one topic per line)" multiline value={cur.details.join('\n')} onChange={v => upd({ details: v.split('\n') })} />
              <div className={styles.two}>
                <label>Page anchor (slug)
                  <span className={styles.slugRow}><input value={cur.slug ?? ''} onChange={e => upd({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} placeholder="e.g. video-editing" />
                    <button type="button" onClick={() => upd({ slug: slugify(cur.title) })}>From title</button></span>
                </label>
                <Field label="Button link (optional)" value={cur.href} onChange={v => upd({ href: v })} />
              </div>
              <div className={styles.imgBox}><p>Course image</p><ImageField onBusy={onUploadBusy} value={cur.image} disabled={!connected || readOnly} onChange={v => upd({ image: v })} /></div>
            </fieldset>
            {!editing ? (
            <footer className={styles.panelFoot}>
              <button type="button" className={styles.ghost} onClick={closePanel}>Cancel</button>
              <button type="button" className={styles.primary} disabled={readOnly} onClick={confirmAdd}><Plus size={15} /> Add course</button>
            </footer>
            ) : (
            <footer className={styles.panelFoot}>
              <div>
                <button type="button" className={styles.ghost} disabled={readOnly || editing.ii === 0} onClick={() => move(-1)}><ArrowUp size={14} /> Up</button>
                <button type="button" className={styles.ghost} disabled={readOnly || editing.ii >= doc.sections[editing.si].items.length - 1} onClick={() => move(1)}><ArrowDown size={14} /> Down</button>
                <button type="button" className={styles.danger} disabled={readOnly} onClick={remove}><Trash2 size={14} /> Remove</button>
              </div>
              <button type="button" className={styles.primary} onClick={closePanel}>Done</button>
            </footer>
            )}
            <p className={styles.hint}>{editing ? <>Your changes go live on the website when you click <b>Publish page</b>.</> : <>Nothing changes until you press <b>Add course</b>. Then publish to show it on the website.</>}</p>
          </div>
        )}
      </dialog>
    </div>
  );
}
