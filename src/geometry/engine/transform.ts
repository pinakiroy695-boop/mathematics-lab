/**
 * Transformations used by the board.
 *
 * Every transformation is a point map, which keeps it exact and lets the same
 * code drive the preview, the stored object and the tests. Reflections and
 * rotations preserve distances; dilation scales them by the factor.
 */

import { Line, perpendicularLine, intersectLines, projectPointOnLine } from './lines';
import { Vec, add, rotate, scale as scaleVec, sub } from './vec';

export type TransformationKind = 'translate' | 'rotate' | 'reflect' | 'dilate';

export interface TranslateSpec {
  kind: 'translate';
  dx: number;
  dy: number;
}

export interface RotateSpec {
  kind: 'rotate';
  centre: Vec;
  /** Radians, anticlockwise. */
  angle: number;
}

export interface ReflectSpec {
  kind: 'reflect';
  /** Reflection line. */
  line: Line;
  /** How the line was chosen, for the label in the UI. */
  mode: 'x-axis' | 'y-axis' | 'line';
}

export interface DilateSpec {
  kind: 'dilate';
  centre: Vec;
  factor: number;
}

export type TransformationSpec = TranslateSpec | RotateSpec | ReflectSpec | DilateSpec;

export function translatePoint(point: Vec, dx: number, dy: number): Vec {
  return { x: point.x + dx, y: point.y + dy };
}

export function rotatePoint(point: Vec, centre: Vec, angle: number): Vec {
  return add(centre, rotate(sub(point, centre), angle));
}

/** Orthogonal reflection of a point across a line. */
export function reflectPoint(point: Vec, line: Line): Vec {
  const foot = projectPointOnLine(line, point);
  return { x: 2 * foot.x - point.x, y: 2 * foot.y - point.y };
}

export function dilatePoint(point: Vec, centre: Vec, factor: number): Vec {
  return add(centre, scaleVec(sub(point, centre), factor));
}

export function applyTransformation(point: Vec, spec: TransformationSpec): Vec {
  switch (spec.kind) {
    case 'translate':
      return translatePoint(point, spec.dx, spec.dy);
    case 'rotate':
      return rotatePoint(point, spec.centre, spec.angle);
    case 'reflect':
      return reflectPoint(point, spec.line);
    case 'dilate':
      return dilatePoint(point, spec.centre, spec.factor);
    default:
      return point;
  }
}

/** The inverse map, used to keep constraints when a transformed figure is edited. */
export function invertTransformation(point: Vec, spec: TransformationSpec): Vec {
  switch (spec.kind) {
    case 'translate':
      return translatePoint(point, -spec.dx, -spec.dy);
    case 'rotate':
      return rotatePoint(point, spec.centre, -spec.angle);
    case 'reflect':
      return reflectPoint(point, spec.line);
    case 'dilate':
      return spec.factor === 0 ? point : dilatePoint(point, spec.centre, 1 / spec.factor);
    default:
      return point;
  }
}

export function describeTransformation(spec: TransformationSpec, formatAngle: (rad: number) => string): string {
  switch (spec.kind) {
    case 'translate':
      return `Translation by (${spec.dx}, ${spec.dy})`;
    case 'rotate':
      return `Rotation of ${formatAngle(spec.angle)} about (${spec.centre.x}, ${spec.centre.y})`;
    case 'reflect':
      return spec.mode === 'x-axis'
        ? 'Reflection across the x-axis'
        : spec.mode === 'y-axis'
          ? 'Reflection across the y-axis'
          : 'Reflection across a line';
    case 'dilate':
      return `Dilation of scale factor ${spec.factor} about (${spec.centre.x}, ${spec.centre.y})`;
    default:
      return 'Transformation';
  }
}

/** The reflected image of a line across another line. */
export function reflectLine(line: Line, mirror: Line): Line {
  const first = reflectPoint(line.point, mirror);
  const second = reflectPoint(add(line.point, line.dir), mirror);
  const direction = sub(second, first);
  return { point: first, dir: { x: direction.x, y: direction.y } };
}

/** The image of a line under a rotation or dilation. */
export function transformLine(line: Line, spec: TransformationSpec): Line {
  if (spec.kind === 'reflect') return reflectLine(line, spec.line);
  const first = applyTransformation(line.point, spec);
  const second = applyTransformation(add(line.point, line.dir), spec);
  const direction = sub(second, first);
  const lengthValue = Math.hypot(direction.x, direction.y) || 1;
  return { point: first, dir: { x: direction.x / lengthValue, y: direction.y / lengthValue } };
}

/** Distance from a point to the transformation's mirror, for UI feedback. */
export function distanceToMirror(point: Vec, spec: TransformationSpec): number {
  if (spec.kind !== 'reflect') return 0;
  const foot = projectPointOnLine(spec.line, point);
  return Math.hypot(point.x - foot.x, point.y - foot.y);
}

/** A perpendicular construction used by the "reflect across this line" tool. */
export function mirrorThroughPoint(line: Line, through: Vec): Line {
  return perpendicularLine(line, through);
}

/** Intersection of a reflection axis with a transverse line, if any. */
export function mirrorCrossing(line: Line, mirror: Line): Vec | null {
  const result = intersectLines(line, mirror);
  return result.kind === 'point' ? result.point : null;
}
