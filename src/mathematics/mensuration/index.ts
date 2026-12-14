import { SolutionStep } from '../../types';

export type LinearUnit = 'mm' | 'cm' | 'm' | 'km';
export type AreaUnit = 'mm²' | 'cm²' | 'm²';
export type VolumeUnit = 'mm³' | 'cm³' | 'm³';

const LINEAR_TO_M: Record<LinearUnit, number> = { mm: 0.001, cm: 0.01, m: 1, km: 1000 };

export const convertLinear = (value: number, from: LinearUnit, to: LinearUnit): number => {
  if (!Number.isFinite(value)) throw new Error('Enter a finite number.');
  return (value * LINEAR_TO_M[from]) / LINEAR_TO_M[to];
};

export const convertArea = (value: number, from: AreaUnit, to: AreaUnit): number => {
  const f = from.replace('²', '') as LinearUnit;
  const t = to.replace('²', '') as LinearUnit;
  const factor = LINEAR_TO_M[f] / LINEAR_TO_M[t];
  return value * factor * factor;
};

export const convertVolume = (value: number, from: VolumeUnit, to: VolumeUnit): number => {
  const f = from.replace('³', '') as LinearUnit;
  const t = to.replace('³', '') as LinearUnit;
  const factor = LINEAR_TO_M[f] / LINEAR_TO_M[t];
  return value * factor * factor * factor;
};

export class GeometryInputError extends Error {}

function positive(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new GeometryInputError(`${label} must be a number.`);
  if (value <= 0) throw new GeometryInputError(`${label} must be greater than zero.`);
  if (value > 1e7) throw new GeometryInputError(`${label} is too large to display accurately.`);
  return value;
}

export interface SolidResult {
  shape: 'cube' | 'cuboid' | 'cylinder' | 'cone' | 'sphere';
  /** Lateral / curved surface area. */
  lsa: number;
  tsa: number;
  volume: number;
  /** Extra derived dimension (slant height for a cone). */
  slant?: number;
  formulas: { label: string; formula: string; substitution: string; value: number; unit: string }[];
}

const PI = Math.PI;

export function cube(a: number, unit: LinearUnit = 'cm'): SolidResult {
  positive(a, 'Side');
  return {
    shape: 'cube',
    lsa: 4 * a * a,
    tsa: 6 * a * a,
    volume: a * a * a,
    formulas: [
      { label: 'Lateral surface area', formula: '4a^2', substitution: `4 \\times ${a}^2`, value: 4 * a * a, unit: `${unit}²` },
      { label: 'Total surface area', formula: '6a^2', substitution: `6 \\times ${a}^2`, value: 6 * a * a, unit: `${unit}²` },
      { label: 'Volume', formula: 'a^3', substitution: `${a}^3`, value: a * a * a, unit: `${unit}³` },
    ],
  };
}

export function cuboid(l: number, b: number, h: number, unit: LinearUnit = 'cm'): SolidResult {
  positive(l, 'Length');
  positive(b, 'Breadth');
  positive(h, 'Height');
  return {
    shape: 'cuboid',
    lsa: 2 * h * (l + b),
    tsa: 2 * (l * b + b * h + h * l),
    volume: l * b * h,
    formulas: [
      { label: 'Lateral surface area', formula: '2h(l + b)', substitution: `2 \\times ${h} \\times (${l} + ${b})`, value: 2 * h * (l + b), unit: `${unit}²` },
      { label: 'Total surface area', formula: '2(lb + bh + hl)', substitution: `2(${l}\\times${b} + ${b}\\times${h} + ${h}\\times${l})`, value: 2 * (l * b + b * h + h * l), unit: `${unit}²` },
      { label: 'Volume', formula: 'lbh', substitution: `${l} \\times ${b} \\times ${h}`, value: l * b * h, unit: `${unit}³` },
    ],
  };
}

export function cylinder(r: number, h: number, unit: LinearUnit = 'cm'): SolidResult {
  positive(r, 'Radius');
  positive(h, 'Height');
  return {
    shape: 'cylinder',
    lsa: 2 * PI * r * h,
    tsa: 2 * PI * r * (r + h),
    volume: PI * r * r * h,
    formulas: [
      { label: 'Curved surface area', formula: '2\\pi rh', substitution: `2\\pi \\times ${r} \\times ${h}`, value: 2 * PI * r * h, unit: `${unit}²` },
      { label: 'Total surface area', formula: '2\\pi r(r + h)', substitution: `2\\pi \\times ${r} \\times (${r} + ${h})`, value: 2 * PI * r * (r + h), unit: `${unit}²` },
      { label: 'Volume', formula: '\\pi r^2 h', substitution: `\\pi \\times ${r}^2 \\times ${h}`, value: PI * r * r * h, unit: `${unit}³` },
    ],
  };
}

