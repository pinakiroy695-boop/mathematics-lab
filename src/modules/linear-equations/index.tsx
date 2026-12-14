import { useMemo, useState } from 'react';
import { ModuleLesson } from '../types';
import { applyBalanceOp, BalanceOp, solveLinear } from '../../mathematics/linear';
import { parseExpression, polyToLatex, toPoly } from '../../mathematics/algebra';
import { fractionToLatex, frac } from '../../mathematics/fractions';
import { Button, Callout, Field, Icon, TextField } from '../../components/ui';
import { Math as Tex, MathText } from '../../components/shared/MathText';

/* --------------------------------- Content -------------------------------- */

const focus: Record<string, string> = {
  'one-step': 'One operation has been applied to the variable. Undo it with the inverse operation on both sides.',
  'two-step': 'Two operations have been applied. Undo them in reverse order: deal with the constant before the coefficient.',
  'both-sides': 'When the variable appears on both sides, collect it on one side first. Choose the side that keeps the coefficient positive.',
  brackets: 'Brackets group terms. Expand first with the distributive law, then solve the resulting linear equation.',
  fractional: 'A fractional coefficient is cleared by multiplying every term by the denominator. The equation stays balanced.',
  negatives: 'Negative coefficients and constants are the commonest source of sign errors. Move terms slowly and keep the sign attached.',
  'word-problems': 'Translate the situation into an equation: name the unknown, write the relationship, then solve and check against the original words.',
  verify: 'A solution is only a solution if substitution makes both sides equal. Verification is part of solving, not an optional extra.',
};

const sections = [
  {
    title: 'Expressions, equations, variables',
    body: 'An algebraic expression such as $3x + 5$ has no equals sign — it is a quantity. An equation such as $3x + 5 = 17$ asserts that two expressions are equal, and is true only for particular values of $x$. The variable is the unknown; the coefficient is the number multiplying it; the constant is the term without a variable.',
  },
  {
    title: 'Equality is preserved by balance',
    body: 'Adding the same number to both sides, subtracting the same number, multiplying both sides by the same non-zero number, or dividing both sides by the same non-zero number all produce an equivalent equation. Division by zero is never allowed.',
    latex: 'a = b \\;\\Longrightarrow\\; a + c = b + c,\\quad ac = bc\\ (c \\neq 0)',
  },
  {
    title: 'Transposition',
    body: 'Moving a term across the equals sign is shorthand for adding or subtracting it on both sides. The sign of the term reverses. Moving $+5$ from the left gives $-5$ on the right.',
    latex: '3x + 5 = 17 \\;\\Longrightarrow\\; 3x = 17 - 5 = 12 \\;\\Longrightarrow\\; x = 4',
  },
  {
    title: 'Word problems',
    body: 'Read the problem twice. Name the unknown with a letter, write the relationship as an equation, solve it, then check whether the answer makes sense in the original situation — ages are positive, lengths are positive, and the units match.',
  },
];

/* ------------------------------- Balance art ------------------------------- */

interface SideView {
  coefficient: number;
  constant: number;
  latex: string;
}

function readSide(expression: string): SideView | null {
  try {
    const poly = toPoly(parseExpression(expression));
    let coefficient = 0;
    let constant = 0;
    for (const [key, value] of poly.entries()) {
      if (key === 'x') coefficient = value.n / value.d;
      else if (key === '') constant = value.n / value.d;
      else return null;
    }
    return { coefficient, constant, latex: polyToLatex(poly) };
  } catch {
    return null;
  }
}

function VariableTile({ positive, label }: { positive: boolean; label: string }) {
  return (
    <g>
      <rect
        x={0}
        y={0}
        width={30}
        height={30}
        rx={4}
        fill={positive ? 'var(--diagram-accent)' : '#fff'}
        stroke="var(--diagram-accent)"
        strokeWidth={positive ? 1 : 1.4}
        strokeDasharray={positive ? undefined : '4 3'}
      />
      <text x={15} y={20} textAnchor="middle" fontSize="13" fill={positive ? '#fff' : 'var(--diagram-accent)'} fontWeight="600">
        {label}
      </text>
    </g>
  );
}

function UnitTile({ positive }: { positive: boolean }) {
  return (
    <rect
      x={0}
      y={0}
      width={13}
      height={13}
      rx={2}
      fill={positive ? 'var(--diagram-muted)' : '#fff'}
      stroke="var(--diagram-muted)"
      strokeWidth={positive ? 1 : 1.3}
      strokeDasharray={positive ? undefined : '3 2'}
    />
  );
}

