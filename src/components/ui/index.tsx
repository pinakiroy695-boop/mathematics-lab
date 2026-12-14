import { CSSProperties, ReactNode, useEffect, useId, useRef } from 'react';
import { Difficulty } from '../../types';

/* ---------------------------------- Icons ---------------------------------- */

const paths: Record<string, ReactNode> = {
  menu: <path d="M3 6h14M3 10h14M3 14h14" />,
  close: <path d="M4 4l12 12M16 4L4 16" />,
  arrowRight: <path d="M4 10h12M11 5l5 5-5 5" />,
  arrowLeft: <path d="M16 10H4M9 5l-5 5 5 5" />,
  check: <path d="M4 10.5l4 4L16 6" />,
  cross: <path d="M5 5l10 10M15 5L5 15" />,
  plus: <path d="M10 4v12M4 10h12" />,
  minus: <path d="M4 10h12" />,
  reset: <path d="M16 10a6 6 0 1 1-2-4.47M16 3v4h-4" />,
  bookmark: <path d="M5 3h10v14l-5-3.5L5 17V3z" />,
  hint: <path d="M7 16h6M8 18h4M10 2a5 5 0 0 1 3 9v2H7v-2a5 5 0 0 1 3-9z" />,
  chevron: <path d="M7 5l5 5-5 5" />,
  external: <path d="M8 4h8v8M16 4L6 14" />,
  target: <><circle cx="10" cy="10" r="6" /><circle cx="10" cy="10" r="2" /></>,
  flame: <path d="M10 2s4 3.5 4 8a4 4 0 0 1-8 0c0-2 1-3 1-3s.5 2 1.5 2S10 5 10 2z" />,
  chart: <path d="M3 17V8M8 17V4M13 17v-6M18 17V9" />,
  sun: <><circle cx="10" cy="10" r="3.5" /><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M15.7 4.3l-1.4 1.4M5.7 14.3l-1.4 1.4" /></>,
  moon: <path d="M16 12.2A6.5 6.5 0 0 1 7.8 4a7 7 0 1 0 8.2 8.2z" />,
  sound: <><path d="M4 8h3l4-3v10l-4-3H4z" /><path d="M14 8a3 3 0 0 1 0 4M16 5.5a6 6 0 0 1 0 9" /></>,
  dashboard: <><rect x="3" y="3" width="5.5" height="5.5" rx="1" /><rect x="11.5" y="3" width="5.5" height="5.5" rx="1" /><rect x="3" y="11.5" width="5.5" height="5.5" rx="1" /><rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1" /></>,
  users: <><circle cx="7.5" cy="7" r="2.5" /><path d="M3 16c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" /><path d="M13 5.5a2.2 2.2 0 0 1 0 4.3M14 12.2c1.8.3 3 1.7 3 3.8" /></>,
  book: <><path d="M3 4.5A2 2 0 0 1 5 3h4v13H5a2 2 0 0 0-2 1.5z" /><path d="M17 4.5A2 2 0 0 0 15 3h-4v13h4a2 2 0 0 1 2 1.5z" /></>,
  flask: <><path d="M8 3h4M8.7 3v5.2L4.5 15.4A1.6 1.6 0 0 0 5.9 18h8.2a1.6 1.6 0 0 0 1.4-2.6L11.3 8.2V3" /><path d="M6.5 13h7" /></>,
  clipboard: <><rect x="4.5" y="4" width="11" height="13" rx="1.5" /><path d="M8 6.5h4" /><path d="M7.5 10l1.3 1.3 2.7-2.8" /><path d="M7.5 14h5" /></>,
  history: <><path d="M16 10a6 6 0 1 1-2.2-4.6" /><path d="M16 3v4h-4" /><path d="M10 6.5V10l2.5 1.5" /></>,
  trend: <><path d="M3 15l4.5-4.5 3 3L17 7" /><path d="M13 7h4v4" /></>,
  settings: <><circle cx="10" cy="10" r="2.4" /><path d="M10 3v1.6M10 15.4V17M3 10h1.6M15.4 10H17M5 5l1.1 1.1M13.9 13.9L15 15M15 5l-1.1 1.1M6.1 13.9L5 15" /></>,
  help: <><circle cx="10" cy="10" r="7" /><path d="M8.2 7.7a1.9 1.9 0 1 1 2.6 1.8c-.6.3-.8.7-.8 1.3v.4" /><path d="M10 14.2v.1" /></>,
  user: <><circle cx="10" cy="7" r="3" /><path d="M4 17c0-3 2.7-4.8 6-4.8s6 1.8 6 4.8" /></>,
  collapse: <><path d="M3.5 3.5h13v13h-13z" /><path d="M8 3.5v13" /><path d="M13 8l-2 2 2 2" /></>,
  expand: <><path d="M3.5 3.5h13v13h-13z" /><path d="M8 3.5v13" /><path d="M11 8l2 2-2 2" /></>,
  calendar: <><rect x="3.5" y="5" width="13" height="12" rx="1.5" /><path d="M3.5 8.5h13M7 3v3M13 3v3" /></>,
  clock: <><circle cx="10" cy="10" r="7" /><path d="M10 6v4.2l2.6 1.6" /></>,
  search: <><circle cx="8.8" cy="8.8" r="4.8" /><path d="M12.4 12.4L16.5 16.5" /></>,
  warning: <><path d="M10 3.5l6.5 12h-13z" /><path d="M10 8.2v3.2M10 13.7v.1" /></>,
  undo: <><path d="M4 8h8a5 5 0 0 1 0 10H7" /><path d="M7 4L3 8l4 4" /></>,
  redo: <><path d="M16 8H8a5 5 0 0 0 0 10h5" /><path d="M13 4l4 4-4 4" /></>,
  save: <><path d="M4 3h9l3 3v11H4z" /><path d="M7 3v5h6V3M7 13.5h6" /></>,
  download: <><path d="M10 3v9M6 8.5l4 4 4-4M4 16h12" /></>,
  share: <><circle cx="5" cy="10" r="2" /><circle cx="15" cy="5" r="2" /><circle cx="15" cy="15" r="2" /><path d="M6.8 9.1l6.4-3.2M6.8 10.9l6.4 3.2" /></>,
  table: <><rect x="3" y="4" width="14" height="12" rx="1" /><path d="M3 8h14M3 12h14M7.5 4v12M12.5 4v12" /></>,
  zoomIn: <><circle cx="8.7" cy="8.7" r="5" /><path d="M12.4 12.4L17 17M8.7 6.4v4.6M6.4 8.7h4.6" /></>,
  zoomOut: <><circle cx="8.7" cy="8.7" r="5" /><path d="M12.4 12.4L17 17M6.4 8.7h4.6" /></>,
  fit: <><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" /></>,
  eye: <><path d="M2.5 10S5.5 5 10 5s7.5 5 7.5 5-3 5-7.5 5-7.5-5-7.5-5z" /><circle cx="10" cy="10" r="2.2" /></>,
  eyeOff: <><path d="M3 3l14 14M8.3 5.3A7.5 7.5 0 0 1 10 5c4.5 0 7.5 5 7.5 5a13 13 0 0 1-2.4 2.8M6 6.7A12.7 12.7 0 0 0 2.5 10S5.5 15 10 15c1 0 1.9-.2 2.7-.6" /></>,
  keyboard: <><rect x="2.5" y="5" width="15" height="10" rx="1.5" /><path d="M5.5 8h.1M8 8h.1M10.5 8h.1M13 8h.1M15 8h.1M6 12h8" /></>,
  sliders: <><path d="M3 6h7M14 6h3M3 14h3M10 14h7" /><circle cx="12" cy="6" r="2" /><circle cx="8" cy="14" r="2" /></>,
  trash: <><path d="M4 6h12M8 3h4l1 3H7zM5.5 6l1 11h7l1-11M8.5 9v5M11.5 9v5" /></>,
  duplicate: <><rect x="6" y="6" width="10" height="10" rx="1.5" /><path d="M4 12V4h8" /></>,
  layers: <><path d="M10 3l7 4-7 4-7-4z" /><path d="M3 10l7 4 7-4M3 13l7 4 7-4" /></>,
};

