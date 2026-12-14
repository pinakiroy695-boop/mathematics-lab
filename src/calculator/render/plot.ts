import { Viewport } from '../types';
import { makeTransform } from './viewport';

export interface Point {
  x: number;
  y: number;
}

interface Sample extends Point {
  t?: number;
}

const MAX_POINTS = 120000;

function safeEval(fn: (value: number) => number, value: number): number {
  try {
    const result = fn(value);
    return Number.isFinite(result) ? result : NaN;
  } catch {
    return NaN;
  }
}

function screenGap(transform: ReturnType<typeof makeTransform>, a: Point, b: Point): number {
  return Math.hypot(
    transform.xToPx(b.x) - transform.xToPx(a.x),
    transform.yToPx(b.y) - transform.yToPx(a.y),
  );
}

/** Adaptive sampling of y = f(x). Samples are refined where the screen-space
 *  chord is still visible as a corner; discontinuities split the path. */
export function sampleCartesian(
  evaluate: (x: number) => number,
  viewport: Viewport,
  width: number,
  height: number,
): Point[][] {
  if (width <= 0 || height <= 0) return [];
  const transform = makeTransform(viewport, width, height);
  const steps = Math.max(180, Math.min(4000, Math.floor(width)));
  let samples: Sample[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = viewport.xMin + ((viewport.xMax - viewport.xMin) * i) / steps;
    samples.push({ x, y: safeEval(evaluate, x) });
  }

  for (let pass = 0; pass < 4 && samples.length < MAX_POINTS; pass += 1) {
    const threshold = pass === 0 ? 12 : 2.4;
    const next: Sample[] = [samples[0]];
    for (let i = 1; i < samples.length; i += 1) {
      const a = samples[i - 1];
      const b = samples[i];
      if (Number.isFinite(a.y) && Number.isFinite(b.y)) {
        const gap = Math.abs(transform.yToPx(b.y) - transform.yToPx(a.y));
        const midpointDeviation = (() => {
          if (gap < threshold) return 0;
          const mx = (a.x + b.x) / 2;
          const my = safeEval(evaluate, mx);
          if (!Number.isFinite(my)) return Infinity;
          const chordY = (transform.yToPx(a.y) + transform.yToPx(b.y)) / 2;
          return Math.abs(transform.yToPx(my) - chordY);
        })();
        if (gap > threshold && midpointDeviation > 0.3) {
          const mx = (a.x + b.x) / 2;
          next.push({ x: mx, y: safeEval(evaluate, mx) });
        }
      }
      next.push(b);
    }
    samples = next;
  }

  return splitSamples(samples, viewport, width, height);
}

export function sampleVertical(
  evaluate: (y: number) => number,
  viewport: Viewport,
  width: number,
  height: number,
): Point[][] {
  if (width <= 0 || height <= 0) return [];
  const steps = Math.max(180, Math.min(3000, Math.floor(height)));
  const raw: Sample[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const y = viewport.yMin + ((viewport.yMax - viewport.yMin) * i) / steps;
    raw.push({ x: safeEval(evaluate, y), y });
  }

  const transform = makeTransform(viewport, width, height);
  for (let pass = 0; pass < 3; pass += 1) {
    const threshold = pass === 0 ? 10 : 2.5;
    const next: Sample[] = [raw[0]];
    for (let i = 1; i < raw.length; i += 1) {
      const a = raw[i - 1];
      const b = raw[i];
      if (Number.isFinite(a.x) && Number.isFinite(b.x)) {
        const gap = Math.abs(transform.xToPx(b.x) - transform.xToPx(a.x));
        if (gap > threshold) {
          const my = (a.y + b.y) / 2;
          const mx = safeEval(evaluate, my);
          if (!Number.isFinite(mx)) {
            next.push({ x: NaN, y: my });
          } else {
            const chordX = (transform.xToPx(a.x) + transform.xToPx(b.x)) / 2;
            if (Math.abs(transform.xToPx(mx) - chordX) > 0.3) {
              next.push({ x: mx, y: my });
            }
          }
        }
      }
      next.push(b);
    }
    raw.splice(0, raw.length, ...next);
  }

  const segments: Point[][] = [];
  let current: Point[] = [];
  let previous: Point | null = null;
  const flush = () => {
    if (current.length >= 2) segments.push(current);
    current = [];
  };

  for (const sample of raw) {
    if (!Number.isFinite(sample.x)) {
      flush();
      previous = null;
      continue;
    }
    if (previous) {
      const prevPx = transform.xToPx(previous.x);
      const currPx = transform.xToPx(sample.x);
      const jump = Math.abs(currPx - prevPx);
      const opposite = (previous.x < 0 && sample.x > 0) || (previous.x > 0 && sample.x < 0);
      const bothOutside =
        (previous.x < viewport.xMin && sample.x < viewport.xMin) ||
        (previous.x > viewport.xMax && sample.x > viewport.xMax);
      if ((opposite && jump > width * 1.5) || bothOutside || jump > height * 8) {
        flush();
        previous = sample;
        continue;
      }
      if (current.length === 0) current.push(previous);
    }
    current.push(sample);
    previous = sample;
  }
  flush();
  return segments;
}

