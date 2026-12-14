import { Fraction } from '../../types';

/** Greatest common divisor of two integers (Euclid). */
export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

/** Least common multiple of two integers. */
export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs((a / gcd(a, b)) * b);
}

export class FractionError extends Error {}

/** Build a reduced fraction with a positive denominator. Throws on d = 0. */
export function frac(n: number, d = 1): Fraction {
  if (!Number.isFinite(n) || !Number.isFinite(d)) {
    throw new FractionError('A fraction needs finite numbers.');
  }
  if (d === 0) throw new FractionError('The denominator cannot be zero.');
  let num = Math.trunc(n);
  let den = Math.trunc(d);
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  const reduced = num / g;
  return { n: reduced === 0 ? 0 : reduced, d: den / g };
}

export const ZERO: Fraction = { n: 0, d: 1 };
export const ONE: Fraction = { n: 1, d: 1 };

export const isZero = (a: Fraction) => a.n === 0;
export const neg = (a: Fraction): Fraction => ({ n: -a.n, d: a.d });

export function add(a: Fraction, b: Fraction): Fraction {
  return frac(a.n * b.d + b.n * a.d, a.d * b.d);
}
export function sub(a: Fraction, b: Fraction): Fraction {
  return frac(a.n * b.d - b.n * a.d, a.d * b.d);
}
export function mul(a: Fraction, b: Fraction): Fraction {
  return frac(a.n * b.n, a.d * b.d);
}
export function div(a: Fraction, b: Fraction): Fraction {
  if (b.n === 0) throw new FractionError('Division by zero is not defined.');
  return frac(a.n * b.d, a.d * b.n);
}
export function abs(a: Fraction): Fraction {
  return { n: Math.abs(a.n), d: a.d };
}
export function sign(a: Fraction): -1 | 0 | 1 {
  return a.n === 0 ? 0 : a.n < 0 ? -1 : 1;
}

export function cmp(a: Fraction, b: Fraction): -1 | 0 | 1 {
  const left = a.n * b.d;
  const right = b.n * a.d;
  return left === right ? 0 : left < right ? -1 : 1;
}
export const eq = (a: Fraction, b: Fraction) => cmp(a, b) === 0;

export function toDecimal(a: Fraction): number {
  return a.n / a.d;
}

export function fromDecimal(x: number, maxDenominator = 1000): Fraction {
  if (!Number.isFinite(x)) throw new FractionError('Not a finite decimal.');
  if (Number.isInteger(x)) return { n: x === 0 ? 0 : x, d: 1 };
  const sign = x < 0 ? -1 : 1;
  const v = Math.abs(x);
  // Exact when the decimal terminates within our denominator cap.
  for (let d = 1; d <= maxDenominator; d *= 10) {
    const n = v * d;
    if (Math.abs(n - Math.round(n)) < 1e-9) return frac(sign * Math.round(n), d);
  }
  // Otherwise use a continued-fraction approximation (very accurate for decimals).
  let h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = v;
  for (let i = 0; i < 20; i++) {
    const a = Math.floor(b);
    const h2 = a * h1 + h0;
    const k2 = a * k1 + k0;
    if (k2 > maxDenominator) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if (Math.abs(v - h1 / k1) < 1e-12) break;
    const rem = b - a;
    if (rem < 1e-12) break;
    b = 1 / rem;
  }
  return frac(sign * h1, k1 || 1);
}

export function isFractionText(raw: string): boolean {
  return /^-?\s*\d+\s*\/\s*-?\d+$/.test(raw.trim());
}

/**
 * Parse student input into an exact fraction.
 * Accepts "3", "-3/4", "1 1/2", "0.75", " 2 / 4 ", "−1/2" (unicode minus).
 */
