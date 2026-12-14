/** Numerical methods used by the analysis panel. All results are approximations
 *  and are labelled as such in the interface. */

export interface Extremum {
  x: number;
  y: number;
  type: 'maximum' | 'minimum';
}

function finite(value: number): boolean {
  return Number.isFinite(value);
}

function bisect(
  fn: (x: number) => number,
  left: number,
  right: number,
  iterations = 80,
): number {
  let a = left;
  let b = right;
  let fa = fn(a);
  for (let i = 0; i < iterations; i += 1) {
    const mid = (a + b) / 2;
    const fm = fn(mid);
    if (!finite(fm)) {
      // Move away from a non-finite sample rather than trusting it.
      a = mid;
      fa = fm;
      continue;
    }
    if (fa === 0) return a;
    if (fm === 0) return mid;
    if ((fa < 0 && fm > 0) || (fa > 0 && fm < 0)) {
      b = mid;
    } else {
      a = mid;
      fa = fm;
    }
  }
  return (a + b) / 2;
}

function dedupe(values: number[], span: number): number[] {
  const tolerance = Math.max(1e-9, span * 1e-7);
  const sorted = [...values].sort((a, b) => a - b);
  const out: number[] = [];
  for (const value of sorted) {
    if (!finite(value)) continue;
    if (out.length === 0 || Math.abs(value - out[out.length - 1]) > tolerance) {
      out.push(value);
    }
  }
  return out;
}

/** Find sign-change roots and tangential roots on [min, max]. */
export function findRoots(
  fn: (x: number) => number,
  min: number,
  max: number,
  samples = 900,
): number[] {
  if (!(max > min)) return [];
  const span = max - min;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= samples; i += 1) {
    const x = min + (span * i) / samples;
    xs.push(x);
    ys.push(fn(x));
  }

  const roots: number[] = [];
  for (let i = 0; i <= samples; i += 1) {
    if (ys[i] === 0) roots.push(xs[i]);
  }
  for (let i = 1; i <= samples; i += 1) {
    const y0 = ys[i - 1];
    const y1 = ys[i];
    if (!finite(y0) || !finite(y1) || y0 === 0 || y1 === 0) continue;
    if ((y0 < 0 && y1 > 0) || (y0 > 0 && y1 < 0)) {
      roots.push(bisect(fn, xs[i - 1], xs[i]));
    }
  }

  // Touching roots (x² at 0) do not change sign. Refine local minima of |f|.
  for (let i = 1; i < samples; i += 1) {
    const y0 = Math.abs(ys[i - 1]);
    const y1 = Math.abs(ys[i]);
    const y2 = Math.abs(ys[i + 1]);
    if (!finite(y0) || !finite(y1) || !finite(y2)) continue;
    if (y1 <= y0 && y1 <= y2 && y1 < 1e-4) {
      const candidate = goldenMinimum(
        (x) => Math.abs(fn(x)),
        xs[i - 1],
        xs[i + 1],
        70,
      );
      if (finite(candidate) && Math.abs(fn(candidate)) < 1e-7) {
        roots.push(candidate);
      }
    }
  }

  return dedupe(roots, span);
}

export function goldenMinimum(
  fn: (x: number) => number,
  min: number,
  max: number,
  iterations = 60,
): number {
  const ratio = (Math.sqrt(5) - 1) / 2;
  let a = min;
  let b = max;
  let c = b - ratio * (b - a);
  let d = a + ratio * (b - a);
  let fc = fn(c);
  let fd = fn(d);
  for (let i = 0; i < iterations; i += 1) {
    if (!finite(fc) || !finite(fd)) break;
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - ratio * (b - a);
      fc = fn(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + ratio * (b - a);
      fd = fn(d);
    }
  }
  return (a + b) / 2;
}

export function numericDerivative(
  fn: (x: number) => number,
  x: number,
  relativeStep?: number,
): number {
  const h = relativeStep ?? Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(x));
  return (fn(x + h) - fn(x - h)) / (2 * h);
}