function PanContents({ side, x, y, sideLabel }: { side: SideView | null; x: number; y: number; sideLabel: string }) {
  if (!side) {
    return (
      <text x={x} y={y} textAnchor="middle" fontSize="12" fill="var(--diagram-deep)">
        Not a linear expression
      </text>
    );
  }
  const coefficient = side.coefficient;
  const constant = side.constant;
  const variableCount = Number.isInteger(coefficient) ? Math.min(Math.abs(coefficient), 6) : 1;
  const variableLabel = Number.isInteger(coefficient) && Math.abs(coefficient) > 0
    ? Number.isInteger(coefficient) && Math.abs(coefficient) > 1
      ? `${Math.abs(coefficient)}x`
      : 'x'
    : `${Math.abs(Number(coefficient.toFixed(2)))}x`;
  const unitCount = Number.isInteger(constant) ? Math.min(Math.abs(constant), 18) : 1;

  return (
    <g transform={`translate(${x}, ${y})`}>
      <text x={0} y={-48} textAnchor="middle" fontSize="10" fill="var(--ink-2)" letterSpacing="0.08em">
        {sideLabel}
      </text>
      <g>
        {Array.from({ length: variableCount }).map((_, i) => (
          <g key={`v${i}`} transform={`translate(${i * 34}, 0)`}>
            <VariableTile positive={coefficient > 0} label={variableCount === 1 ? variableLabel : 'x'} />
          </g>
        ))}
        {coefficient < 0 ? (
          <text x={variableCount * 34 + 4} y={20} fontSize="12" fill="var(--ink-2)">negative</text>
        ) : null}
      </g>
      <g transform={`translate(0, 42)`}>
        {Array.from({ length: unitCount }).map((_, i) => (
          <g key={`u${i}`} transform={`translate(${(i % 9) * 16}, ${Math.floor(i / 9) * 16})`}>
            <UnitTile positive={constant >= 0} />
          </g>
        ))}
        {!Number.isInteger(constant) ? (
          <text x={0} y={22} fontSize="11" fill="var(--ink-2)">{Number(constant.toFixed(2))} units</text>
        ) : null}
      </g>
      {Number.isInteger(constant) && Math.abs(constant) > unitCount ? (
        <text x={0} y={78} fontSize="10" fill="var(--ink-2)">… {Math.abs(constant)} units in total</text>
      ) : null}
      <text x={0} y={98} fontSize="12" fill="var(--ink)" fontWeight="600">
        {side.latex.replace(/\\/g, '').replace(/[{}]/g, '')}
      </text>
    </g>
  );
}

function BalanceVisual({ left, right, level }: { left: SideView | null; right: SideView | null; level: boolean }) {
  const tilt = level ? 0 : 3;
  return (
    <svg viewBox="0 0 640 330" role="img" aria-label="Balance scale representing the equation">
      <line x1="320" y1="300" x2="320" y2="120" stroke="var(--line-strong)" strokeWidth="2" />
      <polygon points="320,300 280,312 360,312" fill="var(--surface-3)" />
      <g transform={`rotate(${tilt} 320 120)`}>
        <line x1={130 - 320 + 320} y1="120" x2="510" y2="120" stroke="var(--ink)" strokeWidth="2.4" />
        <circle cx="320" cy="120" r="5" fill="var(--ink)" />
        <line x1="150" y1="120" x2="150" y2="160" stroke="var(--line-strong)" strokeWidth="1.2" />
        <line x1="490" y1="120" x2="490" y2="160" stroke="var(--line-strong)" strokeWidth="1.2" />
        <path d="M 60 160 L 240 160 L 220 195 Q 150 208 80 195 Z" fill="#f7f8fa" stroke="var(--line-strong)" />
        <path d="M 400 160 L 580 160 L 560 195 Q 490 208 420 195 Z" fill="#f7f8fa" stroke="var(--line-strong)" />
      </g>
      <PanContents side={left} x={150} y={230} sideLabel="LEFT SIDE" />
      <PanContents side={right} x={490} y={230} sideLabel="RIGHT SIDE" />
      <text x="320" y="24" textAnchor="middle" fontSize="11" fill={level ? 'var(--diagram-soft)' : 'var(--diagram-deep)'} letterSpacing="0.06em">
        {level ? 'BALANCED — BOTH SIDES EQUAL' : 'NOT BALANCED'}
      </text>
    </svg>
  );
}

/* ----------------------------------- Lab ---------------------------------- */

