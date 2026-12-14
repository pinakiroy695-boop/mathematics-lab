import { useMemo, useState } from 'react';
import { LabFrame, Range, NumberBox, Choice, Readout, Steps, Note } from './kit';
import { add, cmp, div, frac, fractionToString, gcd, mul, sub, toDecimal, decimalString } from '../../../mathematics/fractions';
import type { Fraction } from '../../../types';

/* ------------------------------- Integers -------------------------------- */

export function IntegersLab() {
  const [a, setA] = useState(-3);
  const [b, setB] = useState(5);
  const [op, setOp] = useState<'+' | '-'>('+');
  const result = op === '+' ? a + b : a - b;
  const domain = Math.max(10, Math.abs(a) + Math.abs(b) + 2);
  const min = -domain;
  const max = domain;
  const width = 560;
  const pad = 26;
  const x = (v: number) => pad + ((v - min) / (max - min)) * (width - pad * 2);
  const ticks: number[] = [];
  const step = domain > 14 ? 5 : 1;
  for (let v = min; v <= max; v += step) ticks.push(v);
  const movingRight = op === '+' ? b >= 0 : b < 0;
  const steps = Math.abs(b);

  return (
    <LabFrame
      title="Integer number line"
      note="Pick two integers and an operation. The marker walks the exact number of steps the operation requires."
      controls={
        <>
          <Range label="First integer a" value={a} min={-10} max={10} onChange={setA} />
          <Choice
            label="Operation"
            value={op}
            onChange={setOp}
            options={[
              { value: '+', label: 'a + b' },
              { value: '-', label: 'a − b' },
            ]}
          />
          <Range label="Second integer b" value={b} min={-10} max={10} onChange={setB} />
          <Readout
            label="Result"
            value={`${a} ${op === '+' ? '+' : '−'} ${Math.abs(b)}${b < 0 ? ` (i.e. ${op === '+' ? '−' : '+'} ${Math.abs(b)})` : ''} = ${result}`}
            hint={`Movement: ${steps} step${steps === 1 ? '' : 's'} ${movingRight ? 'right' : 'left'}`}
          />
        </>
      }
    >
      <svg viewBox={`0 0 ${width} 190`} role="img" aria-label={`Number line showing ${a} ${op} ${b} = ${result}`}>
        <title>{`${a} ${op} ${b} equals ${result}`}</title>
        <line x1={pad} y1={110} x2={width - pad} y2={110} stroke="var(--line-strong)" strokeWidth={2} />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} y1={104} x2={x(t)} y2={116} stroke="var(--line-strong)" />
            <text x={x(t)} y={134} textAnchor="middle" fontSize={11} fill="var(--ink-2)">
              {t}
            </text>
          </g>
        ))}
        {steps > 0 ? (
          <path
            d={`M ${x(a)} 84 Q ${(x(a) + x(result)) / 2} 52 ${x(result)} 84`}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={1.6}
            strokeDasharray="4 3"
            markerEnd="url(#c7-arrow)"
          />
        ) : null}
        <defs>
          <marker id="c7-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
          </marker>
        </defs>
        <circle cx={x(a)} cy={110} r={6} fill="var(--accent)" />
        <text x={x(a)} y={90} textAnchor="middle" fontSize={12} fill="var(--accent)" fontWeight={600}>
          {a}
        </text>
        <circle cx={x(result)} cy={110} r={7} fill="var(--success)" style={{ transition: 'cx 500ms cubic-bezier(0.32,0.72,0,1)' }} />
        <text x={x(result)} y={168} textAnchor="middle" fontSize={12} fill="var(--success)" fontWeight={600}>
          {result}
        </text>
      </svg>
      <Steps>
        <div>Start at {a}.</div>
        <div>
          {op === '+' ? 'Add' : 'Subtract'} {Math.abs(b)}
          {b < 0 ? ' — the second integer is negative, so the direction reverses.' : '.'}
        </div>
        <div>
          Move {steps} step{steps === 1 ? '' : 's'} {movingRight ? 'right' : 'left'} and land on {result}.
        </div>
        <div>
          Distance from {a} to {result} is |{result} − ({a})| = {Math.abs(result - a)}.
        </div>
      </Steps>
    </LabFrame>
  );
}

