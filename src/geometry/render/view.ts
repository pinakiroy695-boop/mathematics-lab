/**
 * Projection from plane coordinates to canvas pixels, plus the draw primitives
 * that both the Konva renderer and the SVG exporter consume.
 *
 * Keeping one projection and one primitive list means an exported image cannot
 * disagree with what the student sees on screen.
 */

import { sampleArc } from '../engine/circles';
import { formatAngle, formatDecimal, formatLength, formatPoint } from '../engine/format';
import { projectPointOnLine } from '../engine/lines';
import { area, centroid, perimeter } from '../engine/polygons';
import { Vec, add, distance, midpoint, normalize, scale, sub } from '../engine/vec';
import { Scene } from '../model/evaluate';
import { BoardSettings, BoardViewport, GeometryDocument, GeometryObject, PaletteId } from '../model/types';

export interface ViewportSize {
  width: number;
  height: number;
}

export interface ThemeColors {
  background: string;
  grid: string;
  gridMajor: string;
  axes: string;
  ink: string;
  muted: string;
  faint: string;
  accent: string;
  paper: string;
}

export function themeColors(theme: 'light' | 'dark'): ThemeColors {
  return theme === 'dark'
    ? {
        background: '#0a0a0a',
        grid: '#262626',
        gridMajor: '#333333',
        axes: '#606060',
        ink: '#fafafa',
        muted: '#a3a3a3',
        faint: '#525252',
        accent: '#ffffff',
        paper: '#171717',
      }
    : {
        background: '#ffffff',
        grid: '#eaeaea',
        gridMajor: '#dddddd',
        axes: '#a3a3a3',
        ink: '#171717',
        muted: '#737373',
        faint: '#c7c7c7',
        accent: '#000000',
        paper: '#fafafa',
      };
}

const PALETTE_LIGHT: Record<PaletteId, string> = {
  ink: '#171717',
  graphite: '#404040',
  slate: '#525252',
  steel: '#737373',
  accent: '#000000',
  muted: '#a3a3a3',
};

const PALETTE_DARK: Record<PaletteId, string> = {
  ink: '#fafafa',
  graphite: '#e5e5e5',
  slate: '#d4d4d4',
  steel: '#a3a3a3',
  accent: '#ffffff',
  muted: '#737373',
};

export function paletteColor(color: PaletteId, theme: 'light' | 'dark'): string {
  return theme === 'dark' ? PALETTE_DARK[color] : PALETTE_LIGHT[color];
}

export interface Projection {
  viewport: BoardViewport;
  size: ViewportSize;
}

export function toScreen(projection: Projection, point: Vec): Vec {
  const { viewport, size } = projection;
  return {
    x: size.width / 2 + (point.x - viewport.centre.x) * viewport.scale,
    y: size.height / 2 - (point.y - viewport.centre.y) * viewport.scale,
  };
}

export function toWorld(projection: Projection, point: Vec): Vec {
  const { viewport, size } = projection;
  return {
    x: viewport.centre.x + (point.x - size.width / 2) / viewport.scale,
    y: viewport.centre.y - (point.y - size.height / 2) / viewport.scale,
  };
}

export interface ShapePrimitive {
  id: string;
  kind: 'polyline' | 'circle';
  points: Vec[];
  centre?: Vec;
  radius?: number;
  color: string;
  width: number;
  dashed: boolean;
  fill?: string;
  fillOpacity?: number;
  closed: boolean;
}

export interface PointPrimitive {
  id: string;
  at: Vec;
  radius: number;
  color: string;
  filled: boolean;
  selected: boolean;
  label: string;
  labelAt: Vec;
  showLabel: boolean;
}

export interface LabelPrimitive {
  id: string;
  at: Vec;
  text: string;
  color: string;
  size: number;
  italic?: boolean;
  align?: 'left' | 'center' | 'right';
}

export interface SceneModel {
  grid: Array<{ a: Vec; b: Vec; major: boolean }>;
  axes: Array<{ a: Vec; b: Vec }>;
  origin: Vec | null;
  shapes: ShapePrimitive[];
  points: PointPrimitive[];
  labels: LabelPrimitive[];
  /** Error badges for objects that could not be constructed. */
  errors: Array<{ at: Vec; text: string }>;
}

export interface ModelOptions {
  theme: 'light' | 'dark';
  selection: string[];
  hovered: string | null;
  trace: Vec[];
  locus: Vec[][];
  instrument?: InstrumentOverlay | null;
}

