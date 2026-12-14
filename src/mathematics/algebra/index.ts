import { Fraction } from '../../types';
import { add, div, frac, mul, neg, sub, fractionToLatex, isZero, eq } from '../fractions';

/* -------------------------------------------------------------------------- */
/*                                  AST types                                 */
/* -------------------------------------------------------------------------- */

export type ExprNode =
  | { type: 'num'; value: Fraction }
  | { type: 'var'; name: string }
  | { type: 'bin'; op: '+' | '-' | '*' | '/' | '^'; left: ExprNode; right: ExprNode }
  | { type: 'neg'; arg: ExprNode };

export class ExprError extends Error {}

/* -------------------------------------------------------------------------- */
/*                                 Tokeniser                                  */
/* -------------------------------------------------------------------------- */

type Token =
  | { t: 'num'; v: string }
  | { t: 'id'; v: string }
  | { t: 'op'; v: '+' | '-' | '*' | '/' | '^' | '(' | ')' };

const normalise = (raw: string) =>
  raw
    .replace(/\u2212/g, '-')
    .replace(/[×·∙]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[−]/g, '-')
    .replace(/\^\s*\{/g, '^{')
    .replace(/\s+/g, ' ')
    .trim();

export function tokenize(input: string): Token[] {
  const s = normalise(input);
  const tokens: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === ' ') { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const v = s.slice(i, j);
      if ((v.match(/\./g) || []).length > 1 || v === '.') {
        throw new ExprError(`"${v}" is not a valid number.`);
      }
      tokens.push({ t: 'num', v });
      i = j;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      // Class 8 variables are single letters; "2ab" means 2 * a * b.
      tokens.push({ t: 'id', v: ch });
      i++;
      continue;
    }
    if ('+-*/^()'.includes(ch)) {
      tokens.push({ t: 'op', v: ch as '+' });
      i++;
      continue;
    }
    if (ch === '{' || ch === '}') { i++; continue; } // tolerate ^ {2}
    throw new ExprError(`Unexpected character "${ch}".`);
  }
  return tokens;
}

/* -------------------------------------------------------------------------- */
/*                                   Parser                                   */
/* -------------------------------------------------------------------------- */

export function parseExpression(input: string): ExprNode {
  if (!input || !input.trim()) throw new ExprError('Enter an expression.');
  if (input.length > 200) throw new ExprError('That expression is too long.');
  const tokens = tokenize(input);
  if (tokens.length === 0) throw new ExprError('Enter an expression.');
  let pos = 0;

  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  const parseExpr = (): ExprNode => {
    let node = parseTerm();
    while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
      const op = next().v as '+' | '-';
      node = { type: 'bin', op, left: node, right: parseTerm() };
    }
    return node;
  };

  const startsPrimary = (tk: Token | undefined) =>
    !!tk && (tk.t === 'num' || tk.t === 'id' || (tk.t === 'op' && tk.v === '('));

  const parseTerm = (): ExprNode => {
    let node = parseUnary();
    for (;;) {
      const tk = peek();
      if (!tk) break;
      if (tk.t === 'op' && (tk.v === '*' || tk.v === '/')) {
        next();
        node = { type: 'bin', op: tk.v, left: node, right: parseUnary() };
        continue;
      }
      // Implicit multiplication: 2x, 3(x+1), x(x-2)
      if (startsPrimary(tk)) {
        node = { type: 'bin', op: '*', left: node, right: parseUnary() };
        continue;
      }
      break;
    }
    return node;
  };

  const parseUnary = (): ExprNode => {
    const tk = peek();
    if (tk && tk.t === 'op' && (tk.v === '-' || tk.v === '+')) {
      next();
      const arg = parseUnary();
      return tk.v === '-' ? { type: 'neg', arg } : arg;
    }
    return parsePower();
  };

  const parsePower = (): ExprNode => {
    const base = parsePrimary();
    const tk = peek();
    if (tk && tk.t === 'op' && tk.v === '^') {
      next();
      const exponent = parseUnary(); // right associative
      return { type: 'bin', op: '^', left: base, right: exponent };
    }
    return base;
  };

  const parsePrimary = (): ExprNode => {
    const tk = next();
    if (!tk) throw new ExprError('The expression ends unexpectedly.');
    if (tk.t === 'num') {
      const v = Number(tk.v);
      if (!Number.isFinite(v)) throw new ExprError('Invalid number.');
      return { type: 'num', value: fromDecimalExact(tk.v) };
    }
    if (tk.t === 'id') return { type: 'var', name: tk.v };
    if (tk.t === 'op' && tk.v === '(') {
      const inner = parseExpr();
      const closing = next();
      if (!closing || closing.t !== 'op' || closing.v !== ')') {
        throw new ExprError('A bracket is missing its closing parenthesis.');
      }
      return inner;
    }
    throw new ExprError(`Unexpected "${(tk as { v: string }).v}".`);
  };

  const ast = parseExpr();
  if (pos < tokens.length) {
    const tk = tokens[pos];
    throw new ExprError(`Unexpected "${(tk as { v: string }).v}" after the expression.`);
  }
  return ast;
}

