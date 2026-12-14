import { useMemo, useState } from 'react';
import { ModuleLesson } from '../types';
import {
  ExprError,
  evaluateExpression,
  expandBinomialProduct,
  parseExpression,
  polyToLatex,
  substitute,
  toPoly,
  variablesOf,
} from '../../mathematics/algebra';
import { fractionToLatex } from '../../mathematics/fractions';
import { Button, Callout, Field, SliderField, TextField } from '../../components/ui';
import { Math as Tex, MathText } from '../../components/shared/MathText';

/* --------------------------------- Content -------------------------------- */

const focus: Record<string, string> = {
  terms: 'An expression is built from terms joined by plus and minus signs. Each term has a coefficient and a variable part; a term without a variable is a constant.',
  'like-terms': 'Like terms have exactly the same variable part, including powers. Only like terms can be added or subtracted; 3x and 3x² are not like terms.',
  'add-sub': 'Adding expressions means combining like terms after removing brackets. A minus sign before a bracket changes the sign of every term inside.',
  'monomial-product': 'To multiply monomials, multiply the coefficients and add the exponents of each shared variable. x² · x³ = x⁵.',
  'binomial-product': 'Every term of the first bracket multiplies every term of the second. A product of two binomials produces four partial products before collection.',
  expansion: 'Longer products follow the same distributive principle. Expand patiently, then collect like terms and order by descending powers.',
  identities: 'Identities are expanded formulas that hold for every value of the variables. They turn a multiplication into a short pattern you can trust.',
  substitution: 'Substitution replaces each variable with a number. Use brackets when the number is negative, and respect the order of operations.',
  factorisation: 'Factorising reverses expansion. Take out the highest common factor of the coefficients and the lowest power of each common variable.',
};

const sections = [
  {
    title: 'Terms, coefficients and constants',
    body: 'In $5x^2 - 3x + 7$ there are three terms: $5x^2$, $-3x$ and $7$. The coefficients are 5 and −3; 7 is the constant term. The degree of a term is the sum of its variable exponents; the degree of the expression is the highest term degree.',
  },
  {
    title: 'Like terms',
    body: 'Like terms share the same variable part. $4x^2$ and $-9x^2$ are like; $4x^2$ and $4x$ are not. Collecting like terms is the only allowed simplification by addition.',
    latex: '4x^2 + 3x - 9x^2 + 5x = -5x^2 + 8x',
  },
  {
    title: 'Multiplication and identities',
    body: 'Multiplication distributes over addition. The standard identities are direct consequences and are worth recognising instantly.',
    latex: '(a+b)^2 = a^2 + 2ab + b^2,\\quad (a-b)^2 = a^2 - 2ab + b^2,\\quad (a+b)(a-b) = a^2 - b^2',
  },
  {
    title: 'Factorisation',
    body: 'Factoring takes out what is common. For $12x^3 + 18x^2$, the HCF of 12 and 18 is 6, and the lowest power of x is $x^2$, so the factorisation is $6x^2(2x + 3)$. Expanding the result is the check.',
  },
  {
    title: 'Substitution',
    body: 'Substituting a value means replacing the variable everywhere it appears. For negative values, bracket the number before squaring: $(-3)^2 = 9$, whereas $-3^2 = -9$.',
  },
];

/* ------------------------------ Expression lab ---------------------------- */