export function numericSecondDerivative(
  fn: (x: number) => number,
  x: number,
): number {
  const h = 1e-4 * Math.max(1, Math.abs(x));
  return (fn(x + h) - 2 * fn(x) + fn(x - h)) / (h * h);
}

export function findExtrema(
  fn: (x: number) => number,
  min: number,
  max: number,
  samples = 900,
): Extremum[] {
  if (!(max > min)) return [];
  const span = max - min;
  const derivative = (x: number) => numericDerivative(fn, x);
  const xs: number[] = [];
  const ds: number[] = [];
  for (let i = 0; i <= samples; i += 1) {
    const x = min + (span * i) / samples;
    xs.push(x);
    ds.push(derivative(x));
  }

  const found: Extremum[] = [];
  for (let i = 1; i <= samples; i += 1) {
    const d0 = ds[i - 1];
    const d1 = ds[i];
    if (!finite(d0) || !finite(d1) || d0 === 0 || d1 === 0) continue;
    if ((d0 < 0 && d1 > 0) || (d0 > 0 && d1 < 0)) {
      const x = bisect(derivative, xs[i - 1], xs[i], 60);
      const y = fn(x);
      if (finite(y) && Number.isFinite(x)) {
        const curvature = numericSecondDerivative(fn, x);
        if (finite(curvature) && Math.abs(curvature) > 1e-10) {
          found.push({ x, y, type: curvature < 0 ? 'maximum' : 'minimum' });
        }
      }
    }
  }

  // Stationary points that only touch the axis of the derivative.
  for (let i = 1; i < samples; i += 1) {
    if (Math.abs(ds[i]) < 1e-6 && Math.abs(ds[i]) <= Math.abs(ds[i - 1]) && Math.abs(ds[i]) <= Math.abs(ds[i + 1])) {
      const x = goldenMinimum((value) => Math.abs(derivative(value)), xs[i - 1], xs[i + 1], 50);
      const y = fn(x);
      if (finite(y)) {
        const curvature = numericSecondDerivative(fn, x);
        if (finite(curvature) && Math.abs(curvature) > 1e-8) {
          found.push({ x, y, type: curvature < 0 ? 'maximum' : 'minimum' });
        }
      }
    }
  }

  const deduped: Extremum[] = [];
  for (const extremum of found.sort((a, b) => a.x - b.x)) {
    if (deduped.length === 0 || Math.abs(extremum.x - deduped[deduped.length - 1].x) > span * 1e-6) {
      deduped.push(extremum);
    }
  }
  return deduped;
}

export function findIntersections(
  left: (x: number) => number,
  right: (x: number) => number,
  min: number,
  max: number,
): number[] {
  return findRoots((x) => left(x) - right(x), min, max);
}

/** Adaptive Simpson integration. Returns null when the integrand is not finite. */
export function adaptiveIntegral(
  fn: (x: number) => number,
  from: number,
  to: number,
  tolerance = 1e-8,
): number | null {
  if (!(Number.isFinite(from) && Number.isFinite(to))) return null;
  if (from === to) return 0;
  const sign = from < to ? 1 : -1;
  const a = Math.min(from, to);
  const b = Math.max(from, to);
  const fa = fn(a);
  const fb = fn(b);
  const mid = (a + b) / 2;
  const fm = fn(mid);
  if (!finite(fa) || !finite(fb) || !finite(fm)) return null;

  const simpson = (left: number, right: number, fLeft: number, fMid: number, fRight: number) =>
    ((right - left) / 6) * (fLeft + 4 * fMid + fRight);

  let evaluations = 0;
  const recurse = (
    left: number,
    right: number,
    fLeft: number,
    fMid: number,
    fRight: number,
    whole: number,
    eps: number,
    depth: number,
  ): number => {
    const middle = (left + right) / 2;
    const leftMid = (left + middle) / 2;
    const rightMid = (middle + right) / 2;
    const fLeftMid = fn(leftMid);
    const fRightMid = fn(rightMid);
    evaluations += 2;
    if (!finite(fLeftMid) || !finite(fRightMid) || evaluations > 20000) return NaN;
    const leftWhole = simpson(left, middle, fLeft, fLeftMid, fMid);
    const rightWhole = simpson(middle, right, fMid, fRightMid, fRight);
    const delta = leftWhole + rightWhole - whole;
    if (depth <= 0 || Math.abs(delta) <= 15 * eps) {
      return leftWhole + rightWhole + delta / 15;
    }
    const leftResult = recurse(
      left,
      middle,
      fLeft,
      fLeftMid,
      fMid,
      leftWhole,
      eps / 2,
      depth - 1,
    );
    const rightResult = recurse(
      middle,
      right,
      fMid,
      fRightMid,
      fRight,
      rightWhole,
      eps / 2,
      depth - 1,
    );
    return leftResult + rightResult;
  };

  const result = recurse(a, b, fa, fm, fb, simpson(a, b, fa, fm, fb), tolerance * Math.max(1, Math.abs(to - from)), 18);
  if (!finite(result)) return null;
  return sign * result;
}

