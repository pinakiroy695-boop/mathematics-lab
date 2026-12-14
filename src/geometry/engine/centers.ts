/**
 * Triangle centres and derived lines.
 *
 * Each centre is computed from an independent construction, and every result
 * carries the reason it is undefined rather than silently returning a point:
 * a right triangle, for instance, still has an orthocentre, but a degenerate
 * triangle does not.
 */

import { angleAt, angleBisectorLine } from './angles';
import { circleFromThreePoints, Circle } from './circles';
import { Line, lineThrough, perpendicularBisector, perpendicularLine, intersectLines } from './lines';
import { GEOM_EPS, Vec, add, distance, scale, sub } from './vec';

export type CentreId = 'centroid' | 'circumcentre' | 'orthocentre' | 'incentre';

export interface CentreResult {
  id: CentreId;
  label: string;
  point: Vec | null;
  /** Why the centre could not be constructed, when point is null. */
  reason?: string;
  circle?: Circle;
}

export interface TriangleGeometry {
  a: Vec;
  b: Vec;
  c: Vec;
  sides: { a: number; b: number; c: number };
  angles: { a: number; b: number; c: number };
  area: number;
  perimeter: number;
  valid: boolean;
  reason?: string;
  centres: Record<CentreId, CentreResult>;
  circumcircle: Circle | null;
}

export function triangleCentroid(a: Vec, b: Vec, c: Vec): Vec {
  return { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
}

export function triangleCircumcentre(a: Vec, b: Vec, c: Vec): Vec | null {
  return circleFromThreePoints(a, b, c)?.centre ?? null;
}

export function triangleIncentre(a: Vec, b: Vec, c: Vec): Vec | null {
  const sideA = distance(b, c);
  const sideB = distance(a, c);
  const sideC = distance(a, b);
  const total = sideA + sideB + sideC;
  if (total < GEOM_EPS) return null;
  return {
    x: (sideA * a.x + sideB * b.x + sideC * c.x) / total,
    y: (sideA * a.y + sideB * b.y + sideC * c.y) / total,
  };
}

export function triangleOrthocentre(a: Vec, b: Vec, c: Vec): Vec | null {
  const baseBc = lineThrough(b, c);
  const baseAc = lineThrough(a, c);
  if (!baseBc || !baseAc) return null;
  const altitudeA = perpendicularLine(baseBc, a);
  const altitudeB = perpendicularLine(baseAc, b);
  const result = intersectLines(altitudeA, altitudeB);
  return result.kind === 'point' ? result.point : null;
}

export function triangleAltitude(a: Vec, b: Vec, c: Vec): Line | null {
  const base = lineThrough(b, c);
  return base ? perpendicularLine(base, a) : null;
}

export function triangleMedian(a: Vec, b: Vec, c: Vec): Line | null {
  return lineThrough(a, { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 });
}

export function trianglePerpendicularBisector(b: Vec, c: Vec): Line | null {
  return perpendicularBisector({ a: b, b: c });
}

export function triangleAngleBisector(a: Vec, b: Vec, c: Vec): Line | null {
  return angleBisectorLine(a, b, c);
}

export function triangleGeometry(a: Vec, b: Vec, c: Vec): TriangleGeometry {
  const sideA = distance(b, c);
  const sideB = distance(a, c);
  const sideC = distance(a, b);
  const valid = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) > 1e-6;
  const circumcircle = valid ? circleFromThreePoints(a, b, c) : null;
  const circumcentre = circumcircle?.centre ?? null;
  const orthocentre = valid ? triangleOrthocentre(a, b, c) : null;
  const incentre = valid ? triangleIncentre(a, b, c) : null;
  const inradius =
    incentre && valid
      ? distance(incentre, projectOntoEdge(incentre, a, b))
      : null;

  const centres: Record<CentreId, CentreResult> = {
    centroid: {
      id: 'centroid',
      label: 'Centroid',
      point: valid ? triangleCentroid(a, b, c) : null,
      reason: valid ? undefined : 'The vertices are collinear, so there is no triangle.',
    },
    circumcentre: {
      id: 'circumcentre',
      label: 'Circumcentre',
      point: circumcentre,
      circle: circumcircle ?? undefined,
      reason: circumcentre ? undefined : 'The vertices are collinear; no circle passes through all three.',
    },
    orthocentre: {
      id: 'orthocentre',
      label: 'Orthocentre',
      point: orthocentre,
      reason: orthocentre ? undefined : 'The altitudes are parallel, so they do not meet in a single point.',
    },
    incentre: {
      id: 'incentre',
      label: 'Incentre',
      point: incentre,
      circle:
        incentre && inradius && inradius > GEOM_EPS
          ? { centre: incentre, radius: inradius }
          : undefined,
      reason: incentre ? undefined : 'The angle bisectors are undefined for a degenerate triangle.',
    },
  };

  return {
    a,
    b,
    c,
    sides: { a: sideA, b: sideB, c: sideC },
    angles: {
      a: angleAt(a, b, c),
      b: angleAt(b, a, c),
      c: angleAt(c, a, b),
    },
    area: Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2,
    perimeter: sideA + sideB + sideC,
    valid,
    reason: valid ? undefined : 'The three vertices are collinear.',
    centres,
    circumcircle,
  };
}

/** Foot of the perpendicular from p to the line AB. */
export function projectOntoEdge(point: Vec, a: Vec, b: Vec): Vec {
  const ab = sub(b, a);
  const lengthSquared = ab.x * ab.x + ab.y * ab.y;
  if (lengthSquared < GEOM_EPS) return { ...a };
  const t = ((point.x - a.x) * ab.x + (point.y - a.y) * ab.y) / lengthSquared;
  const clamped = Math.max(0, Math.min(1, t));
  return add(a, scale(ab, clamped));
}

/** Euler line: circumcentre, centroid and orthocentre are collinear. */
export function eulerLine(geometry: TriangleGeometry): Line | null {
  const { circumcentre, orthocentre } = geometry.centres;
  if (!circumcentre.point || !orthocentre.point) return null;
  return lineThrough(circumcentre.point, orthocentre.point);
}

/** Nine-point circle: midpoint radius is half the circumradius. */
export function ninePointCircle(geometry: TriangleGeometry): Circle | null {
  const circum = geometry.circumcircle;
  const orthocentre = geometry.centres.orthocentre.point;
  if (!circum || !orthocentre) return null;
  return {
    centre: { x: (circum.centre.x + orthocentre.x) / 2, y: (circum.centre.y + orthocentre.y) / 2 },
    radius: circum.radius / 2,
  };
}
