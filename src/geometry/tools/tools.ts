/**
 * Tool metadata and the click-by-click construction state machine.
 *
 * A tool never draws a shape directly. Each click either picks an existing
 * object or resolves a new point (honouring snap-to-point), and only when the
 * tool has all the inputs it needs does it append a *definition* to the
 * document. That is why moving a parent later updates the construction.
 */

import { Vec, distance } from '../engine/vec';
import { Scene, intersectionPoints } from '../model/evaluate';
import {
  addAngle,
  addArc,
  addCircle,
  addDependentPoint,
  addLinear,
  addMeasure,
  addPoint,
  addPolygon,
  addText,
} from '../model/document';
import { GeometryDocument, GeometryTool } from '../model/types';

export type ToolGroupId = 'navigate' | 'points' | 'lines' | 'circles' | 'angles' | 'shapes' | 'construct' | 'annotate';

export interface ToolDefinition {
  id: GeometryTool;
  label: string;
  glyph: string;
  group: ToolGroupId;
  description: string;
  /** The expected click sequence, shown in the canvas status bar. */
  steps: string;
  shortcut?: string;
}

export const TOOL_GROUPS: Array<{ id: ToolGroupId; label: string }> = [
  { id: 'navigate', label: 'Navigate' },
  { id: 'points', label: 'Points' },
  { id: 'lines', label: 'Lines' },
  { id: 'circles', label: 'Circles and arcs' },
  { id: 'angles', label: 'Angles' },
  { id: 'construct', label: 'Constructions' },
  { id: 'shapes', label: 'Polygons' },
  { id: 'annotate', label: 'Measure and label' },
];