/** Numeric two-sided limit estimate; null when the sides disagree or diverge. */
export function numericLimit(
  fn: (x: number) => number,
  at: number,
): number | null {
  const steps = [1e-2, 3e-3, 1e-3, 3e-4, 1e-4, 3e-5, 1e-5];
  let previous: { left: number; right: number } | null = null;
  for (const h of steps) {
    const left = fn(at - h);
    const right = fn(at + h);
    if (!finite(left) || !finite(right)) continue;
    if (previous) {
      const settled =
        Math.abs(left - previous.left) < 1e-3 * (1 + Math.abs(left)) &&
        Math.abs(right - previous.right) < 1e-3 * (1 + Math.abs(right));
      if (settled && Math.abs(left - right) < 1e-3 * (1 + Math.abs(left) + Math.abs(right))) {
        return (left + right) / 2;
      }
    }
    previous = { left, right };
  }
  return null;
}

/** Report x positions where samples become non-finite or jump implausibly. */
export function findDiscontinuities(
  fn: (x: number) => number,
  min: number,
  max: number,
  samples = 1200,
): number[] {
  if (!(max > min)) return [];
  const span = max - min;
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i <= samples; i += 1) {
    const x = min + (span * i) / samples;
    points.push({ x, y: fn(x) });
  }
  const found: number[] = [];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const aFinite = finite(a.y);
    const bFinite = finite(b.y);
    if (aFinite !== bFinite) {
      found.push((a.x + b.x) / 2);
      continue;
    }
    if (aFinite && bFinite) {
      const jump = Math.abs(a.y - b.y);
      const scale = 1 + Math.min(Math.abs(a.y), Math.abs(b.y));
      if (jump > 1e6 * scale) found.push((a.x + b.x) / 2);
    }
  }
  return dedupe(found, span);
}

export function observedRange(
  fn: (x: number) => number,
  min: number,
  max: number,
  samples = 1200,
): { min: number; max: number } | null {
  if (!(max > min)) return null;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i <= samples; i += 1) {
    const y = fn(min + ((max - min) * i) / samples);
    if (!finite(y)) continue;
    if (y < low) low = y;
    if (y > high) high = y;
  }
  if (!finite(low) || !finite(high)) return null;
  return { min: low, max: high };
}

export function detectSymmetry(
  fn: (x: number) => number,
  radius = 6,
  samples = 240,
): 'even' | 'odd' | 'neither' | null {
  let tested = 0;
  let even = true;
  let odd = true;
  for (let i = 0; i <= samples; i += 1) {
    const x = -radius + (2 * radius * i) / samples;
    if (Math.abs(x) < radius / samples) continue;
    const a = fn(x);
    const b = fn(-x);
    if (!finite(a) || !finite(b)) continue;
    tested += 1;
    const scale = 1 + Math.abs(a) + Math.abs(b);
    if (Math.abs(a - b) > 1e-7 * scale) even = false;
    if (Math.abs(a + b) > 1e-7 * scale) odd = false;
  }
  if (tested < 12) return null;
  if (even) return 'even';
  if (odd) return 'odd';
  return 'neither';
}
