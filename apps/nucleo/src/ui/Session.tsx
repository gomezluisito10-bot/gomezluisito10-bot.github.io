import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Level } from '../engine/programs';
import { buildTimeline, stateAt, totalSeconds, type PhaseKind } from '../engine/session';
import { tr, type Lang, type Key } from '../i18n';
import { PulseLine } from './PulseLine';
import { buzz, keepAwake, tone } from './cues';
import { IconCheck, IconClose, IconPause, IconPlay } from './icons';

type Props = {
  lang: Lang;
  level: Level;
  programName: string;
  sound: boolean;
  vibration: boolean;
  streakAfter: (completed: boolean) => number;
  onFinish: (seconds: number, completed: boolean) => void;
  onClose: () => void;
};

const R = 118, C = 2 * Math.PI * R;
const WORD: Record<PhaseKind, Key> = { prepare: 'prepare', hold: 'hold', relax: 'relax', rest: 'rest' };
const HINT: Record<PhaseKind, Key> = { prepare: 'hintPrepare', hold: 'hintHold', relax: 'hintRelax', rest: 'hintRest' };

export function Session({ lang, level, programName, sound, vibration, streakAfter, onFinish, onClose }: Props) {
  const t = (k: Key, v?: Record<string, string | number>) => tr(lang, k, v);
  const timeline = useMemo(() => buildTimeline(level), [level]);
  const total = totalSeconds(timeline);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(true);
  const [result, setResult] = useState<null | { seconds: number; completed: boolean; streak: number }>(null);
  const last = useRef<number | null>(null);
  const phaseRef = useRef(-1);
  const elapsedRef = useRef(0);

  const state = stateAt(timeline, elapsed);

  const finish = useCallback((completed: boolean) => {
    const seconds = Math.round(completed ? total : elapsedRef.current);
    setRunning(false);
    onFinish(seconds, completed);
    setResult({ seconds, completed, streak: streakAfter(completed) });
  }, [onFinish, streakAfter, total]);

  // Clock: advances only while running, so pausing is simply not adding time.
  useEffect(() => {
    if (!running || result) { last.current = null; return; }
    let raf = 0;
    const tick = (now: number) => {
      if (last.current !== null) {
        elapsedRef.current = Math.min(elapsedRef.current + (now - last.current) / 1000, total);
        setElapsed(elapsedRef.current);
      }
      last.current = now;
      if (elapsedRef.current >= total) { finish(true); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, result, total, finish]);

  // A cue on every change of phase.
  useEffect(() => {
    if (result || state.index === phaseRef.current) return;
    const first = phaseRef.current === -1;
    phaseRef.current = state.index;
    if (first) return;
    if (sound) tone(state.phase.kind);
    if (vibration) buzz(state.phase.kind);
  }, [state.index, state.phase.kind, sound, vibration, result]);

  // Screen stays on during the session; leaving the app pauses it instead of skipping ahead.
  useEffect(() => {
    let release = () => {};
    void keepAwake().then(r => { release = r; });
    const onVis = () => { if (document.hidden) setRunning(false); };
    document.addEventListener('visibilitychange', onVis);
    return () => { release(); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (result) return;
      if (e.key === ' ') { e.preventDefault(); setRunning(r => !r); }
      if (e.key === 'Escape') finish(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish, result]);

  const fmt = (s: number) => s >= 60 ? t('minutesWord', { n: Math.round(s / 6) / 10 }) : t('secondsWord', { n: s });

  if (result) {
    const streakTxt = `${result.streak} ${result.streak === 1 ? t('day') : t('days')}`;
    return (
      <div className="session" role="dialog" aria-modal="true" aria-labelledby="done-title">
        <div className="done">
          <span className={`done-mark${result.completed ? '' : ' muted'}`}><IconCheck size={30} /></span>
          <h2 id="done-title" tabIndex={-1} ref={el => el?.focus()}>{result.completed ? t('doneTitle') : t('endedTitle')}</h2>
          <p>{result.completed ? t('doneBody', { m: fmt(result.seconds), s: streakTxt }) : t('endedBody', { m: fmt(result.seconds) })}</p>
          <button className="btn pri" type="button" onClick={onClose}>{t('backToday')}</button>
        </div>
      </div>
    );
  }

  const { phase, progress } = state;
  // The ring fills while you squeeze and empties while you let go.
  const fill = phase.kind === 'hold' ? progress : phase.kind === 'relax' ? 1 - progress : 0;
  // The core rises with the squeeze and settles with the release.
  const core = phase.kind === 'hold' ? 0.84 + 0.16 * ease(progress) : phase.kind === 'relax' ? 1 - 0.16 * ease(progress) : 0.84;
  const setPos = phase.kind === 'prepare' ? 0 : ((phase.rep - 1) + (phase.kind === 'rest' ? 1 : phase.kind === 'relax' ? (level.hold + level.relax * progress) / (level.hold + level.relax) : (level.hold * progress) / (level.hold + level.relax))) / level.reps;

  return (
    <div className="session" role="dialog" aria-modal="true" aria-label={programName}>
      <div className="s-top">
        <div>
          <p className="s-prog">{programName}</p>
          <p className="s-meta">{phase.kind === 'prepare' ? t('setOf', { s: 1, n: level.sets }) : `${t('setOf', { s: phase.set, n: level.sets })}, ${t('rep', { r: phase.rep, n: level.reps }).toLowerCase()}`}</p>
        </div>
        <button className="icon-btn" type="button" onClick={() => finish(false)} aria-label={t('end')}><IconClose /></button>
      </div>

      <div className={`ring-wrap k-${phase.kind}${running ? '' : ' is-paused'}`}>
        <svg viewBox="0 0 280 280" className="ring" aria-hidden="true">
          <circle cx="140" cy="140" r={R} className="ring-track" />
          <circle cx="140" cy="140" r={R} className="ring-fill" strokeDasharray={C} strokeDashoffset={C * (1 - fill)} transform="rotate(-90 140 140)" />
          <circle cx="140" cy="140" r="86" className="ring-core" style={{ transform: `scale(${core})` }} />
        </svg>
        <div className="ring-text" aria-live="polite">
          <span className="ring-word">{running ? t(WORD[phase.kind]) : t('paused')}</span>
          <span className="ring-count" aria-hidden="true">{state.secondsLeft}</span>
        </div>
      </div>

      <p className="s-hint">{t(HINT[phase.kind])}</p>

      <div className="s-line">
        <PulseLine level={level} maxReps={level.reps} playhead={setPos} height={36} label={t('pattern', { h: level.hold, r: level.relax })} />
        <div className="s-bar" aria-hidden="true"><i style={{ transform: `scaleX(${state.overall})` }} /></div>
      </div>

      <div className="s-actions">
        <button className="btn pri" type="button" onClick={() => setRunning(r => !r)}>
          {running ? <IconPause /> : <IconPlay />}{running ? t('pause') : t('resume')}
        </button>
        <button className="btn" type="button" onClick={() => finish(false)}>{t('end')}</button>
      </div>
    </div>
  );
}

const ease = (x: number) => 1 - Math.pow(1 - x, 3);
