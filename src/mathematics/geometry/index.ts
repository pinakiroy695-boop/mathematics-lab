import { mul, add, sub, div, frac, cmp, eq, abs, toDecimal } from '../fractions';
import { Fraction } from '../../types';
import { solveLinear } from '../linear';

export { solveLinear };

export interface Pt {
  x: number;
  y: number;
}

export const EPS = 1e-9;

export const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);

export function vector(a: Pt, b: Pt): Pt {
  return { x: b.x - a.x, y: b.y - a.y };
}

export function cross(u: Pt, v: Pt): number {
  return u.x * v.y - u.y * v.x;
}

export function dot(u: Pt, v: Pt): number {
  return u.x * v.x + u.y * v.y;
}

export function angleBetween(u: Pt, v: Pt): number {
  const denom = Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y);
  if (denom < EPS) return 0;
  const c = Math.max(-1, Math.min(1, dot(u, v) / denom));
  return (Math.acos(c) * 180) / Math.PI;
}

/** Twice the signed area (positive for counter-clockwise vertex order). */
export function signedDoubleArea(points: Pt[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum;
}

export const polygonArea = (points: Pt[]) => Math.abs(signedDoubleArea(points)) / 2;

/* ------------------------------- Angle sums ------------------------------- */

export const interiorAngleSum = (n: number): number => {
  if (!Number.isInteger(n) || n < 3) throw new Error('A polygon needs at least 3 sides.');
  return (n - 2) * 180;
};

export const exteriorAngleSum = (): number => 360;

export const regularInteriorAngle = (n: number): number => interiorAngleSum(n) / n;

export const regularExteriorAngle = (n: number): number => {
  if (!Number.isInteger(n) || n < 3) throw new Error('A polygon needs at least 3 sides.');
  return 360 / n;
};

/** Interior angles of a polygon given its vertices in order (degrees). */
export function polygonInteriorAngles(points: Pt[]): number[] {
  const n = points.length;
  if (n < 3) return [];
  const ccw = signedDoubleArea(points) > 0;
  const angles: number[] = [];
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const cur = points[i];
    const nxt = points[(i + 1) % n];
    const u = vector(cur, prev);
    const v = vector(cur, nxt);
    const theta = angleBetween(u, v);
    const turn = cross(vector(prev, cur), vector(cur, nxt));
    const concave = ccw ? turn < -EPS : turn > EPS;
    angles.push(round2(concave ? 360 - theta : theta));
  }
  return angles;
}

export function polygonExteriorAngles(points: Pt[]): number[] {
  return polygonInteriorAngles(points).map((a) => round2(180 - a));
}

/** Unit direction of the exterior turn at each vertex (signed degrees). */
export function polygonTurns(points: Pt[]): number[] {
  const n = points.length;
  const turns: number[] = [];
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const cur = points[i];
    const nxt = points[(i + 1) % n];
    const u = vector(prev, cur);
    const v = vector(cur, nxt);
    let deg = Math.atan2(cross(u, v), dot(u, v)) * (180 / Math.PI);
    turns.push(round2(deg));
  }
  return turns;
}

export const round2 = (x: number) => Math.round(x * 100) / 100;

/* ------------------------------- Regular n-gon ----------------------------- */

export function regularPolygonVertices(n: number, radius = 100, rotationDeg = -90): Pt[] {
  if (!Number.isInteger(n) || n < 3) throw new Error('A polygon needs at least 3 sides.');
  const pts: Pt[] = [];
  const start = (rotationDeg * Math.PI) / 180;
  for (let i = 0; i < n; i++) {
    const theta = start + (2 * Math.PI * i) / n;
    pts.push({ x: radius * Math.cos(theta), y: radius * Math.sin(theta) });
  }
  return pts;
}

/** Vertices for an irregular but convex polygon: deterministic radial jitter. */
export function irregularPolygonVertices(n: number, radius = 100, seed = 7): Pt[] {
  const pts: Pt[] = [];
  let s = seed;
  const rand = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  for (let i = 0; i < n; i++) {
    const theta = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const r = radius * (0.72 + 0.26 * rand());
    pts.push({ x: r * Math.cos(theta), y: r * Math.sin(theta) });
  }
  return pts;
}

/* ---------------------------- Polygon predicates --------------------------- */

export function isParallel(a1: Pt, a2: Pt, b1: Pt, b2: Pt, tol = 1.5): boolean {
  const u = vector(a1, a2);
  const v = vector(b1, b2);
  const denom = Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y);
  if (denom < EPS) return false;
  const sin = Math.abs(cross(u, v)) / denom;
  return Math.asin(Math.min(1, sin)) * (180 / Math.PI) <= tol;
}

