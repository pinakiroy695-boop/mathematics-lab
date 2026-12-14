import { Difficulty, Question } from '../../../types';
import { Rng } from '../../../mathematics/random';
import { frac, fractionToString, toDecimal, cmp } from '../../../mathematics/fractions';
import { makeQuestion, num, fracAnswer } from './common';

type Gen = (rng: Rng, difficulty: Difficulty) => Question;

const integers: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const a = rng.int(-9, 9);
    const b = rng.int(-9, 9);
    const answer = a + b;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Calculate $${a} + (${b})$.`,
      answer: num(answer),
      hints: ['Start at the first integer on the number line.', b < 0 ? 'Adding a negative moves left.' : 'Adding a positive moves right.'],
      solution: [
        { title: 'Start on the number line', detail: `Begin at ${a}.` },
        { title: b < 0 ? 'Move left' : 'Move right', detail: `${b < 0 ? 'Adding ' + b + ' moves ' + Math.abs(b) + ' steps left' : 'Adding ' + b + ' moves ' + b + ' steps right'}.` },
        { title: 'Result', latex: `${a} + (${b}) = ${answer}` },
      ],
      rule: 'Adding a negative integer moves left; adding a positive integer moves right.',
    });
  }
  if (difficulty === 'medium') {
    const a = rng.int(-9, 9);
    const b = rng.int(1, 12);
    const answer = a - b;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Calculate $${a} - ${b}$.`,
      answer: num(answer),
      hints: ['Subtracting b is the same as adding −b.', `Rewrite as ${a} + (${-b}).`],
      solution: [
        { title: 'Rewrite the subtraction', latex: `${a} - ${b} = ${a} + (${-b})` },
        { title: 'Combine the signs', detail: `Adding ${-b} moves ${b} steps left from ${a}.` },
        { title: 'Result', latex: `${answer}` },
        { title: 'Check the distance', detail: `The distance between ${a} and ${answer} is ${Math.abs(answer - a)}.` },
      ],
      rule: 'a − b = a + (−b).',
    });
  }
  const a = rng.int(2, 9);
  const b = rng.int(2, 9);
  const c = rng.int(-12, 12);
  const answer = -a * b + c;
  return makeQuestion({
    difficulty, type: 'multistep',
    prompt: `Calculate $(-${a}) \\times ${b} + (${c})$.`,
    answer: num(answer),
    hints: ['Do the multiplication before the addition.', 'A negative times a positive is negative.'],
    solution: [
      { title: 'Multiply first', latex: `(-${a}) \\times ${b} = ${-a * b}` },
      { title: 'Add the third integer', latex: `${-a * b} + (${c}) = ${answer}` },
      { title: 'Sign check', detail: 'Different signs give a negative product; the addition then moves along the number line.' },
    ],
    rule: 'Order of operations: multiplication before addition.',
  });
};