export interface InstrumentOverlay {
  kind: 'ruler' | 'protractor';
  a: Vec;
  b: Vec;
  angle?: number;
}

/** Grid step that keeps at least ~24 px between minor lines. */
export function chooseGridStep(scale: number, base: number): { minor: number; major: number } {
  let minor = base > 0 ? base : 1;
  while (minor * scale < 18) minor *= 2;
  while (minor * scale > 90) minor /= 2;
  return { minor, major: minor * 5 };
}

function niceGridValues(min: number, max: number, step: number): number[] {
  if (!(step > 0)) return [];
  const values: number[] = [];
  const start = Math.ceil(min / step) * step;
  const limit = Math.min(4000, Math.floor((max - start) / step) + 2);
  for (let index = 0; index < limit; index += 1) {
    const value = start + index * step;
    if (value > max) break;
    values.push(value);
  }
  return values;
}

export function buildSceneModel(
  doc: GeometryDocument,
  scene: Scene,
  projection: Projection,
  options: ModelOptions,
): SceneModel {
  const colors = themeColors(options.theme);
  const { settings } = doc;
  const selected = new Set(options.selection);
  const model: SceneModel = {
    grid: [],
    axes: [],
    origin: null,
    shapes: [],
    points: [],
    labels: [],
    errors: [],
  };

  const worldCorners = [
    toWorld(projection, { x: 0, y: 0 }),
    toWorld(projection, { x: projection.size.width, y: 0 }),
    toWorld(projection, { x: 0, y: projection.size.height }),
    toWorld(projection, { x: projection.size.width, y: projection.size.height }),
  ];
  const minX = Math.min(...worldCorners.map((point) => point.x));
  const maxX = Math.max(...worldCorners.map((point) => point.x));
  const minY = Math.min(...worldCorners.map((point) => point.y));
  const maxY = Math.max(...worldCorners.map((point) => point.y));

  if (settings.showGrid) {
    const { minor, major } = chooseGridStep(doc.viewport.scale, settings.gridSize);
    for (const x of niceGridValues(minX, maxX, minor)) {
      const isMajor = Math.abs(x / major - Math.round(x / major)) < 1e-6;
      model.grid.push({
        a: toScreen(projection, { x, y: minY }),
        b: toScreen(projection, { x, y: maxY }),
        major: isMajor,
      });
    }
    for (const y of niceGridValues(minY, maxY, minor)) {
      const isMajor = Math.abs(y / major - Math.round(y / major)) < 1e-6;
      model.grid.push({
        a: toScreen(projection, { x: minX, y }),
        b: toScreen(projection, { x: maxX, y }),
        major: isMajor,
      });
    }
  }

  if (settings.showAxes) {
    if (minY <= 0 && maxY >= 0) {
      model.axes.push({
        a: toScreen(projection, { x: minX, y: 0 }),
        b: toScreen(projection, { x: maxX, y: 0 }),
      });
    }
    if (minX <= 0 && maxX >= 0) {
      model.axes.push({
        a: toScreen(projection, { x: 0, y: minY }),
        b: toScreen(projection, { x: 0, y: maxY }),
      });
    }
  }
  if (settings.showOrigin && minX <= 0 && maxX >= 0 && minY <= 0 && maxY >= 0) {
    model.origin = toScreen(projection, { x: 0, y: 0 });
  }

  const colorFor = (object: GeometryObject) => paletteColor(object.style.color, options.theme);
  const dash = (object: GeometryObject) => object.style.dashed;

  for (const object of doc.objects) {
    if (!object.visible) continue;
    const color = colorFor(object);
    const emphasised = selected.has(object.id) || options.hovered === object.id;

    if (object.kind === 'line' || object.kind === 'segment' || object.kind === 'ray' || object.kind === 'vector') {
      const extent = scene.linear.get(object.id);
      if (!extent) continue;
      let a = extent.a;
      let b = extent.b;
      const line = scene.lines.get(object.id);
      if (object.kind === 'vector' && line) {
        // Vectors keep their arrow at the named end point.
        const worldSpan = distance(a, b);
        if (worldSpan > 1e-9) {
          const dir = normalize(sub(b, a))!;
          b = add(a, scale(dir, Math.min(worldSpan, 1e4)));
        }
      }
      const screenA = toScreen(projection, a);
      const screenB = toScreen(projection, b);
      model.shapes.push({
        id: object.id,
        kind: 'polyline',
        points: [screenA, screenB],
        color: emphasised ? colors.accent : color,
        width: object.style.lineWidth + (emphasised ? 0.8 : 0),
        dashed: dash(object),
        closed: false,
      });
      if (object.kind === 'vector') {
        const direction = normalize(sub(screenB, screenA));
        if (direction) {
          const size = 9;
          const left = {
            x: screenB.x - direction.x * size - direction.y * size * 0.5,
            y: screenB.y - direction.y * size + direction.x * size * 0.5,
          };
          const right = {
            x: screenB.x - direction.x * size + direction.y * size * 0.5,
            y: screenB.y - direction.y * size - direction.x * size * 0.5,
          };
          model.shapes.push({
            id: `${object.id}-head`,
            kind: 'polyline',
            points: [left, screenB, right],
            color: emphasised ? colors.accent : color,
            width: 1.4,
            dashed: false,
            closed: false,
          });
        }
      }
      if (object.style.showLabel && settings.showLabels && object.kind !== 'line') {
        const middle = midpoint(screenA, screenB);
        const normal = normalize({ x: -(screenB.y - screenA.y), y: screenB.x - screenA.x });
        model.labels.push({
          id: `${object.id}-label`,
          at: normal ? add(middle, scale(normal, 12)) : middle,
          text: object.label,
          color: colors.muted,
          size: 11,
        });
      }
    }

    if (object.kind === 'circle') {
      const circle = scene.circles.get(object.id);
      if (!circle) continue;
      model.shapes.push({
        id: object.id,
        kind: 'circle',
        points: [],
        centre: toScreen(projection, circle.centre),
        radius: circle.radius * doc.viewport.scale,
        color: emphasised ? colors.accent : color,
        width: object.style.lineWidth + (emphasised ? 0.8 : 0),
        dashed: dash(object),
        fill: color,
        fillOpacity: object.style.fill * 0.35,
        closed: true,
      });
      if (settings.showLabels && object.style.showLabel) {
        model.labels.push({
          id: `${object.id}-label`,
          at: add(toScreen(projection, circle.centre), { x: 0, y: -circle.radius * doc.viewport.scale - 10 }),
          text: object.label,
          color: colors.muted,
          size: 11,
        });
      }
    }

    if (object.kind === 'arc') {
      const arc = scene.arcs.get(object.id);
      if (!arc) continue;
      model.shapes.push({
        id: object.id,
        kind: 'polyline',
        points: arc.points.map((point) => toScreen(projection, point)),
        color: emphasised ? colors.accent : color,
        width: object.style.lineWidth + (emphasised ? 0.8 : 0),
        dashed: dash(object),
        closed: false,
      });
    }

    if (object.kind === 'polygon') {
      const vertices = scene.polygons.get(object.id);
      if (!vertices || vertices.length < 2) continue;
      model.shapes.push({
        id: object.id,
        kind: 'polyline',
        points: vertices.map((point) => toScreen(projection, point)),
        color: emphasised ? colors.accent : color,
        width: object.style.lineWidth + (emphasised ? 0.8 : 0),
        dashed: dash(object),
        fill: color,
        fillOpacity: object.style.fill * 0.5,
        closed: true,
      });
      if (settings.showLabels && object.style.showLabel) {
        const middle = centroid(vertices);
        const inside = toScreen(projection, middle);
        model.labels.push({
          id: `${object.id}-label`,
          at: inside,
          text: object.label,
          color: colors.muted,
          size: 11,
        });
      }
    }

    if (object.kind === 'angle') {
      const angle = scene.angles.get(object.id);
      if (!angle) continue;
      // The arms are part of the angle. Without them an angle built from three
      // free points shows only a floating arc and value with no visible lines.
      const vertexScreen = toScreen(projection, angle.vertex);
      model.shapes.push(
        {
          id: `${object.id}-arm-a`,
          kind: 'polyline',
          points: [vertexScreen, toScreen(projection, angle.a)],
          color: emphasised ? colors.accent : color,
          width: 1,
          dashed: false,
          closed: false,
        },
        {
          id: `${object.id}-arm-b`,
          kind: 'polyline',
          points: [vertexScreen, toScreen(projection, angle.b)],
          color: emphasised ? colors.accent : color,
          width: 1,
          dashed: false,
          closed: false,
        },
      );
      const radius = Math.min(
        90,
        Math.max(26, Math.min(distance(angle.vertex, angle.a), distance(angle.vertex, angle.b)) * doc.viewport.scale * 0.42),
      );
      const start = Math.atan2(-(angle.a.y - angle.vertex.y), angle.a.x - angle.vertex.x);
      const magnitude = angle.reflex ? Math.PI * 2 - angle.value : angle.value;
      const sweep = angle.oriented >= 0 ? magnitude : -magnitude;
      const circle = { centre: angle.vertex, radius: radius / doc.viewport.scale };
      const points = sampleArc(circle, start, sweep).map((point) => toScreen(projection, point));
      model.shapes.push({
        id: `${object.id}-arc`,
        kind: 'polyline',
        points,
        color: emphasised ? colors.accent : color,
        width: 1.4,
        dashed: false,
        fill: color,
        fillOpacity: 0.08,
        closed: false,
      });
      if (settings.showLabels) {
        const labelAngle = start + sweep / 2;
        model.labels.push({
          id: `${object.id}-label`,
          at: {
            x: toScreen(projection, angle.vertex).x + Math.cos(labelAngle) * (radius + 14),
            y: toScreen(projection, angle.vertex).y + Math.sin(labelAngle) * (radius + 14),
          },
          text: formatAngle(angle.value, settings.angleMode, settings.precision, settings.preferExact).text,
          color: colors.muted,
          size: 11,
        });
      }
    }

    if (object.kind === 'point') {
      const point = scene.points.get(object.id);
      if (!point) {
        const error = scene.errors.get(object.id);
        if (error) model.errors.push({ at: toScreen(projection, doc.viewport.centre), text: `${object.label}: ${error}` });
        continue;
      }
      const screen = toScreen(projection, point);
      const isSelected = selected.has(object.id);
      model.points.push({
        id: object.id,
        at: screen,
        radius: object.style.pointSize + (isSelected ? 1.6 : 0),
        color: isSelected ? colors.accent : color,
        filled: object.def.type === 'free',
        selected: isSelected,
        label: object.label,
        labelAt: { x: screen.x + 8, y: screen.y - 9 },
        showLabel: object.style.showLabel && settings.showLabels,
      });
      // Points carry their exam-style name on the board; the primitive above
      // also keeps it for hit testing and export. Other object names may stay
      // hidden, but a point without its letter is hard to refer to.
      if (object.style.showLabel && settings.showLabels) {
        model.labels.push({
          id: `${object.id}-name`,
          at: { x: screen.x + 8, y: screen.y - 16 },
          text: object.label,
          color: isSelected ? colors.accent : color,
          size: 12,
          italic: true,
        });
      }
      if (isSelected) {
        model.points.push({
          id: `${object.id}-halo`,
          at: screen,
          radius: object.style.pointSize + 5,
          color: colors.accent,
          filled: false,
          selected: false,
          label: '',
          labelAt: screen,
          showLabel: false,
        });
      }
      continue;
    }

    if (object.kind === 'measure') {
      const display = scene.measures.get(object.id);
      if (!display) continue;
      const anchor = measureAnchor(doc, scene, object, projection);
      if (!anchor) continue;
      model.labels.push({
        id: object.id,
        at: anchor,
        text: `${object.label} = ${display.text}${display.exact ? '' : ' ≈'}`,
        color: colors.muted,
        size: 11,
      });
      continue;
    }

    if (object.kind === 'text') {
      const text = scene.texts.get(object.id);
      if (!text) continue;
      model.labels.push({
        id: object.id,
        at: toScreen(projection, text.point),
        text: text.text,
        color: color,
        size: 13,
        align: 'left',
      });
    }
  }

  for (const id of selected) {
    const object = doc.objects.find((entry) => entry.id === id);
    if (!object || object.visible) continue;
    const anchor = measureAnchor(doc, scene, object, projection);
    if (anchor) model.errors.push({ at: anchor, text: `${object.label} is hidden` });
  }

  if (options.trace.length > 1) {
    model.shapes.push({
      id: 'trace',
      kind: 'polyline',
      points: options.trace.map((point) => toScreen(projection, point)),
      color: colors.faint,
      width: 1.2,
      dashed: false,
      closed: false,
    });
  }

  options.locus.forEach((path, index) => {
    if (path.length < 2) return;
    model.shapes.push({
      id: `locus-${index}`,
      kind: 'polyline',
      points: path.map((point) => toScreen(projection, point)),
      color: colors.muted,
      width: 1.2,
      dashed: true,
      closed: false,
    });
  });

  if (options.instrument) model.shapes.push(...instrumentShapes(options.instrument, projection, colors));

  return model;
}