export const TOOLS: ToolDefinition[] = [
  { id: 'select', label: 'Select', glyph: '⌖', group: 'navigate', description: 'Select objects, drag points and open their properties.', steps: 'Click an object to select it. Shift-click adds to the selection. Drag a free point to move it.', shortcut: 'V' },
  { id: 'move', label: 'Pan', glyph: '✥', group: 'navigate', description: 'Move the visible part of the plane without changing the construction.', steps: 'Drag anywhere on the canvas to pan. Scroll to zoom.', shortcut: 'H' },
  { id: 'point', label: 'Point', glyph: '•', group: 'points', description: 'Place a free point, or attach a point to a line, circle, arc or polygon edge.', steps: 'Click the canvas. Clicking a line or circle attaches the point to it, so it stays on that object.', shortcut: 'P' },
  { id: 'intersection', label: 'Intersection', glyph: '✕', group: 'points', description: 'Create the point where two lines, segments, rays or circles meet.', steps: 'Click the first object, then the second.' },
  { id: 'midpoint', label: 'Midpoint', glyph: '⋅', group: 'points', description: 'Construct the midpoint of two points or of a segment.', steps: 'Click a segment, or click two points.', shortcut: 'M' },
  { id: 'line', label: 'Line', glyph: '╱', group: 'lines', description: 'Draw an infinite straight line through two points.', steps: 'Click two points. Clicking empty space creates the point.' },
  { id: 'segment', label: 'Segment', glyph: '—', group: 'lines', description: 'Draw a segment with two defined endpoints.', steps: 'Click the two endpoints.', shortcut: 'S' },
  { id: 'ray', label: 'Ray', glyph: '→', group: 'lines', description: 'Draw a ray from an endpoint through a second point.', steps: 'Click the endpoint, then a point it passes through.' },
  { id: 'vector', label: 'Vector', glyph: '↗', group: 'lines', description: 'Draw a vector with direction and magnitude.', steps: 'Click the tail, then the head.' },
  { id: 'perpendicular', label: 'Perpendicular', glyph: '⊥', group: 'construct', description: 'Construct a line through a point at right angles to a line.', steps: 'Click a point and a line, in either order.', shortcut: 'L' },
  { id: 'parallel', label: 'Parallel', glyph: '∥', group: 'construct', description: 'Construct a line through a point parallel to a line.', steps: 'Click a point and a line, in either order.' },
  { id: 'perpendicularBisector', label: 'Perp. bisector', glyph: '⫲', group: 'construct', description: 'Construct the perpendicular bisector of a segment.', steps: 'Click two points, or a segment.' },
  { id: 'angleBisector', label: 'Angle bisector', glyph: '∠', group: 'construct', description: 'Construct the internal bisector of an angle.', steps: 'Click a point on one arm, the vertex, then a point on the other arm.' },
  { id: 'circle', label: 'Circle', glyph: '○', group: 'circles', description: 'Draw a circle from its centre and a point on it.', steps: 'Click the centre, then a point on the circumference.', shortcut: 'C' },
  { id: 'circleThree', label: 'Circle through 3', glyph: '◎', group: 'circles', description: 'Construct the unique circle through three points.', steps: 'Click three points. Collinear points are refused with an explanation.' },
  { id: 'compass', label: 'Compass', glyph: '⊘', group: 'circles', description: 'Plant the needle, set the width by point or by exact length, sweep, then click to draw the arc. Ctrl-click keeps it planted.', steps: 'Click the centre, then the width point (or use a set width), sweep, and click. Hold Ctrl on that click to keep the same centre for another arc.' },
  { id: 'arc', label: 'Arc', glyph: '◜', group: 'circles', description: 'Draw the arc through three points, or between two points on a circle.', steps: 'Click the start point, a point on the arc, then the end point.' },
  { id: 'angle', label: 'Angle', glyph: '∡', group: 'angles', description: 'Measure the angle at a vertex with its arc and value.', steps: 'Click a point on one arm, the vertex, then a point on the other arm.', shortcut: 'A' },
  { id: 'polygon', label: 'Polygon', glyph: '⬠', group: 'shapes', description: 'Draw a polygon vertex by vertex, then close it.', steps: 'Click each vertex. Click the first vertex again, or press Enter, to close.' },
  { id: 'triangle', label: 'Triangle', glyph: '△', group: 'shapes', description: 'Draw a triangle from three vertices.', steps: 'Click three points.' },
  { id: 'rectangle', label: 'Rectangle', glyph: '▭', group: 'shapes', description: 'Draw a rectangle from one side and the other side; it stays rectangular when dragged.', steps: 'Click the two ends of one side, then a point that sets the other side.' },
  { id: 'square', label: 'Square', glyph: '□', group: 'shapes', description: 'Draw a square on a side; it stays square when either end moves.', steps: 'Click the two ends of one side.' },
  { id: 'regular', label: 'Regular polygon', glyph: '⬡', group: 'shapes', description: 'Construct a regular polygon from its centre, a vertex and a side count.', steps: 'Set the side count, click the centre, move to preview the polygon, then click a vertex. [ and ] adjust the count.' },
  { id: 'locus', label: 'Locus', glyph: '∿', group: 'annotate', description: 'Sample the path traced by a dependent point as a driver point moves.', steps: 'Click the dependent point, then the free point that drives it.' },
  { id: 'text', label: 'Text', glyph: 'T', group: 'annotate', description: 'Place a text label on the canvas.', steps: 'Click where the label should go, then type it.' },
  { id: 'trace', label: 'Trace', glyph: '⌁', group: 'annotate', description: 'Record the path of a point while you drag it.', steps: 'Turn trace on, then drag a point. The trail is a record, not a computed locus.' },
];

export const TOOL_BY_ID: Record<GeometryTool, ToolDefinition> = Object.fromEntries(
  TOOLS.map((tool) => [tool.id, tool]),
) as Record<GeometryTool, ToolDefinition>;

export interface Pick {
  point: Vec;
  pointId?: string;
  objectId?: string;
  /** Compass only: keep the needle planted after drawing this arc. */
  keepCompass?: boolean;
}

export interface ToolSession {
  tool: GeometryTool;
  picks: string[];
  /** Accumulated point ids for the polygon-style tools. */
  vertices: string[];
  cursor: Vec | null;
  message?: string;
  /** Text being placed by the text tool. */
  pendingText?: { at: Vec };
  /** Dependent and driver ids chosen by the locus tool. */
  locus?: { dependent: string; driver: string };
  /** Compass after its centre and width are set; sweep grows as the mouse turns. */
  compass?: { centre: string; through: string; sweep: number };
}

