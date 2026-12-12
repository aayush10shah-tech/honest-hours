import { useEffect, useMemo, useState } from 'react';
import {
  addDays, daysBetween, fmt, fmtMult, honest, key, learn, moves, multFor, nightBefore, open, spread, todayLocal,
  type Plan, type Task,
} from './model';
import { sampleWeek } from './sample';

interface Timer { acc: number; since?: number }
interface Saved { tasks: Task[]; limit: number; timers: Record<string, Timer> }
const STORE = 'honest-hours-v1';
const load = (): Saved => {
  try { const s = JSON.parse(localStorage.getItem(STORE) ?? ''); if (Array.isArray(s.tasks)) return { limit: 120, timers: {}, ...s }; } catch { /* first visit */ }
  return { tasks: [], limit: 120, timers: {} };
};

const INKS = ['#26408b', '#2e6b4f', '#8a4b1f', '#6a3d8f', '#1f6f78', '#7a2e3b', '#4a4a4a'];
const LIMITS = [60, 90, 120, 150, 180, 240];

function dayName(day: string, today: string) {
  const [y, m, d] = day.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const i = daysBetween(today, day);
  return { wd, d, rel: i === 0 ? 'tonight' : i === 1 ? 'tomorrow' : '' };
}

export default function App() {
  const [s, setS] = useState<Saved>(load);
  const [view, setView] = useState<'before' | 'spread'>('before');
  const [now, setNow] = useState(Date.now());
  const today = todayLocal(new Date(now));
  useEffect(() => { localStorage.setItem(STORE, JSON.stringify(s)); }, [s]);
  const ticking = Object.values(s.timers).some((t) => t.since);
  useEffect(() => { if (!ticking) return; const h = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(h); }, [ticking]);

  const model = useMemo(() => learn(s.tasks), [s.tasks]);
  const hon = (t: Task) => honest(t, model);
  const openTasks = open(s.tasks, today).sort((a, b) => a.due.localeCompare(b.due));
  const byId = new Map(s.tasks.map((t) => [t.id, t]));
  const subjects = [...new Map(s.tasks.map((t) => [key(t.subject), t.subject])).values()];
  const ink = (subject: string) => INKS[Math.max(0, subjects.findIndex((x) => key(x) === key(subject))) % INKS.length];

  const guessPlan = nightBefore(s.tasks, today, (t) => t.guess);
  const honestPlan = nightBefore(s.tasks, today, hon);
  const fixPlan = spread(s.tasks, today, s.limit, hon);
  const crunch = honestPlan.nights.filter((n) => n.total > s.limit);
  const hidden = crunch.filter((n) => guessPlan.nights.find((g) => g.day === n.day)!.total <= s.limit);

  const set = (f: (s: Saved) => Saved) => setS((x) => f(x));
  const update = (id: string, patch: Partial<Task>) => set((x) => ({ ...x, tasks: x.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const elapsed = (id: string) => { const t = s.timers[id]; return t ? t.acc + (t.since ? now - t.since : 0) : 0; };
  const toggleTimer = (id: string) => set((x) => {
    const t = x.timers[id] ?? { acc: 0 };
    const next = t.since ? { acc: t.acc + Date.now() - t.since } : { acc: t.acc, since: Date.now() };
    return { ...x, timers: { ...x.timers, [id]: next } };
  });
  const finish = (id: string, actual: number) => set((x) => {
    const { [id]: _gone, ...timers } = x.timers;
    return { ...x, timers, tasks: x.tasks.map((t) => (t.id === id ? { ...t, done: true, actual } : t)) };
  });

  return (
    <div className="page">
      <header className="top">
        <div>
          <h1>Honest Hours</h1>
          <p className="sub">Your homework guesses, corrected by your own track record.</p>
        </div>
        <label className="limit">
          Most I can do in one night
          <select value={s.limit} onChange={(e) => set((x) => ({ ...x, limit: Number(e.target.value) }))}>
            {LIMITS.map((l) => <option key={l} value={l}>{fmt(l)}</option>)}
          </select>
        </label>
      </header>

      {s.tasks.length === 0 && (
        <section className="empty">
          <h2>How long will tonight really take?</h2>
          <p>Most students guess short, and some subjects run longer than others. Log a few finished tasks and Honest Hours learns <em>your</em> pattern, then shows which night this week will overflow before it happens.</p>
          <button className="primary" onClick={() => set((x) => ({ ...x, tasks: sampleWeek(today) }))}>Load a sample week</button>
          <span className="or">or add your first task below.</span>
        </section>
      )}

      {openTasks.length > 0 && (
        <section className="week" aria-labelledby="week-h">
          <div className="week-head">
            <h2 id="week-h">Your week</h2>
            <div className="seg" role="radiogroup" aria-label="Plan">
              <button role="radio" aria-checked={view === 'before'} onClick={() => setView('before')}>Night before</button>
              <button role="radio" aria-checked={view === 'spread'} onClick={() => setView('spread')}>Spread it out</button>
            </div>
          </div>
          <p className="verdict" aria-live="polite">
            {view === 'before'
              ? crunch.length === 0
                ? <>If you do each task the night before, every night fits under {fmt(s.limit)}, even at honest times.</>
                : <>Doing each task the night before, <mark>{crunch.map((n) => { const x = dayName(n.day, today); return `${x.wd} ${x.d}`; }).join(' and ')}</mark> {crunch.length > 1 ? 'go' : 'goes'} over your {fmt(s.limit)} limit at honest times.{hidden.length > 0 && <> Your own guesses would not have warned you.</>}</>
              : fixPlan.short.length === 0
                ? <>Every night stays under {fmt(s.limit)}. Only the work below has to start early; the rest stays the night before.</>
                : <>Even spread out, some work does not fit before it is due. See below.</>}
          </p>
          <div className="legend" aria-hidden="true">
            {view === 'before' && <span><i className="k-guess" /> your guess</span>}
            <span><i className="k-honest" /> honest time</span>
            <span><i className="k-limit" /> your limit</span>
          </div>
          <Nights plan={view === 'before' ? honestPlan : fixPlan} guess={view === 'before' ? guessPlan : undefined} limit={s.limit} today={today} byId={byId} ink={ink} />
          {view === 'spread' && <Moves plan={fixPlan} tasks={s.tasks} today={today} byId={byId} />}
        </section>
      )}

      <section aria-labelledby="tasks-h">
        <h2 id="tasks-h">Tasks</h2>
        <AddTask subjects={subjects} today={today} model={model} onAdd={(t) => set((x) => ({ ...x, tasks: [...x.tasks, t] }))} />
        <ul className="tasks">
          {openTasks.map((t) => {
            const h = hon(t); const m = multFor(t.subject, model); const ms = elapsed(t.id); const run = !!s.timers[t.id]?.since;
            const dn = dayName(t.due, today);
            return (
              <li key={t.id} className="task">
                <span className="chip" style={{ borderColor: ink(t.subject), color: ink(t.subject) }}>{t.subject}</span>
                <span className="title">{t.title}</span>
                <span className="due">due {dn.wd} {dn.d}</span>
                <span className="est num" title={`${t.subject}: you usually take ${fmtMult(m)} your guess`}>
                  <s>{fmt(t.guess)}</s> <b>{fmt(h)}</b>
                </span>
                <span className="acts">
                  <button onClick={() => toggleTimer(t.id)} aria-pressed={run}>{run ? 'Pause' : ms ? 'Resume' : 'Start'}{ms > 0 && <span className="num"> {clock(ms)}</span>}</button>
                  <Finish suggest={ms ? Math.max(1, Math.round(ms / 60000)) : undefined} onDone={(a) => finish(t.id, a)} />
                  <button className="quiet" aria-label={`Delete ${t.title}`} onClick={() => set((x) => ({ ...x, tasks: x.tasks.filter((y) => y.id !== t.id) }))}>×</button>
                </span>
              </li>
            );
          })}
        </ul>
        <Finished tasks={s.tasks} onReopen={(id) => update(id, { done: false, actual: undefined })} />
      </section>

      <Record model={model} ink={ink} />

      <footer>
        <p>Your tasks are stored only in this browser. Nothing is sent anywhere.</p>
        <p className="tools">
          <button className="quiet" onClick={() => download(s)}>Export</button>
          <label className="quiet file">Import<input type="file" accept="application/json" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { const x = JSON.parse(await f.text()); if (Array.isArray(x.tasks)) setS({ limit: 120, timers: {}, ...x }); } catch { alert('That file is not an Honest Hours export.'); } } }} /></label>
          {s.tasks.length > 0 && <button className="quiet" onClick={() => confirm('Delete every task in this browser?') && setS({ tasks: [], limit: s.limit, timers: {} })}>Clear all</button>}
        </p>
        <p className="made">Made by Aayush Shah with the assistance of Claude Code.</p>
      </footer>
    </div>
  );
}

