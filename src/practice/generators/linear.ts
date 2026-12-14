import { Difficulty, Question, SolutionStep } from '../../types';
import { Rng } from '../../mathematics/random';
import { solveLinear, formatSignedProduct } from '../../mathematics/linear';

import { makeQuestion } from './common';

const term = (coef: number, constant: number, variable = 'x'): string => {
  if (constant === 0) return formatSignedProduct(coef, variable);
  return `${formatSignedProduct(coef, variable)} ${constant > 0 ? '+' : '-'} ${Math.abs(constant)}`;
};

const wrap = (expr: string, factor: number): string =>
  factor === 1 ? `(${expr})` : `${factor}(${expr})`;

function equationQuestion(args: {
  left: string;
  right: string;
  difficulty: Difficulty;
  topicId: string;
  prompt?: string;
  hints: string[];
  rule: string;
}): Question {
  const result = solveLinear(args.left, args.right);
  if (result.status !== 'unique' || !result.exactSolution) {
    // Defensive fallback: regenerating is handled by the session builder.
    throw new Error('Generated a linear equation without a unique solution.');
  }
  const steps: SolutionStep[] = result.steps;
  return makeQuestion({
    moduleId: 'linear',
    topicId: args.topicId,
    difficulty: args.difficulty,
    type: 'fraction',
    prompt: args.prompt ?? `Solve for $x$: $${result.leftLatex} = ${result.rightLatex}$`,
    answer: { kind: 'rational', value: result.exactSolution },
    hints: args.hints,
    solution: steps,
    rule: args.rule,
  });
}

export function generateOneStep(rng: Rng, difficulty: Difficulty): Question {
  const x = rng.int(-12, 12) || 3;
  if (difficulty === 'easy') {
    const a = rng.int(2, 9) * (rng.bool(0.3) ? -1 : 1);
    return equationQuestion({
      left: formatSignedProduct(a, 'x'),
      right: String(a * x),
      difficulty,
      topicId: 'one-step',
      hints: [
        `Both sides are multiplied by ${a}.`,
        `Divide both sides by ${a}.`,
        'Check by substituting your answer back into the equation.',
      ],
      rule: 'To undo multiplication, divide both sides by the same number.',
    });
  }
  if (difficulty === 'medium') {
    const b = rng.int(-15, 15);
    return equationQuestion({
      left: `x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}`,
      right: String(x + b),
      difficulty,
      topicId: 'one-step',
      hints: [
        `${b >= 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} on both sides.`,
        'The variable is already isolated after one inverse operation.',
      ],
      rule: 'To undo an addition, subtract; to undo a subtraction, add.',
    });
  }
  const a = rng.nonZero(-9, 9);
  const b = rng.int(-9, 9);
  const x0 = a * rng.int(-6, 8);
  return equationQuestion({
    left: `x / ${a} ${b >= 0 ? '+' : '-'} ${Math.abs(b)}`,
    right: String(x0 / a + b),
    difficulty,
    topicId: 'one-step',
    hints: ['Undo the constant first.', `Then multiply both sides by ${a}.`],
    rule: 'Work backwards through the operations applied to the variable.',
  });
}

export function generateTwoStep(rng: Rng, difficulty: Difficulty): Question {
  const x = difficulty === 'easy' ? rng.int(-6, 9) : rng.int(-12, 14);
  const a = rng.nonZero(-7, 7);
  const b = rng.int(-12, 12);
  const c = a * x + b;
  return equationQuestion({
    left: term(a, b),
    right: String(c),
    difficulty,
    topicId: 'two-step',
    hints: [
      b >= 0 ? `Subtract ${b} from both sides.` : `Add ${Math.abs(b)} to both sides.`,
      `Then divide both sides by ${a}.`,
      'Substitute to verify the solution.',
    ],
    rule: 'Undo addition or subtraction first, then undo multiplication or division.',
  });
}

export function generateBothSides(rng: Rng, difficulty: Difficulty): Question {
  const x = difficulty === 'easy' ? rng.int(1, 8) : rng.int(-9, 9);
  const a = rng.nonZero(2, 8);
  let c = rng.nonZero(-6, 6);
  if (a === c) c = a + 1;
  const b = rng.int(-12, 12);
  const d = (a - c) * x + b;
  return equationQuestion({
    left: term(a, b),
    right: term(c, d),
    difficulty,
    topicId: 'both-sides',
    hints: [
      `Subtract ${formatSignedProduct(c, 'x')} from both sides to collect the variable on the left.`,
      'Combine the constant terms, then divide by the coefficient of x.',
      'A variable on both sides is still one variable — collect it first.',
    ],
    rule: 'Collect variable terms on one side and constants on the other.',
  });
}

