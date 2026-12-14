import { Difficulty, Question } from '../../types';
import { Rng } from '../../mathematics/random';
import { toScientific, parseScientific } from '../../mathematics/exponents';
import {
  compoundInterest,
  discount,
  profitLoss,
  addTax,
  percentageChange,
  fmt,
} from '../../mathematics/percentages';
import { frac, fractionToLatex } from '../../mathematics/fractions';
import { makeQuestion } from './common';

const plainNumber = (x: number): string => {
  if (Math.abs(x) >= 1) return String(Number(x.toFixed(10)));
  return Number(x.toFixed(10)).toString();
};

export function generateLaws(rng: Rng, difficulty: Difficulty): Question {
  const base = rng.int(2, difficulty === 'easy' ? 5 : 9);
  const m = rng.int(2, difficulty === 'easy' ? 4 : 6);
  const n = rng.int(1, difficulty === 'easy' ? 3 : 5);
  const mode = rng.pick(['product', 'quotient', 'power']);
  if (mode === 'product') {
    return makeQuestion({
      moduleId: 'exponents',
      topicId: 'laws',
      difficulty,
      type: 'expression',
      prompt: `Simplify: $${base}^{${m}} \\times ${base}^{${n}}$`,
      answer: { kind: 'expression', variable: 'a' },
      expectedExpression: `${base}^${m + n}`,
      hints: ['The bases are the same.', 'Add the exponents and keep the base.'],
      solution: [
        { title: 'Apply the product law', latex: `a^m \\times a^n = a^{m+n}` },
        { title: 'Substitute', latex: `${base}^{${m}+${n}} = ${base}^{${m + n}}` },
        { title: 'Evaluate', latex: `${base}^{${m + n}} = ${Math.pow(base, m + n)}` },
      ],
      rule: 'aᵐ × aⁿ = aᵐ⁺ⁿ.',
    });
  }
  if (mode === 'quotient') {
    const big = Math.max(m, n) + rng.int(1, 3);
    const small = Math.min(m, n);
    return makeQuestion({
      moduleId: 'exponents',
      topicId: 'laws',
      difficulty,
      type: 'expression',
      prompt: `Simplify: $\\dfrac{${base}^{${big}}}{${base}^{${small}}}$`,
      answer: { kind: 'expression', variable: 'a' },
      expectedExpression: `${base}^${big - small}`,
      hints: ['Same base, so subtract the exponents.', 'Larger exponent minus smaller exponent.'],
      solution: [
        { title: 'Apply the quotient law', latex: '\\frac{a^m}{a^n} = a^{m-n}' },
        { title: 'Subtract', latex: `${base}^{${big}-${small}} = ${base}^{${big - small}}` },
        { title: 'Evaluate', latex: `${base}^{${big - small}} = ${Math.pow(base, big - small)}` },
      ],
      rule: 'aᵐ ÷ aⁿ = aᵐ⁻ⁿ (a ≠ 0).',
    });
  }
  const outer = rng.int(2, 3);
  return makeQuestion({
    moduleId: 'exponents',
    topicId: 'laws',
    difficulty,
    type: 'expression',
    prompt: `Simplify: $\\left(${base}^{${m}}\\right)^{${outer}}$`,
    answer: { kind: 'expression', variable: 'a' },
    expectedExpression: `${base}^${m * outer}`,
    hints: ['A power raised to a power multiplies the exponents.', 'Keep the base the same.'],
    solution: [
      { title: 'Apply the power law', latex: '(a^m)^n = a^{mn}' },
      { title: 'Multiply', latex: `${base}^{${m} \\times ${outer}} = ${base}^{${m * outer}}` },
      { title: 'Evaluate', latex: `${base}^{${m * outer}} = ${Math.pow(base, m * outer)}` },
    ],
    rule: '(aᵐ)ⁿ = aᵐⁿ.',
  });
}

