import { useMemo, useRef, useState } from 'react';
import { ModuleLesson } from '../types';
import {
  add,
  cmp,
  div,
  frac,
  fractionToLatex,
  fractionToString,
  mul,
  parseFraction,
  sub,
  toDecimal,
  interpolateMean,
  interpolateScaling,
} from '../../mathematics/fractions';
import { Fraction } from '../../types';
import { Button, Callout, Field, Icon, SelectField, TextField } from '../../components/ui';
import { Math as Tex } from '../../components/shared/MathText';

/* --------------------------------- Content -------------------------------- */

const focus: Record<string, string> = {
  equivalent:
    'Two fractions can look different and still name the same point on the number line. Multiply or divide numerator and denominator by the same non-zero number and the value does not change.',
  'standard-form':
    'A rational number has infinitely many written forms. Standard form picks one: a positive denominator and no common factor between numerator and denominator.',
  compare:
    'Comparing rational numbers means deciding which one sits further to the right. Common denominators and decimal values are two reliable routes to the answer.',
  order:
    'Ordering is comparison applied to a whole set. Negative values are the trap: −3/4 is smaller than −1/2 even though 3 is larger than 1.',
  between:
    'Between any two rational numbers there is always another one. Averaging the endpoints is the fastest construction; scaling denominators gives you as many as you need.',
  'add-sub':
    'Fraction addition is not addition of numerators and denominators. Both fractions must first describe parts of the same whole.',
  'mul-div':
    'Multiplication scales a quantity by another quantity. Division asks how many times one quantity fits into another, which is why dividing by a fraction is multiplying by its reciprocal.',
  simplify:
    'Simplifying changes the appearance of a rational number without changing its value. The highest common factor is the largest number you can divide both parts by.',
};

const sections = [
  {
    title: 'What a rational number is',
    body: 'A rational number is any number that can be written as $\\dfrac{p}{q}$, where $p$ and $q$ are integers and $q \\neq 0$. Integers, terminating decimals and recurring decimals are all rational. The same value has many representations: $\\dfrac{1}{2} = \\dfrac{2}{4} = \\dfrac{-3}{-6} = 0.5$.',
    latex: '\\mathbb{Q} = \\left\\{\\frac{p}{q} \\;\\middle|\\; p, q \\in \\mathbb{Z},\\; q \\neq 0\\right\\}',
  },
  {
    title: 'The number line',
    body: 'Every rational number corresponds to exactly one point on the number line, and every point corresponds to exactly one rational or irrational number. Order on the line is order of value: a number further right is greater. For negatives, the number closer to zero is greater.',
  },
  {
    title: 'Standard form and equivalence',
    body: 'A rational number is in standard form when the denominator is positive and the numerator and denominator have no common factor other than 1. Multiplying or dividing both parts by the same non-zero integer produces an equivalent fraction — the value stays fixed.',
    latex: '\\frac{p}{q} = \\frac{pk}{qk},\\quad k \\neq 0',
  },
  {
    title: 'The four operations',
    body: 'Addition and subtraction need a common denominator. Multiplication multiplies numerators and denominators. Division multiplies by the reciprocal. Keep the sign attached to the numerator, and reduce at the end.',
    latex: '\\frac{a}{b} \\pm \\frac{c}{d} = \\frac{ad \\pm bc}{bd},\\qquad \\frac{a}{b} \\div \\frac{c}{d} = \\frac{a}{b} \\times \\frac{d}{c}',
  },
  {
    title: 'Where this is used',
    body: 'Rational numbers describe shares, rates, temperatures below zero, and any measurement that is not a whole number. A recipe scaled for five people instead of four is a rational multiplication; a temperature dropping from −2 °C to −5 °C is rational subtraction.',
  },
];

/* ------------------------------- Number line ------------------------------- */

const PALETTE = ['var(--diagram-accent)', 'var(--diagram-muted)', 'var(--diagram-soft)', 'var(--diagram-deep)', 'var(--diagram-faint)', 'var(--diagram-strong)'];