const PRESETS = [
  { label: '3x + 5 = 17', left: '3x + 5', right: '17' },
  { label: '2(x − 3) = 10', left: '2(x - 3)', right: '10' },
  { label: '5x − 4 = 2x + 11', left: '5x - 4', right: '2x + 11' },
  { label: 'x/2 + 3 = 7', left: 'x/2 + 3', right: '7' },
];

function LinearLab({ topicId }: { topicId: string }) {
  const [left, setLeft] = useState('3x + 5');
  const [right, setRight] = useState('17');
  const [history, setHistory] = useState<{ left: string; right: string; note: string }[]>([]);
  const [opKind, setOpKind] = useState<BalanceOp['kind']>('subtract');
  const [opValue, setOpValue] = useState('5');
  const [message, setMessage] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);
  const [solverInput, setSolverInput] = useState('3x + 5 = 17');
  const [stepIndex, setStepIndex] = useState(0);
  const [showAllSteps, setShowAllSteps] = useState(false);

  const leftView = useMemo(() => readSide(left), [left]);
  const rightView = useMemo(() => readSide(right), [right]);

  const checkValue = 1.5;
  const level = useMemo(() => {
    if (!leftView || !rightView) return false;
    const lv = leftView.coefficient * checkValue + leftView.constant;
    const rv = rightView.coefficient * checkValue + rightView.constant;
    return Math.abs(lv - rv) < 1e-9;
  }, [leftView, rightView]);

  const apply = () => {
    const value = Number(opValue);
    if (!Number.isFinite(value)) {
      setMessage({ tone: 'error', text: 'Enter a number for the operation.' });
      return;
    }
    if (opKind === 'divide' && value === 0) {
      setMessage({ tone: 'error', text: 'Division by zero is not defined, so this operation is rejected.' });
      return;
    }
    try {
      const result = applyBalanceOp({ left, right }, { kind: opKind, value } as BalanceOp);
      setHistory((h) => [...h, { left, right, note: result.note }]);
      setLeft(result.left);
      setRight(result.right);
      setMessage({ tone: 'info', text: `${result.note} Simplified: ${result.latex}` });
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : 'That operation is not valid.' });
    }
  };

  const undo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setLeft(previous.left);
      setRight(previous.right);
      setMessage({ tone: 'info', text: 'Undid the last operation.' });
      return h.slice(0, -1);
    });
  };

  const reset = (l = '3x + 5', r = '17') => {
    setLeft(l);
    setRight(r);
    setHistory([]);
    setMessage(null);
  };

  const solver = useMemo(() => {
    const parts = solverInput.split('=');
    if (parts.length !== 2) return { error: 'Write the equation with exactly one equals sign, e.g. 3x + 5 = 17.' };
    try {
      const result = solveLinear(parts[0].trim(), parts[1].trim());
      return { result };
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'This equation could not be read.' };
    }
  }, [solverInput]);

  const steps = 'result' in solver && solver.result ? solver.result.steps : [];
  const visible = showAllSteps ? steps.length : Math.min(steps.length, stepIndex + 1);

  return (
    <div className="lab">
      <div className="lab-head">
        <div>
          <h3>Balance laboratory</h3>
          <p>Every operation is applied to both sides at once. The scale shows the simplified quantities.</p>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {PRESETS.map((preset) => (
            <Button key={preset.label} size="sm" variant="ghost" onClick={() => reset(preset.left, preset.right)}>
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="lab-body">
        <div className="lab-canvas">
          <BalanceVisual left={leftView} right={rightView} level={level} />
          <div className="math-block" style={{ textAlign: 'center', border: 0, background: 'transparent' }}>
            <Tex latex={`${leftView?.latex ?? left} = ${rightView?.latex ?? right}`} display />
          </div>
          <div className="legend">
            <span><i style={{ background: 'var(--diagram-accent)' }} />positive x tile</span>
            <span><i style={{ background: '#fff', border: '1.4px dashed var(--diagram-accent)' }} />negative x tile</span>
            <span><i style={{ background: 'var(--diagram-muted)' }} />positive unit</span>
            <span><i style={{ background: '#fff', border: '1.3px dashed var(--diagram-muted)' }} />negative unit</span>
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>
            A fraction coefficient is drawn as a single tile labelled with its value. Negative quantities cannot be
            drawn as physical weights, so they appear as outlined tiles with a minus sign.
          </p>
        </div>

        <div className="lab-controls">
          <div className="stack tight">
            <div className="field-label">Operation on both sides</div>
            <div className="toggle-row">
              {(['add', 'subtract', 'multiply', 'divide'] as const).map((kind) => (
                <button key={kind} type="button" className={opKind === kind ? 'active' : ''} onClick={() => setOpKind(kind)}>
                  {kind === 'add' ? '+' : kind === 'subtract' ? '−' : kind === 'multiply' ? '×' : '÷'}
                </button>
              ))}
            </div>
            <TextField
              label={opKind === 'divide' ? 'Divide both sides by' : 'Value'}
              value={opValue}
              onChange={setOpValue}
              onEnter={apply}
              hint={
                opKind === 'divide'
                  ? 'Division by zero is rejected. Dividing by a number that does not divide every term is allowed but may create fractions.'
                  : 'Choose any number, including a negative.'
              }
            />
            <div className="btn-row">
              <Button variant="primary" size="sm" onClick={apply}>Apply to both sides</Button>
              <Button size="sm" variant="ghost" onClick={undo} disabled={history.length === 0}>
                <Icon name="reset" size={13} /> Undo
              </Button>
              <Button size="sm" variant="ghost" onClick={() => reset()}>Reset</Button>
            </div>
            {message ? (
              <Callout tone={message.tone === 'error' ? 'error' : 'info'}>
                <MathText text={message.text} />
              </Callout>
            ) : null}
          </div>

          <div className="divider-label">Scale checks</div>
          <div className="lab-readout">
            <div className="readout-row">
              <span>At x = {checkValue}, left</span>
              <strong>{leftView ? Number((leftView.coefficient * checkValue + leftView.constant).toFixed(4)) : '—'}</strong>
            </div>
            <div className="readout-row">
              <span>At x = {checkValue}, right</span>
              <strong>{rightView ? Number((rightView.coefficient * checkValue + rightView.constant).toFixed(4)) : '—'}</strong>
            </div>
            <div className="readout-row">
              <span>Equivalent equations</span>
              <strong style={{ color: level ? 'var(--success)' : 'var(--danger)' }}>{level ? 'Yes' : 'No'}</strong>
            </div>
            <div className="readout-row"><span>Operations applied</span><strong>{history.length}</strong></div>
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--line)', padding: 18 }}>
        <div className="row between" style={{ marginBottom: 12 }}>
          <div>
            <h3 style={{ fontFamily: 'var(--serif)', fontSize: '1.05rem', fontWeight: 500 }}>Guided solver</h3>
            <p className="tiny muted">Enter any linear equation. The steps are calculated, not stored.</p>
          </div>
          <span className="tiny muted">Topic focus: {topicId.replace('-', ' ')}</span>
        </div>
        <TextField
          label="Equation"
          value={solverInput}
          onChange={(v) => { setSolverInput(v); setStepIndex(0); setShowAllSteps(false); }}
          placeholder="e.g. 4x - 7 = 2x + 9"
          error={'error' in solver ? solver.error : undefined}
        />
        {'result' in solver && solver.result ? (
          <div className="stack" style={{ marginTop: 14 }}>
            <div className="row" style={{ gap: 8 }}>
              <Button size="sm" onClick={() => { setStepIndex((i) => Math.max(0, i - 1)); setShowAllSteps(false); }} disabled={stepIndex === 0 || showAllSteps}>
                <Icon name="arrowLeft" size={13} /> Previous
              </Button>
              <Button size="sm" variant="primary" onClick={() => { setStepIndex((i) => Math.min(steps.length - 1, i + 1)); setShowAllSteps(false); }} disabled={stepIndex >= steps.length - 1 || showAllSteps}>
                Next step <Icon name="arrowRight" size={13} />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowAllSteps((s) => !s)}>
                {showAllSteps ? 'Step through' : 'Show all steps'}
              </Button>
              <span className="tiny muted">{Math.min(stepIndex + 1, steps.length)} / {steps.length} steps</span>
            </div>
            <div className="stack tight">
              {steps.map((step, i) =>
                i < visible ? (
                  <div className="step-card revealed" key={i}>
                    <div className="step-title">Step {i + 1}. {step.title}</div>
                    {step.detail ? <div className="step-detail">{step.detail}</div> : null}
                    {step.latex ? <div style={{ marginTop: 4 }}><Tex latex={step.latex} display /></div> : null}
                  </div>
                ) : null,
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------- Definition ------------------------------- */

export const linearLesson: ModuleLesson = {
  focus,
  sections,
  Lab: LinearLab,
};

export default linearLesson;

export { frac, fractionToLatex, Field };