export function generateSimplification(rng: Rng, difficulty: Difficulty): Question {
  const v = rng.pick(['a', 'x', 'm', 'y']);
  const mode = rng.int(0, 2);
  if (mode === 0) {
    const p = rng.int(3, 9);
    const q = rng.int(2, 6);
    return makeQuestion({
      moduleId: 'exponents',
      topicId: 'simplification',
      difficulty,
      type: 'expression',
      prompt: `Simplify: $${v}^{${p}} \\times ${v}^{${q}}$`,
      answer: { kind: 'expression', variable: v },
      expectedExpression: `${v}^${p + q}`,
      hints: ['Same base, so add the exponents.'],
      solution: [
        { title: 'Product law', latex: `${v}^{${p}} \\times ${v}^{${q}} = ${v}^{${p + q}}` },
      ],
      rule: 'aᵐ × aⁿ = aᵐ⁺ⁿ.',
    });
  }
  if (mode === 1) {
    const p = rng.int(6, 12);
    const q = rng.int(2, 5);
    return makeQuestion({
      moduleId: 'exponents',
      topicId: 'simplification',
      difficulty,
      type: 'expression',
      prompt: `Simplify: $\\dfrac{${v}^{${p}}}{${v}^{${q}}}$`,
      answer: { kind: 'expression', variable: v },
      expectedExpression: `${v}^${p - q}`,
      hints: ['Same base, so subtract the exponents.'],
      solution: [
        { title: 'Quotient law', latex: `\\frac{${v}^{${p}}}{${v}^{${q}}} = ${v}^{${p - q}}` },
      ],
      rule: 'aᵐ ÷ aⁿ = aᵐ⁻ⁿ.',
    });
  }
  const p = rng.int(2, 5);
  const q = rng.int(2, 4);
  return makeQuestion({
    moduleId: 'exponents',
    topicId: 'simplification',
    difficulty,
    type: 'expression',
    prompt: `Simplify: $\\left(${v}^{${p}}\\right)^{${q}}$`,
    answer: { kind: 'expression', variable: v },
    expectedExpression: `${v}^${p * q}`,
    hints: ['Multiply the exponents.', 'The base does not change.'],
    solution: [
      { title: 'Power of a power', latex: `\\left(${v}^{${p}}\\right)^{${q}} = ${v}^{${p * q}}` },
    ],
    rule: '(aᵐ)ⁿ = aᵐⁿ.',
  });
}

export function generateNegativeExponents(rng: Rng, difficulty: Difficulty): Question {
  const base = rng.int(2, difficulty === 'easy' ? 4 : 7);
  const power = rng.int(1, difficulty === 'easy' ? 2 : 4);
  const value = frac(1, Math.pow(base, power));
  return makeQuestion({
    moduleId: 'exponents',
    topicId: 'negative-exponents',
    difficulty,
    type: 'fraction',
    prompt: `Evaluate $${base}^{-${power}}$, leaving your answer as a fraction in lowest terms.`,
    answer: { kind: 'rational', value },
    requiredForm: 'lowest-terms',
    hints: ['A negative exponent means the reciprocal of the positive power.', `${base}^{-${power}} = 1/${base}^{${power}}.`],
    solution: [
      { title: 'Apply the negative exponent rule', latex: `${base}^{-${power}} = \\dfrac{1}{${base}^{${power}}}` },
      { title: 'Evaluate the denominator', latex: `${base}^{${power}} = ${Math.pow(base, power)}` },
      { title: 'Answer', latex: fractionToLatex(value) },
    ],
    rule: 'a⁻ⁿ = 1/aⁿ.',
  });
}

export function generateStandardForm(rng: Rng, difficulty: Difficulty): Question {
  const mantissaChoices = [1.5, 2.4, 3.2, 4.5, 5.6, 6.25, 7.5, 8.2, 9.6];
  const mantissa = rng.pick(mantissaChoices);
  const positive = rng.bool(0.65);
  const exponent = positive ? rng.int(3, difficulty === 'easy' ? 5 : 8) : -rng.int(3, difficulty === 'easy' ? 4 : 6);
  const value = mantissa * Math.pow(10, exponent);
  return makeQuestion({
    moduleId: 'exponents',
    topicId: 'standard-form',
    difficulty,
    type: 'expression',
    prompt: `Write $${plainNumber(value)}$ in standard form.`,
    answer: { kind: 'expression', variable: 'a' },
    expectedExpression: `${mantissa}*10^${exponent}`,
    requiredForm: 'standard-form',
    hints: [
      'Move the decimal point until exactly one non-zero digit remains before it.',
      `That requires moving the point ${Math.abs(exponent)} places to the ${positive ? 'left' : 'right'}.`,
    ],
    solution: [
      { title: 'Place the decimal point', latex: `${plainNumber(value)} = ${mantissa} \\times 10^{${exponent}}` },
      { title: 'Check the mantissa', detail: `1 ≤ ${mantissa} < 10, so this is standard form.` },
    ],
    rule: 'Standard form: a × 10ⁿ with 1 ≤ |a| < 10.',
  });
}

