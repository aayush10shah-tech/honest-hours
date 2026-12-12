// Pure logic: no React, no storage. Everything here is covered by tests/model.test.ts.

export interface Task {
  id: string;
  subject: string;
  title: string;
  /** The day it is due, YYYY-MM-DD. Work has to be done by the night before. */
  due: string;
  /** The student's own guess, in minutes. */
  guess: number;
  /** Minutes it really took, once finished. */
  actual?: number;
  done: boolean;
}

export interface Factor {
  subject: string;
  /** Honest time = guess × mult. */
  mult: number;
  /** How many finished tasks in this subject. */
  n: number;
  /** actual / guess for each finished task, for the dot strip. */
  ratios: number[];
}

/** How strongly a subject with few finished tasks leans on the overall pattern (in "virtual tasks"). */
export const SUBJECT_PRIOR = 3;
/** How strongly the overall pattern leans on "your guesses are right" (1×). */
export const GLOBAL_PRIOR = 2;
export const MIN_MULT = 0.5;
export const MAX_MULT = 4;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const finished = (tasks: Task[]) => tasks.filter((t) => t.done && t.guess > 0 && (t.actual ?? 0) > 0);

/**
 * Learns how far off the student's guesses run, overall and per subject.
 * Works on log ratios (so 2× over and 2× under cancel out), and shrinks small samples:
 * the overall factor toward 1×, each subject toward the overall factor.
 */
export function learn(tasks: Task[]): { overall: number; overallN: number; bySubject: Map<string, Factor> } {
  const done = finished(tasks);
  const logs = done.map((t) => Math.log(t.actual! / t.guess));
  const globalLog = logs.reduce((a, b) => a + b, 0) / (logs.length + GLOBAL_PRIOR);
  const groups = new Map<string, Task[]>();
  for (const t of done) groups.set(key(t.subject), [...(groups.get(key(t.subject)) ?? []), t]);
  const bySubject = new Map<string, Factor>();
  for (const [k, ts] of groups) {
    const sum = ts.reduce((a, t) => a + Math.log(t.actual! / t.guess), 0);
    const l = (sum + SUBJECT_PRIOR * globalLog) / (ts.length + SUBJECT_PRIOR);
    bySubject.set(k, { subject: ts[0].subject, mult: clamp(Math.exp(l), MIN_MULT, MAX_MULT), n: ts.length, ratios: ts.map((t) => t.actual! / t.guess) });
  }
  return { overall: clamp(Math.exp(globalLog), MIN_MULT, MAX_MULT), overallN: done.length, bySubject };
}

export const key = (subject: string) => subject.trim().toLowerCase();

export function multFor(subject: string, model: ReturnType<typeof learn>): number {
  return model.bySubject.get(key(subject))?.mult ?? model.overall;
}

/** Honest minutes for a task, rounded to 5. */
export function honest(task: Task, model: ReturnType<typeof learn>): number {
  return Math.max(5, Math.round((task.guess * multFor(task.subject, model)) / 5) * 5);
}

// ---------- dates (YYYY-MM-DD, calendar days, no time zones involved) ----------

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  const p = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((p(b) - p(a)) / 86400000);
}

export function todayLocal(now = new Date()): string {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${z(now.getMonth() + 1)}-${z(now.getDate())}`;
}

// ---------- plans ----------

export interface Slice { taskId: string; min: number }
export interface Night { day: string; slices: Slice[]; total: number }
export interface Plan { nights: Night[]; /** Minutes that cannot fit before the due date even at the limit. */ short: Slice[] }

/** Open tasks that can still be worked on (due tomorrow or later). */
export const open = (tasks: Task[], today: string) => tasks.filter((t) => !t.done && daysBetween(today, t.due) >= 1);

function emptyNights(tasks: Task[], today: string): Night[] {
  const last = tasks.reduce((m, t) => Math.max(m, daysBetween(today, t.due) - 1), 0);
  return Array.from({ length: last + 1 }, (_, i) => ({ day: addDays(today, i), slices: [], total: 0 }));
}

/**
 * What usually happens: every task gets done the night before it is due.
 * `minutes` says how long each task takes (the guess, or the honest estimate).
 */
export function nightBefore(tasks: Task[], today: string, minutes: (t: Task) => number): Plan {
  const ts = open(tasks, today);
  const nights = emptyNights(ts, today);
  for (const t of ts) {
    const n = nights[daysBetween(today, t.due) - 1];
    const min = minutes(t);
    n.slices.push({ taskId: t.id, min });
    n.total += min;
  }
  return { nights, short: [] };
}

/**
 * The fix: keep every night at or under `limit`, and pull work only as early as it has to go.
 * Walks backward from the last night; each night takes work from the tasks due soonest after it.
 * (Backward filling is the mirror image of earliest-deadline-first, so if any plan fits under
 * the limit, this one does.) Work that still does not fit is reported in `short`.
 */
export function spread(tasks: Task[], today: string, limit: number, minutes: (t: Task) => number): Plan {
  const ts = open(tasks, today);
  const nights = emptyNights(ts, today);
  const left = new Map(ts.map((t) => [t.id, minutes(t)]));
  for (let i = nights.length - 1; i >= 0; i--) {
    const night = nights[i];
    const ready = ts
      .filter((t) => daysBetween(today, t.due) - 1 >= i && left.get(t.id)! > 0)
      .sort((a, b) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id));
    for (const t of ready) {
      const room = limit - night.total;
      if (room <= 0) break;
      const min = Math.min(room, left.get(t.id)!);
      night.slices.push({ taskId: t.id, min });
      night.total += min;
      left.set(t.id, left.get(t.id)! - min);
    }
  }
  const short = ts.filter((t) => left.get(t.id)! > 0).map((t) => ({ taskId: t.id, min: left.get(t.id)! }));
  return { nights, short };
}

export interface Move { taskId: string; day: string; min: number }

/** Work the spread plan puts on an earlier night than the night before it is due. */
export function moves(plan: Plan, tasks: Task[], today: string): Move[] {
  const due = new Map(tasks.map((t) => [t.id, t.due]));
  const out: Move[] = [];
  for (const n of plan.nights)
    for (const s of n.slices)
      if (daysBetween(n.day, due.get(s.taskId)!) > 1) out.push({ taskId: s.taskId, day: n.day, min: s.min });
  return out.sort((a, b) => daysBetween(today, a.day) - daysBetween(today, b.day));
}

export function fmt(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m / 60} h`;
}

export function fmtMult(x: number): string {
  return `${x.toFixed(1)}×`;
}