function fromDecimalExact(text: string): Fraction {
  if (!text.includes('.')) return frac(Number(text), 1);
  const [whole, dec = ''] = text.split('.');
  const den = Math.pow(10, dec.length);
  return frac(Number(whole + dec) * (whole.startsWith('-') ? 1 : 1), den);
}

/* -------------------------------------------------------------------------- */
/*                                 Evaluation                                 */
/* -------------------------------------------------------------------------- */

export function evaluateNode(node: ExprNode, env: Record<string, number> = {}): number {
  switch (node.type) {
    case 'num':
      return node.value.n / node.value.d;
    case 'var': {
      if (!(node.name in env)) throw new ExprError(`No value was given for "${node.name}".`);
      const v = env[node.name];
      if (!Number.isFinite(v)) throw new ExprError(`"${node.name}" is not a finite number.`);
      return v;
    }
    case 'neg':
      return -evaluateNode(node.arg, env);
    case 'bin': {
      const a = evaluateNode(node.left, env);
      const b = evaluateNode(node.right, env);
      switch (node.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/':
          if (b === 0) throw new ExprError('Division by zero is not defined.');
          return a / b;
        case '^': {
          if (!Number.isInteger(b)) throw new ExprError('Only whole-number powers are supported.');
          if (Math.abs(b) > 12) throw new ExprError('That power is too large to evaluate.');
          if (a === 0 && b < 0) throw new ExprError('Zero cannot be raised to a negative power.');
          return Math.pow(a, b);
        }
      }
    }
  }
}

export function evaluateExpression(input: string, env: Record<string, number> = {}): number {
  return evaluateNode(parseExpression(input), env);
}

/** Evaluate using exact fractions; division by zero and non-integer powers throw. */
export function evaluateExact(node: ExprNode, env: Record<string, Fraction> = {}): Fraction {
  switch (node.type) {
    case 'num': return node.value;
    case 'var': {
      const v = env[node.name];
      if (!v) throw new ExprError(`No value was given for "${node.name}".`);
      return v;
    }
    case 'neg': return neg(evaluateExact(node.arg, env));
    case 'bin': {
      const a = evaluateExact(node.left, env);
      const b = evaluateExact(node.right, env);
      switch (node.op) {
        case '+': return add(a, b);
        case '-': return sub(a, b);
        case '*': return mul(a, b);
        case '/': return div(a, b);
        case '^': {
          if (b.d !== 1) throw new ExprError('Only whole-number powers are supported.');
          if (Math.abs(b.n) > 12) throw new ExprError('That power is too large.');
          if (isZero(a) && b.n < 0) throw new ExprError('Zero cannot have a negative power.');
          const power = Math.abs(b.n);
          let result: Fraction = { n: 1, d: 1 };
          for (let i = 0; i < power; i++) result = mul(result, a);
          return b.n < 0 ? div({ n: 1, d: 1 }, result) : result;
        }
      }
    }
  }
}

/* -------------------------------------------------------------------------- */
/*                            Polynomial arithmetic                           */
/* -------------------------------------------------------------------------- */

/** Multivariate polynomial: monomial key -> coefficient. */
export type Poly = Map<string, Fraction>;

const keyParts = (key: string): [string, number][] => {
  if (!key) return [];
  return key.split('*').map((part) => {
    const [name, power] = part.split('^');
    return [name, power ? Number(power) : 1] as [string, number];
  });
};

const makeKey = (parts: [string, number][]): string =>
  parts
    .filter(([, p]) => p > 0)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, p]) => (p === 1 ? name : `${name}^${p}`))
    .join('*');

export const polyConstant = (value: Fraction): Poly => {
  const p: Poly = new Map();
  if (!isZero(value)) p.set('', value);
  return p;
};
export const polyVar = (name: string): Poly => new Map([[name, { n: 1, d: 1 }]]);

export function polyAdd(a: Poly, b: Poly): Poly {
  const out: Poly = new Map(a);
  b.forEach((coef, key) => {
    const existing = out.get(key);
    const sum = existing ? add(existing, coef) : coef;
    if (isZero(sum)) out.delete(key);
    else out.set(key, sum);
  });
  return out;
}

export function polyNeg(a: Poly): Poly {
  const out: Poly = new Map();
  a.forEach((coef, key) => out.set(key, neg(coef)));
  return out;
}