function instrumentShapes(
  instrument: InstrumentOverlay,
  projection: Projection,
  colors: ThemeColors,
): ShapePrimitive[] {
  const a = toScreen(projection, instrument.a);
  const b = toScreen(projection, instrument.b);
  const length = distance(a, b);
  if (length < 1) return [];
  const dir = normalize(sub(b, a));
  if (!dir) return [];
  const normal = { x: -dir.y, y: dir.x };
  const shapes: ShapePrimitive[] = [];
  if (instrument.kind === 'ruler') {
    const width = 26;
    const body = [
      add(a, scale(normal, width / 2)),
      add(b, scale(normal, width / 2)),
      add(b, scale(normal, -width / 2)),
      add(a, scale(normal, -width / 2)),
    ];
    shapes.push({
      id: 'instrument-ruler',
      kind: 'polyline',
      points: body,
      color: colors.axes,
      width: 1,
      dashed: false,
      fill: colors.paper,
      fillOpacity: 0.92,
      closed: true,
    });
    const ticks = Math.min(120, Math.floor(length / 8));
    for (let index = 0; index <= ticks; index += 1) {
      const t = index / Math.max(1, ticks);
      const base = add(a, scale(sub(b, a), t * (length / Math.max(length, 1))));
      const major = index % 5 === 0;
      shapes.push({
        id: `instrument-tick-${index}`,
        kind: 'polyline',
        points: [add(base, scale(normal, width / 2)), add(base, scale(normal, width / 2 - (major ? 9 : 5)))],
        color: colors.axes,
        width: 0.8,
        dashed: false,
        closed: false,
      });
    }
  } else {
    const radius = Math.min(length, 150);
    const segments = 60;
    const points: Vec[] = [];
    for (let index = 0; index <= segments; index += 1) {
      const angle = Math.PI - (index / segments) * Math.PI;
      points.push({
        x: a.x + Math.cos(angle) * radius,
        y: a.y - Math.sin(angle) * radius,
      });
    }
    shapes.push({
      id: 'instrument-protractor',
      kind: 'polyline',
      points,
      color: colors.axes,
      width: 1,
      dashed: false,
      fill: colors.paper,
      fillOpacity: 0.9,
      closed: false,
    });
    for (let degree = 0; degree <= 180; degree += 10) {
      const angle = Math.PI - (degree / 180) * Math.PI;
      const inner = radius - (degree % 30 === 0 ? 12 : 7);
      shapes.push({
        id: `instrument-degree-${degree}`,
        kind: 'polyline',
        points: [
          { x: a.x + Math.cos(angle) * radius, y: a.y - Math.sin(angle) * radius },
          { x: a.x + Math.cos(angle) * inner, y: a.y - Math.sin(angle) * inner },
        ],
        color: colors.axes,
        width: 0.8,
        dashed: false,
        closed: false,
      });
    }
  }
  return shapes;
}

