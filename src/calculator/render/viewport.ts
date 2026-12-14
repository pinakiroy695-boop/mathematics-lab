import { Viewport } from '../types';

export interface Transform {
  width: number;
  height: number;
  xSpan: number;
  ySpan: number;
  xToPx: (x: number) => number;
  yToPx: (y: number) => number;
  pxToX: (px: number) => number;
  pxToY: (py: number) => number;
}

export const MIN_SPAN = 1e-9;
export const MAX_SPAN = 1e11;

export function makeTransform(viewport: Viewport, width: number, height: number): Transform {
  const xSpan = viewport.xMax - viewport.xMin;
  const ySpan = viewport.yMax - viewport.yMin;
  return {
    width,
    height,
    xSpan,
    ySpan,
    xToPx: (x) => ((x - viewport.xMin) / xSpan) * width,
    yToPx: (y) => height - ((y - viewport.yMin) / ySpan) * height,
    pxToX: (px) => viewport.xMin + (px / width) * xSpan,
    pxToY: (py) => viewport.yMin + ((height - py) / height) * ySpan,
  };
}

export function defaultViewport(aspect = 4 / 3): Viewport {
  const xSpan = 20;
  const ySpan = xSpan / Math.max(0.2, aspect);
  return { xMin: -xSpan / 2, xMax: xSpan / 2, yMin: -ySpan / 2, yMax: ySpan / 2 };
}

/** Re-center the current window on (0, 0) without changing its zoom. */
export function centerAtOrigin(viewport: Viewport): Viewport {
  const xSpan = viewport.xMax - viewport.xMin;
  const ySpan = viewport.yMax - viewport.yMin;
  return clampSpans({
    xMin: -xSpan / 2,
    xMax: xSpan / 2,
    yMin: -ySpan / 2,
    yMax: ySpan / 2,
  });
}

export function clampSpans(viewport: Viewport): Viewport {
  let { xMin, xMax, yMin, yMax } = viewport;
  let xSpan = xMax - xMin;
  let ySpan = yMax - yMin;
  if (!Number.isFinite(xSpan) || xSpan <= 0) xSpan = 20;
  if (!Number.isFinite(ySpan) || ySpan <= 0) ySpan = 15;
  const centerX = Number.isFinite(xMin + xMax) ? (xMin + xMax) / 2 : 0;
  const centerY = Number.isFinite(yMin + yMax) ? (yMin + yMax) / 2 : 0;
  xSpan = Math.min(MAX_SPAN, Math.max(MIN_SPAN, xSpan));
  ySpan = Math.min(MAX_SPAN, Math.max(MIN_SPAN, ySpan));
  xMin = centerX - xSpan / 2;
  xMax = centerX + xSpan / 2;
  yMin = centerY - ySpan / 2;
  yMax = centerY + ySpan / 2;
  return { xMin, xMax, yMin, yMax };
}

/** Keep circles circular by matching the mathematical aspect to the canvas. */
export function adjustToAspect(viewport: Viewport, aspect: number): Viewport {
  const xSpan = viewport.xMax - viewport.xMin;
  const centerY = (viewport.yMin + viewport.yMax) / 2;
  const ySpan = xSpan / Math.max(0.2, aspect);
  return clampSpans({
    xMin: viewport.xMin,
    xMax: viewport.xMax,
    yMin: centerY - ySpan / 2,
    yMax: centerY + ySpan / 2,
  });
}

export function zoomViewport(
  viewport: Viewport,
  factor: number,
  anchorPx: number,
  anchorPy: number,
  width: number,
  height: number,
): Viewport {
  const clampedFactor = Math.min(40, Math.max(0.025, factor));
  const xSpan = viewport.xMax - viewport.xMin;
  const ySpan = viewport.yMax - viewport.yMin;
  const newXSpan = Math.min(MAX_SPAN, Math.max(MIN_SPAN, xSpan * clampedFactor));
  const newYSpan = Math.min(MAX_SPAN, Math.max(MIN_SPAN, ySpan * clampedFactor));
  const anchorX = viewport.xMin + (anchorPx / width) * xSpan;
  const anchorY = viewport.yMax - (anchorPy / height) * ySpan;
  return clampSpans({
    xMin: anchorX - (anchorPx / width) * newXSpan,
    xMax: anchorX + (1 - anchorPx / width) * newXSpan,
    yMin: anchorY - (1 - anchorPy / height) * newYSpan,
    yMax: anchorY + (anchorPy / height) * newYSpan,
  });
}

export function panViewport(
  viewport: Viewport,
  dxPx: number,
  dyPx: number,
  width: number,
  height: number,
): Viewport {
  const xShift = (dxPx / width) * (viewport.xMax - viewport.xMin);
  const yShift = (dyPx / height) * (viewport.yMax - viewport.yMin);
  return clampSpans({
    xMin: viewport.xMin - xShift,
    xMax: viewport.xMax - xShift,
    yMin: viewport.yMin + yShift,
    yMax: viewport.yMax + yShift,
  });
}

export function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const exponent = Math.floor(Math.log10(raw));
  const fraction = raw / Math.pow(10, exponent);
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * Math.pow(10, exponent);
}

export function gridStep(unitsPerPx: number, targetPx = 84): number {
  return niceStep(unitsPerPx * targetPx);
}

export function formatTick(value: number, step: number): string {
  if (Math.abs(value) < step * 1e-6) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e6 || abs < 1e-4) {
    const exponent = Math.floor(Math.log10(abs));
    const mantissa = value / Math.pow(10, exponent);
    const roundedMantissa = Number(mantissa.toFixed(2));
    return exponent === 0 ? String(roundedMantissa) : `${roundedMantissa}×10^${exponent}`;
  }
  const decimals = Math.min(10, Math.max(0, -Math.floor(Math.log10(step))));
  const fixed = value.toFixed(decimals);
  return fixed.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

export function fitViewport(
  points: { x: number; y: number }[],
  current: Viewport,
  width: number,
  height: number,
): Viewport {
  const finite = points.filter(
    (point) => Number.isFinite(point.x) && Number.isFinite(point.y),
  );
  if (finite.length < 2 || width <= 0 || height <= 0) return current;
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const point of finite) {
    xMin = Math.min(xMin, point.x);
    xMax = Math.max(xMax, point.x);
    yMin = Math.min(yMin, point.y);
    yMax = Math.max(yMax, point.y);
  }
  let xSpan = Math.max(1e-6, xMax - xMin);
  let ySpan = Math.max(1e-6, yMax - yMin);
  const padX = xSpan * 0.12 || 1;
  const padY = ySpan * 0.12 || 1;
  xSpan += padX * 2;
  ySpan += padY * 2;
  const aspect = width / height;
  if (xSpan / ySpan > aspect) {
    ySpan = xSpan / aspect;
  } else {
    xSpan = ySpan * aspect;
  }
  const centerX = (xMin + xMax) / 2;
  const centerY = (yMin + yMax) / 2;
  return clampSpans({
    xMin: centerX - xSpan / 2,
    xMax: centerX + xSpan / 2,
    yMin: centerY - ySpan / 2,
    yMax: centerY + ySpan / 2,
  });
}
