import { describe, expect, it } from 'vitest';
import { analyseWorkspace } from '../src/calculator/engine/classify';
import { evaluateNode } from '../src/calculator/engine/compiler';
import { parseFormula } from '../src/calculator/engine/parser';
import { differentiate } from '../src/calculator/engine/differentiate';
import { adaptiveIntegral, findIntersections, findRoots } from '../src/calculator/engine/numerics';
import { analyseCartesianFunction, definiteIntegral } from '../src/calculator/engine/calculus';
import { fitRegression } from '../src/calculator/engine/regression';
import { histogram, summarise } from '../src/calculator/engine/stats';
import { nodeToLatex } from '../src/calculator/engine/latex';
import { centerAtOrigin } from '../src/calculator/render/viewport';
import {
  AngleMode,
  EvalBase,
  GraphExpression,
  ParsedExpression,
} from '../src/calculator/types';

function expression(id: string, input: string): GraphExpression {
  return { id, input, color: '#000000', visible: true };
}

function workspace(...inputs: string[]) {
  return analyseWorkspace(inputs.map((input, index) => expression(`e${index + 1}`, input)));
}

function baseFor(analysis: ReturnType<typeof analyseWorkspace>, angleMode: AngleMode = 'rad'): EvalBase {
  return {
    params: { ...analysis.constants },
    angleMode,
    functions: analysis.definitions,
  };
}

function parsed(analysis: ReturnType<typeof analyseWorkspace>, index: number): ParsedExpression {
  const result = analysis.parsed.get(`e${index + 1}`);
  if (!result) throw new Error('Missing parsed expression');
  return result;
}

function cartesian(analysis: ReturnType<typeof analyseWorkspace>, index: number, x: number, mode: AngleMode = 'rad'): number {
  const result = parsed(analysis, index);
  if (result.kind !== 'cartesian' && result.kind !== 'definition') {
    throw new Error(`Expected cartesian, got ${result.kind}`);
  }
  return result.evaluate(x, baseFor(analysis, mode));
}

describe('viewport helpers', () => {
  it('centers the current window on the origin without changing its zoom', () => {
    const panned = { xMin: 4, xMax: 10, yMin: -3, yMax: 5 };
    const centered = centerAtOrigin(panned);

    expect((centered.xMin + centered.xMax) / 2).toBe(0);
    expect((centered.yMin + centered.yMax) / 2).toBe(0);
    expect(centered.xMax - centered.xMin).toBe(panned.xMax - panned.xMin);
    expect(centered.yMax - centered.yMin).toBe(panned.yMax - panned.yMin);
  });
});

describe('expression parser and compiler', () => {
  const evaluate = (source: string, x = 0) =>
    evaluateNode(parseFormula(source), { x });

  it('respects precedence and right-associative powers', () => {
    expect(evaluate('2 + 3 * 4')).toBe(14);
    expect(evaluate('2^3^2')).toBe(512);
    expect(evaluate('-2^2')).toBe(-4);
    expect(evaluate('(-2)^2')).toBe(4);
    expect(evaluate('1/2 + 1/3')).toBeCloseTo(5 / 6, 12);
  });

  it('supports implicit multiplication and Unicode notation', () => {
    expect(evaluate('2x', 3)).toBe(6);
    expect(evaluate('(x+1)(x-1)', 3)).toBe(8);
    expect(evaluate('2π', 0)).toBeCloseTo(2 * Math.PI, 12);
    expect(evaluate('|x - 3|', 8)).toBe(5);
    expect(evaluate('√16')).toBe(4);
    expect(evaluate('x²', 4)).toBe(16);
  });

  it('supports piecewise definitions and factorials', () => {
    expect(evaluate('{x < 0: -x, x >= 0: x}', -4)).toBe(4);
    expect(evaluate('{x < 0: -x, x >= 0: x}', 4)).toBe(4);
    expect(evaluate('5!')).toBe(120);
    expect(evaluate('{x < 1: 2, else: 3}', 4)).toBe(3);
  });

  it('handles domains without crashing', () => {
    expect(Number.isNaN(evaluate('1/x', 0))).toBe(true);
    expect(Number.isNaN(evaluate('sqrt(x)', -1))).toBe(true);
    expect(Number.isNaN(evaluate('ln(0)'))).toBe(true);
    expect(evaluate('fact(-1)')).toBeNaN();
  });

  it('produces LaTeX previews', () => {
    expect(nodeToLatex(parseFormula('x^2 + 1'))).toContain('x');
    expect(nodeToLatex(parseFormula('1/x'))).toContain('\\frac');
  });
});