export function generateBrackets(rng: Rng, difficulty: Difficulty): Question {
  const x = rng.int(-7, 9);
  const a = rng.nonZero(2, 6);
  const b = rng.int(-8, 8);
  if (difficulty === 'easy') {
    const c = a * (x + b);
    return equationQuestion({
      left: `${a}(x ${b >= 0 ? '+' : '-'} ${Math.abs(b)})`,
      right: String(c),
      difficulty,
      topicId: 'brackets',
      hints: [
        `Divide both sides by ${a} first, or expand the bracket.`,
        `Expanding gives ${formatSignedProduct(a, 'x')} ${a * b >= 0 ? '+' : '-'} ${Math.abs(a * b)}.`,
      ],
      rule: 'a(b + c) = ab + ac.',
    });
  }
  let c = rng.nonZero(-4, 4);
  if (c === a) c = a + 1;
  const b2 = c * rng.int(-3, 3);
  const x2 = rng.int(-6, 8);
  const adjustedD = ((a - c) * x2 + a * b2) / c;
  return equationQuestion({
    left: wrap(term(1, b2), a),
    right: wrap(term(1, adjustedD), c),
    difficulty,
    topicId: 'brackets',
    hints: [
      'Expand both brackets before collecting terms.',
      `Left side becomes ${formatSignedProduct(a, 'x')} ${a * b2 >= 0 ? '+' : '-'} ${Math.abs(a * b2)}.`,
      'Then collect the variable terms on one side.',
    ],
    rule: 'Expand both brackets, then solve the resulting linear equation.',
  });
}

export function generateFractional(rng: Rng, difficulty: Difficulty): Question {
  const x = rng.int(-6, 10);
  const d = rng.int(2, 6);
  const b = rng.int(-6, 8);
  if (difficulty === 'easy') {
    return equationQuestion({
      left: `x / ${d} ${b >= 0 ? '+' : '-'} ${Math.abs(b)}`,
      right: String(x / d + b),
      difficulty,
      topicId: 'fractional',
      hints: [
        b >= 0 ? `Subtract ${b} from both sides.` : `Add ${Math.abs(b)} to both sides.`,
        `Multiply both sides by ${d}.`,
      ],
      rule: 'Clear the denominator by multiplying every term by it.',
    });
  }
  const a = rng.int(2, 5);
  const c = rng.int(2, 5);
  const k = rng.int(-6, 6);
  const xm = c * rng.int(-3, 5);
  const right = (a / c) * xm + k;
  return equationQuestion({
    left: `(${a}x)/${c} ${k >= 0 ? '+' : '-'} ${Math.abs(k)}`,
    right: String(right),
    difficulty,
    topicId: 'fractional',
    hints: [
      `Multiply every term by ${c} to clear the denominator.`,
      `Then solve ${a}x ${k * c >= 0 ? '+' : '-'} ${Math.abs(k * c)} = ${right * c}.`,
      'Divide both sides by the coefficient of x.',
    ],
    rule: 'Multiply the whole equation by the denominator to remove fractions.',
  });
}

export function generateNegatives(rng: Rng, difficulty: Difficulty): Question {
  const x = rng.int(-9, 9) || -3;
  const a = -rng.int(2, 8);
  const b = rng.int(-12, 12);
  const c = a * x - b;
  return equationQuestion({
    left: `${formatSignedProduct(a, 'x')} ${b >= 0 ? '-' : '+'} ${Math.abs(b)}`,
    right: String(c),
    difficulty,
    topicId: 'negatives',
    hints: [
      b >= 0 ? `Add ${b} to both sides.` : `Subtract ${Math.abs(b)} from both sides.`,
      `Divide both sides by ${a}. A negative divided by a negative is positive.`,
      'Keep the sign with the number as you move it.',
    ],
    rule: 'Moving a term across the equals sign changes its sign.',
  });
}