export function isSelfIntersecting(points: Pt[]): boolean {
  const n = points.length;
  const segIntersect = (p1: Pt, p2: Pt, p3: Pt, p4: Pt): boolean => {
    const d1 = cross(vector(p3, p4), vector(p3, p1));
    const d2 = cross(vector(p3, p4), vector(p3, p2));
    const d3 = cross(vector(p1, p2), vector(p1, p3));
    const d4 = cross(vector(p1, p2), vector(p1, p4));
    return ((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) &&
      ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS));
  };
  for (let i = 0; i < n; i++) {
    const a1 = points[i];
    const a2 = points[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const b1 = points[j];
      const b2 = points[(j + 1) % n];
      if (segIntersect(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

export const isConvex = (points: Pt[]): boolean => {
  const n = points.length;
  if (n < 3 || isSelfIntersecting(points)) return false;
  let sign = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const c = points[(i + 2) % n];
    const z = cross(vector(a, b), vector(b, c));
    if (Math.abs(z) < 1e-7) continue;
    const s = z > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
};

/* ---------------------------- Quadrilateral engine ------------------------- */

export type QuadKind =
  | 'square'
  | 'rectangle'
  | 'rhombus'
  | 'parallelogram'
  | 'kite'
  | 'trapezium'
  | 'quadrilateral';

export interface QuadMeasurements {
  sides: number[];
  angles: number[];
  diagonals: number[];
  angleSum: number;
  parallelPairs: [number, number][];
  equalSideGroups: number[][];
  rightAngles: number[];
  isConvex: boolean;
  selfIntersecting: boolean;
  kinds: QuadKind[];
}

export function measureQuadrilateral(points: Pt[]): QuadMeasurements {
  const sides: number[] = [];
  for (let i = 0; i < 4; i++) sides.push(round2(dist(points[i], points[(i + 1) % 4])));
  const angles = polygonInteriorAngles(points);
  const diagonals = [round2(dist(points[0], points[2])), round2(dist(points[1], points[3]))];
  const parallelPairs: [number, number][] = [];
  if (isParallel(points[0], points[1], points[3], points[2])) parallelPairs.push([0, 2]);
  if (isParallel(points[1], points[2], points[0], points[3])) parallelPairs.push([1, 3]);

  const equalSideGroups: number[][] = [];
  const used = new Set<number>();
  for (let i = 0; i < 4; i++) {
    if (used.has(i)) continue;
    const group = [i];
    for (let j = i + 1; j < 4; j++) {
      if (Math.abs(sides[i] - sides[j]) <= 0.6) group.push(j);
    }
    if (group.length > 1) group.forEach((g) => used.add(g));
    equalSideGroups.push(group);
  }

  const rightAngles = angles
    .map((a, i) => (Math.abs(a - 90) <= 1.2 ? i : -1))
    .filter((i) => i >= 0);

  const convex = isConvex(points);
  const selfIntersecting = isSelfIntersecting(points);

  const allEqual = sides.every((s) => Math.abs(s - sides[0]) <= 0.6);
  const twoPairs = parallelPairs.length === 2;
  const onePair = parallelPairs.length === 1;
  const rightAll = rightAngles.length === 4;
  const kiteEqual = (Math.abs(sides[0] - sides[1]) <= 0.6 && Math.abs(sides[2] - sides[3]) <= 0.6) ||
    (Math.abs(sides[1] - sides[2]) <= 0.6 && Math.abs(sides[3] - sides[0]) <= 0.6);

  const kinds: QuadKind[] = [];
  if (twoPairs && allEqual && rightAll) kinds.push('square');
  if (twoPairs && rightAll && !allEqual) kinds.push('rectangle');
  if (twoPairs && allEqual && !rightAll) kinds.push('rhombus');
  if (twoPairs) kinds.push('parallelogram');
  if (onePair) kinds.push('trapezium');
  if (kiteEqual && !twoPairs) kinds.push('kite');
  if (kinds.length === 0) kinds.push('quadrilateral');

  return {
    sides,
    angles,
    diagonals,
    angleSum: round2(angles.reduce((s, a) => s + a, 0)),
    parallelPairs,
    equalSideGroups,
    rightAngles,
    isConvex: convex,
    selfIntersecting,
    kinds,
  };
}

export interface QuadPreset {
  id: QuadKind;
  name: string;
  description: string;
  build: (size?: number) => Pt[];
}

export const QUADRILATERAL_PRESETS: QuadPreset[] = [
  {
    id: 'square',
    name: 'Square',
    description: 'All four sides equal and every angle 90°.',
    build: (s = 180) => [
      { x: -s / 2, y: -s / 2 },
      { x: s / 2, y: -s / 2 },
      { x: s / 2, y: s / 2 },
      { x: -s / 2, y: s / 2 },
    ],
  },
  {
    id: 'rectangle',
    name: 'Rectangle',
    description: 'Opposite sides equal and parallel, angles 90°.',
    build: () => [
      { x: -110, y: -70 },
      { x: 110, y: -70 },
      { x: 110, y: 70 },
      { x: -110, y: 70 },
    ],
  },
  {
    id: 'parallelogram',
    name: 'Parallelogram',
    description: 'Two pairs of parallel sides; opposite angles equal.',
    build: () => [
      { x: -70, y: -60 },
      { x: 90, y: -60 },
      { x: 140, y: 60 },
      { x: -20, y: 60 },
    ],
  },
  {
    id: 'rhombus',
    name: 'Rhombus',
    description: 'All sides equal; diagonals bisect at right angles.',
    build: () => [
      { x: 0, y: -95 },
      { x: 120, y: 0 },
      { x: 0, y: 95 },
      { x: -120, y: 0 },
    ],
  },
  {
    id: 'kite',
    name: 'Kite',
    description: 'Two pairs of adjacent equal sides; one pair of equal angles.',
    build: () => [
      { x: 0, y: -120 },
      { x: 110, y: 10 },
      { x: 0, y: 90 },
      { x: -110, y: 10 },
    ],
  },
  {
    id: 'trapezium',
    name: 'Trapezium',
    description: 'Exactly one pair of parallel sides.',
    build: () => [
      { x: -60, y: -70 },
      { x: 80, y: -70 },
      { x: 120, y: 70 },
      { x: -110, y: 70 },
    ],
  },
];

export const QUAD_PROPERTIES: Record<QuadKind, string[]> = {
  square: [
    'All four sides are equal.',
    'Both pairs of opposite sides are parallel.',
    'Each of the four angles is 90°.',
    'Diagonals are equal in length.',
    'Diagonals bisect each other at right angles (perpendicular bisectors).',
  ],
  rectangle: [
    'Both pairs of opposite sides are equal and parallel.',
    'Each of the four angles is 90°.',
    'Diagonals are equal in length.',
    'Diagonals bisect each other.',
  ],
  rhombus: [
    'All four sides are equal.',
    'Both pairs of opposite sides are parallel.',
    'Opposite angles are equal.',
    'Diagonals bisect each other at right angles.',
    'Each diagonal bisects a pair of opposite angles.',
  ],
  parallelogram: [
    'Both pairs of opposite sides are parallel.',
    'Both pairs of opposite sides are equal.',
    'Opposite angles are equal.',
    'Adjacent angles are supplementary (add to 180°).',
    'Diagonals bisect each other.',
  ],
  kite: [
    'Two pairs of adjacent sides are equal.',
    'One pair of opposite angles is equal.',
    'Diagonals cut at right angles.',
    'One diagonal bisects the other; the longer diagonal is a line of symmetry.',
  ],
  trapezium: [
    'Exactly one pair of opposite sides is parallel (in the strict definition).',
    'The two parallel sides are called the bases.',
    'Co-interior angles on each leg are supplementary.',
  ],
  quadrilateral: [
    'Four sides and four interior angles.',
    'The interior angles add to 360°.',
    'The exterior angles add to 360°.',
  ],
};

export const PROPERTY_SCOPE: Record<QuadKind, string> = {
  square: 'Special case — a square is a parallelogram, a rectangle and a rhombus at the same time.',
  rectangle: 'Applies to rectangles only; not every parallelogram has 90° angles.',
  rhombus: 'Applies to rhombuses only; a parallelogram needs adjacent sides equal to qualify.',
  parallelogram: 'Applies to every parallelogram, including rectangles, rhombuses and squares.',
  kite: 'Applies to kites only; a kite is not a parallelogram (unless it is a square).',
  trapezium: 'Applies to trapeziums only; a parallelogram has two pairs of parallel sides.',
  quadrilateral: 'Applies to every quadrilateral.',
};

/** Interior angle at a single vertex, used by the drag-inspection readout. */
export function vertexAngle(points: Pt[], index: number): number {
  const n = points.length;
  return polygonInteriorAngles(points)[((index % n) + n) % n] ?? 0;
}

/* --------------------------- Fraction geometry helpers --------------------- */

export const fractionToNumber = (f: Fraction) => toDecimal(f);

export function rationalBetween(a: Fraction, b: Fraction): Fraction {
  return div(add(a, b), frac(2));
}

export { abs, cmp, eq, mul, sub };