export function polyMul(a: Poly, b: Poly): Poly {
  const out: Poly = new Map();
  a.forEach((ca, ka) => {
    b.forEach((cb, kb) => {
      const parts = [...keyParts(ka), ...keyParts(kb)];
      const merged = new Map<string, number>();
      parts.forEach(([name, p]) => merged.set(name, (merged.get(name) ?? 0) + p));
      const degree = [...merged.values()].reduce((s, p) => s + p, 0);
      if (degree > 30) throw new ExprError('The expanded expression is too large.');
      const key = makeKey([...merged.entries()]);
      const existing = out.get(key);
      const product = mul(ca, cb);
      const sum = existing ? add(existing, product) : product;
      if (isZero(sum)) out.delete(key);
      else out.set(key, sum);
      if (out.size > 4000) throw new ExprError('The expanded expression is too large.');
    });
  });
  return out;
}

export function polyPow(base: Poly, exponent: number): Poly {
  if (!Number.isInteger(exponent) || exponent < 0 || exponent > 30) {
    throw new ExprError('Only whole-number powers from 0 to 30 are supported.');
  }
  if (exponent > 12 && base.size === 1 && base.has('')) {
    const constant = base.get('')!;
    const magnitude = Math.pow(Math.abs(constant.n / constant.d), exponent);
    if (!Number.isFinite(magnitude) || magnitude > Number.MAX_SAFE_INTEGER) {
      throw new ExprError('That power is too large to compare.');
    }
  }
  let out = polyConstant({ n: 1, d: 1 });
  for (let i = 0; i < exponent; i++) out = polyMul(out, base);
  return out;
}

export function toPoly(node: ExprNode): Poly {
  switch (node.type) {
    case 'num': return polyConstant(node.value);
    case 'var': return polyVar(node.name);
    case 'neg': return polyNeg(toPoly(node.arg));
    case 'bin': {
      if (node.op === '/') {
        const right = toPoly(node.right);
        if (right.size !== 1 || !right.has('')) {
          throw new ExprError('Division by a variable is not supported here.');
        }
        const divisor = right.get('')!;
        return polyScale(toPoly(node.left), div({ n: 1, d: 1 }, divisor));
      }
      if (node.op === '^') {
        const right = toPoly(node.right);
        if (right.size !== 1 || !right.has('')) {
          throw new ExprError('The power must be a whole number.');
        }
        const coef = right.get('')!;
        if (coef.d !== 1) throw new ExprError('The power must be a whole number.');
        return polyPow(toPoly(node.left), coef.n);
      }
      const left = toPoly(node.left);
      const right = toPoly(node.right);
      if (node.op === '+') return polyAdd(left, right);
      if (node.op === '-') return polyAdd(left, polyNeg(right));
      return polyMul(left, right);
    }
  }
}

function polyScale(p: Poly, factor: Fraction): Poly {
  const out: Poly = new Map();
  p.forEach((c, k) => {
    const v = mul(c, factor);
    if (!isZero(v)) out.set(k, v);
  });
  return out;
}

export function canonicalPolyString(p: Poly): string {
  return [...p.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, c]) => `${fractionToLatex(c)}|${k}`)
    .join('+');
}

/** True when two expressions are algebraically identical after expansion. */
export function expressionsEquivalent(a: string, b: string): boolean {
  try {
    return canonicalPolyString(toPoly(parseExpression(a))) === canonicalPolyString(toPoly(parseExpression(b)));
  } catch {
    return false;
  }
}

