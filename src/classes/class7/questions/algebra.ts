import { Difficulty, Question } from '../../../types';
import { Rng } from '../../../mathematics/random';
import { makeQuestion, num } from './common';

type Gen = (rng: Rng, difficulty: Difficulty) => Question;

const expressions: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const a = rng.int(2, 6);
    const b = rng.int(1, 9);
    const x = rng.int(-4, 5);
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Evaluate $${a}x + ${b}$ when $x = ${x}$.`,
      answer: num(a * x + b),
      hints: ['Replace x with its value.', x < 0 ? 'Put the negative value in brackets before multiplying.' : 'Multiply first, then add.'],
      solution: [
        { title: 'Substitute', latex: `${a}(${x}) + ${b}` },
        { title: 'Multiply', latex: `${a * x} + ${b}` },
        { title: 'Answer', latex: `${a * x + b}` },
      ],
      rule: 'Substitute, then follow the order of operations.',
    });
  }
  if (difficulty === 'medium') {
    const a = rng.int(2, 7);
    const b = rng.int(2, 7);
    const c = rng.int(1, 9);
    const d = rng.int(1, 9);
    const coef = a + b;
    const constant = c - d;
    const expected = `${coef}x${constant >= 0 ? '+' : ''}${constant}`;
    return makeQuestion({
      difficulty, type: 'expression',
      prompt: `Simplify $${a}x + ${c} + ${b}x - ${d}$.`,
      answer: { kind: 'expression' },
      expectedExpression: expected,
      hints: ['Collect the x terms together.', 'Collect the constants together.'],
      solution: [
        { title: 'Group like terms', latex: `(${a}x + ${b}x) + (${c} - ${d})` },
        { title: 'Combine', latex: `${coef}x + ${constant}` },
        { title: 'Check', detail: 'Unlike terms cannot be combined any further.' },
      ],
      rule: 'ax + bx = (a + b)x.',
    });
  }
  const a = rng.int(3, 8);
  const b = rng.int(1, 6);
  const c = rng.int(1, 4);
  const d = rng.int(1, 7);
  const coef = a - c;
  const constant = b - d;
  const expected = `${coef === 0 ? '' : coef === 1 ? 'x' : coef === -1 ? '-x' : `${coef}x`}${constant === 0 ? '' : `${constant > 0 ? '+' : ''}${constant}`}` || '0';
  return makeQuestion({
    difficulty, type: 'expression',
    prompt: `Subtract $${c}x + ${d}$ from $${a}x + ${b}$.`,
    answer: { kind: 'expression' },
    expectedExpression: expected,
    hints: ['Write the difference in the correct order.', 'Distribute the minus sign over both terms in the bracket.'],
    solution: [
      { title: 'Write the subtraction', latex: `(${a}x + ${b}) - (${c}x + ${d})` },
      { title: 'Remove the bracket', latex: `${a}x + ${b} - ${c}x - ${d}` },
      { title: 'Collect like terms', latex: `${coef}x + ${constant}` },
    ],
    rule: '−(A + B) = −A − B.',
  });
};

const equations: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const a = rng.int(-9, 12);
    const x = rng.int(-6, 10);
    const b = x + a;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Solve $x + ${a} = ${b}$.`,
      answer: num(x),
      hints: ['Subtract the same number from both sides.', `Subtract ${a} from both sides.`],
      solution: [
        { title: 'Subtract both sides', latex: `x + ${a} - ${a} = ${b} - ${a}` },
        { title: 'Simplify', latex: `x = ${x}` },
        { title: 'Verify', latex: `${x} + ${a} = ${b}` },
      ],
      rule: 'Do the same operation to both sides.',
    });
  }
  if (difficulty === 'medium') {
    const a = rng.int(2, 9);
    const x = rng.int(2, 12);
    const b = rng.int(-8, 8);
    const c = a * x + b;
    return makeQuestion({
      difficulty, type: 'integer',
      prompt: `Solve $${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}$.`,
      answer: num(x),
      hints: [b >= 0 ? `Subtract ${b} from both sides first.` : `Add ${-b} to both sides first.`, `Then divide both sides by ${a}.`],
      solution: [
        { title: b >= 0 ? 'Undo the addition' : 'Undo the subtraction', latex: `${a}x = ${c - b}` },
        { title: 'Divide both sides', latex: `x = \\frac{${c - b}}{${a}} = ${x}` },
        { title: 'Verify', latex: `${a}(${x}) ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}` },
      ],
      rule: 'Undo addition/subtraction first, then multiplication/division.',
    });
  }
  const a = rng.int(2, 6);
  const x = rng.int(-5, 8);
  const inner = rng.int(1, 6);
  const c = a * (x + inner);
  return makeQuestion({
    difficulty, type: 'integer',
    prompt: `Solve $${a}(x + ${inner}) = ${c}$.`,
    answer: num(x),
    hints: ['Divide both sides by the multiplier, or expand the bracket.', 'Both methods give the same equation.'],
    solution: [
      { title: 'Divide both sides', latex: `x + ${inner} = \\frac{${c}}{${a}} = ${c / a}` },
      { title: 'Subtract', latex: `x = ${c / a} - ${inner} = ${x}` },
      { title: 'Verify', latex: `${a}(${x} + ${inner}) = ${c}` },
    ],
    rule: 'Divide both sides by a non-zero factor before adding or subtracting.',
  });
};