describe('workspace classification', () => {
  it('evaluates y = 2x + 3 at x = 2', () => {
    const analysis = workspace('y = 2x + 3');
    expect(parsed(analysis, 0).kind).toBe('cartesian');
    expect(cartesian(analysis, 0, 2)).toBe(7);
  });

  it('evaluates y = x^2, roots and the y-intercept', () => {
    const analysis = workspace('y = x^2');
    expect(cartesian(analysis, 0, 3)).toBe(9);
    const result = parsed(analysis, 0);
    if (result.kind !== 'cartesian') throw new Error('not cartesian');
    const fn = (x: number) => result.evaluate(x, baseFor(analysis));
    expect(findRoots(fn, -5, 5)[0]).toBeCloseTo(0, 8);
    expect(findRoots(fn, -5, 5)).toHaveLength(1);
  });

  it('finds the roots of y = x^2 - 4', () => {
    const analysis = workspace('y = x^2 - 4');
    const result = parsed(analysis, 0);
    if (result.kind !== 'cartesian') throw new Error('not cartesian');
    const fn = (x: number) => result.evaluate(x, baseFor(analysis));
    const roots = findRoots(fn, -10, 10);
    expect(roots).toHaveLength(2);
    expect(roots[0]).toBeCloseTo(-2, 7);
    expect(roots[1]).toBeCloseTo(2, 7);
  });

  it('respects radians and degrees', () => {
    const analysis = workspace('y = sin(x)');
    expect(cartesian(analysis, 0, Math.PI / 2)).toBeCloseTo(1, 12);
    expect(cartesian(analysis, 0, 30, 'deg')).toBeCloseTo(0.5, 12);
  });

  it('keeps 1/x undefined at zero', () => {
    const analysis = workspace('y = 1/x');
    expect(Number.isNaN(cartesian(analysis, 0, 0))).toBe(true);
    expect(cartesian(analysis, 0, 2)).toBe(0.5);
  });

  it('classifies x^2 + y^2 = 25 as an implicit circle of radius 5', () => {
    const analysis = workspace('x^2 + y^2 = 25');
    const result = parsed(analysis, 0);
    if (result.kind !== 'implicit') throw new Error('not implicit');
    const base = baseFor(analysis);
    expect(result.evaluate(5, 0, base)).toBeCloseTo(0, 12);
    expect(result.evaluate(0, 5, base)).toBeCloseTo(0, 12);
    expect(result.evaluate(3, 4, base)).toBeCloseTo(0, 12);
    expect(result.evaluate(0, 0, base)).toBe(-25);
  });

  it('finds the intersection of y = 2x + 1 and y = x + 3 at (2, 5)', () => {
    const analysis = workspace('y = 2x + 1', 'y = x + 3');
    const first = parsed(analysis, 0);
    const second = parsed(analysis, 1);
    if (first.kind !== 'cartesian' || second.kind !== 'cartesian') throw new Error('not cartesian');
    const base = baseFor(analysis);
    const xs = findIntersections(
      (x) => first.evaluate(x, base),
      (x) => second.evaluate(x, base),
      -10,
      10,
    );
    expect(xs).toHaveLength(1);
    expect(xs[0]).toBeCloseTo(2, 7);
    expect(first.evaluate(xs[0], base)).toBeCloseTo(5, 7);
  });

  it('classifies inequalities and exposes their boundary', () => {
    const analysis = workspace('y < x^2');
    const result = parsed(analysis, 0);
    if (result.kind !== 'inequality') throw new Error('not inequality');
    const base = baseFor(analysis);
    expect(result.predicate(2, 3, base)).toBe(true);
    expect(result.predicate(2, 5, base)).toBe(false);
    expect(result.boundary?.axis).toBe('y');
    expect(result.boundary?.evaluate(2, base)).toBe(4);
    expect(result.boundary?.strict).toBe(true);
    expect(result.boundary?.below).toBe(true);
  });

  it('classifies parametric and polar curves', () => {
    const parametric = workspace('(cos(t), sin(t))');
    const param = parsed(parametric, 0);
    if (param.kind !== 'parametric') throw new Error('not parametric');
    const p = param.evaluate(Math.PI / 2, baseFor(parametric));
    expect(p.x).toBeCloseTo(0, 12);
    expect(p.y).toBeCloseTo(1, 12);

    const polar = workspace('r = 2cos(theta)');
    const polarResult = parsed(polar, 0);
    if (polarResult.kind !== 'polar') throw new Error('not polar');
    expect(polarResult.evaluate(0, baseFor(polar))).toBeCloseTo(2, 12);
  });

  it('handles piecewise, sequences and function definitions', () => {
    const piecewise = workspace('y = {x < 0: -x, x >= 0: x}');
    expect(cartesian(piecewise, 0, -2)).toBe(2);
    expect(cartesian(piecewise, 0, 3)).toBe(3);

    const sequence = workspace('a_n = n^2');
    const seq = parsed(sequence, 0);
    if (seq.kind !== 'sequence') throw new Error('not sequence');
    expect(seq.evaluate(5, baseFor(sequence))).toBe(25);

    const definitions = workspace('f(x) = x^2', 'y = f(3) + 1');
    expect(cartesian(definitions, 1, 0)).toBe(10);
  });

  it('resolves constants as parameters', () => {
    const analysis = workspace('a = 2', 'y = ax + 1');
    expect(analysis.constants.a).toBe(2);
    expect(cartesian(analysis, 1, 3)).toBe(7);
    expect(analysis.parameters.some((parameter) => parameter.name === 'a' && parameter.constant)).toBe(true);
  });

  it('detects free parameters and keeps other graphs working after an error', () => {
    const analysis = workspace('y = ax + b', 'y = x^2', 'y = ');
    const parameters = analysis.parameters.map((parameter) => parameter.name);
    expect(parameters).toContain('a');
    expect(parameters).toContain('b');
    expect(cartesian(analysis, 1, 3)).toBe(9);
    expect(analysis.errorCount).toBe(1);
  });

  it('supports square roots, absolute value and logarithms', () => {
    const analysis = workspace('y = sqrt(x)', 'y = |x - 3|', 'y = ln(x)');
    expect(cartesian(analysis, 0, 9)).toBe(3);
    expect(cartesian(analysis, 1, 8)).toBe(5);
    expect(cartesian(analysis, 2, Math.E)).toBeCloseTo(1, 12);
    expect(Number.isNaN(cartesian(analysis, 0, -4))).toBe(true);
  });
});

