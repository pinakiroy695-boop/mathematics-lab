/** Deterministic, seedable pseudo-random generator (mulberry32). */
export class Rng {
  private state: number;
  readonly seed: number;

  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.state = this.seed || 0x9e3779b9;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(min: number, max: number): number {
    if (max < min) throw new Error('Invalid range.');
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error('Cannot pick from an empty list.');
    return items[Math.floor(this.next() * items.length)];
  }

  shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  bool(p = 0.5): boolean {
    return this.next() < p;
  }

  /** Non-zero integer in a range, useful for coefficients. */
  nonZero(min: number, max: number): number {
    if (min === 0 && max === 0) throw new Error('Range contains only zero.');
    let v = this.int(min, max);
    let guard = 0;
    while (v === 0 && guard++ < 50) v = this.int(min, max);
    return v || 1;
  }
}

/** Create a stable seed from a string (used for reproducible sessions). */
export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const uniqueId = (prefix: string, seed: number): string =>
  `${prefix}-${seed.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
