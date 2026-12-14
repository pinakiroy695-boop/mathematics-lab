/**
 * Geometry evaluation.
 *
 * The evaluator turns definitions into concrete coordinates, lines, circles and
 * measurements. It memoises each object, detects dependency cycles instead of
 * recursing forever, and records a readable reason for any object that cannot
 * be constructed (parallel lines, collinear circles, missing parents).
 */

import { angleAt, orientedAngleAt, normalizeAngle } from '../engine/angles';
import { triangleCircumcentre, triangleCentroid, triangleIncentre, triangleOrthocentre } from '../engine/centers';
import {
  Circle,
  angleOnCircle,
  circleFromCentrePoint,
  circleFromThreePoints,
  intersectCircles,
  intersectLineCircle,
  sampleArc,
} from '../engine/circles';
import { formatAngle, formatArea, formatDecimal, formatLength, formatSlope, DisplayValue } from '../engine/format';
import {
  Line,
  clipLineToRect,
  intersectLines,
  lineThrough,
  perpendicularLine,
  pointOnLine,
  projectParam,
  projectPointOnLine,
  segmentIntersection,
} from '../engine/lines';
import { area, centroid, perimeter, rectangleCorners, squareFromSide } from '../engine/polygons';
import { applyTransformation, transformLine } from '../engine/transform';
import { Vec, add, distance, midpoint, normalize, scale, sub } from '../engine/vec';
import {
  AngleObject,
  ArcObject,
  BoardSettings,
  CircleObject,
  GeometryDocument,
  GeometryObject,
  LinearObject,
  MeasureObject,
  PointObject,
  PolygonObject,
  TextObject,
} from './types';

export interface EvaluatedArc {
  centre: Vec;
  radius: number;
  startAngle: number;
  sweep: number;
  points: Vec[];
}

export interface EvaluatedAngle {
  vertex: Vec;
  a: Vec;
  b: Vec;
  value: number;
  oriented: number;
  reflex: boolean;
}

export interface EvaluatedMeasure {
  hidden?: boolean;
}

export interface Scene {
  points: Map<string, Vec>;
  lines: Map<string, Line>;
  /** Clipped drawable extent of a linear object, in plane coordinates. */
  linear: Map<string, { a: Vec; b: Vec }>;
  circles: Map<string, Circle>;
  arcs: Map<string, EvaluatedArc>;
  angles: Map<string, EvaluatedAngle>;
  polygons: Map<string, Vec[]>;
  measures: Map<string, DisplayValue>;
  texts: Map<string, { point: Vec; text: string }>;
  errors: Map<string, string>;
  /** Points that can receive a drag. */
  movable: Set<string>;
}

export interface EvaluationOptions {
  /** Rectangle used to clip infinite lines; defaults to a wide window. */
  bounds?: { minX: number; minY: number; maxX: number; maxY: number };
}

const FALLBACK_BOUNDS = { minX: -1000, minY: -1000, maxX: 1000, maxY: 1000 };

export function emptyScene(): Scene {
  return {
    points: new Map(),
    lines: new Map(),
    linear: new Map(),
    circles: new Map(),
    arcs: new Map(),
    angles: new Map(),
    polygons: new Map(),
    measures: new Map(),
    texts: new Map(),
    errors: new Map(),
    movable: new Set(),
  };
}

class Evaluator {
  private readonly objects = new Map<string, GeometryObject>();
  private readonly scene = emptyScene();
  private readonly visiting = new Set<string>();
  private readonly done = new Set<string>();
  private readonly bounds: { minX: number; minY: number; maxX: number; maxY: number };

  constructor(doc: GeometryDocument, options: EvaluationOptions) {
    for (const object of doc.objects) this.objects.set(object.id, object);
    this.bounds = options.bounds ?? FALLBACK_BOUNDS;
  }

  run(): Scene {
    for (const object of this.objects.values()) this.evaluate(object.id);
    return this.scene;
  }

  private fail(id: string, reason: string): void {
    this.scene.errors.set(id, reason);
  }

  private point(id: string, from: string): Vec | null {
    const value = this.scene.points.get(id);
    if (!value) {
      this.fail(from, 'A point this object depends on is missing.');
      return null;
    }
    return value;
  }

  private lineOf(id: string, from: string): Line | null {
    const value = this.scene.lines.get(id);
    if (!value) {
      if (!this.scene.errors.has(id)) this.fail(from, 'A line this object depends on is missing.');
      return null;
    }
    return value;
  }

