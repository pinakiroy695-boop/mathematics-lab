import { describe, expect, it } from 'vitest';
import { angleAt } from '../src/geometry/engine/angles';
import { distance } from '../src/geometry/engine/vec';
import { pointLineDistance } from '../src/geometry/engine/lines';
import { dragPoint, solveConstraints } from '../src/geometry/model/constraints';
import {
  addAngle,
  addArc,
  addCircle,
  addDependentPoint,
  addLinear,
  addMeasure,
  addPoint,
  addPolygon,
  clearDocument,
  deleteObjects,
  duplicateObjects,
  emptyDocument,
  newObjectIds,
  renameObject,
  setPointFixed,
  transformObjects,
} from '../src/geometry/model/document';
import { evaluateDocument } from '../src/geometry/model/evaluate';
import { computeLocus } from '../src/geometry/model/locus';
import { checkGuide } from '../src/geometry/guides/guides';
import {
  commit,
  createHistory,
  redo,
  undo,
} from '../src/geometry/state/history';
import {
  decodeBoard,
  encodeBoard,
  loadLibrary,
  sanitizeDocument,
  saveLibrary,
} from '../src/geometry/state/storage';
import { area, perimeter } from '../src/geometry/engine/polygons';
import { applyClick, beginSession, DEFAULT_PARAMS } from '../src/geometry/tools/tools';
import { buildSceneModel } from '../src/geometry/render/view';

const close = (a: number, b: number, tolerance = 1e-7) => expect(Math.abs(a - b)).toBeLessThan(tolerance);

