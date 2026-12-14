import { useMemo, useState } from 'react';
import { ModuleLesson } from '../types';
import {
  formatNumberSmart,
  fromScientific,
  parseScientific,
  power,
  productLaw,
  quotientLaw,
  powerOfPowerLaw,
  negativeExponent,
  zeroExponent,
  toScientific,
  scientificLatex,
  POWERS_OF_TEN,
} from '../../mathematics/exponents';
import {
  addTax,
  type PercentageChange,
  type DiscountResult,
  type ProfitLossResult,
  type TaxResult,
  type CompoundInterestResult,
  compoundInterest,
  discount,
  fmt,
  money,
  percentageChange,
  profitLoss,
  CompoundingFrequency,
  FREQUENCY_LABEL,
} from '../../mathematics/percentages';
import { Button, Callout, Field, NumberField, SelectField, TextField, Badge } from '../../components/ui';
import { Math as Tex, MathText } from '../../components/shared/MathText';

/* --------------------------------- Content -------------------------------- */

const focus: Record<string, string> = {
  laws: 'The laws of exponents let you combine powers with the same base without expanding them: multiply by adding exponents, divide by subtracting, and raise a power to a power by multiplying.',
  simplification:
    'Real expressions mix several laws. Work from the innermost brackets outward, keep the base unchanged, and only combine exponents with the same base.',
  'negative-exponents': 'A negative exponent encodes a reciprocal, not a negative value. $a^{-n} = 1/a^n$, so $2^{-3} = 1/8$.',
  'standard-form': 'Standard form writes a number as $a \\times 10^n$ with one non-zero digit before the decimal point, so $1 \\le |a| < 10$.',
  'usual-form': 'Converting back is a decimal-point shift. A positive exponent moves the point right; a negative exponent moves it left.',
  percentage: 'Percentage change compares the change to the original value. The original is always the base, not the new value.',
  discount: 'A discount is a percentage of the marked price. The selling price is what remains after subtracting it.',
  'profit-loss': 'Profit is the excess of selling price over cost price; loss is the shortfall. Both percentages are calculated on the cost price.',
  tax: 'Tax is a percentage added to a price. GST is quoted as a rate on the taxable value; the final price includes it.',
  'compound-interest': 'Compound interest earns interest on the interest already added. Each period is calculated on the closing balance of the previous period.',
};

const sections = [
  {
    title: 'Powers and exponents',
    body: 'In $a^n$, $a$ is the base and $n$ is the exponent. The exponent counts repeated multiplication. Integer, zero and negative exponents all follow one consistent system of laws.',
    latex: 'a^m \\times a^n = a^{m+n},\\quad a^m \\div a^n = a^{m-n},\\quad (a^m)^n = a^{mn}',
  },
  {
    title: 'Zero and negative exponents',
    body: 'Dividing $a^n$ by itself gives 1, and the exponent law gives $a^0$, so $a^0 = 1$ for every non-zero $a$. The negative exponent follows from the same law: $a^{-n} = 1/a^n$.',
    latex: 'a^{0} = 1,\\qquad a^{-n} = \\frac{1}{a^{n}}\\quad(a \\neq 0)',
  },
  {
    title: 'Standard form',
    body: 'Very large and very small numbers are written in standard form to make the order of magnitude visible. The exponent counts how many places the decimal point has moved, positive to the left and negative to the right.',
    latex: '4\\,500\\,000 = 4.5 \\times 10^{6},\\qquad 0.00032 = 3.2 \\times 10^{-4}',
  },
  {
    title: 'Percentages and money',
    body: 'Percentage means “per hundred”. Increase and decrease, discount, profit, loss and tax are all applications of one idea: a part compared to a base. For compound interest, the base changes every period.',
    latex: 'A = P\\left(1 + \\frac{r}{n}\\right)^{nt},\\quad \\text{CI} = A - P',
  },
  {
    title: 'Compounding',
    body: 'Annual compounding has one interest calculation per year; half-yearly has two; quarterly has four. The annual rate is divided by n and the number of periods is multiplied by n. The more often interest is compounded, the larger the final amount, because interest starts earning interest sooner.',
  },
];

/* ------------------------------ Exponent lab ------------------------------ */