function ExpressionEvaluator() {
  const [expression, setExpression] = useState('3x^2 - 2x + 5');
  const [values, setValues] = useState<Record<string, string>>({ x: '2' });

  const variables = useMemo(() => {
    try {
      return variablesOf(expression);
    } catch {
      return [];
    }
  }, [expression]);

  const env = useMemo(() => {
    const out: Record<string, number> = {};
    variables.forEach((v) => {
      const parsed = Number(values[v] ?? '0');
      out[v] = Number.isFinite(parsed) ? parsed : 0;
    });
    return out;
  }, [variables, values]);

  const analysis = useMemo(() => {
    try {
      const poly = toPoly(parseExpression(expression));
      const value = evaluateExpression(expression, env);
      const exact = substitute(expression, env);
      return { poly, value, exact, error: '' };
    } catch (error) {
      return { poly: null, value: null, exact: null, error: error instanceof ExprError ? error.message : 'That expression could not be read.' };
    }
  }, [expression, env]);

  return (
    <div className="panel" style={{ boxShadow: 'none' }}>
      <div className="grid-2">
        <div className="stack tight">
          <TextField
            label="Expression"
            value={expression}
            onChange={setExpression}
            placeholder="e.g. 2x(x + 3) - 4"
            hint="Supports brackets, powers with ^, negative coefficients and fractions such as x/2."
            error={analysis.error || undefined}
          />
          {variables.map((v) => (
            <TextField
              key={v}
              label={`Value of ${v}`}
              value={values[v] ?? '1'}
              onChange={(value) => setValues((prev) => ({ ...prev, [v]: value }))}
              inputMode="decimal"
            />
          ))}
        </div>
        <div className="stack tight">
          <div className="divider-label">Simplified form</div>
          {analysis.poly ? (
            <div className="math-block"><Tex latex={polyToLatex(analysis.poly)} display /></div>
          ) : (
            <span className="small muted">Enter a valid expression.</span>
          )}
          <div className="divider-label">Substitution</div>
          {analysis.value !== null && variables.length > 0 ? (
            <>
              <div className="math-block">
                <Tex
                  latex={`${polyToLatex(analysis.poly!)} = ${Number(analysis.value.toFixed(6))}`}
                  display
                />
              </div>
              <div className="tiny muted">
                {variables.map((v) => `${v} = ${env[v]}`).join(', ')}
              </div>
              {analysis.exact?.exact && analysis.exact.exact.d !== 1 ? (
                <div className="tiny muted">
                  Exact value: <Tex latex={fractionToLatex(analysis.exact.exact)} />
                </div>
              ) : null}
            </>
          ) : (
            <span className="small muted">Provide a value for each variable to evaluate.</span>
          )}
          <p className="tiny muted" style={{ marginTop: 4 }}>
            Expressions are parsed by a purpose-built tokeniser — never evaluated with JavaScript. Division by zero
            and unsupported powers report an error instead of crashing.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ Identity lab ------------------------------ */

const IDENTITIES = [
  {
    id: 'plus',
    label: '(a + b)² = a² + 2ab + b²',
    left: '(a + b)^2',
    right: 'a^2 + 2*a*b + b^2',
    note: 'Both middle terms are positive.',
  },
  {
    id: 'minus',
    label: '(a − b)² = a² − 2ab + b²',
    left: '(a - b)^2',
    right: 'a^2 - 2*a*b + b^2',
    note: 'Only the middle sign changes.',
  },
  {
    id: 'diff',
    label: '(a + b)(a − b) = a² − b²',
    left: '(a + b)*(a - b)',
    right: 'a^2 - b^2',
    note: 'The cross terms cancel exactly.',
  },
  {
    id: 'xb',
    label: '(x + a)(x + b) = x² + (a + b)x + ab',
    left: '(x + a)*(x + b)',
    right: 'x^2 + (a + b)*x + a*b',
    note: 'The coefficient of x is the sum; the constant is the product.',
  },
];

function IdentityExplorer() {
  const [identityId, setIdentityId] = useState('plus');
  const [a, setA] = useState('3');
  const [b, setB] = useState('5');
  const identity = IDENTITIES.find((i) => i.id === identityId)!;
  const env = { a: Number(a), b: Number(b), x: Number(a) };

  const result = useMemo(() => {
    try {
      const left = evaluateExpression(identity.left, env);
      const right = evaluateExpression(identity.right, env);
      const leftPoly = polyToLatex(toPoly(parseExpression(identity.left)));
      const rightPoly = polyToLatex(toPoly(parseExpression(identity.right)));
      return { left, right, leftPoly, rightPoly, error: '' };
    } catch (error) {
      return {
        left: null,
        right: null,
        leftPoly: '',
        rightPoly: '',
        error: error instanceof Error ? error.message : 'Could not evaluate this identity.',
      };
    }
  }, [identity, a, b]);

  const valid = result.left !== null && result.right !== null && Math.abs(result.left - result.right) < 1e-9;

  return (
    <div className="panel" style={{ boxShadow: 'none' }}>
      <div className="stack">
        <Field label="Choose an identity">
          <div className="choice-list" style={{ marginTop: 0 }}>
            {IDENTITIES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`choice ${identityId === item.id ? 'selected' : ''}`.trim()}
                onClick={() => setIdentityId(item.id)}
              >
                <span className="choice-letter">{item.id === 'plus' ? '1' : item.id === 'minus' ? '2' : item.id === 'diff' ? '3' : '4'}</span>
                <span><Tex latex={item.label.replace(/²/g, '^2')} /></span>
              </button>
            ))}
          </div>
        </Field>

        <div className="field-inline">
          <TextField label="a" value={a} onChange={setA} inputMode="decimal" />
          <TextField label="b" value={b} onChange={setB} inputMode="decimal" />
        </div>

        {result.error ? <Callout tone="error">{result.error}</Callout> : null}

        {result.left !== null && result.right !== null ? (
          <>
            <div className="grid-2">
              <div className="formula-card">
                <div className="formula-title">Left-hand side</div>
                <div className="formula-body"><Tex latex={`${identity.left.replace(/\*/g, '')} = ${Number(result.left.toFixed(6))}`} display /></div>
                <div className="formula-note">Expanded: <Tex latex={result.leftPoly} /></div>
              </div>
              <div className="formula-card">
                <div className="formula-title">Right-hand side</div>
                <div className="formula-body"><Tex latex={`${identity.right.replace(/\*/g, '')} = ${Number(result.right.toFixed(6))}`} display /></div>
                <div className="formula-note">Expanded: <Tex latex={result.rightPoly} /></div>
              </div>
            </div>
            <Callout tone={valid ? 'success' : 'error'}>
              <strong>{valid ? 'The two sides are equal.' : 'The two sides differ.'} </strong>
              {valid
                ? `With a = ${a} and b = ${b}, both expressions give ${Number(result.left.toFixed(4))}. ${identity.note}`
                : 'Check the values you entered; the identity should hold for every pair of numbers.'}
            </Callout>
          </>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------- Tiles / area ---------------------------- */

function AlgebraTiles() {
  const [a, setA] = useState(3);
  const [b, setB] = useState(2);
  const unit = 22;
  const xLen = 96;

  const width = xLen + b * unit + 40;
  const height = xLen + a * unit + 40;

  const expansion = useMemo(() => expandBinomialProduct('(x + A)', '(x + B)'), []);
  const steps = useMemo(() => {
    const product = expandBinomialProduct(`(x + ${a})`, `(x + ${b})`);
    return product;
  }, [a, b]);

  return (
    <div className="panel" style={{ boxShadow: 'none' }}>
      <div className="grid-2">
        <div>
          <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Area model of (x + ${a})(x + ${b})`}>
            <g transform="translate(24, 24)">
              <rect x={0} y={0} width={xLen} height={xLen} fill="var(--diagram-accent)" fillOpacity="0.16" stroke="var(--diagram-accent)" />
              <text x={xLen / 2} y={xLen / 2 + 5} textAnchor="middle" fontSize="14" fill="var(--diagram-strong)" fontWeight="600">x²</text>

              {Array.from({ length: b }).map((_, i) => (
                <rect key={`top-${i}`} x={xLen + i * unit} y={0} width={unit} height={xLen} fill="var(--diagram-muted)" fillOpacity="0.16" stroke="var(--diagram-muted)" />
              ))}
              <text x={xLen + (b * unit) / 2} y={xLen / 2 + 4} textAnchor="middle" fontSize="12" fill="var(--diagram-muted)" fontWeight="600">{b}x</text>

              {Array.from({ length: a }).map((_, i) => (
                <rect key={`left-${i}`} x={0} y={xLen + i * unit} width={xLen} height={unit} fill="var(--diagram-muted)" fillOpacity="0.16" stroke="var(--diagram-muted)" />
              ))}
              <text x={xLen / 2} y={xLen + (a * unit) / 2 + 4} textAnchor="middle" fontSize="12" fill="var(--diagram-muted)" fontWeight="600">{a}x</text>

              {Array.from({ length: a * b }).map((_, i) => {
                const col = i % b;
                const row = Math.floor(i / b);
                return (
                  <rect
                    key={`unit-${i}`}
                    x={xLen + col * unit}
                    y={xLen + row * unit}
                    width={unit}
                    height={unit}
                    fill="var(--diagram-soft)"
                    fillOpacity="0.16"
                    stroke="var(--diagram-soft)"
                  />
                );
              })}
              <text x={xLen + (b * unit) / 2} y={xLen + (a * unit) / 2 + 4} textAnchor="middle" fontSize="12" fill="var(--diagram-deep)" fontWeight="600">{a * b}</text>

              <text x={xLen / 2} y={-8} textAnchor="middle" fontSize="10" fill="var(--ink-2)">x</text>
              <text x={xLen + (b * unit) / 2} y={-8} textAnchor="middle" fontSize="10" fill="var(--ink-2)">{b}</text>
              <text x={-10} y={xLen / 2} textAnchor="middle" fontSize="10" fill="var(--ink-2)" transform={`rotate(-90 -10 ${xLen / 2})`}>x</text>
              <text x={-10} y={xLen + (a * unit) / 2} textAnchor="middle" fontSize="10" fill="var(--ink-2)" transform={`rotate(-90 -10 ${xLen + (a * unit) / 2})`}>{a}</text>
            </g>
          </svg>
          <div className="legend">
            <span><i style={{ background: 'var(--diagram-accent)' }} />x² tile</span>
            <span><i style={{ background: 'var(--diagram-muted)' }} />x tile</span>
            <span><i style={{ background: 'var(--diagram-soft)' }} />unit tiles</span>
          </div>
        </div>

        <div className="stack tight">
          <SliderField label="a" value={a} onChange={setA} min={1} max={6} display={String(a)} />
          <SliderField label="b" value={b} onChange={setB} min={1} max={6} display={String(b)} />
          <div className="math-block">
            <Tex latex={`(x + ${a})(x + ${b}) = x^2 + ${a + b}x + ${a * b}`} display />
          </div>
          <div className="lab-readout">
            <div className="readout-row"><span>x² tiles</span><strong>1</strong></div>
            <div className="readout-row"><span>x tiles (orange)</span><strong>{a + b}</strong></div>
            <div className="readout-row"><span>unit tiles (green)</span><strong>{a * b}</strong></div>
            <div className="readout-row"><span>Area total</span><strong>{a * b + a + b === 0 ? 0 : `${a * b} units + ${a + b}x + x²`}</strong></div>
          </div>
          <div className="divider-label">Expansion steps</div>
          <ol className="small" style={{ color: 'var(--ink-2)', paddingLeft: 16 }}>
            {steps.partials.map((partial, i) => (
              <li key={i}>
                {partial.label} = <Tex latex={partial.latex} />
              </li>
            ))}
            <li>
              Combine: <Tex latex={steps.result} />
            </li>
          </ol>
          <p className="tiny muted">
            Area model verification: <Tex latex={`(${a}+${b})x = ${a + b}x`} /> and <Tex latex={`${a}\\times ${b} = ${a * b}`} />. The tiles
            always match the algebra exactly.
          </p>
        </div>
      </div>
      <div className="tiny muted" style={{ marginTop: 8 }}>
        General pattern check: <MathText text={expansion.result ? 'the four partial products always collect to x² + (a+b)x + ab.' : ''} />
      </div>
    </div>
  );
}

/* ----------------------------------- Lab ---------------------------------- */

function AlgebraLab({ topicId }: { topicId: string }) {
  const [mode, setMode] = useState<'expression' | 'identity' | 'tiles'>(
    topicId === 'identities' || topicId === 'expansion' || topicId === 'binomial-product'
      ? 'identity'
      : topicId === 'factorisation'
        ? 'tiles'
        : 'expression',
  );

  return (
    <div className="lab">
      <div className="lab-head">
        <div>
          <h3>Algebra laboratory</h3>
          <p>Parse expressions safely, verify identities numerically and symbolically, and see the area model.</p>
        </div>
        <div className="toggle-row" style={{ maxWidth: 380 }}>
          <button type="button" className={mode === 'expression' ? 'active' : ''} onClick={() => setMode('expression')}>Evaluator</button>
          <button type="button" className={mode === 'identity' ? 'active' : ''} onClick={() => setMode('identity')}>Identities</button>
          <button type="button" className={mode === 'tiles' ? 'active' : ''} onClick={() => setMode('tiles')}>Tiles</button>
        </div>
      </div>
      <div style={{ padding: 16 }}>
        {mode === 'expression' ? <ExpressionEvaluator /> : null}
        {mode === 'identity' ? <IdentityExplorer /> : null}
        {mode === 'tiles' ? <AlgebraTiles /> : null}
      </div>
      <div style={{ borderTop: '1px solid var(--line)', padding: '12px 18px' }}>
        <span className="tiny muted">
          Every panel above is driven by the expression engine in <span className="mono">src/mathematics/algebra</span>.
          Invalid syntax is reported, never executed.
        </span>
      </div>
    </div>
  );
}

/* -------------------------------- Definition ------------------------------- */

export const algebraLesson: ModuleLesson = {
  focus,
  sections,
  Lab: AlgebraLab,
};

export default algebraLesson;

export { Button, fractionToLatex };
