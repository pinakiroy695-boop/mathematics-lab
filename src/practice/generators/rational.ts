import { Difficulty, Question } from '../../types';
import { Rng } from '../../mathematics/random';
import {
  add,
  cmp,
  div,
  eq,
  frac,
  fractionToLatex,
  fractionToString,
  gcd,
  mul,
  neg,
  parseFraction,
  sub,
  toDecimal,
  interpolateMean,
  interpolateScaling,
  commonDenominator,
  toDenominator,
  abs,
} from '../../mathematics/fractions';
import { makeQuestion, num } from './common';

const tone = (value: number, unit = '') => `${num(value)}${unit}`;

function properFraction(rng: Rng, maxDenominator: number, allowNegative: boolean): { n: number; d: number } {
  let d = rng.int(2, maxDenominator);
  let n = rng.int(1, d - 1);
  const g = gcd(n, d);
  n /= g;
  d /= g;
  if (d === 1) d = 2;
  return { n: allowNegative && rng.bool(0.35) ? -n : n, d };
}

export function generateEquivalent(rng: Rng, difficulty: Difficulty): Question {
  const base = properFraction(rng, difficulty === 'hard' ? 12 : 9, false);
  const k = difficulty === 'easy' ? rng.int(2, 4) : difficulty === 'medium' ? rng.int(3, 7) : rng.int(6, 12);
  const missingNumerator = difficulty === 'hard' ? rng.bool(0.5) : true;
  const targetN = base.n * k;
  const targetD = base.d * k;
  const unknown = missingNumerator ? targetN : targetD;
  const prompt = missingNumerator
    ? `Complete the equivalent fraction: $\\dfrac{${base.n}}{${base.d}} = \\dfrac{?}{${targetD}}$`
    : `Complete the equivalent fraction: $\\dfrac{${base.n}}{${base.d}} = \\dfrac{${targetN}}{?}$`;

  return makeQuestion({
    moduleId: 'rational',
    topicId: 'equivalent',
    difficulty,
    type: 'integer',
    prompt,
    answer: { kind: 'numeric', value: unknown, tolerance: 0 },
    hints: [
      missingNumerator
        ? `What number multiplies ${base.d} to give ${targetD}?`
        : `What number multiplies ${base.n} to give ${targetN}?`,
      `The multiplier is ${k}. Apply the same multiplier to the ${missingNumerator ? 'numerator' : 'denominator'}.`,
    ],
    solution: [
      {
        title: 'Find the multiplier',
        latex: `${targetD} \\div ${base.d} = ${k}`,
        detail: 'Equivalent fractions are made by multiplying numerator and denominator by the same non-zero number.',
      },
      {
        title: 'Apply it to the other part',
        latex: missingNumerator
          ? `${base.n} \\times ${k} = ${targetN}`
          : `${base.d} \\times ${k} = ${targetD}`,
      },
      {
        title: 'Answer',
        latex: missingNumerator
          ? `\\dfrac{${base.n}}{${base.d}} = \\dfrac{${targetN}}{${targetD}}`
          : `\\dfrac{${base.n}}{${base.d}} = \\dfrac{${targetN}}{${targetD}} = \\dfrac{${base.n}}{${base.d}}`,
      },
    ],
    rule: 'Multiplying the numerator and denominator by the same non-zero number gives an equivalent fraction.',
  });
}

export function generateStandardForm(rng: Rng, difficulty: Difficulty): Question {
  const base = properFraction(rng, difficulty === 'easy' ? 6 : 9, false);
  const k = rng.int(2, difficulty === 'hard' ? 9 : 5);
  let n = base.n * k;
  let d = base.d * k;
  let negativeDenominator = rng.bool(0.5);
  if (negativeDenominator) d = -d;
  if (rng.bool(0.4)) n = -n;
  const expected = frac(n, d);
  const g = gcd(Math.abs(n), Math.abs(d));

  return makeQuestion({
    moduleId: 'rational',
    topicId: 'standard-form',
    difficulty,
    type: 'fraction',
    prompt: `Write $\\dfrac{${n}}{${d}}$ in standard form.`,
    answer: { kind: 'rational', value: expected },
    requiredForm: 'lowest-terms',
    hints: [
      d < 0 ? 'A rational number in standard form has a positive denominator.' : 'Check for a common factor.',
      `The common factor is ${g}. Divide numerator and denominator by it.`,
    ],
    solution: [
      ...(d < 0
        ? [{ title: 'Make the denominator positive', detail: 'Multiply numerator and denominator by −1.', latex: `\\dfrac{${n}}{${d}} = \\dfrac{${-n}}{${-d}}` }]
        : []),
      {
        title: 'Divide by the common factor',
        latex: `\\dfrac{${Math.abs(n)} \\div ${g}}{${Math.abs(d)} \\div ${g}} = \\dfrac{${Math.abs(expected.n)}}{${expected.d}}`,
      },
      {
        title: 'Standard form',
        latex: `${expected.n < 0 ? '-' : ''}\\dfrac{${Math.abs(expected.n)}}{${expected.d}}`,
        detail: 'The denominator is positive and the numerator and denominator share no common factor.',
      },
    ],
    rule: 'Standard form: p/q with q > 0 and gcd(p, q) = 1.',
  });
}