const inequalities: Gen = (rng, difficulty) => {
  if (difficulty === 'easy') {
    const b = rng.int(-6, 8);
    const sign = rng.bool() ? '>' : '<';
    const values = [b - 2, b, b + 2];
    const correct = sign === '>' ? 2 : 0;
    return makeQuestion({
      difficulty, type: 'mcq',
      prompt: `Which value satisfies $x ${sign} ${b}$?`,
      choices: values.map(String),
      answer: { kind: 'choice', index: correct },
      hints: ['Substitute each value into the inequality.', `The inequality with ${sign} excludes the boundary.`],
      solution: [
        { title: 'Test each value', detail: values.map((v) => `${v} ${sign} ${b}? ${sign === '>' ? v > b : v < b}`).join('; ') },
        { title: 'Answer', detail: `${values[correct]} ${sign} ${b} is true.` },
      ],
      rule: 'A strict inequality excludes the boundary value.',
    });
  }
  if (difficulty === 'medium') {
    const a = rng.int(2, 9);
    const b = rng.int(1, 10);
    const c = a + b;
    return makeQuestion({
      difficulty, type: 'mcq',
      prompt: `Solve $x + ${b} > ${c}$.`,
      choices: [`x > ${c - b}`, `x > ${c + b}`, `x < ${c - b}`, `x < ${c + b}`],
      answer: { kind: 'choice', index: 0 },
      hints: ['Subtract the same number from both sides.', 'The inequality sign does not change when subtracting.'],
      solution: [
        { title: 'Subtract both sides', latex: `x + ${b} - ${b} > ${c} - ${b}` },
        { title: 'Simplify', latex: `x > ${c - b}` },
      ],
      rule: 'Adding or subtracting does not reverse an inequality.',
    });
  }
  const a = rng.int(2, 6);
  const limit = rng.int(2, 8) * a;
  return makeQuestion({
    difficulty, type: 'mcq',
    prompt: `Solve $-${a}x \\ge ${limit}$.`,
    choices: [`x \\le ${-limit / a}`, `x \\ge ${-limit / a}`, `x \\le ${limit / a}`, `x \\ge ${limit / a}`],
    answer: { kind: 'choice', index: 0 },
    hints: ['Divide both sides by a negative number.', 'Dividing by a negative reverses the inequality sign.'],
    solution: [
      { title: 'Divide both sides', latex: `x \\le \\frac{${limit}}{-${a}}` },
      { title: 'Simplify', latex: `x \\le ${-limit / a}` },
      { title: 'Reason', detail: 'Dividing by a negative number reverses the sign.' },
    ],
    rule: 'Multiplying or dividing by a negative reverses the inequality.',
  });
};

const registry: Record<string, Gen> = {
  expressions,
  equations,
  inequalities,
};

export default registry;