const clock = (ms: number) => { const sec = Math.floor(ms / 1000); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
function download(s: Saved) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' }));
  a.download = 'honest-hours.json'; a.click(); URL.revokeObjectURL(a.href);
}

function Nights({ plan, guess, limit, today, byId, ink }: { plan: Plan; guess?: Plan; limit: number; today: string; byId: Map<string, Task>; ink: (s: string) => string }) {
  const max = Math.max(limit * 1.5, ...plan.nights.map((n) => n.total), ...(guess?.nights.map((n) => n.total) ?? []));
  const pct = (m: number) => `${(m / max) * 100}%`;
  return (
    <ol className="nights">
      {plan.nights.map((n, i) => {
        const g = guess?.nights[i]; const over = n.total - limit; const d = dayName(n.day, today);
        const words = n.slices.map((x) => `${byId.get(x.taskId)!.title} ${fmt(x.min)}`).join(', ');
        return (
          <li key={n.day} className={over > 0 ? 'night over' : 'night'}>
            <div className="when"><b>{d.wd} {d.d}</b>{d.rel && <span>{d.rel}</span>}</div>
            <div className="bars" role="img" aria-label={`${d.wd} ${d.d}: ${n.total ? `${fmt(n.total)} honest${g ? `, ${fmt(g.total)} guessed` : ''}${words ? ` (${words})` : ''}` : 'nothing'}`}>
              <div className="rule" style={{ left: pct(limit) }} />
              {g && g.total > 0 && <div className="guess" style={{ width: pct(g.total) }} />}
              <div className="honest">
                {n.slices.map((x) => { const t = byId.get(x.taskId)!; return (
                  <span key={x.taskId} style={{ width: pct(x.min), background: ink(t.subject) }} title={`${t.title}: ${fmt(x.min)}`}><em>{x.min >= 25 ? t.subject : ''}</em></span>
                ); })}
              </div>
            </div>
            <div className="tot num">
              {g && n.total !== g.total && <s>{fmt(g.total)}</s>}
              <b>{n.total ? fmt(n.total) : '—'}</b>
              {over > 0 && <mark>over by {fmt(over)}</mark>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Moves({ plan, tasks, today, byId }: { plan: Plan; tasks: Task[]; today: string; byId: Map<string, Task> }) {
  const mv = moves(plan, tasks, today);
  return (
    <div className="moves">
      {mv.length > 0 && <h3>Start these early</h3>}
      <ul>
        {mv.map((m) => { const t = byId.get(m.taskId)!; const d = dayName(m.day, today); const due = dayName(t.due, today); return (
          <li key={m.taskId + m.day}><b>{d.rel ? d.rel[0].toUpperCase() + d.rel.slice(1) : `${d.wd} ${d.d}`}:</b> {fmt(m.min)} of <i>{t.title}</i> <span className="muted">(due {due.wd})</span></li>
        ); })}
      </ul>
      {plan.short.map((x) => { const t = byId.get(x.taskId)!; return (
        <p key={x.taskId} className="short"><mark>{t.title}</mark> needs about {fmt(x.min)} more than your nights before {dayName(t.due, today).wd} can hold. Ask about an extension now, not the night before, or raise your limit for one night.</p>
      ); })}
    </div>
  );
}

function AddTask({ subjects, today, model, onAdd }: { subjects: string[]; today: string; model: ReturnType<typeof learn>; onAdd: (t: Task) => void }) {
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [due, setDue] = useState(addDays(today, 2));
  const [guess, setGuess] = useState('');
  const g = Number(guess);
  const preview = subject && g > 0 ? honest({ id: '', subject, title, due, guess: g, done: false }, model) : 0;
  return (
    <form className="add" onSubmit={(e) => { e.preventDefault(); if (!subject.trim() || !title.trim() || !(g > 0)) return; onAdd({ id: crypto.randomUUID(), subject: subject.trim(), title: title.trim(), due, guess: Math.round(g), done: false }); setTitle(''); setGuess(''); }}>
      <label>Subject<input list="subjects" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Chemistry" required /></label>
      <datalist id="subjects">{subjects.map((x) => <option key={x} value={x} />)}</datalist>
      <label className="grow">Task<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titration lab report" required /></label>
      <label>Due<input type="date" value={due} min={addDays(today, 1)} onChange={(e) => setDue(e.target.value)} required /></label>
      <label>My guess (min)<input type="number" inputMode="numeric" min={1} max={600} value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="45" required /></label>
      <button className="primary" type="submit">Add</button>
      <p className="hint" aria-live="polite">{preview > 0 && preview !== g ? <>Your record says <b className="num">{fmt(preview)}</b>, not {fmt(g)}.</> : ' '}</p>
    </form>
  );
}

function Finish({ suggest, onDone }: { suggest?: number; onDone: (min: number) => void }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState('');
  if (!open) return <button onClick={() => { setV(suggest ? String(suggest) : ''); setOpen(true); }}>Done</button>;
  return (
    <form className="finish" onSubmit={(e) => { e.preventDefault(); const n = Number(v); if (n > 0) { onDone(Math.round(n)); setOpen(false); } }}>
      <label>It took<input type="number" min={1} max={900} value={v} onChange={(e) => setV(e.target.value)} autoFocus required /> min</label>
      <button className="primary" type="submit">Save</button>
      <button type="button" className="quiet" onClick={() => setOpen(false)}>Cancel</button>
    </form>
  );
}

function Finished({ tasks, onReopen }: { tasks: Task[]; onReopen: (id: string) => void }) {
  const done = tasks.filter((t) => t.done).sort((a, b) => b.due.localeCompare(a.due));
  if (!done.length) return null;
  return (
    <details className="finished">
      <summary>Finished ({done.length})</summary>
      <ul>
        {done.map((t) => (
          <li key={t.id}><span>{t.subject} · {t.title}</span><span className="num">guessed {fmt(t.guess)}, took {fmt(t.actual ?? 0)}</span><button className="quiet" onClick={() => onReopen(t.id)}>Reopen</button></li>
        ))}
      </ul>
    </details>
  );
}

function Record({ model, ink }: { model: ReturnType<typeof learn>; ink: (s: string) => string }) {
  const rows = [...model.bySubject.values()].sort((a, b) => b.mult - a.mult);
  // Log scale from 0.5x to 3x, so "twice as long" and "half as long" sit the same distance from 1x.
  const x = (r: number) => `${((Math.log(Math.min(3, Math.max(0.5, r))) - Math.log(0.5)) / (Math.log(3) - Math.log(0.5))) * 100}%`;
  return (
    <section aria-labelledby="rec-h" className="record">
      <h2 id="rec-h">Your track record</h2>
      {rows.length === 0 ? <p className="muted">Finish a few tasks and log how long they really took. Until then, Honest Hours trusts your guesses.</p> : (
        <>
          <p className="muted">Each dot is one finished task: how long it took, divided by your guess. Few dots means the estimate leans toward your overall pattern ({fmtMult(model.overall)} over {model.overallN} tasks) until there is more to go on.</p>
          <ul>
            {rows.map((r) => (
              <li key={r.subject}>
                <span className="subj" style={{ color: ink(r.subject) }}>{r.subject}</span>
                <span className="strip" role="img" aria-label={`${r.subject}: ${r.n} tasks, about ${fmtMult(r.mult)} your guess`}>
                  <i className="one" style={{ left: x(1) }} />
                  {r.ratios.map((q, i) => <b key={i} style={{ left: x(q), background: ink(r.subject) }} />)}
                  <i className="est" style={{ left: x(r.mult) }} />
                </span>
                <span className="num mult">{fmtMult(r.mult)}</span>
                <span className="muted n">{r.n} task{r.n > 1 ? 's' : ''}</span>
              </li>
            ))}
          </ul>
          <div className="axis num" aria-hidden="true"><span /><span className="ticks"><span style={{ left: x(0.5) }}>0.5×</span><span style={{ left: x(1) }}>1× = your guess</span><span style={{ left: x(2) }}>2×</span><span style={{ left: x(3) }}>3×</span></span></div>
        </>
      )}
    </section>
  );
}