/* ------------------------------- Fractions ------------------------------- */

type FracOp = '+' | '-' | '×' | '÷';

function FractionBar({ value, color, label }: { value: Fraction; color: string; label: string }) {
  const parts = Math.min(Math.max(value.d, 1), 24);
  const shaded = Math.round((Math.abs(value.n) / value.d) * parts);
  return (
    <g>
      <text x={0} y={12} fontSize={11} fill="var(--ink-2)">
        {label}: {fractionToString(value)}
      </text>
      {Array.from({ length: parts }, (_, i) => (
        <rect
          key={i}
          x={i * (360 / parts)}
          y={20}
          width={360 / parts - 1.5}
          height={44}
          rx={2}
          fill={i < shaded ? color : 'var(--surface-2)'}
          stroke="var(--line-strong)"
          strokeWidth={0.8}
          opacity={i < shaded ? 0.85 : 1}
        />
      ))}
    </g>
  );
}

export function FractionsLab() {
  const [n1, setN1] = useState(3);
  const [d1, setD1] = useState(4);
  const [n2, setN2] = useState(2);
  const [d2, setD2] = useState(3);
  const [op, setOp] = useState<FracOp>('×');
  const [shape, setShape] = useState<'bar' | 'circle'>('bar');

  const a = frac(n1, Math.max(1, d1));
  const b = frac(n2, Math.max(1, d2));
  const result = useMemo(() => {
    try {
      if (op === '+') return add(a, b);
      if (op === '-') return sub(a, b);
      if (op === '×') return mul(a, b);
      return div(a, b);
    } catch {
      return frac(0);
    }
  }, [a, b, op]);

  const comparison = cmp(a, b);

  return (
    <LabFrame
      title="Fraction studio"
      note="Every bar is divided into exactly the denominator's parts. Multiplication is shown as a fraction of a fraction."
      controls={
        <>
          <Choice
            label="Operation"
            value={op}
            onChange={setOp}
            options={[
              { value: '+', label: 'Add' },
              { value: '-', label: 'Subtract' },
              { value: '×', label: 'Multiply' },
              { value: '÷', label: 'Divide' },
            ]}
          />
          <NumberBox label="First numerator" value={n1} onChange={setN1} min={-12} max={12} />
          <NumberBox label="First denominator" value={d1} onChange={(v) => setD1(Math.max(1, Math.round(v)))} min={1} max={20} />
          <NumberBox label="Second numerator" value={n2} onChange={setN2} min={-12} max={12} />
          <NumberBox label="Second denominator" value={d2} onChange={(v) => setD2(Math.max(1, Math.round(v)))} min={1} max={20} />
          <Choice
            label="Model"
            value={shape}
            onChange={setShape}
            options={[
              { value: 'bar', label: 'Bars' },
              { value: 'circle', label: 'Area model' },
            ]}
          />
          <Readout
            label="Result"
            value={`${fractionToString(a)} ${op} ${fractionToString(b)} = ${fractionToString(result)}`}
            hint={`Decimal value ${decimalString(result, 4)}`}
          />
        </>
      }
    >
      {shape === 'bar' ? (
        <svg viewBox="0 0 380 240" role="img" aria-label={`Fraction bars for ${fractionToString(a)} and ${fractionToString(b)}`}>
          <FractionBar value={a} color="var(--vis-blue)" label="First" />
          <FractionBar value={b} color="var(--vis-orange)" label="Second" />
          <g transform="translate(0 100)">
            <FractionBar value={result} color="var(--success)" label="Result" />
          </g>
          <text x={0} y={226} fontSize={11} fill="var(--ink-2)">
            {op === '×'
              ? `${fractionToString(a)} of ${fractionToString(b)}: shade ${Math.abs(a.n)} of ${a.d} columns, then ${Math.abs(b.n)} of ${b.d} rows.`
              : comparison === 0
                ? 'The two fractions are equal in value.'
                : `${fractionToString(a)} ${comparison > 0 ? '>' : '<'} ${fractionToString(b)}`}
          </text>
        </svg>
      ) : (
        <svg viewBox="0 0 380 400" role="img" aria-label="Area model of the product of two fractions">
          <defs>
            <pattern id="c7-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--accent)" strokeWidth="1.6" opacity="0.55" />
            </pattern>
          </defs>
          <rect x={20} y={20} width={340} height={340} fill="var(--surface-2)" stroke="var(--line-strong)" />
          {Array.from({ length: Math.max(1, b.d) }, (_, i) => (
            <line
              key={`r${i}`}
              x1={20}
              y1={20 + (i * 340) / b.d}
              x2={360}
              y2={20 + (i * 340) / b.d}
              stroke="var(--line-strong)"
            />
          ))}
          {Array.from({ length: Math.max(1, a.d) }, (_, i) => (
            <line key={`c${i}`} x1={20 + (i * 340) / a.d} y1={20} x2={20 + (i * 340) / a.d} y2={360} stroke="var(--line-strong)" />
          ))}
          <rect
            x={20}
            y={20}
            width={(340 * Math.min(Math.abs(a.n), a.d)) / a.d}
            height={(340 * Math.min(Math.abs(b.n), b.d)) / b.d}
            fill="url(#c7-hatch)"
            stroke="var(--accent)"
            strokeWidth={1.5}
          />
          <text x={20} y={382} fontSize={11} fill="var(--ink-2)">
            {fractionToString(a)} across × {fractionToString(b)} down = {fractionToString(mul(a, b))} of the whole
          </text>
          <text x={20} y={398} fontSize={11} fill="var(--ink-2)">
            The overlap is {Math.abs(mul(a, b).n)} part{Math.abs(mul(a, b).n) === 1 ? '' : 's'} out of {mul(a, b).d}.
          </text>
        </svg>
      )}
      <Steps>
        <div>
          Compare: common denominator {Math.max(a.d, b.d) * (a.d === b.d ? 1 : 1)} → {fractionToString(a)} vs {fractionToString(b)}.
          Cross products: {a.n} × {b.d} = {a.n * b.d} and {b.n} × {a.d} = {b.n * a.d}.
        </div>
        <div>
          {op === '×'
            ? `Multiply numerators and denominators: (${a.n} × ${b.n}) / (${a.d} × ${b.d}) = ${fractionToString(result)}.`
            : op === '÷'
              ? `Multiply by the reciprocal: ${fractionToString(a)} × ${b.n}/${b.d} inverted = ${fractionToString(result)}.`
              : `${op === '+' ? 'Add' : 'Subtract'} using the common denominator ${a.d * b.d}: ${fractionToString(result)}.`}
        </div>
      </Steps>
    </LabFrame>
  );
}