describe('calculus analysis', () => {
  it('differentiates x^2 symbolically to 2x', () => {
    const derivative = differentiate(parseFormula('x^2'));
    expect(derivative).not.toBeNull();
    if (!derivative) return;
    expect(evaluateNode(derivative, { x: 3 })).toBe(6);
    expect(nodeToLatex(derivative).replace(/\s/g, '')).toContain('2');
  });

  it('integrates x^2 from 0 to 3 to 9', () => {
    expect(definiteIntegral((x) => x * x, 0, 3)).toBeCloseTo(9, 7);
    expect(adaptiveIntegral((x) => x * x, 0, 3)).toBeCloseTo(9, 7);
  });

  it('reports extrema and roots of a quadratic', () => {
    const analysis = workspace('y = x^2 - 4');
    const result = parsed(analysis, 0);
    if (result.kind !== 'cartesian') throw new Error('not cartesian');
    const base = baseFor(analysis);
    const report = analyseCartesianFunction(
      result.ast,
      (x) => result.evaluate(x, base),
      -10,
      10,
    );
    expect(report.roots).toHaveLength(2);
    expect(report.extrema).toHaveLength(1);
    expect(report.extrema[0].type).toBe('minimum');
    expect(report.extrema[0].x).toBeCloseTo(0, 5);
    expect(report.yIntercept).toBe(-4);
    expect(report.symmetry).toBe('even');
  });
});

describe('regression and statistics', () => {
  it('fits a perfect line', () => {
    const result = fitRegression('linear', [
      { x: 0, y: 3 },
      { x: 1, y: 5 },
      { x: 2, y: 7 },
      { x: 3, y: 9 },
    ]);
    expect(result).not.toBeNull();
    expect(result?.coefficients[0]).toBeCloseTo(3, 10);
    expect(result?.coefficients[1]).toBeCloseTo(2, 10);
    expect(result?.r2).toBeCloseTo(1, 10);
    expect(result?.predict(4)).toBeCloseTo(11, 10);
  });

  it('fits quadratic and exponential data', () => {
    const quadratic = fitRegression('quadratic', [
      { x: -1, y: 1 },
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 4 },
    ]);
    expect(quadratic?.r2).toBeCloseTo(1, 10);
    expect(quadratic?.predict(3)).toBeCloseTo(9, 8);

    const exponential = fitRegression(
      'exponential',
      [0, 1, 2, 3].map((x) => ({ x, y: 2 * Math.exp(0.5 * x) })),
    );
    expect(exponential?.coefficients[0]).toBeCloseTo(2, 8);
    expect(exponential?.coefficients[1]).toBeCloseTo(0.5, 8);
  });

  it('summarises a data set', () => {
    const summary = summarise([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(summary?.mean).toBe(5);
    expect(summary?.median).toBe(4.5);
    expect(summary?.mode).toEqual([4]);
    expect(summary?.range).toBe(7);
    expect(summary?.n).toBe(8);
    expect(summary?.standardDeviation).toBeCloseTo(2, 10);
  });

  it('builds a histogram with every observation counted', () => {
    const chart = histogram([1, 2, 2, 3, 4, 5]);
    expect(chart).not.toBeNull();
    expect(chart?.bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(6);
  });
});