describe('object and dependency system', () => {
  it('labels points automatically and keeps every id unique', () => {
    const first = addPoint(emptyDocument(), { x: 0, y: 0 });
    const second = addPoint(first.doc, { x: 1, y: 0 });
    const third = addPoint(second.doc, { x: 0, y: 1 });
    expect(third.doc.objects.map((object) => object.label)).toEqual(['A', 'B', 'C']);
    const ids = third.doc.objects.map((object) => object.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('updates a midpoint when its parent point moves', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 4, y: 0 });
    const mid = addDependentPoint(b.doc, { type: 'midpoint', a: a.id, b: b.id });
    let scene = evaluateDocument(mid.doc);
    expect(scene.points.get(mid.id)).toEqual({ x: 2, y: 0 });

    const moved = dragPoint(mid.doc, scene, b.id, { x: 8, y: 0 })!;
    scene = evaluateDocument(moved.doc);
    expect(scene.points.get(mid.id)).toEqual({ x: 4, y: 0 });
  });

  it('keeps a circle dependent on its centre and circumference point', () => {
    const centre = addPoint(emptyDocument(), { x: 0, y: 0 });
    const through = addPoint(centre.doc, { x: 3, y: 0 });
    const circle = addCircle(through.doc, { type: 'centrePoint', centre: centre.id, through: through.id });

    let scene = evaluateDocument(circle.doc);
    close(scene.circles.get(circle.id)!.radius, 3);

    const moved = dragPoint(circle.doc, scene, through.id, { x: 0, y: 5 })!;
    scene = evaluateDocument(moved.doc);
    close(scene.circles.get(circle.id)!.radius, 5);
    close(scene.circles.get(circle.id)!.centre.x, 0);
    close(scene.circles.get(circle.id)!.centre.y, 0);
  });

  it('constrains a point to a circle while it is dragged', () => {
    const centre = addPoint(emptyDocument(), { x: 0, y: 0 });
    const through = addPoint(centre.doc, { x: 2, y: 0 });
    const circle = addCircle(through.doc, { type: 'centrePoint', centre: centre.id, through: through.id });
    const attached = addDependentPoint(circle.doc, { type: 'on', object: circle.id, param: 0 });
    const scene = evaluateDocument(attached.doc);
    const moved = dragPoint(attached.doc, scene, attached.id, { x: 9, y: 9 })!;
    const point = evaluateDocument(moved.doc).points.get(attached.id)!;
    close(distance(point, { x: 0, y: 0 }), 2, 1e-9);
  });

  it('finds the intersection of two lines as a dependent point', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 2, y: 2 });
    const c = addPoint(b.doc, { x: 0, y: 2 });
    const d = addPoint(c.doc, { x: 2, y: 0 });
    const first = addLinear(d.doc, 'line', { type: 'twoPoints', a: a.id, b: b.id });
    const second = addLinear(first.doc, 'line', { type: 'twoPoints', a: c.id, b: d.id });
    const crossing = addDependentPoint(second.doc, { type: 'intersection', first: first.id, second: second.id, index: 0 });
    const scene = evaluateDocument(crossing.doc);
    const point = scene.points.get(crossing.id)!;
    close(point.x, 1);
    close(point.y, 1);
  });

  it('refuses intersections that do not exist and explains why', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 1, y: 0 });
    const c = addPoint(b.doc, { x: 0, y: 1 });
    const d = addPoint(c.doc, { x: 1, y: 1 });
    const first = addLinear(d.doc, 'line', { type: 'twoPoints', a: a.id, b: b.id });
    const second = addLinear(first.doc, 'line', { type: 'twoPoints', a: c.id, b: d.id });
    const crossing = addDependentPoint(second.doc, { type: 'intersection', first: first.id, second: second.id, index: 0 });
    const scene = evaluateDocument(crossing.doc);
    expect(scene.points.has(crossing.id)).toBe(false);
    expect(scene.errors.get(crossing.id)).toContain('do not meet');
  });

  it('extends a ray past its second point instead of stopping there', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 2, y: 0 });
    const ray = addLinear(b.doc, 'ray', { type: 'twoPoints', a: a.id, b: b.id });
    const extent = evaluateDocument(ray.doc).linear.get(ray.id)!;
    expect(distance(extent.a, extent.b)).toBeGreaterThan(100);
    expect(extent.b.x).toBeGreaterThan(2);
    expect(extent.b.y).toBeCloseTo(0, 6);
  });

  it('draws a compass arc from a centre and width point and follows them', () => {
    const centre = addPoint(emptyDocument(), { x: 0, y: 0 });
    const through = addPoint(centre.doc, { x: 2, y: 0 });
    const arc = addArc(through.doc, { type: 'compass', centre: centre.id, through: through.id, sweep: Math.PI / 2 });
    let scene = evaluateDocument(arc.doc);
    const value = scene.arcs.get(arc.id)!;
    close(value.radius, 2);
    close(value.startAngle, 0);
    close(value.sweep, Math.PI / 2);
    const last = value.points[value.points.length - 1];
    close(last.x, 0);
    close(last.y, 2);
    const moved = dragPoint(arc.doc, scene, through.id, { x: 0, y: 3 })!;
    scene = evaluateDocument(moved.doc);
    close(scene.arcs.get(arc.id)!.radius, 3);
  });

  it('sets the compass centre and width, then draws the swept arc', () => {
    const start = emptyDocument();
    const first = applyClick(start, evaluateDocument(start), beginSession('compass'), { point: { x: 0, y: 0 } }, DEFAULT_PARAMS);
    expect(first.session.picks).toHaveLength(1);
    const second = applyClick(first.doc, evaluateDocument(first.doc), first.session, { point: { x: 2, y: 0 } }, DEFAULT_PARAMS);
    expect(second.session.compass?.centre).toBe(first.session.picks[0]);
    expect(second.session.compass?.through).toBeDefined();
    const swept = { ...second.session, compass: { ...second.session.compass!, sweep: Math.PI / 2 } };
    const done = applyClick(second.doc, evaluateDocument(second.doc), swept, { point: { x: 0, y: 2 } }, DEFAULT_PARAMS);
    const created = done.doc.objects[done.doc.objects.length - 1];
    expect(created.kind).toBe('arc');
    const scene = evaluateDocument(done.doc);
    close(scene.arcs.get(created.id)!.radius, 2);
    close(scene.arcs.get(created.id)!.sweep, Math.PI / 2);
    expect(done.session.compass).toBeUndefined();
  });

  it('builds a regular polygon with the requested side count', () => {
    const start = emptyDocument();
    const params = { ...DEFAULT_PARAMS, sides: 7 };
    const first = applyClick(start, evaluateDocument(start), beginSession('regular'), { point: { x: 0, y: 0 } }, params);
    const second = applyClick(first.doc, evaluateDocument(first.doc), first.session, { point: { x: 2, y: 0 } }, params);
    const polygon = second.doc.objects.find((object) => object.kind === 'polygon')!;
    expect((polygon.def as { sides: number }).sides).toBe(7);
    expect(evaluateDocument(second.doc).polygons.get(polygon.id)).toHaveLength(7);
  });

  it('uses an entered compass width instead of a second width click', () => {
    const start = emptyDocument();
    const params = { ...DEFAULT_PARAMS, compassRadius: 2.5 };
    const first = applyClick(start, evaluateDocument(start), beginSession('compass'), { point: { x: 1, y: 1 } }, params);
    const scene = evaluateDocument(first.doc);
    expect(first.session.compass).toBeDefined();
    const centre = scene.points.get(first.session.compass!.centre)!;
    const through = scene.points.get(first.session.compass!.through)!;
    close(distance(centre, through), 2.5);
    const swept = { ...first.session, compass: { ...first.session.compass!, sweep: Math.PI / 3 } };
    const done = applyClick(first.doc, scene, swept, { point: { x: 3, y: 1 } }, params);
    const arc = done.doc.objects.find((object) => object.kind === 'arc')!;
    close(evaluateDocument(done.doc).arcs.get(arc.id)!.radius, 2.5);
  });

  it('keeps the compass planted when Ctrl finishes an arc', () => {
    const start = emptyDocument();
    const first = applyClick(start, evaluateDocument(start), beginSession('compass'), { point: { x: 0, y: 0 } }, DEFAULT_PARAMS);
    const second = applyClick(first.doc, evaluateDocument(first.doc), first.session, { point: { x: 2, y: 0 } }, DEFAULT_PARAMS);
    const swept = { ...second.session, compass: { ...second.session.compass!, sweep: Math.PI / 2 } };
    const kept = applyClick(second.doc, evaluateDocument(second.doc), swept, { point: { x: 0, y: 2 }, keepCompass: true }, DEFAULT_PARAMS);
    expect(kept.session.compass?.centre).toBe(second.session.compass!.centre);
    expect(kept.session.compass?.sweep).toBe(0);
    expect(kept.doc.objects.filter((object) => object.kind === 'arc')).toHaveLength(1);
    const again = { ...kept.session, compass: { ...kept.session.compass!, sweep: -Math.PI / 3 } };
    const done = applyClick(kept.doc, evaluateDocument(kept.doc), again, { point: { x: 2, y: 1 } }, DEFAULT_PARAMS);
    expect(done.doc.objects.filter((object) => object.kind === 'arc')).toHaveLength(2);
    expect(done.session.compass).toBeUndefined();
  });

  it('names every construction after its points, with distinct angles and lines', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 4, y: 0 });
    const o = addPoint(b.doc, { x: 0, y: 3 });
    const segment = addLinear(o.doc, 'segment', { type: 'twoPoints', a: a.id, b: b.id });
    const perpendicular = addLinear(segment.doc, 'line', { type: 'perpendicular', through: o.id, line: segment.id });
    const angle = addAngle(perpendicular.doc, a.id, o.id, b.id);
    const reflex = addAngle(angle.doc, a.id, o.id, b.id, true);
    const again = addAngle(reflex.doc, a.id, o.id, b.id);
    const arc = addArc(again.doc, { type: 'centrePoints', centre: o.id, from: a.id, to: b.id });
    const labelOf = (id: string) => arc.doc.objects.find((object) => object.id === id)!.label;
    expect(labelOf(a.id)).toBe('A');
    expect(labelOf(b.id)).toBe('B');
    expect(labelOf(o.id)).toBe('C');
    expect(labelOf(segment.id)).toBe('AB');
    expect(labelOf(perpendicular.id)).toBe('ℓ1');
    expect(labelOf(angle.id)).toBe('∠ACB');
    expect(labelOf(reflex.id)).toBe('∠ACB′');
    expect(labelOf(again.id)).toBe('∠ACB2');
    expect(labelOf(arc.id)).toBe('arc1');
    expect(new Set(arc.doc.objects.map((object) => object.label)).size).toBe(arc.doc.objects.length);
  });

  it('puts point names on the board while line names stay hidden', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 4, y: 0 });
    const line = addLinear(b.doc, 'line', { type: 'twoPoints', a: a.id, b: b.id });
    const scene = evaluateDocument(line.doc);
    const model = buildSceneModel(
      line.doc,
      scene,
      { viewport: line.doc.viewport, size: { width: 600, height: 400 } },
      { theme: 'light', selection: [], hovered: null, trace: [], locus: [], instrument: null },
    );
    const texts = model.labels.map((label) => label.text);
    expect(texts).toContain('A');
    expect(texts).toContain('B');
    expect(texts).not.toContain('ℓ1');
  });

  it('renders both arms of an angle so it is visible without existing segments', () => {
    const a = addPoint(emptyDocument(), { x: 3, y: 0 });
    const vertex = addPoint(a.doc, { x: 0, y: 0 });
    const b = addPoint(vertex.doc, { x: 0, y: 3 });
    const angle = addAngle(b.doc, a.id, vertex.id, b.id);
    const scene = evaluateDocument(angle.doc);
    const model = buildSceneModel(
      angle.doc,
      scene,
      { viewport: angle.doc.viewport, size: { width: 600, height: 400 } },
      { theme: 'light', selection: [], hovered: null, trace: [], locus: [], instrument: null },
    );
    const ids = model.shapes.map((shape) => shape.id);
    expect(ids).toContain(`${angle.id}-arm-a`);
    expect(ids).toContain(`${angle.id}-arm-b`);
    expect(ids).toContain(`${angle.id}-arc`);
  });

  it('keeps a point attached to a segment between the segment ends', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 4, y: 0 });
    const segment = addLinear(b.doc, 'segment', { type: 'twoPoints', a: a.id, b: b.id });
    const attached = addDependentPoint(segment.doc, { type: 'on', object: segment.id, param: 2 });
    const scene = evaluateDocument(attached.doc);
    const moved = dragPoint(attached.doc, scene, attached.id, { x: 9, y: 0 })!;
    const point = evaluateDocument(moved.doc).points.get(attached.id)!;
    close(point.x, 4);
    close(point.y, 0);
  });

  it('stores which of two crossings an intersection point is', () => {
    const centreA = addPoint(emptyDocument(), { x: 0, y: 0 });
    const throughA = addPoint(centreA.doc, { x: 2, y: 0 });
    const circleA = addCircle(throughA.doc, { type: 'centrePoint', centre: centreA.id, through: throughA.id });
    const centreB = addPoint(circleA.doc, { x: 2, y: 0 });
    const throughB = addPoint(centreB.doc, { x: 4, y: 0 });
    const circleB = addCircle(throughB.doc, { type: 'centrePoint', centre: centreB.id, through: throughB.id });
    const first = addDependentPoint(circleB.doc, { type: 'intersection', first: circleA.id, second: circleB.id, index: 0 });
    const second = addDependentPoint(first.doc, { type: 'intersection', first: circleA.id, second: circleB.id, index: 1 });
    const scene = evaluateDocument(second.doc);
    const p0 = scene.points.get(first.id)!;
    const p1 = scene.points.get(second.id)!;
    expect(distance(p0, p1)).toBeGreaterThan(0.5);
    close(distance(p0, { x: 0, y: 0 }), 2);
    close(distance(p1, { x: 0, y: 0 }), 2);
  });

  it('takes the crossing nearest the click when intersecting two circles', () => {
    const centreA = addPoint(emptyDocument(), { x: 0, y: 0 });
    const throughA = addPoint(centreA.doc, { x: 2, y: 0 });
    const circleA = addCircle(throughA.doc, { type: 'centrePoint', centre: centreA.id, through: throughA.id });
    const centreB = addPoint(circleA.doc, { x: 2, y: 0 });
    const throughB = addPoint(centreB.doc, { x: 4, y: 0 });
    const circleB = addCircle(throughB.doc, { type: 'centrePoint', centre: centreB.id, through: throughB.id });
    const scene = evaluateDocument(circleB.doc);
    const topCrossing = { x: 1, y: Math.sqrt(3) };
    const session = { ...beginSession('intersection'), picks: [circleA.id] };
    const result = applyClick(circleB.doc, scene, session, { point: topCrossing, objectId: circleB.id }, DEFAULT_PARAMS);
    const created = result.doc.objects[result.doc.objects.length - 1];
    expect(created.kind).toBe('point');
    const point = evaluateDocument(result.doc).points.get(created.id)!;
    close(point.x, 1);
    close(point.y, Math.sqrt(3));
  });

  it('builds a tilted rectangle from one side and a third point', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 3, y: 1 });
    const c = addPoint(b.doc, { x: -1, y: 2 });
    const rectangle = addPolygon(c.doc, { type: 'rectangle', a: a.id, b: b.id, c: c.id });
    const vertices = evaluateDocument(rectangle.doc).polygons.get(rectangle.id)!;
    expect(vertices).toHaveLength(4);
    expect(vertices[1]).toEqual({ x: 3, y: 1 });
    const firstEdge = { x: vertices[1].x - vertices[0].x, y: vertices[1].y - vertices[0].y };
    const secondEdge = { x: vertices[2].x - vertices[1].x, y: vertices[2].y - vertices[1].y };
    close(firstEdge.x * secondEdge.x + firstEdge.y * secondEdge.y, 0);
    close(area(vertices), 7);
  });

  it('refuses a circle through collinear points', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 1, y: 1 });
    const c = addPoint(b.doc, { x: 2, y: 2 });
    const circle = addCircle(c.doc, { type: 'threePoints', a: a.id, b: b.id, c: c.id });
    const scene = evaluateDocument(circle.doc);
    expect(scene.circles.has(circle.id)).toBe(false);
    expect(scene.errors.get(circle.id)).toContain('collinear');
  });

  it('measures a triangle angle, area and perimeter live', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 4, y: 0 });
    const c = addPoint(b.doc, { x: 0, y: 3 });
    const polygon = addPolygon(c.doc, { type: 'vertices', points: [a.id, b.id, c.id] });
    const scene = evaluateDocument(polygon.doc);
    close(area(scene.polygons.get(polygon.id)!), 6);
    close(perimeter(scene.polygons.get(polygon.id)!), 12);

    const moved = dragPoint(polygon.doc, scene, c.id, { x: 0, y: 6 })!;
    const nextScene = evaluateDocument(moved.doc);
    close(area(nextScene.polygons.get(polygon.id)!), 12);
  });
});

