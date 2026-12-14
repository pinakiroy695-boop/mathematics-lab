import { useState } from 'react';
import {
  ChallengeCard,
  LabChoice,
  LabExplanation,
  LabLegend,
  LabNote,
  LabNumber,
  LabRange,
  LabReadout,
  LabReset,
  LabSteps,
  LabWorkspace,
} from '../components/controls';
import type { ExperimentViewProps } from './types';
import { formatNumber, placeValueDigits } from '../math';
import {
  add,
  cmp,
  eq,
  frac,
  fractionToString,
  gcd,
  sub,
  toDecimal,
} from '../../mathematics/fractions';

const ink = 'var(--ink)';
const ink2 = 'var(--ink-2)';
const accent = 'var(--accent)';
const success = 'var(--success)';
const muted = 'var(--line-strong)';

const signed = (value: number) => (value < 0 ? `−${Math.abs(value)}` : String(value));

/* -------------------------------------------------------------------------- */
/* 1. Number line                                                             */
/* -------------------------------------------------------------------------- */

export function NumberLineExplorer({ completed, onComplete }: ExperimentViewProps) {
  const [a, setA] = useState(-3);
  const [b, setB] = useState(5);
  const [op, setOp] = useState<'+' | '-'>('+');
  const [view, setView] = useState<'move' | 'compare'>('move');

  const result = op === '+' ? a + b : a - b;
  const domain = Math.min(24, Math.max(10, Math.abs(a), Math.abs(b), Math.abs(result)) + 2);
  const width = 480;
  const pad = 26;
  const x = (value: number) => pad + ((value + domain) / (2 * domain)) * (width - pad * 2);
  const tickStep = domain > 14 ? 4 : 2;
  const ticks: number[] = [];
  for (let value = -domain; value <= domain; value += tickStep) ticks.push(value);

  const relation = a === b ? '=' : a > b ? '>' : '<';
  const distance = Math.abs(a - b);
  const met = a === -4 && result === 6;

  const reset = () => {
    setA(-3);
    setB(5);
    setOp('+');
    setView('move');
  };

  return (
    <>
      <LabWorkspace
        label="Number line workspace"
        controls={
          <>
            <LabChoice
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: 'move', label: 'Movement' },
                { value: 'compare', label: 'Compare' },
              ]}
            />
            <LabRange label="First integer a" value={a} min={-10} max={10} onChange={setA} />
            <LabRange label="Second integer b" value={b} min={-10} max={10} onChange={setB} />
            {view === 'move' ? (
              <LabChoice
                label="Operation"
                value={op}
                onChange={setOp}
                options={[
                  { value: '+', label: 'a + b' },
                  { value: '-', label: 'a − b' },
                ]}
              />
            ) : null}
            {view === 'move' ? (
              <LabReadout
                label="Result"
                value={`${signed(a)} ${op === '+' ? '+' : '−'} ${signed(b)} = ${signed(result)}`}
                hint={`${Math.abs(b)} step${Math.abs(b) === 1 ? '' : 's'} ${(op === '+' ? b >= 0 : b < 0) ? 'right' : 'left'} from ${signed(a)}.`}
              />
            ) : (
              <>
                <LabReadout label="Comparison" value={`${signed(a)} ${relation} ${signed(b)}`} />
                <LabReadout label="Distance" value={`${distance} unit${distance === 1 ? '' : 's'}`} hint="Distance is always positive." />
              </>
            )}
            <LabReset onClick={reset} />
          </>
        }
      >
        <svg viewBox={`0 0 ${width} 240`} role="img" aria-label={`Number line showing ${a} ${op} ${b} and the result ${result}`}>
          <title>{`Number line from ${-domain} to ${domain}`}</title>
          <line x1={pad} y1={130} x2={width - pad} y2={130} stroke={ink2} strokeWidth={1.5} />
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={x(tick)} y1={124} x2={x(tick)} y2={136} stroke={muted} />
              <text x={x(tick)} y={154} textAnchor="middle" fontSize={10} fill={ink2}>
                {signed(tick)}
              </text>
            </g>
          ))}
          {view === 'move' && b !== 0 ? (
            <path
              d={`M ${x(a)} 106 Q ${(x(a) + x(result)) / 2} 56 ${x(result)} 106`}
              fill="none"
              stroke={accent}
              strokeWidth={1.6}
              strokeDasharray="4 3"
              markerEnd="url(#lab-arrow)"
            />
          ) : null}
          <defs>
            <marker id="lab-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 z" fill={accent} />
            </marker>
          </defs>
          <circle cx={x(a)} cy={130} r={6} fill={accent} />
          <text x={x(a)} y={112} textAnchor="middle" fontSize={12} fill={accent} fontWeight={600}>
            a = {signed(a)}
          </text>
          {view === 'compare' ? (
            <>
              <circle cx={x(b)} cy={130} r={6} fill={success} />
              <text x={x(b)} y={186} textAnchor="middle" fontSize={12} fill={success} fontWeight={600}>
                b = {signed(b)}
              </text>
              <line x1={x(a)} y1={200} x2={x(b)} y2={200} stroke={ink2} />
              <text x={(x(a) + x(b)) / 2} y={216} textAnchor="middle" fontSize={11} fill={ink2}>
                distance {distance}
              </text>
            </>
          ) : (
            <>
              <circle cx={x(result)} cy={130} r={6} fill={success} />
              <text x={x(result)} y={186} textAnchor="middle" fontSize={12} fill={success} fontWeight={600}>
                {signed(result)}
              </text>
              <text x={x(a)} y={200} textAnchor="middle" fontSize={10} fill={ink2}>
                start
              </text>
            </>
          )}
        </svg>
        <LabLegend
          items={[
            { label: 'Starting integer', mark: 'var(--accent)' },
            { label: view === 'compare' ? 'Second integer' : 'Result', mark: 'var(--success)' },
          ]}
        />
      </LabWorkspace>

      <LabExplanation>
        <p>
          A number line turns arithmetic into movement. Adding a positive integer moves right; adding a negative
          integer moves left. Subtraction is addition of the opposite, so <strong>{signed(a)} − {signed(b)}</strong> is
          the same as <strong>{signed(a)} + {signed(-b)}</strong>.
        </p>
        <p>
          The distance between two values is the absolute value of their difference:{' '}
          <span className="lab-formula">|a − b| = |{signed(a)} − ({signed(b)})| = {Math.abs(a - b)}</span>.
        </p>
        <LabSteps>
          <li>Start at {signed(a)}.</li>
          <li>
            {view === 'move'
              ? `${op === '+' ? 'Add' : 'Subtract'} ${signed(b)}: move ${Math.abs(b)} step${Math.abs(b) === 1 ? '' : 's'} ${(op === '+' ? b >= 0 : b < 0) ? 'right' : 'left'}.`
              : `Compare the positions: ${signed(a)} is ${relation === '=' ? 'the same as' : relation === '>' ? 'to the right of' : 'to the left of'} ${signed(b)}.`}
          </li>
          <li>
            {view === 'move'
              ? `The marker lands on ${signed(result)}.`
              : `The gap between them is ${distance} unit${distance === 1 ? '' : 's'}.`}
          </li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Start at −4 and make the result 6. Use a single operation and keep the first integer fixed."
        met={met}
        metText={`Solved: −4 ${op === '+' ? '+' : '−'} ${signed(b)} = 6.`}
        unmetText={a === -4 ? `The result is ${signed(result)}; adjust the second integer or the operation.` : 'Set the first integer to −4 to begin.'}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Fractions                                                               */
