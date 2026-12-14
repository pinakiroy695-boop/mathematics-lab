import { Difficulty, Question } from '../../types';
import { Rng } from '../../mathematics/random';
import {
  polyToLatex,
  parseExpression,
  toPoly,
  collectLikeTerms,
  substitute,
  expandBinomialProduct,
  polyMul,
  polyAdd,
  polyNeg,
  polyDegree,
} from '../../mathematics/algebra';
import { gcd, fractionToLatex, frac } from '../../mathematics/fractions';
import { makeQuestion } from './common';

const monomial = (coef: number, power: number, variable = 'x'): string => {
  if (power === 0) return String(coef);
  const coefText = coef === 1 ? '' : coef === -1 ? '-' : String(coef);
  return `${coefText}${variable}${power === 1 ? '' : `^${power}`}`;
};

const signedMonomial = (coef: number, power: number, first = false, variable = 'x'): string => {
  if (coef === 0) return '';
  const body = monomial(Math.abs(coef), power, variable);
  if (first) return `${coef < 0 ? '-' : ''}${body}`;
  return ` ${coef < 0 ? '-' : '+'} ${body}`;
};

export function generateTerms(rng: Rng, difficulty: Difficulty): Question {
  const a = rng.nonZero(-9, 9);
  const b = rng.nonZero(-12, 12);
  const c = rng.int(-15, 15);
  const expr = `${signedMonomial(a, 2, true)}${signedMonomial(b, 1)}${signedMonomial(c, 0)}`;
  const askConstant = difficulty !== 'easy' && rng.bool(0.4);
  const answer = askConstant ? c : b;
  return makeQuestion({
    moduleId: 'algebra',
    topicId: 'terms',
    difficulty,
    type: 'integer',
    prompt: askConstant
      ? `What is the constant term in $${polyToLatex(toPoly(parseExpression(expr)))}$?`
      : `What is the coefficient of $x$ in $${polyToLatex(toPoly(parseExpression(expr)))}$?`,
    answer: { kind: 'numeric', value: answer, tolerance: 0 },
    hints: [
      askConstant
        ? 'A constant term has no variable attached.'
        : 'The coefficient is the number multiplying x, including its sign.',
      'Terms are separated by + and − signs.',
    ],
    solution: [
      { title: 'Write the expression', latex: polyToLatex(toPoly(parseExpression(expr))) },
      {
        title: askConstant ? 'Identify the constant' : 'Identify the x-term',
        latex: askConstant
          ? `\\text{constant} = ${c}`
          : `${signedMonomial(b, 1, true)} \\Rightarrow \\text{coefficient} = ${b}`,
      },
    ],
    rule: 'A coefficient includes the sign in front of its term.',
  });
}

export function generateLikeTerms(rng: Rng, difficulty: Difficulty): Question {
  const variable = rng.pick(['x', 'y', 'a', 'm']);
  const power = rng.int(1, difficulty === 'easy' ? 1 : 2);
  const other = rng.pick(['x', 'y', 'a', 'm'].filter((v) => v !== variable));
  const pairs = [
    { pair: `${rng.int(2, 7)}${variable}${power > 1 ? `^${power}` : ''} and ${rng.int(2, 9)}${variable}${power > 1 ? `^${power}` : ''}`, like: true },
    { pair: `${rng.int(2, 7)}${variable}${power > 1 ? `^${power}` : ''} and ${rng.int(2, 9)}${variable}^${power + 1}`, like: false },
    { pair: `${rng.int(2, 7)}${variable} and ${rng.int(2, 9)}${other}`, like: false },
    { pair: `${rng.int(2, 7)}${variable} and ${rng.int(2, 9)}`, like: false },
  ];
  // Ensure exactly one correct option.
  const correctIndex = pairs.findIndex((p) => p.like);
  const chosen = pairs[correctIndex >= 0 ? correctIndex : 0];
  const options = pairs.map((p) => p.pair);
  const shuffled = rng.shuffle(options);
  return makeQuestion({
    moduleId: 'algebra',
    topicId: 'like-terms',
    difficulty,
    type: 'mcq',
    prompt: 'Which pair consists of like terms?',
    choices: shuffled,
    answer: { kind: 'choice', index: shuffled.indexOf(chosen.pair) },
    hints: [
      'Like terms have exactly the same variable part, with the same powers.',
      'Coefficients may differ; variables and exponents may not.',
    ],
    solution: [
      { title: 'Like terms', latex: chosen.pair },
      { title: 'Why', detail: 'The variable part is identical, so the coefficients can be combined.' },
    ],
    rule: 'Like terms have identical variable parts.',
  });
}

