import { Node } from '../types';
import { differentiate } from './differentiate';
import {
  Extremum,
  adaptiveIntegral,
  detectSymmetry,
  findDiscontinuities,
  findExtrema,
  findRoots,
  numericDerivative,
  numericLimit,
  observedRange,
} from './numerics';

export interface FunctionReport {
  yIntercept: number | null;
  roots: number[];
  extrema: Extremum[];
  observedRange: { min: number; max: number } | null;
  discontinuities: number[];
  symmetry: 'even' | 'odd' | 'neither' | null;
  derivative: Node | null;
  secondDerivative: Node | null;
}

export interface TangentResult {
  x: number;
  y: number;
  slope: number;
  equation: string;
}

export function analyseCartesianFunction(
  ast: Node,
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  variable = 'x',
): FunctionReport {
  const derivative = differentiate(ast, variable);
  const secondDerivative = derivative ? differentiate(derivative, variable) : null;
  const yAtZero = fn(0);
  return {
    yIntercept: Number.isFinite(yAtZero) ? yAtZero : null,
    roots: findRoots(fn, xMin, xMax),
    extrema: findExtrema(fn, xMin, xMax),
    observedRange: observedRange(fn, xMin, xMax),
    discontinuities: findDiscontinuities(fn, xMin, xMax),
    symmetry: detectSymmetry(fn),
    derivative,
    secondDerivative,
  };
}

export function tangentAt(
  fn: (x: number) => number,
  x: number,
): TangentResult | null {
  const y = fn(x);
  const slope = numericDerivative(fn, x);
  if (!Number.isFinite(y) || !Number.isFinite(slope)) return null;
  const intercept = y - slope * x;
  const sign = intercept < 0 ? '-' : '+';
  return {
    x,
    y,
    slope,
    equation: `y = ${formatCoefficient(slope)}x ${sign} ${formatCoefficient(Math.abs(intercept))}`,
  };
}

export function definiteIntegral(
  fn: (x: number) => number,
  from: number,
  to: number,
): number | null {
  return adaptiveIntegral(fn, from, to);
}

export function limitAt(
  fn: (x: number) => number,
  at: number,
): number | null {
  return numericLimit(fn, at);
}

function formatCoefficient(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  return String(Number(value.toPrecision(6)));
}
