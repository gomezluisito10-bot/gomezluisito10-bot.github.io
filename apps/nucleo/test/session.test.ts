import { describe, expect, it } from 'vitest';
import { buildTimeline, stateAt, totalSeconds, workSeconds } from '../src/engine/session';
import { PROGRAMS, levelOf } from '../src/engine/programs';

const lvl = { hold: 3, relax: 3, reps: 2, sets: 2, rest: 10 };

describe('session timeline', () => {
  it('orders prepare, hold, relax and the rest between sets', () => {
    const t = buildTimeline(lvl, 5);
    expect(t.map(p => p.kind)).toEqual(['prepare', 'hold', 'relax', 'hold', 'relax', 'rest', 'hold', 'relax', 'hold', 'relax']);
    expect(totalSeconds(t)).toBe(5 + 4 * 6 + 10);
  });

  it('has no rest after the last set and no zero-length phases', () => {
    const t = buildTimeline({ ...lvl, sets: 1, rest: 30 }, 0);
    expect(t.some(p => p.kind === 'rest')).toBe(false);
    expect(t.some(p => p.kind === 'prepare')).toBe(false);
    expect(t.every(p => p.dur > 0)).toBe(true);
  });

  it('numbers reps and sets from one', () => {
    const t = buildTimeline(lvl, 5);
    const holds = t.filter(p => p.kind === 'hold');
    expect(holds.map(h => [h.set, h.rep])).toEqual([[1, 1], [1, 2], [2, 1], [2, 2]]);
  });
});

describe('stateAt', () => {
  const t = buildTimeline(lvl, 5);

  it('starts in prepare with a full countdown', () => {
    const s = stateAt(t, 0);
    expect(s.phase.kind).toBe('prepare');
    expect(s.secondsLeft).toBe(5);
    expect(s.progress).toBe(0);
  });

  it('moves to the first hold exactly when prepare ends', () => {
    expect(stateAt(t, 4.999).phase.kind).toBe('prepare');
    const s = stateAt(t, 5);
    expect(s.phase.kind).toBe('hold');
    expect(s.secondsLeft).toBe(3);
  });

  it('reports progress inside a phase', () => {
    const s = stateAt(t, 6.5);
    expect(s.phase.kind).toBe('hold');
    expect(s.progress).toBeCloseTo(0.5);
    expect(s.secondsLeft).toBe(2);
  });

  it('clamps before the start and after the end', () => {
    expect(stateAt(t, -3).phase.kind).toBe('prepare');
    const end = stateAt(t, 999);
    expect(end.done).toBe(true);
    expect(end.overall).toBe(1);
    expect(end.secondsLeft).toBe(0);
  });
});

describe('programs', () => {
  it('never relaxes for less time than it holds', () => {
    for (const p of PROGRAMS) for (const l of p.levels) expect(l.relax).toBeGreaterThanOrEqual(l.hold);
  });

  it('builds up to 10-second holds, not beyond', () => {
    const max = Math.max(...PROGRAMS.flatMap(p => p.levels.map(l => l.hold)));
    expect(max).toBe(10);
  });

  it('clamps an unknown level to the nearest one', () => {
    expect(levelOf('basico', 99)).toEqual(PROGRAMS[0].levels[2]);
    expect(levelOf('basico', -1)).toEqual(PROGRAMS[0].levels[0]);
    expect(workSeconds(PROGRAMS[0].levels[0])).toBe(30);
  });
});
