/**
 * Classification of triangles and quadrilaterals.
 *
 * The tests use relative tolerances so that a figure dragged on screen is not
 * mislabelled by the last bit of a floating point number, while a genuinely
 * different shape is never forced into a category.
 */

import { angleAt } from './angles';
import { GEOM_EPS, Vec, distance } from './vec';
import { isConvex, sideLengths, signedArea } from './polygons';

export type TriangleSideType = 'equilateral' | 'isosceles' | 'scalene';
export type TriangleAngleType = 'acute' | 'right' | 'obtuse';

export interface TriangleClassification {
  sideType: TriangleSideType;
  angleType: TriangleAngleType;
  label: string;
}

function nearlyEqual(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(GEOM_EPS, 1e-4 * Math.max(a, b));
}

export function classifyTriangle(a: Vec, b: Vec, c: Vec): TriangleClassification {
  const sides = [distance(b, c), distance(a, c), distance(a, b)].sort((x, y) => x - y);
  const [small, middle, large] = sides;
  const degenerate = large <= GEOM_EPS || small + middle <= large + 1e-9;
  let sideType: TriangleSideType = 'scalene';
  if (!degenerate) {
    if (nearlyEqual(small, middle) && nearlyEqual(middle, large)) sideType = 'equilateral';
    else if (nearlyEqual(small, middle) || nearlyEqual(middle, large)) sideType = 'isosceles';
  }
  const angles = [angleAt(a, b, c), angleAt(b, a, c), angleAt(c, a, b)].sort((x, y) => x - y);
  const largest = angles[2] ?? 0;
  let angleType: TriangleAngleType = 'acute';
  if (Math.abs(largest - Math.PI / 2) <= 1e-4) angleType = 'right';
  else if (largest > Math.PI / 2) angleType = 'obtuse';

  const sideLabel =
    sideType === 'equilateral' ? 'Equilateral triangle' : sideType === 'isosceles' ? 'Isosceles triangle' : 'Scalene triangle';
  const angleLabel =
    angleType === 'right' ? 'right-angled' : angleType === 'obtuse' ? 'obtuse-angled' : 'acute-angled';
  return {
    sideType,
    angleType,
    label: degenerate ? 'Degenerate triangle' : `${sideLabel}, ${angleLabel}`,
  };
}

/** Angle between consecutive edges at a vertex. */
function vertexAngle(previous: Vec, vertex: Vec, next: Vec): number {
  return angleAt(vertex, previous, next);
}

export interface QuadrilateralProperties {
  label: string;
  sides: number[];
  angles: number[];
  parallelPairs: Array<[number, number]>;
  rightAngleCount: number;
  diagonals: { first: number; second: number; equal: boolean; perpendicular: boolean; bisect: boolean };
  convex: boolean;
  allSidesEqual: boolean;
  oppositeSidesEqual: boolean;
  area: number;
}

export type QuadrilateralType =
  | 'square'
  | 'rectangle'
  | 'rhombus'
  | 'parallelogram'
  | 'trapezium'
  | 'kite'
  | 'quadrilateral'
  | 'self-intersecting';

export function classifyQuadrilateral(vertices: Vec[]): QuadrilateralProperties & { type: QuadrilateralType } {
  const [a, b, c, d] = vertices;
  const sides = sideLengths(vertices);
  const angles = [
    vertexAngle(d, a, b),
    vertexAngle(a, b, c),
    vertexAngle(b, c, d),
    vertexAngle(c, d, a),
  ];
  const rightAngleCount = angles.filter((angle) => Math.abs(angle - Math.PI / 2) <= 1e-4).length;
  const allSidesEqual = sides.every((side) => nearlyEqual(side, sides[0]));
  const oppositeSidesEqual =
    nearlyEqual(sides[0], sides[2]) && nearlyEqual(sides[1], sides[3]);
  const abort = sides.some((side) => side <= GEOM_EPS);

  // Opposite sides are parallel exactly when their cross product vanishes.
  const isParallel = (p: Vec, q: Vec, r: Vec, s: Vec) => {
    const u = { x: q.x - p.x, y: q.y - p.y };
    const v = { x: s.x - r.x, y: s.y - r.y };
    return Math.abs(u.x * v.y - u.y * v.x) <= 1e-6 * Math.max(1, Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y));
  };
  const parallelPairs: Array<[number, number]> = [];
  if (isParallel(a, b, d, c)) parallelPairs.push([0, 2]);
  if (isParallel(b, c, a, d)) parallelPairs.push([1, 3]);

  const diagonalAc = distance(a, c);
  const diagonalBd = distance(b, d);
  const midpointAc = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
  const midpointBd = { x: (b.x + d.x) / 2, y: (b.y + d.y) / 2 };
  const diagonals = {
    first: diagonalAc,
    second: diagonalBd,
    equal: nearlyEqual(diagonalAc, diagonalBd),
    perpendicular: Math.abs((c.x - a.x) * (d.x - b.x) + (c.y - a.y) * (d.y - b.y)) <= 1e-5 * Math.max(1, diagonalAc * diagonalBd),
    bisect: distance(midpointAc, midpointBd) <= 1e-5 * Math.max(1, diagonalAc, diagonalBd),
  };
  const convex = isConvex(vertices) && Math.abs(signedArea(vertices)) > GEOM_EPS;

  let type: QuadrilateralType = 'quadrilateral';
  if (abort) type = 'quadrilateral';
  else if (!convex) type = 'self-intersecting';
  else if (parallelPairs.length === 2 && allSidesEqual && rightAngleCount === 4) type = 'square';
  else if (parallelPairs.length === 2 && rightAngleCount === 4) type = 'rectangle';
  else if (parallelPairs.length === 2 && allSidesEqual) type = 'rhombus';
  else if (parallelPairs.length === 2) type = 'parallelogram';
  else if (parallelPairs.length === 1) type = 'trapezium';
  else if (
    nearlyEqual(sides[0], sides[1]) &&
    nearlyEqual(sides[2], sides[3]) &&
    !nearlyEqual(sides[1], sides[2])
  ) {
    type = 'kite';
  } else if (
    nearlyEqual(sides[1], sides[2]) &&
    nearlyEqual(sides[3], sides[0]) &&
    !nearlyEqual(sides[0], sides[1])
  ) {
    type = 'kite';
  }

  const label =
    type === 'square'
      ? 'Square'
      : type === 'rectangle'
        ? 'Rectangle'
        : type === 'rhombus'
          ? 'Rhombus'
          : type === 'parallelogram'
            ? 'Parallelogram'
            : type === 'trapezium'
              ? 'Trapezium'
              : type === 'kite'
                ? 'Kite'
                : type === 'self-intersecting'
                  ? 'Self-intersecting quadrilateral'
                  : 'Quadrilateral';

  return {
    type,
    label,
    sides,
    angles,
    parallelPairs,
    rightAngleCount,
    diagonals,
    convex,
    allSidesEqual,
    oppositeSidesEqual,
    area: Math.abs(signedArea(vertices)),
  };
}

/** Checks that a quadrilateral still satisfies the defining property of a preset. */
export function preservesShape(type: QuadrilateralType, vertices: Vec[]): boolean {
  if (type === 'quadrilateral') return true;
  return classifyQuadrilateral(vertices).type === type;
}

/** Sides that are parallel, as human labels: AB ∥ DC. */
export function parallelSideLabels(pairs: Array<[number, number]>): string[] {
  const names = ['AB', 'BC', 'CD', 'DA'];
  return pairs.map(([first, second]) => `${names[first]} ∥ ${names[second]}`);
}