const fractions: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const d = rng.int(2, 9);
    const n = rng.int(1, d - 1);
    const k = rng.int(2, 5);
    const answer = frac(n, d);
    return makeQuestion({
      difficulty, type: 'fraction',
      prompt: `Write $\\dfrac{${n * k}}{${d * k}}$ in its simplest form.`,
      answer: fracAnswer(n, d),
      requiredForm: 'lowest-terms',
      hints: [`Both numbers are divisible by ${k}.`, 'Divide the numerator and the denominator by the HCF.'],
      solution: [
        { title: 'Find the common factor', detail: `The HCF of ${n * k} and ${d * k} is ${k}.` },
        { title: 'Divide both parts', latex: `\\frac{${n * k} \\div ${k}}{${d * k} \\div ${k}} = \\frac{${n}}{${d}}` },
        { title: 'Answer', detail: fractionToString(answer) },
      ],
      rule: 'Dividing numerator and denominator by the same number gives an equivalent fraction.',
    });
  }
  if (difficulty === 'medium') {
    const b = rng.int(2, 8);
    const d = rng.int(2, 8);
    const denominator = b * d;
    const a = rng.int(1, b - 1);
    const c = rng.int(1, d - 1);
    const sum = frac(a, b).n * (denominator / frac(a, b).d) + frac(c, d).n * (denominator / frac(c, d).d);
    return makeQuestion({
      difficulty, type: 'fraction',
      prompt: `Calculate $\\dfrac{${a}}{${b}} + \\dfrac{${c}}{${d}}$. Give the answer in its simplest form.`,
      answer: fracAnswer(sum, denominator),
      requiredForm: 'lowest-terms',
      hints: [`Use the common denominator ${denominator}.`, 'Convert both fractions before adding.'],
      solution: [
        { title: 'Common denominator', latex: `\\frac{${a}}{${b}} = \\frac{${a * d}}{${denominator}},\\quad \\frac{${c}}{${d}} = \\frac{${c * b}}{${denominator}}` },
        { title: 'Add the numerators', latex: `\\frac{${a * d} + ${c * b}}{${denominator}} = \\frac{${sum}}{${denominator}}` },
        { title: 'Simplify', latex: `\\frac{${sum}}{${denominator}} = ${'\\frac{' + frac(sum, denominator).n + '}{' + frac(sum, denominator).d + '}'}` },
      ],
      rule: 'Add fractions with a common denominator, then reduce.',
    });
  }
  const a = rng.int(1, 5);
  const b = rng.int(2, 6);
  const c = rng.int(1, 5);
  const d = rng.int(2, 6);
  const product = frac(a, b).n * frac(c, d).n;
  const denom = frac(a, b).d * frac(c, d).d;
  return makeQuestion({
    difficulty, type: 'fraction',
    prompt: `Calculate $\\dfrac{${a}}{${b}} \\times \\dfrac{${c}}{${d}} \\div \\dfrac{1}{2}$.`,
    answer: fracAnswer(product * 2, denom),
    requiredForm: 'lowest-terms',
    hints: ['Multiply the two fractions first.', 'Dividing by 1/2 is multiplying by 2.'],
    solution: [
      { title: 'Multiply the first pair', latex: `\\frac{${a}}{${b}} \\times \\frac{${c}}{${d}} = \\frac{${product}}{${denom}}` },
      { title: 'Divide by 1/2', latex: `\\frac{${product}}{${denom}} \\div \\frac{1}{2} = \\frac{${product}}{${denom}} \\times 2 = \\frac{${product * 2}}{${denom}}` },
      { title: 'Simplify', detail: `The result is ${fractionToString(frac(product * 2, denom))}, which is ${toDecimal(frac(product * 2, denom)).toFixed(4)} as a decimal.` },
    ],
    rule: 'Dividing by a fraction multiplies by its reciprocal.',
  });
};

