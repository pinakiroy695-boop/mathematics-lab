export type RegressionType =
  | 'linear'
  | 'quadratic'
  | 'cubic'
  | 'exponential'
  | 'logarithmic'
  | 'power';

export interface RegressionPoint {
  x: number;
  y: number;
}

export interface RegressionResidual {
  x: number;
  y: number;
  predicted: number;
  residual: number;
}

export interface RegressionResult {
  type: RegressionType;
  equation: string;
  r2: number;
  coefficients: number[];
  predict: (x: number) => number;
  residuals: RegressionResidual[];
  n: number;
}

export const REGRESSION_LABELS: Record<RegressionType, string> = {
  linear: 'Linear · y = a + bx',
  quadratic: 'Quadratic · y = a + bx + cx²',
  cubic: 'Cubic · y = a + bx + cx² + dx³',
  exponential: 'Exponential · y = a·e^(bx)',
  logarithmic: 'Logarithmic · y = a·ln(x) + b',
  power: 'Power · y = a·x^b',
};

function gaussianSolve(matrix: number[][], vector: number[]): number[] | null {
  const size = vector.length;
  const a = matrix.map((row, index) => [...row, vector[index]]);

  for (let column = 0; column < size; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(a[row][column]) > Math.abs(a[pivot][column])) pivot = row;
    }
    if (Math.abs(a[pivot][column]) < 1e-12) return null;
    [a[column], a[pivot]] = [a[pivot], a[column]];

    const divisor = a[column][column];
    for (let j = column; j <= size; j += 1) a[column][j] /= divisor;

    for (let row = 0; row < size; row += 1) {
      if (row === column) continue;
      const factor = a[row][column];
      if (Math.abs(factor) < 1e-15) continue;
      for (let j = column; j <= size; j += 1) a[row][j] -= factor * a[column][j];
    }
  }

  return a.map((row) => row[size]);
}

function leastSquares(
  points: RegressionPoint[],
  basis: ((x: number) => number)[],
): number[] | null {
  const size = basis.length;
  const matrix: number[][] = Array.from({ length: size }, () => Array(size).fill(0));
  const vector: number[] = Array(size).fill(0);

  for (const point of points) {
    const values = basis.map((fn) => fn(point.x));
    for (let i = 0; i < size; i += 1) {
      vector[i] += values[i] * point.y;
      for (let j = 0; j < size; j += 1) {
        matrix[i][j] += values[i] * values[j];
      }
    }
  }

  return gaussianSolve(matrix, vector);
}

function rSquared(points: RegressionPoint[], predict: (x: number) => number): number {
  if (points.length === 0) return 0;
  const mean = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  let residualSum = 0;
  let totalSum = 0;
  for (const point of points) {
    const predicted = predict(point.x);
    const residual = point.y - predicted;
    residualSum += residual * residual;
    totalSum += (point.y - mean) * (point.y - mean);
  }
  if (totalSum < 1e-14) return residualSum < 1e-14 ? 1 : 0;
  return 1 - residualSum / totalSum;
}

function formatCoefficient(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Number(value.toPrecision(6));
  return String(rounded);
}

function polynomialEquation(coefficients: number[], variable = 'x'): string {
  const parts: string[] = [];
  for (let power = coefficients.length - 1; power >= 0; power -= 1) {
    const coefficient = coefficients[power];
    if (!Number.isFinite(coefficient) || Math.abs(coefficient) < 1e-14) continue;
    const magnitude = Math.abs(coefficient);
    const variablePart =
      power === 0 ? '' : power === 1 ? variable : `${variable}^${power}`;
    const term =
      power === 0
        ? formatCoefficient(magnitude)
        : `${Math.abs(magnitude - 1) < 1e-12 ? '' : `${formatCoefficient(magnitude)}·`}${variablePart}`;
    if (parts.length === 0) {
      parts.push(coefficient < 0 ? `−${term}` : term);
    } else {
      parts.push(coefficient < 0 ? `− ${term}` : `+ ${term}`);
    }
  }
  return parts.length > 0 ? parts.join(' ') : '0';
}

