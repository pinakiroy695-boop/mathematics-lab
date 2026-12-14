/** Pure helpers shared by the laboratory experiments. Every result is computed
 *  from the inputs; nothing here is a pre-written answer. */

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const round = (value: number, places = 2): number =>
  Number(value.toFixed(places));

export const formatNumber = (value: number, places = 2): string =>
  String(round(value, places));

/** Parse a comma or space separated data set, keeping order and reporting junk. */
export function parseDataset(raw: string): { values: number[]; invalidTokens: string[] } {
  const tokens = raw
    .split(/[,;\s]+/)
    .map((token) => token.trim())
    .filter(Boolean);
  const values: number[] = [];
  const invalidTokens: string[] = [];
  tokens.forEach((token) => {
    const value = Number(token);
    if (!Number.isFinite(value)) invalidTokens.push(token);
    else values.push(value);
  });
  return { values: values.slice(0, 60), invalidTokens };
}

export function mean(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export interface ModeResult {
  values: number[];
  unique: boolean;
}

export function mode(values: number[]): ModeResult {
  if (!values.length) return { values: [], unique: false };
  const counts = new Map<number, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  const highest = Math.max(...counts.values());
  const modes = [...counts.entries()]
    .filter(([, count]) => count === highest)
    .map(([value]) => value)
    .sort((a, b) => a - b);
  const allSame = counts.size === 1;
  return { values: modes, unique: !allSame && modes.length === 1 };
}

export interface FrequencyRow {
  value: number;
  count: number;
}

export function frequencyTable(values: number[]): FrequencyRow[] {
  const counts = new Map<number, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts.entries()]
    .sort(([a], [b]) => a - b)
    .map(([value, count]) => ({ value, count }));
}

export interface PlaceDigit {
  key: string;
  label: string;
  place: number;
  digit: number;
  contribution: number;
}

const PLACES: { key: string; label: string; place: number }[] = [
  { key: 'thousands', label: 'Thousands', place: 1000 },
  { key: 'hundreds', label: 'Hundreds', place: 100 },
  { key: 'tens', label: 'Tens', place: 10 },
  { key: 'ones', label: 'Ones', place: 1 },
  { key: 'tenths', label: 'Tenths', place: 0.1 },
  { key: 'hundredths', label: 'Hundredths', place: 0.01 },
  { key: 'thousandths', label: 'Thousandths', place: 0.001 },
];

export function placeValueDigits(value: number): PlaceDigit[] {
  const safe = clamp(Number.isFinite(value) ? Math.abs(value) : 0, 0, 9999.999);
  return PLACES.map((place) => {
    // Work in thousandths to avoid binary drift in the digit extraction.
    const scaled = Math.round(safe * 1000);
    const placeThousandths = Math.round(place.place * 1000);
    const digit = Math.floor(scaled / placeThousandths) % 10;
    return {
      ...place,
      digit,
      contribution: round(digit * place.place, 3),
    };
  });
}

/** Factor two terms such as 12x² + 18x. Returns null when there is no common factor. */
export interface Factorisation {
  coefficientA: number;
  coefficientB: number;
  powerA: number;
  powerB: number;
  commonCoefficient: number;
  commonPower: number;
  factor: string;
  firstTerm: string;
  secondTerm: string;
  factored: string;
  original: string;
  expanded: string;
}

const gcd = (a: number, b: number): number => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
};

function termText(coefficient: number, power: number, first: boolean): string {
  const sign = coefficient < 0 ? '−' : first ? '' : '+ ';
  const magnitude = Math.abs(coefficient);
  const coefficientText = magnitude === 1 && power > 0 ? '' : String(magnitude);
  const variableText = power === 0 ? '' : power === 1 ? 'x' : `x^${power}`;
  return `${sign}${coefficientText}${variableText}`.trim();
}

function factorTerm(coefficient: number, power: number): string {
  const magnitude = Math.abs(coefficient);
  const coefficientText = magnitude === 1 && power > 0 ? '' : String(magnitude);
  const variableText = power === 0 ? '' : power === 1 ? 'x' : `x^${power}`;
  return `${coefficientText}${variableText}` || '1';
}

export function factoriseTerms(
  coefficientA: number,
  powerA: number,
  coefficientB: number,
  powerB: number,
): Factorisation | null {
  if (![coefficientA, coefficientB, powerA, powerB].every(Number.isInteger)) return null;
  if (powerA < 0 || powerB < 0 || powerA > 6 || powerB > 6) return null;
  if (coefficientA === 0 || coefficientB === 0) return null;
  const commonCoefficient = gcd(coefficientA, coefficientB);
  const commonPower = Math.min(powerA, powerB);
  if (commonCoefficient === 1 && commonPower === 0) return null;
  const first = coefficientA / commonCoefficient;
  const second = coefficientB / commonCoefficient;
  const factor = factorTerm(commonCoefficient, commonPower);
  const bracket = `${termText(first, powerA - commonPower, true)} ${termText(second, powerB - commonPower, false)}`.trim();
  return {
    coefficientA,
    coefficientB,
    powerA,
    powerB,
    commonCoefficient,
    commonPower,
    factor,
    firstTerm: termText(first, powerA - commonPower, true),
    secondTerm: termText(second, powerB - commonPower, false),
    factored: `${factor}(${bracket})`,
    original: `${termText(coefficientA, powerA, true)} ${termText(coefficientB, powerB, false)}`.trim(),
    expanded: `${termText(coefficientA, powerA, true)} ${termText(coefficientB, powerB, false)}`.trim(),
  };
}

/** Read a supported two-term expression such as 12x^2 + 18x. */
export function parseTwoTermExpression(raw: string): {
  coefficientA: number;
  powerA: number;
  coefficientB: number;
  powerB: number;
} | null {
  const cleaned = raw
    .replace(/\u2212/g, '-')
    .replace(/−/g, '-')
    .replace(/\s+/g, '')
    .replace(/\*/g, '');
  const match = cleaned.match(/^([+-]?\d*)(x(?:\^(\d+))?)?([+-]\d*)(x(?:\^(\d+))?)?$/);
  if (!match) return null;

  const readCoefficient = (token: string, hasVariable: boolean): number => {
    if (token === '' || token === '+') return hasVariable ? 1 : 0;
    if (token === '-') return hasVariable ? -1 : 0;
    return Number(token);
  };

  const firstVariable = Boolean(match[2]);
  const secondVariable = Boolean(match[5]);
  if (!firstVariable && !secondVariable) return null;
  const coefficientA = readCoefficient(match[1], firstVariable);
  const coefficientB = readCoefficient(match[4], secondVariable);
  const powerA = firstVariable ? Number(match[3] ?? 1) : 0;
  const powerB = secondVariable ? Number(match[6] ?? 1) : 0;
  if (![coefficientA, coefficientB, powerA, powerB].every(Number.isFinite)) return null;
  if (coefficientA === 0 || coefficientB === 0) return null;
  if (powerA > 6 || powerB > 6) return null;
  return { coefficientA, powerA, coefficientB, powerB };
}

/** A triangle's angles in degrees, rounded for display. */
export function triangleAngleSum(angles: number[]): number {
  return round(angles.reduce((sum, angle) => sum + angle, 0), 1);
}