/** Compare two expressions given the same variable values (fallback check). */
export function numericallyEquivalent(
  a: string,
  b: string,
  variables: string[] = ['x'],
): boolean {
  try {
    const astA = parseExpression(a);
    const astB = parseExpression(b);
    const samples = [1.37, -0.73, 2.11, -1.9];
    for (const s of samples) {
      const env: Record<string, number> = {};
      variables.forEach((v, i) => (env[v] = s + i));
      const va = evaluateNode(astA, env);
      const vb = evaluateNode(astB, env);
      if (!Number.isFinite(va) || !Number.isFinite(vb)) continue;
      if (Math.abs(va - vb) > 1e-9 * Math.max(1, Math.abs(va))) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function polyDegree(p: Poly): number {
  let degree = 0;
  p.forEach((_, key) => {
    const d = keyParts(key).reduce((s, [, pow]) => s + pow, 0);
    if (d > degree) degree = d;
  });
  return degree;
}

export function variablesOf(input: string): string[] {
  const names = new Set<string>();
  tokenize(input).forEach((tk) => {
    if (tk.t === 'id') names.add(tk.v);
  });
  return [...names].sort();
}

/* -------------------------------------------------------------------------- */
/*                          Pretty-printing / display                         */
/* -------------------------------------------------------------------------- */

const superscript: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
};

export const sup = (n: number): string =>
  String(n).split('').map((c) => superscript[c] ?? c).join('');

/** LaTeX for a polynomial, e.g. 2x^{2} + 5x - 3. */
export function polyToLatex(p: Poly): string {
  if (p.size === 0) return '0';
  const keys = [...p.keys()].sort((a, b) => {
    const da = keyParts(a).reduce((s, [, pow]) => s + pow, 0);
    const db = keyParts(b).reduce((s, [, pow]) => s + pow, 0);
    if (da !== db) return db - da;
    return a.localeCompare(b);
  });
  let out = '';
  keys.forEach((key, idx) => {
    const coef = p.get(key)!;
    const negative = coef.n < 0;
    const absCoef = { n: Math.abs(coef.n), d: coef.d };
    const isUnit = absCoef.d === 1 && absCoef.n === 1;
    const parts = keyParts(key);
    const varLatex = parts
      .map(([name, pow]) => (pow === 1 ? name : `${name}^{${pow}}`))
      .join('');

    let term = '';
    if (!key) term = fractionToLatex(absCoef);
    else if (isUnit) term = varLatex;
    else term = `${fractionToLatex(absCoef)}${varLatex}`;

    if (idx === 0) out += (negative ? '-' : '') + term;
    else out += ` ${negative ? '-' : '+'} ${term}`;
  });
  return out;
}

/** Plain text version (x^2) for compact labels. */
export function polyToPlain(p: Poly): string {
  return polyToLatex(p)
    .replace(/\\frac\{(-?\d+)\}\{(\d+)\}/g, '($1/$2)')
    .replace(/\\/g, '')
    .replace(/\{/g, '')
    .replace(/\}/g, '^');
}

/** Add/collect like terms; returns a description and the simplified latex. */
export function collectLikeTerms(input: string): { latex: string; terms: string[]; degree: number } {
  const poly = toPoly(parseExpression(input));
  const terms = [...poly.entries()]
    .sort((a, b) => polyDegree(new Map([b])) - polyDegree(new Map([a])))
    .map(([k, c]) => {
      const parts = keyParts(k);
      const varPart = parts.map(([name, pow]) => (pow === 1 ? name : `${name}^{${pow}}`)).join('');
      return `${fractionToLatex(c)}${varPart ? `\\,${varPart}` : ''}`;
    });
  return { latex: polyToLatex(poly), terms, degree: polyDegree(poly) };
}

/** Expand a product of two binomials, returning every partial product. */
export function expandBinomialProduct(
  a: string,
  b: string,
): { partials: { label: string; latex: string }[]; result: string } {
  const nodeA = parseExpression(a);
  const nodeB = parseExpression(b);
  const termsA = polyTerms(nodeA);
  const termsB = polyTerms(nodeB);
  const partials: { label: string; latex: string }[] = [];
  termsA.forEach((ta) => {
    termsB.forEach((tb) => {
      partials.push({
        label: `${ta.label} · ${tb.label}`,
        latex: polyToLatex(polyMul(ta.poly, tb.poly)),
      });
    });
  });
  return { partials, result: polyToLatex(polyMul(toPoly(nodeA), toPoly(nodeB))) };
}

function polyTerms(node: ExprNode): { label: string; poly: Poly }[] {
  const poly = toPoly(node);
  return [...poly.entries()].map(([key, coef]) => {
    const parts = keyParts(key);
    const varPart = parts.map(([name, pow]) => (pow === 1 ? name : `${name}^{${pow}}`)).join('');
    return {
      label: `${fractionToLatex(coef)}${varPart ? varPart : ''}`,
      poly: new Map([[key, coef]]),
    };
  });
}

export { eq as fractionEq };

/* -------------------------------------------------------------------------- */
/*                              Substitution                                  */
/* -------------------------------------------------------------------------- */

export function substitute(
  expression: string,
  values: Record<string, number>,
): { exact?: Fraction; approx?: number; error?: string } {
  try {
    const ast = parseExpression(expression);
    const env: Record<string, Fraction> = {};
    Object.entries(values).forEach(([k, v]) => (env[k] = fromNumber(v)));
    const exact = evaluateExact(ast, env);
    return { exact, approx: exact.n / exact.d };
  } catch (err) {
    try {
      const approx = evaluateExpression(expression, values);
      return { approx };
    } catch {
      return { error: err instanceof Error ? err.message : 'Could not evaluate the expression.' };
    }
  }
}

function fromNumber(x: number): Fraction {
  if (Number.isInteger(x)) return { n: x, d: 1 };
  const s = String(x);
  if (s.includes('.') && s.length < 12) {
    const [w, d = ''] = s.split('.');
    return frac(Number(w + d), Math.pow(10, d.length));
  }
  return frac(Math.round(x * 1000), 1000);
}