function ExponentExplorer() {
  const [law, setLaw] = useState<'product' | 'quotient' | 'power' | 'negative' | 'zero'>('product');
  const [base, setBase] = useState('2');
  const [m, setM] = useState('5');
  const [n, setN] = useState('3');

  const computed = useMemo(() => {
    const b = Number(base);
    const mm = Number(m);
    const nn = Number(n);
    if (!Number.isFinite(b) || !Number.isInteger(mm) || !Number.isInteger(nn)) {
      return { error: 'Base must be a number and exponents must be whole numbers.', result: null };
    }
    try {
      if (law === 'product') return { result: productLaw(b, mm, nn), error: '' };
      if (law === 'quotient') return { result: quotientLaw(b, mm, nn), error: '' };
      if (law === 'power') return { result: powerOfPowerLaw(b, mm, nn), error: '' };
      if (law === 'negative') return { result: negativeExponent(b, Math.abs(mm)), error: '' };
      return { result: zeroExponent(b), error: '' };
    } catch (error) {
      return { result: null, error: error instanceof Error ? error.message : 'These values are not valid.' };
    }
  }, [law, base, m, n]);

  return (
    <div className="stack">
      <div className="grid-2">
        <SelectField
          label="Law"
          value={law}
          onChange={(v) => setLaw(v as typeof law)}
          options={[
            { value: 'product', label: 'Product: a^m × a^n' },
            { value: 'quotient', label: 'Quotient: a^m ÷ a^n' },
            { value: 'power', label: 'Power of a power: (a^m)^n' },
            { value: 'negative', label: 'Negative exponent: a^−n' },
            { value: 'zero', label: 'Zero exponent: a^0' },
          ]}
        />
        <TextField label="Base a" value={base} onChange={setBase} inputMode="numeric" />
        {law !== 'zero' ? <TextField label="Exponent m" value={m} onChange={setM} inputMode="numeric" /> : null}
        {law === 'product' || law === 'quotient' || law === 'power' ? (
          <TextField label="Exponent n" value={n} onChange={setN} inputMode="numeric" />
        ) : null}
      </div>

      {computed.error ? <Callout tone="error">{computed.error}</Callout> : null}

      {computed.result ? (
        <>
          <div className="callout">
            <strong>{computed.result.rule}. </strong>
            <Tex latex={computed.result.statement} />
          </div>
          <div className="stack tight">
            {computed.result.steps.map((step, i) => (
              <div className="step-card revealed" key={i}>
                <div className="step-title">Step {i + 1}. {step.title}</div>
                <div className="step-detail">{step.note}</div>
                <div style={{ marginTop: 4 }}><Tex latex={step.latex} display /></div>
              </div>
            ))}
          </div>
          <div className="lab-readout">
            <div className="readout-row"><span>Simplified form</span><strong><Tex latex={computed.result.resultLatex} /></strong></div>
            <div className="readout-row"><span>Numerical value</span><strong>{formatNumberSmart(computed.result.value)}</strong></div>
          </div>
        </>
      ) : null}
    </div>
  );
}

/* ---------------------------- Standard form lab --------------------------- */