describe('derived triangle objects', () => {
  const build = () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 4, y: 0 });
    const c = addPoint(b.doc, { x: 0, y: 3 });
    return { doc: c.doc, a: a.id, b: b.id, c: c.id };
  };

  it('keeps a centroid derived from the vertices', () => {
    const { doc, a, b, c } = build();
    const centre = addDependentPoint(doc, { type: 'triangleCentre', a, b, c, centre: 'centroid' });
    let scene = evaluateDocument(centre.doc);
    close(scene.points.get(centre.id)!.x, 4 / 3);

    const moved = dragPoint(centre.doc, scene, a, { x: -2, y: -2 })!;
    scene = evaluateDocument(moved.doc);
    close(scene.points.get(centre.id)!.x, (4 + 0 - 2) / 3);
  });

  it('constructs an orthocentre and an incircle', () => {
    const { doc, a, b, c } = build();
    const orthocentre = addDependentPoint(doc, { type: 'triangleCentre', a, b, c, centre: 'orthocentre' });
    const incircle = addCircle(orthocentre.doc, { type: 'triangleCircle', a, b, c, circle: 'incircle' });
    const scene = evaluateDocument(incircle.doc);
    const point = scene.points.get(orthocentre.id)!;
    close(point.x, 0);
    close(point.y, 0);
    close(scene.circles.get(incircle.id)!.radius, 1);
  });

  it('constructs an altitude that is perpendicular to the opposite side', () => {
    const { doc, a, b, c } = build();
    const altitude = addLinear(doc, 'line', { type: 'altitude', a, b, c });
    const scene = evaluateDocument(altitude.doc);
    const line = scene.lines.get(altitude.id)!;
    // The altitude passes through A and is perpendicular to BC.
    close(pointLineDistance(line, { x: 0, y: 0 }), 0, 1e-9);
    const bc = { x: -4, y: 3 };
    const lengthBc = Math.hypot(bc.x, bc.y);
    close(Math.abs((line.dir.x * bc.x + line.dir.y * bc.y) / lengthBc), 0, 1e-9);
  });
});

