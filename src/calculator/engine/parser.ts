import { BinaryOp, CompareOp, Node, PiecewiseBranch } from '../types';
import { BUILTIN_FUNCTION_NAMES } from './functions';
import { Token, tokenize } from './tokenizer';

export class ParseError extends Error {
  position: number;

  constructor(message: string, position: number) {
    super(message);
    this.name = 'ParseError';
    this.position = position;
  }
}

const INFIX_PRECEDENCE: Record<string, number> = {
  '+': 10,
  '-': 10,
  '*': 20,
  '/': 20,
  '%': 20,
  '^': 40,
};

const COMPARATORS = new Set(['<', '<=', '>', '>=', '=', '!=']);

const BUILTIN_SET = new Set(BUILTIN_FUNCTION_NAMES);

function isOperator(token: Token, values: string[]): boolean {
  return token.type === 'operator' && values.includes(token.value);
}

export class Parser {
  private tokens: Token[];
  private index = 0;
  private functionNames: Set<string>;

  constructor(tokens: Token[], functionNames: Set<string> = BUILTIN_SET) {
    this.tokens = tokens;
    this.functionNames = new Set([...BUILTIN_SET, ...functionNames]);
  }

  parse(): Node {
    if (this.tokens.length === 0) throw new ParseError('Enter an expression.', 0);
    const node = this.parseOr();
    const token = this.peek();
    if (token.type !== 'end') {
      if (token.type === 'unknown') {
        throw new ParseError(`The character "${token.value}" is not supported.`, token.start);
      }
      throw new ParseError(`Unexpected "${token.value}" at position ${token.start + 1}.`, token.start);
    }
    return node;
  }

  private peek(offset = 0): Token {
    const index = this.index + offset;
    if (index >= this.tokens.length) {
      return { type: 'end', value: '', start: this.tokens[this.tokens.length - 1]?.end ?? 0, end: 0 };
    }
    return this.tokens[index];
  }

  private next(): Token {
    const token = this.peek();
    this.index += 1;
    return token;
  }

  private expect(type: Token['type'], label: string): Token {
    const token = this.peek();
    if (token.type !== type) {
      throw new ParseError(`Expected ${label} but found "${token.value || 'the end'}".`, token.start);
    }
    this.index += 1;
    return token;
  }

  private parseOr(): Node {
    let left = this.parseAnd();
    while (isOperator(this.peek(), ['or'])) {
      this.next();
      const right = this.parseAnd();
      left = { kind: 'binary', op: 'or', left, right };
    }
    return left;
  }

  private parseAnd(): Node {
    let left = this.parseComparison();
    while (isOperator(this.peek(), ['and'])) {
      this.next();
      const right = this.parseComparison();
      left = { kind: 'binary', op: 'and', left, right };
    }
    return left;
  }

  private parseComparison(): Node {
    let left = this.parseExpression(6);
    let combined: Node | null = null;
    let previousRight = left;

    while (this.peek().type === 'operator' && COMPARATORS.has(this.peek().value)) {
      const op = this.next().value as CompareOp;
      const right = this.parseExpression(6);
      const comparison: Node = { kind: 'compare', op, left: previousRight, right };
      combined = combined ? { kind: 'binary', op: 'and', left: combined, right: comparison } : comparison;
      previousRight = right;
    }

    return combined ?? left;
  }

  private parseExpression(minPrecedence: number): Node {
    let left = this.parsePrefix();

    while (isOperator(this.peek(), ['!'])) {
      this.next();
      left = { kind: 'factorial', arg: left };
    }

    for (;;) {
      const token = this.peek();

      if (token.type === 'operator' && token.value in INFIX_PRECEDENCE) {
        const precedence = INFIX_PRECEDENCE[token.value];
        if (precedence < minPrecedence) break;
        this.next();
        const right = this.parseExpression(
          token.value === '^' ? precedence : precedence + 1,
        );
        left = { kind: 'binary', op: token.value as BinaryOp, left, right };
        continue;
      }

      // Implicit multiplication: 2x, 3(x+1), (x+1)(x-1), 2 sin x, xy.
      if (this.startsImplicitFactor(token) && 20 >= minPrecedence) {
        const right = this.parseExpression(21);
        left = { kind: 'binary', op: '*', left, right };
        continue;
      }

      break;
    }

    return left;
  }