function StandardFormLab() {
  const [numberInput, setNumberInput] = useState('4500000');
  const [sfMantissa, setSfMantissa] = useState('3.2');
  const [sfExponent, setSfExponent] = useState('-4');

  const conversion = useMemo(() => {
    const trimmed = numberInput.replace(/,/g, '').trim();
    const value = Number(trimmed);
    if (!trimmed) return { error: 'Enter a number.', form: null, value: null };
    if (!Number.isFinite(value)) return { error: 'That is not a valid number.', form: null, value: null };
    if (value === 0) return { error: 'Zero has no standard form in this course.', form: null, value: null };
    try {
      return { form: toScientific(value), value, error: '' };
    } catch (error) {
      return { form: null, value: null, error: error instanceof Error ? error.message : 'Could not convert.' };
    }
  }, [numberInput]);

  const usual = useMemo(() => {
    const mantissa = Number(sfMantissa);
    const exponent = Number(sfExponent);
    if (!Number.isFinite(mantissa) || !Number.isInteger(exponent)) {
      return { error: 'Enter a mantissa and a whole-number exponent.' };
    }
    if (Math.abs(mantissa) < 1 || Math.abs(mantissa) >= 10) {
      return { error: 'In standard form the mantissa must satisfy 1 ≤ |a| < 10.' };
    }
    const value = fromScientific({ mantissa, exponent });
    return { value, latex: scientificLatex({ mantissa, exponent }), error: '' };
  }, [sfMantissa, sfExponent]);

  const scaleValue = conversion.value ?? 0;
  const magnitude = scaleValue === 0 ? 0 : Math.abs(scaleValue);
  const position = magnitude > 0 ? Math.max(2, Math.min(98, ((Math.log10(magnitude) + 6) / 13) * 100)) : 0;

  return (
    <div className="stack loose">
      <div className="grid-2">
        <div className="stack tight">
          <TextField
            label="Ordinary number → standard form"
            value={numberInput}
            onChange={setNumberInput}
            inputMode="decimal"
            placeholder="e.g. 4500000"
            error={conversion.error || undefined}
          />
          {conversion.form && conversion.value !== null ? (
            <>
              <div className="math-block">
                <Tex latex={`${formatNumberSmart(Math.abs(conversion.value))} = ${scientificLatex(conversion.form)}`} display />
              </div>
              <div className="lab-readout">
                <div className="readout-row"><span>Mantissa a</span><strong>{conversion.form.mantissa}</strong></div>
                <div className="readout-row"><span>Exponent n</span><strong>{conversion.form.exponent}</strong></div>
                <div className="readout-row"><span>Order of magnitude</span><strong>10^{conversion.form.exponent}</strong></div>
              </div>
            </>
          ) : null}
        </div>

        <div className="stack tight">
          <TextField label="Mantissa a" value={sfMantissa} onChange={setSfMantissa} inputMode="decimal" placeholder="between 1 and 10" />
          <TextField label="Exponent n" value={sfExponent} onChange={setSfExponent} inputMode="numeric" placeholder="e.g. -4" />
          {usual.error ? <Callout tone="error">{usual.error}</Callout> : (
            <div className="math-block">
              <Tex latex={`${usual.latex} = ${usual.value === undefined ? '—' : Number(usual.value.toPrecision(6))}`} display />
            </div>
          )}
          <p className="tiny muted">A positive exponent moves the decimal point right; a negative exponent moves it left.</p>
        </div>
      </div>

      <div>
        <div className="divider-label">Scale comparison</div>
        <svg viewBox="0 0 620 90" role="img" aria-label="Logarithmic scale showing the magnitude of the number">
          <line x1="30" y1="46" x2="590" y2="46" stroke="var(--line-strong)" strokeWidth="1.4" />
          {POWERS_OF_TEN.map((power) => {
            const pos = ((Math.log10(power) + 6) / 13) * 560 + 30;
            return (
              <g key={power}>
                <line x1={pos} y1="40" x2={pos} y2="52" stroke="var(--line-strong)" />
                <text x={pos} y="68" textAnchor="middle" fontSize="8.5" fill="var(--ink-2)">
                  {power >= 1e6 ? `10⁶` : power >= 1e5 ? '10⁵' : power >= 1e4 ? '10⁴' : power >= 1000 ? '10³' : power >= 100 ? '10²' : power >= 10 ? '10' : power >= 1 ? '1' : power >= 0.1 ? '0.1' : power >= 0.01 ? '0.01' : power >= 0.001 ? '0.001' : power >= 0.0001 ? '10⁻⁴' : power >= 0.00001 ? '10⁻⁵' : '10⁻⁶'}
                </text>
              </g>
            );
          })}
          {magnitude > 0 ? (
            <g>
              <line x1={(position / 100) * 560 + 30} y1="20" x2={(position / 100) * 560 + 30} y2="46" stroke="var(--diagram-muted)" strokeWidth="1.6" />
              <circle cx={(position / 100) * 560 + 30} cy="20" r="4" fill="var(--diagram-muted)" />
              <text x={(position / 100) * 560 + 30} y="12" textAnchor="middle" fontSize="10" fill="var(--diagram-muted)">
                {conversion.form ? `${conversion.form.mantissa} × 10^${conversion.form.exponent}` : ''}
              </text>
            </g>
          ) : null}
        </svg>
      </div>
    </div>
  );
}

/* --------------------------- Comparing quantities ------------------------- */

