export interface DataSummary {
  n: number;
  mean: number;
  median: number;
  mode: number[];
  uniqueMode: boolean;
  min: number;
  max: number;
  range: number;
  variance: number;
  standardDeviation: number;
  q1: number;
  q3: number;
  interquartileRange: number;
}

export function cleanValues(values: number[]): number[] {
  return values.filter((value) => Number.isFinite(value));
}

export function quantile(sorted: number[], fraction: number): number {
  if (sorted.length === 0) return NaN;
  if (sorted.length === 1) return sorted[0];
  const position = (sorted.length - 1) * Math.min(1, Math.max(0, fraction));
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  const weight = position - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

export function modeOf(values: number[]): { values: number[]; unique: boolean } {
  if (values.length === 0) return { values: [], unique: false };
  const counts = new Map<number, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const highest = Math.max(...counts.values());
  if (highest === 1) return { values: [], unique: false };
  const modes = [...counts.entries()]
    .filter(([, count]) => count === highest)
    .map(([value]) => value)
    .sort((a, b) => a - b);
  return { values: modes, unique: modes.length === 1 };
}

export function summarise(input: number[]): DataSummary | null {
  const values = cleanValues(input).sort((a, b) => a - b);
  if (values.length === 0) return null;
  const n = values.length;
  const mean = values.reduce((sum, value) => sum + value, 0) / n;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / n;
  const mode = modeOf(values);
  const q1 = quantile(values, 0.25);
  const q3 = quantile(values, 0.75);
  return {
    n,
    mean,
    median: quantile(values, 0.5),
    mode: mode.values,
    uniqueMode: mode.unique,
    min: values[0],
    max: values[n - 1],
    range: values[n - 1] - values[0],
    variance,
    standardDeviation: Math.sqrt(variance),
    q1,
    q3,
    interquartileRange: q3 - q1,
  };
}

export interface FrequencyRow {
  value: number;
  count: number;
}

export function frequencyTable(values: number[]): FrequencyRow[] {
  const counts = new Map<number, number>();
  for (const value of cleanValues(values)) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value - b.value);
}

export interface HistogramBin {
  start: number;
  end: number;
  count: number;
}

export interface Histogram {
  bins: HistogramBin[];
  maxCount: number;
}

export function histogram(values: number[], requestedBins?: number): Histogram | null {
  const clean = cleanValues(values);
  if (clean.length === 0) return null;
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  if (min === max) {
    return {
      bins: [{ start: min, end: max, count: clean.length }],
      maxCount: clean.length,
    };
  }
  const count = Math.max(1, Math.min(24, requestedBins ?? Math.ceil(Math.log2(clean.length) + 1)));
  const width = (max - min) / count;
  const bins: HistogramBin[] = Array.from({ length: count }, (_, index) => ({
    start: min + index * width,
    end: index === count - 1 ? max : min + (index + 1) * width,
    count: 0,
  }));
  for (const value of clean) {
    const index = Math.min(count - 1, Math.floor((value - min) / width));
    bins[index].count += 1;
  }
  return { bins, maxCount: Math.max(...bins.map((bin) => bin.count)) };
}