/* -------------------------------------------------------------------------- */

function FractionBar({
  value,
  denominator,
  color,
  label,
}: {
  value: number;
  denominator: number;
  color: string;
  label: string;
}) {
  const width = 420;
  const parts = Math.max(1, denominator);
  const shaded = Math.min(Math.abs(value), parts);
  return (
    <g>
      <text x={0} y={12} fontSize={11} fill={ink2}>
        {label}: {value}/{denominator}
      </text>
      {Array.from({ length: parts }, (_, index) => (
        <rect
          key={index}
          x={(index * width) / parts}
          y={20}
          width={width / parts - 1}
          height={42}
          rx={2}
          fill={index < shaded ? color : 'var(--surface-2)'}
          stroke={muted}
          strokeWidth={0.8}
        />
      ))}
    </g>
  );
}

function FractionCircle({
  numerator,
  denominator,
  color,
}: {
  numerator: number;
  denominator: number;
  color: string;
}) {
  const cx = 90;
  const cy = 90;
  const radius = 74;
  const parts = Math.max(1, denominator);
  const shaded = Math.min(numerator, parts);
  if (parts === 1) {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill={shaded >= 1 ? color : 'var(--surface-2)'}
        stroke={ink2}
        strokeWidth={1.2}
      />
    );
  }
  const slices = Array.from({ length: parts }, (_, index) => {
    const start = (-90 + (index * 360) / parts) * (Math.PI / 180);
    const end = (-90 + ((index + 1) * 360) / parts) * (Math.PI / 180);
    const x1 = cx + radius * Math.cos(start);
    const y1 = cy + radius * Math.sin(start);
    const x2 = cx + radius * Math.cos(end);
    const y2 = cy + radius * Math.sin(end);
    const large = 360 / parts > 180 ? 1 : 0;
    return (
      <path
        key={index}
        d={`M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`}
        fill={index < shaded ? color : 'var(--surface-2)'}
        stroke={muted}
        strokeWidth={0.8}
      />
    );
  });
  return (
    <g>
      {slices}
      <circle cx={cx} cy={cy} r={radius} fill="none" stroke={ink2} strokeWidth={1.2} />
    </g>
  );
}