  private circleOf(id: string, from: string): Circle | null {
    const value = this.scene.circles.get(id);
    if (!value) {
      if (!this.scene.errors.has(id)) this.fail(from, 'A circle this object depends on is missing.');
      return null;
    }
    return value;
  }

  private polygonOf(id: string, from: string): Vec[] | null {
    const value = this.scene.polygons.get(id);
    if (!value) {
      this.fail(from, 'A polygon this object depends on is missing.');
      return null;
    }
    return value;
  }

  evaluate(id: string): void {
    if (this.done.has(id)) return;
    if (this.visiting.has(id)) {
      this.fail(id, 'This object depends on itself, so it cannot be constructed.');
      return;
    }
    const object = this.objects.get(id);
    if (!object) return;
    this.visiting.add(id);
    try {
      switch (object.kind) {
        case 'point':
          this.evaluatePoint(object);
          break;
        case 'line':
        case 'segment':
        case 'ray':
        case 'vector':
          this.evaluateLinear(object);
          break;
        case 'circle':
          this.evaluateCircle(object);
          break;
        case 'arc':
          this.evaluateArc(object);
          break;
        case 'angle':
          this.evaluateAngle(object);
          break;
        case 'polygon':
          this.evaluatePolygon(object);
          break;
        case 'measure':
          this.evaluateMeasure(object);
          break;
        case 'text':
          this.evaluateText(object);
          break;
        default:
          break;
      }
    } finally {
      this.visiting.delete(id);
      this.done.add(id);
    }
  }