export function generateAddSubExpressions(rng: Rng, difficulty: Difficulty): Question {
  const a1 = rng.nonZero(-6, 6);
  const b1 = rng.nonZero(-9, 9);
  const a2 = rng.nonZero(-6, 6);
  const b2 = rng.nonZero(-9, 9);
  const op = rng.bool(0.5) ? '+' : '−';
  const first = `${signedMonomial(a1, 1, true)}${signedMonomial(b1, 0)}`;
  const second = `${signedMonomial(a2, 1, true)}${signedMonomial(b2, 0)}`;
  const left = parseExpression(first);
  const right = parseExpression(second);
  const combined = op === '+' ? polyAdd(toPoly(left), toPoly(right)) : polyAdd(toPoly(left), polyNeg(toPoly(right)));
  return makeQuestion({
    moduleId: 'algebra',
    topicId: 'add-sub',
    difficulty,
    type: 'expression',
    prompt: `Simplify: $(${polyToLatex(toPoly(left))}) ${op} (${polyToLatex(toPoly(right))})$`,
    answer: { kind: 'expression', variable: 'x' },
    expectedExpression: polyToLatex(combined).replace(/\\frac\{(-?\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\\/g, ''),
    hints: [
      op === '+' ? 'Remove the brackets; the signs stay the same.' : 'Subtract every term of the second bracket, changing its sign.',
      'Then collect like terms.',
    ],
    solution: [
      { title: 'Remove the brackets', latex: `${polyToLatex(toPoly(left))} ${op} (${polyToLatex(toPoly(right))})` },
      { title: 'Collect like terms', latex: polyToLatex(combined) },
    ],
    rule: 'Only like terms can be combined.',
  });
}

export function generateMonomialProduct(rng: Rng, difficulty: Difficulty): Question {
  const c1 = rng.nonZero(-7, 7);
  const c2 = rng.nonZero(-7, 7);
  const p1 = rng.int(1, difficulty === 'hard' ? 4 : 2);
  const p2 = rng.int(1, difficulty === 'hard' ? 4 : 2);
  const variable = rng.pick(['x', 'y', 'a']);
  const product = `${c1 * c2}${variable}${p1 + p2 === 1 ? '' : `^${p1 + p2}`}`;
  const expr = `(${monomial(c1, p1, variable)})(${monomial(c2, p2, variable)})`;
  return makeQuestion({
    moduleId: 'algebra',
    topicId: 'monomial-product',
    difficulty,
    type: 'expression',
    prompt: `Multiply: $${expr.replace(/\^/g, '^')}$`,
    answer: { kind: 'expression', variable },
    expectedExpression: product,
    hints: [
      'Multiply the coefficients.',
      'When multiplying powers of the same base, add the exponents.',
    ],
    solution: [
      { title: 'Multiply coefficients', latex: `${c1} \\times ${c2} = ${c1 * c2}` },
      { title: 'Add the exponents', latex: `${variable}^{${p1}} \\times ${variable}^{${p2}} = ${variable}^{${p1 + p2}}` },
      { title: 'Answer', latex: `${c1 * c2}${variable}^{${p1 + p2}}` },
    ],
    rule: 'a^m × a^n = a^(m+n).',
  });
}

export function generateBinomialProduct(rng: Rng, difficulty: Difficulty): Question {
  const a = rng.nonZero(-7, 7);
  const b = rng.nonZero(-7, 7);
  const coeff = difficulty === 'easy' ? 1 : rng.int(2, 3);
  const left = `(${monomial(coeff, 1)} ${a > 0 ? '+' : '-'} ${Math.abs(a)})`;
  const right = `(x ${b > 0 ? '+' : '-'} ${Math.abs(b)})`;
  const expanded = polyMul(toPoly(parseExpression(left)), toPoly(parseExpression(right)));
  const expansion = expandBinomialProduct(left, right);
  return makeQuestion({
    moduleId: 'algebra',
    topicId: 'binomial-product',
    difficulty,
    type: 'expression',
    prompt: `Expand and simplify: $${left}${right}$`,
    answer: { kind: 'expression', variable: 'x' },
    expectedExpression: polyToLatex(expanded).replace(/\\frac\{(-?\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\\/g, ''),
    hints: [
      'Multiply each term of the first bracket by each term of the second.',
      'There are four partial products before simplifying.',
      `The middle terms combine to give the coefficient of x.`,
    ],
    solution: [
      ...expansion.partials.map((p) => ({ title: `Multiply ${p.label}`, latex: p.latex })),
      { title: 'Collect like terms', latex: polyToLatex(expanded) },
    ],
    rule: '(x + a)(x + b) = x² + (a + b)x + ab.',
  });
}

export function generateExpansion(rng: Rng, difficulty: Difficulty): Question {
  const a = rng.int(2, 5);
  const b = rng.int(-7, 7);
  const c = rng.int(1, 4);
  const d = rng.int(-6, 6);
  const left = `(${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)})`;
  const right = `(${c}x ${d >= 0 ? '+' : '-'} ${Math.abs(d)})`;
  const expanded = polyMul(toPoly(parseExpression(left)), toPoly(parseExpression(right)));
  return makeQuestion({
    moduleId: 'algebra',
    topicId: 'expansion',
    difficulty,
    type: 'expression',
    prompt: `Expand: $${left}${right}$`,
    answer: { kind: 'expression', variable: 'x' },
    expectedExpression: polyToLatex(expanded).replace(/\\frac\{(-?\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\\/g, ''),
    hints: [
      'Use the distributive law on every pair of terms.',
      `The x² term comes from ${a}x × ${c}x.`,
      'Combine the two x-terms at the end.',
    ],
    solution: [
      { title: 'First terms', latex: `${a}x \\times ${c}x = ${a * c}x^2` },
      { title: 'Outer and inner terms', latex: `${a * d}x \\text{ and } ${b * c}x` },
      { title: 'Last terms', latex: `${b} \\times ${d} = ${b * d}` },
      { title: 'Combine', latex: polyToLatex(expanded) },
    ],
    rule: 'Multiply every term in the first bracket by every term in the second.',
  });
}

export function generateIdentity(rng: Rng, difficulty: Difficulty): Question {
  const mode = difficulty === 'hard' ? 'expand' : rng.pick(['numeric', 'expand']);
  if (mode === 'numeric') {
    const base = rng.pick([100, 200, 50, 30]);
    const offset = rng.int(1, 5);
    const value = base + offset;
    const result = value * value;
    return makeQuestion({
      moduleId: 'algebra',
      topicId: 'identities',
      difficulty,
      type: 'integer',
      prompt: `Use the identity $(a+b)^2 = a^2 + 2ab + b^2$ to evaluate $${value}^2$.`,
      answer: { kind: 'numeric', value: result, tolerance: 0 },
      hints: [
        `Write ${value} as ${base} + ${offset}.`,
        `Then ${value}^2 = ${base}^2 + 2(${base})(${offset}) + ${offset}^2.`,
      ],
      solution: [
        { title: 'Choose a and b', latex: `a = ${base},\\ b = ${offset}` },
        { title: 'Substitute', latex: `${base}^2 + 2(${base})(${offset}) + ${offset}^2` },
        { title: 'Calculate', latex: `${base * base} + ${2 * base * offset} + ${offset * offset} = ${result}` },
      ],
      rule: '(a + b)² = a² + 2ab + b².',
      marks: 2,
    });
  }
  if (mode === 'expand') {
    const a = rng.int(2, 6);
    const b = rng.int(1, 7);
    const minus = rng.bool(0.5);
    const expr = minus ? `(${a}x - ${b})^2` : `(${a}x + ${b})^2`;
    const expanded = toPoly(parseExpression(expr));
    return makeQuestion({
      moduleId: 'algebra',
      topicId: 'identities',
      difficulty,
      type: 'expression',
      prompt: `Expand using the identity: $${expr}$`,
      answer: { kind: 'expression', variable: 'x' },
      expectedExpression: polyToLatex(expanded).replace(/\\frac\{(-?\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\\/g, ''),
      hints: [
        minus ? 'Use (a − b)² = a² − 2ab + b².' : 'Use (a + b)² = a² + 2ab + b².',
        `Here a = ${a}x and b = ${b}.`,
      ],
      solution: [
        { title: 'Apply the identity', latex: minus ? '(a-b)^2 = a^2 - 2ab + b^2' : '(a+b)^2 = a^2 + 2ab + b^2' },
        { title: 'Substitute', latex: `(${a}x)^2 ${minus ? '-' : '+'} 2(${a}x)(${b}) + ${b}^2` },
        { title: 'Simplify', latex: polyToLatex(expanded) },
      ],
      rule: '(a ± b)² = a² ± 2ab + b².',
      marks: 2,
    });
  }
  // Difference of squares, numeric.
  const a = rng.int(20, 60);
  const b = rng.int(1, 9);
  return makeQuestion({
    moduleId: 'algebra',
    topicId: 'identities',
    difficulty,
    type: 'integer',
    prompt: `Evaluate $(${a}+${b})(${a}-${b})$ using the identity $a^2 - b^2$.`,
    answer: { kind: 'numeric', value: a * a - b * b, tolerance: 0 },
    hints: ['This is a difference of squares.', `Compute ${a}^2 - ${b}^2.`],
    solution: [
      { title: 'Use the identity', latex: `(${a}+${b})(${a}-${b}) = ${a}^2 - ${b}^2` },
      { title: 'Calculate', latex: `${a * a} - ${b * b} = ${a * a - b * b}` },
    ],
    rule: '(a + b)(a − b) = a² − b².',
  });
}

export function generateSubstitution(rng: Rng, difficulty: Difficulty): Question {
  const a = rng.nonZero(-5, 5);
  const b = rng.nonZero(-7, 7);
  const c = rng.int(-9, 9);
  const x = rng.nonZero(-5, 5);
  const value = a * x * x + b * x + c;
  return makeQuestion({
    moduleId: 'algebra',
    topicId: 'substitution',
    difficulty,
    type: 'integer',
    prompt: `Evaluate $${monomial(a, 2)} ${b > 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)}$ when $x = ${x}$.`,
    answer: { kind: 'numeric', value, tolerance: 0 },
    hints: [
      `Substitute x = ${x} in place of every x.`,
      `Remember that (${x})² = ${x * x}, which is positive.`,
      'Work out each term before adding.',
    ],
    solution: [
      { title: 'Substitute', latex: `${a}(${x})^2 ${b > 0 ? '+' : '-'} ${Math.abs(b)}(${x}) ${c >= 0 ? '+' : '-'} ${Math.abs(c)}` },
      { title: 'Evaluate each term', latex: `${a * x * x} ${b * x >= 0 ? '+' : '-'} ${Math.abs(b * x)} ${c >= 0 ? '+' : '-'} ${Math.abs(c)}` },
      { title: 'Answer', latex: String(value) },
    ],
    rule: 'Substitution replaces the variable with a value, keeping the order of operations.',
  });
}

export function generateFactorisation(rng: Rng, difficulty: Difficulty): Question {
  const g = rng.int(2, 9);
  const a = rng.int(1, 5);
  const b = rng.nonZero(-7, 7);
  const power = difficulty === 'easy' ? 1 : 2;
  const polyStr = `${g * a}x^${power + 1} ${g * b >= 0 ? '+' : '-'} ${Math.abs(g * b)}x`;
  const inner = `${a}x${power === 1 ? '' : `^${power}`}`;
  const factoredForm = `${g}x(${inner} ${b >= 0 ? '+' : '-'} ${Math.abs(b)})`;
  const expandedPoly = toPoly(parseExpression(polyStr));

  return makeQuestion({
    moduleId: 'algebra',
    topicId: 'factorisation',
    difficulty,
    type: 'expression',
    prompt: `Factorise: $${polyToLatex(expandedPoly)}$`,
    answer: { kind: 'expression', variable: 'x' },
    expectedExpression: factoredForm,
    hints: [
      `The highest common factor of the coefficients is ${g}.`,
      'Take out the lowest power of x that appears in every term.',
      `The answer has the form ${g}x( … ).`,
    ],
    solution: [
      { title: 'Find the common factor', latex: `\text{HCF of coefficients} = ${g},\quad \text{common power of } x = x` },
      { title: 'Factorise', latex: factoredForm },
      { title: 'Check by expanding', latex: polyToLatex(expandedPoly) },
    ],
    rule: 'ab + ac = a(b + c).',
    marks: 2,
  });
}

const ALGEBRA_GENERATORS: Record<string, (rng: Rng, difficulty: Difficulty) => Question> = {
  terms: generateTerms,
  'like-terms': generateLikeTerms,
  'add-sub': generateAddSubExpressions,
  'monomial-product': generateMonomialProduct,
  'binomial-product': generateBinomialProduct,
  expansion: generateExpansion,
  identities: generateIdentity,
  substitution: generateSubstitution,
  factorisation: generateFactorisation,
};

export default ALGEBRA_GENERATORS;

export { gcd, fractionToLatex, frac, collectLikeTerms, substitute, polyDegree };
