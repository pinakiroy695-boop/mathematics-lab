/**
 * Polygon measurement and construction helpers.
 *
 * Area uses the shoelace formula on the signed polygon, so the result is the
 * true area for convex or concave simple polygons; a self-intersecting polygon
 * reports the signed sum, which the UI labels honestly.
 */

import { GEOM_EPS, Vec, add, cross, distance, dot, normalize, rotate, scale, sub } from './vec';
import { Segment, segmentIntersection } from './lines';

export function signedArea(vertices: Vec[]): number {
  if (vertices.length < 3) return 0;
  let sum = 0;
  for (let index = 0; index < vertices.length; index += 1) {
    const current = vertices[index];
    const next = vertices[(index + 1) % vertices.length];
    sum += current.x * next.y - next.x * current.y;
  }
  return sum / 2;
}

export function area(vertices: Vec[]): number {
  return Math.abs(signedArea(vertices));
}

export function perimeter(vertices: Vec[], closed = true): number {
  if (vertices.length < 2) return 0;
  let total = 0;
  const limit = closed ? vertices.length : vertices.length - 1;
  for (let index = 0; index < limit; index += 1) {
    total += distance(vertices[index], vertices[(index + 1) % vertices.length]);
  }
  return total;
}

export function sideLengths(vertices: Vec[]): number[] {
  return vertices.map((point, index) => distance(point, vertices[(index + 1) % vertices.length]));
}

/** Area centroid; falls back to the mean of the vertices for degenerate input. */
export function centroid(vertices: Vec[]): Vec {
  const signed = signedArea(vertices);
  if (Math.abs(signed) < GEOM_EPS) {
    const total = vertices.reduce((acc, point) => add(acc, point), { x: 0, y: 0 });
    return { x: total.x / vertices.length, y: total.y / vertices.length };
  }
  let cx = 0;
  let cy = 0;
  for (let index = 0; index < vertices.length; index += 1) {
    const current = vertices[index];
    const next = vertices[(index + 1) % vertices.length];
    const factor = current.x * next.y - next.x * current.y;
    cx += (current.x + next.x) * factor;
    cy += (current.y + next.y) * factor;
  }
  return { x: cx / (6 * signed), y: cy / (6 * signed) };
}

export function isConvex(vertices: Vec[]): boolean {
  if (vertices.length < 3) return false;
  let sign = 0;
  for (let index = 0; index < vertices.length; index += 1) {
    const a = vertices[index];
    const b = vertices[(index + 1) % vertices.length];
    const c = vertices[(index + 2) % vertices.length];
    const turn = cross(sub(b, a), sub(c, b));
    if (Math.abs(turn) < GEOM_EPS) continue;
    if (sign === 0) sign = Math.sign(turn);
    else if (Math.sign(turn) !== sign) return false;
  }
  return true;
}

/** Diagonals of a polygon, returned as index pairs. */
export function diagonals(count: number): Array<[number, number]> {
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < count; i += 1) {
    for (let j = i + 1; j < count; j += 1) {
      const adjacent = j === i + 1 || (i === 0 && j === count - 1);
      if (!adjacent) pairs.push([i, j]);
    }
  }
  return pairs;
}

export function isSelfIntersecting(vertices: Vec[]): boolean {
  const count = vertices.length;
  if (count < 4) return false;
  const edges: Segment[] = vertices.map((point, index) => ({
    a: point,
    b: vertices[(index + 1) % count],
  }));
  for (let i = 0; i < edges.length; i += 1) {
    for (let j = i + 1; j < edges.length; j += 1) {
      const adjacent = j === i + 1 || (i === 0 && j === edges.length - 1);
      if (adjacent) continue;
      if (segmentIntersection(edges[i], edges[j])) return true;
    }
  }
  return false;
}

