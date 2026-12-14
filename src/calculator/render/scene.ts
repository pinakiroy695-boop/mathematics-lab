import {
  AnalysisOverlay,
  AngleMode,
  CompiledFunction,
  EvalBase,
  GraphSettings,
  ParsedExpression,
  Viewport,
} from '../types';
import { formatCoordinate, formatNumber } from '../engine/format';
import { numericDerivative } from '../engine/numerics';
import { buildImplicitSegments } from './implicit';
import {
  Point,
  sampleCartesian,
  sampleParametric,
  samplePolar,
  sampleVertical,
} from './plot';
import {
  Transform,
  formatTick,
  gridStep,
  makeTransform,
  niceStep,
} from './viewport';

export interface GraphTheme {
  background: string;
  grid: string;
  gridMinor: string;
  axis: string;
  label: string;
  labelStrong: string;
  pointOutline: string;
  tooltipBackground: string;
  tooltipText: string;
  tooltipBorder: string;
}

export const GRAPH_THEMES: Record<'light' | 'dark', GraphTheme> = {
  light: {
    background: '#ffffff',
    grid: '#ececec',
    gridMinor: '#f6f6f6',
    axis: '#b5b5b5',
    label: '#737373',
    labelStrong: '#171717',
    pointOutline: '#ffffff',
    tooltipBackground: 'rgba(23, 23, 23, 0.94)',
    tooltipText: '#fafafa',
    tooltipBorder: 'rgba(255, 255, 255, 0.16)',
  },
  dark: {
    background: '#0d0d0d',
    grid: '#2c2c2c',
    gridMinor: '#1f1f1f',
    axis: '#5c5c5c',
    label: '#a6a6a6',
    labelStrong: '#ededed',
    pointOutline: '#0d0d0d',
    tooltipBackground: 'rgba(250, 250, 250, 0.95)',
    tooltipText: '#0a0a0a',
    tooltipBorder: 'rgba(0, 0, 0, 0.12)',
  },
};

export interface SceneExpression {
  id: string;
  parsed: ParsedExpression;
  color: string;
  visible: boolean;
  label?: string;
  tMin?: number;
  tMax?: number;
}

export interface SceneTable {
  id: string;
  color: string;
  visible: boolean;
  connect: boolean;
  points: Point[];
}

export interface SceneOptions {
  width: number;
  height: number;
  viewport: Viewport;
  theme: GraphTheme;
  settings: GraphSettings;
  angleMode: AngleMode;
  params: Record<string, number>;
  definitions: Map<string, CompiledFunction>;
  expressions: SceneExpression[];
  tables: SceneTable[];
  selectedId?: string | null;
  overlay: AnalysisOverlay;
}

function baseFor(options: SceneOptions): EvalBase {
  return {
    params: options.params,
    angleMode: options.angleMode,
    functions: options.definitions,
  };
}

function hexToRgb(color: string): [number, number, number] {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!match) return [23, 23, 23];
  let hex = match[1];
  if (hex.length === 3) hex = hex.split('').map((char) => char + char).join('');
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
}

