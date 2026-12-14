import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Circle, Group, Layer, Line, Rect, Stage, Text } from 'react-konva';
import type Konva from 'konva';
import { sampleArc } from '../engine/circles';
import { Vec, distance } from '../engine/vec';
import { Scene } from '../model/evaluate';
import { GeometryDocument } from '../model/types';
import { Hit, hitTest } from '../render/hit';
import {
  InstrumentOverlay,
  ModelOptions,
  Projection,
  SceneModel,
  buildSceneModel,
  chooseGridStep,
  themeColors,
  toScreen,
  toWorld,
} from '../render/view';
import { ToolSession } from '../tools/tools';

export interface PointerInfo {
  screen: Vec;
  world: Vec;
  hit: Hit | null;
  shift: boolean;
  secondary: boolean;
  ctrl: boolean;
}

export interface BoardStageProps {
  doc: GeometryDocument;
  scene: Scene;
  theme: 'light' | 'dark';
  selection: string[];
  hovered: string | null;
  session: ToolSession;
  /** Side count used by the live regular-polygon preview. */
  regularSides: number;
  trace: Vec[];
  locus: Vec[][];
  instrument: InstrumentOverlay | null;
  onPointerDown: (info: PointerInfo) => void;
  onPointerMove: (info: PointerInfo) => void;
  onPointerUp: (info: PointerInfo) => void;
  onPointerLeave: () => void;
  onWheel: (delta: number, screen: Vec) => void;
  onDoubleClick: () => void;
  /** Reports the measured size so the workspace can zoom to fit. */
  onSize?: (size: { width: number; height: number }) => void;
  stageRef?: React.RefObject<Konva.Stage>;
}

function screenPolyline(points: Vec[]): number[] {
  return points.flatMap((point) => [point.x, point.y]);
}

