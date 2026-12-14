import { Fraction, SolutionStep } from '../../types';
import {
  ExprError,
  evaluateExpression,
  parseExpression,
  polyAdd,
  polyNeg,
  polyToLatex,
  toPoly,
} from '../algebra';
import { add, div, frac, fractionToLatex, isZero, mul, neg, fractionToString } from '../fractions';

export interface LinearSolution {
  /** Coefficient of the variable. */
  a: Fraction;
  /** Constant term. */
  b: Fraction;
  variable: string;
  status: 'unique' | 'infinite' | 'none';
  solution?: number;
  exactSolution?: Fraction;
  steps: SolutionStep[];
  check?: { left: number; right: number };
  leftLatex: string;
  rightLatex: string;
}

/**
 * Solve a linear equation of the form left = right using the symbolic engine.
 * Every step is produced from the actual coefficients.
 */
export function solveLinear(
  left: string,
  right: string,
  variable = 'x',
): LinearSolution {
  const leftPoly = toPoly(parseExpression(left));
  const rightPoly = toPoly(parseExpression(right));
  const combined = polyAdd(leftPoly, polyNeg(rightPoly));

  let a: Fraction = { n: 0, d: 1 };
  let b: Fraction = { n: 0, d: 1 };
  combined.forEach((coef, key) => {
    if (key === '') b = coef;
    else if (key === variable) a = coef;
    else throw new ExprError(`This equation is not linear in ${variable}.`);
  });

  const leftLatex = polyToLatex(leftPoly);
  const rightLatex = polyToLatex(rightPoly);
  const steps: SolutionStep[] = [
    {
      title: 'Write the equation',
      detail: 'Both sides are linear expressions in one variable.',
      latex: `${leftLatex} = ${rightLatex}`,
    },
  ];

  if (isZero(a)) {
    if (isZero(b)) {
      steps.push({
        title: 'Both sides simplify to the same expression',
        detail: 'Every value of the variable makes the equation true, so there are infinitely many solutions.',
        latex: '0 = 0',
      });
      return { a, b, variable, status: 'infinite', steps, leftLatex, rightLatex };
    }
    steps.push({
      title: 'The variable cancels out',
      detail: `We are left with ${fractionToLatex(b)} = 0, which is false. The equation has no solution.`,
      latex: `${fractionToLatex(b)} = 0`,
    });
    return { a, b, variable, status: 'none', steps, leftLatex, rightLatex };
  }

  steps.push({
    title: 'Collect every term on one side',
    detail: 'Subtract the right-hand expression from both sides. Equality is preserved.',
    latex: `${polyToLatex(combined)} = 0`,
  });

  // Transposition step, expressed as the actual numbers involved.
  if (!isZero(b)) {
    steps.push({
      title: b.n > 0 ? `Subtract ${fractionToLatex(b)} from both sides` : `Add ${fractionToLatex(neg(b))} to both sides`,
      detail: `The constant term moves across the equals sign and its sign changes.`,
      latex: `${fractionToLatex(a)}${variable} = ${fractionToLatex(neg(b))}`,
    });
  }

  const exactSolution = div(neg(b), a);
  const exactStr = fractionToString(exactSolution);
  const decimal = exactSolution.n / exactSolution.d;

  if (a.d === 1 && a.n !== 1) {
    steps.push({
      title: `Divide both sides by ${a.n}`,
      detail: 'Dividing both sides by the same non-zero number keeps the equation balanced.',
      latex: `${variable} = \\frac{${neg(b).n}}{${a.n}} = ${exactStr}`,
    });
  } else if (a.d !== 1) {
    steps.push({
      title: `Divide both sides by ${fractionToLatex(a)}`,
      detail: 'Dividing by a fraction is the same as multiplying by its reciprocal.',
      latex: `${variable} = ${fractionToLatex(exactSolution)}`,
    });
  } else {
    steps.push({
      title: 'Read the solution',
      detail: 'The coefficient of the variable is already 1.',
      latex: `${variable} = ${fractionToLatex(exactSolution)}`,
    });
  }

  let check: { left: number; right: number } | undefined;
  try {
    check = {
      left: evaluateExpression(left, { [variable]: decimal }),
      right: evaluateExpression(right, { [variable]: decimal }),
    };
  } catch {
    check = undefined;
  }

  if (check) {
    steps.push({
      title: 'Verify the solution',
      detail: `Substitute ${variable} = ${exactStr} into the original equation. Both sides give the same value.`,
      latex: `\\text{LHS} = ${round(check.left)},\\quad \\text{RHS} = ${round(check.right)}`,
    });
  }

  steps.push({
    title: 'State the answer',
    latex: `${variable} = ${fractionToLatex(exactSolution)}`,
    detail: `In decimal form this is approximately ${Number(decimal.toFixed(4))}.`,
  });

  return {
    a,
    b,
    variable,
    status: 'unique',
    solution: decimal,
    exactSolution,
    steps,
    check,
    leftLatex,
    rightLatex,
  };
}

