/**
 * Angle measurement and construction.
 *
 * Angles are stored internally in radians in [0, 2π); the UI chooses degrees or
 * radians for display. Nothing here rounds: formatting is a separate step so
 * that dependent constructions keep full precision.
 */

import { GEOM_EPS, Vec, add, cross, distance, dot, normalize, scale, sub } from './vec';
import { Line } from './lines';

export const TAU = Math.PI * 2;

export function normalizeAngle(angle: number): number {
  const wrapped = angle % TAU;
  return wrapped < 0 ? wrapped + TAU : wrapped;
}

export function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

export function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** The smaller angle ∠ABC in [0, π]; zero when a ray is degenerate. */
export function angleAt(vertex: Vec, a: Vec, b: Vec): number {
  const first = normalize(sub(a, vertex));
  const second = normalize(sub(b, vertex));
  if (!first || !second) return 0;
  const cos = Math.max(-1, Math.min(1, dot(first, second)));
  return Math.acos(cos);
}

/** The oriented angle from ray BA to ray BC, in [0, 2π). */
export function orientedAngleAt(vertex: Vec, a: Vec, b: Vec): number {
  const first = normalize(sub(a, vertex));
  const second = normalize(sub(b, vertex));
  if (!first || !second) return 0;
  return normalizeAngle(Math.atan2(cross(first, second), dot(first, second)));
}

export type AngleType = 'zero' | 'acute' | 'right' | 'obtuse' | 'straight' | 'reflex' | 'full';

export function classifyAngle(radians: number): AngleType {
  const value = normalizeAngle(radians);
  if (value <= GEOM_EPS) return 'zero';
  if (Math.abs(value - Math.PI / 2) <= 1e-7) return 'right';
  if (value < Math.PI / 2) return 'acute';
  if (Math.abs(value - Math.PI) <= 1e-7) return 'straight';
  if (value < Math.PI) return 'obtuse';
  if (value >= TAU - 1e-7) return 'full';
  return 'reflex';
}

export const ANGLE_TYPE_LABEL: Record<AngleType, string> = {
  zero: 'Zero angle',
  acute: 'Acute angle',
  right: 'Right angle',
  obtuse: 'Obtuse angle',
  straight: 'Straight angle',
  reflex: 'Reflex angle',
  full: 'Full turn',
};

/** Unit direction along the internal bisector of ∠ABC. */
export function angleBisectorDirection(vertex: Vec, a: Vec, b: Vec): Vec | null {
  const first = normalize(sub(a, vertex));
  const second = normalize(sub(b, vertex));
  if (!first || !second) return null;
  return normalize(add(first, second));
}

/** The internal bisector line of ∠ABC. */
export function angleBisectorLine(vertex: Vec, a: Vec, b: Vec): Line | null {
  const dir = angleBisectorDirection(vertex, a, b);
  if (!dir) return null;
  return { point: { ...vertex }, dir };
}

/** A point on the internal bisector at a given distance from the vertex. */
export function angleBisectorPoint(vertex: Vec, a: Vec, b: Vec, distanceFromVertex: number): Vec | null {
  const dir = angleBisectorDirection(vertex, a, b);
  if (!dir) return null;
  return add(vertex, scale(dir, distanceFromVertex));
}

/** Rotate a direction by a fixed angle to construct a specified angle. */
export function directionAtAngle(vertex: Vec, from: Vec, radians: number): Vec | null {
  const base = normalize(sub(from, vertex));
  if (!base) return null;
  return {
    x: base.x * Math.cos(radians) - base.y * Math.sin(radians),
    y: base.x * Math.sin(radians) + base.y * Math.cos(radians),
  };
}

/** The angle between two lines, always in [0, π/2]. */
export function lineAngle(first: Line, second: Line): number {
  const cos = Math.abs(dot(first.dir, second.dir));
  return Math.acos(Math.min(1, Math.max(0, cos)));
}

/** Interior angles of a polygon, in vertex order. */
export function interiorAngles(vertices: Vec[]): number[] {
  const count = vertices.length;
  if (count < 3) return [];
  const angles: number[] = [];
  let orientation = 0;
  for (let index = 0; index < count; index += 1) {
    const previous = vertices[(index - 1 + count) % count];
    const current = vertices[index];
    const next = vertices[(index + 1) % count];
    orientation += cross(sub(current, previous), sub(next, current));
  }
  const sign = orientation >= 0 ? 1 : -1;
  for (let index = 0; index < count; index += 1) {
    const previous = vertices[(index - 1 + count) % count];
    const current = vertices[index];
    const next = vertices[(index + 1) % count];
    const first = normalize(sub(previous, current));
    const second = normalize(sub(next, current));
    if (!first || !second) {
      angles.push(0);
      continue;
    }
    // Interior side: from the forward edge (next) to the backward edge
    // (previous), so the measured angle is the one inside the polygon rather
    // than its reflex complement.
    let value = Math.atan2(cross(second, first) * sign, dot(first, second));
    if (value < 0) value += TAU;
    angles.push(value);
  }
  return angles;
}

export function polygonAngleSum(sides: number): number {
  return (sides - 2) * Math.PI;
}

/** Regular polygon interior angle. */
export function regularInteriorAngle(sides: number): number {
  return ((sides - 2) * Math.PI) / sides;
}

/** Distance from a point to the angle's vertex, used to place the arc label. */
export function angleLabelRadius(vertex: Vec, a: Vec, b: Vec, preferred: number): number {
  const reach = Math.min(distance(vertex, a), distance(vertex, b));
  return Math.max(12, Math.min(preferred, reach * 0.45));
}