function ComparingLab() {
  const [mode, setMode] = useState<'change' | 'discount' | 'profit' | 'tax' | 'ci'>('change');
  const [v1, setV1] = useState('250');
  const [v2, setV2] = useState('300');
  const [rate, setRate] = useState('18');
  const [principal, setPrincipal] = useState('10000');
  const [years, setYears] = useState('2');
  const [frequency, setFrequency] = useState<CompoundingFrequency>('annual');

  type CalcOutput =
    | { kind: 'change'; data: PercentageChange }
    | { kind: 'discount'; data: DiscountResult }
    | { kind: 'profit'; data: ProfitLossResult }
    | { kind: 'tax'; data: TaxResult }
    | { kind: 'ci'; data: CompoundInterestResult }
    | { error: string };

  const output = useMemo<CalcOutput>(() => {
    try {
      if (mode === 'change') return { kind: 'change', data: percentageChange(Number(v1), Number(v2)) };
      if (mode === 'discount') return { kind: 'discount', data: discount(Number(v1), Number(rate)) };
      if (mode === 'profit') return { kind: 'profit', data: profitLoss(Number(v1), Number(v2)) };
      if (mode === 'tax') return { kind: 'tax', data: addTax(Number(v1), Number(rate)) };
      return { kind: 'ci', data: compoundInterest(Number(principal), Number(rate), Number(years), frequency) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Check the values you entered.' };
    }
  }, [mode, v1, v2, rate, principal, years, frequency]);

  return (
    <div className="stack">
      <div className="toggle-row" style={{ flexWrap: 'wrap' }}>
        {([
          ['change', 'Percentage change'],
          ['discount', 'Discount'],
          ['profit', 'Profit & loss'],
          ['tax', 'Tax / GST'],
          ['ci', 'Compound interest'],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" className={mode === id ? 'active' : ''} onClick={() => setMode(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid-2">
        <div className="stack tight">
          {mode === 'change' ? (
            <>
              <NumberField label="Original value" value={v1} onChange={setV1} />
              <NumberField label="New value" value={v2} onChange={setV2} />
            </>
          ) : null}
          {mode === 'discount' ? (
            <>
              <NumberField label="Marked price ₹" value={v1} onChange={setV1} />
              <NumberField label="Discount %" value={rate} onChange={setRate} />
            </>
          ) : null}
          {mode === 'profit' ? (
            <>
              <NumberField label="Cost price ₹" value={v1} onChange={setV1} />
              <NumberField label="Selling price ₹" value={v2} onChange={setV2} />
            </>
          ) : null}
          {mode === 'tax' ? (
            <>
              <NumberField label="Price before tax ₹" value={v1} onChange={setV1} />
              <NumberField label="Tax rate %" value={rate} onChange={setRate} />
            </>
          ) : null}
          {mode === 'ci' ? (
            <>
              <NumberField label="Principal P ₹" value={principal} onChange={setPrincipal} />
              <NumberField label="Annual rate r %" value={rate} onChange={setRate} />
              <NumberField label="Time t (years)" value={years} onChange={setYears} step={0.5} />
              <SelectField
                label="Compounding"
                value={frequency}
                onChange={(v) => setFrequency(v as CompoundingFrequency)}
                options={Object.entries(FREQUENCY_LABEL).map(([value, label]) => ({ value, label }))}
              />
            </>
          ) : null}
        </div>

        <div className="stack tight">
          {'error' in output ? <Callout tone="error">{output.error}</Callout> : null}
          {!('error' in output) ? (
            <>
              {output.kind === 'change' ? (
                <>
                  <div className="callout">
                    <div className="row between">
                      <span className="small">Direction</span>
                      <strong className="capitalize">{output.data.direction}</strong>
                    </div>
                    <div className="row between" style={{ marginTop: 4 }}>
                      <span className="small">Percentage</span>
                      <strong>{fmt(output.data.percent)}%</strong>
                    </div>
                    <div className="row between" style={{ marginTop: 4 }}>
                      <span className="small">Change</span>
                      <strong>{fmt(output.data.difference)}</strong>
                    </div>
                  </div>
                  {output.data.steps.map((step, i) => (
                    <div key={i} className="tiny">
                      <div className="muted">{step.title}</div>
                      <Tex latex={step.latex} display />
                    </div>
                  ))}
                </>
              ) : null}

              {output.kind === 'discount' ? (
                <>
                  <div className="callout">
                    <div className="row between"><span className="small">Discount</span><strong>{money(output.data.discount)}</strong></div>
                    <div className="row between" style={{ marginTop: 4 }}><span className="small">Selling price</span><strong>{money(output.data.sellingPrice)}</strong></div>
                  </div>
                  {output.data.steps.map((step, i) => (
                    <div key={i} className="tiny"><div className="muted">{step.title}</div><Tex latex={step.latex} display /></div>
                  ))}
                </>
              ) : null}

              {output.kind === 'profit' ? (
                <>
                  <div className="callout">
                    <div className="row between">
                      <span className="small">Outcome</span>
                      <strong className="capitalize">{output.data.outcome === 'none' ? 'No profit or loss' : output.data.outcome}</strong>
                    </div>
                    {output.data.outcome !== 'none' ? (
                      <>
                        <div className="row between" style={{ marginTop: 4 }}><span className="small">Amount</span><strong>{money(output.data.amount)}</strong></div>
                        <div className="row between" style={{ marginTop: 4 }}><span className="small">Percentage</span><strong>{fmt(output.data.percent)}%</strong></div>
                      </>
                    ) : null}
                  </div>
                  {output.data.steps.map((step, i) => (
                    <div key={i} className="tiny"><div className="muted">{step.title}</div><Tex latex={step.latex} display /></div>
                  ))}
                </>
              ) : null}

              {output.kind === 'tax' ? (
                <>
                  <div className="callout">
                    <div className="row between"><span className="small">Tax amount</span><strong>{money(output.data.tax)}</strong></div>
                    <div className="row between" style={{ marginTop: 4 }}><span className="small">Final price</span><strong>{money(output.data.total)}</strong></div>
                  </div>
                  <Tex latex={`\\text{tax} = \\frac{${output.data.taxPercent}}{100} \\times ${output.data.price} = ${fmt(output.data.tax)}`} display />
                </>
              ) : null}

              {output.kind === 'ci' ? (
                <>
                  <div className="callout">
                    <div className="row between"><span className="small">Amount A</span><strong>{money(output.data.amount)}</strong></div>
                    <div className="row between" style={{ marginTop: 4 }}><span className="small">Compound interest</span><strong>{money(output.data.interest)}</strong></div>
                    <div className="row between" style={{ marginTop: 4 }}><span className="small">Rate per period</span><strong>{fmt(output.data.ratePerPeriod * 100, 4)}%</strong></div>
                  </div>
                  {output.data.fractionalNote ? <Callout tone="warning">{output.data.fractionalNote}</Callout> : null}
                </>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {!('error' in output) && output.kind === 'ci' ? (
        <div className="table-wrap">
          <table className="data">
            <caption className="sr-only">Year-by-year compound interest schedule</caption>
            <thead>
              <tr>
                <th>Period</th>
                <th className="num">Opening balance</th>
                <th className="num">Interest</th>
                <th className="num">Closing balance</th>
              </tr>
            </thead>
            <tbody>
              {output.data.schedule.map((period) => (
                <tr key={period.index}>
                  <td>{period.label}</td>
                  <td className="num">{money(period.opening)}</td>
                  <td className="num">{money(period.interest)}</td>
                  <td className="num">{money(period.closing)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

/* ----------------------------------- Lab ---------------------------------- */

function ExponentsLab({ topicId }: { topicId: string }) {
  const [mode, setMode] = useState<'exponent' | 'standard' | 'compare'>(
    ['standard-form', 'usual-form'].includes(topicId) ? 'standard'
      : ['percentage', 'discount', 'profit-loss', 'tax', 'compound-interest'].includes(topicId) ? 'compare'
        : 'exponent',
  );

  return (
    <div className="lab">
      <div className="lab-head">
        <div>
          <h3>Powers and percentages laboratory</h3>
          <p>Every result is computed from the inputs; schedules are built period by period.</p>
        </div>
        <div className="toggle-row" style={{ maxWidth: 400 }}>
          <button type="button" className={mode === 'exponent' ? 'active' : ''} onClick={() => setMode('exponent')}>Exponents</button>
          <button type="button" className={mode === 'standard' ? 'active' : ''} onClick={() => setMode('standard')}>Standard form</button>
          <button type="button" className={mode === 'compare' ? 'active' : ''} onClick={() => setMode('compare')}>Quantities</button>
        </div>
      </div>
      <div style={{ padding: 16 }}>
        {mode === 'exponent' ? <ExponentExplorer /> : null}
        {mode === 'standard' ? <StandardFormLab /> : null}
        {mode === 'compare' ? <ComparingLab /> : null}
      </div>
      <div style={{ borderTop: '1px solid var(--line)', padding: '12px 18px' }}>
        <div className="row between">
          <span className="tiny muted">Compound interest uses A = P(1 + r/n)^(nt).</span>
          <Badge tone="outline">π is not needed here</Badge>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- Definition ------------------------------- */

export const exponentsLesson: ModuleLesson = {
  focus,
  sections,
  Lab: ExponentsLab,
};

export default exponentsLesson;

export { power, parseScientific, toScientific, MathText, Button, Field };