/* -------------------------------- Decimals -------------------------------- */

const PLACES = [
  { key: 'thousands', value: 1000 },
  { key: 'hundreds', value: 100 },
  { key: 'tens', value: 10 },
  { key: 'ones', value: 1 },
  { key: 'tenths', value: 0.1 },
  { key: 'hundredths', value: 0.01 },
  { key: 'thousandths', value: 0.001 },
];

export function DecimalsLab() {
  const [value, setValue] = useState(0.37);

  const digits = useMemo(() => {
    const v = Math.max(0, Math.min(9999.999, value));
    return PLACES.map((place, index) => {
      const scaled = Math.floor(v / place.value + 1e-9) % 10;
      return { ...place, digit: index === 0 ? Math.floor(v / 1000) : scaled };
    });
  }, [value]);

  const hundredths = Math.round((value - Math.floor(value)) * 100);
  const gridFill = Math.max(0, Math.min(100, hundredths));

  return (
    <LabFrame
      title="Decimal place value"
      note="Each column is ten times the column on its right. Multiply or divide by a power of ten and watch the digits shift."
      controls={
        <>
          <NumberBox label="Decimal value" value={Number(value.toFixed(3))} onChange={setValue} step={0.001} />
          <div className="c7-choice-row" style={{ marginBottom: 10 }}>
            <button type="button" onClick={() => setValue((v) => Number((v * 10).toFixed(3)))}>× 10</button>
            <button type="button" onClick={() => setValue((v) => Number((v * 100).toFixed(3)))}>× 100</button>
            <button type="button" onClick={() => setValue((v) => Number((v / 10).toFixed(3)))}>÷ 10</button>
            <button type="button" onClick={() => setValue((v) => Number((v / 100).toFixed(3)))}>÷ 100</button>
          </div>
          <Readout label="Fraction" value={`${gridFill}/100`} hint={`Decimal ${value.toFixed(3)}`} />
          <Readout label="In words" value={value.toFixed(2)} hint="Tenths, hundredths and thousandths are the first three places after the point." />
          <button type="button" className="c7-choice-row button" onClick={() => setValue(0.37)}>
            Reset to 0.37
          </button>
        </>
      }
    >
      <table className="c7-table" aria-label="Place value chart">
        <thead>
          <tr>
            {digits.map((d) => (
              <th key={d.key} scope="col">{d.key}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {digits.map((d) => (
              <td key={d.key}>{d.digit}</td>
            ))}
          </tr>
          <tr>
            {digits.map((d) => (
              <td key={d.key} className="c7-label">{d.value}</td>
            ))}
          </tr>
        </tbody>
      </table>

      <svg viewBox="0 0 360 340" role="img" aria-label={`Grid with ${gridFill} of 100 squares shaded`} style={{ marginTop: 14 }}>
        <title>{`${value.toFixed(2)} means ${gridFill} hundredths`}</title>
        {Array.from({ length: 100 }, (_, i) => {
          const col = i % 10;
          const row = Math.floor(i / 10);
          return (
            <rect
              key={i}
              x={10 + col * 33}
              y={10 + row * 33}
              width={31}
              height={31}
              rx={2}
              fill={i < gridFill ? 'var(--accent)' : 'var(--surface-2)'}
              stroke="var(--line-strong)"
              strokeWidth={0.6}
              opacity={i < gridFill ? 0.82 : 1}
            />
          );
        })}
        <text x={10} y={338} fontSize={11} fill="var(--ink-2)">
          {gridFill} of 100 squares = {gridFill} hundredths = {(gridFill / 100).toFixed(2)}
        </text>
      </svg>
    </LabFrame>
  );
}

/* ----------------------------- Rational numbers --------------------------- */

export function RationalsLab() {
  const [p1, setP1] = useState(-3);
  const [q1, setQ1] = useState(4);
  const [p2, setP2] = useState(1);
  const [q2, setQ2] = useState(2);

  const a = frac(p1, Math.max(1, q1));
  const b = frac(p2, Math.max(1, q2));
  const av = toDecimal(a);
  const bv = toDecimal(b);
  const span = Math.max(1, Math.ceil(Math.max(Math.abs(av), Math.abs(bv)) + 0.5));
  const width = 560;
  const pad = 26;
  const x = (v: number) => pad + ((v + span) / (2 * span)) * (width - pad * 2);
  const mid = div(add(a, b), frac(2));
  const ticks: number[] = [];
  for (let v = -span; v <= span; v++) ticks.push(v);

  return (
    <LabFrame
      title="Rational number explorer"
      note="Any fraction with a non-zero denominator has exactly one place on the line. Zoom in by narrowing the plotted range."
      controls={
        <>
          <NumberBox label="First numerator" value={p1} onChange={setP1} min={-20} max={20} />
          <NumberBox label="First denominator" value={q1} onChange={(v) => setQ1(Math.max(1, Math.round(v)))} min={1} max={12} />
          <NumberBox label="Second numerator" value={p2} onChange={setP2} min={-20} max={20} />
          <NumberBox label="Second denominator" value={q2} onChange={(v) => setQ2(Math.max(1, Math.round(v)))} min={1} max={12} />
          <Readout label="Values" value={`${fractionToString(a)} = ${decimalString(a, 4)}, ${fractionToString(b)} = ${decimalString(b, 4)}`} />
          <Readout label="Comparison" value={`${fractionToString(a)} ${cmp(a, b) === 0 ? '=' : cmp(a, b) > 0 ? '>' : '<'} ${fractionToString(b)}`} />
          <Readout label="Midpoint" value={fractionToString(mid)} hint={`Exactly halfway; its decimal value is ${decimalString(mid, 4)}.`} />
        </>
      }
    >
      <svg viewBox={`0 0 ${width} 170`} role="img" aria-label="Number line with two rational numbers plotted">
        <line x1={pad} y1={96} x2={width - pad} y2={96} stroke="var(--line-strong)" strokeWidth={2} />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} y1={90} x2={x(t)} y2={102} stroke="var(--line-strong)" />
            <text x={x(t)} y={120} textAnchor="middle" fontSize={10} fill="var(--ink-2)">{t}</text>
          </g>
        ))}
        <circle cx={x(av)} cy={96} r={6} fill="var(--vis-blue)" />
        <text x={x(av)} y={78} textAnchor="middle" fontSize={11} fill="var(--vis-blue)" fontWeight={600}>{fractionToString(a)}</text>
        <circle cx={x(bv)} cy={96} r={6} fill="var(--vis-orange)" />
        <text x={x(bv)} y={144} textAnchor="middle" fontSize={11} fill="var(--vis-orange)" fontWeight={600}>{fractionToString(b)}</text>
        <circle cx={x(toDecimal(mid))} cy={96} r={4} fill="var(--success)" />
      </svg>
      <Steps>
        <div>Both denominators are positive, so each fraction is already in standard form with d &gt; 0.</div>
        <div>
          Common denominator {q1 * q2}: {fractionToString(a)} = {a.n * b.d}/{a.d * b.d} and {fractionToString(b)} = {b.n * a.d}/{a.d * b.d}.
        </div>
        <div>
          Comparing numerators gives {fractionToString(a)} {cmp(a, b) === 0 ? '=' : cmp(a, b) > 0 ? '>' : '<'} {fractionToString(b)}.
        </div>
        <div>
          Infinitely many rational numbers lie between them; the midpoint {fractionToString(mid)} is one of them.
        </div>
      </Steps>
    </LabFrame>
  );
}

