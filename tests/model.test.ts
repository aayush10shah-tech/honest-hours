import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, fmt, honest, learn, moves, multFor, nightBefore, spread, type Task } from '../src/model';

let n = 0;
const task = (subject: string, due: string, guess: number, actual?: number): Task => ({
  id: `t${++n}`, subject, title: `${subject} ${n}`, due, guess, actual, done: actual !== undefined,
});
const TODAY = '2026-12-13';

describe('dates', () => {
  it('adds days across months and years', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysBetween('2026-12-13', '2026-12-17')).toBe(4);
    expect(daysBetween('2027-03-07', '2027-03-09')).toBe(2); // across a US DST change
  });
  it('formats minutes', () => {
    expect(fmt(45)).toBe('45 min');
    expect(fmt(125)).toBe('2 h 05');
  });
});

describe('learn', () => {
  it('trusts the guess when there is no history', () => {
    const m = learn([]);
    expect(m.overall).toBe(1);
    expect(honest(task('Math', TODAY, 30), m)).toBe(30);
  });

  it('learns that one subject runs long, but shrinks a small sample', () => {
    const hist = [task('Chem', '2026-12-01', 30, 60), task('Chem', '2026-12-02', 20, 40), task('Chem', '2026-12-03', 40, 80)];
    const m = learn(hist);
    const chem = multFor('chem', m); // subject names are matched case-insensitively
    expect(chem).toBeGreaterThan(1.3);
    expect(chem).toBeLessThan(2); // three tasks at exactly 2x are not yet treated as a sure 2x
  });

  it('gets closer to the true ratio as tasks pile up', () => {
    const few = learn([1, 2].map((d) => task('Eng', `2026-11-0${d}`, 30, 45)));
    const many = learn(Array.from({ length: 20 }, (_, i) => task('Eng', '2026-11-01', 30 + i, (30 + i) * 1.5)));
    expect(Math.abs(multFor('Eng', many) - 1.5)).toBeLessThan(Math.abs(multFor('Eng', few) - 1.5));
    expect(multFor('Eng', many)).toBeGreaterThan(1.35);
  });

  it('uses the overall pattern for a subject it has not seen', () => {
    const m = learn([task('Math', '2026-11-01', 20, 40), task('Bio', '2026-11-01', 20, 40)]);
    expect(multFor('History', m)).toBeCloseTo(m.overall);
    expect(m.overall).toBeGreaterThan(1);
  });
});

describe('plans', () => {
  const week = [task('Math', '2026-12-15', 60), task('Chem', '2026-12-15', 90), task('Eng', '2026-12-17', 40)];

  it('night-before puts each task on the evening before it is due', () => {
    const p = nightBefore(week, TODAY, (t) => t.guess);
    expect(p.nights.map((x) => x.day)).toEqual(['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16']);
    expect(p.nights[1].total).toBe(150);
    expect(p.nights[3].total).toBe(40);
  });

  it('spread keeps every night under the limit and pulls work only as early as needed', () => {
    const p = spread(week, TODAY, 100, (t) => t.guess);
    expect(Math.max(...p.nights.map((x) => x.total))).toBeLessThanOrEqual(100);
    expect(p.short).toEqual([]);
    expect(p.nights[1].total).toBe(100); // the night before stays as full as allowed
    expect(p.nights[0].total).toBe(50); // the rest moves one night earlier
    const mv = moves(p, week, TODAY);
    expect(mv.every((m) => m.day === '2026-12-13')).toBe(true);
    expect(mv.reduce((a, m) => a + m.min, 0)).toBe(50);
  });

  it('reports work that cannot fit before its due date', () => {
    const p = spread([task('Math', '2026-12-14', 200)], TODAY, 120, (t) => t.guess);
    expect(p.short).toEqual([{ taskId: expect.any(String), min: 80 }]);
  });

  it('ignores finished tasks and tasks due today or earlier', () => {
    const p = nightBefore([task('Math', TODAY, 30), task('Math', '2026-12-14', 30, 20)], TODAY, (t) => t.guess);
    expect(p.nights.flatMap((x) => x.slices)).toEqual([]);
  });
});
