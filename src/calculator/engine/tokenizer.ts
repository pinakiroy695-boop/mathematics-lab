import { BUILTIN_FUNCTION_NAMES, CONSTANT_NAMES, RESERVED_WORDS } from './functions';

export type TokenType =
  | 'number'
  | 'identifier'
  | 'operator'
  | 'lparen'
  | 'rparen'
  | 'lbrace'
  | 'rbrace'
  | 'comma'
  | 'colon'
  | 'bar'
  | 'end'
  | 'unknown';

export interface Token {
  type: TokenType;
  value: string;
  start: number;
  end: number;
  numeric?: number;
}

export class TokenizeError extends Error {
  position: number;

  constructor(message: string, position: number) {
    super(message);
    this.name = 'TokenizeError';
    this.position = position;
  }
}

const SUPERSCRIPTS: Record<string, string> = {
  '⁰': '^0',
  '¹': '^1',
  '²': '^2',
  '³': '^3',
  '⁴': '^4',
  '⁵': '^5',
  '⁶': '^6',
  '⁷': '^7',
  '⁸': '^8',
  '⁹': '^9',
  '⁻': '^-',
};

/** Rewrite friendly mathematical notation into the grammar's plain syntax. */
export function normalise(source: string): string {
  let text = source
    .replace(/[−–—]/g, '-')
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/π/g, 'pi')
    .replace(/τ/g, 'tau')
    .replace(/φ/g, 'phi')
    .replace(/θ/g, 'theta')
    .replace(/∞/g, 'infinity')
    .replace(/√/g, 'sqrt ')
    .replace(/∛/g, 'cbrt ')
    .replace(/\bpi/g, 'pi');

  for (const [symbol, replacement] of Object.entries(SUPERSCRIPTS)) {
    text = text.split(symbol).join(replacement);
  }

  // log₂(x) and log_{2}(x) become the two-argument logbase function.
  text = text.replace(/log_\{?(\d+)\}?\s*\(/g, (_match, base: string) => `logbase(${base},`);
  text = text.replace(/log([₀₁₂₃₄₅₆₇₈₉]+)\s*\(/g, (_match, digits: string) => {
    const ascii = digits.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (digit) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(digit)));
    return `logbase(${ascii},`;
  });

  return text;
}

const MULTI_WORDS = [...RESERVED_WORDS]
  .filter((word) => word.length > 1)
  .sort((a, b) => b.length - a.length);

const RESERVED = new Set(RESERVED_WORDS);

function splitWord(word: string): string[] {
  const lower = word.toLowerCase();
  if (RESERVED.has(lower) || lower === 'theta') return [lower];
  if (lower.includes('_')) return [lower];
  // Longest known prefix repeatedly: sinx -> sin, x; pix -> pi, x; ax -> a, x.
  const parts: string[] = [];
  let rest = lower;
  let guard = 0;
  while (rest.length > 0 && guard < 64) {
    guard += 1;
    let matched = '';
    for (const candidate of MULTI_WORDS) {
      if (rest.startsWith(candidate)) {
        matched = candidate;
        break;
      }
    }
    if (matched) {
      parts.push(matched);
      rest = rest.slice(matched.length);
    } else {
      parts.push(rest[0]);
      rest = rest.slice(1);
    }
  }
  return parts;
}

export function tokenize(source: string): Token[] {
  const text = normalise(source);
  const tokens: Token[] = [];
  let index = 0;

  const push = (type: TokenType, value: string, start: number, numeric?: number) => {
    tokens.push({ type, value, start, end: start + value.length, numeric });
  };

  while (index < text.length) {
    const char = text[index];

    if (/\s/.test(char)) {
      index += 1;
      continue;
    }

    // Numbers, including leading decimals and scientific notation.
    const numberMatch = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(text.slice(index));
    if (numberMatch) {
      const raw = numberMatch[0];
      const value = Number(raw);
      push('number', raw, index, value);
      index += raw.length;
      continue;
    }

    // log2 / log10 must survive as whole identifiers before generic letters.
    const logMatch = /^(?:log2|log10)(?![A-Za-z0-9_])/.exec(text.slice(index));
    if (logMatch) {
      push('identifier', logMatch[0], index);
      index += logMatch[0].length;
      continue;
    }

    const wordMatch = /^[A-Za-z]+(?:_[A-Za-z0-9]+)?/.exec(text.slice(index));
    if (wordMatch) {
      const raw = wordMatch[0];
      const lower = raw.toLowerCase();
      if (lower === 'and' || lower === 'or') {
        push('operator', lower, index);
      } else {
        const parts = splitWord(raw);
        let offset = index;
        for (const part of parts) {
          if (part === 'and' || part === 'or') {
            push('operator', part, offset);
          } else {
            push('identifier', part, offset);
          }
          offset += part.length;
        }
      }
      index += raw.length;
      continue;
    }

    if (char === '(' || char === '[') {
      push('lparen', char, index);
      index += 1;
      continue;
    }
    if (char === ')' || char === ']') {
      push('rparen', char, index);
      index += 1;
      continue;
    }
    if (char === '{') {
      push('lbrace', char, index);
      index += 1;
      continue;
    }
    if (char === '}') {
      push('rbrace', char, index);
      index += 1;
      continue;
    }
    if (char === ',') {
      push('comma', char, index);
      index += 1;
      continue;
    }
    if (char === ':') {
      push('colon', char, index);
      index += 1;
      continue;
    }
    if (char === '|') {
      push('bar', char, index);
      index += 1;
      continue;
    }

    const three = text.slice(index, index + 3);
    if (three === '**') {
      push('operator', '^', index);
      index += 2;
      continue;
    }
    const two = text.slice(index, index + 2);
    if (two === '<=' || two === '>=' || two === '!=' || two === '==') {
      push('operator', two === '==' ? '=' : two, index);
      index += 2;
      continue;
    }
    if ('+-*/^%!<>='.includes(char)) {
      push('operator', char, index);
      index += 1;
      continue;
    }

    push('unknown', char, index);
    index += 1;
  }

  return tokens;
}

export const KNOWN_FUNCTIONS = new Set(BUILTIN_FUNCTION_NAMES);
export const KNOWN_CONSTANTS = new Set(CONSTANT_NAMES);