export function measureAnchor(
  doc: GeometryDocument,
  scene: Scene,
  object: GeometryObject,
  projection: Projection,
): Vec | null {
  if (object.kind !== 'measure') return null;
  const def = object.def;
  if (def.type === 'distance') {
    const a = scene.points.get(def.a);
    const b = scene.points.get(def.b);
    if (!a || !b) return null;
    const screen = midpoint(toScreen(projection, a), toScreen(projection, b));
    return { x: screen.x, y: screen.y - 10 };
  }
  if (def.type === 'angle') {
    const angle = scene.angles.get(def.object);
    if (!angle) return null;
    const screen = toScreen(projection, angle.vertex);
    return { x: screen.x, y: screen.y + 26 };
  }
  const linear = scene.linear.get(def.object);
  if (linear) {
    const screen = midpoint(toScreen(projection, linear.a), toScreen(projection, linear.b));
    return { x: screen.x, y: screen.y - 12 };
  }
  const polygon = scene.polygons.get(def.object);
  if (polygon && polygon.length) {
    const screen = toScreen(projection, centroid(polygon));
    return { x: screen.x, y: screen.y + 14 };
  }
  const circle = scene.circles.get(def.object);
  if (circle) {
    const screen = toScreen(projection, circle.centre);
    return { x: screen.x, y: screen.y - circle.radius * doc.viewport.scale - 24 };
  }
  return null;
}

