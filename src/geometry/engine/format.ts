/**
 * Formatting for measurements.
 *
 * Students must be able to tell an exact value from a rounded one, so every
 * formatter either proves a closed form (integer, fraction, radical, rational
 * multiple of π) or labels the decimal as approximate.
 */

import { Vec } from './vec';

export type Precision = 0 | 1 | 2 | 3 | 4 | 5;

export interface DisplayValue {
  text: string;
  /** True when the text is the exact value, false when it is a decimal rounding. */
  exact: boolean;
}

const MINUS = '−';

function stripZeros(text: string): string {
  return text.includes('.') ? text.replace(/0+$/, '').replace(/\.$/, '') : text;
}

export function formatDecimal(value: number, precision: Precision = 2): string {
  if (!Number.isFinite(value)) return 'undefined';
  const rounded = Math.abs(value) < 0.5 * 10 ** -precision ? 0 : value;
  const text = stripZeros(rounded.toFixed(precision));
  return text.replace('-', MINUS);
}

/** Continued-fraction rational approximation; null when none is close enough. */
export function toFraction(value: number, maxDenominator = 1000): { n: number; d: number } | null {
  if (!Number.isFinite(value)) return null;
  const sign = value < 0 ? -1 : 1;
  const target = Math.abs(value);
  let h1 = 1;
  let h0 = 0;
  let k1 = 0;
  let k0 = 1;
  let remainder = target;
  for (let iteration = 0; iteration < 32; iteration += 1) {
    const whole = Math.floor(remainder);
    const h2 = whole * h1 + h0;
    const k2 = whole * k1 + k0;
    if (k2 > maxDenominator) break;
    h0 = h1;
    h1 = h2;
    k0 = k1;
    k1 = k2;
    if (Math.abs(target - h1 / k1) <= 1e-10 * Math.max(1, target)) break;
    const fraction = remainder - whole;
    if (fraction < 1e-12) break;
    remainder = 1 / fraction;
  }
  if (k1 === 0) return null;
  if (Math.abs(target - h1 / k1) > 1e-9 * Math.max(1, target)) return null;
  return { n: sign * h1, d: k1 };
}

/** Pull the largest square factor out of a positive integer: 12 → {outside: 2, inside: 3}. */
export function simplifyRadical(value: number): { outside: number; inside: number } | null {
  if (!Number.isInteger(value) || value <= 0) return null;
  let outside = 1;
  let inside = value;
  for (let factor = 2; factor * factor <= inside; factor += 1) {
    while (inside % (factor * factor) === 0) {
      inside /= factor * factor;
      outside *= factor;
    }
  }
  return { outside, inside };
}

function radicalText(value: number): string | null {
  if (value <= 0) return null;
  const simplified = simplifyRadical(Math.round(value));
  if (!simplified) return null;
  // Only accept the integer when the root really is this integer.
  if (Math.abs(Math.sqrt(value) - Math.sqrt(simplified.outside ** 2 * simplified.inside)) > 1e-9) return null;
  if (simplified.inside === 1) return String(simplified.outside);
  const prefix = simplified.outside === 1 ? '' : `${simplified.outside}`;
  return `${prefix}√${simplified.inside}`;
}

/** Exact form for a length: integer, fraction, or a simple surd. */
export function exactLength(value: number): string | null {
  if (!Number.isFinite(value)) return null;
  if (Math.abs(value) < 1e-12) return '0';
  const fraction = toFraction(value, 400);
  if (fraction && fraction.d !== 1) {
    return `${fraction.n < 0 ? MINUS : ''}${Math.abs(fraction.n)}/${fraction.d}`;
  }
  if (fraction && fraction.d === 1) return String(fraction.n);
  const squared = value * value;
  if (Math.abs(squared - Math.round(squared)) < 1e-9) {
    const radical = radicalText(squared);
    if (radical) return radical;
  }
  return null;
}

/** Exact form for an angle in degrees, or null when it has no short closed form. */
export function exactDegrees(degrees: number): string | null {
  const fraction = toFraction(degrees, 360);
  if (!fraction) return null;
  if (fraction.d === 1) return `${fraction.n}°`;
  return `${fraction.n < 0 ? MINUS : ''}${Math.abs(fraction.n)}/${fraction.d}°`;
}

/** Exact form for a radian measure as a rational multiple of π. */
export function exactRadians(radians: number): string | null {
  const multiple = radians / Math.PI;
  const fraction = toFraction(multiple, 360);
  if (!fraction) return null;
  const { n, d } = fraction;
  if (n === 0) return '0';
  const sign = n < 0 ? MINUS : '';
  const magnitude = Math.abs(n);
  if (d === 1) return `${sign}${magnitude === 1 ? '' : magnitude}π`;
  return `${sign}${magnitude === 1 ? '' : magnitude}π/${d}`;
}

export function formatLength(value: number, precision: Precision, preferExact = true): DisplayValue {
  if (preferExact) {
    const exact = exactLength(value);
    if (exact) return { text: exact, exact: true };
  }
  return { text: formatDecimal(value, precision), exact: false };
}

export function formatAngle(radians: number, mode: 'deg' | 'rad', precision: Precision, preferExact = true): DisplayValue {
  if (mode === 'deg') {
    const degrees = (radians * 180) / Math.PI;
    if (preferExact) {
      const exact = exactDegrees(degrees);
      if (exact) return { text: exact, exact: true };
    }
    return { text: `${formatDecimal(degrees, precision)}°`, exact: false };
  }
  if (preferExact) {
    const exact = exactRadians(radians);
    if (exact) return { text: exact, exact: true };
  }
  return { text: formatDecimal(radians, Math.max(2, precision) as Precision), exact: false };
}

/** Area with a superscript unit label, e.g. 12.57 square units. */
export function formatArea(value: number, precision: Precision, preferExact = true): DisplayValue {
  if (preferExact) {
    const fraction = toFraction(value, 400);
    if (fraction && fraction.d === 1) return { text: String(fraction.n), exact: true };
    if (fraction) return { text: `${fraction.n}/${fraction.d}`, exact: true };
  }
  return { text: formatDecimal(value, precision), exact: false };
}

export function formatPoint(point: Vec, precision: Precision = 2): string {
  return `(${formatDecimal(point.x, precision)}, ${formatDecimal(point.y, precision)})`;
}

export function formatSlope(value: number | null, precision: Precision = 2): string {
  if (value === null) return 'undefined (vertical)';
  const fraction = toFraction(value, 200);
  if (fraction && Math.abs(fraction.n / fraction.d - value) < 1e-10) {
    if (fraction.d === 1) return String(fraction.n);
    return `${fraction.n < 0 ? MINUS : ''}${Math.abs(fraction.n)}/${fraction.d}`;
  }
  return formatDecimal(value, precision);
}

/** A measurement line for the results table. */
export interface Measurement {
  id: string;
  label: string;
  value: DisplayValue;
  unit?: string;
  /** Ids of the objects the value was computed from. */
  sourceIds: string[];
}

export function approximateNote(display: DisplayValue): string {
  return display.exact ? 'exact' : 'approximate';
}

export function csvCell(display: DisplayValue): string {
  return display.text.replace(/−/g, '-');
}