const STEP_OPTIONS: { value: string; label: string; step: Fraction }[] = [
  { value: 'auto', label: 'Automatic', step: frac(1, 1) },
  { value: '10', label: 'Every 10 units', step: frac(10, 1) },
  { value: '5', label: 'Every 5 units', step: frac(5, 1) },
  { value: '2', label: 'Every 2 units', step: frac(2, 1) },
  { value: '1', label: 'Every 1 unit', step: frac(1, 1) },
  { value: 'half', label: 'Every 1/2 unit', step: frac(1, 2) },
  { value: 'quarter', label: 'Every 1/4 unit', step: frac(1, 4) },
  { value: 'fifth', label: 'Every 1/5 unit', step: frac(1, 5) },
  { value: 'tenth', label: 'Every 1/10 unit', step: frac(1, 10) },
];

const W = 760;
const H = 280;

interface PlottedPoint {
  id: number;
  value: Fraction;
  color: string;
  inserted?: boolean;
}

function autoStep(scale: number): Fraction {
  // Aim for ticks roughly 80 viewBox units apart.
  const target = 80 / scale;
  const candidates = [frac(1, 10), frac(1, 5), frac(1, 4), frac(1, 3), frac(1, 2), frac(1, 1), frac(2, 1), frac(5, 1), frac(10, 1), frac(20, 1), frac(50, 1)];
  let best = candidates[0];
  let bestDiff = Infinity;
  candidates.forEach((c) => {
    const diff = Math.abs(toDecimal(c) - target);
    if (diff < bestDiff) {
      best = c;
      bestDiff = diff;
    }
  });
  return best;
}

function tickLabel(value: Fraction, mode: 'auto' | 'fraction' | 'decimal'): string {
  if (mode === 'decimal') return String(Number(toDecimal(value).toFixed(2)));
  if (mode === 'fraction') return fractionToString(value);
  return value.d === 1 ? String(value.n) : fractionToString(value);
}

function NumberLine({
  center,
  scale,
  points,
  step,
  labelMode,
  highlight,
  onPan,
  onRemove,
}: {
  center: number;
  scale: number;
  points: PlottedPoint[];
  step: Fraction;
  labelMode: 'auto' | 'fraction' | 'decimal';
  highlight?: { low: number; high: number };
  onPan: (deltaUnits: number) => void;
  onRemove?: (id: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ x: number; center: number } | null>(null);

  const min = center - (W / 2) / scale;
  const max = center + (W / 2) / scale;
  const x = (value: number) => (value - center) * scale + W / 2;

  const stepValue = toDecimal(step);
  const firstIndex = Math.ceil(min / stepValue);
  const lastIndex = Math.floor(max / stepValue);
  const ticks: { value: Fraction; x: number; showLabel: boolean }[] = [];
  if (lastIndex - firstIndex <= 120) {
    for (let k = firstIndex; k <= lastIndex; k++) {
      const value = frac(k * step.n, step.d);
      ticks.push({ value, x: x(toDecimal(value)), showLabel: true });
    }
  }

  const pointerUnits = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const scaleFactor = W / rect.width;
    return { xInSvg: (clientX - rect.left) * scaleFactor };
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Interactive number line"
      style={{ cursor: dragRef.current ? 'grabbing' : 'grab' }}
      onPointerDown={(event) => {
        (event.target as Element).setPointerCapture?.(event.pointerId);
        dragRef.current = { x: event.clientX, center };
      }}
      onPointerMove={(event) => {
        if (!dragRef.current) return;
        const delta = event.clientX - dragRef.current.x;
        const rect = svgRef.current?.getBoundingClientRect();
        if (!rect) return;
        const units = -(delta * (W / rect.width)) / scale;
        onPan(units / 1);
        dragRef.current.x = event.clientX;
      }}
      onPointerUp={() => { dragRef.current = null; }}
      onPointerLeave={() => { dragRef.current = null; }}
      onDoubleClick={(event) => {
        const point = pointerUnits(event.clientX);
        if (point) onPan((W / 2 - point.xInSvg) / scale);
      }}
    >
      <rect x="0" y="0" width={W} height={H} fill="transparent" />
      {highlight ? (
        <rect
          x={x(Math.min(highlight.low, highlight.high))}
          y={40}
          width={Math.max(2, Math.abs(x(highlight.high) - x(highlight.low)))}
          height={H - 80}
          fill="var(--diagram-accent)"
          opacity="0.06"
        />
      ) : null}

      {ticks.map((tick) => (
        <g key={`${tick.value.n}/${tick.value.d}`}>
          <line x1={tick.x} y1={H / 2 - 7} x2={tick.x} y2={H / 2 + 7} className="axis-line" />
          {tick.showLabel ? (
            <text x={tick.x} y={H / 2 + 26} textAnchor="middle" className="axis-label">
              {tickLabel(tick.value, labelMode)}
            </text>
          ) : null}
        </g>
      ))}

      <line x1={0} y1={H / 2} x2={W} y2={H / 2} className="axis-line" strokeWidth="1.2" />
      <polygon points={`${W - 2},${H / 2} ${W - 12},${H / 2 - 5} ${W - 12},${H / 2 + 5}`} fill="var(--ink-3)" />
      <polygon points={`2,${H / 2} 12,${H / 2 - 5} 12,${H / 2 + 5}`} fill="var(--ink-3)" />

      {points.map((point, index) => {
        const px = x(toDecimal(point.value));
        if (px < -20 || px > W + 20) return null;
        const labelY = H / 2 - 18 - (index % 2) * 20;
        return (
          <g key={point.id}>
            <line x1={px} y1={H / 2 - 24} x2={px} y2={H / 2} stroke={point.color} strokeWidth="1" strokeDasharray="2 5" opacity="0.6" />
            <circle
              cx={px}
              cy={H / 2}
              r={point.inserted ? 5 : 6}
              fill={point.inserted ? '#fff' : point.color}
              stroke={point.color}
              strokeWidth={point.inserted ? 2 : 1}
            />
            <text x={px} y={labelY} textAnchor="middle" className="point-label" fill={point.color}>
              {fractionToString(point.value)}
            </text>
            {onRemove && !point.inserted ? (
              <circle
                cx={px}
                cy={H / 2}
                r={11}
                fill="transparent"
                style={{ cursor: 'pointer' }}
                onClick={(event) => {
                  event.stopPropagation();
                  onRemove(point.id);
                }}
                role="button"
                aria-label={`Remove ${fractionToString(point.value)}`}
              />
            ) : null}
          </g>
        );
      })}

      <text x={12} y={22} className="axis-label">centre {Number(center.toFixed(2))} · {Number(scale.toFixed(0))} px per unit</text>
    </svg>
  );
}