/** Snapping that respects the board settings and the current objects. */
export function snapTarget(
  projection: Projection,
  settings: BoardSettings,
  scene: Scene,
  doc: GeometryDocument,
  screenPoint: Vec,
  tolerance = 12,
): { point: Vec; objectId?: string; pointId?: string } {
  const world = toWorld(projection, screenPoint);
  let best: { point: Vec; objectId?: string; pointId?: string } | null = null;
  let bestDistance = tolerance;

  if (settings.snapToPoints) {
    for (const [id, point] of scene.points) {
      const screen = toScreen(projection, point);
      const gap = distance(screen, screenPoint);
      if (gap <= bestDistance) {
        bestDistance = gap;
        best = { point, pointId: id };
      }
    }
  }

  if (!best && settings.snapToPoints) {
    // Points on lines, circles and polygon edges within tolerance.
    for (const object of doc.objects) {
      if (!object.visible) continue;
      const line = scene.lines.get(object.id);
      if (line && object.kind !== 'point') {
        const foot = projectPointOnLine(line, world);
        const gap = distance(toScreen(projection, foot), screenPoint);
        if (gap <= bestDistance) {
          bestDistance = gap;
          best = { point: foot, objectId: object.id };
        }
      }
      const circle = scene.circles.get(object.id);
      if (circle) {
        const offset = sub(world, circle.centre);
        const len = Math.hypot(offset.x, offset.y);
        if (len > 1e-9) {
          const clamped = add(circle.centre, scale(offset, circle.radius / len));
          const gap = distance(toScreen(projection, clamped), screenPoint);
          if (gap <= bestDistance) {
            bestDistance = gap;
            best = { point: clamped, objectId: object.id };
          }
        }
      }
    }
  }

  if (settings.snapToGrid && (!best || bestDistance > 4)) {
    const step = Math.max(1e-6, settings.gridSize);
    const snapped = { x: Math.round(world.x / step) * step, y: Math.round(world.y / step) * step };
    best = { point: snapped };
  }

  return best ?? { point: world };
}

