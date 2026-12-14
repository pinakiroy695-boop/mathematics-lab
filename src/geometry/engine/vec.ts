/**
 * Two-dimensional vector arithmetic for the geometry board.
 *
 * Every geometric predicate in the board is built from these helpers, so the
 * tolerance lives in exactly one place. Coordinates are unitless plane
 * coordinates; the renderer maps them to pixels.
 */

export interface Vec {
  x: number;
  y: number;
}

/** Absolute tolerance for coordinates measured in plane units. */
export const EPS = 1e-9;
/**
 * Geometric predicates work on measured quantities (lengths, angles), where
 * accumulated floating point error is larger than for a single coordinate.
 */
export const GEOM_EPS = 1e-7;

export function vec(x: number, y: number): Vec {
  return { x, y };
}

export function add(a: Vec, b: Vec): Vec {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec, b: Vec): Vec {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(a: Vec, k: number): Vec {
  return { x: a.x * k, y: a.y * k };
}

export function dot(a: Vec, b: Vec): number {
  return a.x * b.x + a.y * b.y;
}

/** The scalar 2D cross product: positive when b is anticlockwise from a. */
export function cross(a: Vec, b: Vec): number {
  return a.x * b.y - a.y * b.x;
}

export function length(a: Vec): number {
  return Math.hypot(a.x, a.y);
}

export function distance(a: Vec, b: Vec): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function distanceSquared(a: Vec, b: Vec): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/** Unit vector, or null when the input has no direction. */
export function normalize(a: Vec): Vec | null {
  const len = length(a);
  if (!Number.isFinite(len) || len < EPS) return null;
  return { x: a.x / len, y: a.y / len };
}

export function midpoint(a: Vec, b: Vec): Vec {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function lerp(a: Vec, b: Vec, t: number): Vec {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Rotate anticlockwise about the origin. */
export function rotate(a: Vec, angle: number): Vec {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: a.x * cos - a.y * sin, y: a.x * sin + a.y * cos };
}

/** Rotate about an arbitrary centre. */
export function rotateAbout(a: Vec, centre: Vec, angle: number): Vec {
  return add(centre, rotate(sub(a, centre), angle));
}

/** The left-hand normal (anticlockwise quarter turn). */
export function normal(a: Vec): Vec {
  return { x: -a.y, y: a.x };
}

export function almostEqual(a: number, b: number, tolerance = GEOM_EPS): boolean {
  return Math.abs(a - b) <= tolerance;
}

export function samePoint(a: Vec, b: Vec, tolerance = GEOM_EPS): boolean {
  return distance(a, b) <= tolerance;
}

export function isFiniteVec(a: Vec | null | undefined): a is Vec {
  return Boolean(a) && Number.isFinite(a!.x) && Number.isFinite(a!.y);
}

/** Round a coordinate for display so that 1.9999999999 reads as 2. */
export function clean(value: number, decimals = 10): number {
  if (!Number.isFinite(value)) return value;
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}
