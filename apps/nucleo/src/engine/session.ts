import { PREPARE_SECONDS, type Level } from './programs';

export type PhaseKind = 'prepare' | 'hold' | 'relax' | 'rest';

export type Phase = {
  kind: PhaseKind;
  /** Duration in seconds. */
  dur: number;
  /** Seconds from the start of the session. */
  start: number;
  /** 1-based rep and set the phase belongs to (0 for prepare). */
  rep: number;
  set: number;
};

/** Every phase of a session, in order, with its start time. */
export function buildTimeline(level: Level, prepare = PREPARE_SECONDS): Phase[] {
  const out: Phase[] = [];
  let t = 0;
  const push = (kind: PhaseKind, dur: number, rep: number, set: number) => {
    if (dur <= 0) return;
    out.push({ kind, dur, start: t, rep, set });
    t += dur;
  };
  push('prepare', prepare, 0, 1);
  for (let s = 1; s <= level.sets; s++) {
    for (let r = 1; r <= level.reps; r++) {
      push('hold', level.hold, r, s);
      // The last relax of the last set still counts: the session ends relaxed.
      push('relax', level.relax, r, s);
    }
    if (s < level.sets) push('rest', level.rest, level.reps, s);
  }
  return out;
}

export const totalSeconds = (timeline: Phase[]): number => {
  const last = timeline[timeline.length - 1];
  return last ? last.start + last.dur : 0;
};

/** Seconds spent with the muscles working (hold phases only). */
export const workSeconds = (level: Level): number => level.hold * level.reps * level.sets;

export type SessionState = {
  index: number;
  phase: Phase;
  /** 0..1 through the current phase. */
  progress: number;
  /** Whole seconds left in the current phase, for the countdown. */
  secondsLeft: number;
  /** 0..1 through the whole session. */
  overall: number;
  done: boolean;
};

/** Where the session is after `elapsed` seconds. Pure, so pausing is just not advancing time. */
export function stateAt(timeline: Phase[], elapsed: number): SessionState {
  const total = totalSeconds(timeline);
  const e = Math.min(Math.max(elapsed, 0), total);
  let index = timeline.length - 1;
  for (let i = 0; i < timeline.length; i++) {
    if (e < timeline[i].start + timeline[i].dur) { index = i; break; }
  }
  const phase = timeline[index];
  const into = e - phase.start;
  const done = e >= total;
  return {
    index,
    phase,
    progress: done ? 1 : into / phase.dur,
    secondsLeft: done ? 0 : Math.ceil(phase.dur - into - 1e-9),
    overall: total ? e / total : 1,
    done
  };
}
