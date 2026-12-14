/**
 * Lines, rays and segments in general position.
 *
 * A line is stored as a point plus a unit direction, which keeps every
 * intersection and projection formula numerically stable and lets infinite
 * lines be clipped to the viewport at render time.
 */

import { EPS, GEOM_EPS, Vec, add, cross, distance, dot, length, normalize, scale, sub } from './vec';

export interface Line {
  point: Vec;
  /** Unit direction vector. */
  dir: Vec;
}

export interface Segment {
  a: Vec;
  b: Vec;
}

export interface Ray {
  origin: Vec;
  /** Unit direction vector. */
  dir: Vec;
}

/** Line through two distinct points, or null when the points coincide. */
export function lineThrough(a: Vec, b: Vec): Line | null {
  const dir = normalize(sub(b, a));
  if (!dir) return null;
  return { point: { ...a }, dir };
}

export function lineFromPointDir(point: Vec, dir: Vec): Line | null {
  const unit = normalize(dir);
  if (!unit) return null;
  return { point: { ...point }, dir: unit };
}

/** Perpendicular to a line through a point. */
export function perpendicularLine(line: Line, through: Vec): Line {
  return { point: { ...through }, dir: { x: -line.dir.y, y: line.dir.x } };
}

/** Parallel to a line through a point. */
export function parallelLine(line: Line, through: Vec): Line {
  return { point: { ...through }, dir: { ...line.dir } };
}

/** The standard form ax + by = c, with a and b normalised to a unit normal. */
export function standardForm(line: Line): { a: number; b: number; c: number } {
  const a = -line.dir.y;
  const b = line.dir.x;
  return { a, b, c: a * line.point.x + b * line.point.y };
}

/** Slope, or null for a vertical line. */
export function slope(line: Line): number | null {
  if (Math.abs(line.dir.x) < EPS) return null;
  return line.dir.y / line.dir.x;
}

export function pointOnLine(line: Line, t: number): Vec {
  return add(line.point, scale(line.dir, t));
}

/** Parameter of the orthogonal projection of p onto the line. */
export function projectParam(line: Line, p: Vec): number {
  return dot(sub(p, line.point), line.dir);
}

export function projectPointOnLine(line: Line, p: Vec): Vec {
  return pointOnLine(line, projectParam(line, p));
}

export function pointLineDistance(line: Line, p: Vec): number {
  return Math.abs(cross(line.dir, sub(p, line.point)));
}

export function isParallel(a: Line, b: Line, tolerance = GEOM_EPS): boolean {
  return Math.abs(cross(a.dir, b.dir)) <= tolerance;
}

export function isPerpendicular(a: Line, b: Line, tolerance = GEOM_EPS): boolean {
  return Math.abs(dot(a.dir, b.dir)) <= tolerance;
}

/** Unit normal in a consistent orientation. */
export function lineNormal(line: Line): Vec {
  return { x: -line.dir.y, y: line.dir.x };
}

export type LineIntersection =
  | { kind: 'point'; point: Vec }
  | { kind: 'parallel' }
  | { kind: 'coincident' };

/** Intersection of two infinite lines. */
export function intersectLines(a: Line, b: Line): LineIntersection {
  const denominator = cross(a.dir, b.dir);
  if (Math.abs(denominator) <= EPS) {
    if (pointLineDistance(a, b.point) <= GEOM_EPS) return { kind: 'coincident' };
    return { kind: 'parallel' };
  }
  const t = cross(sub(b.point, a.point), b.dir) / denominator;
  return { kind: 'point', point: pointOnLine(a, t) };
}

/** Intersection of a line with a segment, restricted to 0 ≤ t ≤ 1. */
export function intersectLineSegment(line: Line, segment: Segment): Vec | null {
  const segDir = sub(segment.b, segment.a);
  const segLength = length(segDir);
  if (segLength < EPS) {
    return pointLineDistance(line, segment.a) <= GEOM_EPS ? { ...segment.a } : null;
  }
  const unit = scale(segDir, 1 / segLength);
  const result = intersectLines(line, { point: segment.a, dir: unit });
  if (result.kind !== 'point') return null;
  const t = dot(sub(result.point, segment.a), unit);
  if (t < -GEOM_EPS || t > segLength + GEOM_EPS) return null;
  return result.point;
}