export function generateUsualForm(rng: Rng, difficulty: Difficulty): Question {
  const mantissa = rng.pick([1.2, 2.5, 3.4, 4.75, 5.6, 7.25, 8.5]);
  const positive = rng.bool(0.5);
  const exponent = positive ? rng.int(3, 6) : -rng.int(2, 5);
  const value = mantissa * Math.pow(10, exponent);
  return makeQuestion({
    moduleId: 'exponents',
    topicId: 'usual-form',
    difficulty,
    type: 'decimal',
    prompt: `Write $${mantissa} \\times 10^{${exponent}}$ as an ordinary decimal.`,
    answer: { kind: 'numeric', value, tolerance: Math.abs(value) * 1e-9 + 1e-12 },
    hints: [
      exponent > 0 ? `Move the decimal point ${exponent} places to the right.` : `Move the decimal point ${Math.abs(exponent)} places to the left.`,
      'Add zeros as place holders where needed.',
    ],
    solution: [
      { title: 'Shift the decimal point', latex: `${mantissa} \\times 10^{${exponent}} = ${plainNumber(value)}` },
    ],
    rule: 'Multiplying by 10ⁿ shifts the decimal point n places.',
  });
}

export function generatePercentage(rng: Rng, difficulty: Difficulty): Question {
  const original = rng.int(4, 40) * 25;
  const percent = rng.pick([5, 10, 12, 15, 20, 25, 30]);
  const increase = rng.bool(0.5);
  const next = increase ? original * (1 + percent / 100) : original * (1 - percent / 100);
  const mode = difficulty === 'easy' ? 'percent' : rng.pick(['percent', 'new']);
  if (mode === 'percent') {
    const result = percentageChange(original, next);
    return makeQuestion({
      moduleId: 'exponents',
      topicId: 'percentage',
      difficulty,
      type: 'numeric',
      prompt: `A value changes from $${original}$ to $${Number(next.toFixed(2))}$. Find the percentage ${increase ? 'increase' : 'decrease'}.`,
      answer: { kind: 'numeric', value: Number(result.percent.toFixed(2)), tolerance: 0.02 },
      hints: ['Find the change first.', 'Divide the change by the original value and multiply by 100.'],
      solution: result.steps.map((s) => ({ title: s.title, latex: s.latex, detail: s.note })),
      rule: 'Percentage change = (change ÷ original) × 100%.',
    });
  }
  return makeQuestion({
    moduleId: 'exponents',
    topicId: 'percentage',
    difficulty,
    type: 'numeric',
    prompt: `${increase ? 'Increase' : 'Decrease'} $${original}$ by $${percent}\%$`,
    answer: { kind: 'numeric', value: Number(next.toFixed(2)), tolerance: 0.02 },
    hints: [`${percent}% of ${original} is ${fmt((original * percent) / 100)}.`, increase ? 'Add it to the original.' : 'Subtract it from the original.'],
    solution: [
      { title: 'Find the increase', latex: `\\frac{${percent}}{100} \\times ${original} = ${fmt((original * percent) / 100)}` },
      { title: 'Add to the original', latex: `${original} + ${fmt((original * percent) / 100)} = ${Number(next.toFixed(2))}` },
    ],
    rule: 'New value = original × (1 ± p/100).',
    marks: 2,
  });
}

export function generateDiscount(rng: Rng, difficulty: Difficulty): Question {
  const mp = rng.int(4, 40) * 50;
  const percent = rng.pick([5, 10, 12.5, 15, 20, 25, 30]);
  const result = discount(mp, percent);
  const askSP = difficulty !== 'hard' || rng.bool(0.5);
  return makeQuestion({
    moduleId: 'exponents',
    topicId: 'discount',
    difficulty,
    type: 'numeric',
    prompt: askSP
      ? `The marked price of an item is ₹${mp}. A discount of ${percent}% is offered. Find the selling price.`
      : `The marked price of an item is ₹${mp}. After a ${percent}% discount, find the discount amount.`,
    answer: { kind: 'numeric', value: Number((askSP ? result.sellingPrice : result.discount).toFixed(2)), tolerance: 0.02 },
    hints: [
      `The discount is ${percent}% of ₹${mp}.`,
      askSP ? 'Selling price = marked price − discount.' : 'Discount = percentage × marked price.',
    ],
    solution: result.steps.map((s) => ({ title: s.title, latex: s.latex, detail: s.note })),
    rule: 'SP = MP − discount, where discount is a percentage of MP.',
    marks: 2,
  });
}

export function generateProfitLoss(rng: Rng, difficulty: Difficulty): Question {
  const cp = rng.int(4, 30) * 25;
  const percent = rng.pick([4, 8, 10, 12, 15, 20, 25]);
  const profit = rng.bool(0.6);
  const sp = profit ? cp * (1 + percent / 100) : cp * (1 - percent / 100);
  const result = profitLoss(cp, sp);
  return makeQuestion({
    moduleId: 'exponents',
    topicId: 'profit-loss',
    difficulty,
    type: 'numeric',
    prompt: `An article is bought for ₹${cp} and sold for ₹${Number(sp.toFixed(2))}. Find the ${profit ? 'profit' : 'loss'} percentage.`,
    answer: { kind: 'numeric', value: Number(result.percent.toFixed(2)), tolerance: 0.05 },
    hints: ['Profit or loss = SP − CP.', 'Percentage is always calculated on the cost price.'],
    solution: result.steps.map((s) => ({ title: s.title, latex: s.latex, detail: s.note })),
    rule: 'Profit % = (SP − CP)/CP × 100.',
    marks: 2,
  });
}