const decimals: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const a = rng.int(10, 90) / 10;
    const b = rng.int(10, 90) / 100;
    const answer = Number((a + b).toFixed(3));
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Calculate $${a} + ${b}$.`,
      answer: num(answer, 0.001),
      hints: ['Line up the decimal points.', 'Write the numbers with the same number of decimal places.'],
      solution: [
        { title: 'Align the points', latex: `${a.toFixed(2)} + ${b.toFixed(2)}` },
        { title: 'Add column by column', detail: 'Add tenths to tenths and hundredths to hundredths.' },
        { title: 'Answer', latex: `${answer}` },
      ],
      rule: 'Align decimal points before adding or subtracting.',
    });
  }
  if (difficulty === 'medium') {
    const a = rng.int(11, 99) / 10;
    const b = rng.int(2, 9);
    const answer = Number((a * b).toFixed(3));
    return makeQuestion({
      difficulty, type: 'decimal',
      prompt: `Calculate $${a} \\times ${b}$.`,
      answer: num(answer, 0.001),
      hints: ['Multiply as whole numbers first.', 'The product has one decimal place because the first factor has one.'],
      solution: [
        { title: 'Ignore the point', latex: `${Math.round(a * 10)} \\times ${b} = ${Math.round(a * 10) * b}` },
        { title: 'Place the decimal point', detail: `The factors have ${(a.toFixed(1).split('.')[1] ?? '').length + 0} decimal place in total, so the answer has one.` },
        { title: 'Answer', latex: `${answer}` },
      ],
      rule: 'The number of decimal places in a product is the sum of the decimal places in the factors.',
    });
  }
  const value = rng.int(12, 480) / 100;
  const answer = Number((value * 1000).toFixed(2));
  return makeQuestion({
    difficulty, type: 'decimal',
    prompt: `A ribbon is $${value.toFixed(2)}$ m long. How many millimetres is that?`,
    answer: num(answer, 0.01),
    unit: 'mm',
    hints: ['1 m = 1000 mm.', 'Multiplying by 1000 moves the decimal point three places right.'],
    solution: [
      { title: 'Conversion factor', latex: `1\\ \\text{m} = 1000\\ \\text{mm}` },
      { title: 'Multiply', latex: `${value.toFixed(2)} \\times 1000 = ${answer}` },
      { title: 'Answer', detail: `${answer} mm` },
    ],
    rule: 'Multiplying by 1000 moves the decimal point three places to the right.',
  });
};

const rationals: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const p = rng.int(1, 9);
    const q = rng.int(2, 9);
    const answer = frac(p, q);
    return makeQuestion({
      difficulty, type: 'fraction',
      prompt: `Write $\\dfrac{${p}}{-${q}}$ in standard form.`,
      answer: fracAnswer(-p, q),
      requiredForm: 'lowest-terms',
      hints: ['The denominator must be positive.', 'Move the negative sign to the numerator.'],
      solution: [
        { title: 'Move the sign', latex: `\\frac{${p}}{-${q}} = -\\frac{${p}}{${q}}` },
        { title: 'Reduce if possible', detail: 'The numerator and denominator now have no common factor other than 1.' },
        { title: 'Answer', detail: fractionToString(answer) },
      ],
      rule: 'Standard form requires q > 0 and gcd(p, q) = 1.',
    });
  }
  if (difficulty === 'medium') {
    const a = frac(rng.int(-9, 9), rng.int(2, 9));
    const b = frac(rng.int(-9, 9), rng.int(2, 9));
    const c = cmp(a, b);
    return makeQuestion({
      difficulty, type: 'mcq',
      prompt: `Compare $${fractionToString(a)}$ and $${fractionToString(b)}$. Which statement is true?`,
      choices: [
        `${fractionToString(a)} > ${fractionToString(b)}`,
        `${fractionToString(a)} < ${fractionToString(b)}`,
        `${fractionToString(a)} = ${fractionToString(b)}`,
      ],
      answer: { kind: 'choice', index: c > 0 ? 0 : c < 0 ? 1 : 2 },
      hints: ['Cross-multiply to compare without a common denominator.', 'For negative values, the number further left is smaller.'],
      solution: [
        { title: 'Cross products', latex: `${a.n} \\times ${b.d} = ${a.n * b.d},\\quad ${b.n} \\times ${a.d} = ${b.n * a.d}` },
        { title: 'Compare', detail: `${a.n * b.d} ${c > 0 ? '>' : c < 0 ? '<' : '='} ${b.n * a.d}, so ${fractionToString(a)} ${c > 0 ? '>' : c < 0 ? '<' : '='} ${fractionToString(b)}.` },
        { title: 'Decimal check', detail: `${toDecimal(a).toFixed(3)} versus ${toDecimal(b).toFixed(3)}.` },
      ],
      rule: 'For positive denominators, a/b < c/d exactly when ad < bc.',
    });
  }
  const a = frac(rng.int(-5, 5), rng.int(2, 6));
  const b = frac(-rng.int(1, 3), rng.int(2, 7));
  return makeQuestion({
    difficulty, type: 'fraction',
    prompt: `Calculate $${fractionToString(a)} - \\left(${fractionToString(b)}\\right)$ and give the answer in simplest form.`,
    answer: fracAnswer(a.n * b.d - b.n * a.d, a.d * b.d),
    requiredForm: 'lowest-terms',
    hints: ['Subtracting a negative adds its absolute value.', 'Use a common denominator.'],
    solution: [
      { title: 'Rewrite the subtraction', latex: `${fractionToString(a)} + ${fractionToString(frac(-b.n, b.d))}` },
      { title: 'Common denominator', latex: `\\frac{${a.n * b.d}}{${a.d * b.d}} + \\frac{${-b.n * a.d}}{${a.d * b.d}}` },
      { title: 'Answer', detail: fractionToString(frac(a.n * b.d - b.n * a.d, a.d * b.d)) },
    ],
    rule: 'a − (−b) = a + b; keep the signs attached to the numerators.',
  });
};

const powers: Gen = (rng, difficulty) => {
  const base = rng.int(2, 6);
  if (difficulty === 'easy') {
    const e = rng.int(2, 5);
    const answer = Math.pow(base, e);
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Evaluate $${base}^{${e}}$.`,
      answer: num(answer),
      hints: [`Write ${base} as a factor ${e} times.`, 'Multiply step by step.'],
      solution: [
        { title: 'Expand the power', latex: `${base}^{${e}} = ${Array.from({ length: e }, () => base).join(' \\times ')}` },
        { title: 'Multiply', latex: `= ${answer}` },
      ],
      rule: 'A power is repeated multiplication of the base.',
    });
  }
  if (difficulty === 'medium') {
    const m = rng.int(1, 4);
    const n = rng.int(1, 3);
    const answer = Math.pow(base, m + n);
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Simplify and evaluate $${base}^{${m}} \\times ${base}^{${n}}$.`,
      answer: num(answer),
      hints: ['The bases are the same, so add the exponents.', `Write the answer as ${base} to the power of ${m + n}.`],
      solution: [
        { title: 'Apply the product law', latex: `${base}^{${m}} \\times ${base}^{${n}} = ${base}^{${m + n}}` },
        { title: 'Evaluate', latex: `${base}^{${m + n}} = ${answer}` },
      ],
      rule: 'aᵐ × aⁿ = aᵐ⁺ⁿ.',
    });
  }
  const c = rng.int(2, 4);
  const m = rng.int(1, 3);
  const n = rng.int(1, 3);
  const answer = Math.pow(base, m * n) + c;
  return makeQuestion({
    difficulty, type: 'multistep',
    prompt: `Evaluate $(${base}^{${m}})^{${n}} + ${c}$.`,
    answer: num(answer),
    hints: ['A power raised to a power multiplies the exponents.', 'Evaluate the power before adding.'],
    solution: [
      { title: 'Power of a power', latex: `(${base}^{${m}})^{${n}} = ${base}^{${m * n}}` },
      { title: 'Evaluate', latex: `${base}^{${m * n}} = ${Math.pow(base, m * n)}` },
      { title: 'Add the constant', latex: `${Math.pow(base, m * n)} + ${c} = ${answer}` },
    ],
    rule: '(aᵐ)ⁿ = aᵐⁿ.',
  });
};

const sets: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const a = rng.int(1, 8);
    const b = rng.int(1, 8);
    const c = rng.int(1, 8);
    const list = [a, b, c, a];
    const card = new Set(list).size;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Find $n(A)$ for $A = \\{${list.join(', ')}\\}$.`,
      answer: num(card),
      hints: ['Repeated elements are written only once in a set.', 'Count the distinct values.'],
      solution: [
        { title: 'List the distinct elements', detail: `A = {${[...new Set(list)].join(', ')}}.` },
        { title: 'Count them', latex: `n(A) = ${card}` },
      ],
      rule: 'n(A) counts distinct elements only.',
    });
  }
  if (difficulty === 'medium') {
    const size = rng.int(3, 6);
    const values = Array.from({ length: size }, (_, i) => i + 1);
    const shuffled = rng.shuffle(values);
    const same = rng.bool();
    const second = same ? [...shuffled].reverse() : [...shuffled, size + 1];
    const equal = size === second.length && shuffled.every((v) => second.includes(v));
    const equivalent = size === second.length;
    return makeQuestion({
      difficulty, type: 'mcq',
      prompt: `$A = \\{${shuffled.join(', ')}\\}$ and $B = \\{${second.join(', ')}\\}$. Which statement is correct?`,
      choices: [
        'A and B are equal sets.',
        'A and B are equivalent but not equal.',
        'A and B are neither equal nor equivalent.',
      ],
      answer: { kind: 'choice', index: equal ? 0 : equivalent ? 1 : 2 },
      hints: ['Equal means exactly the same elements.', 'Equivalent means only the same cardinality.'],
      solution: [
        { title: 'Count the elements', detail: `n(A) = ${size}, n(B) = ${second.length}.` },
        { title: 'Compare the elements', detail: equal ? 'Every element of A is in B and both have the same size, so A = B.' : equivalent ? 'They have the same size but different elements, so they are equivalent, not equal.' : 'The sizes differ, so neither condition holds.' },
      ],
      rule: 'Equal sets contain the same elements; equivalent sets have the same cardinal number.',
    });
  }
  const common = Array.from({ length: rng.int(1, 3) }, () => rng.int(1, 6));
  const onlyA = Array.from({ length: rng.int(1, 3) }, () => rng.int(7, 12));
  const onlyB = Array.from({ length: rng.int(1, 3) }, () => rng.int(13, 18));
  const A = [...new Set([...common, ...onlyA])];
  const B = [...new Set([...common, ...onlyB])];
  const union = new Set([...A, ...B]).size;
  return makeQuestion({
    difficulty, type: 'integer',
    prompt: `$A = \\{${A.join(', ')}\\}$ and $B = \\{${B.join(', ')}\\}$. Find $n(A \\cup B)$.`,
    answer: num(union),
    hints: ['The union contains every element that appears in either set.', 'Count shared elements only once.'],
    solution: [
      { title: 'List the union', detail: `A ∪ B = {${[...new Set([...A, ...B])].join(', ')}}.` },
      { title: 'Count', latex: `n(A \\cup B) = ${union}` },
      { title: 'Check with cardinality', detail: `n(A) + n(B) − n(A ∩ B) = ${A.length} + ${B.length} − ${new Set([...A].filter((v) => B.includes(v))).size}.` },
    ],
    rule: 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B).',
  });
};

const registry: Record<string, Gen> = {
  integers,
  fractions,
  decimals,
  rationals,
  powers,
  sets,
};

export default registry;