export function FractionLaboratory({ completed, onComplete }: ExperimentViewProps) {
  const [n1, setN1] = useState(3);
  const [d1, setD1] = useState(4);
  const [n2, setN2] = useState(2);
  const [d2, setD2] = useState(4);
  const [op, setOp] = useState<'+' | '-'>('+');
  const [shape, setShape] = useState<'bar' | 'circle'>('bar');

  const changeDenominator = (first: boolean, next: number) => {
    const denominator = Math.max(1, next);
    if (first) {
      setD1(denominator);
      setN1((previous) => Math.min(previous, denominator));
    } else {
      setD2(denominator);
      setN2((previous) => Math.min(previous, denominator));
    }
  };

  const a = frac(n1, d1);
  const b = frac(n2, d2);
  const result = op === '+' ? add(a, b) : sub(a, b);
  const comparison = cmp(a, b);
  const equivalents = [1, 2, 3].map((factor) => `${n1 * factor}/${d1 * factor}`);
  const met = n1 > 0 && n2 > 0 && (n1 !== n2 || d1 !== d2) && eq(a, b);

  const reset = () => {
    setN1(3);
    setD1(4);
    setN2(2);
    setD2(4);
    setOp('+');
    setShape('bar');
  };

  return (
    <>
      <LabWorkspace
        label="Fraction workspace"
        controls={
          <>
            <LabChoice
              label="Model"
              value={shape}
              onChange={setShape}
              options={[
                { value: 'bar', label: 'Bars' },
                { value: 'circle', label: 'Circles' },
              ]}
            />
            <LabRange label="First numerator" value={n1} min={0} max={d1} onChange={setN1} />
            <LabRange label="First denominator" value={d1} min={1} max={16} onChange={(value) => changeDenominator(true, value)} />
            <LabRange label="Second numerator" value={n2} min={0} max={d2} onChange={setN2} />
            <LabRange label="Second denominator" value={d2} min={1} max={16} onChange={(value) => changeDenominator(false, value)} />
            <LabChoice
              label="Combine"
              value={op}
              onChange={setOp}
              options={[
                { value: '+', label: 'Add' },
                { value: '-', label: 'Subtract' },
              ]}
            />
            <LabReadout
              label="Comparison"
              value={`${fractionToString(a)} ${comparison === 0 ? '=' : comparison > 0 ? '>' : '<'} ${fractionToString(b)}`}
              hint={`Decimal values ${formatNumber(toDecimal(a), 4)} and ${formatNumber(toDecimal(b), 4)}.`}
            />
            <LabReadout
              label={op === '+' ? 'Sum' : 'Difference'}
              value={`${fractionToString(a)} ${op === '+' ? '+' : '−'} ${fractionToString(b)} = ${fractionToString(result)}`}
              hint={`= ${formatNumber(toDecimal(result), 4)}`}
            />
            <LabReset onClick={reset} />
          </>
        }
      >
        {shape === 'bar' ? (
          <svg viewBox="0 0 440 250" role="img" aria-label={`Fraction bars for ${fractionToString(a)} and ${fractionToString(b)}`}>
            <FractionBar value={n1} denominator={d1} color={accent} label="First fraction" />
            <g transform="translate(0 82)">
              <FractionBar value={n2} denominator={d2} color={success} label="Second fraction" />
            </g>
            <g transform="translate(0 164)">
              <FractionBar
                value={result.n < 0 ? 0 : Math.min(result.n, result.d)}
                denominator={result.d}
                color={ink2}
                label={op === '+' ? 'Sum' : 'Difference'}
              />
            </g>
            {result.n < 0 ? (
              <text x={0} y={244} fontSize={10} fill={ink2}>
                The difference is negative, so no part of a whole bar can be shaded. The exact value is{' '}
                {fractionToString(result)}.
              </text>
            ) : Math.abs(result.n) > result.d ? (
              <text x={0} y={244} fontSize={10} fill={ink2}>
                The result is greater than one whole; only the first whole is shaded above.
              </text>
            ) : null}
          </svg>
        ) : (
          <svg viewBox="0 0 400 210" role="img" aria-label="Circular models of the two fractions">
            <g transform="translate(20 10)">
              <FractionCircle numerator={n1} denominator={d1} color={accent} />
              <text x={90} y={182} textAnchor="middle" fontSize={10} fill={ink2}>
                {n1}/{d1}
              </text>
            </g>
            <g transform="translate(210 10)">
              <FractionCircle numerator={n2} denominator={d2} color={success} />
              <text x={90} y={182} textAnchor="middle" fontSize={10} fill={ink2}>
                {n2}/{d2}
              </text>
            </g>
            <text x={200} y={205} textAnchor="middle" fontSize={10} fill={ink2}>
              {op === '+' ? 'Sum' : 'Difference'} = {fractionToString(result)}
            </text>
          </svg>
        )}
        <LabNote>
          Equivalent to {fractionToString(a)}: {equivalents.join(', ')}. Multiplying the numerator and denominator by
          the same non-zero number never changes the value.
        </LabNote>
      </LabWorkspace>

      <LabExplanation>
        <p>
          A fraction <span className="lab-formula">a/b</span> means <em>a</em> of <em>b</em> equal parts. The
          denominator names the size of each part; the numerator counts how many you have. Two fractions with
          different numerators and denominators can still name the same amount — they are equivalent.
        </p>
        <p>
          To add or subtract, rewrite both fractions over a common denominator. For comparison, cross products give{' '}
          <span className="lab-formula">{n1} × {d2} = {n1 * d2}</span> and{' '}
          <span className="lab-formula">{n2} × {d1} = {n2 * d1}</span>. Combining the two values gives{' '}
          <span className="lab-formula">
            {fractionToString(a)} {op === '+' ? '+' : '−'} {fractionToString(b)} = {fractionToString(result)}
          </span>.
        </p>
        <LabSteps>
          <li>
            Compare by cross products: {n1} × {d2} = {n1 * d2} and {n2} × {d1} = {n2 * d1}.
          </li>
          <li>Since {n1 * d2} {comparison === 0 ? '=' : comparison > 0 ? '>' : '<'} {n2 * d1}, the relation is {fractionToString(a)} {comparison === 0 ? '=' : comparison > 0 ? '>' : '<'} {fractionToString(b)}.</li>
          <li>Shade {n1} of {d1} parts, then {n2} of {d2} parts, and count the combined shaded amount.</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Build two fractions that are written differently but have exactly the same value, for example 1/2 and 2/4."
        met={met}
        metText={`${fractionToString(a)} and ${fractionToString(b)} are equivalent fractions.`}
        unmetText={
          comparison === 0 && n1 === n2 && d1 === d2
            ? 'Both fractions are identical — change one numerator and denominator together.'
            : 'Adjust the four values until the two fractions have equal value.'
        }
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Decimals                                                                */
/* -------------------------------------------------------------------------- */

export function DecimalPlaceValue({ completed, onComplete }: ExperimentViewProps) {
  const [value, setValue] = useState(0.37);
  const digits = placeValueDigits(value);
  const tenths = digits.find((digit) => digit.key === 'tenths')?.digit ?? 0;
  const hundredths = digits.find((digit) => digit.key === 'hundredths')?.digit ?? 0;
  const fractionalHundredths = Math.round((value - Math.floor(value)) * 100);
  const met = tenths === 7 && hundredths === 0;

  const scale = (factor: number) => {
    setValue((previous) => Math.min(9999.999, Math.max(0, Number((previous * factor).toFixed(3)))));
  };

  const reset = () => setValue(0.37);

  return (
    <>
      <LabWorkspace
        label="Decimal place value workspace"
        controls={
          <>
            <LabNumber
              label="Decimal value"
              value={Number(value.toFixed(3))}
              onChange={(next) => setValue(Math.min(9999.999, Math.max(0, next)))}
              min={0}
              max={9999.999}
              step={0.001}
              hint="Use up to three decimal places."
            />
            <LabRange label="Adjust near zero" value={Number(value.toFixed(3))} min={0} max={10} step={0.001} onChange={setValue} />
            <div className="lab-choice" role="group" aria-label="Multiply or divide by a power of ten">
              <button type="button" onClick={() => scale(10)}>× 10</button>
              <button type="button" onClick={() => scale(100)}>× 100</button>
              <button type="button" onClick={() => scale(0.1)}>÷ 10</button>
              <button type="button" onClick={() => scale(0.01)}>÷ 100</button>
            </div>
            <LabReadout
              label="Expanded form"
              value={`${Math.floor(value)} + ${tenths}/10 + ${hundredths}/100 + ${digits[6].digit}/1000`}
            />
            <LabReadout label="Mixed fraction" value={`${Math.floor(value)} ${fractionalHundredths}/100`} hint={`Decimal ${value.toFixed(3)}`} />
            <LabReset onClick={reset} />
          </>
        }
      >
        <table className="lab-place-table">
          <caption>Place value chart — each column is ten times the column to its right.</caption>
          <thead>
            <tr>
              {digits.map((digit) => (
                <th key={digit.key} scope="col" className={digit.place < 1 ? 'decimal' : ''}>
                  {digit.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {digits.map((digit) => (
                <td key={digit.key} className={digit.place < 1 ? 'decimal' : ''}>
                  {digit.digit}
                </td>
              ))}
            </tr>
            <tr>
              {digits.map((digit) => (
                <td key={digit.key} className="value">
                  {formatNumber(digit.contribution, 3)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        <div className="lab-decimal-grid">
          <svg viewBox="0 0 330 330" role="img" aria-label={`Hundredths grid with ${fractionalHundredths} of 100 squares shaded`}>
            <title>{`${value.toFixed(2)} means ${fractionalHundredths} hundredths`}</title>
            {Array.from({ length: 100 }, (_, index) => {
              const row = Math.floor(index / 10);
              const column = index % 10;
              return (
                <rect
                  key={index}
                  x={10 + column * 31}
                  y={10 + row * 31}
                  width={29}
                  height={29}
                  rx={2}
                  fill={index < fractionalHundredths ? accent : 'var(--surface-2)'}
                  stroke={muted}
                  strokeWidth={0.6}
                />
              );
            })}
            <text x={10} y={324} fontSize={10} fill={ink2}>
              {fractionalHundredths} of 100 squares = {fractionalHundredths}/100 = {(fractionalHundredths / 100).toFixed(2)}
            </text>
          </svg>
          <div className="lab-decimal-notes">
            <p>
              <strong>{value.toFixed(3)}</strong> = {digits[0].digit} thousands + {digits[1].digit} hundreds +{' '}
              {digits[2].digit} tens + {digits[3].digit} ones + {tenths} tenths + {hundredths} hundredths +{' '}
              {digits[6].digit} thousandths.
            </p>
            <p>
              Multiplying by 10 moves every digit one column left and the decimal point one place right. Dividing by
              10 does the reverse.
            </p>
            <p className="small muted">The grid shades the fractional part only; whole numbers are shown in the table.</p>
          </div>
        </div>
      </LabWorkspace>

      <LabExplanation>
        <p>
          The digits after the decimal point are fractions in disguise. The first place is tenths (1/10), the second
          hundredths (1/100), the third thousandths (1/1000). Each place is one tenth of the place on its left.
        </p>
        <p>
          <span className="lab-formula">0.37 = 3/10 + 7/100 = 37/100</span>. Moving the point is not decoration: it
          records multiplication or division by a power of ten.
        </p>
        <LabSteps>
          <li>Read the whole-number part: {Math.floor(value)}.</li>
          <li>Read the decimal part digit by digit from left to right: {tenths} tenths, {hundredths} hundredths, {digits[6].digit} thousandths.</li>
          <li>Add the contributions: {digits[4].contribution} + {digits[5].contribution} + {digits[6].contribution} = {formatNumber(value - Math.floor(value), 3)}.</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Make a decimal number with 7 in the tenths place and 0 in the hundredths place."
        met={met}
        metText={`${value.toFixed(3)} has 7 tenths and 0 hundredths.`}
        unmetText="Adjust the value until the tenths digit is 7 and the hundredths digit is 0."
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Ratio                                                                   */
/* -------------------------------------------------------------------------- */

export function RatioProportion({ completed, onComplete }: ExperimentViewProps) {
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [c, setC] = useState(4);
  const [d, setD] = useState(6);

  const simplify = (x: number, y: number) => {
    const factor = gcd(x, y);
    return `${x / factor} : ${y / factor}`;
  };
  const first = simplify(a, b);
  const proportional = a * d === c * b;
  const order = a * d === c * b ? '=' : a * d > c * b ? '>' : '<';
  const multiples = [1, 2, 3].map((factor) => `${a * factor} : ${b * factor}`);
  const met = first === '2 : 3' && a > 10 && b > 10;

  const reset = () => {
    setA(2);
    setB(3);
    setC(4);
    setD(6);
  };

  const blockRows = (count: number, color: string, label: string) => (
    <g>
      <text x={0} y={12} fontSize={11} fill={ink2}>{label}: {count}</text>
      {Array.from({ length: Math.min(count, 36) }, (_, index) => (
        <rect
          key={index}
          x={(index % 18) * 23}
          y={20 + Math.floor(index / 18) * 23}
          width={20}
          height={20}
          rx={2}
          fill={color}
          opacity={0.82}
          stroke={muted}
          strokeWidth={0.5}
        />
      ))}
    </g>
  );

  return (
    <>
      <LabWorkspace
        label="Ratio workspace"
        controls={
          <>
            <LabRange label="First quantity a" value={a} min={1} max={24} onChange={setA} />
            <LabRange label="Second quantity b" value={b} min={1} max={24} onChange={setB} />
            <LabReadout label={`Ratio a : b`} value={`${a} : ${b}`} hint={`Simplified: ${first}`} />
            <LabReadout label="Equivalent ratios" value={multiples.join(', ')} hint="Multiply both terms by the same number." />
            <div className="lab-separator" />
            <LabRange label="Compare with c" value={c} min={1} max={24} onChange={setC} />
            <LabRange label="Compare with d" value={d} min={1} max={24} onChange={setD} />
            <LabReadout
              label="Proportion check"
              value={`${a} : ${b} ${proportional ? '=' : '≠'} ${c} : ${d}`}
              hint={`Cross products: ${a} × ${d} = ${a * d}; ${c} × ${b} = ${c * b}.`}
            />
            <LabReset onClick={reset} />
          </>
        }
      >
        <svg viewBox="0 0 430 250" role="img" aria-label={`Blocks showing the ratio ${a} to ${b}`}>
          {blockRows(a, accent, 'a')}
          <g transform="translate(0 92)">
            {blockRows(b, success, 'b')}
          </g>
          <text x={0} y={228} fontSize={11} fill={ink}>
            {a} : {b} simplifies to {first} — divide both terms by {gcd(a, b)}.
          </text>
          <text x={0} y={244} fontSize={10} fill={ink2}>
            {a} : {b} {order === '=' ? 'is the same ratio as' : order === '>' ? 'is a larger ratio than' : 'is a smaller ratio than'} {c} : {d}.
          </text>
        </svg>
      </LabWorkspace>

      <LabExplanation>
        <p>
          A ratio compares two quantities of the same kind. <strong>{a} : {b}</strong> means that for every {a} parts
          of the first quantity there are {b} parts of the second. Multiplying or dividing both terms by the same
          non-zero number gives an equivalent ratio.
        </p>
        <p>
          Four quantities are in proportion when two ratios are equal:{' '}
          <span className="lab-formula">a : b = c : d ⇔ ad = bc</span>. Cross products turn a proportion into a
          statement about ordinary numbers.
        </p>
        <LabSteps>
          <li>Simplify {a} : {b} by dividing both terms by their HCF, {gcd(a, b)}, giving {first}.</li>
          <li>Compare the two ratios with cross products: {a} × {d} = {a * d} and {c} × {b} = {c * b}.</li>
          <li>{proportional ? 'The cross products are equal, so the ratios form a proportion.' : 'The cross products differ, so the ratios are not in proportion.'}</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Make a ratio equivalent to 2 : 3 in which both terms are greater than 10."
        met={met}
        metText={`${a} : ${b} simplifies to 2 : 3 and both terms exceed 10.`}
        unmetText={first === '2 : 3' ? 'The ratio is correct but one term is 10 or less.' : 'Keep the simplified ratio at 2 : 3 while increasing both quantities.'}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Percentages                                                             */
/* -------------------------------------------------------------------------- */

export function PercentageVisualiser({ completed, onComplete }: ExperimentViewProps) {
  const [percent, setPercent] = useState(25);
  const [total, setTotal] = useState(200);

  const shaded = Math.max(0, Math.min(100, Math.round(percent)));
  const fractionFactor = gcd(shaded, 100);
  const fractionText = shaded === 0 ? '0' : `${shaded / fractionFactor}/${100 / fractionFactor}`;
  const amount = (total * percent) / 100;
  const met = percent === 25 && total === 180;

  const reset = () => {
    setPercent(25);
    setTotal(200);
  };

  return (
    <>
      <LabWorkspace
        label="Percentage workspace"
        controls={
          <>
            <LabRange label="Percentage" value={percent} min={0} max={100} onChange={setPercent} suffix="%" />
            <LabNumber
              label="Total quantity"
              value={total}
              onChange={setTotal}
              min={0}
              max={100000}
              step={1}
              hint="Any non-negative amount."
            />
            <LabReadout label="Fraction" value={fractionText} hint={`${shaded}/100 in simplest form.`} />
            <LabReadout label="Decimal" value={String(shaded / 100)} />
            <LabReadout
              label="Calculation"
              value={`${percent}% of ${total} = ${formatNumber(amount, 2)}`}
              hint={`${percent}/100 × ${total}`}
            />
            <LabReset onClick={reset} />
          </>
        }
      >
        <svg viewBox="0 0 360 380" role="img" aria-label={`Grid with ${shaded} of 100 squares shaded for ${percent} percent`}>
          <title>{`${percent} percent is ${shaded} of 100 squares`}</title>
          {Array.from({ length: 100 }, (_, index) => {
            const row = Math.floor(index / 10);
            const column = index % 10;
            return (
              <rect
                key={index}
                x={10 + column * 34}
                y={10 + row * 34}
                width={32}
                height={32}
                rx={2}
                fill={index < shaded ? accent : 'var(--surface-2)'}
                stroke={muted}
                strokeWidth={0.6}
                opacity={index < shaded ? 0.85 : 1}
              />
            );
          })}
          <text x={10} y={368} fontSize={10} fill={ink2}>
            {shaded} of 100 squares shaded = {percent}% = {fractionText} = {shaded / 100}
          </text>
        </svg>
        <LabNote>
          Percent means “per hundred”, so the whole grid is 100%. The same percentage can describe any total: 25% of
          200 is 50, and 25% of 180 is 45, because the fraction 25/100 is applied to a different whole.
        </LabNote>
      </LabWorkspace>

      <LabExplanation>
        <p>
          A percentage is a fraction with denominator 100. <span className="lab-formula">{percent}% = {percent}/100 = {percent / 100}</span>.
          The grid makes the denominator visible: every square is one hundredth of the whole.
        </p>
        <p>
          To find a percentage of a quantity, multiply the quantity by the percentage written as a fraction or
          decimal: <span className="lab-formula">{percent}/100 × {total} = {formatNumber(amount, 2)}</span>.
        </p>
        <LabSteps>
          <li>Write the percentage as a fraction: {percent}% = {percent}/100.</li>
          <li>Divide the total into 100 equal parts: {total} ÷ 100 = {formatNumber(total / 100, 2)}.</li>
          <li>Take {percent} of those parts: {formatNumber(total / 100, 2)} × {percent} = {formatNumber(amount, 2)}.</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Choose a percentage and a total so that 25% of the total is exactly 45."
        met={met}
        metText={`25% of ${total} is 45.`}
        unmetText={`Currently ${percent}% of ${total} is ${formatNumber(amount, 2)}.`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}