function finish(
  type: RegressionType,
  points: RegressionPoint[],
  predict: (x: number) => number,
  equation: string,
  coefficients: number[],
): RegressionResult {
  const residuals = points.map((point) => {
    const predicted = predict(point.x);
    return {
      x: point.x,
      y: point.y,
      predicted,
      residual: point.y - predicted,
    };
  });
  return {
    type,
    equation,
    r2: rSquared(points, predict),
    coefficients,
    predict,
    residuals,
    n: points.length,
  };
}

export function fitRegression(
  type: RegressionType,
  input: RegressionPoint[],
): RegressionResult | null {
  const points = input.filter(
    (point) => Number.isFinite(point.x) && Number.isFinite(point.y),
  );
  if (points.length < 2) return null;

  if (type === 'linear') {
    if (points.length < 2) return null;
    const coefficients = leastSquares(points, [() => 1, (x) => x]);
    if (!coefficients) return null;
    const predict = (x: number) => coefficients[0] + coefficients[1] * x;
    return finish(
      type,
      points,
      predict,
      `y = ${formatCoefficient(coefficients[0])} + ${formatCoefficient(coefficients[1])}x`,
      coefficients,
    );
  }

  if (type === 'quadratic') {
    if (points.length < 3) return null;
    const coefficients = leastSquares(points, [() => 1, (x) => x, (x) => x * x]);
    if (!coefficients) return null;
    const predict = (x: number) =>
      coefficients[0] + coefficients[1] * x + coefficients[2] * x * x;
    return finish(type, points, predict, `y = ${polynomialEquation(coefficients)}`, coefficients);
  }

  if (type === 'cubic') {
    if (points.length < 4) return null;
    const coefficients = leastSquares(points, [
      () => 1,
      (x) => x,
      (x) => x * x,
      (x) => x * x * x,
    ]);
    if (!coefficients) return null;
    const predict = (x: number) =>
      coefficients.reduce((sum, coefficient, power) => sum + coefficient * Math.pow(x, power), 0);
    return finish(type, points, predict, `y = ${polynomialEquation(coefficients)}`, coefficients);
  }

  if (type === 'exponential') {
    if (points.some((point) => point.y <= 0)) return null;
    const transformed = points.map((point) => ({ x: point.x, y: Math.log(point.y) }));
    const coefficients = leastSquares(transformed, [() => 1, (x) => x]);
    if (!coefficients) return null;
    const a = Math.exp(coefficients[0]);
    const b = coefficients[1];
    const predict = (x: number) => a * Math.exp(b * x);
    return finish(
      type,
      points,
      predict,
      `y = ${formatCoefficient(a)}·e^(${formatCoefficient(b)}x)`,
      [a, b],
    );
  }

  if (type === 'logarithmic') {
    if (points.some((point) => point.x <= 0)) return null;
    const transformed = points.map((point) => ({ x: Math.log(point.x), y: point.y }));
    const coefficients = leastSquares(transformed, [() => 1, (x) => x]);
    if (!coefficients) return null;
    const b = coefficients[0];
    const a = coefficients[1];
    const predict = (x: number) => (x > 0 ? a * Math.log(x) + b : NaN);
    return finish(
      type,
      points,
      predict,
      `y = ${formatCoefficient(a)}·ln(x) + ${formatCoefficient(b)}`,
      [a, b],
    );
  }

  if (points.some((point) => point.x <= 0 || point.y <= 0)) return null;
  const transformed = points.map((point) => ({
    x: Math.log(point.x),
    y: Math.log(point.y),
  }));
  const coefficients = leastSquares(transformed, [() => 1, (x) => x]);
  if (!coefficients) return null;
  const a = Math.exp(coefficients[0]);
  const b = coefficients[1];
  const predict = (x: number) => (x >= 0 ? a * Math.pow(x, b) : NaN);
  return finish(
    type,
    points,
    predict,
    `y = ${formatCoefficient(a)}·x^${formatCoefficient(b)}`,
    [a, b],
  );
}

/** Create a parser-compatible expression string for a fitted curve. */
export function regressionExpression(result: RegressionResult): string {
  return result.equation.replace(/−/g, '-').replace(/·/g, '*');
}