export function beginSession(tool: GeometryTool): ToolSession {
  return { tool, picks: [], vertices: [], cursor: null };
}

export interface ToolParams {
  sides: number;
  angleDegrees: number;
  reflex: boolean;
  /** Compass radius in plane units; 0 means the width is set by clicking a point. */
  compassRadius: number;
}

export const DEFAULT_PARAMS: ToolParams = { sides: 5, angleDegrees: 60, reflex: false, compassRadius: 0 };

export interface ToolResult {
  doc: GeometryDocument;
  session: ToolSession;
  /** A construction log line when the tool completed an object. */
  event?: string;
  /** A refusal the student must see. */
  error?: string;
  /** Objects to select after completion. */
  select?: string[];
}

function finish(session: ToolSession, result: Omit<ToolResult, 'session'>): ToolResult {
  return { ...result, session: beginSession(session.tool) };
}

const HOST_KINDS = new Set(['line', 'segment', 'ray', 'circle', 'arc', 'polygon']);

/** Turn a pick into a point id, creating or attaching a point when needed. */
function resolvePoint(
  doc: GeometryDocument,
  scene: Scene,
  pick: Pick,
): { doc: GeometryDocument; id: string; created: boolean } {
  if (pick.pointId) return { doc, id: pick.pointId, created: false };
  if (pick.objectId) {
    const host = doc.objects.find((object) => object.id === pick.objectId);
    if (host && HOST_KINDS.has(host.kind)) {
      const param = paramForPick(scene, doc, pick.objectId, pick.point);
      const created = addDependentPoint(doc, { type: 'on', object: pick.objectId, param });
      return { doc: created.doc, id: created.id, created: true };
    }
  }
  const created = addPoint(doc, pick.point);
  return { doc: created.doc, id: created.id, created: true };
}

function paramForPick(scene: Scene, doc: GeometryDocument, objectId: string, point: Vec): number {
  const line = scene.lines.get(objectId);
  if (line) {
    return (point.x - line.point.x) * line.dir.x + (point.y - line.point.y) * line.dir.y;
  }
  const circle = scene.circles.get(objectId);
  if (circle) {
    const angle = Math.atan2(point.y - circle.centre.y, point.x - circle.centre.x);
    return angle < 0 ? angle + Math.PI * 2 : angle;
  }
  const arc = scene.arcs.get(objectId);
  if (arc) {
    const angle = Math.atan2(point.y - arc.centre.y, point.x - arc.centre.x);
    return angle < 0 ? angle + Math.PI * 2 : angle;
  }
  const polygon = scene.polygons.get(objectId);
  if (polygon && polygon.length >= 2) {
    let bestIndex = 0;
    let bestLocal = 0;
    let bestGap = Number.POSITIVE_INFINITY;
    polygon.forEach((a, index) => {
      const b = polygon[(index + 1) % polygon.length];
      const ab = { x: b.x - a.x, y: b.y - a.y };
      const lengthSquared = ab.x * ab.x + ab.y * ab.y;
      const t = lengthSquared > 0 ? ((point.x - a.x) * ab.x + (point.y - a.y) * ab.y) / lengthSquared : 0;
      const clamped = Math.max(0, Math.min(1, t));
      const foot = { x: a.x + ab.x * clamped, y: a.y + ab.y * clamped };
      const gap = distance(foot, point);
      if (gap < bestGap) {
        bestGap = gap;
        bestIndex = index;
        bestLocal = clamped;
      }
    });
    return bestIndex + bestLocal;
  }
  void doc;
  return 0;
}

function lineIdFor(doc: GeometryDocument, ids: string[]): string | undefined {
  return ids.find((id) => {
    const object = doc.objects.find((entry) => entry.id === id);
    return object && (object.kind === 'line' || object.kind === 'segment' || object.kind === 'ray' || object.kind === 'vector');
  });
}

function pointIdFor(doc: GeometryDocument, ids: string[]): string | undefined {
  return ids.find((id) => doc.objects.find((entry) => entry.id === id)?.kind === 'point');
}

