/**
 * Constraint solving.
 *
 * Constraints are residuals over the coordinates of free points. A damped
 * Gauss-Newton iteration with a numeric Jacobian drives them to zero, so moving
 * one point adjusts the others and the relationship survives. If the system
 * cannot be satisfied the solver reports the largest residual instead of
 * silently drawing geometry that breaks the constraint.
 */

import { angleAt, normalizeAngle } from '../engine/angles';
import { distance, sub, dot, cross, normalize, Vec } from '../engine/vec';
import { evaluateDocument, Scene } from './evaluate';
import { BoardSnapshot, Constraint, GeometryDocument, GeometryObject, PointObject } from './types';

export interface SolveResult {
  ok: boolean;
  doc: GeometryDocument;
  /** Largest remaining residual in plane units (or a dimensionless sine/cosine). */
  residual: number;
  message?: string;
}

interface Variable {
  pointId: string;
  x: number;
  y: number;
}

const MAX_ITERATIONS = 80;
const TOLERANCE = 1e-7;

function freePoint(object: GeometryObject | undefined): PointObject | null {
  if (!object || object.kind !== 'point') return null;
  if (object.def.type !== 'free') return null;
  if (object.fixed || object.locked) return null;
  return object;
}

function segmentEnds(doc: GeometryDocument, scene: Scene, id: string): [Vec, Vec] | null {
  const object = doc.objects.find((entry) => entry.id === id);
  if (!object || (object.kind !== 'segment' && object.kind !== 'line' && object.kind !== 'ray' && object.kind !== 'vector')) {
    return null;
  }
  const extent = scene.linear.get(id);
  if (!extent) return null;
  return [extent.a, extent.b];
}

function circleRadius(doc: GeometryDocument, scene: Scene, id: string): number | null {
  const object = doc.objects.find((entry) => entry.id === id);
  if (!object) return null;
  const circle = scene.circles.get(id);
  if (circle) return circle.radius;
  const arc = scene.arcs.get(id);
  if (arc) return arc.radius;
  return null;
}

function pointOnDistance(scene: Scene, doc: GeometryDocument, pointId: string, objectId: string): number | null {
  const object = doc.objects.find((entry) => entry.id === objectId);
  const point = scene.points.get(pointId);
  if (!object || !point) return null;
  const line = scene.lines.get(objectId);
  if (line) {
    const normal = { x: -line.dir.y, y: line.dir.x };
    return Math.abs(dot(sub(point, line.point), normal));
  }
  const circle = scene.circles.get(objectId);
  if (circle) return Math.abs(distance(point, circle.centre) - circle.radius);
  const arc = scene.arcs.get(objectId);
  if (arc) return Math.abs(distance(point, arc.centre) - arc.radius);
  return null;
}

/** Residual functions for the current document state. */
function residuals(doc: GeometryDocument, scene: Scene): Array<{ constraint: Constraint; value: number }> {
  const out: Array<{ constraint: Constraint; value: number }> = [];
  for (const constraint of doc.constraints) {
    switch (constraint.kind) {
      case 'fixedLength': {
        const ends = segmentEnds(doc, scene, constraint.segment);
        if (ends) out.push({ constraint, value: distance(ends[0], ends[1]) - constraint.length });
        break;
      }
      case 'equalLength': {
        const first = segmentEnds(doc, scene, constraint.first);
        const second = segmentEnds(doc, scene, constraint.second);
        if (first && second) {
          out.push({ constraint, value: distance(first[0], first[1]) - distance(second[0], second[1]) });
        }
        break;
      }
      case 'parallel': {
        const first = segmentEnds(doc, scene, constraint.first);
        const second = segmentEnds(doc, scene, constraint.second);
        if (first && second) {
          const u = normalize(sub(first[1], first[0]));
          const v = normalize(sub(second[1], second[0]));
          if (u && v) out.push({ constraint, value: cross(u, v) });
        }
        break;
      }
      case 'perpendicular': {
        const first = segmentEnds(doc, scene, constraint.first);
        const second = segmentEnds(doc, scene, constraint.second);
        if (first && second) {
          const u = normalize(sub(first[1], first[0]));
          const v = normalize(sub(second[1], second[0]));
          if (u && v) out.push({ constraint, value: dot(u, v) });
        }
        break;
      }
      case 'equalAngle': {
        const first = scene.angles.get(constraint.first);
        const second = scene.angles.get(constraint.second);
        if (first && second) {
          out.push({ constraint, value: normalizeAngle(first.value) - normalizeAngle(second.value) });
        }
        break;
      }
      case 'fixedRadius': {
        const radius = circleRadius(doc, scene, constraint.circle);
        if (radius !== null) out.push({ constraint, value: radius - constraint.radius });
        break;
      }
      case 'pointOn': {
        const gap = pointOnDistance(scene, doc, constraint.point, constraint.object);
        if (gap !== null) out.push({ constraint, value: gap });
        break;
      }
      case 'fixedPoint': {
        const object = doc.objects.find((entry) => entry.id === constraint.point);
        if (object && object.kind === 'point' && object.def.type === 'free') {
          const current = scene.points.get(constraint.point);
          if (current) {
            out.push({ constraint, value: current.x - object.def.x });
            out.push({ constraint, value: current.y - object.def.y });
          }
        }
        break;
      }
      default:
        break;
    }
  }
  return out;
}