  private evaluatePoint(object: PointObject): void {
    const def = object.def;
    if (def.type === 'free') {
      this.scene.points.set(object.id, { x: def.x, y: def.y });
      if (!object.fixed && !object.locked) this.scene.movable.add(object.id);
      return;
    }
    if (def.type === 'midpoint') {
      this.dependencies([def.a, def.b], object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      if (!a || !b) return;
      this.scene.points.set(object.id, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      return;
    }
    if (def.type === 'triangleCentre') {
      this.dependencies([def.a, def.b, def.c], object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      const c = this.point(def.c, object.id);
      if (!a || !b || !c) return;
      const centre =
        def.centre === 'centroid'
          ? triangleCentroid(a, b, c)
          : def.centre === 'circumcentre'
            ? triangleCircumcentre(a, b, c)
            : def.centre === 'orthocentre'
              ? triangleOrthocentre(a, b, c)
              : triangleIncentre(a, b, c);
      if (!centre) {
        this.fail(object.id, 'This centre is undefined for a degenerate triangle.');
        return;
      }
      this.scene.points.set(object.id, centre);
      return;
    }
    if (def.type === 'on') {
      this.dependencies([def.object], object.id);
      const host = this.objects.get(def.object);
      if (!host) {
        this.fail(object.id, 'The object this point is attached to no longer exists.');
        return;
      }
      const line = this.scene.lines.get(def.object);
      if (line) {
        // A point attached to a segment stays between its ends, and one on a ray
        // never slides behind its origin: the host constrains the point.
        this.scene.points.set(object.id, pointOnLine(line, this.clampParam(def.object, def.param)));
        return;
      }
      const circle = this.scene.circles.get(def.object);
      if (circle) {
        this.scene.points.set(object.id, {
          x: circle.centre.x + circle.radius * Math.cos(def.param),
          y: circle.centre.y + circle.radius * Math.sin(def.param),
        });
        return;
      }
      const arc = this.scene.arcs.get(def.object);
      if (arc) {
        this.scene.points.set(object.id, {
          x: arc.centre.x + arc.radius * Math.cos(def.param),
          y: arc.centre.y + arc.radius * Math.sin(def.param),
        });
        return;
      }
      const polygon = this.scene.polygons.get(def.object);
      if (polygon && polygon.length >= 2) {
        const t = ((def.param % polygon.length) + polygon.length) % polygon.length;
        const index = Math.floor(t);
        const local = t - index;
        const a = polygon[index % polygon.length];
        const b = polygon[(index + 1) % polygon.length];
        this.scene.points.set(object.id, { x: a.x + (b.x - a.x) * local, y: a.y + (b.y - a.y) * local });
        return;
      }
      this.fail(object.id, 'The object this point is attached to cannot carry a point.');
      return;
    }
    if (def.type === 'intersection') {
      this.dependencies([def.first, def.second], object.id);
      const candidates = intersectionCandidates(this.objects, this.scene, def.first, def.second);
      if (!candidates.length) {
        this.fail(object.id, 'These objects do not meet at a point.');
        return;
      }
      const chosen = candidates[Math.min(def.index, candidates.length - 1)];
      this.scene.points.set(object.id, chosen);
      return;
    }
    if (def.type === 'centre') {
      this.dependencies([def.object], object.id);
      const circle = this.scene.circles.get(def.object);
      if (circle) {
        this.scene.points.set(object.id, { ...circle.centre });
        return;
      }
      const arc = this.scene.arcs.get(def.object);
      if (arc) {
        this.scene.points.set(object.id, { ...arc.centre });
        return;
      }
      const polygon = this.scene.polygons.get(def.object);
      if (polygon) {
        this.scene.points.set(object.id, centroid(polygon));
        return;
      }
      this.fail(object.id, 'This object has no centre.');
      return;
    }
    // image
    this.dependencies([def.source], object.id);
    const source = this.scene.points.get(def.source);
    if (!source) {
      this.fail(object.id, 'The point being transformed is missing.');
      return;
    }
    this.scene.points.set(object.id, applyTransformation(source, def.transform));
  }

  private clampParam(objectId: string, param: number): number {
    const extent = this.scene.linear.get(objectId);
    const host = this.objects.get(objectId);
    if (!extent || !host) return param;
    if (host.kind === 'segment') {
      return Math.max(0, Math.min(distance(extent.a, extent.b), param));
    }
    if (host.kind === 'ray') return Math.max(0, param);
    return param;
  }

  private evaluateLinear(object: LinearObject): void {
    const def = object.def;
    let line: Line | null = null;
    if (def.type === 'twoPoints') {
      this.dependencies([def.a, def.b], object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      if (!a || !b) return;
      line = lineThrough(a, b);
      if (!line) {
        this.fail(object.id, 'The two defining points coincide, so no line is determined.');
        return;
      }
    } else if (def.type === 'parallel') {
      this.dependencies([def.through, def.line], object.id);
      const through = this.point(def.through, object.id);
      const base = this.lineOf(def.line, object.id);
      if (!through || !base) return;
      line = { point: through, dir: base.dir };
    } else if (def.type === 'perpendicular') {
      this.dependencies([def.through, def.line], object.id);
      const through = this.point(def.through, object.id);
      const base = this.lineOf(def.line, object.id);
      if (!through || !base) return;
      line = { point: through, dir: { x: -base.dir.y, y: base.dir.x } };
    } else if (def.type === 'perpendicularBisector') {
      this.dependencies([def.a, def.b], object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      if (!a || !b) return;
      const base = lineThrough(a, b);
      if (!base) {
        this.fail(object.id, 'The two points coincide, so they have no perpendicular bisector.');
        return;
      }
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      line = { point: mid, dir: { x: -base.dir.y, y: base.dir.x } };
    } else if (def.type === 'angleBisector') {
      this.dependencies([def.vertex, def.a, def.b], object.id);
      const vertex = this.point(def.vertex, object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      if (!vertex || !a || !b) return;
      const first = normalize(sub(a, vertex));
      const second = normalize(sub(b, vertex));
      const dir = first && second ? normalize(add(first, second)) : null;
      if (!dir) {
        this.fail(object.id, 'The angle is straight or degenerate, so its bisector is not a single line.');
        return;
      }
      line = { point: vertex, dir };
    } else if (def.type === 'rotated') {
      this.dependencies([def.vertex, def.through], object.id);
      const vertex = this.point(def.vertex, object.id);
      const through = this.point(def.through, object.id);
      if (!vertex || !through) return;
      const base = normalize(sub(through, vertex));
      if (!base) {
        this.fail(object.id, 'The defining ray has zero length.');
        return;
      }
      const cos = Math.cos(def.angle);
      const sin = Math.sin(def.angle);
      line = { point: vertex, dir: { x: base.x * cos - base.y * sin, y: base.x * sin + base.y * cos } };
    } else if (def.type === 'altitude') {
      this.dependencies([def.a, def.b, def.c], object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      const c = this.point(def.c, object.id);
      if (!a || !b || !c) return;
      const base = lineThrough(b, c);
      if (!base) {
        this.fail(object.id, 'The opposite side has zero length, so the altitude is undefined.');
        return;
      }
      line = perpendicularLine(base, a);
    } else if (def.type === 'median') {
      this.dependencies([def.a, def.b, def.c], object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      const c = this.point(def.c, object.id);
      if (!a || !b || !c) return;
      line = lineThrough(a, midpoint(b, c));
      if (!line) {
        this.fail(object.id, 'The median is undefined for these vertices.');
        return;
      }
    } else if (def.type === 'triangleBisector') {
      this.dependencies([def.a, def.b, def.c], object.id);
      const vertex = this.point(def.a, object.id);
      const first = this.point(def.b, object.id);
      const second = this.point(def.c, object.id);
      if (!vertex || !first || !second) return;
      const u = normalize(sub(first, vertex));
      const v = normalize(sub(second, vertex));
      const dir = u && v ? normalize(add(u, v)) : null;
      if (!dir) {
        this.fail(object.id, 'The angle at this vertex is straight or degenerate.');
        return;
      }
      line = { point: vertex, dir };
    } else {
      this.dependencies([def.source], object.id);
      const source = this.scene.lines.get(def.source);
      if (!source) {
        this.fail(object.id, 'The line being transformed is missing.');
        return;
      }
      line = transformLine(source, def.transform);
    }

    this.scene.lines.set(object.id, line);

    let extent: { a: Vec; b: Vec } | null = null;
    if (object.kind === 'line') {
      extent = clipLineToRect(line, this.bounds.minX, this.bounds.minY, this.bounds.maxX, this.bounds.maxY);
    } else if (object.kind === 'ray') {
      // A ray continues past its second defining point; checking this before the
      // two-point branch is what stops the ray tool drawing a segment.
      const start = line.point;
      extent = { a: start, b: { x: start.x + line.dir.x * 1e4, y: start.y + line.dir.y * 1e4 } };
    } else if (def.type === 'twoPoints') {
      const a = this.scene.points.get(def.a);
      const b = this.scene.points.get(def.b);
      if (a && b) extent = { a, b };
    } else if (def.type === 'image') {
      // A transformed segment keeps its finite extent.
      extent = transformExtent(this, def.source, def.transform);
    }

    if (extent) this.scene.linear.set(object.id, extent);
  }

  private evaluateCircle(object: CircleObject): void {
    const def = object.def;
    let value: Circle | null = null;
    if (def.type === 'centrePoint') {
      this.dependencies([def.centre, def.through], object.id);
      const centre = this.point(def.centre, object.id);
      const through = this.point(def.through, object.id);
      if (!centre || !through) return;
      value = circleFromCentrePoint(centre, through);
      if (!value) {
        this.fail(object.id, 'The radius is zero, so no circle is determined.');
        return;
      }
    } else if (def.type === 'centreRadius') {
      this.dependencies([def.centre], object.id);
      const centre = this.point(def.centre, object.id);
      if (!centre) return;
      if (!(def.radius > 0)) {
        this.fail(object.id, 'A circle needs a radius greater than zero.');
        return;
      }
      value = { centre, radius: def.radius };
    } else if (def.type === 'compass') {
      this.dependencies([def.centre, def.from, def.to], object.id);
      const centre = this.point(def.centre, object.id);
      const from = this.point(def.from, object.id);
      const to = this.point(def.to, object.id);
      if (!centre || !from || !to) return;
      const radius = distance(from, to);
      if (!(radius > 0)) {
        this.fail(object.id, 'The compass width is zero; choose two distinct points.');
        return;
      }
      value = { centre, radius };
    } else if (def.type === 'threePoints') {
      this.dependencies([def.a, def.b, def.c], object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      const c = this.point(def.c, object.id);
      if (!a || !b || !c) return;
      value = circleFromThreePoints(a, b, c);
      if (!value) {
        this.fail(object.id, 'The three points are collinear, so no circle passes through all of them.');
        return;
      }
    } else if (def.type === 'triangleCircle') {
      this.dependencies([def.a, def.b, def.c], object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      const c = this.point(def.c, object.id);
      if (!a || !b || !c) return;
      if (def.circle === 'circumcircle') {
        value = circleFromThreePoints(a, b, c);
        if (!value) {
          this.fail(object.id, 'The vertices are collinear, so there is no circumcircle.');
          return;
        }
      } else {
        const incentre = triangleIncentre(a, b, c);
        const base = lineThrough(a, b);
        if (!incentre || !base) {
          this.fail(object.id, 'The vertices are collinear, so there is no incircle.');
          return;
        }
        const normal = { x: -base.dir.y, y: base.dir.x };
        const radius = Math.abs((incentre.x - a.x) * normal.x + (incentre.y - a.y) * normal.y);
        if (!(radius > 0)) {
          this.fail(object.id, 'The incircle radius is zero.');
          return;
        }
        value = { centre: incentre, radius };
      }
    } else {
      this.dependencies([def.source], object.id);
      const source = this.scene.circles.get(def.source);
      if (!source) {
        this.fail(object.id, 'The circle being transformed is missing.');
        return;
      }
      const centre = applyTransformation(source.centre, def.transform);
      const radius =
        def.transform.kind === 'dilate'
          ? source.radius * Math.abs(def.transform.factor)
          : source.radius;
      value = radius > 0 ? { centre, radius } : null;
      if (!value) this.fail(object.id, 'The transformation collapses this circle to a point.');
    }
    if (value) this.scene.circles.set(object.id, value);
  }

  private evaluateArc(object: ArcObject): void {
    const def = object.def;
    if (def.type === 'threePoints') {
      this.dependencies([def.a, def.b, def.c], object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      const c = this.point(def.c, object.id);
      if (!a || !b || !c) return;
      const circle = circleFromThreePoints(a, b, c);
      if (!circle) {
        this.fail(object.id, 'Three collinear points do not determine an arc.');
        return;
      }
      const startAngle = angleOnCircle(circle, a);
      const midAngle = angleOnCircle(circle, b);
      const endAngle = angleOnCircle(circle, c);
      // Choose the direction that passes through the middle point.
      const anticlockwise = normalizeAngle(midAngle - startAngle) <= normalizeAngle(endAngle - startAngle);
      const sweep = anticlockwise
        ? normalizeAngle(endAngle - startAngle)
        : normalizeAngle(startAngle - endAngle) * -1;
      const points = sampleArc(circle, startAngle, sweep);
      this.scene.arcs.set(object.id, { centre: circle.centre, radius: circle.radius, startAngle, sweep, points });
      return;
    }
    if (def.type === 'centrePoints') {
      this.dependencies([def.centre, def.from, def.to], object.id);
      const centre = this.point(def.centre, object.id);
      const from = this.point(def.from, object.id);
      const to = this.point(def.to, object.id);
      if (!centre || !from || !to) return;
      const radius = distance(centre, from);
      if (radius <= 1e-9) {
        this.fail(object.id, 'The arc radius is zero.');
        return;
      }
      const startAngle = angleOnCircle({ centre, radius }, from);
      const sweep = normalizeAngle(angleOnCircle({ centre, radius }, to) - startAngle);
      this.scene.arcs.set(object.id, {
        centre,
        radius,
        startAngle,
        sweep,
        points: sampleArc({ centre, radius }, startAngle, sweep),
      });
      return;
    }
    if (def.type === 'compass') {
      this.dependencies([def.centre, def.through], object.id);
      const centre = this.point(def.centre, object.id);
      const through = this.point(def.through, object.id);
      if (!centre || !through) return;
      const radius = distance(centre, through);
      if (!(radius > 1e-9)) {
        this.fail(object.id, 'The compass width is zero; choose a width point away from the centre.');
        return;
      }
      if (Math.abs(def.sweep) < 1e-6) {
        this.fail(object.id, 'The compass was not swept, so no arc is drawn.');
        return;
      }
      const startAngle = angleOnCircle({ centre, radius }, through);
      this.scene.arcs.set(object.id, {
        centre,
        radius,
        startAngle,
        sweep: def.sweep,
        points: sampleArc({ centre, radius }, startAngle, def.sweep),
      });
      return;
    }
    this.dependencies([def.source], object.id);
    const source = this.scene.arcs.get(def.source);
    if (!source) {
      this.fail(object.id, 'The arc being transformed is missing.');
      return;
    }
    const centre = applyTransformation(source.centre, def.transform);
    const radius = def.transform.kind === 'dilate' ? source.radius * Math.abs(def.transform.factor) : source.radius;
    // A reflection reverses orientation, so the sweep changes sign.
    const sweep = def.transform.kind === 'reflect' ? -source.sweep : source.sweep;
    this.scene.arcs.set(object.id, {
      centre,
      radius,
      startAngle: source.startAngle,
      sweep,
      points: source.points.map((point) => applyTransformation(point, def.transform)),
    });
  }

  private evaluateAngle(object: AngleObject): void {
    this.dependencies([object.def.a, object.def.vertex, object.def.b], object.id);
    const a = this.point(object.def.a, object.id);
    const vertex = this.point(object.def.vertex, object.id);
    const b = this.point(object.def.b, object.id);
    if (!a || !vertex || !b) return;
    const oriented = orientedAngleAt(vertex, a, b);
    const acute = angleAt(vertex, a, b);
    const value = object.def.reflex ? (acute >= Math.PI ? acute : Math.PI * 2 - acute) : acute;
    if (distance(a, vertex) < 1e-9 || distance(b, vertex) < 1e-9) {
      this.fail(object.id, 'An angle needs two distinct rays.');
      return;
    }
    this.scene.angles.set(object.id, { vertex, a, b, value, oriented, reflex: object.def.reflex });
  }

  private evaluatePolygon(object: PolygonObject): void {
    const def = object.def;
    if (def.type === 'vertices') {
      this.dependencies(def.points, object.id);
      const vertices: Vec[] = [];
      for (const id of def.points) {
        const point = this.point(id, object.id);
        if (!point) return;
        vertices.push(point);
      }
      this.scene.polygons.set(object.id, vertices);
      return;
    }
    if (def.type === 'rectangle' || def.type === 'square') {
      this.dependencies([def.a, def.b], object.id);
      const a = this.point(def.a, object.id);
      const b = this.point(def.b, object.id);
      if (!a || !b) return;
      if (distance(a, b) < 1e-9) {
        this.fail(object.id, 'The two defining points coincide, so no rectangle is determined.');
        return;
      }
      if (def.type === 'rectangle' && def.c) {
        // Real rectangle construction: AB is one side, the third point fixes the
        // other side, so the rectangle is not forced to be axis-aligned.
        this.dependencies([def.c], object.id);
        const c = this.point(def.c, object.id);
        if (!c) return;
        const dir = normalize(sub(b, a));
        if (!dir) {
          this.fail(object.id, 'The first side has zero length, so no rectangle is determined.');
          return;
        }
        const normal = { x: -dir.y, y: dir.x };
        const height = (c.x - a.x) * normal.x + (c.y - a.y) * normal.y;
        if (Math.abs(height) < 1e-9) {
          this.fail(object.id, 'The third point lies on the first side, so no rectangle is determined.');
          return;
        }
        this.scene.polygons.set(object.id, [
          a,
          b,
          add(b, scale(normal, height)),
          add(a, scale(normal, height)),
        ]);
        return;
      }
      this.scene.polygons.set(
        object.id,
        def.type === 'rectangle' ? rectangleCorners(a, b) : squareFromSide(a, b),
      );
      return;
    }
    if (def.type === 'regular') {
      this.dependencies([def.centre, def.vertex], object.id);
      const centre = this.point(def.centre, object.id);
      const vertex = this.point(def.vertex, object.id);
      if (!centre || !vertex) return;
      if (def.sides < 3) {
        this.fail(object.id, 'A regular polygon needs at least three sides.');
        return;
      }
      const radius = distance(centre, vertex);
      const start = Math.atan2(vertex.y - centre.y, vertex.x - centre.x);
      const vertices: Vec[] = [];
      for (let index = 0; index < def.sides; index += 1) {
        const angle = start + (index * 2 * Math.PI) / def.sides;
        vertices.push({
          x: centre.x + radius * Math.cos(angle),
          y: centre.y + radius * Math.sin(angle),
        });
      }
      this.scene.polygons.set(object.id, vertices);
      return;
    }
    this.dependencies([def.source], object.id);
    const source = this.polygonOf(def.source, object.id);
    if (!source) return;
    this.scene.polygons.set(object.id, source.map((point) => applyTransformation(point, def.transform)));
  }

  private evaluateMeasure(object: MeasureObject): void {
    const def = object.def;
    const settings = this.settings;
    const precision = settings.precision;
    const preferExact = settings.preferExact;
    const value = (): DisplayValue | null => {
      if (def.type === 'distance') {
        this.dependencies([def.a, def.b], object.id);
        const a = this.point(def.a, object.id);
        const b = this.point(def.b, object.id);
        if (!a || !b) return null;
        return formatLength(distance(a, b), precision, preferExact);
      }
      if (def.type === 'angle') {
        this.dependencies([def.object], object.id);
        const angle = this.scene.angles.get(def.object);
        if (!angle) return null;
        return formatAngle(angle.value, settings.angleMode, precision, preferExact);
      }
      this.dependencies([def.object], object.id);
      if (def.type === 'slope') {
        const line = this.lineOf(def.object, object.id);
        if (!line) return null;
        const slopeValue = Math.abs(line.dir.x) < 1e-12 ? null : line.dir.y / line.dir.x;
        return { text: formatSlope(slopeValue, precision), exact: slopeValue !== null };
      }
      const linear = this.scene.linear.get(def.object) ?? null;
      if (def.type === 'length') {
        if (!linear) return null;
        const lengthValue =
          this.objects.get(def.object)?.kind === 'line'
            ? Number.NaN
            : distance(linear.a, linear.b);
        if (!Number.isFinite(lengthValue)) {
          this.fail(object.id, 'An infinite line has no finite length.');
          return null;
        }
        return formatLength(lengthValue, precision, preferExact);
      }
      if (def.type === 'radius' || def.type === 'circumference') {
        const circle = this.circleOf(def.object, object.id) ?? this.scene.arcs.get(def.object);
        if (!circle) return null;
        return formatLength(
          def.type === 'radius' ? circle.radius : 2 * Math.PI * circle.radius,
          precision,
          def.type === 'radius' && preferExact,
        );
      }
      const polygon = this.polygonOf(def.object, object.id);
      if (!polygon) return null;
      if (def.type === 'area') {
        const value = area(polygon);
        if (preferExact) return formatArea(value, precision, preferExact);
        return { text: formatDecimal(value, precision), exact: false };
      }
      if (def.type === 'perimeter') {
        return formatLength(perimeter(polygon), precision, preferExact);
      }
      return null;
    };
    const computed = value();
    if (computed) this.scene.measures.set(object.id, computed);
  }

  private evaluateText(object: TextObject): void {
    this.scene.texts.set(object.id, { point: { x: object.def.x, y: object.def.y }, text: object.def.text });
  }

  private dependencies(ids: string[], from: string): void {
    for (const id of ids) {
      if (!this.objects.has(id)) {
        this.fail(from, 'An object this construction depends on has been deleted.');
        continue;
      }
      this.evaluate(id);
    }
  }

  settings: BoardSettings = {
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
}

function transformExtent(
  evaluator: Evaluator,
  sourceId: string,
  transform: import('../engine/transform').TransformationSpec,
): { a: Vec; b: Vec } | null {
  const source = evaluator['scene'].linear.get(sourceId);
  if (!source) return null;
  return { a: applyTransformation(source.a, transform), b: applyTransformation(source.b, transform) };
}

function intersectionCandidates(
  objects: Map<string, GeometryObject>,
  scene: Scene,
  firstId: string,
  secondId: string,
): Vec[] {
  const firstLine = scene.lines.get(firstId);
  const secondLine = scene.lines.get(secondId);
  const firstCircle = scene.circles.get(firstId);
  const secondCircle = scene.circles.get(secondId);
  const firstObject = objects.get(firstId);
  const secondObject = objects.get(secondId);

  const restrictLine = (line: Line, object: GeometryObject | undefined): Line | null => {
    if (!object) return null;
    if (object.kind === 'line') return line;
    const extent = scene.linear.get(object.id);
    if (!extent) return null;
    const dir = normalize(sub(extent.b, extent.a));
    if (!dir) return null;
    return object.kind === 'segment' ? { point: extent.a, dir } : { point: extent.a, dir };
  };

  if (firstLine && secondLine) {
    const a = restrictLine(firstLine, firstObject);
    const b = restrictLine(secondLine, secondObject);
    if (!a || !b) return [];
    const result = intersectLines(a, b);
    if (result.kind !== 'point') return [];
    if (firstObject?.kind === 'segment' || firstObject?.kind === 'ray') {
      if (!withinExtent(firstObject, result.point, scene)) return [];
    }
    if (secondObject?.kind === 'segment' || secondObject?.kind === 'ray') {
      if (!withinExtent(secondObject, result.point, scene)) return [];
    }
    return [result.point];
  }
  if (firstLine && secondCircle) {
    const line = restrictLine(firstLine, firstObject);
    if (!line) return [];
    const points = intersectLineCircle(line, secondCircle);
    if (!firstObject || firstObject.kind === 'line') return points;
    if (!scene.linear.get(firstObject.id)) return [];
    return points.filter((point) => withinExtent(firstObject, point, scene));
  }
  if (firstCircle && secondLine) return intersectionCandidates(objects, scene, secondId, firstId);
  if (firstCircle && secondCircle) return intersectCircles(firstCircle, secondCircle);
  return [];
}

function withinExtent(object: GeometryObject, point: Vec, scene: Scene): boolean {
  const extent = scene.linear.get(object.id);
  if (!extent) return false;
  const direction = normalize(sub(extent.b, extent.a));
  if (!direction) return distance(point, extent.a) < 1e-7;
  const t = (point.x - extent.a.x) * direction.x + (point.y - extent.a.y) * direction.y;
  if (object.kind === 'segment') {
    const span = distance(extent.a, extent.b);
    return t >= -1e-7 && t <= span + 1e-7;
  }
  if (object.kind === 'ray') return t >= -1e-7;
  return true;
}

/** The points where two objects meet, in the evaluator's stable order. The
 *  tool uses this to pick the crossing the student actually clicked. */
export function intersectionPoints(
  doc: GeometryDocument,
  scene: Scene,
  firstId: string,
  secondId: string,
): Vec[] {
  const objects = new Map(doc.objects.map((object) => [object.id, object]));
  return intersectionCandidates(objects, scene, firstId, secondId);
}

/** Evaluate a document into concrete geometry. Never throws on bad input. */
export function evaluateDocument(doc: GeometryDocument, options: EvaluationOptions = {}): Scene {
  try {
    const evaluator = new Evaluator(doc, options);
    evaluator.settings = doc.settings;
    return evaluator.run();
  } catch {
    return emptyScene();
  }
}

/** Convenience: a point's current position, or null. */
export function scenePoint(scene: Scene, id: string): Vec | null {
  return scene.points.get(id) ?? null;
}

/** All evaluated points of a polygon, transformed or not. */
export function scenePolygon(scene: Scene, id: string): Vec[] {
  return scene.polygons.get(id) ?? [];
}

/** Parameter of a point along a line object, used when dragging attached points. */
export function paramOnObject(
  doc: GeometryDocument,
  scene: Scene,
  objectId: string,
  target: Vec,
): number | null {
  const object = doc.objects.find((entry) => entry.id === objectId);
  if (!object) return null;
  const line = scene.lines.get(objectId);
  if (line) return projectParam(line, target);
  const circle = scene.circles.get(objectId);
  if (circle) {
    const angle = Math.atan2(target.y - circle.centre.y, target.x - circle.centre.x);
    return angle < 0 ? angle + Math.PI * 2 : angle;
  }
  const arc = scene.arcs.get(objectId);
  if (arc) {
    const angle = Math.atan2(target.y - arc.centre.y, target.x - arc.centre.x);
    return angle < 0 ? angle + Math.PI * 2 : angle;
  }
  const polygon = scene.polygons.get(objectId);
  if (polygon && object.kind === 'polygon') {
    let bestIndex = 0;
    let bestLocal = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index];
      const b = polygon[(index + 1) % polygon.length];
      const ab = sub(b, a);
      const lengthSquared = ab.x * ab.x + ab.y * ab.y;
      const t = lengthSquared > 0 ? ((target.x - a.x) * ab.x + (target.y - a.y) * ab.y) / lengthSquared : 0;
      const clamped = Math.max(0, Math.min(1, t));
      const foot = add(a, scale(ab, clamped));
      const gap = distance(foot, target);
      if (gap < bestDistance) {
        bestDistance = gap;
        bestIndex = index;
        bestLocal = clamped;
      }
    }
    return bestIndex + bestLocal;
  }
  return null;
}

/** Foot of the perpendicular from a point onto an object, for snapping. */
export function footOnObject(scene: Scene, objectId: string, target: Vec): Vec | null {
  const line = scene.lines.get(objectId);
  if (line) return projectPointOnLine(line, target);
  return null;
}

export { segmentIntersection };
