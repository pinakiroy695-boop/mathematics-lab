import { useMemo, useState } from 'react';
import {
  ChallengeCard,
  LabChoice,
  LabExplanation,
  LabNumber,
  LabRange,
  LabReadout,
  LabReset,
  LabSteps,
  LabWorkspace,
} from '../components/controls';
import type { ExperimentViewProps } from './types';
import {
  add,
  cmp,
  div,
  eq,
  frac,
  fractionToString,
  mul,
  sub,
  toDecimal,
} from '../../mathematics/fractions';
import type { Fraction } from '../../types';
import {
  factoriseTerms,
  formatNumber,
  parseTwoTermExpression,
} from '../math';

const ink = 'var(--ink)';
const ink2 = 'var(--ink-2)';
const accent = 'var(--accent)';
const success = 'var(--success)';
const muted = 'var(--line-strong)';

const signed = (value: number) => (value < 0 ? `−${Math.abs(value)}` : String(value));

/* -------------------------------------------------------------------------- */
/* 1. Rational numbers                                                        */
/* -------------------------------------------------------------------------- */

type RationalOp = '+' | '-' | '×' | '÷';

export function RationalNumberExplorer({ completed, onComplete }: ExperimentViewProps) {
  const [p1, setP1] = useState(-3);
  const [q1, setQ1] = useState(4);
  const [p2, setP2] = useState(1);
  const [q2, setQ2] = useState(2);
  const [op, setOp] = useState<RationalOp>('+');

  const a = frac(p1, q1);
  const b = frac(p2, q2);
  const av = toDecimal(a);
  const bv = toDecimal(b);

  const result = useMemo<Fraction | null>(() => {
    try {
      if (op === '+') return add(a, b);
      if (op === '-') return sub(a, b);
      if (op === '×') return mul(a, b);
      return div(a, b);
    } catch {
      return null;
    }
  }, [a, b, op]);

  const domain = Math.min(8, Math.max(2, Math.ceil(Math.max(Math.abs(av), Math.abs(bv)) + 1)));
  const width = 480;
  const pad = 26;
  const x = (value: number) => pad + ((value + domain) / (2 * domain)) * (width - pad * 2);
  const midpoint = div(add(a, b), frac(2));
  const comparison = cmp(a, b);
  const met =
    q1 > 0 &&
    q2 > 0 &&
    eq(a, b) &&
    (p1 !== p2 || q1 !== q2) &&
    av !== 0;

  const reset = () => {
    setP1(-3);
    setQ1(4);
    setP2(1);
    setQ2(2);
    setOp('+');
  };

  return (
    <>
      <LabWorkspace
        label="Rational number workspace"
        controls={
          <>
            <LabNumber label="First numerator" value={p1} onChange={setP1} min={-20} max={20} step={1} />
            <LabRange label="First denominator" value={q1} min={1} max={12} onChange={setQ1} />
            <LabNumber label="Second numerator" value={p2} onChange={setP2} min={-20} max={20} step={1} />
            <LabRange label="Second denominator" value={q2} min={1} max={12} onChange={setQ2} />
            <LabChoice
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
            <LabReadout
              label="Values"
              value={`${fractionToString(a)} = ${formatNumber(av, 4)} · ${fractionToString(b)} = ${formatNumber(bv, 4)}`}
            />
            <LabReadout label="Comparison" value={`${fractionToString(a)} ${comparison === 0 ? '=' : comparison > 0 ? '>' : '<'} ${fractionToString(b)}`} />
            <LabReadout
              label="Result"
              value={result ? `${fractionToString(a)} ${op} ${fractionToString(b)} = ${fractionToString(result)}` : 'Division by zero is undefined'}
              hint={result ? `Decimal ${formatNumber(toDecimal(result), 4)}` : 'Change the second numerator.'}
            />
            <LabReset onClick={reset} />
          </>
        }
      >
        <svg viewBox={`0 0 ${width} 200`} role="img" aria-label="Number line showing both rational numbers">
          <line x1={pad} y1={110} x2={width - pad} y2={110} stroke={ink2} strokeWidth={1.5} />
          {Array.from({ length: domain * 2 + 1 }, (_, index) => index - domain).map((tick) => (
            <g key={tick}>
              <line x1={x(tick)} y1={104} x2={x(tick)} y2={116} stroke={muted} />
              <text x={x(tick)} y={134} textAnchor="middle" fontSize={10} fill={ink2}>
                {signed(tick)}
              </text>
            </g>
          ))}
          <circle cx={x(av)} cy={110} r={6} fill={accent} />
          <text x={x(av)} y={92} textAnchor="middle" fontSize={11} fill={accent} fontWeight={600}>
            {fractionToString(a)}
          </text>
          <circle cx={x(bv)} cy={110} r={6} fill={success} />
          <text x={x(bv)} y={168} textAnchor="middle" fontSize={11} fill={success} fontWeight={600}>
            {fractionToString(b)}
          </text>
          <circle cx={x(toDecimal(midpoint))} cy={110} r={3.5} fill={ink2} />
          <text x={x(toDecimal(midpoint))} y={188} textAnchor="middle" fontSize={9} fill={ink2}>
            midpoint {fractionToString(midpoint)}
          </text>
        </svg>
      </LabWorkspace>

      <LabExplanation>
        <p>
          A rational number is any number that can be written as p/q with q ≠ 0. On the number line, larger values lie
          to the right. Equivalent fractions such as {fractionToString(a)} and {fractionToString(frac(p1 * 2, q1 * 2))}{' '}
          name the same point.
        </p>
        <p>
          Add and subtract over a common denominator; multiply straight across; divide by multiplying by the
          reciprocal. The sign belongs with the numerator.
        </p>
        <LabSteps>
          <li>
            Write both over the common denominator {q1 * q2}: {fractionToString(a)} = {a.n * b.d}/{q1 * q2} and{' '}
            {fractionToString(b)} = {b.n * a.d}/{q1 * q2}.
          </li>
          <li>
            {op === '+' || op === '-'
              ? `${op === '+' ? 'Add' : 'Subtract'} the numerators and keep the denominator.`
              : op === '×'
                ? 'Multiply numerators together and denominators together.'
                : 'Invert the second fraction and multiply.'}
          </li>
          <li>{result ? `The exact result is ${fractionToString(result)}.` : 'The second fraction is zero, so the quotient does not exist.'}</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Create two rational numbers that are written differently but are equal in value."
        met={met}
        metText={`${fractionToString(a)} and ${fractionToString(b)} are equivalent, but written differently.`}
        unmetText={
          comparison === 0 && p1 === p2 && q1 === q2
            ? 'Both fractions are identical — change both parts of one fraction.'
            : 'Adjust the numerators and denominators until the two fractions are equal.'
        }
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Linear equations                                                        */
/* -------------------------------------------------------------------------- */

interface LinearState {
  a: number;
  b: number;
  c: number;
}

const LINEAR_PRESETS = [
  { label: '3x + 5 = 20', a: 3, b: 5, c: 20 },
  { label: '2x − 4 = 10', a: 2, b: -4, c: 10 },
  { label: '5x + 2 = 12', a: 5, b: 2, c: 12 },
];

const numberText = (value: number) =>
  Number.isInteger(value) ? String(value) : String(Number(value.toFixed(3)));

function expressionText(a: number, b: number): string {
  if (a === 0) return numberText(b);
  const coefficient = a === 1 ? '' : a === -1 ? '−' : numberText(a);
  if (b === 0) return `${coefficient}x`;
  return `${coefficient}x ${b > 0 ? '+' : '−'} ${numberText(Math.abs(b))}`;
}

export function LinearEquationSolver({ completed, onComplete }: ExperimentViewProps) {
  const [presetIndex, setPresetIndex] = useState(0);
  const origin = LINEAR_PRESETS[presetIndex];
  const [state, setState] = useState<LinearState>({ a: 3, b: 5, c: 20 });
  const [amount, setAmount] = useState(5);
  const [log, setLog] = useState<string[]>(['3x + 5 = 20']);
  const [error, setError] = useState('');

  const solved = Math.abs(state.a - 1) < 1e-9 && Math.abs(state.b) < 1e-9;
  const solution = solved ? state.c : null;
  const checkLeft = solution === null ? null : origin.a * solution + origin.b;
  const met = solved;

  const choosePreset = (index: number) => {
    const preset = LINEAR_PRESETS[index];
    setPresetIndex(index);
    setState({ a: preset.a, b: preset.b, c: preset.c });
    setLog([preset.label]);
    setAmount(Math.abs(preset.b) || 1);
    setError('');
  };

  const apply = (operation: 'add' | 'subtract' | 'multiply' | 'divide') => {
    if (!Number.isFinite(amount)) {
      setError('Enter a finite number.');
      return;
    }
    if (operation === 'divide' && amount === 0) {
      setError('Division by zero is undefined.');
      return;
    }
    if (operation === 'multiply' && amount === 0) {
      setError('Multiplying by zero destroys the equation.');
      return;
    }
    if (operation === 'divide' && Math.abs(state.a) < 1e-9) {
      setError('The variable has cancelled out, so dividing cannot recover it.');
      return;
    }
    const next: LinearState =
      operation === 'add'
        ? { a: state.a, b: state.b + amount, c: state.c + amount }
        : operation === 'subtract'
          ? { a: state.a, b: state.b - amount, c: state.c - amount }
          : operation === 'multiply'
            ? { a: state.a * amount, b: state.b * amount, c: state.c * amount }
            : { a: state.a / amount, b: state.b / amount, c: state.c / amount };
    setState(next);
    setLog((previous) => [
      ...previous,
      `${operation === 'add' ? 'Add' : operation === 'subtract' ? 'Subtract' : operation === 'multiply' ? 'Multiply by' : 'Divide by'} ${numberText(amount)} on both sides → ${expressionText(next.a, next.b)} = ${numberText(next.c)}`,
    ]);
    setError('');
  };

  const quickSubtract = () => {
    if (Math.abs(state.b) < 1e-9) {
      setError('There is no constant left to remove.');
      return;
    }
    const value = -state.b;
    setAmount(value);
    const next = { ...state, b: 0, c: state.c + value };
    setState(next);
    setLog((previous) => [...previous, `Add ${numberText(value)} to both sides → ${expressionText(next.a, next.b)} = ${numberText(next.c)}`]);
    setError('');
  };

  const quickDivide = () => {
    if (Math.abs(state.a) < 1e-9 || Math.abs(state.a - 1) < 1e-9) {
      setError('The variable is already isolated or has disappeared.');
      return;
    }
    const value = state.a;
    setAmount(value);
    const next = { a: state.a / value, b: state.b / value, c: state.c / value };
    setState(next);
    setLog((previous) => [
      ...previous,
      `Divide both sides by ${numberText(value)} → ${expressionText(next.a, next.b)} = ${numberText(next.c)}`,
    ]);
    setError('');
  };

  return (
    <>
      <LabWorkspace
        label="Linear equation workspace"
        controls={
          <>
            <LabChoice
              label="Equation"
              value={String(presetIndex)}
              onChange={(value) => choosePreset(Number(value))}
              options={LINEAR_PRESETS.map((preset, index) => ({ value: String(index), label: preset.label }))}
            />
            <LabReadout label="Current equation" value={`${expressionText(state.a, state.b)} = ${numberText(state.c)}`} />
            <LabNumber label="Number to use" value={amount} onChange={setAmount} min={-50} max={50} step={1} />
            <div className="lab-choice" role="group" aria-label="Apply an operation to both sides">
              <button type="button" onClick={() => apply('add')}>Add</button>
              <button type="button" onClick={() => apply('subtract')}>Subtract</button>
              <button type="button" onClick={() => apply('multiply')}>Multiply</button>
              <button type="button" onClick={() => apply('divide')}>Divide</button>
            </div>
            <div className="lab-choice" role="group" aria-label="Useful next steps">
              <button type="button" onClick={quickSubtract}>Remove the constant</button>
              <button type="button" onClick={quickDivide}>Divide by the coefficient</button>
              <button type="button" onClick={() => choosePreset(presetIndex)}>Reset</button>
            </div>
            {error ? <p className="form-error" role="alert">{error}</p> : null}
            <LabReadout
              label="Solution"
              value={solution === null ? 'Not isolated yet' : `x = ${numberText(solution)}`}
              hint={solution === null ? 'Use inverse operations on both sides.' : `Substituting back: ${numberText(checkLeft ?? 0)} = ${numberText(origin.c)}.`}
            />
          </>
        }
      >
        <svg viewBox="0 0 480 280" role="img" aria-label="Balance showing the current linear equation">
          <line x1={56} y1={80} x2={424} y2={80} stroke={ink} strokeWidth={2} />
          <line x1={240} y1={80} x2={240} y2={196} stroke={ink} strokeWidth={2} />
          <polygon points="204,226 276,226 240,196" fill={muted} />
          <line x1={112} y1={80} x2={112} y2={112} stroke={ink2} />
          <line x1={368} y1={80} x2={368} y2={112} stroke={ink2} />
          <rect x={46} y={112} width={132} height={9} rx={3} fill={muted} />
          <rect x={302} y={112} width={132} height={9} rx={3} fill={muted} />
          <rect x={58} y={64} width={108} height={32} rx={4} fill={accent} opacity={0.88} />
          <text x={112} y={85} textAnchor="middle" fontSize={12} fill="var(--lab-on-accent)" fontWeight={600}>
            {expressionText(state.a, state.b)}
          </text>
          <rect x={314} y={64} width={108} height={32} rx={4} fill={success} opacity={0.88} />
          <text x={368} y={85} textAnchor="middle" fontSize={12} fill="var(--lab-on-success)" fontWeight={600}>
            {numberText(state.c)}
          </text>
          <text x={240} y={250} textAnchor="middle" fontSize={10} fill={ink2}>
            Each operation is applied to both pans, so the beam stays level.
          </text>
        </svg>
        <LabReadout
          label="Verification"
          value={
            solution === null
              ? 'Solve for x first.'
              : `LHS = ${origin.a}(${numberText(solution)}) ${origin.b >= 0 ? '+' : '−'} ${Math.abs(origin.b)} = ${numberText(checkLeft ?? 0)}`
          }
          hint={solution === null ? undefined : `RHS = ${origin.c}. ${Math.abs((checkLeft ?? 0) - origin.c) < 1e-9 ? 'Both sides agree.' : 'The two sides do not agree yet.'}`}
        />
      </LabWorkspace>

      <LabExplanation>
        <p>
          A linear equation can be solved by undoing operations in reverse order. Remove the constant with addition or
          subtraction, then divide both sides by the coefficient of the variable. Every step is applied to both sides,
          so the solution set never changes.
        </p>
        <p>
          For <span className="lab-formula">ax + b = c</span>, the solution is{' '}
          <span className="lab-formula">x = (c − b) / a</span> when a ≠ 0. Substituting the value back into the
          original equation is the check.
        </p>
        <LabSteps>
          {log.slice(-6).map((line, index) => (
            <li key={`${line}-${index}`}>{line}</li>
          ))}
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Reduce the equation until x stands alone, then check the value by substitution."
        met={met}
        metText={`Solved and verified: x = ${numberText(state.c)}.`}
        unmetText={`Current equation: ${expressionText(state.a, state.b)} = ${numberText(state.c)}.`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Expression builder                                                      */
/* -------------------------------------------------------------------------- */

function termLabel(coefficient: number, variable = 'x'): string {
  if (coefficient === 0) return '0';
  if (coefficient === 1) return variable;
  if (coefficient === -1) return `−${variable}`;
  return `${coefficient < 0 ? '−' : ''}${Math.abs(coefficient)}${variable}`;
}

export function ExpressionBuilder({ completed, onComplete }: ExperimentViewProps) {
  const [first, setFirst] = useState(3);
  const [second, setSecond] = useState(-1);
  const [constant, setConstant] = useState(4);
  const [substitution, setSubstitution] = useState(2);

  const coefficient = first + second;
  const simplified = `${termLabel(coefficient)}${constant === 0 ? '' : ` ${constant > 0 ? '+' : '−'} ${Math.abs(constant)}`}`;
  const original = `${termLabel(first)} ${second < 0 ? '−' : '+'} ${termLabel(Math.abs(second))} ${constant < 0 ? '−' : '+'} ${Math.abs(constant)}`;
  const value = coefficient * substitution + constant;
  const met = coefficient === 2 && constant === 1;

  const reset = () => {
    setFirst(3);
    setSecond(-1);
    setConstant(4);
    setSubstitution(2);
  };

  return (
    <>
      <LabWorkspace
        label="Expression builder workspace"
        controls={
          <>
            <LabRange label="First x tiles" value={first} min={-6} max={6} onChange={setFirst} />
            <LabRange label="Second x tiles" value={second} min={-6} max={6} onChange={setSecond} />
            <LabRange label="Unit tiles" value={constant} min={-9} max={9} onChange={setConstant} />
            <LabRange label="Substitute x =" value={substitution} min={-5} max={5} onChange={setSubstitution} />
            <LabReadout label="Original expression" value={original} />
            <LabReadout label="Combined x terms" value={`${first} + (${second}) = ${coefficient}`} />
            <LabReadout label="Simplified" value={simplified} hint="Only like terms combine." />
            <LabReadout
              label={`At x = ${substitution}`}
              value={`${simplified} = ${value}`}
              hint="Substitution gives the same result before and after simplifying."
            />
            <LabReset onClick={reset} />
          </>
        }
      >
        <svg viewBox="0 0 460 260" role="img" aria-label={`Algebra tiles representing ${original}`}>
          <text x={0} y={14} fontSize={10} fill={ink2}>x tiles</text>
          {first !== 0
            ? Array.from({ length: Math.min(Math.abs(first), 12) }, (_, index) => (
                <g key={`a${index}`}>
                  <rect x={10 + index * 40} y={24} width={36} height={28} rx={3} fill={first > 0 ? accent : success} opacity={0.82} />
                  <text x={28 + index * 40} y={43} textAnchor="middle" fontSize={12} fill={first > 0 ? 'var(--lab-on-accent)' : 'var(--lab-on-success)'}>
                    {first > 0 ? '+x' : '−x'}
                  </text>
                </g>
              ))
            : null}
          {second !== 0
            ? Array.from({ length: Math.min(Math.abs(second), 12) }, (_, index) => (
                <g key={`b${index}`}>
                  <rect x={10 + index * 40} y={60} width={36} height={28} rx={3} fill={second > 0 ? accent : success} opacity={0.82} />
                  <text x={28 + index * 40} y={79} textAnchor="middle" fontSize={12} fill={second > 0 ? 'var(--lab-on-accent)' : 'var(--lab-on-success)'}>
                    {second > 0 ? '+x' : '−x'}
                  </text>
                </g>
              ))
            : null}
          <text x={0} y={118} fontSize={10} fill={ink2}>unit tiles</text>
          {constant !== 0
            ? Array.from({ length: Math.min(Math.abs(constant), 14) }, (_, index) => (
                <g key={`c${index}`}>
                  <rect x={10 + index * 30} y={128} width={26} height={26} rx={3} fill={constant > 0 ? accent : success} opacity={0.82} />
                  <text x={23 + index * 30} y={146} textAnchor="middle" fontSize={11} fill={constant > 0 ? 'var(--lab-on-accent)' : 'var(--lab-on-success)'}>
                    {constant > 0 ? '+1' : '−1'}
                  </text>
                </g>
              ))
            : null}
          <text x={0} y={202} fontSize={13} fill={ink} fontWeight={600}>{original}</text>
          <text x={0} y={222} fontSize={13} fill={ink} fontWeight={600}>= {simplified}</text>
          <text x={0} y={244} fontSize={10} fill={ink2}>
            {Math.min(Math.abs(first), Math.abs(second))} opposite pairs cancel; unlike terms stay separate.
          </text>
        </svg>
      </LabWorkspace>

      <LabExplanation>
        <p>
          Terms are like terms only when they have exactly the same variable part. {termLabel(first)} and{' '}
          {termLabel(second)} both contain x, so their coefficients combine: {first} + ({second}) = {coefficient}.
          The constant term cannot combine with them.
        </p>
        <p>
          <span className="lab-formula">ax + bx + c = (a + b)x + c</span>. Simplifying does not change the value of the
          expression for any particular x; substitution at x = {substitution} gives {value} either way.
        </p>
        <LabSteps>
          <li>Collect the x terms: {first}x + ({second})x = {coefficient}x.</li>
          <li>Collect the constants: {constant}.</li>
          <li>The simplified expression is {simplified}.</li>
          <li>Check at x = {substitution}: {coefficient} × {substitution} + {constant} = {value}.</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Build an expression that simplifies to exactly 2x + 1."
        met={met}
        metText={`${original} simplifies to ${simplified}.`}
        unmetText={`The simplified expression is ${simplified}; aim for 2x + 1.`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Identities                                                              */
/* -------------------------------------------------------------------------- */

type IdentityModel = 'sum' | 'difference' | 'squares';

export function IdentityVisualiser({ completed, onComplete }: ExperimentViewProps) {
  const [model, setModel] = useState<IdentityModel>('sum');
  const [a, setA] = useState(4);
  const [b, setB] = useState(2);

  const sum = (a + b) * (a + b);
  const difference = (a - b) * (a - b);
  const squares = a * a - b * b;
  const met = model === 'squares' && squares === 21;

  const scale = 300 / Math.max(1, model === 'squares' ? a : model === 'difference' ? Math.max(a, b) : a + b);
  const side = (value: number) => value * scale;

  const reset = () => {
    setModel('sum');
    setA(4);
    setB(2);
  };

  return (
    <>
      <LabWorkspace
        label="Identity visualiser workspace"
        controls={
          <>
            <LabChoice
              label="Identity"
              value={model}
              onChange={setModel}
              options={[
                { value: 'sum', label: '(a + b)²' },
                { value: 'difference', label: '(a − b)²' },
                { value: 'squares', label: 'a² − b²' },
              ]}
            />
            <LabRange label="Value of a" value={a} min={1} max={10} onChange={setA} />
            <LabRange label="Value of b" value={b} min={1} max={10} onChange={setB} />
            <LabReadout
              label="Numerical check"
              value={
                model === 'sum'
                  ? `(${a} + ${b})² = ${sum}`
                  : model === 'difference'
                    ? `(${a} − ${b})² = ${difference}`
                    : `${a}² − ${b}² = ${squares}`
              }
            />
            <LabReadout
              label="Expansion"
              value={
                model === 'sum'
                  ? `${a * a} + 2(${a}×${b}) + ${b * b} = ${sum}`
                  : model === 'difference'
                    ? `${a * a} − 2(${a}×${b}) + ${b * b} = ${difference}`
                    : `(${a} + ${b})(${a} − ${b}) = ${squares}`
              }
            />
            <LabReset onClick={reset} />
          </>
        }
      >
        <svg viewBox="0 0 380 340" role="img" aria-label={`Area model for ${model === 'sum' ? '(a + b) squared' : model === 'difference' ? '(a minus b) squared' : 'a squared minus b squared'}`}>
          {model === 'sum' ? (
            <>
              <rect x={20} y={20} width={side(a)} height={side(a)} fill={accent} opacity={0.72} />
              <rect x={20 + side(a)} y={20} width={side(b)} height={side(a)} fill={accent} opacity={0.34} />
              <rect x={20} y={20 + side(a)} width={side(a)} height={side(b)} fill={accent} opacity={0.34} />
              <rect x={20 + side(a)} y={20 + side(a)} width={side(b)} height={side(b)} fill={success} opacity={0.6} />
              <text x={20 + side(a) / 2} y={20 + side(a) / 2} textAnchor="middle" fontSize={11} fill="var(--lab-on-accent)">a²</text>
              <text x={20 + side(a) + side(b) / 2} y={20 + side(a) / 2} textAnchor="middle" fontSize={10} fill={ink}>ab</text>
              <text x={20 + side(a) / 2} y={20 + side(a) + side(b) / 2} textAnchor="middle" fontSize={10} fill={ink}>ab</text>
              <text x={20 + side(a) + side(b) / 2} y={20 + side(a) + side(b) / 2} textAnchor="middle" fontSize={10} fill="var(--lab-on-wash)">b²</text>
              <text x={20} y={318} fontSize={11} fill={ink2}>(a + b)² = a² + 2ab + b² = {a * a} + {2 * a * b} + {b * b}</text>
            </>
          ) : model === 'difference' ? (
            <>
              <rect x={20} y={20} width={side(Math.max(a, b))} height={side(Math.max(a, b))} fill="none" stroke={muted} strokeDasharray="4 3" />
              <rect x={20} y={20} width={side(Math.abs(a - b))} height={side(Math.abs(a - b))} fill={accent} opacity={0.68} />
              <text x={20 + side(Math.abs(a - b)) / 2} y={20 + side(Math.abs(a - b)) / 2} textAnchor="middle" fontSize={11} fill="var(--lab-on-accent)">
                |a − b|
              </text>
              <text x={20} y={318} fontSize={11} fill={ink2}>(a − b)² = a² − 2ab + b² = {a * a} − {2 * a * b} + {b * b} = {difference}</text>
              {a <= b ? (
                <text x={20} y={334} fontSize={10} fill={ink2}>a ≤ b here, so the drawn square has side |a − b|; its area is still (a − b)².</text>
              ) : null}
            </>
          ) : (
            <>
              <rect x={20} y={20} width={side(a)} height={side(a)} fill={accent} opacity={0.22} />
              <rect x={20 + side(a) - side(b)} y={20} width={side(b)} height={side(b)} fill="var(--surface)" stroke={muted} />
              <text x={20 + side(a) / 2} y={20 + side(a) / 2} textAnchor="middle" fontSize={11} fill={ink}>a²</text>
              <text x={20 + side(a) - side(b) / 2} y={20 + side(b) / 2} textAnchor="middle" fontSize={10} fill={ink2}>b²</text>
              <text x={20} y={318} fontSize={11} fill={ink2}>(a + b)(a − b) = ({a} + {b})({a} − {b}) = {squares}</text>
              <text x={20} y={334} fontSize={10} fill={ink2}>The L-shape left after removing b² has area a² − b².</text>
            </>
          )}
        </svg>
      </LabWorkspace>

      <LabExplanation>
        <p>
          An identity is true for every value of its variables. The area models show why the algebra cannot be
          shortened: <span className="lab-formula">(a + b)² = a² + 2ab + b²</span>, not a² + b², because the two
          rectangles of area ab are part of the large square.
        </p>
        <p>
          <span className="lab-formula">(a − b)² = a² − 2ab + b²</span> differs only in the middle sign, and{' '}
          <span className="lab-formula">a² − b² = (a + b)(a − b)</span> factors a difference of squares.
        </p>
        <LabSteps>
          <li>Choose a = {a} and b = {b}.</li>
          <li>
            {model === 'sum'
              ? `Area of the large square: (${a} + ${b})² = ${sum}.`
              : model === 'difference'
                ? `Area of the square with side a − b: (${a} − ${b})² = ${difference}.`
                : `Large square minus the small square: ${a * a} − ${b * b} = ${squares}.`}
          </li>
          <li>
            {model === 'sum'
              ? `The four pieces are a² = ${a * a}, two ab rectangles = ${2 * a * b}, and b² = ${b * b}; their total is ${sum}.`
              : model === 'difference'
                ? `Expanding gives a² − 2ab + b² = ${a * a} − ${2 * a * b} + ${b * b} = ${difference}.`
                : `Factorising gives (${a} + ${b})(${a} − ${b}) = ${squares}, matching the area.`}
          </li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="In the difference-of-squares model, adjust a and b until a² − b² equals 21."
        met={met}
        metText={`${a}² − ${b}² = 21.`}
        unmetText={`Currently ${a}² − ${b}² = ${squares}. Switch to a² − b² and keep adjusting.`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Factorisation                                                           */
/* -------------------------------------------------------------------------- */

export function FactorisationLaboratory({ completed, onComplete }: ExperimentViewProps) {
  const [raw, setRaw] = useState('12x^2 + 18x');
  const parsed = parseTwoTermExpression(raw);
  const factorisation = parsed
    ? factoriseTerms(parsed.coefficientA, parsed.powerA, parsed.coefficientB, parsed.powerB)
    : null;

  const met =
    Boolean(factorisation) &&
    ((parsed?.coefficientA === 12 && parsed?.powerA === 2 && parsed?.coefficientB === 18 && parsed?.powerB === 1) ||
      (parsed?.coefficientA === 18 && parsed?.powerA === 1 && parsed?.coefficientB === 12 && parsed?.powerB === 2));

  const reset = () => setRaw('12x^2 + 18x');

  return (
    <>
      <LabWorkspace
        label="Factorisation workspace"
        controls={
          <>
            <div className="lab-control">
              <label htmlFor="lab-factor-input">Two-term expression</label>
              <input
                id="lab-factor-input"
                className="input"
                value={raw}
                onChange={(event) => setRaw(event.target.value)}
                placeholder="12x^2 + 18x"
              />
              <span className="lab-control-hint">
                Supported form: two terms such as 12x^2 + 18x, 6x + 9, or 8x^3 − 12x.
              </span>
            </div>
            {!parsed ? (
              <p className="form-error" role="alert">
                Enter exactly two terms using x and whole-number coefficients, for example 12x^2 + 18x.
              </p>
            ) : !factorisation ? (
              <p className="form-error" role="alert">
                Those two terms share no common factor other than 1, so there is nothing to take out.
              </p>
            ) : (
              <>
                <LabReadout label="Original expression" value={factorisation.original} />
                <LabReadout
                  label="Common factor"
                  value={`${factorisation.commonCoefficient}${factorisation.commonPower ? `x${factorisation.commonPower > 1 ? `^${factorisation.commonPower}` : ''}` : ''}`}
                  hint={`HCF of the coefficients is ${factorisation.commonCoefficient}; lowest power of x is ${factorisation.commonPower}.`}
                />
                <LabReadout label="Factorised form" value={factorisation.factored} />
                <LabReadout
                  label="Check by expanding"
                  value={`${factorisation.factored.replace(/\^/g, '^')} = ${factorisation.original}`}
                  hint="Multiplying the factor back through the bracket returns the original expression."
                />
              </>
            )}
            <LabReset onClick={reset} />
          </>
        }
      >
        <svg viewBox="0 0 440 240" role="img" aria-label="Factorisation diagram">
          <rect x={20} y={20} width={400} height={54} rx={6} fill="var(--surface-2)" stroke={muted} />
          <text x={36} y={53} fontSize={14} fill={ink} fontWeight={600}>
            {factorisation ? factorisation.original : 'Enter a supported expression'}
          </text>
          <line x1={220} y1={84} x2={220} y2={112} stroke={ink2} />
          <polygon points="214,110 226,110 220,118" fill={ink2} />
          <rect x={20} y={126} width={400} height={54} rx={6} fill="var(--surface-2)" stroke={muted} />
          <text x={36} y={159} fontSize={14} fill={ink} fontWeight={600}>
            {factorisation ? factorisation.factored : '—'}
          </text>
          {factorisation ? (
            <>
              <text x={20} y={204} fontSize={10} fill={ink2}>
                Factor {factorisation.factor} × bracket ({factorisation.firstTerm} {factorisation.secondTerm})
              </text>
              <text x={20} y={222} fontSize={10} fill={ink2}>
                Expanding: {factorisation.original} — checked.
              </text>
            </>
          ) : null}
        </svg>
      </LabWorkspace>

      <LabExplanation>
        <p>
          Factorising is the reverse of expanding. Look for the highest common factor of the coefficients and the
          lowest power of each variable that appears in every term. Taking it out leaves a bracket whose expansion
          returns the original expression.
        </p>
        <p>
          <span className="lab-formula">ka + kb = k(a + b)</span>. A factorisation is correct only if expanding it
          gives back exactly the expression you started with.
        </p>
        <LabSteps>
          <li>Read the two terms and their coefficients.</li>
          <li>Take the HCF of the coefficients and the lowest power of x.</li>
          <li>Divide each term by the common factor and write the result in a bracket.</li>
          <li>Expand the bracket again to check; both forms must be identical.</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Factorise 12x² + 18x correctly."
        met={met}
        metText={factorisation ? `${factorisation.original} = ${factorisation.factored}.` : 'Correct factorisation.'}
        unmetText="Type 12x^2 + 18x and check that the factorised form expands back to it."
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}