/* ------------------------------- Exponents ------------------------------- */

export function PowersLab() {
  const [base, setBase] = useState(2);
  const [exp, setExp] = useState(4);
  const [extra, setExtra] = useState(3);
  const value = Math.pow(base, exp);
  const product = Math.pow(base, exp) * Math.pow(base, extra);

  return (
    <LabFrame
      title="Power builder"
      note="A power is repeated multiplication. The laws of exponents are shortcuts that count those factors."
      controls={
        <>
          <Range label="Base a" value={base} min={2} max={9} onChange={setBase} />
          <Range label="Exponent m" value={exp} min={0} max={6} onChange={setExp} />
          <Range label="Second exponent n" value={extra} min={1} max={5} onChange={setExtra} />
          <Readout label="Value" value={`${base}^${exp} = ${value.toLocaleString()}`} />
          <Readout label="Product law" value={`${base}^${exp} × ${base}^${extra} = ${base}^${exp + extra}`} hint={`Both sides equal ${product.toLocaleString()}.`} />
          <Readout label="Quotient law" value={`${base}^${exp + extra} ÷ ${base}^${extra} = ${base}^${exp}`} />
        </>
      }
    >
      <div className="c7-big" style={{ marginBottom: 8 }}>
        {base}
        <sup>{exp}</sup> = {exp === 0 ? '1' : Array.from({ length: exp }, () => base).join(' × ')} = {value.toLocaleString()}
      </div>
      <div className="c7-chip-row" style={{ marginBottom: 12 }}>
        {Array.from({ length: Math.max(exp, 1) }, (_, i) => (
          <span key={i}>{base}</span>
        ))}
      </div>
      <Steps>
        <div>Write the base as many times as the exponent says: {exp} factor{exp === 1 ? '' : 's'}.</div>
        <div>{exp === 0 ? 'Zero factors multiply to 1, so any non-zero base to the power 0 is 1.' : `Multiply the factors to get ${value.toLocaleString()}.`}</div>
        <div>
          {(exp === 0 ? `${base}^0 × ${base}^${extra} = 1 × ${Math.pow(base, extra).toLocaleString()}` : `${base}^${exp} × ${base}^${extra} = ${base}^${exp + extra}`)}, because the exponents add.
        </div>
      </Steps>
      <Note>Powers of ten follow the same rule: 10³ × 10² = 10⁵.</Note>
    </LabFrame>
  );
}

