import { fmt, percentOf } from './format';

// How much of a goal is used, as a bar (Home's macros, Summary's calories and macros).
// It stops at 100%: going over is stated in text, not shown in red (adherence-neutral).
// The fill colour comes from the --bar custom property, so each macro keeps its colour.

export function ProgressBar({
  value,
  goal,
  label,
}: {
  value: number;
  goal: number;
  label: string;
}) {
  const pct = percentOf(value, goal);
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-valuetext={`${fmt(value)} of ${fmt(goal)}`}
    >
      <div style={{ width: `${pct}%` }} />
    </div>
  );
}