function splitSamples(
  samples: Sample[],
  viewport: Viewport,
  width: number,
  height: number,
): Point[][] {
  const transform = makeTransform(viewport, width, height);
  const ySpan = viewport.yMax - viewport.yMin;
  const segments: Point[][] = [];
  let current: Point[] = [];
  let previous: Point | null = null;

  const flush = () => {
    if (current.length >= 2) segments.push(current);
    current = [];
  };

  for (const sample of samples) {
    if (!Number.isFinite(sample.y)) {
      flush();
      previous = null;
      continue;
    }
    if (previous) {
      const jumpPx = Math.abs(transform.yToPx(sample.y) - transform.yToPx(previous.y));
      const opposite = (previous.y < 0 && sample.y > 0) || (previous.y > 0 && sample.y < 0);
      const bothAbove = previous.y > viewport.yMax && sample.y > viewport.yMax;
      const bothBelow = previous.y < viewport.yMin && sample.y < viewport.yMin;
      if (
        (opposite && jumpPx > height * 2 && Math.abs(sample.y - previous.y) > ySpan * 2) ||
        bothAbove ||
        bothBelow
      ) {
        flush();
        previous = sample;
        continue;
      }
      if (current.length === 0) current.push(previous);
    }
    current.push(sample);
    previous = sample;
  }
  flush();
  return segments;
}

interface ParamSample {
  point: Point | null;
  t: number;
}

/** Adaptive subdivision for parametric and polar curves. */
export function sampleParametric(
  evaluate: (t: number) => Point,
  tMin: number,
  tMax: number,
  viewport: Viewport,
  width: number,
  height: number,
  initialSteps = 480,
): Point[][] {
  if (!(tMax > tMin) || width <= 0 || height <= 0) return [];
  const transform = makeTransform(viewport, width, height);
  const start: ParamSample[] = [];
  const steps = Math.max(48, Math.min(3000, initialSteps));
  for (let i = 0; i <= steps; i += 1) {
    const t = tMin + ((tMax - tMin) * i) / steps;
    let point: Point;
    try {
      point = evaluate(t);
    } catch {
      point = { x: NaN, y: NaN };
    }
    start.push({
      t,
      point:
        Number.isFinite(point.x) && Number.isFinite(point.y) ? point : null,
    });
  }

  let samples = start;
  for (let pass = 0; pass < 5 && samples.length < MAX_POINTS; pass += 1) {
    const next: ParamSample[] = [samples[0]];
    for (let i = 1; i < samples.length; i += 1) {
      const a = samples[i - 1];
      const b = samples[i];
      if (a.point && b.point) {
        const chord = screenGap(transform, a.point, b.point);
        if (chord > (pass === 0 ? 14 : 2)) {
          const t = (a.t + b.t) / 2;
          let point: Point;
          try {
            point = evaluate(t);
          } catch {
            point = { x: NaN, y: NaN };
          }
          const finite = Number.isFinite(point.x) && Number.isFinite(point.y);
          if (!finite) {
            next.push({ t, point: null });
          } else {
            const ax = transform.xToPx(a.point.x);
            const ay = transform.yToPx(a.point.y);
            const bx = transform.xToPx(b.point.x);
            const by = transform.yToPx(b.point.y);
            const px = transform.xToPx(point.x);
            const py = transform.yToPx(point.y);
            const deviation = Math.hypot(px - (ax + bx) / 2, py - (ay + by) / 2);
            if (deviation > 0.25) next.push({ t, point });
          }
        }
      }
      next.push(b);
    }
    samples = next;
  }

  const diagonal = Math.hypot(width, height);
  const segments: Point[][] = [];
  let current: Point[] = [];
  let previous: Point | null = null;
  const flush = () => {
    if (current.length >= 2) segments.push(current);
    current = [];
  };

  for (const sample of samples) {
    if (!sample.point) {
      flush();
      previous = null;
      continue;
    }
    if (previous) {
      const gap = screenGap(transform, previous, sample.point);
      if (gap > diagonal * 2.5) {
        flush();
        previous = sample.point;
        continue;
      }
      if (current.length === 0) current.push(previous);
    }
    current.push(sample.point);
    previous = sample.point;
  }
  flush();
  return segments;
}

export function samplePolar(
  evaluate: (theta: number) => number,
  thetaMin: number,
  thetaMax: number,
  viewport: Viewport,
  width: number,
  height: number,
): Point[][] {
  return sampleParametric(
    (theta) => {
      const r = evaluate(theta);
      return { x: r * Math.cos(theta), y: r * Math.sin(theta) };
    },
    thetaMin,
    thetaMax,
    viewport,
    width,
    height,
    720,
  );
}
