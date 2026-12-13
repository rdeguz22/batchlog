// Remaining-food gauge. I8: orange with an "Almost gone" tag at 10% or less.
// role="img" lets screen readers announce the label; a plain div can't carry one.
export function Gauge({ percentLeft }: { percentLeft: number }) {
  const low = percentLeft <= 10;
  const label = `${Math.round(percentLeft)}% left${low ? ', almost gone' : ''}`;
  return (
    <div className={low ? 'gauge low' : 'gauge'} role="img" aria-label={label}>
      <div className="gauge-fill" style={{ width: `${percentLeft}%` }} />
      {low && <span className="tag">Almost gone</span>}
    </div>
  );
}
