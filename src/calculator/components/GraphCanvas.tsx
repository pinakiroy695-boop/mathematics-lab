import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AnalysisOverlay,
  CalculatorDoc,
  GraphTable,
  Viewport,
  WorkspaceAnalysis,
} from '../types';
import { useResolvedTheme } from '../../app/useResolvedTheme';
import {
  GRAPH_THEMES,
  SceneExpression,
  SceneOptions,
  SceneTable,
  drawHoverOverlay,
  drawScene,
} from '../render/scene';
import {
  adjustToAspect,
  centerAtOrigin,
  defaultViewport,
  fitViewport,
  panViewport,
  zoomViewport,
} from '../render/viewport';
import { Point } from '../render/plot';
import { resolveCurveColor } from '../state/workspace';

export interface GraphCanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
  centerOrigin: () => void;
  fit: () => void;
  getCanvas: () => HTMLCanvasElement | null;
}

interface Props {
  doc: CalculatorDoc;
  analysis: WorkspaceAnalysis;
  params: Record<string, number>;
  selectedId: string | null;
  overlay: AnalysisOverlay;
  onSelect: (id: string | null) => void;
  onViewportChange: (viewport: Viewport) => void;
  onMovePoint: (id: string, x: number, y: number) => void;
}

interface PointerRecord {
  x: number;
  y: number;
}

function parsePointRows(table: GraphTable): Point[] {
  const points: Point[] = [];
  for (const row of table.rows) {
    if (!row.x.trim() || !row.y.trim()) continue;
    const x = Number(row.x);
    const y = Number(row.y);
    if (Number.isFinite(x) && Number.isFinite(y)) points.push({ x, y });
  }
  return points;
}

function trimmedPoints(points: Point[]): Point[] {
  if (points.length < 40) return points;
  const ys = points.map((point) => point.y).sort((a, b) => a - b);
  const low = ys[Math.floor(ys.length * 0.02)];
  const high = ys[Math.floor(ys.length * 0.98)];
  const filtered = points.filter((point) => point.y >= low && point.y <= high);
  return filtered.length >= 4 ? filtered : points;
}