describe('constraint solver', () => {
  it('keeps a fixed segment length while a point is dragged', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 4, y: 0 });
    const segment = addLinear(b.doc, 'segment', { type: 'twoPoints', a: a.id, b: b.id });
    const doc = {
      ...segment.doc,
      constraints: [{ id: 'c1', kind: 'fixedLength' as const, segment: segment.id, length: 4 }],
    };
    const scene = evaluateDocument(doc);
    const moved = dragPoint(doc, scene, a.id, { x: 2, y: 1 })!;
    const nextScene = evaluateDocument(moved.doc);
    const extent = nextScene.linear.get(segment.id)!;
    close(distance(extent.a, extent.b), 4, 1e-5);
  });

  it('solves an equal-length constraint between two segments', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 2, y: 0 });
    const c = addPoint(b.doc, { x: 0, y: 4 });
    const d = addPoint(c.doc, { x: 5, y: 4 });
    const first = addLinear(d.doc, 'segment', { type: 'twoPoints', a: a.id, b: b.id });
    const second = addLinear(first.doc, 'segment', { type: 'twoPoints', a: c.id, b: d.id });
    const doc = {
      ...second.doc,
      constraints: [{ id: 'c1', kind: 'equalLength' as const, first: first.id, second: second.id }],
    };
    const solved = solveConstraints(doc);
    expect(solved.ok).toBe(true);
    const scene = evaluateDocument(solved.doc);
    const firstLength = distance(scene.linear.get(first.id)!.a, scene.linear.get(first.id)!.b);
    const secondLength = distance(scene.linear.get(second.id)!.a, scene.linear.get(second.id)!.b);
    close(firstLength, secondLength, 1e-5);
  });

  it('solves a parallel constraint', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 2, y: 0 });
    const c = addPoint(b.doc, { x: 0, y: 3 });
    const d = addPoint(c.doc, { x: 2, y: 3 });
    const first = addLinear(d.doc, 'segment', { type: 'twoPoints', a: a.id, b: b.id });
    const second = addLinear(first.doc, 'segment', { type: 'twoPoints', a: c.id, b: d.id });
    const doc = {
      ...second.doc,
      constraints: [{ id: 'c1', kind: 'parallel' as const, first: first.id, second: second.id }],
    };
    const scene = evaluateDocument(doc);
    const dragged = dragPoint(doc, scene, c.id, { x: 0.4, y: 2.2 })!;
    const nextScene = evaluateDocument(dragged.doc);
    const u = nextScene.linear.get(first.id)!;
    const v = nextScene.linear.get(second.id)!;
    const cross = (u.b.x - u.a.x) * (v.b.y - v.a.y) - (u.b.y - u.a.y) * (v.b.x - v.a.x);
    close(cross, 0, 1e-4);
  });

  it('reports an unsatisfiable system instead of pretending', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 2, y: 0 });
    let doc = addLinear(b.doc, 'segment', { type: 'twoPoints', a: a.id, b: b.id }).doc;
    const segmentId = doc.objects.find((object) => object.kind === 'segment')!.id;
    doc = setPointFixed(doc, a.id, true);
    doc = setPointFixed(doc, b.id, true);
    doc = { ...doc, constraints: [{ id: 'c1', kind: 'fixedLength', segment: segmentId, length: 5 }] };
    const solved = solveConstraints(doc);
    expect(solved.ok).toBe(false);
    expect(solved.message).toBeTruthy();
  });
});