  private startsImplicitFactor(token: Token): boolean {
    if (token.type === 'number' || token.type === 'identifier') return true;
    if (token.type === 'lparen' || token.type === 'lbrace') return true;
    return false;
  }

  private parsePrefix(): Node {
    const token = this.peek();
    if (isOperator(token, ['-', '+'])) {
      this.next();
      const arg = this.parseExpression(35);
      return token.value === '-'
        ? { kind: 'unary', op: '-', arg }
        : { kind: 'unary', op: '+', arg };
    }
    return this.parseAtom();
  }

  private parseAtom(): Node {
    const token = this.peek();

    if (token.type === 'number') {
      this.next();
      return { kind: 'number', value: token.numeric ?? Number(token.value) };
    }

    if (token.type === 'identifier') {
      this.next();
      const name = token.value;

      if (this.peek().type === 'lparen' && this.functionNames.has(name)) {
        this.next();
        const args: Node[] = [];
        if (this.peek().type !== 'rparen') {
          for (;;) {
            args.push(this.parseOr());
            if (this.peek().type === 'comma') {
              this.next();
              continue;
            }
            break;
          }
        }
        this.expect('rparen', 'a closing bracket');
        return { kind: 'call', name, args };
      }

      // Bare function application: sin x, sqrt 4, ln x.
      if (this.functionNames.has(name) && this.startsImplicitFactor(this.peek())) {
        const arg = this.parseExpression(25);
        return { kind: 'call', name, args: [arg] };
      }

      return { kind: 'variable', name };
    }

    if (token.type === 'lparen') {
      this.next();
      const inner = this.parseOr();
      this.expect('rparen', 'a closing bracket');
      return inner;
    }

    if (token.type === 'bar') {
      this.next();
      const inner = this.parseOr();
      this.expect('bar', 'a closing absolute-value bar');
      return { kind: 'call', name: 'abs', args: [inner] };
    }

    if (token.type === 'lbrace') {
      return this.parsePiecewise();
    }

    if (token.type === 'unknown') {
      throw new ParseError(`The character "${token.value}" is not supported.`, token.start);
    }

    throw new ParseError(
      token.type === 'end'
        ? 'The expression ends too early.'
        : `Unexpected "${token.value}" at position ${token.start + 1}.`,
      token.start,
    );
  }

  private parsePiecewise(): Node {
    this.expect('lbrace', 'an opening brace');
    const branches: PiecewiseBranch[] = [];

    while (this.peek().type !== 'rbrace' && this.peek().type !== 'end') {
      if (
        this.peek().type === 'identifier' &&
        this.peek().value === 'else' &&
        this.peek(1).type === 'colon'
      ) {
        this.next();
        this.next();
        const value = this.parseOr();
        branches.push({ condition: null, value });
      } else {
        const possibleCondition = this.parseOr();
        if (this.peek().type === 'colon') {
          this.next();
          const value = this.parseOr();
          branches.push({ condition: possibleCondition, value });
        } else {
          branches.push({ condition: null, value: possibleCondition });
        }
      }

      if (this.peek().type === 'comma') {
        this.next();
        continue;
      }
      break;
    }

    this.expect('rbrace', 'a closing brace');
    if (branches.length === 0) {
      throw new ParseError('A piecewise definition needs at least one branch.', this.peek().start);
    }
    return { kind: 'piecewise', branches };
  }
}

export function parseFormula(source: string, extraFunctions: string[] = []): Node {
  const tokens = tokenize(source);
  return new Parser(tokens, new Set(extraFunctions)).parse();
}

export function parseTokens(tokens: Token[], extraFunctions: string[] = []): Node {
  return new Parser(tokens, new Set(extraFunctions)).parse();
}
