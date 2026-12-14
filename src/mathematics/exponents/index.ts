import { Fraction } from '../../types';
import { frac } from '../fractions';

export class ExponentError extends Error {}

/** Numeric integer power with guard rails. */
export function power(base: number, exponent: number): number {
  if (!Number.isInteger(exponent)) throw new ExponentError('The exponent must be a whole number.');
  if (Math.abs(exponent) > 100) throw new ExponentError('That exponent is too large.');
  if (base === 0 && exponent < 0) throw new ExponentError('Zero cannot have a negative exponent.');
  if (base === 0 && exponent === 0) throw new ExponentError('0⁰ is undefined in this course.');
  return Math.pow(base, exponent);
}

export const powerValue = (base: number, exponent: number): Fraction | null => {
  if (!Number.isInteger(exponent) || Math.abs(exponent) > 30) return null;
  if (base === 0 && exponent <= 0) return null;
  let result: Fraction = { n: 1, d: 1 };
  const p = Math.abs(exponent);
  for (let i = 0; i < p; i++) result = frac(result.n * base, result.d);
  if (exponent < 0) return frac(result.d, result.n);
  return result;
};

export interface LawStep {
  title: string;
  latex: string;
  note: string;
}

export interface LawResult {
  rule: string;
  statement: string;
  steps: LawStep[];
  resultLatex: string;
  value: number;
}

const fmt = (x: number) => (Number.isInteger(x) ? String(x) : String(Number(x.toFixed(6))));

/** a^m × a^n = a^(m+n) */
export function productLaw(base: number, m: number, n: number): LawResult {
  const value = power(base, m + n);
  return {
    rule: 'Product law',
    statement: 'a^{m} \\times a^{n} = a^{m+n}',
    steps: [
      { title: 'Write the product', latex: `${base}^{${m}} \\times ${base}^{${n}}`, note: `Both powers share the base ${base}.` },
      { title: 'Add the exponents', latex: `${base}^{${m}+${n}} = ${base}^{${m + n}}`, note: 'The base stays the same; exponents are added.' },
      { title: 'Evaluate', latex: `${base}^{${m + n}} = ${fmt(value)}`, note: 'Apply the power.' },
    ],
    resultLatex: `${base}^{${m + n}}`,
    value,
  };
}

export function quotientLaw(base: number, m: number, n: number): LawResult {
  if (base === 0) throw new ExponentError('The base cannot be zero.');
  if (n > m) throw new ExponentError('This quotient would produce a negative exponent; use the negative-exponent rule.');
  const value = power(base, m - n);
  return {
    rule: 'Quotient law',
    statement: 'a^{m} \\div a^{n} = a^{m-n}',
    steps: [
      { title: 'Write the quotient', latex: `\\frac{${base}^{${m}}}{${base}^{${n}}}`, note: `Both powers share the base ${base}.` },
      { title: 'Subtract the exponents', latex: `${base}^{${m}-${n}} = ${base}^{${m - n}}`, note: 'The base stays the same; exponents are subtracted.' },
      { title: 'Evaluate', latex: `${base}^{${m - n}} = ${fmt(value)}`, note: 'Apply the power.' },
    ],
    resultLatex: `${base}^{${m - n}}`,
    value,
  };
}

export function powerOfPowerLaw(base: number, m: number, n: number): LawResult {
  const value = power(base, m * n);
  return {
    rule: 'Power of a power',
    statement: '(a^{m})^{n} = a^{mn}',
    steps: [
      { title: 'Write the expression', latex: `\\left(${base}^{${m}}\\right)^{${n}}`, note: 'A power is raised to another power.' },
      { title: 'Multiply the exponents', latex: `${base}^{${m} \\times ${n}} = ${base}^{${m * n}}`, note: 'Keep the base and multiply the exponents.' },
      { title: 'Evaluate', latex: `${base}^{${m * n}} = ${fmt(value)}`, note: 'Apply the power.' },
    ],
    resultLatex: `${base}^{${m * n}}`,
    value,
  };
}