export function pointInPolygon(vertices: Vec[], point: Vec): boolean {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i, i += 1) {
    const a = vertices[i];
    const b = vertices[j];
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y || Number.EPSILON) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/* --------------------------------- builders -------------------------------- */

/** Axis-aligned rectangle from two opposite corners. */
export function rectangleCorners(a: Vec, b: Vec): Vec[] {
  return [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }];
}

/** Square built on the segment AB, on the anticlockwise side. */
export function squareFromSide(a: Vec, b: Vec): Vec[] {
  const side = sub(b, a);
  const normal = { x: -side.y, y: side.x };
  return [a, b, add(b, normal), add(a, normal)];
}

/** Regular polygon from a centre, one vertex, and a side count. */
export function regularPolygon(centre: Vec, vertex: Vec, sides: number): Vec[] {
  const count = Math.max(3, Math.min(120, Math.round(sides)));
  const points: Vec[] = [];
  for (let index = 0; index < count; index += 1) {
    points.push(add(centre, rotate(sub(vertex, centre), (index * 2 * Math.PI) / count)));
  }
  return points;
}

/** Parallelogram ABCD given three consecutive vertices A, B, C. */
export function parallelogram(a: Vec, b: Vec, c: Vec): Vec[] {
  return [a, b, c, add(sub(a, b), c)];
}

/** Rhombus on diagonal AC with a chosen half-diagonal length. */
export function rhombusFromDiagonal(a: Vec, c: Vec, halfHeight: number): Vec[] | null {
  const centre = { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 };
  const dir = normalize(sub(c, a));
  if (!dir) return null;
  const normal = { x: -dir.y, y: dir.x };
  const offset = scale(normal, Math.max(halfHeight, 1e-3));
  return [a, add(centre, offset), c, sub(centre, offset)];
}

/** Kite with the axis of symmetry from A to C. */
export function kiteFromAxis(a: Vec, c: Vec, halfWidth: number, along = 0.55): Vec[] | null {
  const dir = normalize(sub(c, a));
  if (!dir) return null;
  const normal = { x: -dir.y, y: dir.x };
  const centre = add(a, scale(sub(c, a), Math.max(0.05, Math.min(0.95, along))));
  const offset = scale(normal, Math.max(halfWidth, 1e-3));
  return [a, add(centre, offset), c, sub(centre, offset)];
}

/** Right-angled triangle on AB with the right angle at A and height h. */
export function rightTriangle(a: Vec, b: Vec, height: number): Vec[] {
  const dir = normalize(sub(b, a));
  if (!dir) return [a, b, b];
  return [a, b, add(a, scale({ x: -dir.y, y: dir.x }, height))];
}

/** Isosceles triangle on base AB with apex height h. */
export function isoscelesTriangle(a: Vec, b: Vec, height: number): Vec[] {
  const base = sub(b, a);
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const normal = normalize({ x: -base.y, y: base.x }) ?? { x: 0, y: 1 };
  return [a, b, add(mid, scale(normal, height))];
}

/** Length of the longest side, used for the triangle inequality message. */
export function longestSide(vertices: Vec[]): number {
  return Math.max(...sideLengths(vertices));
}

/** True when three points form a non-degenerate triangle. */
export function isNonDegenerateTriangle(a: Vec, b: Vec, c: Vec): boolean {
  return Math.abs(cross(sub(b, a), sub(c, a))) > 1e-6;
}

/** Interior diagonal lengths of a polygon. */
export function diagonalLengths(vertices: Vec[]): number[] {
  return diagonals(vertices.length).map(([i, j]) => distance(vertices[i], vertices[j]));
}

/** Dot-product test used by the quadrilateral explorer. */
export function angleBetweenEdges(previous: Vec, vertex: Vec, next: Vec): number {
  const first = normalize(sub(previous, vertex));
  const second = normalize(sub(next, vertex));
  if (!first || !second) return 0;
  return Math.acos(Math.min(1, Math.max(-1, dot(first, second))));
}