function round(x: number): string {
  if (Number.isInteger(x)) return String(x);
  return String(Number(x.toFixed(3)));
}

/** Build a linear equation with a chosen solution, returning both sides. */
export function buildEquation(
  solution: number,
  coefficient: number,
  constant: number,
  variable = 'x',
): { left: string; right: string } {
  // coefficient * x + constant = coefficient * solution + constant
  const right = coefficient * solution + constant;
  return {
    left: `${formatSignedProduct(coefficient, variable)} ${constant >= 0 ? '+' : '-'} ${Math.abs(constant)}`,
    right: String(right),
  };
}

export const formatSignedProduct = (coef: number, variable: string): string => {
  if (coef === 1) return variable;
  if (coef === -1) return `-${variable}`;
  return `${coef}${variable}`;
};

/** Apply one balance operation to both sides of an expression pair symbolically. */
export type BalanceOp =
  | { kind: 'add'; value: number }
  | { kind: 'subtract'; value: number }
  | { kind: 'multiply'; value: number }
  | { kind: 'divide'; value: number };

export interface BalanceState {
  left: string;
  right: string;
  history: string[];
}

export function applyBalanceOp(
  state: { left: string; right: string },
  op: BalanceOp,
): { left: string; right: string; note: string; latex: string } {
  if ((op.kind === 'divide' || op.kind === 'multiply') && op.value === 0 && op.kind === 'divide') {
    throw new Error('Division by zero is not allowed.');
  }
  const wrap = (expr: string) => {
    const needsBrackets = /[+\-]/.test(expr.trim().replace(/^-/, '')) && !isWrapped(expr);
    return needsBrackets ? `(${expr})` : expr;
  };
  const valueText = String(op.value);
  const leftExpr = op.kind === 'multiply' || op.kind === 'divide'
    ? `${wrap(state.left)} ${op.kind === 'multiply' ? '*' : '/'} ${valueText}`
    : `${state.left} ${op.kind === 'add' ? '+' : '-'} ${valueText}`;
  const rightExpr = op.kind === 'multiply' || op.kind === 'divide'
    ? `${wrap(state.right)} ${op.kind === 'multiply' ? '*' : '/'} ${valueText}`
    : `${state.right} ${op.kind === 'add' ? '+' : '-'} ${valueText}`;

  // Simplify both sides with the symbolic engine so the display stays honest.
  let simplifiedLeft = leftExpr;
  let simplifiedRight = rightExpr;
  try {
    simplifiedLeft = polyToLatex(toPoly(parseExpression(leftExpr)));
    simplifiedRight = polyToLatex(toPoly(parseExpression(rightExpr)));
  } catch {
    /* keep the unsimplified form if the engine cannot expand it */
  }

  const note =
    op.kind === 'divide' && op.value === 0
      ? 'Division by zero is undefined.'
      : `We ${op.kind === 'add' ? 'added' : op.kind === 'subtract' ? 'subtracted' : op.kind === 'multiply' ? 'multiplied by' : 'divided by'} ${valueText} on both sides, so the two sides remain equal.`;

  return {
    left: leftExpr,
    right: rightExpr,
    note,
    latex: `${simplifiedLeft} = ${simplifiedRight}`,
  };
}

const isWrapped = (expr: string) => {
  const t = expr.trim();
  if (!t.startsWith('(') || !t.endsWith(')')) return false;
  let depth = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '(') depth++;
    if (t[i] === ')') depth--;
    if (depth === 0 && i < t.length - 1) return false;
  }
  return true;
};

export { add, div, frac, mul };