export function Icon({ name, size = 16, className = '' }: { name: keyof typeof paths | string; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      focusable="false"
    >
      {paths[name] ?? paths.chevron}
    </svg>
  );
}

/* --------------------------------- Buttons --------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  children,
  onClick,
  variant = 'secondary',
  size,
  disabled,
  type = 'button',
  className = '',
  ariaLabel,
  style,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: ButtonVariant;
  size?: 'sm' | 'lg';
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  ariaLabel?: string;
  style?: CSSProperties;
}) {
  const variantClass = variant === 'secondary' ? '' : `btn-${variant}`;
  const sizeClass = size ? `btn-${size}` : '';
  return (
    <button
      type={type}
      className={`btn ${variantClass} ${sizeClass} ${className}`.replace(/\s+/g, ' ').trim()}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      style={style}
    >
      {children}
    </button>
  );
}

/* ---------------------------------- Panels --------------------------------- */

export function Panel({
  children,
  className = '',
  as: Tag = 'section',
  style,
}: {
  children: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'article';
  style?: CSSProperties;
}) {
  return <Tag className={`panel ${className}`.trim()} style={style}>{children}</Tag>;
}

export function PanelHead({ title, note, action }: { title: string; note?: string; action?: ReactNode }) {
  return (
    <div className="panel-head">
      <div>
        <h3>{title}</h3>
        {note ? <p>{note}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function SectionHead({ title, note, action }: { title: string; note?: string; action?: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <h2>{title}</h2>
        {note ? <div className="section-note" style={{ marginTop: 3 }}>{note}</div> : null}
      </div>
      {action}
    </div>
  );
}

/* --------------------------------- Badges ---------------------------------- */

export function Badge({ children, tone = 'default', className = '' }: { children: ReactNode; tone?: string; className?: string }) {
  const known = ['easy', 'medium', 'hard', 'success', 'danger', 'accent', 'outline'];
  const toneClass = known.includes(tone) ? `badge-${tone}` : '';
  return <span className={`badge ${toneClass} ${className}`.trim()}>{children}</span>;
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <Badge tone={difficulty}>{difficulty[0].toUpperCase() + difficulty.slice(1)}</Badge>;
}

/* -------------------------------- Progress --------------------------------- */

export function ProgressBar({ value, success = false, label }: { value: number; success?: boolean; label?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className={`progress ${success ? 'success' : ''}`.trim()}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progress'}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Stat({ value, label, suffix }: { value: ReactNode; label: string; suffix?: string }) {
  return (
    <div className="stat">
      <div className="stat-value">
        {value}
        {suffix ? <small>{suffix}</small> : null}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

/* --------------------------------- Fields ---------------------------------- */

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && !error ? <span className="field-hint">{hint}</span> : null}
      {error ? <span className="form-error" role="alert">{error}</span> : null}
    </div>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  hint,
  error,
  unit,
  id,
}: {
  label: string;
  value: number | string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  error?: string;
  unit?: string;
  id?: string;
}) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={inputId}>
      <div className="input-with-unit">
        <input
          id={inputId}
          className={`input ${error ? 'invalid' : ''}`.trim()}
          type="number"
          inputMode="decimal"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
        />
        {unit ? <span className="unit">{unit}</span> : null}
      </div>
    </Field>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  id,
  inputMode,
  autoComplete,
  onEnter,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  id?: string;
  inputMode?: 'text' | 'decimal' | 'numeric';
  autoComplete?: string;
  onEnter?: () => void;
}) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={inputId}>
      <input
        id={inputId}
        className={`input ${error ? 'invalid' : ''}`.trim()}
        value={value}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete={autoComplete ?? 'off'}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onEnter) {
            e.preventDefault();
            onEnter();
          }
        }}
        aria-invalid={Boolean(error)}
      />
    </Field>
  );
}