function solveLinearSystem(matrix: number[][], vector: number[]): number[] | null {
  const size = vector.length;
  const augmented = matrix.map((row, index) => [...row, vector[index]]);
  for (let column = 0; column < size; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivot][column])) pivot = row;
    }
    if (Math.abs(augmented[pivot][column]) < 1e-14) return null;
    [augmented[column], augmented[pivot]] = [augmented[pivot], augmented[column]];
    const divisor = augmented[column][column];
    for (let index = column; index <= size; index += 1) augmented[column][index] /= divisor;
    for (let row = 0; row < size; row += 1) {
      if (row === column) continue;
      const factor = augmented[row][column];
      if (factor === 0) continue;
      for (let index = column; index <= size; index += 1) {
        augmented[row][index] -= factor * augmented[column][index];
      }
    }
  }
  return augmented.map((row) => row[size]);
}

function variablesFor(doc: GeometryDocument, ids?: Set<string>): Variable[] {
  const variables: Variable[] = [];
  for (const object of doc.objects) {
    const point = freePoint(object);
    if (!point) continue;
    if (ids && !ids.has(point.id)) continue;
    if (point.def.type !== 'free') continue;
    variables.push({ pointId: point.id, x: point.def.x, y: point.def.y });
  }
  return variables;
}

function withVariableValues(doc: GeometryDocument, variables: Variable[]): GeometryDocument {
  const byId = new Map(variables.map((variable) => [variable.pointId, variable]));
  return {
    ...doc,
    objects: doc.objects.map((object) => {
      const variable = byId.get(object.id);
      if (!variable || object.kind !== 'point' || object.def.type !== 'free') return object;
      return { ...object, def: { type: 'free', x: variable.x, y: variable.y } };
    }),
  };
}

function evaluateResiduals(doc: GeometryDocument): { values: number[]; scene: Scene } {
  const scene = evaluateDocument(doc);
  const values = residuals(doc, scene).map((entry) => entry.value);
  return { values, scene };
}

export interface SolveOptions {
  /** Point ids allowed to move; defaults to every free point involved. */
  movable?: Set<string>;
}

/**
 * Solve the document's constraints. When `movable` is supplied only those free
 * points change, which is what happens while a student drags one point.
 */
