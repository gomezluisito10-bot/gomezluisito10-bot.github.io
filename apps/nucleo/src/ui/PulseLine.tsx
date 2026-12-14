import { useId } from 'react';
import type { Level } from '../engine/programs';

type Props = {
  level: Level;
  /** Reps to draw; long programs are drawn as a sample so the shape stays readable. */
  maxReps?: number;
  /** 0..1 along the drawn reps, or undefined for no playhead. */
  playhead?: number;
  height?: number;
  label: string;
};

/**
 * The signature of the app: each program drawn as its own rhythm. High while you
 * squeeze, low while you let go, so the shape of a routine is visible before you start it.
 */
export function PulseLine({ level, maxReps = 6, playhead, height = 44, label }: Props) {
  const clip = useId().replace(/:/g, '');
  const reps = Math.min(level.reps, maxReps);
  const unit = level.hold + level.relax;
  const W = 300, H = height, top = 6, base = H - 6;
  const sx = W / (reps * unit);
  const ramp = Math.min(0.35, level.hold * 0.25, level.relax * 0.25) * sx;
  let d = `M0 ${base}`;
  for (let i = 0; i < reps; i++) {
    const x0 = i * unit * sx, x1 = x0 + level.hold * sx, x2 = x1 + level.relax * sx;
    d += ` L${(x0 + ramp).toFixed(1)} ${top} L${(x1 - ramp).toFixed(1)} ${top} L${(x1 + ramp).toFixed(1)} ${base} L${x2.toFixed(1)} ${base}`;
  }
  const px = playhead === undefined ? null : Math.min(Math.max(playhead, 0), 1) * W;
  return (
    <svg className="pulse" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label} style={{ height }}>
      <path d={d} className="pulse-track" vectorEffect="non-scaling-stroke" />
      {px !== null && (
        <>
          <clipPath id={clip}><rect x="0" y="0" width={px} height={H} /></clipPath>
          <path d={d} className="pulse-done" clipPath={`url(#${clip})`} vectorEffect="non-scaling-stroke" />
          <line x1={px} x2={px} y1="0" y2={H} className="pulse-head" vectorEffect="non-scaling-stroke" />
        </>
      )}
    </svg>
  );
}