export function negativeExponent(base: number, n: number): LawResult {
  if (base === 0) throw new ExponentError('Zero cannot have a negative exponent.');
  const value = power(base, -Math.abs(n));
  return {
    rule: 'Negative exponent',
    statement: 'a^{-n} = \\dfrac{1}{a^{n}}',
    steps: [
      { title: 'Write the expression', latex: `${base}^{-${Math.abs(n)}}`, note: 'A negative exponent means a reciprocal.' },
      { title: 'Take the reciprocal', latex: `\\frac{1}{${base}^{${Math.abs(n)}}}`, note: 'Flip the base and make the exponent positive.' },
      { title: 'Evaluate', latex: `= ${fmt(value)}`, note: 'Now evaluate the positive power.' },
    ],
    resultLatex: `\\frac{1}{${base}^{${Math.abs(n)}}}`,
    value,
  };
}

export function zeroExponent(base: number): LawResult {
  if (base === 0) throw new ExponentError('0⁰ is undefined.');
  return {
    rule: 'Zero exponent',
    statement: 'a^{0} = 1 \\;(a \\neq 0)',
    steps: [
      { title: 'Write the expression', latex: `${base}^{0}`, note: 'Any non-zero number raised to the power 0 is 1.' },
      { title: 'Apply the rule', latex: '= 1', note: `Dividing ${base}^{n} by itself gives 1, and the exponents subtract to 0.` },
    ],
    resultLatex: '1',
    value: 1,
  };
}

/* ------------------------------ Standard form ------------------------------ */

export interface ScientificForm {
  mantissa: number;
  exponent: number;
}

/**
 * Convert a non-zero number to a × 10^n with 1 ≤ |a| < 10.
 * Uses decimal shifting (not logarithms) to avoid rounding surprises.
 */
export function toScientific(value: number): ScientificForm {
  if (!Number.isFinite(value)) throw new ExponentError('Enter a finite number.');
  if (value === 0) throw new ExponentError('0 cannot be written in standard form.');
  const sign = value < 0 ? -1 : 1;
  let v = Math.abs(value);
  let exponent = 0;
  while (v >= 10) {
    v /= 10;
    exponent++;
  }
  while (v < 1) {
    v *= 10;
    exponent--;
  }
  // Correct small binary drift, e.g. 9.999999999 -> 10.
  if (v >= 10) {
    v /= 10;
    exponent++;
  }
  const mantissa = Number((sign * v).toPrecision(12));
  return { mantissa, exponent };
}

export function scientificLatex({ mantissa, exponent }: ScientificForm): string {
  const m = String(Number(mantissa.toPrecision(10)));
  if (exponent === 0) return m;
  return `${m} \\times 10^{${exponent}}`;
}

/** Parse "4.5 x 10^6", "4.5e6", "3.2 × 10^-4". */
export function parseScientific(raw: string): ScientificForm | null {
  const s = raw.replace(/\u2212/g, '-').replace(/[×xX*]/g, 'x').replace(/\s+/g, ' ').trim();
  const eMatch = s.match(/^(-?\d+(?:\.\d+)?)\s*e\s*(-?\d+)$/i);
  if (eMatch) {
    return { mantissa: Number(eMatch[1]), exponent: Number(eMatch[2]) };
  }
  const match = s.match(/^(-?\d+(?:\.\d+)?)\s*x\s*10\s*\^?\s*(-?\d+)$/i);
  if (match) return { mantissa: Number(match[1]), exponent: Number(match[2]) };
  const num = Number(s);
  if (Number.isFinite(num) && num !== 0) return toScientific(num);
  return null;
}

export function fromScientific({ mantissa, exponent }: ScientificForm): number {
  return mantissa * Math.pow(10, exponent);
}

/** Format very large / very small plain numbers using standard form. */
export function formatNumberSmart(value: number, digits = 6): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e7 || abs < 1e-4) {
    return scientificLatex(toScientific(value));
  }
  const rounded = Number(value.toPrecision(digits));
  return String(rounded);
}

/** Positions on a log scale for the scale comparison visualisation. */
export function logScale(value: number): number {
  if (value <= 0) return 0;
  return Math.log10(value);
}

export const POWERS_OF_TEN = [1e-6, 1e-5, 1e-4, 1e-3, 1e-2, 1e-1, 1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7];
