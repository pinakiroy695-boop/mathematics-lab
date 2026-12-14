/**
 * Document operations: creating objects, allocating labels, deleting with
 * dependency cascade, duplicating for copy/paste, grouping and transformations.
 *
 * Everything here is pure: a new document is returned and the caller decides
 * whether to push it onto the undo stack.
 */

import { TransformationKind, TransformationSpec } from '../engine/transform';
import { Vec } from '../engine/vec';
import {
  AngleObject,
  ArcObject,
  ArcDef,
  BaseObject,
  BoardSettings,
  CircleObject,
  CircleDef,
  DEFAULT_SETTINGS,
  DEFAULT_STYLE,
  DEFAULT_VIEWPORT,
  GeometryDocument,
  GeometryObject,
  LinearDef,
  LinearObject,
  MeasureDef,
  MeasureObject,
  ObjectStyle,
  PaletteId,
  PointDef,
  PointObject,
  PolygonDef,
  PolygonObject,
  TextObject,
  DEFAULT_VIEWPORT as VIEWPORT,
} from './types';

let idCounter = 0;

export function makeId(prefix = 'geo'): string {
  idCounter += 1;
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${idCounter.toString(36)}${random}`;
}

export function emptyDocument(title = 'Untitled construction'): GeometryDocument {
  return {
    version: 3,
    title,
    objects: [],
    constraints: [],
    settings: { ...DEFAULT_SETTINGS },
    viewport: { ...VIEWPORT, centre: { ...DEFAULT_VIEWPORT.centre } },
  };
}

/* ---------------------------------- labels --------------------------------- */

const POINT_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function labelInUse(doc: GeometryDocument, label: string): boolean {
  return doc.objects.some((object) => object.label === label);
}

export function nextPointLabel(doc: GeometryDocument, reserved: string[] = []): string {
  for (const letter of POINT_LETTERS) {
    if (!labelInUse(doc, letter) && !reserved.includes(letter)) return letter;
  }
  for (let suffix = 1; suffix < 100; suffix += 1) {
    for (const letter of POINT_LETTERS) {
      const candidate = `${letter}${suffix}`;
      if (!labelInUse(doc, candidate) && !reserved.includes(candidate)) return candidate;
    }
  }
  return `P${doc.objects.length + 1}`;
}

export function nextLabel(doc: GeometryDocument, prefix: string): string {
  const used = new Set(doc.objects.map((object) => object.label));
  for (let index = 1; index < 1000; index += 1) {
    const candidate = `${prefix}${index}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${prefix}${doc.objects.length + 1}`;
}

/** Name of an object that already exists, used to name constructions after it. */
export function labelOf(doc: GeometryDocument, id: string): string | null {
  return doc.objects.find((object) => object.id === id)?.label ?? null;
}

/** The same name again gets a number, so every object on a board stays unique. */
export function uniqueLabel(doc: GeometryDocument, base: string): string {
  const used = new Set(doc.objects.map((object) => object.label));
  if (!used.has(base)) return base;
  for (let index = 2; index < 1000; index += 1) {
    const candidate = `${base}${index}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${base}${doc.objects.length + 1}`;
}

export function renameObject(doc: GeometryDocument, id: string, label: string): { doc: GeometryDocument; error?: string } {
  const trimmed = label.trim().slice(0, 12);
  if (!trimmed) return { doc, error: 'A label cannot be empty.' };
  const clash = doc.objects.find((object) => object.label === trimmed && object.id !== id);
  if (clash) return { doc, error: `The label ${trimmed} is already used.` };
  return {
    doc: { ...doc, objects: doc.objects.map((object) => (object.id === id ? { ...object, label: trimmed } : object)) },
  };
}

/* -------------------------------- references ------------------------------- */

export function referencesOf(object: GeometryObject): string[] {
  const out: string[] = [];
  const def = object.def as Record<string, unknown>;
  const push = (value: unknown) => {
    if (typeof value === 'string') out.push(value);
    if (Array.isArray(value)) value.forEach((entry) => typeof entry === 'string' && out.push(entry));
  };
  switch (object.kind) {
    case 'point':
      push((def as { a?: string }).a);
      push((def as { b?: string }).b);
      push((def as { c?: string }).c);
      push((def as { object?: string }).object);
      push((def as { first?: string }).first);
      push((def as { second?: string }).second);
      push((def as { source?: string }).source);
      break;
    case 'line':
    case 'segment':
    case 'ray':
    case 'vector': {
      const linear = object.def;
      if (linear.type === 'twoPoints') push([linear.a, linear.b]);
      else if (linear.type === 'parallel' || linear.type === 'perpendicular') push([linear.through, linear.line]);
      else if (linear.type === 'perpendicularBisector') push([linear.a, linear.b]);
      else if (linear.type === 'angleBisector') push([linear.vertex, linear.a, linear.b]);
      else if (linear.type === 'altitude' || linear.type === 'median' || linear.type === 'triangleBisector') push([linear.a, linear.b, linear.c]);
      else if (linear.type === 'rotated') push([linear.vertex, linear.through]);
      else if (linear.type === 'image') push(linear.source);
      break;
    }
    case 'circle': {
      const circle = object.def;
      if (circle.type === 'centrePoint') push([circle.centre, circle.through]);
      else if (circle.type === 'centreRadius') push(circle.centre);
      else if (circle.type === 'compass') push([circle.centre, circle.from, circle.to]);
      else if (circle.type === 'threePoints') push([circle.a, circle.b, circle.c]);
      else if (circle.type === 'triangleCircle') push([circle.a, circle.b, circle.c]);
      else push(circle.source);
      break;
    }
    case 'arc': {
      const arc = object.def;
      if (arc.type === 'threePoints') push([arc.a, arc.b, arc.c]);
      else if (arc.type === 'centrePoints') push([arc.centre, arc.from, arc.to]);
      else if (arc.type === 'compass') push([arc.centre, arc.through]);
      else push(arc.source);
      break;
    }
    case 'angle':
      push([object.def.a, object.def.vertex, object.def.b]);
      break;
    case 'polygon': {
      const polygon = object.def;
      if (polygon.type === 'vertices') push(polygon.points);
      else if (polygon.type === 'regular') push([polygon.centre, polygon.vertex]);
      else if (polygon.type === 'rectangle' || polygon.type === 'square') {
        push([polygon.a, polygon.b, polygon.type === 'rectangle' ? polygon.c : undefined]);
      }
      else push(polygon.source);
      break;
    }
    case 'measure':
      push((object.def as { a?: string }).a);
      push((object.def as { b?: string }).b);
      push((object.def as { object?: string }).object);
      break;
    case 'text':
      break;
    default:
      break;
  }
  return [...new Set(out)];
}

/** Ids that depend on the given id, transitively. */
export function dependentsOf(doc: GeometryDocument, id: string): string[] {
  const result = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const object of doc.objects) {
      if (result.has(object.id) || object.id === id) continue;
      const refs = referencesOf(object);
      if (refs.some((ref) => ref === id || result.has(ref))) {
        result.add(object.id);
        changed = true;
      }
    }
  }
  return [...result];
}

/** A construction belongs to a point's lineage; used for the "connected" list. */
export function ancestorsOf(doc: GeometryDocument, id: string): string[] {
  const seen = new Set<string>();
  const walk = (current: string) => {
    const object = doc.objects.find((entry) => entry.id === current);
    if (!object) return;
    for (const ref of referencesOf(object)) {
      if (seen.has(ref)) continue;
      seen.add(ref);
      walk(ref);
    }
  };
  walk(id);
  return [...seen];
}

/* -------------------------------- creation --------------------------------- */

function append(
  doc: GeometryDocument,
  object: Omit<GeometryObject, 'order'> & { order?: number },
): GeometryDocument {
  const order = doc.objects.length;
  return { ...doc, objects: [...doc.objects, { ...object, order } as GeometryObject] };
}

function style(overrides: Partial<ObjectStyle> = {}): ObjectStyle {
  return { ...DEFAULT_STYLE, ...overrides };
}

export function addPoint(doc: GeometryDocument, point: Vec, overrides: Partial<ObjectStyle> = {}): { doc: GeometryDocument; id: string } {
  const id = makeId('pt');
  const object: PointObject = {
    id,
    kind: 'point',
    label: nextPointLabel(doc),
    visible: true,
    locked: false,
    groupId: null,
    style: style(overrides),
    order: doc.objects.length,
    def: { type: 'free', x: point.x, y: point.y },
    fixed: false,
  };
  return { doc: append(doc, object), id };
}

export function addDependentPoint(
  doc: GeometryDocument,
  def: Exclude<PointDef, { type: 'free' }>,
  overrides: Partial<ObjectStyle> = {},
): { doc: GeometryDocument; id: string } {
  const id = makeId('pt');
  const object: PointObject = {
    id,
    kind: 'point',
    label: nextPointLabel(doc),
    visible: true,
    locked: false,
    groupId: null,
    style: style(overrides),
    order: doc.objects.length,
    def,
    fixed: false,
  };
  return { doc: append(doc, object), id };
}

export function addLinear(
  doc: GeometryDocument,
  kind: 'line' | 'segment' | 'ray' | 'vector',
  def: LinearDef,
  overrides: Partial<ObjectStyle> = {},
): { doc: GeometryDocument; id: string } {
  const id = makeId(kind);
  // Segments are named by their endpoints, the way they are referred to in exam
  // notation: the segment between A and B is "AB". Lines get a script ell, so a
  // line is never confused with a segment through the same points.
  const endpoints =
    def.type === 'twoPoints'
      ? `${labelOf(doc, def.a) ?? ''}${labelOf(doc, def.b) ?? ''}`
      : '';
  const object: LinearObject = {
    id,
    kind,
    label: kind === 'segment' && endpoints
      ? uniqueLabel(doc, endpoints)
      : nextLabel(doc, kind === 'line' ? 'ℓ' : kind === 'ray' ? 'r' : 'v'),
    visible: true,
    locked: false,
    groupId: null,
    style: style(overrides),
    order: doc.objects.length,
    def,
  };
  return { doc: append(doc, object), id };
}

export function addCircle(doc: GeometryDocument, def: CircleDef, overrides: Partial<ObjectStyle> = {}): { doc: GeometryDocument; id: string } {
  const id = makeId('circle');
  const object: CircleObject = {
    id,
    kind: 'circle',
    label: nextLabel(doc, 'c'),
    visible: true,
    locked: false,
    groupId: null,
    style: style({ fill: 0.06, ...overrides }),
    order: doc.objects.length,
    def,
  };
  return { doc: append(doc, object), id };
}

export function addArc(doc: GeometryDocument, def: ArcDef, overrides: Partial<ObjectStyle> = {}): { doc: GeometryDocument; id: string } {
  const id = makeId('arc');
  const object: ArcObject = {
    id,
    kind: 'arc',
    label: nextLabel(doc, 'arc'),
    visible: true,
    locked: false,
    groupId: null,
    style: style({ fill: 0.05, ...overrides }),
    order: doc.objects.length,
    def,
  };
  return { doc: append(doc, object), id };
}

export function addAngle(
  doc: GeometryDocument,
  a: string,
  vertex: string,
  b: string,
  reflex = false,
): { doc: GeometryDocument; id: string } {
  const id = makeId('angle');
  // An angle is named after its points with the vertex in the middle (AOB), so
  // two angles sharing a vertex still have different, specific names. A reflex
  // angle gets a prime so it cannot be confused with the acute one.
  const aName = labelOf(doc, a);
  const vertexName = labelOf(doc, vertex);
  const bName = labelOf(doc, b);
  const angleBase =
    aName && vertexName && bName ? `∠${aName}${vertexName}${bName}${reflex ? '′' : ''}` : null;
  const object: AngleObject = {
    id,
    kind: 'angle',
    label: angleBase ? uniqueLabel(doc, angleBase) : nextLabel(doc, '∠'),
    visible: true,
    locked: false,
    groupId: null,
    style: style({ fill: 0.14 }),
    order: doc.objects.length,
    def: { type: 'threePoints', a, vertex, b, reflex },
  };
  return { doc: append(doc, object), id };
}

export function addPolygon(
  doc: GeometryDocument,
  def: PolygonDef,
  overrides: Partial<ObjectStyle> = {},
): { doc: GeometryDocument; id: string } {
  const id = makeId('poly');
  const object: PolygonObject = {
    id,
    kind: 'polygon',
    label: nextLabel(doc, 'P'),
    visible: true,
    locked: false,
    groupId: null,
    style: style({ fill: 0.1, ...overrides }),
    order: doc.objects.length,
    def,
  };
  return { doc: append(doc, object), id };
}

export function addMeasure(doc: GeometryDocument, def: MeasureDef): { doc: GeometryDocument; id: string } {
  const id = makeId('measure');
  const object: MeasureObject = {
    id,
    kind: 'measure',
    label: nextLabel(doc, 'm'),
    visible: true,
    locked: false,
    groupId: null,
    style: style({ showLabel: true }),
    order: doc.objects.length,
    def,
  };
  return { doc: append(doc, object), id };
}

export function addText(doc: GeometryDocument, point: Vec, text: string): { doc: GeometryDocument; id: string } {
  const id = makeId('text');
  const object: TextObject = {
    id,
    kind: 'text',
    label: `T${doc.objects.filter((entry) => entry.kind === 'text').length + 1}`,
    visible: true,
    locked: false,
    groupId: null,
    style: style({ showLabel: false }),
    order: doc.objects.length,
    def: { x: point.x, y: point.y, text: text.slice(0, 240) },
  };
  return { doc: append(doc, object), id };
}

/* ------------------------------- modification ------------------------------ */

export function updateObject(
  doc: GeometryDocument,
  id: string,
  changes: Partial<Pick<GeometryObject, 'visible' | 'locked' | 'style' | 'groupId'>>,
): GeometryDocument {
  return {
    ...doc,
    objects: doc.objects.map((object) => (object.id === id ? { ...object, ...changes } as GeometryObject : object)),
  };
}

export function updatePointDef(doc: GeometryDocument, id: string, def: PointDef): GeometryDocument {
  return {
    ...doc,
    objects: doc.objects.map((object) =>
      object.id === id && object.kind === 'point' ? { ...object, def } : object,
    ),
  };
}

export function setPointFixed(doc: GeometryDocument, id: string, fixed: boolean): GeometryDocument {
  return {
    ...doc,
    objects: doc.objects.map((object) =>
      object.id === id && object.kind === 'point' ? { ...object, fixed } : object,
    ),
  };
}

export function setSettings(doc: GeometryDocument, changes: Partial<BoardSettings>): GeometryDocument {
  return { ...doc, settings: { ...doc.settings, ...changes } };
}

export function setViewport(doc: GeometryDocument, centre: Vec, scale: number): GeometryDocument {
  return { ...doc, viewport: { centre: { ...centre }, scale: Math.min(400, Math.max(6, scale)) } };
}

/* --------------------------------- deletion -------------------------------- */

export function deleteObjects(
  doc: GeometryDocument,
  ids: string[],
): { doc: GeometryDocument; removed: string[]; blocked: string[] } {
  const targets = new Set(ids);
  const removed = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const object of doc.objects) {
      if (removed.has(object.id)) continue;
      const inSelection = targets.has(object.id);
      const dependsOnRemoved = referencesOf(object).some((ref) => removed.has(ref));
      if (inSelection || dependsOnRemoved) {
        removed.add(object.id);
        changed = true;
      }
    }
  }
  const blocked: string[] = [];
  const objects = doc.objects.filter((object) => {
    if (object.locked && targets.has(object.id)) {
      blocked.push(object.label);
      return true;
    }
    return !removed.has(object.id);
  });
  const constraints = doc.constraints.filter((constraint) => {
    const refs = constraintReferences(constraint);
    return !refs.some((ref) => removed.has(ref));
  });
  return {
    doc: { ...doc, objects, constraints },
    removed: [...removed].filter((id) => !objects.some((object) => object.id === id)),
    blocked,
  };
}

export function constraintReferences(constraint: import('./types').Constraint): string[] {
  switch (constraint.kind) {
    case 'fixedLength':
      return [constraint.segment];
    case 'equalLength':
    case 'parallel':
    case 'perpendicular':
    case 'equalAngle':
      return [constraint.first, constraint.second];
    case 'fixedRadius':
      return [constraint.circle];
    case 'pointOn':
      return [constraint.point, constraint.object];
    case 'fixedPoint':
      return [constraint.point];
    default:
      return [];
  }
}

export function clearDocument(doc: GeometryDocument): GeometryDocument {
  return { ...doc, objects: [], constraints: [] };
}

/* -------------------------- duplicate and transform ------------------------ */

/** Clone a set of objects, including their ancestors, with fresh ids. */
export function duplicateObjects(doc: GeometryDocument, ids: string[]): { doc: GeometryDocument; newIds: string[] } {
  const keep = new Set<string>();
  const include = (id: string) => {
    if (keep.has(id)) return;
    const object = doc.objects.find((entry) => entry.id === id);
    if (!object) return;
    keep.add(id);
    referencesOf(object).forEach(include);
  };
  ids.forEach(include);
  const clones = doc.objects.filter((object) => keep.has(object.id));
  const idMap = new Map<string, string>();
  clones.forEach((object) => idMap.set(object.id, makeId(object.kind)));
  const remap = (id: string): string => idMap.get(id) ?? id;
  const remapSignature = (value: unknown): unknown => {
    if (typeof value === 'string') return remap(value);
    if (Array.isArray(value)) return value.map(remapSignature);
    return value;
  };
  let next = doc;
  const newIds: string[] = [];
  for (const object of clones) {
    const def = JSON.parse(JSON.stringify(object.def), (key, value) => {
      if ((key === 'source' || key === 'a' || key === 'b' || key === 'c' || key === 'centre' || key === 'through' || key === 'line' || key === 'vertex' || key === 'first' || key === 'second' || key === 'point' || key === 'object' || key === 'points' || key === 'from' || key === 'to') && typeof value === 'string') {
        return remap(value);
      }
      return value;
    }) as GeometryObject['def'];
    // A pasted free point keeps its geometry; labels are always fresh.
    const clone = {
      ...object,
      id: idMap.get(object.id)!,
      def,
      label:
        object.kind === 'point'
          ? nextPointLabel(next)
          : nextLabel(next, object.kind === 'circle' ? 'c' : object.kind === 'polygon' ? 'P' : object.kind === 'angle' ? '∠' : object.kind === 'measure' ? 'm' : 'u'),
      groupId: null,
      order: next.objects.length,
    } as GeometryObject;
    next = append(next, clone);
    newIds.push(clone.id);
    void remapSignature;
  }
  return { doc: next, newIds };
}

/** Group ids can be assigned to any selection. */
export function groupObjects(doc: GeometryDocument, ids: string[], groupId: string | null): GeometryDocument {
  return {
    ...doc,
    objects: doc.objects.map((object) => (ids.includes(object.id) ? { ...object, groupId } : object)),
  };
}

export interface TransformResult {
  doc: GeometryDocument;
  newIds: string[];
  description: string;
}

/**
 * Add transformed images of the selected objects. The images stay derived from
 * the originals, so moving an original moves its image consistently.
 */
export function transformObjects(
  doc: GeometryDocument,
  ids: string[],
  spec: TransformationSpec,
  describe: (kind: TransformationKind) => string,
): TransformResult {
  let next = doc;
  const newIds: string[] = [];
  for (const id of ids) {
    const object = doc.objects.find((entry) => entry.id === id);
    if (!object) continue;
    if (object.kind === 'point') {
      const created = addDependentPoint(next, { type: 'image', source: id, transform: spec }, { color: tintFor(spec) });
      next = created.doc;
      newIds.push(created.id);
    } else if (object.kind === 'line' || object.kind === 'segment' || object.kind === 'ray' || object.kind === 'vector') {
      const created = addLinear(next, object.kind, { type: 'image', source: id, transform: spec }, { color: tintFor(spec) });
      next = created.doc;
      newIds.push(created.id);
    } else if (object.kind === 'circle') {
      const created = addCircle(next, { type: 'image', source: id, transform: spec }, { color: tintFor(spec) });
      next = created.doc;
      newIds.push(created.id);
    } else if (object.kind === 'arc') {
      const created = addArc(next, { type: 'image', source: id, transform: spec }, { color: tintFor(spec) });
      next = created.doc;
      newIds.push(created.id);
    } else if (object.kind === 'polygon') {
      const created = addPolygon(next, { type: 'image', source: id, transform: spec }, { color: tintFor(spec) });
      next = created.doc;
      newIds.push(created.id);
    }
  }
  return { doc: next, newIds, description: describe(spec.kind) };
}

function tintFor(spec: TransformationSpec): PaletteId {
  switch (spec.kind) {
    case 'translate':
      return 'slate';
    case 'rotate':
      return 'graphite';
    case 'reflect':
      return 'steel';
    case 'dilate':
      return 'accent';
    default:
      return 'muted';
  }
}

/* -------------------------------- statistics ------------------------------- */

export function objectSummary(object: GeometryObject): string {
  switch (object.kind) {
    case 'point':
      return object.def.type === 'free'
        ? `Free point (${object.def.x.toFixed(2)}, ${object.def.y.toFixed(2)})`
        : object.def.type === 'midpoint'
          ? 'Midpoint'
          : object.def.type === 'intersection'
            ? 'Intersection'
            : object.def.type === 'on'
              ? 'Point on object'
              : object.def.type === 'centre'
                ? 'Centre'
                : 'Transformed point';
    case 'line':
      return 'Infinite line';
    case 'segment':
      return 'Line segment';
    case 'ray':
      return 'Ray';
    case 'vector':
      return 'Vector';
    case 'circle':
      return 'Circle';
    case 'arc':
      return 'Arc';
    case 'angle':
      return 'Angle';
    case 'polygon':
      return 'Polygon';
    case 'measure':
      return 'Measurement';
    case 'text':
      return 'Label';
    default:
      return 'Object';
  }
}

/** New objects created since a snapshot, for the construction history. */
export function newObjectIds(before: GeometryDocument, after: GeometryDocument): string[] {
  const existing = new Set(before.objects.map((object) => object.id));
  return after.objects.filter((object) => !existing.has(object.id)).map((object) => object.id);
}

export function baseObjectDefaults<K extends BaseObject['kind']>(kind: K, label: string): BaseObject {
  return {
    id: makeId(kind),
    kind,
    label,
    visible: true,
    locked: false,
    groupId: null,
    style: { ...DEFAULT_STYLE },
    order: 0,
  };
}