export function generateCompare(rng: Rng, difficulty: Difficulty): Question {
  let a = properFraction(rng, difficulty === 'easy' ? 6 : 12, difficulty !== 'easy');
  let b = properFraction(rng, difficulty === 'easy' ? 6 : 12, difficulty !== 'easy');
  const same = difficulty !== 'easy' && rng.bool(0.15);
  if (same) b = { n: a.n * 2, d: a.d * 2 };
  if (eq(frac(a.n, a.d), frac(b.n, b.d)) && !same) b = { n: a.n + 1, d: a.d };
  const A = frac(a.n, a.d);
  const B = frac(b.n, b.d);
  const c = cmp(A, B);
  const signText = c === 0 ? '=' : c < 0 ? '<' : '>';
  const choices = ['<', '>', '='];
  const index = choices.indexOf(signText);
  const lcmDen = commonDenominator(A, B);

  return makeQuestion({
    moduleId: 'rational',
    topicId: 'compare',
    difficulty,
    type: 'mcq',
    prompt: `Compare the two rational numbers. Which sign belongs in the box? $\\dfrac{${A.n}}{${A.d}} \\;\\square\\; \\dfrac{${B.n}}{${B.d}}$`,
    choices,
    answer: { kind: 'choice', index },
    hints: [
      `Write both numbers with the common denominator ${lcmDen}.`,
      c === 0 ? 'The two fractions are equivalent.' : 'Compare the numerators once the denominators match.',
    ],
    solution: [
      {
        title: 'Use a common denominator',
        latex: `\\dfrac{${toDenominator(A, lcmDen).n}}{${lcmDen}} \\;\\square\\; \\dfrac{${toDenominator(B, lcmDen).n}}{${lcmDen}}`,
      },
      {
        title: 'Compare the numerators',
        latex: `${toDenominator(A, lcmDen).n} \\;${signText}\\; ${toDenominator(B, lcmDen).n}`,
      },
      {
        title: 'Answer',
        latex: `\\dfrac{${A.n}}{${A.d}} ${signText} \\dfrac{${B.n}}{${B.d}}`,
        detail: `As decimals: ${num(toDecimal(A), 3)} and ${num(toDecimal(B), 3)}.`,
      },
    ],
    rule: 'With a positive common denominator, the fraction with the larger numerator is larger.',
  });
}