/* ---------------------------------- Toolbar -------------------------------- */

type Tool = 'plot' | 'compare' | 'insert';

function toolForTopic(topicId: string): Tool {
  if (topicId === 'compare' || topicId === 'order') return 'compare';
  if (topicId === 'between') return 'insert';
  return 'plot';
}

/* ----------------------------------- Lab ---------------------------------- */

function RationalLab({ topicId }: { topicId: string }) {
  const [tool, setTool] = useState<Tool>(() => toolForTopic(topicId));
  const [center, setCenter] = useState(0);
  const [scale, setScale] = useState(55);
  const [stepChoice, setStepChoice] = useState('1');
  const [labelMode, setLabelMode] = useState<'auto' | 'fraction' | 'decimal'>('auto');

  const [points, setPoints] = useState<PlottedPoint[]>([
    { id: 1, value: frac(1, 2), color: PALETTE[0] },
    { id: 2, value: frac(-3, 4), color: PALETTE[1] },
  ]);
  const [pointInput, setPointInput] = useState('7/3');
  const [pointError, setPointError] = useState('');
  const nextId = useRef(3);

  // Comparison state
  const [leftInput, setLeftInput] = useState('-3/4');
  const [rightInput, setRightInput] = useState('-1/2');

  // Insert state
  const [lowerInput, setLowerInput] = useState('1/3');
  const [upperInput, setUpperInput] = useState('1/2');
  const [countInput, setCountInput] = useState('3');
  const [method, setMethod] = useState<'mean' | 'scaling'>('mean');

  const step = stepChoice === 'auto' ? autoStep(scale) : STEP_OPTIONS.find((o) => o.value === stepChoice)?.step ?? frac(1, 1);

  const addPoint = (value: Fraction, inserted = false) => {
    const id = nextId.current++;
    setPoints((prev) => [...prev, { id, value, color: inserted ? PALETTE[4] : PALETTE[(prev.length) % PALETTE.length], inserted }]);
    return id;
  };

  const handleAddPoint = () => {
    const parsed = parseFraction(pointInput);
    if (!parsed) {
      setPointError('Enter a fraction such as -5/2, a mixed number such as -2 1/2, or a decimal.');
      return;
    }
    setPointError('');
    addPoint(parsed);
    setPointInput('');
  };

  const removePoint = (id: number) => setPoints((prev) => prev.filter((p) => p.id !== id));

  const left = parseFraction(leftInput);
  const right = parseFraction(rightInput);
  const compareReady = Boolean(left && right);
  const comparisonSign = left && right ? cmp(left, right) : 0;

  const lower = parseFraction(lowerInput);
  const upper = parseFraction(upperInput);
  const count = Number(countInput);
  const insertError = (() => {
    if (!lower || !upper) return 'Enter two valid rational numbers.';
    if (cmp(lower, upper) === 0) return 'The two numbers must be different.';
    if (!Number.isInteger(count) || count < 1 || count > 10) return 'Choose between 1 and 10 numbers.';
    return '';
  })();

  const insertResult = useMemo(() => {
    if (insertError || !lower || !upper) return null;
    if (method === 'mean') return { values: interpolateMean(lower, upper, count), scaling: null };
    const scaling = interpolateScaling(lower, upper, count);
    return { values: scaling.values, scaling };
  }, [method, lower, upper, count, insertError]);

  const insertPoints = useMemo(() => {
    if (!insertResult) return [];
    return insertResult.values.map((value, i) => ({
      id: 1000 + i,
      value,
      color: PALETTE[4],
      inserted: true,
    }));
  }, [insertResult]);

  return (
    <div className="lab">
      <div className="lab-head">
        <div>
          <h3>Number line laboratory</h3>
          <p>Drag to pan · double-click to re-centre · plotted positions use exact values</p>
        </div>
        <div className="toggle-row" style={{ maxWidth: 330 }}>
          <button type="button" className={tool === 'plot' ? 'active' : ''} onClick={() => setTool('plot')}>Plot</button>
          <button type="button" className={tool === 'compare' ? 'active' : ''} onClick={() => setTool('compare')}>Compare</button>
          <button type="button" className={tool === 'insert' ? 'active' : ''} onClick={() => setTool('insert')}>Insert</button>
        </div>
      </div>

      <div className="lab-body">
        <div className="lab-canvas">
          <NumberLine
            center={center}
            scale={scale}
            points={tool === 'insert' ? [...points, ...insertPoints] : points}
            step={step}
            labelMode={labelMode}
            highlight={tool === 'insert' && lower && upper
              ? { low: toDecimal(lower), high: toDecimal(upper) }
              : undefined}
            onPan={(delta) => setCenter((c) => c + delta)}
            onRemove={removePoint}
          />
          <div className="legend">
            {points.filter((p) => !p.inserted).map((p) => (
              <span key={p.id}><i style={{ background: p.color }} />{fractionToString(p.value)}</span>
            ))}
            {tool === 'insert' && insertPoints.length > 0 ? (
              <span><i style={{ background: '#fff', border: `2px solid ${PALETTE[4]}` }} />inserted values</span>
            ) : null}
          </div>
          <div className="row" style={{ marginTop: 10, gap: 6 }}>
            <Button size="sm" onClick={() => setScale((s) => Math.min(900, s * 1.45))} ariaLabel="Zoom in">
              <Icon name="plus" size={13} /> Zoom in
            </Button>
            <Button size="sm" onClick={() => setScale((s) => Math.max(6, s / 1.45))} ariaLabel="Zoom out">
              <Icon name="minus" size={13} /> Zoom out
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setCenter(0); setScale(55); setStepChoice('1'); }}>
              <Icon name="reset" size={13} /> Reset view
            </Button>
          </div>
        </div>

        <div className="lab-controls">
          <div className="stack tight">
            <SelectField
              label="Tick interval"
              value={stepChoice}
              onChange={setStepChoice}
              options={STEP_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            />
            <SelectField
              label="Tick labels"
              value={labelMode}
              onChange={(v) => setLabelMode(v as 'auto' | 'fraction' | 'decimal')}
              options={[
                { value: 'auto', label: 'Automatic' },
                { value: 'fraction', label: 'Fractions' },
                { value: 'decimal', label: 'Decimals' },
              ]}
            />
          </div>

          {tool === 'plot' ? (
            <div className="stack tight">
              <TextField
                label="Plot a rational number"
                value={pointInput}
                onChange={(v) => { setPointInput(v); setPointError(''); }}
                placeholder="e.g. -5/2"
                error={pointError}
                onEnter={handleAddPoint}
                hint="Accepts 1/2, -3/4, 7/3, 2 1/2 or 0.75."
              />
              <Button variant="primary" size="sm" onClick={handleAddPoint}>Plot on number line</Button>
              <div className="divider-label">Plotted</div>
              {points.length === 0 ? <span className="tiny muted">Nothing plotted yet.</span> : null}
              <div className="stack tight">
                {points.map((p) => (
                  <div className="row between" key={p.id} style={{ fontSize: '0.8rem' }}>
                    <span className="row" style={{ gap: 6 }}>
                      <i style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, display: 'inline-block' }} />
                      <Tex latex={fractionToLatex(p.value)} />
                      <span className="tiny muted">= {Number(toDecimal(p.value).toFixed(5))}</span>
                    </span>
                    <button type="button" className="icon-btn" onClick={() => removePoint(p.id)} aria-label={`Remove ${fractionToString(p.value)}`}>
                      <Icon name="close" size={12} />
                    </button>
                  </div>
                ))}
              </div>
              {points.length > 0 ? (
                <>
                  <div className="divider-label">Values</div>
                  <div className="lab-readout">
                    <div className="readout-row"><span>Smallest</span><strong>{fractionToString([...points].sort((a, b) => cmp(a.value, b.value))[0].value)}</strong></div>
                    <div className="readout-row"><span>Largest</span><strong>{fractionToString([...points].sort((a, b) => cmp(a.value, b.value))[points.length - 1].value)}</strong></div>
                    <div className="readout-row"><span>Count</span><strong>{points.length}</strong></div>
                  </div>
                </>
              ) : null}
            </div>
          ) : null}

          {tool === 'compare' ? (
            <div className="stack tight">
              <TextField label="First rational number" value={leftInput} onChange={setLeftInput} placeholder="e.g. -3/4" error={leftInput && !left ? 'Not a valid number.' : ''} />
              <TextField label="Second rational number" value={rightInput} onChange={setRightInput} placeholder="e.g. -1/2" error={rightInput && !right ? 'Not a valid number.' : ''} />
              {compareReady && left && right ? (
                <>
                  <div className="callout" style={{ textAlign: 'center', fontSize: '1rem' }}>
                    <Tex latex={`${fractionToLatex(left)} \\;${comparisonSign === 0 ? '=' : comparisonSign < 0 ? '<' : '>'} \\; ${fractionToLatex(right)}`} />
                  </div>
                  <div className="lab-readout">
                    <div className="readout-row"><span>First as decimal</span><strong>{Number(toDecimal(left).toFixed(5))}</strong></div>
                    <div className="readout-row"><span>Second as decimal</span><strong>{Number(toDecimal(right).toFixed(5))}</strong></div>
                    <div className="readout-row"><span>Difference</span><strong>{Math.abs(Number((toDecimal(left) - toDecimal(right)).toFixed(5)))}</strong></div>
                  </div>
                  <p className="tiny muted">
                    {comparisonSign === 0
                      ? 'The two fractions are equivalent — they occupy the same point.'
                      : comparisonSign < 0
                        ? 'The first number lies to the left, so it is smaller.'
                        : 'The first number lies to the right, so it is larger.'}
                  </p>
                  <Button size="sm" onClick={() => { addPoint(left); addPoint(right); setTool('plot'); }}>
                    Plot both on the number line
                  </Button>
                </>
              ) : (
                <span className="tiny muted">Enter two values to compare them.</span>
              )}
            </div>
          ) : null}

          {tool === 'insert' ? (
            <div className="stack tight">
              <TextField label="Lower value" value={lowerInput} onChange={setLowerInput} placeholder="e.g. 1/3" />
              <TextField label="Upper value" value={upperInput} onChange={setUpperInput} placeholder="e.g. 1/2" />
              <Field label="How many numbers?" hint="Between 1 and 10.">
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={10}
                  value={countInput}
                  onChange={(e) => setCountInput(e.target.value)}
                />
              </Field>
              <div className="toggle-row">
                <button type="button" className={method === 'mean' ? 'active' : ''} onClick={() => setMethod('mean')}>Mean method</button>
                <button type="button" className={method === 'scaling' ? 'active' : ''} onClick={() => setMethod('scaling')}>Scaling</button>
              </div>
              {insertError ? <Callout tone="error">{insertError}</Callout> : null}
              {insertResult && lower && upper ? (
                <>
                  <div className="lab-readout">
                    {insertResult.values.map((v, i) => (
                      <div className="readout-row" key={i}>
                        <span>Value {i + 1}</span>
                        <strong><Tex latex={fractionToLatex(v)} /> <span className="tiny muted">≈ {Number(toDecimal(v).toFixed(4))}</span></strong>
                      </div>
                    ))}
                  </div>
                  {method === 'mean' ? (
                    <p className="tiny muted">
                      Each value is the average of two neighbours: <Tex latex="\tfrac{1}{2}(a+b)" />. Averaging always lands
                      strictly between the endpoints.
                    </p>
                  ) : insertResult.scaling ? (
                    <div className="tiny muted">
                      <div>Common denominator: <strong>{insertResult.scaling.denominator}</strong></div>
                      <div style={{ marginTop: 4 }}>
                        <Tex latex={`\\frac{${insertResult.scaling.scaledA.n}}{${insertResult.scaling.denominator}} < \\cdots < \\frac{${insertResult.scaling.scaledB.n}}{${insertResult.scaling.denominator}}`} />
                      </div>
                    </div>
                  ) : null}
                  <Button size="sm" onClick={() => { insertResult.values.forEach((v) => addPoint(v)); setTool('plot'); }}>
                    Plot these values
                  </Button>
                </>
              ) : null}
            </div>
          ) : null}

          <div className="divider-label">Operations</div>
          <OperationExplorer />
        </div>
      </div>
    </div>
  );
}

