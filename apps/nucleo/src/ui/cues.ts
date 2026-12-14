import type { PhaseKind } from '../engine/session';

let ctx: AudioContext | null = null;

/** Must be called from a tap, so browsers allow audio later in the session. */
export function unlockAudio(): void {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { /* no audio */ }
}

const TONE: Partial<Record<PhaseKind, number>> = { hold: 523.25, relax: 392, rest: 329.63 };

/** A short, soft sine tone: easy to hear, nothing alarming. */
export function tone(kind: PhaseKind): void {
  const f = TONE[kind];
  if (!ctx || !f) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = f;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.4);
}

const BUZZ: Partial<Record<PhaseKind, number | number[]>> = { hold: 70, relax: [30, 60, 30], rest: [20, 40, 20, 40, 20] };

export function buzz(kind: PhaseKind): void {
  const p = BUZZ[kind];
  if (p && 'vibrate' in navigator) { try { navigator.vibrate(p); } catch { /* ignore */ } }
}

type Sentinel = { release: () => Promise<void> };

/** Keeps the screen on during a session where the browser allows it. */
export async function keepAwake(): Promise<() => void> {
  try {
    const wl = (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } }).wakeLock;
    if (!wl) return () => {};
    const s = await wl.request('screen');
    return () => { void s.release().catch(() => {}); };
  } catch {
    return () => {};
  }
}