export function BoardStage({
  doc,
  scene,
  theme,
  selection,
  hovered,
  session,
  regularSides,
  trace,
  locus,
  instrument,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerLeave,
  onWheel,
  onDoubleClick,
  onSize,
  stageRef,
}: BoardStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 560 });
  const colors = themeColors(theme);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const width = Math.max(240, Math.round(rect.width));
      const height = Math.max(240, Math.round(rect.height));
      setSize((current) =>
        current.width === width && current.height === height ? current : { width, height },
      );
      onSize?.({ width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    // Media-query changes can land after the observer's first report; measuring
    // again on resize keeps the drawing surface matched to the visible canvas.
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [onSize]);

  const projection: Projection = useMemo(() => ({ viewport: doc.viewport, size }), [doc.viewport, size]);

  const modelOptions: ModelOptions = useMemo(
    () => ({ theme, selection, hovered, trace, locus, instrument }),
    [theme, selection, hovered, trace, locus, instrument],
  );

  const model: SceneModel = useMemo(
    () => buildSceneModel(doc, scene, projection, modelOptions),
    [doc, scene, projection, modelOptions],
  );

  const instrumentHandles = useMemo(() => {
    if (!instrument) return [];
    return [
      { id: 'instrument-a' as const, at: toScreen(projection, instrument.a) },
      { id: 'instrument-b' as const, at: toScreen(projection, instrument.b) },
    ];
  }, [instrument, projection]);

  const pointerInfo = useCallback(
    (event: React.PointerEvent<HTMLDivElement>): PointerInfo => {
      const bounds = containerRef.current?.getBoundingClientRect();
      const screen = {
        x: event.clientX - (bounds?.left ?? 0),
        y: event.clientY - (bounds?.top ?? 0),
      };
      const hit = hitTest(doc, scene, projection, screen, 10, instrumentHandles);
      return {
        screen,
        world: toWorld(projection, screen),
        hit,
        shift: event.shiftKey,
        secondary: event.button === 2 || event.ctrlKey,
        ctrl: event.ctrlKey || event.metaKey,
      };
    },
    [doc, scene, projection, instrumentHandles],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button === 1) event.preventDefault();
    (event.currentTarget as HTMLDivElement).setPointerCapture(event.pointerId);
    onPointerDown(pointerInfo(event));
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove(pointerInfo(event));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerUp(pointerInfo(event));
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const bounds = containerRef.current?.getBoundingClientRect();
    onWheel(event.deltaY, {
      x: event.clientX - (bounds?.left ?? 0),
      y: event.clientY - (bounds?.top ?? 0),
    });
  };

  const gridStep = chooseGridStep(doc.viewport.scale, doc.settings.gridSize);

  // Construction preview: the compass is shown as its swept arc; every other
  // tool shows the rubber band between its picks and the cursor.
  const preview: Vec[] = [];
  if (!session.compass) {
    const previewSource = session.tool === 'polygon' || session.tool === 'triangle'
      ? session.vertices
      : session.picks;
    for (const id of previewSource) {
      const point = scene.points.get(id);
      if (point) preview.push(toScreen(projection, point));
    }
    if (session.cursor && preview.length) {
      preview.push(toScreen(projection, session.cursor));
    }
  }

  // Regular polygon preview: the side count can be adjusted while the polygon
  // hangs from the centre, and this shape follows both the count and the cursor.
  const regularPreview = (() => {
    if (session.tool !== 'regular' || session.picks.length !== 1 || !session.cursor) return null;
    const centre = scene.points.get(session.picks[0]);
    if (!centre) return null;
    const radius = distance(centre, session.cursor);
    if (!(radius > 1e-9)) return null;
    const sides = Math.max(3, Math.min(24, Math.round(regularSides)));
    const start = Math.atan2(session.cursor.y - centre.y, session.cursor.x - centre.x);
    return Array.from({ length: sides }, (_, index) => {
      const angle = start + (index * 2 * Math.PI) / sides;
      return toScreen(projection, {
        x: centre.x + radius * Math.cos(angle),
        y: centre.y + radius * Math.sin(angle),
      });
    });
  })();

  const compass = (() => {
    if (!session.compass) return null;
    const centre = scene.points.get(session.compass.centre);
    const through = scene.points.get(session.compass.through);
    if (!centre || !through) return null;
    const radius = distance(centre, through);
    if (!(radius > 1e-9)) return null;
    const screenCentre = toScreen(projection, centre);
    const start = Math.atan2(through.y - centre.y, through.x - centre.x);
    return {
      circle: { x: screenCentre.x, y: screenCentre.y, radius: radius * doc.viewport.scale },
      // Once the width is set the compass "copies" itself: the full opening is
      // visible, and the swept part is drawn as the arc being turned.
      arc: Math.abs(session.compass.sweep) < 1e-4
        ? null
        : sampleArc({ centre, radius }, start, session.compass.sweep).map((point) => toScreen(projection, point)),
    };
  })();

  return (
    <div
      ref={containerRef}
      className="geometry-canvas"
      role="application"
      aria-label="Geometry construction canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={onPointerLeave}
      onWheel={handleWheel}
      onDoubleClick={onDoubleClick}
      onContextMenu={(event) => event.preventDefault()}
      data-tool={session.tool}
    >
      <Stage ref={stageRef} width={size.width} height={size.height} listening={false}>
        <Layer listening={false}>
          <Rect x={0} y={0} width={size.width} height={size.height} fill={colors.background} />
        </Layer>

        <Layer listening={false}>
          {model.grid.map((line, index) => (
            <Line
              key={`grid-${index}`}
              points={[line.a.x, line.a.y, line.b.x, line.b.y]}
              stroke={line.major ? colors.gridMajor : colors.grid}
              strokeWidth={1}
            />
          ))}
          {doc.settings.showAxes
            ? model.axes.map((axis, index) => (
                <Line
                  key={`axis-${index}`}
                  points={[axis.a.x, axis.a.y, axis.b.x, axis.b.y]}
                  stroke={colors.axes}
                  strokeWidth={1.2}
                />
              ))
            : null}
          {model.origin ? <Circle x={model.origin.x} y={model.origin.y} radius={2.4} fill={colors.axes} /> : null}
          {doc.settings.showGrid ? (
            <Text
              x={10}
              y={size.height - 20}
              text={`grid ${gridStep.minor}${doc.settings.snapToGrid ? ' · snap' : ''}`}
              fontSize={10}
              fill={colors.muted}
            />
          ) : null}
        </Layer>

        <Layer listening={false}>
          {model.shapes.map((shape) => {
            if (shape.kind === 'circle') {
              const centre = shape.centre ?? { x: 0, y: 0 };
              return (
                <Circle
                  key={shape.id}
                  x={centre.x}
                  y={centre.y}
                  radius={shape.radius ?? 0}
                  stroke={shape.color}
                  strokeWidth={shape.width}
                  dash={shape.dashed ? [5, 4] : undefined}
                  fill={shape.fill && shape.fillOpacity ? shape.fill : undefined}
                  fillEnabled={Boolean(shape.fill && shape.fillOpacity)}
                  opacity={1}
                  perfectDrawEnabled={false}
                  shadowForStrokeEnabled={false}
                />
              );
            }
            return (
              <Line
                key={shape.id}
                points={screenPolyline(shape.points)}
                stroke={shape.color}
                strokeWidth={shape.width}
                dash={shape.dashed ? [5, 4] : undefined}
                closed={shape.closed}
                fill={shape.closed && shape.fill ? shape.fill : undefined}
                fillEnabled={Boolean(shape.closed && shape.fill)}
                opacity={shape.closed && shape.fillOpacity ? 0.12 + shape.fillOpacity * 0.4 : 1}
                lineJoin="round"
                lineCap="round"
                perfectDrawEnabled={false}
                shadowForStrokeEnabled={false}
              />
            );
          })}
        </Layer>

        <Layer listening={false}>
          {preview.length > 1 ? (
            <Line
              points={screenPolyline(preview)}
              stroke={colors.axes}
              strokeWidth={1.2}
              dash={[4, 4]}
              opacity={0.9}
            />
          ) : null}
          {regularPreview ? (
            <Line
              points={screenPolyline([...regularPreview, regularPreview[0]])}
              stroke={colors.axes}
              strokeWidth={1.2}
              dash={[5, 4]}
              opacity={0.9}
            />
          ) : null}
          {compass ? (
            <Circle
              x={compass.circle.x}
              y={compass.circle.y}
              radius={compass.circle.radius}
              stroke={colors.muted}
              strokeWidth={1}
              dash={[3, 5]}
              opacity={0.55}
            />
          ) : null}
          {compass?.arc ? (
            <Line
              points={screenPolyline(compass.arc)}
              stroke={colors.accent}
              strokeWidth={1.8}
              dash={[6, 4]}
              opacity={0.95}
            />
          ) : null}
          {session.cursor ? (
            <Group>
              <Line
                points={[toScreen(projection, session.cursor).x - 7, toScreen(projection, session.cursor).y, toScreen(projection, session.cursor).x + 7, toScreen(projection, session.cursor).y]}
                stroke={colors.muted}
                strokeWidth={1}
              />
              <Line
                points={[toScreen(projection, session.cursor).x, toScreen(projection, session.cursor).y - 7, toScreen(projection, session.cursor).x, toScreen(projection, session.cursor).y + 7]}
                stroke={colors.muted}
                strokeWidth={1}
              />
            </Group>
          ) : null}
          {model.points.map((point) => (
            <Circle
              key={point.id}
              x={point.at.x}
              y={point.at.y}
              radius={point.radius}
              fill={point.filled ? point.color : colors.background}
              stroke={point.color}
              strokeWidth={1.4}
              perfectDrawEnabled={false}
            />
          ))}
          {model.labels.map((label) => (
            <Text
              key={label.id}
              x={label.at.x}
              y={label.at.y}
              text={label.text}
              fontSize={label.size}
              fontFamily="Instrument Sans, system-ui, sans-serif"
              fontStyle={label.italic ? 'italic' : 'normal'}
              fill={label.color}
              listening={false}
            />
          ))}
        </Layer>
      </Stage>
      <p className="sr-only" aria-live="polite">
        {session.message ?? ''}
      </p>
      <span className="geometry-canvas__scale" aria-hidden="true">
        {Math.round(doc.viewport.scale)} px / unit
      </span>
    </div>
  );
}

/** Bounding box of every visible point, used by "fit to content". */
export function contentBounds(scene: Scene): { minX: number; minY: number; maxX: number; maxY: number } | null {
  const points = [...scene.points.values()];
  if (!points.length) return null;
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const pad = Math.max(1, distance({ x: minX, y: minY }, { x: maxX, y: maxY }) * 0.12);
  return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
}
