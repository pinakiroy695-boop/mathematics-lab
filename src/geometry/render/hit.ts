/**
 * Hit testing in screen space.
 *
 * The board does its own picking rather than relying on shape-level pointer
 * events, because a construction needs to know *which* object was clicked and
 * with what priority (points over lines over areas), and because the same code
 * must work for touch.
 */

import { distance } from '../engine/vec';
import { Scene } from '../model/evaluate';
import { GeometryDocument } from '../model/types';
import { Projection, toScreen } from './view';

export type HitKind = 'point' | 'object' | 'instrument-a' | 'instrument-b';

export interface Hit {
  id: string;
  kind: HitKind;
}

function distanceToSegment(point: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared < 1e-9) return distance(point, a);
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (a.x + dx * t), point.y - (a.y + dy * t));
}

function insidePolygon(points: Array<{ x: number; y: number }>, point: { x: number; y: number }): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const a = points[i];
    const b = points[j];
    if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y || 1e-9) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

export function hitTest(
  doc: GeometryDocument,
  scene: Scene,
  projection: Projection,
  screen: { x: number; y: number },
  tolerance = 10,
  instrumentHandles: Array<{ id: HitKind; at: { x: number; y: number } }> = [],
): Hit | null {
  for (const handle of instrumentHandles) {
    if (distance(handle.at, screen) <= 14) return { id: handle.id, kind: handle.id };
  }

  // Points win over everything else, then objects in reverse creation order so
  // the most recently drawn object is the one picked.
  let bestPoint: { id: string; gap: number } | null = null;
  for (const [id, point] of scene.points) {
    const object = doc.objects.find((entry) => entry.id === id);
    if (!object || !object.visible) continue;
    const gap = distance(toScreen(projection, point), screen);
    if (gap <= tolerance + 4 && (!bestPoint || gap < bestPoint.gap)) bestPoint = { id, gap };
  }
  if (bestPoint) return { id: bestPoint.id, kind: 'point' };

  const ordered = [...doc.objects].reverse();
  for (const object of ordered) {
    if (!object.visible || object.kind === 'point') continue;

    if (object.kind === 'line' || object.kind === 'segment' || object.kind === 'ray' || object.kind === 'vector') {
      const extent = scene.linear.get(object.id);
      if (!extent) continue;
      const a = toScreen(projection, extent.a);
      const b = toScreen(projection, extent.b);
      if (distanceToSegment(screen, a, b) <= tolerance) return { id: object.id, kind: 'object' };
    }

    if (object.kind === 'circle') {
      const circle = scene.circles.get(object.id);
      if (!circle) continue;
      const centre = toScreen(projection, circle.centre);
      const gap = Math.abs(distance(centre, screen) - circle.radius * doc.viewport.scale);
      if (gap <= tolerance) return { id: object.id, kind: 'object' };
    }

    if (object.kind === 'arc') {
      const arc = scene.arcs.get(object.id);
      if (!arc) continue;
      const points = arc.points.map((point) => toScreen(projection, point));
      for (let index = 1; index < points.length; index += 1) {
        if (distanceToSegment(screen, points[index - 1], points[index]) <= tolerance) {
          return { id: object.id, kind: 'object' };
        }
      }
    }

    if (object.kind === 'polygon') {
      const vertices = scene.polygons.get(object.id)?.map((point) => toScreen(projection, point));
      if (!vertices || vertices.length < 2) continue;
      for (let index = 0; index < vertices.length; index += 1) {
        if (distanceToSegment(screen, vertices[index], vertices[(index + 1) % vertices.length]) <= tolerance) {
          return { id: object.id, kind: 'object' };
        }
      }
      if (insidePolygon(vertices, screen)) return { id: object.id, kind: 'object' };
    }

    if (object.kind === 'angle') {
      const angle = scene.angles.get(object.id);
      if (!angle) continue;
      const vertex = toScreen(projection, angle.vertex);
      if (distance(vertex, screen) <= 22) return { id: object.id, kind: 'object' };
      const first = toScreen(projection, angle.a);
      const second = toScreen(projection, angle.b);
      if (distanceToSegment(screen, vertex, first) <= 6 || distanceToSegment(screen, vertex, second) <= 6) {
        return { id: object.id, kind: 'object' };
      }
    }

    if (object.kind === 'measure') {
      const anchor = measureAnchorFor(doc, object.id, scene, projection);
      if (anchor && distance(anchor, screen) <= 28) return { id: object.id, kind: 'object' };
    }

    if (object.kind === 'text') {
      const text = scene.texts.get(object.id);
      if (!text) continue;
      const anchor = toScreen(projection, text.point);
      if (distance({ x: anchor.x + 20, y: anchor.y - 4 }, screen) <= 34) return { id: object.id, kind: 'object' };
    }
  }

  return null;
}

function measureAnchorFor(
  doc: GeometryDocument,
  id: string,
  scene: Scene,
  projection: Projection,
): { x: number; y: number } | null {
  const object = doc.objects.find((entry) => entry.id === id);
  if (!object) return null;
  const anchor = requireMeasureAnchor(object, doc, scene, projection);
  return anchor;
}

function requireMeasureAnchor(
  object: import('../model/types').GeometryObject,
  doc: GeometryDocument,
  scene: Scene,
  projection: Projection,
): { x: number; y: number } | null {
  if (object.kind !== 'measure') return null;
  const def = object.def;
  if (def.type === 'distance') {
    const a = scene.points.get(def.a);
    const b = scene.points.get(def.b);
    if (!a || !b) return null;
    const screenA = toScreen(projection, a);
    const screenB = toScreen(projection, b);
    return { x: (screenA.x + screenB.x) / 2, y: (screenA.y + screenB.y) / 2 - 10 };
  }
  if (def.type === 'angle') {
    const angle = scene.angles.get(def.object);
    if (!angle) return null;
    const vertex = toScreen(projection, angle.vertex);
    return { x: vertex.x, y: vertex.y + 26 };
  }
  const linear = scene.linear.get(def.object);
  if (linear) {
    const a = toScreen(projection, linear.a);
    const b = toScreen(projection, linear.b);
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 12 };
  }
  const polygon = scene.polygons.get(def.object);
  if (polygon?.length) {
    const screen = toScreen(projection, polygon.reduce((acc, point) => ({ x: acc.x + point.x / polygon.length, y: acc.y + point.y / polygon.length }), { x: 0, y: 0 }));
    return { x: screen.x, y: screen.y + 14 };
  }
  void doc;
  return null;
}