export const GraphCanvas = forwardRef<GraphCanvasHandle, Props>(function GraphCanvas(
  { doc, analysis, params, selectedId, overlay, onSelect, onViewportChange, onMovePoint },
  ref,
) {
  const themeName = useResolvedTheme();
  const theme = GRAPH_THEMES[themeName];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState({ width: 800, height: 560 });
  const [renderError, setRenderError] = useState<string | null>(null);
  const viewportRef = useRef(doc.viewport);
  const hoverRef = useRef<{ x: number; y: number } | null>(null);
  const hoverFrame = useRef<number | null>(null);
  const pointers = useRef(new Map<number, PointerRecord>());
  const dragRef = useRef<{
    mode: 'pan' | 'point' | 'none';
    pointerId: number;
    lastX: number;
    lastY: number;
    startX: number;
    startY: number;
    moved: boolean;
    expressionId?: string;
  } | null>(null);
  const pinchRef = useRef<{
    distance: number;
    centerX: number;
    centerY: number;
    viewport: Viewport;
  } | null>(null);

  useEffect(() => {
    viewportRef.current = doc.viewport;
  }, [doc.viewport]);

  const expressions = useMemo<SceneExpression[]>(
    () =>
      doc.expressions.map((expression) => {
        const parsed = analysis.parsed.get(expression.id);
        return {
          id: expression.id,
          parsed:
            parsed ?? {
              kind: 'empty',
              input: expression.input,
              variables: [],
              parameters: [],
            },
          color: resolveCurveColor(expression.color, themeName),
          visible: expression.visible,
          label: expression.label,
          tMin: expression.tMin,
          tMax: expression.tMax,
        };
      }),
    [analysis, doc.expressions, themeName],
  );

  const tables = useMemo<SceneTable[]>(
    () =>
      doc.tables.map((table) => ({
        id: table.id,
        color: resolveCurveColor(table.color, themeName),
        visible: table.visible,
        connect: table.connect,
        points: parsePointRows(table),
      })),
    [doc.tables, themeName],
  );

  const sceneOptions = useMemo<SceneOptions>(
    () => ({
      width: size.width,
      height: size.height,
      viewport: doc.viewport,
      theme,
      settings: doc.settings,
      angleMode: doc.angleMode,
      params,
      definitions: analysis.definitions,
      expressions,
      tables,
      selectedId,
      overlay,
    }),
    [
      size.width,
      size.height,
      doc.viewport,
      doc.settings,
      doc.angleMode,
      theme,
      params,
      analysis.definitions,
      expressions,
      tables,
      selectedId,
      overlay,
    ],
  );

  const applyViewport = useCallback(
    (viewport: Viewport) => {
      viewportRef.current = viewport;
      onViewportChange(viewport);
    },
    [onViewportChange],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!canvas || !overlayCanvas) return;
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const pixelWidth = Math.max(1, Math.round(size.width * dpr));
    const pixelHeight = Math.max(1, Math.round(size.height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      overlayCanvas.width = pixelWidth;
      overlayCanvas.height = pixelHeight;
    }
    const context = canvas.getContext('2d');
    const overlayContext = overlayCanvas.getContext('2d');
    if (!context || !overlayContext) return;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    overlayContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    try {
      drawScene(context, sceneOptions);
      setRenderError(null);
    } catch (error) {
      console.error('Graph rendering failed', error);
      setRenderError('This view could not be drawn. Try resetting the window.');
      context.clearRect(0, 0, size.width, size.height);
      context.fillStyle = theme.background;
      context.fillRect(0, 0, size.width, size.height);
    }
    overlayContext.clearRect(0, 0, size.width, size.height);
    if (hoverRef.current) {
      drawHoverOverlay(overlayContext, sceneOptions, hoverRef.current);
    }
  }, [sceneOptions, size.width, size.height, theme.background]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frame);
  }, [draw]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const update = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (size.width <= 0 || size.height <= 0) return;
    const aspect = size.width / size.height;
    const current = viewportRef.current;
    const ySpan = current.yMax - current.yMin;
    const xSpan = current.xMax - current.xMin;
    if (Math.abs(xSpan / ySpan - aspect) > 0.01) {
      applyViewport(adjustToAspect(current, aspect));
    }
  }, [size.width, size.height, applyViewport]);

  const paintHover = useCallback(
    (point: { x: number; y: number } | null) => {
      hoverRef.current = point;
      if (hoverFrame.current !== null) return;
      hoverFrame.current = window.requestAnimationFrame(() => {
        hoverFrame.current = null;
        const overlayCanvas = overlayCanvasRef.current;
        if (!overlayCanvas) return;
        const context = overlayCanvas.getContext('2d');
        if (!context) return;
        drawHoverOverlay(context, sceneOptions, hoverRef.current);
      });
    },
    [sceneOptions],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = container.getBoundingClientRect();
      const pointX = event.clientX - rect.left;
      const pointY = event.clientY - rect.top;
      const factor = Math.exp(event.deltaY * 0.0015);
      applyViewport(
        zoomViewport(
          viewportRef.current,
          factor,
          pointX,
          pointY,
          rect.width,
          rect.height,
        ),
      );
    };
    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, [applyViewport]);

  const hitPoint = useCallback(
    (px: number, py: number): { id: string; x: number; y: number } | null => {
      const transform = {
        x: (viewportRef.current.xMin + (px / size.width) * (viewportRef.current.xMax - viewportRef.current.xMin)),
        y: (viewportRef.current.yMax - (py / size.height) * (viewportRef.current.yMax - viewportRef.current.yMin)),
      };
      let best = 13;
      let hit: { id: string; x: number; y: number } | null = null;
      for (const expression of doc.expressions) {
        if (!expression.visible) continue;
        const parsed = analysis.parsed.get(expression.id);
        if (!parsed || parsed.kind !== 'point' || parsed.issue) continue;
        const dx = ((parsed.x - transform.x) / (viewportRef.current.xMax - viewportRef.current.xMin)) * size.width;
        const dy = ((parsed.y - transform.y) / (viewportRef.current.yMax - viewportRef.current.yMin)) * size.height;
        const distance = Math.hypot(dx, dy);
        if (distance < best) {
          best = distance;
          hit = { id: expression.id, x: parsed.x, y: parsed.y };
        }
      }
      return hit;
    },
    [analysis, doc.expressions, size.height, size.width],
  );

  const selectAt = useCallback(
    (px: number, py: number) => {
      const hit = hitPoint(px, py);
      if (hit) {
        onSelect(hit.id);
        return;
      }
      const x = viewportRef.current.xMin +
        (px / size.width) * (viewportRef.current.xMax - viewportRef.current.xMin);
      let best = 11;
      let selected: string | null = null;
      for (const expression of doc.expressions) {
        if (!expression.visible) continue;
        const parsed = analysis.parsed.get(expression.id);
        if (!parsed || parsed.issue) continue;
        if (parsed.kind !== 'cartesian' && parsed.kind !== 'definition') continue;
        try {
          const y = parsed.evaluate(x, {
            params,
            angleMode: doc.angleMode,
            functions: analysis.definitions,
          });
          if (!Number.isFinite(y)) continue;
          const screenY =
            size.height -
            ((y - viewportRef.current.yMin) /
              (viewportRef.current.yMax - viewportRef.current.yMin)) *
              size.height;
          const distance = Math.abs(screenY - py);
          if (distance < best) {
            best = distance;
            selected = expression.id;
          }
        } catch {
          // A plot that cannot be evaluated is not selectable.
        }
      }
      onSelect(selected);
    },
    [analysis, doc.angleMode, doc.expressions, hitPoint, onSelect, params, size.height, size.width],
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      pointers.current.set(event.pointerId, { x: px, y: py });
      event.currentTarget.setPointerCapture?.(event.pointerId);

      if (pointers.current.size === 1) {
        const hit = hitPoint(px, py);
        dragRef.current = {
          mode: hit ? 'point' : 'pan',
          pointerId: event.pointerId,
          lastX: px,
          lastY: py,
          startX: px,
          startY: py,
          moved: false,
          expressionId: hit?.id,
        };
        if (hit) onSelect(hit.id);
      } else if (pointers.current.size === 2) {
        const values = [...pointers.current.values()];
        pinchRef.current = {
          distance: Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y),
          centerX: (values[0].x + values[1].x) / 2,
          centerY: (values[0].y + values[1].y) / 2,
          viewport: viewportRef.current,
        };
        dragRef.current = null;
      }
    },
    [hitPoint, onSelect],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      if (pointers.current.has(event.pointerId)) {
        pointers.current.set(event.pointerId, { x: px, y: py });
      }

      if (pointers.current.size === 2 && pinchRef.current) {
        const values = [...pointers.current.values()];
        const distance = Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y);
        const centerX = (values[0].x + values[1].x) / 2;
        const centerY = (values[0].y + values[1].y) / 2;
        if (distance > 0) {
          const start = pinchRef.current;
          let next = zoomViewport(
            start.viewport,
            start.distance / distance,
            start.centerX,
            start.centerY,
            rect.width,
            rect.height,
          );
          next = panViewport(
            next,
            centerX - start.centerX,
            centerY - start.centerY,
            rect.width,
            rect.height,
          );
          applyViewport(next);
        }
        return;
      }

      const drag = dragRef.current;
      if (!drag) {
        paintHover({ x: px, y: py });
        return;
      }

      const dx = px - drag.lastX;
      const dy = py - drag.lastY;
      drag.lastX = px;
      drag.lastY = py;
      if (Math.hypot(px - drag.startX, py - drag.startY) > 4) drag.moved = true;

      if (drag.mode === 'point' && drag.expressionId) {
        const x = viewportRef.current.xMin +
          (px / rect.width) * (viewportRef.current.xMax - viewportRef.current.xMin);
        const y = viewportRef.current.yMax -
          (py / rect.height) * (viewportRef.current.yMax - viewportRef.current.yMin);
        onMovePoint(drag.expressionId, x, y);
      } else if (drag.mode === 'pan') {
        applyViewport(
          panViewport(viewportRef.current, dx, dy, rect.width, rect.height),
        );
      }
      paintHover({ x: px, y: py });
    },
    [applyViewport, onMovePoint, paintHover],
  );

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      pointers.current.delete(event.pointerId);
      if (pointers.current.size < 2) pinchRef.current = null;
      const drag = dragRef.current;
      if (drag && drag.pointerId === event.pointerId) {
        if (!drag.moved && drag.mode === 'pan') {
          selectAt(drag.startX, drag.startY);
        }
        dragRef.current = null;
      }
      if (pointers.current.size === 0) paintHover(null);
    },
    [paintHover, selectAt],
  );

  const handlePointerLeave = useCallback(() => {
    if (pointers.current.size === 0) {
      paintHover(null);
    }
  }, [paintHover]);

  const zoomBy = useCallback(
    (factor: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      applyViewport(
        zoomViewport(viewportRef.current, factor, rect.width / 2, rect.height / 2, rect.width, rect.height),
      );
    },
    [applyViewport],
  );

  const resetView = useCallback(() => {
    applyViewport(defaultViewport(size.width / Math.max(1, size.height)));
  }, [applyViewport, size.height, size.width]);

  const centerOrigin = useCallback(() => {
    applyViewport(centerAtOrigin(viewportRef.current));
  }, [applyViewport]);

  const fitGraphs = useCallback(() => {
    const points: Point[] = [];
    const base = {
      params,
      angleMode: doc.angleMode,
      functions: analysis.definitions,
    };
    for (const expression of doc.expressions) {
      if (!expression.visible) continue;
      const parsed = analysis.parsed.get(expression.id);
      if (!parsed || parsed.issue) continue;
      try {
        if (parsed.kind === 'cartesian' || parsed.kind === 'definition') {
          for (let i = 0; i <= 160; i += 1) {
            const x =
              doc.viewport.xMin +
              ((doc.viewport.xMax - doc.viewport.xMin) * i) / 160;
            const y = parsed.evaluate(x, base);
            if (Number.isFinite(y)) points.push({ x, y });
          }
        } else if (parsed.kind === 'vertical') {
          for (let i = 0; i <= 160; i += 1) {
            const y =
              doc.viewport.yMin +
              ((doc.viewport.yMax - doc.viewport.yMin) * i) / 160;
            const x = parsed.evaluate(y, base);
            if (Number.isFinite(x)) points.push({ x, y });
          }
        } else if (parsed.kind === 'parametric' || parsed.kind === 'polar') {
          const from = expression.tMin ?? 0;
          const to = expression.tMax ?? Math.PI * 2;
          for (let i = 0; i <= 300; i += 1) {
            const t = from + ((to - from) * i) / 300;
            if (parsed.kind === 'parametric') {
              const point = parsed.evaluate(t, base);
              if (Number.isFinite(point.x) && Number.isFinite(point.y)) points.push(point);
            } else {
              const r = parsed.evaluate(t, base);
              const point = { x: r * Math.cos(t), y: r * Math.sin(t) };
              if (Number.isFinite(point.x) && Number.isFinite(point.y)) points.push(point);
            }
          }
        } else if (parsed.kind === 'point') {
          points.push({ x: parsed.x, y: parsed.y });
        } else if (parsed.kind === 'sequence') {
          for (let n = Math.ceil(doc.viewport.xMin); n <= Math.floor(doc.viewport.xMax); n += 1) {
            const y = parsed.evaluate(n, base);
            if (Number.isFinite(y)) points.push({ x: n, y });
          }
        }
      } catch {
        // Ignore a single graph that cannot be sampled.
      }
    }
    for (const table of doc.tables) {
      if (table.visible) points.push(...parsePointRows(table));
    }
    const robust = trimmedPoints(points);
    if (robust.length < 2) return;
    applyViewport(fitViewport(robust, viewportRef.current, size.width, size.height));
  }, [analysis, applyViewport, doc.angleMode, doc.expressions, doc.tables, doc.viewport, params, size.height, size.width]);

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => zoomBy(0.8),
      zoomOut: () => zoomBy(1.25),
      reset: resetView,
      centerOrigin,
      fit: fitGraphs,
      getCanvas: () => canvasRef.current,
    }),
    [centerOrigin, fitGraphs, resetView, zoomBy],
  );

  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLCanvasElement>) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        zoomBy(0.8);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        zoomBy(1.25);
      } else if (event.key === '0') {
        event.preventDefault();
        resetView();
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        fitGraphs();
      } else if (event.key.startsWith('Arrow')) {
        event.preventDefault();
        const step = 28;
        const dx = event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0;
        const dy = event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0;
        applyViewport(panViewport(viewportRef.current, dx, dy, rect.width, rect.height));
      }
    },
    [applyViewport, fitGraphs, resetView, zoomBy],
  );


  return (
    <div className="calc-graph" ref={containerRef}>
      <canvas
        ref={canvasRef}
        className="calc-graph__canvas"
        tabIndex={0}
        aria-label="Interactive graph. Drag to pan, scroll to zoom, arrow keys to move and 0 to reset."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onKeyDown={onKeyDown}
      />
      <canvas ref={overlayCanvasRef} className="calc-graph__overlay" aria-hidden="true" />
      {renderError ? <div className="calc-graph__error">{renderError}</div> : null}
    </div>
  );
});
