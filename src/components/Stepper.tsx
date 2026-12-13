import { Icon } from './Icon';

// F16, F23: a picker for small whole numbers (days, meals per day) instead of typing them.
export function Stepper({
  label,
  value,
  min,
  max,
  action,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  action: string;
  onChange: (value: number) => void;
}) {
  const id = `stepper-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className="flow-stepper" role="group" aria-labelledby={id}>
      <span id={id} className="flow-label">
        {label}
      </span>
      <div className="flow-stepper-row">
        <button
          type="button"
          data-action={action}
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
        >
          <Icon name="minus" size={18} strokeWidth={2.2} />
        </button>
        <output aria-live="polite" aria-label={label}>
          {value}
        </output>
        <button
          type="button"
          data-action={action}
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          <Icon name="plus" size={18} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}