export function solveConstraints(doc: GeometryDocument, options: SolveOptions = {}): SolveResult {
  if (!doc.constraints.length) return { ok: true, doc, residual: 0 };
  const variables = variablesFor(doc, options.movable);
  if (!variables.length) {
    const { values } = evaluateResiduals(doc);
    const worst = values.reduce((acc, value) => Math.max(acc, Math.abs(value)), 0);
    return worst <= 1e-6
      ? { ok: true, doc, residual: worst }
      : {
          ok: false,
          doc,
          residual: worst,
          message: 'This constraint needs a movable point and none is free to move.',
        };
  }

  let damping = 1e-3;
  let current = withVariableValues(doc, variables);
  let { values } = evaluateResiduals(current);
  let bestNorm = values.reduce((acc, value) => acc + value * value, 0);

  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration += 1) {
    const worst = values.reduce((acc, value) => Math.max(acc, Math.abs(value)), 0);
    if (worst <= TOLERANCE) {
      return { ok: true, doc: current, residual: worst };
    }
    if (!values.length) break;

    // Numeric Jacobian, central differences.
    const rows = values.length;
    const cols = variables.length * 2;
    const jacobian: number[][] = Array.from({ length: rows }, () => new Array(cols).fill(0));
    for (let column = 0; column < cols; column += 1) {
      const variableIndex = Math.floor(column / 2);
      const axis = column % 2 === 0 ? 'x' : 'y';
      const step = 1e-6 * Math.max(1, Math.abs(axis === 'x' ? variables[variableIndex].x : variables[variableIndex].y));
      const original = { ...variables[variableIndex] };
      variables[variableIndex][axis] += step;
      const forward = evaluateResiduals(withVariableValues(current, variables)).values;
      variables[variableIndex][axis] = original[axis] - step;
      const backward = evaluateResiduals(withVariableValues(current, variables)).values;
      variables[variableIndex][axis] = original[axis];
      for (let row = 0; row < rows; row += 1) {
        jacobian[row][column] = ((forward[row] ?? 0) - (backward[row] ?? 0)) / (2 * step);
      }
    }

    // Normal equations (JᵀJ + λI) δ = −Jᵀr
    const normal: number[][] = Array.from({ length: cols }, () => new Array(cols).fill(0));
    const gradient = new Array(cols).fill(0);
    for (let row = 0; row < rows; row += 1) {
      for (let i = 0; i < cols; i += 1) {
        gradient[i] += jacobian[row][i] * values[row];
        for (let j = 0; j < cols; j += 1) normal[i][j] += jacobian[row][i] * jacobian[row][j];
      }
    }
    for (let index = 0; index < cols; index += 1) normal[index][index] += damping;
    const delta = solveLinearSystem(normal, gradient.map((value) => -value));
    if (!delta) {
      damping *= 10;
      if (damping > 1e9) break;
      continue;
    }

    const trial = variables.map((variable, index) => ({
      pointId: variable.pointId,
      x: variable.x + delta[index * 2],
      y: variable.y + delta[index * 2 + 1],
    }));
    const trialDoc = withVariableValues(doc, trial);
    const trialResult = evaluateResiduals(trialDoc);
    const trialNorm = trialResult.values.reduce((acc, value) => acc + value * value, 0);

    if (trialNorm < bestNorm || trialNorm <= TOLERANCE ** 2) {
      variables.splice(0, variables.length, ...trial);
      current = withVariableValues(doc, variables);
      values = trialResult.values;
      bestNorm = trialNorm;
      damping = Math.max(1e-9, damping * 0.4);
    } else {
      damping *= 8;
      if (damping > 1e9) break;
    }
  }

  const worst = values.reduce((acc, value) => Math.max(acc, Math.abs(value)), 0);
  if (worst <= 1e-5) return { ok: true, doc: current, residual: worst };
  return {
    ok: false,
    doc,
    residual: worst,
    message:
      'The constraints cannot all hold at once. Move one of the constrained objects, or remove a constraint before continuing.',
  };
}

export interface DragResult {
  doc: GeometryDocument;
  message?: string;
  /** True when the drag was applied but a constraint had to be approximated. */
  approximate?: boolean;
}

/**
 * Move a point to a target position, keeping attached points on their host
 * object and re-solving the constraint system.
 */
export function dragPoint(
  doc: GeometryDocument,
  scene: Scene,
  pointId: string,
  target: Vec,
): DragResult | null {
  const object = doc.objects.find((entry) => entry.id === pointId);
  if (!object || object.kind !== 'point' || object.fixed || object.locked) return null;

  if (object.def.type === 'on') {
    const host = object.def.object;
    const nextParam = paramFor(doc, scene, host, target);
    if (nextParam === null) return null;
    const nextDoc: GeometryDocument = {
      ...doc,
      objects: doc.objects.map((entry) =>
        entry.id === pointId && entry.kind === 'point' && entry.def.type === 'on'
          ? { ...entry, def: { ...entry.def, param: nextParam } }
          : entry,
      ),
    };
    const solved = solveConstraints(nextDoc);
    return { doc: solved.doc, message: solved.message, approximate: !solved.ok };
  }

  if (object.def.type !== 'free') return null;

  const moved: GeometryDocument = {
    ...doc,
    objects: doc.objects.map((entry) =>
      entry.id === pointId && entry.kind === 'point' && entry.def.type === 'free'
        ? { ...entry, def: { type: 'free', x: target.x, y: target.y } }
        : entry,
    ),
  };
  const movable = new Set([pointId]);
  // Free points already constrained to a fixed position must not be dragged.
  const solved = solveConstraints(moved, { movable });
  if (solved.ok) return { doc: solved.doc };
  // Without constraints the move always stands; with conflicting ones, report.
  if (!doc.constraints.length) return { doc: moved };
  return { doc: moved, message: solved.message, approximate: true };
}