/** Human-readable summary of the current viewport, for the status bar. */
export function viewportSummary(viewport: BoardViewport, settings: BoardSettings): string {
  const perUnit = Math.round(viewport.scale);
  return `Origin ${formatPoint(viewport.centre, settings.precision)} · ${perUnit} px per unit`;
}

/** Measurement rows for the right-hand panel and CSV export. */
export function measurementRows(
  doc: GeometryDocument,
  scene: Scene,
  settings: BoardSettings,
): Array<{ id: string; label: string; text: string; exact: boolean }> {
  const rows: Array<{ id: string; label: string; text: string; exact: boolean }> = [];
  for (const object of doc.objects) {
    if (!object.visible) continue;
    if (object.kind === 'measure') {
      const display = scene.measures.get(object.id);
      if (display) rows.push({ id: object.id, label: object.label, text: display.text, exact: display.exact });
      continue;
    }
    if (object.kind === 'polygon') {
      const vertices = scene.polygons.get(object.id);
      if (!vertices || vertices.length < 3) continue;
      rows.push({
        id: `${object.id}-area`,
        label: `Area of ${object.label}`,
        text: formatLength(area(vertices), settings.precision, settings.preferExact).text,
        exact: false,
      });
      rows.push({
        id: `${object.id}-perimeter`,
        label: `Perimeter of ${object.label}`,
        text: formatLength(perimeter(vertices), settings.precision, settings.preferExact).text,
        exact: formatLength(perimeter(vertices), settings.precision, true).exact,
      });
    }
    if (object.kind === 'circle') {
      const circle = scene.circles.get(object.id);
      if (!circle) continue;
      rows.push({
        id: `${object.id}-radius`,
        label: `Radius of ${object.label}`,
        text: formatDecimal(circle.radius, settings.precision),
        exact: false,
      });
    }
  }
  return rows;
}

/** Instrument readouts: the ruler measures the plane distance it spans. */
export function rulerMeasure(a: Vec, b: Vec): number {
  return distance(a, b);
}

export function instrumentRotation(a: Vec, b: Vec): number {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

/** The protractor's dial angle at its centre, between two rays. */
export function protractorAngle(a: Vec, b: Vec, point: Vec): number {
  const first = normalize(sub(a, point));
  const second = normalize(sub(b, point));
  if (!first || !second) return 0;
  return Math.abs(Math.atan2(first.x * second.y - first.y * second.x, first.x * second.x + first.y * second.y));
}

export { toScreen as projectPoint };
export { toWorld as unprojectPoint };
