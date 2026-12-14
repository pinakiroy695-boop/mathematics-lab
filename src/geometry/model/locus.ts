/**
 * Locus sampling.
 *
 * A locus is *computed*, not traced: the driving point is moved through a
 * parameter sweep, the whole construction is re-evaluated at each step, and the
 * dependent point's positions are collected. Trace mode is separate and stores
 * the raw path of a dragged point, which is why the two are labelled
 * differently in the interface.
 */

import { evaluateDocument } from './evaluate';
import { GeometryDocument, GeometryObject } from './types';
import { Vec, distance } from '../engine/vec';
import { BoardSnapshot } from './types';

export type LocusDriver =
  | { kind: 'circle'; centre: Vec; radius: number; from: number; to: number }
  | { kind: 'segment'; from: Vec; to: Vec }
  | { kind: 'parametric'; step: number; steps: number };

export interface LocusResult {
  points: Vec[];
  /** Marched path, gaps where the dependent point was undefined. */
  gaps: number[];
  closed: boolean;
  samples: number;
  /** True when every sample evaluated. */
  complete: boolean;
}

/** A locus that only exists when the dependent point is defined. */
export function computeLocus(
  doc: GeometryDocument,
  dependentPointId: string,
  driverPointId: string,
  driver: LocusDriver,
  steps = 240,
): LocusResult | null {
  const object = doc.objects.find((entry) => entry.id === driverPointId);
  if (!object || object.kind !== 'point' || object.def.type !== 'free') return null;
  const samples = Math.max(8, Math.min(2000, steps));
  const points: Vec[] = [];
  const gaps: number[] = [];
  let complete = true;

  for (let index = 0; index <= samples; index += 1) {
    const t = index / samples;
    let position: Vec;
    if (driver.kind === 'circle') {
      const angle = driver.from + (driver.to - driver.from) * t;
      const centre = driver.centre;
      position = {
        x: centre.x + driver.radius * Math.cos(angle),
        y: centre.y + driver.radius * Math.sin(angle),
      };
    } else if (driver.kind === 'segment') {
      position = {
        x: driver.from.x + (driver.to.x - driver.from.x) * t,
        y: driver.from.y + (driver.to.y - driver.from.y) * t,
      };
    } else {
      position = { x: driver.step * index, y: driver.step * index };
    }

    const nextDoc: GeometryDocument = {
      ...doc,
      objects: doc.objects.map((entry) =>
        entry.id === driverPointId && entry.kind === 'point' && entry.def.type === 'free'
          ? { ...entry, def: { type: 'free', x: position.x, y: position.y } }
          : entry,
      ),
    };
    const scene = evaluateDocument(nextDoc);
    const dependent = scene.points.get(dependentPointId);
    if (!dependent) {
      complete = false;
      if (points.length) {
        gaps.push(points.length - 1);
      }
      continue;
    }
    if (points.length) {
      const previous = points[points.length - 1];
      if (distance(previous, dependent) > 1e-6) points.push(dependent);
    } else {
      points.push(dependent);
    }
  }

  const closed =
    points.length > 2 && distance(points[0], points[points.length - 1]) <= 1e-6;
  return { points, gaps: [...new Set(gaps)], closed, samples: samples + 1, complete };
}

/** Trace points recorded while dragging, stored with the board, not in the doc. */
export interface TraceState {
  pointId: string;
  points: Vec[];
}

export function appendTrace(trace: TraceState, point: Vec, limit = 2400): TraceState {
  const last = trace.points[trace.points.length - 1];
  if (last && distance(last, point) < 1e-4) return trace;
  const points = [...trace.points, point];
  return { ...trace, points: points.slice(-limit) };
}

/** Summary for the bottom panel. */
export function describeLocus(result: LocusResult | null): string {
  if (!result) return 'Select a movable point and a dependent point to sample a locus.';
  if (result.points.length < 2) return 'The dependent point was never defined along this path.';
  const note = result.closed ? 'closed curve' : 'open path';
  return `${result.points.length} computed positions across ${result.samples} parameter values (${note})${result.complete ? '' : '; some values were undefined'}`;
}

/** Find the free ancestor that a dependent point ultimately depends on. */
export function driverCandidates(doc: GeometryDocument): GeometryObject[] {
  return doc.objects.filter(
    (object) => object.kind === 'point' && object.def.type === 'free' && !object.fixed && !object.locked,
  );
}

/** Export a locus as CSV rows, honest about its sampled nature. */
export function locusCsv(result: LocusResult): string {
  const rows = ['index,x,y'];
  result.points.forEach((point, index) => {
    rows.push(`${index},${point.x.toFixed(6)},${point.y.toFixed(6)}`);
  });
  return rows.join('\n');
}

/** Snapshot of the document used when the locus panel needs labels. */
export function pointLabel(snapshot: BoardSnapshot, id: string): string {
  return snapshot.doc.objects.find((object) => object.id === id)?.label ?? 'point';
}