describe('editing and history', () => {
  it('deletes objects that depend on a deleted parent', () => {
    const centre = addPoint(emptyDocument(), { x: 0, y: 0 });
    const through = addPoint(centre.doc, { x: 2, y: 0 });
    const circle = addCircle(through.doc, { type: 'centrePoint', centre: centre.id, through: through.id });
    const result = deleteObjects(circle.doc, [centre.id]);
    expect(result.doc.objects.some((object) => object.id === circle.id)).toBe(false);
    expect(result.doc.objects.some((object) => object.id === through.id)).toBe(true);
  });

  it('drops constraints that reference deleted objects', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 2, y: 0 });
    const segment = addLinear(b.doc, 'segment', { type: 'twoPoints', a: a.id, b: b.id });
    const doc = {
      ...segment.doc,
      constraints: [{ id: 'c1', kind: 'fixedLength' as const, segment: segment.id, length: 3 }],
    };
    const result = deleteObjects(doc, [segment.id]);
    expect(result.doc.constraints).toHaveLength(0);
  });

  it('refuses a duplicate label', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 1, y: 0 });
    const result = renameObject(b.doc, b.id, 'A');
    expect(result.error).toContain('already used');
    expect(result.doc.objects.find((object) => object.id === b.id)!.label).toBe('B');
  });

  it('undoes and redoes a committed change', () => {
    const empty = emptyDocument();
    const withPoint = addPoint(empty, { x: 1, y: 1 });
    let stack = createHistory({ doc: empty });
    stack = commit(stack, { doc: withPoint.doc });
    expect(stack.present.doc.objects).toHaveLength(1);
    stack = undo(stack);
    expect(stack.present.doc.objects).toHaveLength(0);
    stack = redo(stack);
    expect(stack.present.doc.objects).toHaveLength(1);
  });

  it('duplicates a construction with fresh ids and preserved references', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 2, y: 0 });
    const segment = addLinear(b.doc, 'segment', { type: 'twoPoints', a: a.id, b: b.id });
    const duplicated = duplicateObjects(segment.doc, [segment.id]);
    expect(duplicated.newIds).toHaveLength(3);
    const copy = duplicated.doc.objects.find((object) => object.id === duplicated.newIds[2])!;
    expect(copy.kind).toBe('segment');
    const def = copy.def as { a: string; b: string };
    expect(def.a).not.toBe(a.id);
    expect(duplicated.doc.objects.some((object) => object.id === def.a)).toBe(true);
  });

  it('clears the canvas without losing the document shell', () => {
    const a = addPoint(emptyDocument('Board'), { x: 0, y: 0 });
    const cleared = clearDocument(a.doc);
    expect(cleared.objects).toHaveLength(0);
    expect(cleared.title).toBe('Board');
  });

  it('reports the objects a construction added', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 1, y: 0 });
    expect(newObjectIds(a.doc, b.doc)).toEqual([b.id]);
  });
});