function OperationExplorer() {
  const [a, setA] = useState('-2/3');
  const [b, setB] = useState('5/6');
  const [op, setOp] = useState<'+' | '−' | '×' | '÷'>('+');
  const A = parseFraction(a);
  const B = parseFraction(b);
  let result: Fraction | null = null;
  let error = '';
  if (A && B) {
    try {
      if (op === '+') result = add(A, B);
      if (op === '−') result = sub(A, B);
      if (op === '×') result = mul(A, B);
      if (op === '÷') result = div(A, B);
    } catch (err) {
      error = err instanceof Error ? err.message : 'That operation is not defined.';
    }
  }

  return (
    <div className="stack tight">
      <div className="row" style={{ gap: 4 }}>
        {(['+', '−', '×', '÷'] as const).map((symbol) => (
          <Button key={symbol} size="sm" variant={op === symbol ? 'primary' : 'secondary'} onClick={() => setOp(symbol)} ariaLabel={`Operation ${symbol}`}>
            {symbol}
          </Button>
        ))}
      </div>
      <TextField label="First value" value={a} onChange={setA} placeholder="-2/3" />
      <TextField label="Second value" value={b} onChange={setB} placeholder="5/6" />
      {error ? <Callout tone="error">{error}</Callout> : null}
      {result && A && B ? (
        <div className="callout">
          <Tex latex={`${fractionToLatex(A)} ${op} ${fractionToLatex(B)} = ${fractionToLatex(result)}`} display />
          <div className="tiny muted">
            Decimal: {Number(toDecimal(result).toFixed(5))}
            {result.d !== 1 ? ` · mixed form ${Math.trunc(result.n / result.d) || ''} ${Math.abs(result.n % result.d)}/${result.d}` : ''}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------- Definition ------------------------------- */

export const rationalLesson: ModuleLesson = {
  focus,
  sections,
  Lab: RationalLab,
};

export default rationalLesson;