export function generateOrder(rng: Rng, difficulty: Difficulty): Question {
  const pool: { n: number; d: number }[] = [];
  const maxD = difficulty === 'easy' ? 6 : 9;
  while (pool.length < 3) {
    const f = properFraction(rng, maxD, difficulty !== 'easy');
    if (!pool.some((p) => eq(frac(p.n, p.d), frac(f.n, f.d)))) pool.push(f);
  }
  const values = pool.map((p) => frac(p.n, p.d));
  const sorted = [...values].sort(cmp);
  const ascending = sorted.map(fractionToString);
  const descending = [...ascending].reverse();
  const options = [ascending.join(' , '), descending.join(' , ')];
  // Distractor: swap two entries.
  const swapped = [...ascending];
  [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
  options.push(swapped.join(' , '));
  const shuffled = rng.shuffle(options);
  const index = shuffled.indexOf(ascending.join(' , '));

  return makeQuestion({
    moduleId: 'rational',
    topicId: 'order',
    difficulty,
    type: 'mcq',
    prompt: `Which list arranges $\\dfrac{${pool[0].n}}{${pool[0].d}},\\ \\dfrac{${pool[1].n}}{${pool[1].d}},\\ \\dfrac{${pool[2].n}}{${pool[2].d}}$ in ascending order?`,
    choices: shuffled,
    answer: { kind: 'choice', index },
    hints: [
      'Convert each fraction to a decimal, or use a common denominator.',
      'For negative values, the number furthest left is the smallest.',
    ],
    solution: [
      {
        title: 'Write decimal values',
        latex: values
          .map((v) => `${fractionToLatex(v)} \\approx ${num(toDecimal(v), 3)}`)
          .join(',\\quad '),
      },
      { title: 'Order from least to greatest', latex: ascending.join(' < ') },
    ],
    rule: 'Ordering rational numbers is the same as ordering their positions on the number line.',
  });
}

export function generateBetween(rng: Rng, difficulty: Difficulty): Question {
  const a = properFraction(rng, difficulty === 'easy' ? 5 : 9, difficulty === 'hard');
  let b = properFraction(rng, difficulty === 'easy' ? 5 : 9, false);
  if (eq(frac(a.n, a.d), frac(b.n, b.d))) b = { n: b.n + 1, d: b.d };
  const A = frac(a.n, a.d);
  const B = frac(b.n, b.d);
  const count = difficulty === 'hard' ? 3 : 1;
  const method = rng.bool(0.5) ? 'mean' : 'scaling';
  const values = method === 'mean' ? interpolateMean(A, B, count) : interpolateScaling(A, B, count).values;
  const lo = cmp(A, B) < 0 ? A : B;
  const hi = cmp(A, B) < 0 ? B : A;

  return makeQuestion({
    moduleId: 'rational',
    topicId: 'between',
    difficulty,
    type: 'fraction',
    prompt: `Find ${count === 1 ? 'a rational number' : `${count} rational numbers`} strictly between $${fractionToLatex(lo)}$ and $${fractionToLatex(hi)}$.`,
    answer: { kind: 'between', low: lo, high: hi },
    hints: [
      'One reliable method is to take the average of the two values.',
      'Alternatively, rewrite both fractions with a larger common denominator and look for numerators in between.',
      method === 'mean'
        ? 'The average is always strictly between the two numbers.'
        : `Try the denominator ${interpolateScaling(lo, hi, count).denominator}.`,
    ],
    solution: [
      {
        title: 'Method — average',
        latex: `\\frac{1}{2}\\left(${fractionToLatex(lo)} + ${fractionToLatex(hi)}\\right) = ${fractionToLatex(div(add(lo, hi), frac(2)))}`,
      },
      {
        title: 'Method — common denominator',
        latex: `\\dfrac{${interpolateScaling(lo, hi, count).scaledA.n}}{${interpolateScaling(lo, hi, count).denominator}} < \\ldots < \\dfrac{${interpolateScaling(lo, hi, count).scaledB.n}}{${interpolateScaling(lo, hi, count).denominator}}`,
      },
      {
        title: 'Possible answers',
        latex: values.map(fractionToLatex).join(',\\quad '),
        detail: 'Any value strictly between the two given numbers is accepted.',
      },
    ],
    rule: 'Between any two distinct rational numbers there are infinitely many rational numbers.',
  });
}

export function generateAddSub(rng: Rng, difficulty: Difficulty): Question {
  const useThree = difficulty === 'hard';
  const a = properFraction(rng, difficulty === 'easy' ? 6 : 9, difficulty !== 'easy');
  const b = properFraction(rng, difficulty === 'easy' ? 6 : 9, difficulty !== 'easy');
  const op: '+' | '-' = rng.bool(0.5) ? '+' : '-';
  const A = frac(a.n, a.d);
  const B = frac(b.n, b.d);
  const result = op === '+' ? add(A, B) : sub(A, B);
  const c = properFraction(rng, 9, difficulty === 'hard');
  const C = frac(c.n, c.d);
  const total = useThree ? add(result, C) : result;
  const den = commonDenominator(A, B);

  return makeQuestion({
    moduleId: 'rational',
    topicId: 'add-sub',
    difficulty,
    type: 'fraction',
    prompt: useThree
      ? `Calculate $\\dfrac{${A.n}}{${A.d}} ${op} \\dfrac{${B.n}}{${B.d}} + \\dfrac{${C.n}}{${C.d}}$ and write the answer in lowest terms.`
      : `Calculate $\\dfrac{${A.n}}{${A.d}} ${op} \\dfrac{${B.n}}{${B.d}}$ and write the answer in lowest terms.`,
    answer: { kind: 'rational', value: total },
    hints: [
      `The lowest common denominator of the first two denominators is ${den}.`,
      `Rewrite each fraction with denominator ${den}, then combine the numerators.`,
      'Finish by reducing the result and making the denominator positive.',
    ],
    solution: [
      {
        title: 'Write with a common denominator',
        latex: `\\dfrac{${toDenominator(A, den).n}}{${den}} ${op} \\dfrac{${toDenominator(B, den).n}}{${den}}`,
        detail: 'The denominator is the same, so the numerators can be combined.',
      },
      {
        title: 'Combine the numerators',
        latex: `\\dfrac{${toDenominator(A, den).n} ${op} ${toDenominator(B, den).n}}{${den}} = ${fractionToLatex(result)}`,
      },
      ...(useThree
        ? [{
            title: 'Add the third fraction',
            latex: `${fractionToLatex(result)} + ${fractionToLatex(C)} = ${fractionToLatex(total)}`,
          }]
        : []),
      {
        title: 'Answer in lowest terms',
        latex: fractionToLatex(total),
        detail: eq(total, frac(total.n, total.d)) ? undefined : 'Reduce the fraction.',
      },
    ],
    rule: 'To add or subtract rational numbers, use a common denominator first.',
  });
}

export function generateMulDiv(rng: Rng, difficulty: Difficulty): Question {
  const a = properFraction(rng, difficulty === 'easy' ? 6 : 9, difficulty !== 'easy');
  let b = properFraction(rng, difficulty === 'easy' ? 6 : 9, difficulty !== 'easy');
  if (b.n === 0) b = { n: 1, d: 2 };
  const A = frac(a.n, a.d);
  const B = frac(b.n, b.d);
  const op: '×' | '÷' = rng.bool(0.55) ? '×' : '÷';
  const result = op === '×' ? mul(A, B) : div(A, B);
  const reciprocal = frac(B.d, B.n);

  return makeQuestion({
    moduleId: 'rational',
    topicId: 'mul-div',
    difficulty,
    type: 'fraction',
    prompt: `Calculate $\\dfrac{${A.n}}{${A.d}} ${op} \\dfrac{${B.n}}{${B.d}}$ and give your answer in lowest terms.`,
    answer: { kind: 'rational', value: result },
    hints: [
      op === '×'
        ? 'Multiply the numerators together and the denominators together.'
        : 'Dividing by a fraction is the same as multiplying by its reciprocal.',
      op === '×' ? 'Cancel common factors before multiplying to keep the numbers small.' : `The reciprocal of ${B.n}/${B.d} is ${B.d}/${B.n}.`,
      'Remember: a negative times a negative is positive.',
    ],
    solution: [
      op === '×'
        ? {
            title: 'Multiply straight across',
            latex: `\\dfrac{${A.n} \\times ${B.n}}{${A.d} \\times ${B.d}} = \\dfrac{${A.n * B.n}}{${A.d * B.d}}`,
            detail: 'Cancel shared factors before multiplying when possible.',
          }
        : {
            title: 'Multiply by the reciprocal',
            latex: `\\dfrac{${A.n}}{${A.d}} \\times \\dfrac{${reciprocal.n}}{${reciprocal.d}}`,
            detail: 'Dividing by a number is multiplying by its reciprocal.',
          },
      {
        title: 'Simplify',
        latex: fractionToLatex(result),
        detail: 'The denominator is positive and the fraction is fully reduced.',
      },
    ],
    rule: 'a/b ÷ c/d = a/b × d/c, provided c ≠ 0.',
  });
}

export function generateSimplify(rng: Rng, difficulty: Difficulty): Question {
  const base = properFraction(rng, 9, difficulty === 'hard');
  const k = rng.int(3, difficulty === 'easy' ? 6 : 12);
  let n = base.n * k;
  let d = base.d * k;
  if (rng.bool(0.3)) { n = -n; }
  const value = frac(n, d);
  const g = gcd(Math.abs(n), Math.abs(d));

  return makeQuestion({
    moduleId: 'rational',
    topicId: 'simplify',
    difficulty,
    type: 'fraction',
    prompt: `Reduce $\\dfrac{${n}}{${d}}$ to its lowest terms.`,
    answer: { kind: 'rational', value },
    requiredForm: 'lowest-terms',
    hints: [
      `Find the HCF of ${Math.abs(n)} and ${Math.abs(d)}.`,
      `The highest common factor is ${g}.`,
    ],
    solution: [
      { title: 'Find the HCF', latex: `\\text{HCF}(${Math.abs(n)}, ${Math.abs(d)}) = ${g}` },
      {
        title: 'Divide both parts',
        latex: `\\dfrac{${n} \\div ${g}}{${d} \\div ${g}} = ${fractionToLatex(value)}`,
      },
      {
        title: 'Answer',
        latex: fractionToLatex(value),
        detail: 'Numerator and denominator now share no common factor.',
      },
    ],
    rule: 'A fraction is in lowest terms when the HCF of the numerator and denominator is 1.',
  });
}

const RATIONAL_GENERATORS: Record<string, (rng: Rng, difficulty: Difficulty) => Question> = {
  equivalent: generateEquivalent,
  'standard-form': generateStandardForm,
  compare: generateCompare,
  order: generateOrder,
  between: generateBetween,
  'add-sub': generateAddSub,
  'mul-div': generateMulDiv,
  simplify: generateSimplify,
};

export default RATIONAL_GENERATORS;

export { abs, neg, parseFraction, tone };
