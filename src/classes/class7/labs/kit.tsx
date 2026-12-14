import { ReactNode } from 'react';
import './class7.css';

export function LabFrame({
  title,
  note,
  controls,
  children,
}: {
  title: string;
  note?: string;
  controls?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="c7-lab">
      <header className="c7-lab-head">
        <div>
          <h3>{title}</h3>
          {note ? <p>{note}</p> : null}
        </div>
      </header>
      <div className={`c7-lab-body ${controls ? 'with-controls' : ''}`}>
        <div className="c7-stage">{children}</div>
        {controls ? <div className="c7-controls">{controls}</div> : null}
      </div>
    </section>
  );
}

export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <label className="c7-range">
      <span>
        {label}
        <strong>
          {value}
          {suffix ?? ''}
        </strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function NumberBox({
  label,
  value,
  onChange,
  step = 1,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  return (
    <label className="c7-field">
      <span>{label}</span>
      <input
        type="number"
        value={Number.isFinite(value) ? value : ''}
        step={step}
        min={min}
        max={max}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (Number.isFinite(next)) onChange(next);
        }}
      />
    </label>
  );
}

export function TextBox({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="c7-field">
      <span>{label}</span>
      <input type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <label className="c7-field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Choice<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <div className="c7-choice">
      {label ? <span className="c7-choice-label">{label}</span> : null}
      <div className="c7-choice-row" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            type="button"
            key={o.value}
            className={value === o.value ? 'active' : ''}
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Readout({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="c7-readout">
      <span className="c7-readout-label">{label}</span>
      <strong className="c7-readout-value">{value}</strong>
      {hint ? <span className="c7-readout-hint">{hint}</span> : null}
    </div>
  );
}

export function Steps({ children }: { children: ReactNode }) {
  return <div className="c7-steps">{children}</div>;
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="c7-note">{children}</p>;
}

/** Screen position for an angle measured anticlockwise from the positive x axis. */
export function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}