export function generateWordProblem(rng: Rng, difficulty: Difficulty): Question {
  const type = rng.int(0, 3);
  if (type === 0) {
    const smallest = rng.int(6, 40);
    const sum = smallest * 3 + 3;
    return makeQuestion({
      moduleId: 'linear',
      topicId: 'word-problems',
      difficulty,
      type: 'integer',
      prompt: `The sum of three consecutive whole numbers is $${sum}$. Find the smallest of the three numbers.`,
      answer: { kind: 'numeric', value: smallest, tolerance: 0 },
      hints: [
        'Let the smallest number be x. Then the next two are x + 1 and x + 2.',
        `Form the equation x + (x + 1) + (x + 2) = ${sum}.`,
      ],
      solution: [
        { title: 'Define the variable', latex: 'x + (x+1) + (x+2) = ' + sum, detail: 'Let x be the smallest number.' },
        { title: 'Simplify', latex: `3x + 3 = ${sum}` },
        { title: 'Solve', latex: `3x = ${sum - 3} \\Rightarrow x = ${smallest}` },
        { title: 'Answer', latex: `x = ${smallest}`, detail: `The numbers are ${smallest}, ${smallest + 1} and ${smallest + 2}.` },
      ],
      rule: 'Consecutive whole numbers differ by 1.',
    });
  }
  if (type === 1) {
    const x = rng.int(5, 25);
    const a = rng.int(3, 8);
    const b = rng.int(2, 20);
    const result = a * x + b;
    return makeQuestion({
      moduleId: 'linear',
      topicId: 'word-problems',
      difficulty,
      type: 'integer',
      prompt: `A number is multiplied by $${a}$ and then $${b}$ is added. The result is $${result}$. Find the number.`,
      answer: { kind: 'numeric', value: x, tolerance: 0 },
      hints: [
        'Let the number be x.',
        `Translate the words into ${a}x + ${b} = ${result}.`,
      ],
      solution: [
        { title: 'Form the equation', latex: `${a}x + ${b} = ${result}` },
        { title: 'Subtract the constant', latex: `${a}x = ${result - b}` },
        { title: 'Divide', latex: `x = ${x}` },
        { title: 'Answer', latex: `x = ${x}` },
      ],
      rule: 'Translate each phrase into an operation, then solve the equation.',
    });
  }
  if (type === 2) {
    const son = rng.int(8, 16);
    const factor = rng.int(3, 4);
    const years = rng.int(4, 10);
    return makeQuestion({
      moduleId: 'linear',
      topicId: 'word-problems',
      difficulty,
      type: 'integer',
      prompt: `A father is $${factor}$ times as old as his son. In $${years}$ years the father will be $${factor}$ times as old as the son. Find the son's present age.`,
      answer: { kind: 'numeric', value: son, tolerance: 0 },
      hints: [
        "Let the son's age be x, so the father's age is " + factor + 'x.',
        `In ${years} years the ages are x + ${years} and ${factor}x + ${years}.`,
        `Set ${factor}(x + ${years}) = ${factor}x + ${years}.`,
      ],
      solution: [
        { title: 'Let the ages be', latex: `\\text{son} = x,\\quad \\text{father} = ${factor}x` },
        {
          title: 'Write the future equation',
          latex: `${factor}x + ${years} = ${factor}(x + ${years})`,
          detail: 'After the same number of years, both ages grow by that amount.',
        },
        { title: 'Expand and simplify', latex: `${factor}x + ${years} = ${factor}x + ${factor * years}`, detail: 'The variable terms cancel, giving a condition on the constants.' },
        { title: 'Solve', latex: `x = ${son}`, detail: `The son is ${son} years old.` },
      ],
      rule: 'Ages increase by the same amount for everyone.',
    });
  }
  const price = rng.int(12, 60);
  const qty = rng.int(3, 9);
  const spent = price * qty;
  return makeQuestion({
    moduleId: 'linear',
    topicId: 'word-problems',
    difficulty,
    type: 'integer',
    prompt: `${qty} identical notebooks cost ₹${spent} in total. Find the cost of one notebook in rupees.`,
    answer: { kind: 'numeric', value: price, tolerance: 0 },
    hints: ['Let the cost of one notebook be x.', `Then ${qty}x = ${spent}.`],
    solution: [
      { title: 'Form the equation', latex: `${qty}x = ${spent}` },
      { title: 'Divide both sides', latex: `x = \\frac{${spent}}{${qty}} = ${price}` },
    ],
    rule: 'Total cost = number of items × cost per item.',
  });
}

export function generateVerify(rng: Rng, difficulty: Difficulty): Question {
  const trueSolution = rng.int(-6, 8);
  const a = rng.nonZero(2, 6);
  const b = rng.int(-9, 9);
  const c = a * trueSolution + b;
  const candidate = rng.bool(0.5) ? trueSolution : trueSolution + rng.nonZero(-4, 4);
  const lhs = a * candidate + b;
  const isSolution = lhs === c;
  return makeQuestion({
    moduleId: 'linear',
    topicId: 'verify',
    difficulty,
    type: 'truefalse',
    prompt: `Is $x = ${candidate}$ a solution of $${term(a, b)} = ${c}$?`,
    answer: { kind: 'boolean', value: isSolution },
    hints: [
      'Substitute the value into the left-hand side.',
      `Left-hand side = ${a} × (${candidate}) ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${lhs}.`,
      `Compare the result with the right-hand side, ${c}.`,
    ],
    solution: [
      {
        title: 'Substitute',
        latex: `\\text{LHS} = ${a}(${candidate}) ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${lhs}`,
      },
      { title: 'Compare with the right-hand side', latex: `\\text{RHS} = ${c}` },
      {
        title: 'Conclusion',
        latex: lhs === c ? '\\text{LHS} = \\text{RHS}' : '\\text{LHS} \\neq \\text{RHS}',
        detail: isSolution ? `So x = ${candidate} is a solution.` : `So x = ${candidate} is not a solution.`,
      },
    ],
    rule: 'A value is a solution only if it makes both sides equal.',
  });
}

const LINEAR_GENERATORS: Record<string, (rng: Rng, difficulty: Difficulty) => Question> = {
  'one-step': generateOneStep,
  'two-step': generateTwoStep,
  'both-sides': generateBothSides,
  brackets: generateBrackets,
  fractional: generateFractional,
  negatives: generateNegatives,
  'word-problems': generateWordProblem,
  verify: generateVerify,
};

export default LINEAR_GENERATORS;
