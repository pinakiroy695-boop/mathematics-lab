import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Button, ProgressBar } from '../../components/ui';

/* -------------------------------- Controls -------------------------------- */

export function LabRange({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  suffix?: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="lab-control">
      <div className="lab-control-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="lab-control-value">
          {value}
          {suffix ?? ''}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {hint ? <span className="lab-control-hint">{hint}</span> : null}
    </div>
  );
}

/**
 * A number field that never lets an invalid value reach the visualisation.
 * The typed text is kept so the student can see and correct it, while the
 * experiment continues to use the last valid value.
 */
export function LabNumber({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  hint,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  suffix?: string;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const [raw, setRaw] = useState(String(value));
  const lastValue = useRef(value);

  useEffect(() => {
    if (lastValue.current === value) return;
    lastValue.current = value;
    setRaw(String(value));
  }, [value]);

  const parsed = Number(raw);
  const empty = raw.trim() === '';
  const below = min !== undefined && Number.isFinite(parsed) && parsed < min;
  const above = max !== undefined && Number.isFinite(parsed) && parsed > max;
  const invalid = empty || !Number.isFinite(parsed) || below || above;

  const message = empty
    ? 'Enter a number.'
    : !Number.isFinite(parsed)
      ? 'That is not a valid number.'
      : below
        ? `Use a value of at least ${min}.`
        : above
          ? `Use a value no greater than ${max}.`
          : '';

  return (
    <div className="lab-control">
      <label htmlFor={id}>{label}</label>
      <div className="lab-input-row">
        <input
          id={id}
          className={`input ${invalid ? 'invalid' : ''}`.trim()}
          type="text"
          inputMode="decimal"
          value={raw}
          step={step}
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
          onChange={(event) => {
            const next = event.target.value;
            setRaw(next);
            const number = Number(next);
            if (next.trim() === '' || !Number.isFinite(number)) return;
            if (min !== undefined && number < min) return;
            if (max !== undefined && number > max) return;
            lastValue.current = number;
            onChange(number);
          }}
        />
        {suffix ? <span className="lab-input-suffix">{suffix}</span> : null}
      </div>
      {invalid ? (
        <span className="form-error" id={errorId} role="alert">
          {message}
        </span>
      ) : hint ? (
        <span className="lab-control-hint">{hint}</span>
      ) : null}
    </div>
  );
}

export function LabChoice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="lab-control">
      <span className="lab-control-label">{label}</span>
      <div className="lab-choice" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={value === option.value ? 'active' : ''}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LabSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="lab-control">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="select" value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function LabReadout({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="lab-readout">
      <span className="lab-readout-label">{label}</span>
      <strong className="lab-readout-value">{value}</strong>
      {hint ? <span className="lab-readout-hint">{hint}</span> : null}
    </div>
  );
}

export function LabSteps({ children }: { children: ReactNode }) {
  return <ol className="lab-steps">{children}</ol>;
}

export function LabNote({ children }: { children: ReactNode }) {
  return <p className="lab-note">{children}</p>;
}

export function LabReset({ onClick, label = 'Reset experiment' }: { onClick: () => void; label?: string }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick}>
      {label}
    </Button>
  );
}

export function LabLegend({ items }: { items: { label: string; mark: string }[] }) {
  return (
    <div className="lab-legend">
      {items.map((item) => (
        <span key={item.label}>
          <i style={{ background: item.mark }} aria-hidden="true" />
          {item.label}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------- Structure -------------------------------- */

export function LabWorkspace({
  label,
  children,
  controls,
}: {
  label: string;
  children: ReactNode;
  controls: ReactNode;
}) {
  return (
    <section className="lab-workspace" aria-label={label}>
      <div className="lab-canvas lab-canvas--themed">{children}</div>
      <div className="lab-panel">{controls}</div>
    </section>
  );
}

export function LabExplanation({ children }: { children: ReactNode }) {
  return (
    <section className="lab-section" aria-labelledby="lab-explanation-title">
      <div className="eyebrow">Mathematics</div>
      <h2 id="lab-explanation-title">What is happening</h2>
      <div className="lab-prose">{children}</div>
    </section>
  );
}

export function ChallengeCard({
  prompt,
  met,
  metText,
  unmetText,
  completed,
  onComplete,
}: {
  prompt: string;
  met: boolean;
  metText: string;
  unmetText: string;
  completed: boolean;
  onComplete: () => void;
}) {
  const id = useId();
  return (
    <section className="lab-challenge" aria-labelledby={`${id}-title`}>
      <div className="lab-challenge-head">
        <div>
          <div className="eyebrow">Challenge</div>
          <h2 id={`${id}-title`}>Try it yourself</h2>
        </div>
        {completed ? <span className="badge badge-success">Completed</span> : null}
      </div>
      <p className="lab-challenge-prompt">{prompt}</p>
      <div className={`lab-challenge-state ${met ? 'met' : ''}`.trim()} role="status" aria-live="polite">
        <span aria-hidden="true">{met ? '✓' : '○'}</span>
        {met ? metText : unmetText}
      </div>
      <div className="lab-challenge-foot">
        <Button variant="primary" size="sm" disabled={!met || completed} onClick={onComplete}>
          {completed ? 'Experiment completed' : 'Mark experiment complete'}
        </Button>
        <span className="small muted">
          {completed
            ? 'Saved in this browser with your class progress.'
            : 'Completion is recorded only after the challenge condition is met.'}
        </span>
      </div>
    </section>
  );
}

export function LabProgressLine({
  completed,
  total,
  percent,
}: {
  completed: number;
  total: number;
  percent: number;
}) {
  return (
    <div className="lab-progress-line">
      <div className="row between small">
        <span className="muted">
          {completed} of {total} experiments complete
        </span>
        <strong>{percent}%</strong>
      </div>
      <ProgressBar value={percent} success={percent === 100} label="Laboratory progress" />
    </div>
  );
}