export function parseFraction(raw: string): Fraction | null {
  if (raw == null) return null;
  const s = raw
    .replace(/\u2212/g, '-')
    .replace(/,/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return null;

  const mixed = s.match(/^(-?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const whole = parseInt(mixed[1], 10);
    const n = parseInt(mixed[2], 10);
    const d = parseInt(mixed[3], 10);
    if (d === 0) return null;
    const total = (Math.abs(whole) + n / d) * (whole < 0 ? -1 : 1);
    return fromDecimal(total);
  }

  const ratio = s.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
  if (ratio) {
    const n = Number(ratio[1]);
    const d = Number(ratio[2]);
    if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
    const a = fromDecimal(n);
    const b = fromDecimal(d);
    return div(a, b);
  }

  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const v = Number(s);
    if (!Number.isFinite(v)) return null;
    return fromDecimal(v);
  }
  return null;
}

/** Format as a/b (integer shown without denominator). */
export function fractionToString(a: Fraction): string {
  return a.d === 1 ? String(a.n) : `${a.n}/${a.d}`;
}

/** Signed mixed number, e.g. -1 3/4. */
export function fractionToMixed(a: Fraction): string {
  if (a.d === 1) return String(a.n);
  if (Math.abs(a.n) < a.d) return fractionToString(a);
  const whole = Math.trunc(a.n / a.d);
  const rest = Math.abs(a.n % a.d);
  return `${whole} ${rest}/${a.d}`;
}

export function fractionToLatex(a: Fraction): string {
  if (a.d === 1) return String(a.n);
  const sign = a.n < 0 ? '-' : '';
  return `${sign}\\frac{${Math.abs(a.n)}}{${a.d}}`;
}

/** Decimal string with trailing zeros trimmed; recurring values rounded. */
export function decimalString(a: Fraction, places = 6): string {
  const v = toDecimal(a);
  if (Number.isInteger(v)) return String(v);
  return String(Number(v.toFixed(places)));
}

export function isTerminating(a: Fraction): boolean {
  let d = a.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
}

/** Denominators that make a and b comparable (common denominator). */
export function commonDenominator(a: Fraction, b: Fraction): number {
  return lcm(a.d, b.d);
}

export function toDenominator(a: Fraction, den: number): Fraction {
  if (den % a.d !== 0) throw new FractionError('Denominator is not a multiple.');
  return { n: (a.n * den) / a.d, d: den };
}

export function compare(a: Fraction, b: Fraction): '<' | '>' | '=' {
  const c = cmp(a, b);
  return c === 0 ? '=' : c < 0 ? '<' : '>';
}

export function sortFractions(list: Fraction[]): Fraction[] {
  return [...list].sort(cmp);
}

/**
 * Insert `count` rational numbers strictly between a and b.
 * Mean method: repeatedly average neighbouring values, expanding outward.
 */
export function interpolateMean(a: Fraction, b: Fraction, count: number): Fraction[] {
  if (count <= 0) return [];
  let lo = cmp(a, b) <= 0 ? a : b;
  let hi = cmp(a, b) <= 0 ? b : a;
  const points: Fraction[] = [];
  for (let i = 0; i < count; i++) {
    points.push(frac(lo.n + hi.n, lo.d + hi.d)); // mediant, strictly between
    // Re-partition so later points stay strictly between the latest neighbours.
    if (i % 2 === 0) lo = points[i];
    else hi = points[i];
  }
  // Sort and verify strictness, fixing rare mediant collisions with averages.
  const sorted = [...points, lo, hi].sort(cmp);
  const unique: Fraction[] = [];
  for (const p of sorted) if (!unique.some((u) => eq(u, p))) unique.push(p);
  const between = unique.filter((p) => cmp(p, a) > 0 && cmp(p, b) < 0);
  while (between.length < count) {
    const inside = [a, ...between, b].sort(cmp);
    let added = false;
    for (let i = 0; i < inside.length - 1; i++) {
      const mid = div(add(inside[i], inside[i + 1]), frac(2));
      if (cmp(mid, inside[i]) > 0 && cmp(mid, inside[i + 1]) < 0 && !between.some((p) => eq(p, mid))) {
        between.push(mid);
        added = true;
        break;
      }
    }
    if (!added) break;
  }
  return between.slice(0, count).sort(cmp);
}

/**
 * Denominator-scaling method: express both values over a common denominator
 * large enough to fit `count` equally spaced numerators in between.
 */
export function interpolateScaling(
  a: Fraction,
  b: Fraction,
  count: number,
): { values: Fraction[]; denominator: number; numerators: number[]; scaledA: Fraction; scaledB: Fraction } {
  if (count <= 0) return { values: [], denominator: 1, numerators: [], scaledA: a, scaledB: b };
  const lo = cmp(a, b) < 0 ? a : b;
  const hi = cmp(a, b) < 0 ? b : a;
  let den = lcm(lo.d, hi.d);
  let scaledLo = toDenominator(lo, den);
  let scaledHi = toDenominator(hi, den);
  let gap = scaledHi.n - scaledLo.n;
  let factor = 1;
  while (gap < count + 1) {
    factor *= 10;
    den *= 10;
    scaledLo = toDenominator(lo, den);
    scaledHi = toDenominator(hi, den);
    gap = scaledHi.n - scaledLo.n;
  }
  const numerators: number[] = [];
  const values: Fraction[] = [];
  // Choose evenly spaced numerators strictly inside the gap.
  for (let k = 1; k <= count; k++) {
    const num = scaledLo.n + Math.round((gap * k) / (count + 1));
    if (num > scaledLo.n && num < scaledHi.n) {
      numerators.push(num);
      values.push(frac(num, den));
    }
  }
  return { values, denominator: den, numerators, scaledA: scaledLo, scaledB: scaledHi };
}

/** Simplify a ratio of two numbers, e.g. 12 : 18 -> 2 : 3. */
export function simplifyRatio(a: number, b: number): { a: number; b: number } {
  if (!Number.isFinite(a) || !Number.isFinite(b)) throw new FractionError('Invalid ratio.');
  if (a === 0 && b === 0) throw new FractionError('Both ratio terms cannot be zero.');
  const g = gcd(a, b);
  return { a: a / g, b: b / g };
}
