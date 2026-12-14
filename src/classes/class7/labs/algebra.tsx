import { useState } from 'react';
import { LabFrame, Range, NumberBox, Choice, Readout, Steps, Note } from './kit';

/* ------------------------------ Algebra tiles ----------------------------- */

export function TilesLab() {
  const [posX, setPosX] = useState(3);
  const [negX, setNegX] = useState(1);
  const [pos1, setPos1] = useState(4);
  const [neg1, setNeg1] = useState(6);

  const xCoef = posX - negX;
  const constant = pos1 - neg1;
  const parts: string[] = [];
  if (xCoef !== 0) parts.push(`${xCoef === 1 ? '' : xCoef === -1 ? '−' : xCoef}x`);
  if (constant !== 0) parts.push(`${constant > 0 && parts.length ? '+ ' : constant < 0 ? '− ' : ''}${Math.abs(constant)}`);
  const expression = parts.length ? parts.join(' ') : '0';

  const tile = (key: string, x: number, y: number, fill: string, label: string, wide = false) => (
    <g key={key}>
      <rect x={x} y={y} width={wide ? 46 : 26} height={26} rx={3} fill={fill} opacity={0.82} stroke="var(--line-strong)" />
      <text x={x + (wide ? 23 : 13)} y={y + 18} textAnchor="middle" fontSize={12} fill="#fff">{label}</text>
    </g>
  );

  const renderRow = (count: number, startY: number, fill: string, label: string, wide = false) =>
    Array.from({ length: Math.min(count, 14) }, (_, i) => tile(`${label}-${startY}-${i}`, 10 + i * (wide ? 52 : 32), startY, fill, label, wide));

  return (
    <LabFrame
      title="Algebra tile studio"
      note="Blue tiles are positive, red tiles are negative. One x tile and one −x tile cancel; one unit and one −unit also cancel."
      controls={
        <>
          <Range label="Positive x tiles" value={posX} min={0} max={8} onChange={setPosX} />
          <Range label="Negative x tiles" value={negX} min={0} max={8} onChange={setNegX} />
          <Range label="Positive unit tiles" value={pos1} min={0} max={12} onChange={setPos1} />
          <Range label="Negative unit tiles" value={neg1} min={0} max={12} onChange={setNeg1} />
          <Readout label="x terms" value={`${posX} − ${negX} = ${xCoef}x`} />
          <Readout label="Constants" value={`${pos1} − ${neg1} = ${constant}`} />
          <Readout label="Simplified" value={expression} />
        </>
      }
    >
      <svg viewBox="0 0 380 250" role="img" aria-label={`Tiles show the expression ${expression}`}>
        <text x={10} y={14} fontSize={11} fill="var(--ink-2)">x tiles</text>
        {renderRow(posX, 22, 'var(--vis-blue)', '+1x', true)}
        {renderRow(negX, 54, 'var(--vis-red)', '−1x', true)}
        <text x={10} y={110} fontSize={11} fill="var(--ink-2)">Unit tiles</text>
        {renderRow(pos1, 118, 'var(--vis-blue)', '+1')}
        {renderRow(neg1, 150, 'var(--vis-red)', '−1')}
        <text x={10} y={210} fontSize={14} fill="var(--ink)" fontWeight={600}>
          {posX}x − {negX}x + {pos1} − {neg1} = {expression}
        </text>
        <text x={10} y={232} fontSize={11} fill="var(--ink-2)">
          {Math.min(posX, negX)} x-pair{Math.min(posX, negX) === 1 ? '' : 's'} and {Math.min(pos1, neg1)} unit pair{Math.min(pos1, neg1) === 1 ? '' : 's'} cancel.
        </text>
      </svg>
      <Steps>
        <div>Collect the x tiles: {posX} positive and {negX} negative → {(posX - negX)}x.</div>
        <div>Collect the unit tiles: {pos1} positive and {neg1} negative → {pos1 - neg1}.</div>
        <div>The simplified expression is {expression}. Unlike terms (x and units) never combine.</div>
      </Steps>
    </LabFrame>
  );
}

/* ------------------------------ Balance scale ----------------------------- */

interface EqState {
  a: number;
  b: number;
  c: number;
  log: string[];
}

const START: EqState = { a: 1, b: 5, c: 12, log: ['x + 5 = 12'] };

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(4))));

function describe(a: number, b: number, c: number): string {
  const left: string[] = [];
  if (a !== 0) left.push(`${a === 1 ? '' : a === -1 ? '−' : fmt(a)}x`);
  if (b !== 0) left.push(`${left.length ? (b > 0 ? '+ ' : '− ') : b < 0 ? '−' : ''}${fmt(Math.abs(b))}`);
  return `${left.join(' ') || '0'} = ${fmt(c)}`;
}

