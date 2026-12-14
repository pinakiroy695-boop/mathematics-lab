/**
 * Circle geometry: construction from a centre and radius or from three points,
 * line/circle and circle/circle intersection, and arc sampling.
 */

import { Line, pointLineDistance, projectPointOnLine } from './lines';
import { EPS, GEOM_EPS, Vec, distance, dot, sub } from './vec';

export interface Circle {
  centre: Vec;
  radius: number;
}

export function circle(centre: Vec, radius: number): Circle | null {
  if (!Number.isFinite(radius) || radius <= EPS) return null;
  return { centre: { ...centre }, radius };
}

export function circleFromCentrePoint(centre: Vec, through: Vec): Circle | null {
  return circle(centre, distance(centre, through));
}

/** Circle through three points; null when they are collinear or repeated. */
export function circleFromThreePoints(a: Vec, b: Vec, c: Vec): Circle | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < 1e-12) return null;
  const aSq = a.x * a.x + a.y * a.y;
  const bSq = b.x * b.x + b.y * b.y;
  const cSq = c.x * c.x + c.y * c.y;
  const ux = (aSq * (b.y - c.y) + bSq * (c.y - a.y) + cSq * (a.y - b.y)) / d;
  const uy = (aSq * (c.x - b.x) + bSq * (a.x - c.x) + cSq * (b.x - a.x)) / d;
  const centre = { x: ux, y: uy };
  return circle(centre, distance(centre, a));
}

export function circumference(radius: number): number {
  return 2 * Math.PI * radius;
}

export function circleArea(radius: number): number {
  return Math.PI * radius * radius;
}

/** Points where a line crosses a circle (0, 1 tangent, or 2 points). */
export function intersectLineCircle(line: Line, circleValue: Circle): Vec[] {
  const foot = projectPointOnLine(line, circleValue.centre);
  const gap = pointLineDistance(line, circleValue.centre);
  if (gap > circleValue.radius + GEOM_EPS) return [];
  const half = Math.sqrt(Math.max(0, circleValue.radius * circleValue.radius - gap * gap));
  if (half <= GEOM_EPS) return [foot];
  return [
    { x: foot.x - line.dir.x * half, y: foot.y - line.dir.y * half },
    { x: foot.x + line.dir.x * half, y: foot.y + line.dir.y * half },
  ];
}

/** Points where two circles cross. */
export function intersectCircles(a: Circle, b: Circle): Vec[] {
  const d = distance(a.centre, b.centre);
  if (d < EPS) return []; // concentric: no isolated intersections
  if (d > a.radius + b.radius + GEOM_EPS) return [];
  if (d < Math.abs(a.radius - b.radius) - GEOM_EPS) return [];
  const along = (a.radius * a.radius - b.radius * b.radius + d * d) / (2 * d);
  const heightSquared = a.radius * a.radius - along * along;
  const unit = { x: (b.centre.x - a.centre.x) / d, y: (b.centre.y - a.centre.y) / d };
  const base = { x: a.centre.x + unit.x * along, y: a.centre.y + unit.y * along };
  if (heightSquared <= GEOM_EPS * GEOM_EPS) return [base];
  const height = Math.sqrt(heightSquared);
  const normal = { x: -unit.y, y: unit.x };
  return [
    { x: base.x + normal.x * height, y: base.y + normal.y * height },
    { x: base.x - normal.x * height, y: base.y - normal.y * height },
  ];
}

export function pointOnCircle(value: Circle, angle: number): Vec {
  return {
    x: value.centre.x + value.radius * Math.cos(angle),
    y: value.centre.y + value.radius * Math.sin(angle),
  };
}

/** Angle of a point as seen from the circle centre, in [0, 2π). */
export function angleOnCircle(value: Circle, point: Vec): number {
  const angle = Math.atan2(point.y - value.centre.y, point.x - value.centre.x);
  return angle < 0 ? angle + Math.PI * 2 : angle;
}

export function clampToCircle(value: Circle, point: Vec): Vec {
  const offset = sub(point, value.centre);
  const len = Math.hypot(offset.x, offset.y);
  if (len < EPS) return { x: value.centre.x + value.radius, y: value.centre.y };
  return {
    x: value.centre.x + (offset.x / len) * value.radius,
    y: value.centre.y + (offset.y / len) * value.radius,
  };
}

/** Is a point inside or on the circle, within tolerance? */
export function pointInCircle(value: Circle, point: Vec): boolean {
  return distance(value.centre, point) <= value.radius + GEOM_EPS;
}

export function circleContainsAngle(start: number, sweep: number, angle: number): boolean {
  const normalise = (value: number) => ((value % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const s = normalise(start);
  const span = normalise(sweep);
  const a = normalise(angle);
  if (span >= Math.PI * 2 - EPS) return true;
  const delta = normalise(a - s);
  return delta <= span + EPS;
}

/**
 * Sample an arc between two angles. The sweep may be positive (anticlockwise)
 * or negative (clockwise); semicircles are exact, not approximated.
 */
export function sampleArc(
  value: Circle,
  startAngle: number,
  sweep: number,
  maxSegments = 180,
): Vec[] {
  const magnitude = Math.abs(sweep);
  const segments = Math.max(2, Math.min(maxSegments, Math.ceil((magnitude / (Math.PI * 2)) * 240)));
  const points: Vec[] = [];
  for (let index = 0; index <= segments; index += 1) {
    points.push(pointOnCircle(value, startAngle + (sweep * index) / segments));
  }
  return points;
}

/** Central angle between two points on a circle, measured anticlockwise. */
export function centralAngle(value: Circle, from: Vec, to: Vec): number {
  const start = angleOnCircle(value, from);
  const end = angleOnCircle(value, to);
  const sweep = end - start;
  return sweep < 0 ? sweep + Math.PI * 2 : sweep;
}

/** The two tangent points from an external point, empty when inside. */
export function tangentPoints(value: Circle, point: Vec): Vec[] {
  const d = distance(value.centre, point);
  if (d < value.radius - GEOM_EPS) return [];
  if (Math.abs(d - value.radius) <= GEOM_EPS) return [{ ...point }];
  const a = (value.radius * value.radius) / d;
  const h = Math.sqrt(Math.max(0, value.radius * value.radius - a * a));
  const unit = { x: (point.x - value.centre.x) / d, y: (point.y - value.centre.y) / d };
  const base = { x: value.centre.x + unit.x * a, y: value.centre.y + unit.y * a };
  return [
    { x: base.x - unit.y * h, y: base.y + unit.x * h },
    { x: base.x + unit.y * h, y: base.y - unit.x * h },
  ];
}

/** Dot product helper kept local so circle maths never imports from lines. */
export function chordLength(value: Circle, from: Vec, to: Vec): number {
  const angle = centralAngle(value, from, to);
  return 2 * value.radius * Math.sin(angle / 2);
}

export function unitOffset(from: Vec, to: Vec): Vec {
  const offset = sub(to, from);
  const len = Math.hypot(offset.x, offset.y);
  if (len < EPS) return { x: 0, y: 0 };
  return { x: offset.x / len, y: offset.y / len };
}

export function isRightAngleAt(a: Vec, vertex: Vec, b: Vec): boolean {
  return Math.abs(dot(sub(a, vertex), sub(b, vertex))) <= GEOM_EPS * Math.max(1, distance(a, vertex) * distance(b, vertex));
}