export function cone(r: number, h: number, unit: LinearUnit = 'cm', slantOverride?: number): SolidResult {
  positive(r, 'Radius');
  positive(h, 'Height');
  const computed = Math.sqrt(r * r + h * h);
  const l = slantOverride && slantOverride > 0 ? slantOverride : computed;
  if (l <= r) throw new GeometryInputError('The slant height must be greater than the radius.');
  return {
    shape: 'cone',
    lsa: PI * r * l,
    tsa: PI * r * (r + l),
    volume: (PI * r * r * h) / 3,
    slant: l,
    formulas: [
      { label: 'Slant height', formula: 'l = \\sqrt{r^2 + h^2}', substitution: `\\sqrt{${r}^2 + ${h}^2}`, value: l, unit },
      { label: 'Curved surface area', formula: '\\pi rl', substitution: `\\pi \\times ${r} \\times ${round(l)}`, value: PI * r * l, unit: `${unit}²` },
      { label: 'Total surface area', formula: '\\pi r(l + r)', substitution: `\\pi \\times ${r} \\times (${round(l)} + ${r})`, value: PI * r * (r + l), unit: `${unit}²` },
      { label: 'Volume', formula: '\\tfrac{1}{3}\\pi r^2 h', substitution: `\\tfrac{1}{3} \\times \\pi \\times ${r}^2 \\times ${h}`, value: (PI * r * r * h) / 3, unit: `${unit}³` },
    ],
  };
}

export function sphere(r: number, unit: LinearUnit = 'cm'): SolidResult {
  positive(r, 'Radius');
  return {
    shape: 'sphere',
    lsa: 4 * PI * r * r,
    tsa: 4 * PI * r * r,
    volume: (4 / 3) * PI * r * r * r,
    formulas: [
      { label: 'Surface area', formula: '4\\pi r^2', substitution: `4\\pi \\times ${r}^2`, value: 4 * PI * r * r, unit: `${unit}²` },
      { label: 'Volume', formula: '\\tfrac{4}{3}\\pi r^3', substitution: `\\tfrac{4}{3} \\times \\pi \\times ${r}^3`, value: (4 / 3) * PI * r * r * r, unit: `${unit}³` },
    ],
  };
}

const round = (x: number) => String(Number(x.toFixed(2)));

/** Exact-looking display: multiples of π are shown symbolically where exact. */
export function exactPi(value: number, kind: 'area' | 'volume' = 'area'): string {
  const ratio = value / PI;
  // Detect multiples of π that are "clean": quarter steps.
  const scaled = ratio * 12;
  if (Math.abs(scaled - Math.round(scaled)) < 1e-9) {
    const k = Math.round(scaled);
    if (k === 12) return kind === 'area' ? 'π' : 'π';
    const n = Math.abs(k) / Math.max(1, gcdNum(12, Math.abs(k)));
    const d = 12 / Math.max(1, gcdNum(12, Math.abs(k)));
    const sign = k < 0 ? '-' : '';
    return d === 1 ? `${sign}${n}π` : `${sign}\\frac{${n}}{${d}}\\pi`;
  }
  return `${round(value)}`;
}

function gcdNum(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

/** Missing dimension helpers used by practice questions. */
export const missingCuboidHeight = (volume: number, l: number, b: number) => volume / (l * b);
export const missingCubeSideFromVolume = (v: number) => Math.cbrt(v);
export const missingCubeSideFromTSA = (tsa: number) => Math.sqrt(tsa / 6);
export const missingCylinderHeight = (volume: number, r: number) => volume / (PI * r * r);
export const missingCylinderRadius = (volume: number, h: number) => Math.sqrt(volume / (PI * h));
export const missingConeSlant = (r: number, h: number) => Math.sqrt(r * r + h * h);
export const missingSphereRadiusFromV = (v: number) => Math.cbrt((3 * v) / (4 * PI));

export function mensurationSteps(result: SolidResult, unit: LinearUnit): SolutionStep[] {
  return result.formulas.map((f) => ({
    title: f.label,
    detail: `Using ${f.formula.replace(/\\/g, '')} in ${unit} units.`,
    latex: `${f.formula} = ${f.substitution} = ${round(f.value)}\\;\\text{${f.unit}}`,
  }));
}

export const UNIT_OPTIONS: LinearUnit[] = ['mm', 'cm', 'm'];