/** Intersection of a line with a ray, restricted to t ≥ 0. */
export function intersectLineRay(line: Line, ray: Ray): Vec | null {
  const result = intersectLines(line, { point: ray.origin, dir: ray.dir });
  if (result.kind !== 'point') return null;
  const t = dot(sub(result.point, ray.origin), ray.dir);
  if (t < -GEOM_EPS) return null;
  return result.point;
}

export function segmentIntersection(first: Segment, second: Segment): Vec | null {
  const dir = normalize(sub(second.b, second.a));
  if (!dir) {
    const firstDir = normalize(sub(first.b, first.a));
    if (!firstDir) return null;
    return intersectLineSegment({ point: second.a, dir: firstDir }, first);
  }
  return intersectLineSegment({ point: second.a, dir }, first);
}

export function segmentLength(segment: Segment): number {
  return distance(segment.a, segment.b);
}

export function segmentMidpoint(segment: Segment): Vec {
  return { x: (segment.a.x + segment.b.x) / 2, y: (segment.a.y + segment.b.y) / 2 };
}

/** The perpendicular bisector of a segment, or null for a degenerate segment. */
export function perpendicularBisector(segment: Segment): Line | null {
  const base = lineThrough(segment.a, segment.b);
  if (!base) return null;
  return perpendicularLine(base, segmentMidpoint(segment));
}

export function distancePointSegment(segment: Segment, p: Vec): number {
  const dir = sub(segment.b, segment.a);
  const lenSquared = dot(dir, dir);
  if (lenSquared < EPS) return distance(segment.a, p);
  const t = Math.max(0, Math.min(1, dot(sub(p, segment.a), dir) / lenSquared));
  return distance({ x: segment.a.x + dir.x * t, y: segment.a.y + dir.y * t }, p);
}

/**
 * Clip an infinite line to an axis-aligned rectangle in plane coordinates.
 * Returns null when the line misses the rectangle entirely.
 */
export function clipLineToRect(
  line: Line,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): Segment | null {
  const hits: Vec[] = [];
  const push = (p: Vec) => {
    if (hits.some((existing) => distance(existing, p) < 1e-7)) return;
    hits.push(p);
  };
  if (Math.abs(line.dir.x) > EPS) {
    for (const x of [minX, maxX]) {
      const t = (x - line.point.x) / line.dir.x;
      const y = line.point.y + line.dir.y * t;
      if (y >= minY - 1e-6 && y <= maxY + 1e-6) push({ x, y });
    }
  }
  if (Math.abs(line.dir.y) > EPS) {
    for (const y of [minY, maxY]) {
      const t = (y - line.point.y) / line.dir.y;
      const x = line.point.x + line.dir.x * t;
      if (x >= minX - 1e-6 && x <= maxX + 1e-6) push({ x, y });
    }
  }
  if (hits.length < 2) return null;
  // Keep the two furthest-apart intersections (a corner can be found twice).
  let best: [Vec, Vec] = [hits[0], hits[1]];
  let bestDistance = distance(hits[0], hits[1]);
  for (let i = 0; i < hits.length; i += 1) {
    for (let j = i + 1; j < hits.length; j += 1) {
      const d = distance(hits[i], hits[j]);
      if (d > bestDistance) {
        bestDistance = d;
        best = [hits[i], hits[j]];
      }
    }
  }
  return { a: best[0], b: best[1] };
}

/** A printable equation in the form used by the properties panel. */
export function lineEquation(line: Line, format: (n: number) => string): string {
  const { a, b, c } = standardForm(line);
  const coef = (value: number, variable: string) => {
    if (Math.abs(value) < 1e-9) return '';
    const rounded = format(Math.abs(value));
    const magnitude = rounded === '1' ? '' : rounded;
    return `${value < 0 ? '−' : '+'}${magnitude}${variable}`;
  };
  const xTerm = coef(a, 'x');
  const yTerm = coef(b, 'y');
  const left = `${xTerm}${yTerm}`.replace(/^\+/, '');
  return `${left || '0'} = ${format(c)}`;
}

export function rayDirection(from: Vec, through: Vec): Vec | null {
  return normalize(sub(through, from));
}