export function BalanceLab() {
  const [state, setState] = useState<EqState>(START);
  const [history, setHistory] = useState<EqState[]>([]);
  const [amount, setAmount] = useState(5);
  const [message, setMessage] = useState('');

  const apply = (next: EqState, label: string) => {
    setHistory((h) => [...h, state]);
    setState({ ...next, log: [...state.log, label] });
    setMessage('');
  };

  const doOp = (op: 'add' | 'sub' | 'mul' | 'div') => {
    const n = amount;
    if (!Number.isFinite(n)) return setMessage('Enter a finite number.');
    if (op === 'div' && n === 0) return setMessage('Division by zero is not allowed.');
    if (op === 'mul' && n === 0) return setMessage('Multiplying by zero destroys the equation — it is not a reversible step.');
    if (op === 'div' && n < 0) {
      // Allowed, but warn about the effect on the balance direction.
      setMessage('Dividing by a negative is allowed; both sides change sign together.');
    }
    const next =
      op === 'add'
        ? { ...state, b: state.b + n, c: state.c + n }
        : op === 'sub'
          ? { ...state, b: state.b - n, c: state.c - n }
          : op === 'mul'
            ? { ...state, a: state.a * n, b: state.b * n, c: state.c * n }
            : { ...state, a: state.a / n, b: state.b / n, c: state.c / n };
    apply(next, `${op === 'add' ? 'Add' : op === 'sub' ? 'Subtract' : op === 'mul' ? 'Multiply by' : 'Divide by'} ${n} on both sides → ${describe(next.a, next.b, next.c)}`);
  };

  const undo = () => {
    if (!history.length) return;
    setState(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setMessage('');
  };

  const reset = () => {
    setState(START);
    setHistory([]);
    setMessage('');
  };

  const solved = Math.abs(state.a - 1) < 1e-9 && Math.abs(state.b) < 1e-9;
  const solution = Math.abs(state.a) < 1e-9 ? null : state.c / state.a;
  const leftWeight = Math.max(-400, Math.min(400, state.b * 12 + state.a * 40));

  return (
    <LabFrame
      title="Equation balance"
      note="Every operation is applied to both sides. The scale only stays level when you do exactly that."
      controls={
        <>
          <Readout label="Current equation" value={describe(state.a, state.b, state.c)} />
          <NumberBox label="Number to use" value={amount} onChange={setAmount} step={1} />
          <div className="c7-choice-row" style={{ marginBottom: 10 }}>
            <button type="button" onClick={() => doOp('add')}>Add both sides</button>
            <button type="button" onClick={() => doOp('sub')}>Subtract both sides</button>
            <button type="button" onClick={() => doOp('mul')}>Multiply both sides</button>
            <button type="button" onClick={() => doOp('div')}>Divide both sides</button>
          </div>
          <div className="c7-choice-row" style={{ marginBottom: 10 }}>
            <button type="button" onClick={undo} disabled={history.length === 0}>Undo</button>
            <button type="button" onClick={reset}>Reset</button>
            <button type="button" onClick={() => setAmount(Math.abs(state.a) || 1)}>Use coefficient</button>
          </div>
          {message ? <Note>{message}</Note> : null}
          {solved ? <span className="c7-verdict yes">x = {fmt(state.c)}</span> : <span className="c7-verdict">Not isolated yet</span>}
        </>
      }
    >
      <svg viewBox="0 0 380 220" role="img" aria-label="Balance scale representing both sides of the equation">
        <line x1={30} y1={40} x2={350} y2={40} stroke="var(--ink-2)" strokeWidth={2} transform={`rotate(${Math.max(-8, Math.min(8, (state.b * 12 + state.a * 40) / 60))} 190 40)`} />
        <line x1={190} y1={40} x2={190} y2={150} stroke="var(--ink-2)" strokeWidth={2} />
        <polygon points="160,185 220,185 190,150" fill="var(--line-strong)" />
        <g transform={`translate(0 ${Math.max(-8, Math.min(8, (state.b * 12 + state.a * 40) / 60))})`}>
          <line x1={80} y1={40} x2={80} y2={70} stroke="var(--ink-2)" />
          <line x1={300} y1={40} x2={300} y2={70} stroke="var(--ink-2)" />
          <rect x={30} y={70} width={100} height={8} rx={3} fill="var(--line-strong)" />
          <rect x={250} y={70} width={100} height={8} rx={3} fill="var(--line-strong)" />
          <rect x={55} y={42} width={50} height={26} rx={4} fill="var(--vis-blue)" opacity={0.8} />
          <text x={80} y={60} textAnchor="middle" fontSize={11} fill="#fff">{fmt(state.a)}x + {fmt(state.b)}</text>
          <rect x={275} y={42} width={50} height={26} rx={4} fill="var(--success)" opacity={0.8} />
          <text x={300} y={60} textAnchor="middle" fontSize={11} fill="#fff">{fmt(state.c)}</text>
        </g>
        <text x={190} y={210} textAnchor="middle" fontSize={11} fill="var(--ink-2)">
          left pan weight {fmt(leftWeight)} vs right pan {fmt(state.c * 12)}
        </text>
      </svg>
      <Steps>
        {state.log.slice(-6).map((line, i) => (
          <div key={`${line}-${i}`}>{line}</div>
        ))}
      </Steps>
      {solution !== null && !solved ? (
        <Note>Divide both sides by {fmt(state.a)} to isolate x, giving x = {fmt(solution)}.</Note>
      ) : null}
      {solved ? <Note>Verification: substitute x = {fmt(state.c)} into the original equation and both sides agree.</Note> : null}
    </LabFrame>
  );
}

/* ------------------------------- Inequalities ----------------------------- */

type IneqSign = '>' | '≥' | '<' | '≤';

export function InequalityLab() {
  const [boundary, setBoundary] = useState(3);
  const [sign, setSign] = useState<IneqSign>('>');
  const [multiplier, setMultiplier] = useState(-2);

  const positive = sign === '>' || sign === '≥';
  const closed = sign === '≥' || sign === '≤';
  const width = 560;
  const pad = 26;
  const min = -10;
  const max = 10;
  const x = (v: number) => pad + ((v - min) / (max - min)) * (width - pad * 2);

  const flipped: IneqSign = sign === '>' ? '<' : sign === '≥' ? '≤' : sign === '<' ? '>' : '≥';
  const exampleSign: IneqSign = multiplier < 0 ? flipped : sign;

  return (
    <LabFrame
      title="Inequality number line"
      note="An open circle excludes the boundary; a closed circle includes it. Shade the side that contains the solutions."
      controls={
        <>
          <Range label="Boundary value" value={boundary} min={-10} max={10} onChange={setBoundary} />
          <Choice
            label="Inequality sign"
            value={sign}
            onChange={setSign}
            options={[
              { value: '>', label: 'x > b' },
              { value: '≥', label: 'x ≥ b' },
              { value: '<', label: 'x < b' },
              { value: '≤', label: 'x ≤ b' },
            ]}
          />
          <Readout label="Solution set" value={`x ${sign} ${boundary}`} hint={closed ? 'Boundary included (closed circle).' : 'Boundary excluded (open circle).'} />
          <Range label="Test multiplier" value={multiplier} min={-5} max={5} onChange={(v) => setMultiplier(v === 0 ? 1 : v)} />
          <Readout
            label="Multiplying by a negative"
            value={`${multiplier}(${boundary}) ${sign === '>' || sign === '≥' ? '>' : '<'} … becomes x ${exampleSign} ${multiplier * boundary}`}
            hint={multiplier < 0 ? 'The sign reverses.' : 'The sign is unchanged.'}
          />
        </>
      }
    >
      <svg viewBox={`0 0 ${width} 150`} role="img" aria-label={`Number line showing x ${sign} ${boundary}`}>
        <line x1={pad} y1={86} x2={width - pad} y2={86} stroke="var(--line-strong)" strokeWidth={2} />
        {Array.from({ length: 21 }, (_, i) => i - 10).map((t) => (
          <g key={t}>
            <line x1={x(t)} y1={80} x2={x(t)} y2={92} stroke="var(--line-strong)" />
            <text x={x(t)} y={110} textAnchor="middle" fontSize={10} fill="var(--ink-2)">{t}</text>
          </g>
        ))}
        <rect
          x={positive ? x(boundary) : pad}
          y={78}
          width={positive ? width - pad - x(boundary) : x(boundary) - pad}
          height={16}
          fill="var(--accent)"
          opacity={0.18}
        />
        <circle cx={x(boundary)} cy={86} r={7} fill={closed ? 'var(--accent)' : 'var(--surface)'} stroke="var(--accent)" strokeWidth={2.5} />
        <text x={x(boundary)} y={58} textAnchor="middle" fontSize={12} fill="var(--accent-deep)" fontWeight={600}>
          {boundary}
        </text>
      </svg>
      <Steps>
        <div>{closed ? `Closed circle at ${boundary}: the value ${boundary} is included.` : `Open circle at ${boundary}: the value ${boundary} is not included.`}</div>
        <div>{positive ? 'Shade to the right — every value greater than the boundary.' : 'Shade to the left — every value less than the boundary.'}</div>
        <div>Multiplying or dividing both sides by a negative number reverses the inequality: −2x &gt; 6 becomes x &lt; −3.</div>
      </Steps>
    </LabFrame>
  );
}
