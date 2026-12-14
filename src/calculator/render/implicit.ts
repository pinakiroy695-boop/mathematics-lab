import { Viewport } from '../types';
import { Point } from './plot';

/** Marching-squares contour of F(x, y) = 0. */
export function buildImplicitSegments(
  evaluate: (x: number, y: number) => number,
  viewport: Viewport,
  width: number,
  height: number,
): Point[][] {
  if (width <= 0 || height <= 0) return [];
  const cell = Math.max(3, Math.min(8, Math.ceil(Math.max(width, height) / 260)));
  const nx = Math.max(2, Math.ceil(width / cell));
  const ny = Math.max(2, Math.ceil(height / cell));
  const dx = (viewport.xMax - viewport.xMin) / nx;
  const dy = (viewport.yMax - viewport.yMin) / ny;

  const grid: number[][] = Array.from({ length: ny + 1 }, () => Array(nx + 1).fill(NaN));
  const xAt = (i: number) => viewport.xMin + i * dx;
  const yAt = (j: number) => viewport.yMin + j * dy;

  for (let j = 0; j <= ny; j += 1) {
    for (let i = 0; i <= nx; i += 1) {
      try {
        const value = evaluate(xAt(i), yAt(j));
        grid[j][i] = Number.isFinite(value) ? value : NaN;
      } catch {
        grid[j][i] = NaN;
      }
    }
  }

  const segments: Point[][] = [];
  const edge = (
    x1: number,
    y1: number,
    v1: number,
    x2: number,
    y2: number,
    v2: number,
  ): Point | null => {
    if (!Number.isFinite(v1) || !Number.isFinite(v2)) return null;
    if (v1 === 0 && v2 === 0) return null;
    const crosses = (v1 <= 0 && v2 > 0) || (v1 > 0 && v2 <= 0) || (v1 >= 0 && v2 < 0) || (v1 < 0 && v2 >= 0);
    if (!crosses) return null;
    const denominator = v1 - v2;
    const t = Math.abs(denominator) < 1e-14 ? 0.5 : v1 / denominator;
    return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
  };

  for (let j = 0; j < ny; j += 1) {
    for (let i = 0; i < nx; i += 1) {
      const v00 = grid[j][i];
      const v10 = grid[j][i + 1];
      const v11 = grid[j + 1][i + 1];
      const v01 = grid[j + 1][i];
      if (![v00, v10, v11, v01].every(Number.isFinite)) continue;

      const x0 = xAt(i);
      const x1 = xAt(i + 1);
      const y0 = yAt(j);
      const y1 = yAt(j + 1);

      const crossings: Point[] = [];
      const top = edge(x0, y0, v00, x1, y0, v10);
      const right = edge(x1, y0, v10, x1, y1, v11);
      const bottom = edge(x0, y1, v01, x1, y1, v11);
      const left = edge(x0, y0, v00, x0, y1, v01);
      if (top) crossings.push(top);
      if (right) crossings.push(right);
      if (bottom) crossings.push(bottom);
      if (left) crossings.push(left);

      if (crossings.length === 2) {
        segments.push([crossings[0], crossings[1]]);
      } else if (crossings.length === 4) {
        // Saddle: connect opposite edges using the centre's sign.
        const centerValue = (v00 + v10 + v11 + v01) / 4;
        if (centerValue >= 0) {
          segments.push([crossings[0], crossings[1]]);
          segments.push([crossings[2], crossings[3]]);
        } else {
          segments.push([crossings[0], crossings[3]]);
          segments.push([crossings[1], crossings[2]]);
        }
      }
    }
  }

  return segments;
}