describe('transformations as derived objects', () => {
  it('keeps a translated image linked to its source', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 2, y: 0 });
    const c = addPoint(b.doc, { x: 0, y: 2 });
    const polygon = addPolygon(c.doc, { type: 'vertices', points: [a.id, b.id, c.id] });
    const transformed = transformObjects(
      polygon.doc,
      [polygon.id],
      { kind: 'translate', dx: 5, dy: 1 },
      () => 'translated',
    );
    const scene = evaluateDocument(transformed.doc);
    const image = scene.polygons.get(transformed.newIds[0])!;
    close(image[0].x, 5);
    close(image[0].y, 1);

    // Moving the original vertex must move the image with it.
    const moved = dragPoint(transformed.doc, scene, a.id, { x: 1, y: 1 })!;
    const nextScene = evaluateDocument(moved.doc);
    close(nextScene.polygons.get(transformed.newIds[0])![0].x, 6);
    close(nextScene.polygons.get(transformed.newIds[0])![0].y, 2);
  });

  it('creates a reflected point image at the mirrored coordinates', () => {
    const a = addPoint(emptyDocument(), { x: 3, y: 2 });
    const transformed = transformObjects(
      a.doc,
      [a.id],
      { kind: 'reflect', line: { point: { x: 0, y: 0 }, dir: { x: 1, y: 0 } }, mode: 'x-axis' },
      () => 'reflected',
    );
    const scene = evaluateDocument(transformed.doc);
    close(scene.points.get(transformed.newIds[0])!.y, -2);
  });
});