export function generateTax(rng: Rng, difficulty: Difficulty): Question {
  const price = rng.int(10, 80) * 50;
  const rate = rng.pick([5, 12, 18, 28]);
  const result = addTax(price, rate);
  const askTotal = difficulty !== 'hard' || rng.bool(0.5);
  return makeQuestion({
    moduleId: 'exponents',
    topicId: 'tax',
    difficulty,
    type: 'numeric',
    prompt: askTotal
      ? `A product is priced at ₹${price}. GST at ${rate}% is added. Find the final price.`
      : `A product is priced at ₹${price}. GST at ${rate}% is added. Find the GST amount.`,
    answer: { kind: 'numeric', value: Number((askTotal ? result.total : result.tax).toFixed(2)), tolerance: 0.02 },
    hints: [`GST = ${rate}% of ₹${price}.`, askTotal ? 'Add the GST to the original price.' : 'That is the tax alone.'],
    solution: [
      { title: 'Calculate the tax', latex: `\\frac{${rate}}{100} \\times ${price} = ${fmt(result.tax)}` },
      { title: askTotal ? 'Add it to the price' : 'Answer', latex: askTotal ? `${price} + ${fmt(result.tax)} = ${fmt(result.total)}` : `${fmt(result.tax)}` },
    ],
    rule: 'Final price = price × (1 + GST/100).',
    marks: 2,
  });
}

export function generateCompoundInterest(rng: Rng, difficulty: Difficulty): Question {
  const principal = rng.pick([5000, 8000, 10000, 12000, 15000, 20000, 25000]);
  const rate = rng.pick([5, 8, 10, 12]);
  const years = difficulty === 'easy' ? rng.int(2, 2) : rng.int(2, 3);
  const frequency = difficulty === 'hard' ? rng.pick(['half-yearly', 'quarterly'] as const) : 'annual';
  const result = compoundInterest(principal, rate, years, frequency);
  const askCI = rng.bool(0.6);
  const label = frequency === 'annual' ? 'annually' : frequency === 'half-yearly' ? 'half-yearly' : 'quarterly';
  return makeQuestion({
    moduleId: 'exponents',
    topicId: 'compound-interest',
    difficulty,
    type: 'numeric',
    prompt: `Find the ${askCI ? 'compound interest' : 'amount'} on ₹${principal} at ${rate}% per annum for ${years} years, compounded ${label}.`,
    answer: { kind: 'numeric', value: Number((askCI ? result.interest : result.amount).toFixed(2)), tolerance: 0.1 },
    hints: [
      frequency === 'annual' ? 'Use A = P(1 + r)^t.' : `There are ${result.periodsPerYear} compounding periods per year; divide the rate by ${result.periodsPerYear}.`,
      askCI ? 'Compound interest = amount − principal.' : 'Substitute P, r and t carefully.',
    ],
    solution: [
      {
        title: 'Compound interest formula',
        latex: 'A = P\\left(1 + \\frac{r}{n}\\right)^{nt}',
      },
      {
        title: 'Substitute',
        latex: `A = ${principal}\\left(1 + \\frac{${rate / 100}}{${result.periodsPerYear}}\\right)^{${result.periodsPerYear} \\times ${years}}`,
      },
      { title: 'Amount', latex: `A = ${fmt(result.amount)}` },
      { title: askCI ? 'Compound interest' : 'Answer', latex: askCI ? `\\text{CI} = ${fmt(result.amount)} - ${principal} = ${fmt(result.interest)}` : `${fmt(result.amount)}` },
    ],
    rule: 'A = P(1 + r/n)^(nt), CI = A − P.',
    marks: 3,
  });
}

const EXPONENT_GENERATORS: Record<string, (rng: Rng, difficulty: Difficulty) => Question> = {
  laws: generateLaws,
  simplification: generateSimplification,
  'negative-exponents': generateNegativeExponents,
  'standard-form': generateStandardForm,
  'usual-form': generateUsualForm,
  percentage: generatePercentage,
  discount: generateDiscount,
  'profit-loss': generateProfitLoss,
  tax: generateTax,
  'compound-interest': generateCompoundInterest,
};

export default EXPONENT_GENERATORS;

export { toScientific, parseScientific, frac };