/* ---------------------------------- Sets --------------------------------- */

function parseSet(raw: string): string[] {
  const parts = raw
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return [...new Set(parts)];
}

export function SetsLab() {
  const [rawA, setRawA] = useState('2, 4, 6, 8');
  const [rawB, setRawB] = useState('4, 8, 10');
  const A = parseSet(rawA);
  const B = parseSet(rawB);
  const onlyA = A.filter((x) => !B.includes(x));
  const onlyB = B.filter((x) => !A.includes(x));
  const both = A.filter((x) => B.includes(x));
  const equal = A.length === B.length && both.length === A.length;
  const equivalent = A.length === B.length;
  const subset = A.every((x) => B.includes(x));

  return (
    <LabFrame
      title="Set explorer"
      note="Two sets, one Venn diagram. Repeated elements are written once; order does not matter."
      controls={
        <>
          <label className="c7-field">
            <span>Set A</span>
            <input value={rawA} onChange={(e) => setRawA(e.target.value)} placeholder="2, 4, 6, 8" />
          </label>
          <label className="c7-field">
            <span>Set B</span>
            <input value={rawB} onChange={(e) => setRawB(e.target.value)} placeholder="4, 8, 10" />
          </label>
          <Readout label="Cardinality" value={`n(A) = ${A.length}, n(B) = ${B.length}`} />
          <Readout label="Union" value={`A ∪ B = {${[...new Set([...A, ...B])].join(', ') || '∅'}}`} />
          <Readout label="Intersection" value={`A ∩ B = {${both.join(', ') || '∅'}}`} />
          <span className={`c7-verdict ${equal ? 'yes' : 'no'}`}>{equal ? 'A and B are equal sets' : 'A and B are not equal'}</span>
          <span className={`c7-verdict ${equivalent ? 'yes' : 'no'}`}>{equivalent ? 'Equivalent: same number of elements' : 'Not equivalent: different cardinality'}</span>
          <span className={`c7-verdict ${subset ? 'yes' : 'no'}`}>{subset ? 'A ⊆ B — every element of A is in B' : 'A is not a subset of B'}</span>
        </>
      }
    >
      <svg viewBox="0 0 460 260" role="img" aria-label="Venn diagram of sets A and B">
        <rect x={10} y={10} width={440} height={240} rx={8} fill="none" stroke="var(--line)" strokeDasharray="4 4" />
        <text x={22} y={30} fontSize={11} fill="var(--ink-3)">Universal set U = A ∪ B</text>
        <circle cx={185} cy={140} r={92} fill="rgba(128,128,128,0.12)" stroke="var(--vis-blue)" strokeWidth={1.5} />
        <circle cx={275} cy={140} r={92} fill="rgba(96,96,96,0.12)" stroke="var(--vis-orange)" strokeWidth={1.5} />
        <text x={120} y={62} fontSize={13} fill="var(--vis-blue)" fontWeight={600}>A</text>
        <text x={330} y={62} fontSize={13} fill="var(--vis-orange)" fontWeight={600}>B</text>
        <text x={140} y={145} textAnchor="middle" fontSize={11} fill="var(--ink)">{onlyA.join(', ') || '—'}</text>
        <text x={230} y={145} textAnchor="middle" fontSize={11} fill="var(--ink)">{both.join(', ') || '—'}</text>
        <text x={322} y={145} textAnchor="middle" fontSize={11} fill="var(--ink)">{onlyB.join(', ') || '—'}</text>
      </svg>
      <Steps>
        <div>List each set in roster form: A = {`{${A.join(', ') || '∅'}}`}, B = {`{${B.join(', ') || '∅'}}`}.</div>
        <div>Remove repeats. Repetition does not change a set, and order is irrelevant.</div>
        <div>n(A) = {A.length} and n(B) = {B.length}; count distinct elements only.</div>
        <div>{equal ? 'The sets contain exactly the same elements, so A = B.' : equivalent ? 'Same size but different elements, so they are equivalent, not equal.' : 'Different sizes, so they are neither equal nor equivalent.'}</div>
      </Steps>
    </LabFrame>
  );
}

/** Shared helper kept here so the fraction labs and other modules agree. */
export const _fractionIdentity = (f: Fraction) => `${f.n}/${f.d}`;

/** Not displayed: guards against the denominator slider ever reaching zero. */
export const _safeDenominator = (d: number) => Math.max(1, Math.trunc(d) || 1);

/** Reduce-and-report helper used by the fraction comparison text. */
export const _reduced = (n: number, d: number) => gcd(Math.abs(n), Math.abs(d));