describe('locus, guides and measurements', () => {
  it('computes a circular locus instead of guessing it', () => {
    const origin = addPoint(emptyDocument(), { x: 0, y: 0 });
    const driver = addPoint(origin.doc, { x: 1, y: 0 });
    const circle = addCircle(driver.doc, { type: 'centrePoint', centre: driver.id, through: origin.id });
    const axis = addLinear(circle.doc, 'line', { type: 'twoPoints', a: origin.id, b: driver.id });
    const crossing = addDependentPoint(axis.doc, {
      type: 'intersection',
      first: circle.id,
      second: axis.id,
      index: 1,
    });
    const result = computeLocus(
      crossing.doc,
      crossing.id,
      driver.id,
      { kind: 'circle', centre: { x: 0, y: 0 }, radius: 1, from: 0, to: Math.PI * 2 },
      48,
    )!;
    expect(result.points.length).toBeGreaterThan(20);
    for (const point of result.points) {
      close(distance(point, { x: 0, y: 0 }), 2, 1e-6);
    }
  });

  it('detects a completed perpendicular bisector guide', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 4, y: 0 });
    const bisector = addLinear(b.doc, 'line', { type: 'perpendicularBisector', a: a.id, b: b.id });
    const scene = evaluateDocument(bisector.doc);
    const check = checkGuide('perpendicular-bisector', bisector.doc, scene);
    expect(check.met).toBe(true);
  });

  it('reports that an unfinished guide is not detected', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const scene = evaluateDocument(a.doc);
    const check = checkGuide('perpendicular-bisector', a.doc, scene);
    expect(check.met).toBe(false);
  });

  it('computes a live angle measurement', () => {
    const a = addPoint(emptyDocument(), { x: 1, y: 0 });
    const vertex = addPoint(a.doc, { x: 0, y: 0 });
    const b = addPoint(vertex.doc, { x: 0, y: 1 });
    const angle = addAngle(b.doc, a.id, vertex.id, b.id);
    const measure = addMeasure(angle.doc, { type: 'angle', object: angle.id });
    const scene = evaluateDocument(measure.doc);
    const angleValue = scene.angles.get(angle.id)!;
    close(angleAt(angleValue.vertex, angleValue.a, angleValue.b), Math.PI / 2);
    expect(scene.measures.get(measure.id)!.text).toContain('90');
  });
});