/** Apply one click of the active tool. */
export function applyClick(
  doc: GeometryDocument,
  scene: Scene,
  session: ToolSession,
  pick: Pick,
  params: ToolParams,
): ToolResult {
  const tool = session.tool;

  if (tool === 'point') {
    if (pick.objectId && HOST_KINDS.has(doc.objects.find((object) => object.id === pick.objectId)?.kind ?? '')) {
      const param = paramForPick(scene, doc, pick.objectId, pick.point);
      const created = addDependentPoint(doc, { type: 'on', object: pick.objectId, param });
      return finish(session, { doc: created.doc, event: 'Point placed on an object', select: [created.id] });
    }
    const created = addPoint(doc, pick.point);
    return finish(session, { doc: created.doc, event: 'Free point placed', select: [created.id] });
  }

  if (tool === 'text') {
    return { doc, session: { ...session, pendingText: { at: pick.point }, message: 'Type the label, then place it.' } };
  }

  if (tool === 'intersection') {
    if (!pick.objectId) {
      return { doc, session: { ...session, message: 'Click a line, segment, ray or circle.' } };
    }
    if (session.picks.includes(pick.objectId)) {
      return { doc, session: { ...session, message: 'Choose a second, different object.' } };
    }
    const picks = [...session.picks, pick.objectId];
    if (picks.length < 2) {
      return { doc, session: { ...session, picks, message: 'Now click the second object.' } };
    }
    const candidates = intersectionPoints(doc, scene, picks[0], picks[1]);
    if (!candidates.length) {
      return {
        doc,
        session: { ...session, picks: [], message: 'Those objects do not meet, so there is no intersection to construct.' },
      };
    }
    // The instrument takes the crossing nearest the click, not just the first
    // one the solver finds, so clicking the other crossing gives the other point.
    let index = 0;
    let nearest = Number.POSITIVE_INFINITY;
    candidates.forEach((candidate, position) => {
      const gap = distance(candidate, pick.point);
      if (gap < nearest) {
        nearest = gap;
        index = position;
      }
    });
    const created = addDependentPoint(doc, { type: 'intersection', first: picks[0], second: picks[1], index });
    return finish(session, { doc: created.doc, event: 'Intersection point constructed', select: [created.id] });
  }

  if (tool === 'midpoint') {
    if (pick.objectId && !pick.pointId) {
      const object = doc.objects.find((entry) => entry.id === pick.objectId);
      if (object?.kind === 'segment' && object.def.type === 'twoPoints') {
        const created = addDependentPoint(doc, { type: 'midpoint', a: object.def.a, b: object.def.b });
        return finish(session, { doc: created.doc, event: 'Midpoint constructed', select: [created.id] });
      }
    }
    const resolved = resolvePoint(doc, scene, pick);
    const picks = [...session.picks, resolved.id];
    if (picks.length < 2) return { doc: resolved.doc, session: { ...session, picks, message: 'Now click the second point.' } };
    const created = addDependentPoint(resolved.doc, { type: 'midpoint', a: picks[0], b: picks[1] });
    return finish(session, { doc: created.doc, event: 'Midpoint constructed', select: [created.id] });
  }

  if (tool === 'line' || tool === 'segment' || tool === 'ray' || tool === 'vector') {
    const resolved = resolvePoint(doc, scene, pick);
    const picks = [...session.picks, resolved.id];
    if (picks.length < 2) {
      return { doc: resolved.doc, session: { ...session, picks, message: 'Now click the second point.' } };
    }
    const created = addLinear(resolved.doc, tool, { type: 'twoPoints', a: picks[0], b: picks[1] });
    return finish(session, { doc: created.doc, event: `${tool[0].toUpperCase()}${tool.slice(1)} drawn`, select: [created.id] });
  }

  if (tool === 'circle') {
    const resolved = resolvePoint(doc, scene, pick);
    const picks = [...session.picks, resolved.id];
    if (picks.length < 2) {
      return { doc: resolved.doc, session: { ...session, picks, message: 'Now click a point on the circumference.' } };
    }
    const created = addCircle(resolved.doc, { type: 'centrePoint', centre: picks[0], through: picks[1] });
    return finish(session, { doc: created.doc, event: 'Circle constructed from centre and circumference point', select: [created.id] });
  }

  if (tool === 'circleThree' || tool === 'arc') {
    const resolved = resolvePoint(doc, scene, pick);
    const picks = [...session.picks, resolved.id];
    const needed = 3;
    if (picks.length < needed) {
      return {
        doc: resolved.doc,
        session: { ...session, picks, message: `Point ${picks.length} of ${needed}. Click the next point.` },
      };
    }
    if (tool === 'circleThree') {
      const created = addCircle(resolved.doc, { type: 'threePoints', a: picks[0], b: picks[1], c: picks[2] });
      return finish(session, { doc: created.doc, event: 'Circle through three points constructed', select: [created.id] });
    }
    const created = addArc(resolved.doc, { type: 'threePoints', a: picks[0], b: picks[1], c: picks[2] });
    return finish(session, { doc: created.doc, event: 'Arc constructed through three points', select: [created.id] });
  }

  if (tool === 'compass') {
    if (!session.compass) {
      const resolved = resolvePoint(doc, scene, pick);
      const picks = [...session.picks, resolved.id];
      if (picks.length < 2) {
        if (params.compassRadius > 0) {
          // An exact width needs no width click: place the width point at that
          // distance, so the radius is precise to the numbers the user entered.
          const width = addPoint(resolved.doc, {
            x: pick.point.x + params.compassRadius,
            y: pick.point.y,
          });
          return {
            doc: width.doc,
            session: {
              ...session,
              picks: [resolved.id, width.id],
              compass: { centre: resolved.id, through: width.id, sweep: 0 },
              message: `Compass width set to ${params.compassRadius}. Sweep the compass, then click to draw the arc.`,
            },
          };
        }
        return {
          doc: resolved.doc,
          session: { ...session, picks, message: 'Now click a point that sets the compass width.' },
        };
      }
      // The needle is planted and the width is fixed; from here the compass
      // swings, which is why the next mouse movement draws an arc preview.
      return {
        doc: resolved.doc,
        session: {
          ...session,
          picks,
          compass: { centre: picks[0], through: picks[1], sweep: 0 },
          message: 'Sweep the compass with the mouse, then click to draw the arc.',
        },
      };
    }
    const compass = session.compass;
    const centre = scene.points.get(compass.centre);
    const through = scene.points.get(compass.through);
    if (!centre || !through) {
      return { doc, session: { ...session, message: 'The compass centre or width point is missing.' } };
    }
    let sweep = compass.sweep;
    if (Math.abs(sweep) < 1e-3) {
      // A click without a visible sweep still draws towards the clicked direction.
      const start = Math.atan2(through.y - centre.y, through.x - centre.x);
      const end = Math.atan2(pick.point.y - centre.y, pick.point.x - centre.x);
      sweep = Math.atan2(Math.sin(end - start), Math.cos(end - start));
    }
    if (Math.abs(sweep) < 1e-3) {
      return { doc, session: { ...session, message: 'Sweep the compass away from the width point before clicking.' } };
    }
    const created = addArc(doc, { type: 'compass', centre: compass.centre, through: compass.through, sweep });
    if (pick.keepCompass) {
      // The needle stays in the paper: keep the same centre and width, reset the
      // sweep so the next movement draws another arc.
      return {
        doc: created.doc,
        session: {
          ...beginSession('compass'),
          picks: [compass.centre, compass.through],
          compass: { ...compass, sweep: 0 },
          message: 'Compass still planted. Sweep and click again, or click without Ctrl to finish.',
        },
        event: 'Compass arc drawn',
        select: [created.id],
      };
    }
    return finish(session, { doc: created.doc, event: 'Compass arc drawn', select: [created.id] });
  }

  if (tool === 'perpendicular' || tool === 'parallel') {
    let nextDoc = doc;
    const ids = [...session.picks];
    const clickedLine = pick.objectId && lineIdFor(doc, [pick.objectId]) ? pick.objectId : undefined;
    if (clickedLine) {
      if (!ids.includes(clickedLine)) ids.push(clickedLine);
    } else {
      // A click on empty space asks for a point, exactly as the line tools do.
      const resolved = resolvePoint(doc, scene, pick);
      nextDoc = resolved.doc;
      if (!ids.includes(resolved.id)) ids.push(resolved.id);
    }
    const lineId = lineIdFor(nextDoc, ids);
    const pointId = pointIdFor(nextDoc, ids);
    if (lineId && pointId) {
      const created = addLinear(nextDoc, 'line', {
        type: tool,
        through: pointId,
        line: lineId,
      });
      return finish(session, {
        doc: created.doc,
        event: tool === 'perpendicular' ? 'Perpendicular line constructed' : 'Parallel line constructed',
        select: [created.id],
      });
    }
    return {
      doc: nextDoc,
      session: {
        ...session,
        picks: ids.filter(Boolean),
        message: lineId ? 'Now click the point the line must pass through.' : pointId ? 'Now click the line it must relate to.' : 'Click a point and a line.',
      },
    };
  }

  if (tool === 'perpendicularBisector') {
    if (pick.objectId && !pick.pointId) {
      const object = doc.objects.find((entry) => entry.id === pick.objectId);
      if (object?.kind === 'segment' && object.def.type === 'twoPoints') {
        const created = addLinear(doc, 'line', { type: 'perpendicularBisector', a: object.def.a, b: object.def.b });
        return finish(session, { doc: created.doc, event: 'Perpendicular bisector constructed', select: [created.id] });
      }
    }
    const resolved = resolvePoint(doc, scene, pick);
    const picks = [...session.picks, resolved.id];
    if (picks.length < 2) return { doc: resolved.doc, session: { ...session, picks, message: 'Now click the second endpoint.' } };
    const created = addLinear(resolved.doc, 'line', { type: 'perpendicularBisector', a: picks[0], b: picks[1] });
    return finish(session, { doc: created.doc, event: 'Perpendicular bisector constructed', select: [created.id] });
  }

  if (tool === 'angle' || tool === 'angleBisector') {
    const resolved = resolvePoint(doc, scene, pick);
    const picks = [...session.picks, resolved.id];
    if (picks.length < 3) {
      return {
        doc: resolved.doc,
        session: { ...session, picks, message: picks.length === 1 ? 'Now the vertex.' : 'Now a point on the other arm.' },
      };
    }
    if (tool === 'angle') {
      const created = addAngle(resolved.doc, picks[0], picks[1], picks[2], params.reflex);
      return finish(session, { doc: created.doc, event: 'Angle measured', select: [created.id] });
    }
    const created = addLinear(resolved.doc, 'line', { type: 'angleBisector', a: picks[0], vertex: picks[1], b: picks[2] });
    return finish(session, { doc: created.doc, event: 'Angle bisector constructed', select: [created.id] });
  }

  if (tool === 'polygon' || tool === 'triangle') {
    const resolved = resolvePoint(doc, scene, pick);
    if (!resolved.created && session.vertices.includes(resolved.id)) {
      if (session.vertices.length < 3) {
        return { doc: resolved.doc, session: { ...session, message: 'A polygon needs at least three vertices.' } };
      }
      const created = addPolygon(resolved.doc, { type: 'vertices', points: session.vertices });
      return finish(session, { doc: created.doc, event: `Polygon closed with ${session.vertices.length} vertices`, select: [created.id] });
    }
    const vertices = [...session.vertices, resolved.id];
    if (tool === 'triangle' && vertices.length === 3) {
      const created = addPolygon(resolved.doc, { type: 'vertices', points: vertices });
      return finish(session, { doc: created.doc, event: 'Triangle constructed', select: [created.id] });
    }
    return {
      doc: resolved.doc,
      session: { ...session, vertices, cursor: pick.point, message: `${vertices.length} vertices. Click the first vertex or press Enter to close.` },
    };
  }

  if (tool === 'rectangle' || tool === 'square') {
    const resolved = resolvePoint(doc, scene, pick);
    const picks = [...session.picks, resolved.id];
    if (picks.length < 2) {
      return {
        doc: resolved.doc,
        session: { ...session, picks, message: 'Now click the other end of one side.' },
      };
    }
    if (tool === 'rectangle' && picks.length < 3) {
      // The side alone fixes one dimension; a third point fixes the other, so the
      // rectangle can be tilted like a real drawn rectangle.
      return {
        doc: resolved.doc,
        session: { ...session, picks, message: 'Now click a point to set the other side.' },
      };
    }
    const created = tool === 'rectangle'
      ? addPolygon(resolved.doc, { type: 'rectangle', a: picks[0], b: picks[1], c: picks[2] })
      : addPolygon(resolved.doc, { type: 'square', a: picks[0], b: picks[1] });
    return finish(session, {
      doc: created.doc,
      event: tool === 'rectangle' ? 'Rectangle constructed' : 'Square constructed',
      select: [created.id],
    });
  }

  if (tool === 'regular') {
    const sides = Math.max(3, Math.min(24, Math.round(params.sides)));
    const resolved = resolvePoint(doc, scene, pick);
    const picks = [...session.picks, resolved.id];
    if (picks.length < 2) return { doc: resolved.doc, session: { ...session, picks, message: 'Now click a vertex of the polygon.' } };
    const created = addPolygon(resolved.doc, { type: 'regular', centre: picks[0], vertex: picks[1], sides });
    return finish(session, { doc: created.doc, event: `Regular ${sides}-sided polygon constructed`, select: [created.id] });
  }

  if (tool === 'locus') {
    const resolved = resolvePoint(doc, scene, pick);
    const id = resolved.id;
    if (!session.locus) {
      return {
        doc: resolved.doc,
        session: {
          ...session,
          locus: { dependent: id, driver: '' },
          message: 'Now click the free point that will drive it.',
        },
      };
    }
    return {
      doc: resolved.doc,
      session: {
        ...session,
        locus: { dependent: session.locus.dependent, driver: id },
        message: 'Locus points chosen: open the Locus tab to sample the path.',
      },
      event: 'Locus driver chosen',
    };
  }

  return { doc, session };
}