export function SliderField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  display,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  display?: string;
}) {
  const id = useId();
  return (
    <div className="field">
      <div className="row between" style={{ gap: 8 }}>
        <label htmlFor={id}>{label}</label>
        <span className="small tabular" style={{ fontWeight: 600 }}>{display ?? value}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  hint?: string;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Toggle({ label, checked, onChange, description }: { label: string; checked: boolean; onChange: (v: boolean) => void; description?: string }) {
  const id = useId();
  return (
    <div>
      <label className="check-row" htmlFor={id}>
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span>
          <strong style={{ fontWeight: 550 }}>{label}</strong>
          {description ? <span className="field-hint" style={{ display: 'block' }}>{description}</span> : null}
        </span>
      </label>
    </div>
  );
}

/* ---------------------------------- Tabs ----------------------------------- */

export interface TabItem {
  id: string;
  label: string;
  index?: number;
}

export function Tabs({ items, value, onChange }: { items: TabItem[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="tabs" role="tablist" aria-label="Lesson sections">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          id={`tab-${item.id}`}
          aria-selected={value === item.id}
          aria-controls={`panel-${item.id}`}
          className={`tab ${value === item.id ? 'active' : ''}`.trim()}
          onClick={() => onChange(item.id)}
        >
          {item.index !== undefined ? <span className="tab-index">{String(item.index).padStart(2, '0')}</span> : null}
          {item.label}
        </button>
      ))}
    </div>
  );
}

/* --------------------------------- Callout --------------------------------- */

export function Callout({ children, tone = 'info', title }: { children: ReactNode; tone?: 'info' | 'success' | 'error' | 'warning'; title?: string }) {
  return (
    <div className={`callout ${tone === 'info' ? '' : tone}`.trim()} role={tone === 'error' ? 'alert' : undefined}>
      {title ? <strong style={{ display: 'block', marginBottom: 3 }}>{title}</strong> : null}
      {children}
    </div>
  );
}

export function EmptyState({ title, children, action, mark }: { title: string; children?: ReactNode; action?: ReactNode; mark?: string }) {
  return (
    <div className="empty">
      <div className="empty-mark" aria-hidden="true">{mark ?? '∑'}</div>
      <h3>{title}</h3>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}

export function MetricLine({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="metric-line">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

/* ---------------------------------- Modal ---------------------------------- */

export function Modal({
  open,
  title,
  children,
  onClose,
  actions,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  actions?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1} ref={ref}>
        <h2 id="modal-title">{title}</h2>
        <div>{children}</div>
        <div className="modal-actions">{actions}</div>
      </div>
    </div>
  );
}

export function InlineError({ children }: { children: ReactNode }) {
  return <p className="form-error" role="alert">{children}</p>;
}