describe('storage, share links and size', () => {
  it('sanitises a corrupted document instead of crashing', () => {
    expect(sanitizeDocument(null)).toBeNull();
    expect(sanitizeDocument('not a document')).toBeNull();
    const doc = sanitizeDocument({ version: 3, objects: [{ id: 'x', kind: 'point', def: null }] });
    expect(doc).not.toBeNull();
    expect(doc!.objects).toHaveLength(0);
  });

  it('drops objects whose parents are missing', () => {
    const a = addPoint(emptyDocument(), { x: 0, y: 0 });
    const b = addPoint(a.doc, { x: 1, y: 0 });
    const segment = addLinear(b.doc, 'segment', { type: 'twoPoints', a: a.id, b: b.id });
    const raw = JSON.parse(JSON.stringify(segment.doc));
    raw.objects = raw.objects.filter((object: { id: string }) => object.id !== a.id);
    const sanitized = sanitizeDocument(raw)!;
    expect(sanitized.objects.some((object) => object.kind === 'segment')).toBe(false);
  });

  it('drops objects orphaned by removing their parent', () => {
    // 'seg' loses p2 and is dropped; 'm' then has nothing left to depend on.
    const raw = {
      version: 3,
      objects: [
        { id: 'p1', kind: 'point', def: { type: 'free', x: 0, y: 0 } },
        { id: 'seg', kind: 'segment', def: { type: 'twoPoints', a: 'p1', b: 'p2' } },
        { id: 'm', kind: 'point', def: { type: 'midpoint', a: 'seg', b: 'seg' } },
      ],
    };
    const sanitized = sanitizeDocument(raw)!;
    expect(sanitized.objects.map((object) => object.id)).toEqual(['p1']);
  });

  it('round-trips a construction through a share link', () => {
    const a = addPoint(emptyDocument(), { x: 1, y: 2 });
    const b = addPoint(a.doc, { x: 3, y: 4 });
    const segment = addLinear(b.doc, 'segment', { type: 'twoPoints', a: a.id, b: b.id });
    const encoded = encodeBoard(segment.doc)!;
    const decoded = decodeBoard(encoded)!;
    expect(decoded.objects).toHaveLength(3);
    const decodedSegment = decoded.objects.find((object) => object.kind === 'segment')!;
    expect(decodedSegment.def).toMatchObject({ type: 'twoPoints' });
    const scene = evaluateDocument(decoded);
    expect(scene.linear.get(decodedSegment.id)).toBeTruthy();
  });

  it('saves and reloads a library entry', () => {
    const a = addPoint(emptyDocument('Practice'), { x: 0, y: 0 });
    saveLibrary([
      {
        id: 'board-1',
        name: 'Practice',
        folderId: null,
        savedAt: new Date().toISOString(),
        doc: a.doc,
      },
    ]);
    const library = loadLibrary();
    expect(library).toHaveLength(1);
    expect(library[0].doc.objects).toHaveLength(1);
    expect(library[0].name).toBe('Practice');
  });

  it('evaluates a large construction without dropping objects', () => {
    let doc = emptyDocument();
    const ids: string[] = [];
    for (let index = 0; index < 300; index += 1) {
      const created = addPoint(doc, { x: (index % 20) - 10, y: Math.floor(index / 20) - 7 });
      doc = created.doc;
      ids.push(created.id);
    }
    const scene = evaluateDocument(doc);
    expect(scene.points.size).toBe(300);
    expect(new Set(ids).size).toBe(300);
  });
});
