import { AngleMode } from '../types';

export interface FunctionSpec {
  minArgs: number;
  maxArgs: number;
  fn: (args: number[], angleMode: AngleMode) => number;
}

const toRadians = (value: number, mode: AngleMode) =>
  mode === 'deg' ? (value * Math.PI) / 180 : value;

const fromRadians = (value: number, mode: AngleMode) =>
  mode === 'deg' ? (value * 180) / Math.PI : value;

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012,
  9.9843695780195716e-6, 1.5056327351493116e-7,
];

/** Lanczos approximation of the gamma function (real input). */
export function gamma(value: number): number {
  if (Number.isNaN(value)) return NaN;
  if (value < 0.5) {
    return Math.PI / (Math.sin(Math.PI * value) * gamma(1 - value));
  }
  let z = value - 1;
  let x = LANCZOS[0];
  for (let i = 1; i < LANCZOS.length; i += 1) x += LANCZOS[i] / (z + i);
  const t = z + LANCZOS.length - 1.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

export function factorial(value: number): number {
  if (!Number.isFinite(value)) return NaN;
  if (Number.isInteger(value)) {
    if (value < 0) return NaN;
    if (value > 170) return Infinity;
    let result = 1;
    for (let i = 2; i <= value; i += 1) result *= i;
    return result;
  }
  if (value < 0 && Number.isInteger(value)) return NaN;
  return gamma(value + 1);
}

function root(n: number, value: number): number {
  if (!Number.isFinite(n) || n === 0) return NaN;
  if (value < 0) {
    if (Math.round(n) % 2 === 0) return NaN;
    return -Math.pow(-value, 1 / n);
  }
  return Math.pow(value, 1 / n);
}

function logBase(base: number, value: number): number {
  if (base <= 0 || base === 1 || value <= 0) return NaN;
  return Math.log(value) / Math.log(base);
}

function gcdOf(a: number, b: number): number {
  if (!Number.isInteger(a) || !Number.isInteger(b)) return NaN;
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

const unary = (fn: (value: number) => number): FunctionSpec => ({
  minArgs: 1,
  maxArgs: 1,
  fn: (args) => fn(args[0]),
});

export const BUILTIN_FUNCTIONS: Record<string, FunctionSpec> = {
  sin: { minArgs: 1, maxArgs: 1, fn: (args, mode) => Math.sin(toRadians(args[0], mode)) },
  cos: { minArgs: 1, maxArgs: 1, fn: (args, mode) => Math.cos(toRadians(args[0], mode)) },
  tan: { minArgs: 1, maxArgs: 1, fn: (args, mode) => Math.tan(toRadians(args[0], mode)) },
  cot: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args, mode) => 1 / Math.tan(toRadians(args[0], mode)),
  },
  sec: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args, mode) => 1 / Math.cos(toRadians(args[0], mode)),
  },
  csc: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args, mode) => 1 / Math.sin(toRadians(args[0], mode)),
  },
  asin: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args, mode) =>
      Math.abs(args[0]) > 1 ? NaN : fromRadians(Math.asin(args[0]), mode),
  },
  acos: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args, mode) =>
      Math.abs(args[0]) > 1 ? NaN : fromRadians(Math.acos(args[0]), mode),
  },
  atan: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args, mode) => fromRadians(Math.atan(args[0]), mode),
  },
  acot: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args, mode) => fromRadians(Math.atan2(1, args[0]), mode),
  },
  asec: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args, mode) =>
      Math.abs(args[0]) < 1 ? NaN : fromRadians(Math.acos(1 / args[0]), mode),
  },
  acsc: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args, mode) =>
      Math.abs(args[0]) < 1 ? NaN : fromRadians(Math.asin(1 / args[0]), mode),
  },
  sinh: unary((value) => Math.sinh(value)),
  cosh: unary((value) => Math.cosh(value)),
  tanh: unary((value) => Math.tanh(value)),
  coth: unary((value) => 1 / Math.tanh(value)),
  sech: unary((value) => 1 / Math.cosh(value)),
  csch: unary((value) => 1 / Math.sinh(value)),
  asinh: unary((value) => Math.asinh(value)),
  acosh: unary((value) => (value < 1 ? NaN : Math.acosh(value))),
  atanh: unary((value) => (Math.abs(value) >= 1 ? NaN : Math.atanh(value))),
  ln: unary((value) => (value > 0 ? Math.log(value) : NaN)),
  log: {
    minArgs: 1,
    maxArgs: 2,
    fn: (args) => (args.length === 1 ? logBase(10, args[0]) : logBase(args[0], args[1])),
  },
  log2: unary((value) => logBase(2, value)),
  log10: unary((value) => logBase(10, value)),
  logbase: {
    minArgs: 2,
    maxArgs: 2,
    fn: (args) => logBase(args[0], args[1]),
  },
  exp: unary((value) => Math.exp(value)),
  sqrt: unary((value) => (value < 0 ? NaN : Math.sqrt(value))),
  cbrt: unary((value) => Math.cbrt(value)),
  abs: unary((value) => Math.abs(value)),
  floor: unary((value) => Math.floor(value)),
  ceil: unary((value) => Math.ceil(value)),
  round: {
    minArgs: 1,
    maxArgs: 2,
    fn: (args) => {
      const digits = args.length > 1 ? Math.max(0, Math.min(12, Math.floor(args[1]))) : 0;
      const factor = Math.pow(10, digits);
      return Math.round(args[0] * factor) / factor;
    },
  },
  trunc: unary((value) => Math.trunc(value)),
  sign: unary((value) => Math.sign(value)),
  mod: {
    minArgs: 2,
    maxArgs: 2,
    fn: (args) => (args[1] === 0 ? NaN : args[0] % args[1]),
  },
  min: { minArgs: 1, maxArgs: Infinity, fn: (args) => Math.min(...args) },
  max: { minArgs: 1, maxArgs: Infinity, fn: (args) => Math.max(...args) },
  pow: { minArgs: 2, maxArgs: 2, fn: (args) => Math.pow(args[0], args[1]) },
  nthroot: { minArgs: 2, maxArgs: 2, fn: (args) => root(args[0], args[1]) },
  fact: unary((value) => factorial(value)),
  gamma: unary((value) => gamma(value)),
  gcd: { minArgs: 2, maxArgs: 2, fn: (args) => gcdOf(args[0], args[1]) },
  lcm: {
    minArgs: 2,
    maxArgs: 2,
    fn: (args) => {
      const g = gcdOf(args[0], args[1]);
      return Number.isNaN(g) || g === 0 ? NaN : Math.abs(args[0] * args[1]) / g;
    },
  },
  hypot: { minArgs: 1, maxArgs: Infinity, fn: (args) => Math.hypot(...args) },
  ncr: {
    minArgs: 2,
    maxArgs: 2,
    fn: (args) => {
      const [n, r] = args;
      if (!Number.isInteger(n) || !Number.isInteger(r) || r < 0 || r > n) return NaN;
      return factorial(n) / (factorial(r) * factorial(n - r));
    },
  },
  npr: {
    minArgs: 2,
    maxArgs: 2,
    fn: (args) => {
      const [n, r] = args;
      if (!Number.isInteger(n) || !Number.isInteger(r) || r < 0 || r > n) return NaN;
      return factorial(n) / factorial(n - r);
    },
  },
};

const aliases: Record<string, string> = {
  arcsin: 'asin',
  arccos: 'acos',
  arctan: 'atan',
  arccot: 'acot',
  arcsec: 'asec',
  arccsc: 'acsc',
  sgn: 'sign',
  inf: 'infinity',
  ln: 'ln',
  'π': 'pi',
};

for (const [alias, target] of Object.entries(aliases)) {
  if (!(alias in BUILTIN_FUNCTIONS) && target in BUILTIN_FUNCTIONS) {
    BUILTIN_FUNCTIONS[alias] = BUILTIN_FUNCTIONS[target];
  }
}

export const BUILTIN_FUNCTION_NAMES = Object.keys(BUILTIN_FUNCTIONS);

export const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  tau: Math.PI * 2,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
  infinity: Infinity,
  inf: Infinity,
};

export const CONSTANT_NAMES = Object.keys(CONSTANTS);

/** Words that must stay whole while tokenising a letter run. */
export const RESERVED_WORDS = [
  ...BUILTIN_FUNCTION_NAMES,
  ...CONSTANT_NAMES,
  'theta',
  'x',
  'y',
  't',
  'n',
  'r',
  'else',
];