function strokeSegments(
  ctx: CanvasRenderingContext2D,
  segments: Point[][],
  transform: Transform,
  color: string,
  width: number,
  dashed = false,
): void {
  if (segments.length === 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash(dashed ? [5, 4] : []);
  for (const segment of segments) {
    if (segment.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(transform.xToPx(segment[0].x), transform.yToPx(segment[0].y));
    for (let i = 1; i < segment.length; i += 1) {
      ctx.lineTo(transform.xToPx(segment[i].x), transform.yToPx(segment[i].y));
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: Viewport,
  theme: GraphTheme,
  settings: GraphSettings,
): void {
  const transform = makeTransform(viewport, width, height);
  const xSpan = viewport.xMax - viewport.xMin;
  const ySpan = viewport.yMax - viewport.yMin;
  const xStep = gridStep(xSpan / width, 92);
  const yStep = gridStep(ySpan / height, 76);

  const drawLines = (step: number, color: string, lineWidth: number) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    const startX = Math.ceil(viewport.xMin / step) * step;
    let count = 0;
    for (let x = startX; x <= viewport.xMax + step * 0.5 && count < 800; x += step, count += 1) {
      if (Math.abs(x) < step * 1e-6) continue;
      const px = Math.round(transform.xToPx(x)) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
    }
    const startY = Math.ceil(viewport.yMin / step) * step;
    count = 0;
    for (let y = startY; y <= viewport.yMax + step * 0.5 && count < 800; y += step, count += 1) {
      if (Math.abs(y) < step * 1e-6) continue;
      const py = Math.round(transform.yToPx(y)) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
    }
    ctx.stroke();
    ctx.restore();
  };

  if (settings.showMinorGrid) {
    const minorX = xStep / 5;
    const minorY = yStep / 5;
    if ((minorX / xSpan) * width > 6) {
      drawLines(minorX, theme.gridMinor, 1);
    }
    if ((minorY / ySpan) * height > 6) {
      drawLines(minorY, theme.gridMinor, 1);
    }
  }

  drawLines(xStep, theme.grid, 1);
  drawLines(yStep, theme.grid, 1);

  const zeroX = transform.xToPx(0);
  const zeroY = transform.yToPx(0);
  const xAxisVisible = 0 >= viewport.yMin && 0 <= viewport.yMax;
  const yAxisVisible = 0 >= viewport.xMin && 0 <= viewport.xMax;

  ctx.save();
  ctx.strokeStyle = theme.axis;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (xAxisVisible) {
    ctx.moveTo(0, Math.round(zeroY) + 0.5);
    ctx.lineTo(width, Math.round(zeroY) + 0.5);
  }
  if (yAxisVisible) {
    ctx.moveTo(Math.round(zeroX) + 0.5, 0);
    ctx.lineTo(Math.round(zeroX) + 0.5, height);
  }
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = theme.label;
  ctx.font = '11px "Instrument Sans Variable", "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';

  const xLabelY = Math.min(height - 9, Math.max(16, zeroY + 15));
  ctx.textAlign = 'center';
  const xStart = Math.ceil(viewport.xMin / xStep) * xStep;
  let count = 0;
  for (let value = xStart; value <= viewport.xMax && count < 200; value += xStep, count += 1) {
    if (Math.abs(value) < xStep * 1e-6) continue;
    const px = transform.xToPx(value);
    if (px < 16 || px > width - 16) continue;
    ctx.fillText(formatTick(value, xStep), px, xLabelY);
  }

  const yLabelX = Math.min(width - 8, Math.max(8, zeroX - 9));
  const alignLeft = zeroX < 52;
  ctx.textAlign = alignLeft ? 'left' : 'right';
  const yStart = Math.ceil(viewport.yMin / yStep) * yStep;
  count = 0;
  for (let value = yStart; value <= viewport.yMax && count < 200; value += yStep, count += 1) {
    if (Math.abs(value) < yStep * 1e-6) continue;
    const py = transform.yToPx(value);
    if (py < 12 || py > height - 12) continue;
    ctx.fillText(formatTick(value, yStep), alignLeft ? 8 : yLabelX, py);
  }

  if (xAxisVisible && yAxisVisible) {
    ctx.fillStyle = theme.labelStrong;
    ctx.textAlign = 'right';
    ctx.fillText('0', Math.min(width - 8, Math.max(14, zeroX - 9)), Math.min(height - 9, Math.max(16, zeroY + 15)));
  }
  ctx.restore();
}

function drawPolarGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: Viewport,
  theme: GraphTheme,
): void {
  const transform = makeTransform(viewport, width, height);
  const cx = transform.xToPx(0);
  const cy = transform.yToPx(0);
  const corners = [
    { x: viewport.xMin, y: viewport.yMin },
    { x: viewport.xMax, y: viewport.yMin },
    { x: viewport.xMin, y: viewport.yMax },
    { x: viewport.xMax, y: viewport.yMax },
  ];
  const maxRadius = Math.max(
    ...corners.map((corner) => Math.hypot(corner.x, corner.y)),
  );

  ctx.save();
  ctx.strokeStyle = theme.gridMinor;
  ctx.lineWidth = 1;
  const ringStep = niceStep(maxRadius / 6);
  ctx.beginPath();
  for (let radius = ringStep; radius <= maxRadius * 1.5 && radius > 0; radius += ringStep) {
    const px = radius * (width / (viewport.xMax - viewport.xMin));
    if (px < 5) continue;
    ctx.moveTo(cx + px, cy);
    ctx.arc(cx, cy, px, 0, Math.PI * 2);
  }
  for (let index = 0; index < 12; index += 1) {
    const angle = (index * Math.PI) / 6;
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(angle) * maxRadius * (width / (viewport.xMax - viewport.xMin)),
      cy - Math.sin(angle) * maxRadius * (height / (viewport.yMax - viewport.yMin)),
    );
  }
  ctx.stroke();
  ctx.restore();
}

function drawPoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  theme: GraphTheme,
  radius = 4.2,
  outlined = true,
): void {
  ctx.save();
  if (outlined) {
    ctx.beginPath();
    ctx.arc(x, y, radius + 1.7, 0, Math.PI * 2);
    ctx.fillStyle = theme.pointOutline;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  theme: GraphTheme,
): void {
  ctx.save();
  ctx.font = '11px "Instrument Sans Variable", "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const paddingX = 5;
  const width = ctx.measureText(text).width + paddingX * 2;
  const height = 18;
  ctx.fillStyle = theme.pointOutline;
  ctx.globalAlpha = 0.86;
  ctx.fillRect(x + 7, y - height / 2, width, height);
  ctx.globalAlpha = 1;
  ctx.fillStyle = theme.labelStrong;
  ctx.fillText(text, x + 7 + paddingX, y);
  ctx.restore();
}

function fillBoundary(
  ctx: CanvasRenderingContext2D,
  expr: ParsedExpression,
  base: EvalBase,
  options: SceneOptions,
  transform: Transform,
): void {
  if (expr.kind !== 'inequality' || !expr.boundary) return;
  const boundary = expr.boundary;
  const opacity = Math.min(0.4, Math.max(0.04, options.settings.shadingOpacity));
  const isY = boundary.axis === 'y';
  const segments: Point[][] = isY
    ? sampleCartesian(
        (value) => boundary.evaluate(value, base),
        options.viewport,
        options.width,
        options.height,
      )
    : sampleVertical(
        (value) => boundary.evaluate(value, base),
        options.viewport,
        options.width,
        options.height,
      );

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = exprColor(options, expr);
  for (const segment of segments) {
    if (segment.length < 2) continue;
    ctx.beginPath();
    const first = segment[0];
    const last = segment[segment.length - 1];
    ctx.moveTo(transform.xToPx(first.x), transform.yToPx(first.y));
    for (let i = 1; i < segment.length; i += 1) {
      ctx.lineTo(transform.xToPx(segment[i].x), transform.yToPx(segment[i].y));
    }
    if (isY) {
      const edge = boundary.below ? options.height : 0;
      ctx.lineTo(transform.xToPx(last.x), edge);
      ctx.lineTo(transform.xToPx(first.x), edge);
    } else {
      const edge = boundary.below ? 0 : options.width;
      ctx.lineTo(edge, transform.yToPx(last.y));
      ctx.lineTo(edge, transform.yToPx(first.y));
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  strokeSegments(
    ctx,
    segments,
    transform,
    exprColor(options, expr),
    1.7,
    boundary.strict,
  );
}

function exprColor(options: SceneOptions, expr: ParsedExpression): string {
  return (
    options.expressions.find((candidate) => candidate.parsed === expr)?.color ??
    '#171717'
  );
}

function shadeGeneralInequality(
  ctx: CanvasRenderingContext2D,
  expr: ParsedExpression,
  base: EvalBase,
  options: SceneOptions,
): void {
  if (expr.kind !== 'inequality') return;
  const block = 3;
  const cols = Math.max(1, Math.ceil(options.width / block));
  const rows = Math.max(1, Math.ceil(options.height / block));
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const maskContext = canvas.getContext('2d');
  if (!maskContext) return;
  const image = maskContext.createImageData(cols, rows);
  const [red, green, blue] = hexToRgb(exprColor(options, expr));
  const alpha = Math.min(0.4, Math.max(0.04, options.settings.shadingOpacity)) * 255;
  const transform = makeTransform(options.viewport, options.width, options.height);

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = transform.pxToX((col + 0.5) * block);
      const y = transform.pxToY((row + 0.5) * block);
      let inside = false;
      try {
        inside = expr.predicate(x, y, base);
      } catch {
        inside = false;
      }
      if (!inside) continue;
      const index = (row * cols + col) * 4;
      image.data[index] = red;
      image.data[index + 1] = green;
      image.data[index + 2] = blue;
      image.data[index + 3] = alpha;
    }
  }
  maskContext.putImageData(image, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(canvas, 0, 0, options.width, options.height);
  ctx.restore();
}

function drawOverlays(
  ctx: CanvasRenderingContext2D,
  options: SceneOptions,
  transform: Transform,
  base: EvalBase,
): void {
  const overlay = options.overlay;
  const selected = options.expressions.find(
    (expression) => expression.id === options.selectedId,
  );

  if (overlay.integral) {
    const target = options.expressions.find(
      (expression) => expression.id === overlay.integral?.expressionId,
    );
    const parsed = target?.parsed;
    if (target && parsed && parsed.kind === 'cartesian') {
      const from = Math.min(overlay.integral.a, overlay.integral.b);
      const to = Math.max(overlay.integral.a, overlay.integral.b);
      if (Number.isFinite(from) && Number.isFinite(to) && to > from) {
        const steps = Math.max(40, Math.min(600, Math.floor(options.width)));
        const points: Point[] = [];
        for (let i = 0; i <= steps; i += 1) {
          const x = from + ((to - from) * i) / steps;
          const y = parsed.evaluate(x, base);
          if (Number.isFinite(y)) points.push({ x, y });
        }
        if (points.length > 2) {
          ctx.save();
          ctx.globalAlpha = 0.14;
          ctx.fillStyle = target.color;
          ctx.beginPath();
          ctx.moveTo(transform.xToPx(points[0].x), transform.yToPx(0));
          for (const point of points) {
            ctx.lineTo(transform.xToPx(point.x), transform.yToPx(point.y));
          }
          ctx.lineTo(transform.xToPx(points[points.length - 1].x), transform.yToPx(0));
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.strokeStyle = target.color;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(transform.xToPx(from), transform.yToPx(0));
          ctx.lineTo(transform.xToPx(from), transform.yToPx(parsed.evaluate(from, base)));
          ctx.moveTo(transform.xToPx(to), transform.yToPx(0));
          ctx.lineTo(transform.xToPx(to), transform.yToPx(parsed.evaluate(to, base)));
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  if (overlay.tangent) {
    const target = options.expressions.find(
      (expression) => expression.id === overlay.tangent?.expressionId,
    );
    const parsed = target?.parsed;
    if (target && parsed && (parsed.kind === 'cartesian' || parsed.kind === 'definition')) {
      const at = overlay.tangent.at;
      const y = parsed.evaluate(at, base);
      const slope = numericDerivative((x) => parsed.evaluate(x, base), at);
      if (Number.isFinite(y) && Number.isFinite(slope)) {
        const left = options.viewport.xMin;
        const right = options.viewport.xMax;
        const yLeft = y + slope * (left - at);
        const yRight = y + slope * (right - at);
        ctx.save();
        ctx.strokeStyle = target.color;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(transform.xToPx(left), transform.yToPx(yLeft));
        ctx.lineTo(transform.xToPx(right), transform.yToPx(yRight));
        ctx.stroke();
        ctx.restore();
        drawPoint(
          ctx,
          transform.xToPx(at),
          transform.yToPx(y),
          target.color,
          options.theme,
          4.4,
        );
        drawLabel(
          ctx,
          `(${formatCoordinate(at)}, ${formatCoordinate(y)})`,
          transform.xToPx(at),
          transform.yToPx(y),
          options.theme,
        );
      }
    }
  }

  for (const marker of overlay.markers) {
    const px = transform.xToPx(marker.x);
    const py = transform.yToPx(marker.y);
    if (px < -20 || px > options.width + 20 || py < -20 || py > options.height + 20) continue;
    const color = selected?.color ?? options.theme.labelStrong;
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
    if (options.settings.showLabels) {
      drawLabel(ctx, marker.label, px, py, options.theme);
    }
  }
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  options: SceneOptions,
): void {
  const { width, height, viewport, theme } = options;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, width, height);

  if (options.settings.showGrid) {
    drawGrid(ctx, width, height, viewport, theme, options.settings);
  }
  if (options.settings.showPolarGrid) {
    drawPolarGrid(ctx, width, height, viewport, theme);
  }

  const transform = makeTransform(viewport, width, height);
  const base = baseFor(options);

  // Region shading goes underneath all curves.
  for (const expression of options.expressions) {
    if (!expression.visible || expression.parsed.issue) continue;
    if (expression.parsed.kind !== 'inequality') continue;
    if (expression.parsed.boundary) {
      fillBoundary(ctx, expression.parsed, base, options, transform);
    } else {
      shadeGeneralInequality(ctx, expression.parsed, base, options);
    }
  }

  for (const expression of options.expressions) {
    if (!expression.visible || expression.parsed.issue) continue;
    const parsed = expression.parsed;
    const selected = options.selectedId === expression.id;
    const lineWidth = selected ? 2.6 : 2;

    if (parsed.kind === 'implicit') {
      const segments = buildImplicitSegments(
        (x, y) => parsed.evaluate(x, y, base),
        viewport,
        width,
        height,
      );
      ctx.save();
      ctx.strokeStyle = expression.color;
      ctx.lineWidth = selected ? 2.3 : 1.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const segment of segments) {
        if (segment.length < 2) continue;
        ctx.moveTo(transform.xToPx(segment[0].x), transform.yToPx(segment[0].y));
        ctx.lineTo(transform.xToPx(segment[1].x), transform.yToPx(segment[1].y));
      }
      ctx.stroke();
      ctx.restore();
    } else if (parsed.kind === 'parametric') {
      const from = expression.tMin ?? 0;
      const to = expression.tMax ?? Math.PI * 2;
      const segments = sampleParametric(
        (t) => parsed.evaluate(t, base),
        from,
        to,
        viewport,
        width,
        height,
      );
      strokeSegments(ctx, segments, transform, expression.color, lineWidth);
    } else if (parsed.kind === 'polar') {
      const from = expression.tMin ?? 0;
      const to = expression.tMax ?? Math.PI * 2;
      const segments = samplePolar(
        (theta) => parsed.evaluate(theta, base),
        from,
        to,
        viewport,
        width,
        height,
      );
      strokeSegments(ctx, segments, transform, expression.color, lineWidth);
    } else if (parsed.kind === 'vertical') {
      const segments = sampleVertical(
        (y) => parsed.evaluate(y, base),
        viewport,
        width,
        height,
      );
      strokeSegments(ctx, segments, transform, expression.color, lineWidth);
    } else if (parsed.kind === 'cartesian' || parsed.kind === 'definition') {
      const segments = sampleCartesian(
        (x) => parsed.evaluate(x, base),
        viewport,
        width,
        height,
      );
      strokeSegments(ctx, segments, transform, expression.color, lineWidth);
    } else if (parsed.kind === 'sequence') {
      const start = Math.ceil(viewport.xMin);
      const end = Math.floor(viewport.xMax);
      const limit = Math.min(500, end - start + 1);
      for (let index = 0; index < limit; index += 1) {
        const n = start + index;
        const y = parsed.evaluate(n, base);
        if (!Number.isFinite(y)) continue;
        const px = transform.xToPx(n);
        const py = transform.yToPx(y);
        if (px < -6 || px > width + 6 || py < -6 || py > height + 6) continue;
        drawPoint(ctx, px, py, expression.color, theme, 2.6, false);
      }
    } else if (parsed.kind === 'point') {
      const px = transform.xToPx(parsed.x);
      const py = transform.yToPx(parsed.y);
      drawPoint(ctx, px, py, expression.color, theme, selected ? 5 : 4.2);
      if (options.settings.showLabels) {
        const name = expression.label || parsed.name;
        const coordinates = `(${formatCoordinate(parsed.x)}, ${formatCoordinate(parsed.y)})`;
        drawLabel(
          ctx,
          name ? `${name} ${coordinates}` : coordinates,
          px,
          py,
          theme,
        );
      }
    }
  }

  for (const table of options.tables) {
    if (!table.visible || table.points.length === 0) continue;
    if (table.connect && table.points.length > 1) {
      ctx.save();
      ctx.strokeStyle = table.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      table.points.forEach((point, index) => {
        const px = transform.xToPx(point.x);
        const py = transform.yToPx(point.y);
        if (index === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }
    for (const point of table.points) {
      const px = transform.xToPx(point.x);
      const py = transform.yToPx(point.y);
      if (px < -10 || px > width + 10 || py < -10 || py > height + 10) continue;
      drawPoint(ctx, px, py, table.color, theme, 3.2);
    }
  }

  drawOverlays(ctx, options, transform, base);
}

/** Draw the cursor crosshair and nearest-curve trace on a transparent layer. */
export function drawHoverOverlay(
  ctx: CanvasRenderingContext2D,
  options: SceneOptions,
  pointer: { x: number; y: number } | null,
): { x: number; y: number; label: string } | null {
  ctx.clearRect(0, 0, options.width, options.height);
  if (!pointer) return null;
  const { width, height, viewport, theme } = options;
  const transform = makeTransform(viewport, width, height);
  const mathX = transform.pxToX(pointer.x);
  const mathY = transform.pxToY(pointer.y);
  const base = baseFor(options);

  let trace: { x: number; y: number; label: string } | null = null;
  let best = 11;

  for (const expression of options.expressions) {
    if (!expression.visible || expression.parsed.issue) continue;
    const parsed = expression.parsed;
    if (parsed.kind !== 'cartesian' && parsed.kind !== 'definition') continue;
    const y = parsed.evaluate(mathX, base);
    if (!Number.isFinite(y)) continue;
    const distance = Math.abs(transform.yToPx(y) - pointer.y);
    if (distance < best) {
      best = distance;
      trace = {
        x: mathX,
        y,
        label: `${formatNumber(mathX, 5)}, ${formatNumber(y, 5)}`,
      };
    }
  }

  ctx.save();
  ctx.strokeStyle = theme.axis;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(pointer.x, 0);
  ctx.lineTo(pointer.x, height);
  ctx.moveTo(0, pointer.y);
  ctx.lineTo(width, pointer.y);
  ctx.stroke();
  ctx.restore();

  if (trace) {
    const px = transform.xToPx(trace.x);
    const py = transform.yToPx(trace.y);
    drawPoint(ctx, px, py, theme.labelStrong, theme, 3.6);
    const label = trace.label;
    ctx.save();
    ctx.font = '11px "Instrument Sans Variable", "Segoe UI", sans-serif';
    const textWidth = ctx.measureText(label).width + 14;
    const boxX = Math.min(width - textWidth - 8, Math.max(8, px + 12));
    const boxY = Math.min(height - 26, Math.max(8, py - 26));
    ctx.fillStyle = theme.tooltipBackground;
    ctx.strokeStyle = theme.tooltipBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.rect(boxX, boxY, textWidth, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.tooltipText;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, boxX + 7, boxY + 10);
    ctx.restore();
    return trace;
  }

  ctx.save();
  ctx.fillStyle = theme.label;
  ctx.font = '11px "Instrument Sans Variable", "Segoe UI", sans-serif';
  const label = `${formatNumber(mathX, 5)}, ${formatNumber(mathY, 5)}`;
  const textWidth = ctx.measureText(label).width + 12;
  const boxX = Math.min(width - textWidth - 6, Math.max(6, pointer.x + 12));
  const boxY = Math.min(height - 24, Math.max(6, pointer.y + 12));
  ctx.fillStyle = theme.tooltipBackground;
  ctx.globalAlpha = 0.88;
  ctx.fillRect(boxX, boxY, textWidth, 19);
  ctx.globalAlpha = 1;
  ctx.fillStyle = theme.tooltipText;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, boxX + 6, boxY + 9.5);
  ctx.restore();
  return null;
}
