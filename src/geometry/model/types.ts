/**
 * The geometry document model.
 *
 * Objects are stored as *definitions*, never as drawings: a circle that depends
 * on a centre and a point on its circumference stores those two ids, so moving
 * either parent recomputes the circle. Every definition is JSON-serialisable,
 * which is what makes save, reopen and share links restore editable state.
 */

import { TransformationSpec } from '../engine/transform';
import { Vec } from '../engine/vec';

export type ObjectKind =
  | 'point'
  | 'line'
  | 'segment'
  | 'ray'
  | 'vector'
  | 'circle'
  | 'arc'
  | 'angle'
  | 'polygon'
  | 'measure'
  | 'text';

export type PaletteId = 'ink' | 'graphite' | 'slate' | 'steel' | 'accent' | 'muted';

export interface ObjectStyle {
  color: PaletteId;
  lineWidth: number;
  dashed: boolean;
  fill: number;
  pointSize: number;
  showLabel: boolean;
}

export interface BaseObject {
  id: string;
  kind: ObjectKind;
  label: string;
  visible: boolean;
  locked: boolean;
  groupId: string | null;
  style: ObjectStyle;
  /** Creation order; the construction history uses it. */
  order: number;
}

/* ---------------------------------- points --------------------------------- */

export type TriangleCentreKind = 'centroid' | 'circumcentre' | 'orthocentre' | 'incentre';

export type PointDef =
  | { type: 'free'; x: number; y: number }
  | { type: 'midpoint'; a: string; b: string }
  /** A triangle centre derived from three vertices, so it follows them. */
  | { type: 'triangleCentre'; a: string; b: string; c: string; centre: TriangleCentreKind }
  /** A point constrained to a line, segment, ray or circle. `param` is the line
   *  parameter in plane units, or the angle in radians for a circle. */
  | { type: 'on'; object: string; param: number }
  | { type: 'intersection'; first: string; second: string; index: number }
  | { type: 'centre'; object: string }
  | { type: 'image'; source: string; transform: TransformationSpec };

export interface PointObject extends BaseObject {
  kind: 'point';
  def: PointDef;
  /** Free points can be dragged; dependent points cannot. */
  fixed: boolean;
}

/* ------------------------------ linear objects ----------------------------- */

export type LinearDef =
  | { type: 'twoPoints'; a: string; b: string }
  /** An infinite line through a point, parallel to another linear object. */
  | { type: 'parallel'; through: string; line: string }
  /** An infinite line through a point, perpendicular to another linear object. */
  | { type: 'perpendicular'; through: string; line: string }
  | { type: 'perpendicularBisector'; a: string; b: string }
  | { type: 'angleBisector'; vertex: string; a: string; b: string }
  /** Constructed lines of a triangle, all derived from its three vertices. */
  | { type: 'altitude'; a: string; b: string; c: string }
  | { type: 'median'; a: string; b: string; c: string }
  | { type: 'triangleBisector'; a: string; b: string; c: string }
  /** A ray through `vertex` turned by `angle` radians from the ray to `through`. */
  | { type: 'rotated'; vertex: string; through: string; angle: number }
  | { type: 'image'; source: string; transform: TransformationSpec };

export interface LinearObject extends BaseObject {
  kind: 'line' | 'segment' | 'ray' | 'vector';
  def: LinearDef;
}

/* --------------------------------- circles --------------------------------- */

export type CircleDef =
  | { type: 'centrePoint'; centre: string; through: string }
  | { type: 'centreRadius'; centre: string; radius: number }
  /** Compass: centre, plus two points whose separation is the transferred radius. */
  | { type: 'compass'; centre: string; from: string; to: string }
  | { type: 'threePoints'; a: string; b: string; c: string }
  /** Circumcircle or incircle of a triangle, derived from its vertices. */
  | { type: 'triangleCircle'; a: string; b: string; c: string; circle: 'circumcircle' | 'incircle' }
  | { type: 'image'; source: string; transform: TransformationSpec };

export interface CircleObject extends BaseObject {
  kind: 'circle';
  def: CircleDef;
}

export type ArcDef =
  | { type: 'threePoints'; a: string; b: string; c: string }
  | { type: 'centrePoints'; centre: string; from: string; to: string }
  /** Compass: a centre, a point setting the width, and the angle swept from
   *  that width direction. A positive sweep runs anticlockwise. */
  | { type: 'compass'; centre: string; through: string; sweep: number }
  | { type: 'image'; source: string; transform: TransformationSpec };

export interface ArcObject extends BaseObject {
  kind: 'arc';
  def: ArcDef;
}

/* --------------------------------- angles ---------------------------------- */

export interface AngleObject extends BaseObject {
  kind: 'angle';
  def: { type: 'threePoints'; a: string; vertex: string; b: string; reflex: boolean };
}

/* -------------------------------- polygons --------------------------------- */

export type PolygonDef =
  | { type: 'vertices'; points: string[] }
  | { type: 'regular'; centre: string; vertex: string; sides: number }
  /** Rectangle on the side AB; the third point fixes the other side, so it is
   *  not forced to be axis-aligned. Boards saved before `c` existed fall back
   *  to the axis-aligned opposite-corner form. */
  | { type: 'rectangle'; a: string; b: string; c?: string }
  /** Square on the side AB, kept square when either end moves. */
  | { type: 'square'; a: string; b: string }
  | { type: 'image'; source: string; transform: TransformationSpec };