/** Add a measurement of whatever is selected, used by the properties panel. */
export function measureSelection(
  doc: GeometryDocument,
  scene: Scene,
  selection: string[],
): { doc: GeometryDocument; event?: string; error?: string } {
  const objects = selection
    .map((id) => doc.objects.find((entry) => entry.id === id))
    .filter((object): object is NonNullable<typeof object> => Boolean(object));
  if (objects.length === 2 && objects.every((object) => object.kind === 'point')) {
    const created = addMeasure(doc, { type: 'distance', a: objects[0].id, b: objects[1].id });
    return { doc: created.doc, event: `Distance between ${objects[0].label} and ${objects[1].label}` };
  }
  if (objects.length === 1) {
    const object = objects[0];
    if (object.kind === 'segment' || object.kind === 'line' || object.kind === 'ray' || object.kind === 'vector') {
      const created = addMeasure(doc, { type: 'length', object: object.id });
      return { doc: created.doc, event: `Length of ${object.label}` };
    }
    if (object.kind === 'angle') {
      const created = addMeasure(doc, { type: 'angle', object: object.id });
      return { doc: created.doc, event: `Angle ${object.label}` };
    }
    if (object.kind === 'polygon') {
      const created = addMeasure(doc, { type: 'area', object: object.id });
      const perimeterMeasure = addMeasure(created.doc, { type: 'perimeter', object: object.id });
      return { doc: perimeterMeasure.doc, event: `Area and perimeter of ${object.label}` };
    }
    if (object.kind === 'circle') {
      const created = addMeasure(doc, { type: 'circumference', object: object.id });
      return { doc: created.doc, event: `Circumference of ${object.label}` };
    }
  }
  void scene;
  return { doc, error: 'Select a segment, polygon, circle, angle, or two points to measure.' };
}

export function placeText(doc: GeometryDocument, at: Vec, value: string): { doc: GeometryDocument; event?: string; error?: string } {
  const trimmed = value.trim().slice(0, 240);
  if (!trimmed) return { doc, error: 'Type some text before placing the label.' };
  const created = addText(doc, at, trimmed);
  return { doc: created.doc, event: 'Text label placed' };
}

/** Status line for the active tool. */
export function sessionHint(session: ToolSession): string {
  const tool = TOOL_BY_ID[session.tool];
  return session.message ?? tool.steps;
}