function paramFor(doc: GeometryDocument, scene: Scene, objectId: string, target: Vec): number | null {
  const object = doc.objects.find((entry) => entry.id === objectId);
  if (!object) return null;
  const line = scene.lines.get(objectId);
  if (line) {
    const param = dot(sub(target, line.point), line.dir);
    // A point on a segment or ray cannot be dragged past the host's ends.
    const extent = scene.linear.get(objectId);
    if (extent) {
      if (object.kind === 'segment') return Math.max(0, Math.min(distance(extent.a, extent.b), param));
      if (object.kind === 'ray') return Math.max(0, param);
    }
    return param;
  }
  const circle = scene.circles.get(objectId);
  if (circle) {
    return normalizeAngle(Math.atan2(target.y - circle.centre.y, target.x - circle.centre.x));
  }
  const arc = scene.arcs.get(objectId);
  if (arc) {
    return normalizeAngle(Math.atan2(target.y - arc.centre.y, target.x - arc.centre.x));
  }
  const polygon = scene.polygons.get(objectId);
  if (polygon && polygon.length >= 2) {
    let best = 0;
    let bestGap = Number.POSITIVE_INFINITY;
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index];
      const b = polygon[(index + 1) % polygon.length];
      const ab = sub(b, a);
      const lengthSquared = ab.x * ab.x + ab.y * ab.y;
      const t = lengthSquared > 0 ? ((target.x - a.x) * ab.x + (target.y - a.y) * ab.y) / lengthSquared : 0;
      const clamped = Math.max(0, Math.min(1, t));
      const foot = { x: a.x + ab.x * clamped, y: a.y + ab.y * clamped };
      const gap = distance(foot, target);
      if (gap < bestGap) {
        bestGap = gap;
        best = index + clamped;
      }
    }
    return best;
  }
  return null;
}

/** Describe a constraint for the properties and bottom panels. */
export function describeConstraint(
  constraint: Constraint,
  snapshot: BoardSnapshot,
  formatNumber: (value: number) => string,
): string {
  const labelOf = (id: string) => snapshot.doc.objects.find((entry) => entry.id === id)?.label ?? '?';
  switch (constraint.kind) {
    case 'fixedLength':
      return `${labelOf(constraint.segment)} has fixed length ${formatNumber(constraint.length)}`;
    case 'equalLength':
      return `${labelOf(constraint.first)} and ${labelOf(constraint.second)} have equal length`;
    case 'parallel':
      return `${labelOf(constraint.first)} ∥ ${labelOf(constraint.second)}`;
    case 'perpendicular':
      return `${labelOf(constraint.first)} ⊥ ${labelOf(constraint.second)}`;
    case 'equalAngle':
      return `${labelOf(constraint.first)} and ${labelOf(constraint.second)} are equal`;
    case 'fixedRadius':
      return `${labelOf(constraint.circle)} has fixed radius ${formatNumber(constraint.radius)}`;
    case 'pointOn':
      return `${labelOf(constraint.point)} lies on ${labelOf(constraint.object)}`;
    case 'fixedPoint':
      return `${labelOf(constraint.point)} is fixed`;
    default:
      return 'Constraint';
  }
}

/** Angle helper used by the constraint UI to validate an equal-angle request. */
export function angleValueAt(doc: GeometryDocument, angleId: string): number | null {
  const scene = evaluateDocument(doc);
  const angle = scene.angles.get(angleId);
  if (!angle) return null;
  return angleAt(angle.vertex, angle.a, angle.b);
}