export interface PolygonObject extends BaseObject {
  kind: 'polygon';
  def: PolygonDef;
}

/* ------------------------- measurements and labels ------------------------- */

export type MeasureDef =
  | { type: 'distance'; a: string; b: string }
  | { type: 'length'; object: string }
  | { type: 'slope'; object: string }
  | { type: 'angle'; object: string }
  | { type: 'area'; object: string }
  | { type: 'perimeter'; object: string }
  | { type: 'radius'; object: string }
  | { type: 'circumference'; object: string };

export interface MeasureObject extends BaseObject {
  kind: 'measure';
  def: MeasureDef;
}

export interface TextObject extends BaseObject {
  kind: 'text';
  def: { x: number; y: number; text: string };
}

export type GeometryObject =
  | PointObject
  | LinearObject
  | CircleObject
  | ArcObject
  | AngleObject
  | PolygonObject
  | MeasureObject
  | TextObject;

/* -------------------------------- constraints ------------------------------ */

export type Constraint =
  | { id: string; kind: 'fixedLength'; segment: string; length: number }
  | { id: string; kind: 'equalLength'; first: string; second: string }
  | { id: string; kind: 'parallel'; first: string; second: string }
  | { id: string; kind: 'perpendicular'; first: string; second: string }
  | { id: string; kind: 'equalAngle'; first: string; second: string }
  | { id: string; kind: 'fixedRadius'; circle: string; radius: number }
  | { id: string; kind: 'pointOn'; point: string; object: string }
  | { id: string; kind: 'fixedPoint'; point: string };

/** A constraint before an id is allocated, distributed over the union members. */
export type ConstraintDraft = {
  [K in Constraint['kind']]: Omit<Extract<Constraint, { kind: K }>, 'id'>;
}[Constraint['kind']];

export const CONSTRAINT_LABEL: Record<Constraint['kind'], string> = {
  fixedLength: 'Fixed length',
  equalLength: 'Equal lengths',
  parallel: 'Parallel',
  perpendicular: 'Perpendicular',
  equalAngle: 'Equal angles',
  fixedRadius: 'Fixed radius',
  pointOn: 'Point on object',
  fixedPoint: 'Fixed point',
};

/* --------------------------------- settings -------------------------------- */

export type AngleMode = 'deg' | 'rad';

export interface BoardSettings {
  showGrid: boolean;
  showAxes: boolean;
  showOrigin: boolean;
  gridSize: number;
  snapToGrid: boolean;
  snapToPoints: boolean;
  showLabels: boolean;
  precision: 0 | 1 | 2 | 3 | 4 | 5;
  angleMode: AngleMode;
  preferExact: boolean;
  trace: boolean;
}

export interface BoardViewport {
  /** Plane coordinate at the centre of the canvas. */
  centre: Vec;
  /** Pixels per plane unit. */
  scale: number;
}

export const DEFAULT_STYLE: ObjectStyle = {
  color: 'ink',
  lineWidth: 1.6,
  dashed: false,
  fill: 0.12,
  pointSize: 4.5,
  showLabel: true,
};

export const DEFAULT_SETTINGS: BoardSettings = {
  showGrid: true,
  showAxes: true,
  showOrigin: true,
  gridSize: 1,
  snapToGrid: false,
  snapToPoints: true,
  showLabels: true,
  precision: 2,
  angleMode: 'deg',
  preferExact: true,
  trace: false,
};

export const DEFAULT_VIEWPORT: BoardViewport = { centre: { x: 0, y: 0 }, scale: 56 };

export interface GeometryDocument {
  version: 3;
  title: string;
  objects: GeometryObject[];
  constraints: Constraint[];
  settings: BoardSettings;
  viewport: BoardViewport;
}

/* --------------------------------- history --------------------------------- */

/** A construction log entry, kept separately from the undo stack. */
export interface HistoryEntry {
  id: string;
  at: number;
  text: string;
  objectIds: string[];
}

export interface BoardSnapshot {
  doc: GeometryDocument;
  history: HistoryEntry[];
  labelCounters: Record<string, number>;
}

export type GeometryTool =
  | 'select'
  | 'move'
  | 'point'
  | 'intersection'
  | 'line'
  | 'segment'
  | 'ray'
  | 'vector'
  | 'circle'
  | 'circleThree'
  | 'compass'
  | 'arc'
  | 'perpendicular'
  | 'parallel'
  | 'angle'
  | 'polygon'
  | 'triangle'
  | 'rectangle'
  | 'square'
  | 'regular'
  | 'midpoint'
  | 'perpendicularBisector'
  | 'angleBisector'
  | 'locus'
  | 'text'
  | 'trace';

/** Objects that host points on themselves. */
export function canHostPoint(object: GeometryObject): boolean {
  return (
    object.kind === 'line' ||
    object.kind === 'segment' ||
    object.kind === 'ray' ||
    object.kind === 'circle' ||
    object.kind === 'arc' ||
    object.kind === 'polygon'
  );
}

/** Linear objects participate in intersections and parallel/perpendicular tests. */
export function isLinear(object: GeometryObject): object is LinearObject {
  return object.kind === 'line' || object.kind === 'segment' || object.kind === 'ray' || object.kind === 'vector';
}

export function isCircular(object: GeometryObject): object is CircleObject | ArcObject {
  return object.kind === 'circle' || object.kind === 'arc';
}

