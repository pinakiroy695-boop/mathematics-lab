import { Node } from '../types';

function num(value: number): Node {
  return { kind: 'number', value };
}

function add(left: Node, right: Node): Node {
  if (left.kind === 'number' && left.value === 0) return right;
  if (right.kind === 'number' && right.value === 0) return left;
  if (left.kind === 'number' && right.kind === 'number') return num(left.value + right.value);
  return { kind: 'binary', op: '+', left, right };
}

function subtract(left: Node, right: Node): Node {
  if (right.kind === 'number' && right.value === 0) return left;
  if (left.kind === 'number' && left.value === 0) return { kind: 'unary', op: '-', arg: right };
  if (left.kind === 'number' && right.kind === 'number') return num(left.value - right.value);
  return { kind: 'binary', op: '-', left, right };
}

function multiply(left: Node, right: Node): Node {
  if (left.kind === 'number' && left.value === 0) return num(0);
  if (right.kind === 'number' && right.value === 0) return num(0);
  if (left.kind === 'number' && left.value === 1) return right;
  if (right.kind === 'number' && right.value === 1) return left;
  if (left.kind === 'number' && right.kind === 'number') return num(left.value * right.value);
  return { kind: 'binary', op: '*', left, right };
}

function divide(left: Node, right: Node): Node {
  if (left.kind === 'number' && left.value === 0) return num(0);
  if (right.kind === 'number' && right.value === 1) return left;
  if (left.kind === 'number' && right.kind === 'number' && right.value !== 0) {
    return num(left.value / right.value);
  }
  return { kind: 'binary', op: '/', left, right };
}

function power(base: Node, exponent: Node): Node {
  if (base.kind === 'number' && exponent.kind === 'number') {
    return num(Math.pow(base.value, exponent.value));
  }
  if (exponent.kind === 'number' && exponent.value === 1) return base;
  if (exponent.kind === 'number' && exponent.value === 0) return num(1);
  return { kind: 'binary', op: '^', left: base, right: exponent };
}

function call(name: string, ...args: Node[]): Node {
  return { kind: 'call', name, args };
}

function dependsOn(node: Node, variable: string): boolean {
  switch (node.kind) {
    case 'variable':
      return node.name === variable;
    case 'unary':
    case 'factorial':
      return dependsOn(node.arg, variable);
    case 'binary':
    case 'compare':
      return dependsOn(node.left, variable) || dependsOn(node.right, variable);
    case 'call':
      return node.args.some((arg) => dependsOn(arg, variable));
    case 'piecewise':
      return node.branches.some(
        (branch) =>
          (branch.condition ? dependsOn(branch.condition, variable) : false) ||
          dependsOn(branch.value, variable),
      );
    default:
      return false;
  }
}

/** Symbolic derivative with respect to a variable. Returns null when the
 *  expression contains a construct without a supported derivative rule. */
export function differentiate(node: Node, variable = 'x'): Node | null {
  switch (node.kind) {
    case 'number':
      return num(0);
    case 'variable':
      return num(node.name === variable ? 1 : 0);
    case 'unary': {
      const derivative = differentiate(node.arg, variable);
      if (!derivative) return null;
      return node.op === '-' ? subtract(num(0), derivative) : derivative;
    }
    case 'factorial':
      return null;
    case 'binary': {
      if (node.op === '+' || node.op === '-') {
        const left = differentiate(node.left, variable);
        const right = differentiate(node.right, variable);
        if (!left || !right) return null;
        return node.op === '+' ? add(left, right) : subtract(left, right);
      }
      if (node.op === '*') {
        const left = differentiate(node.left, variable);
        const right = differentiate(node.right, variable);
        if (!left || !right) return null;
        return add(multiply(left, node.right), multiply(node.left, right));
      }
      if (node.op === '/') {
        const numerator = differentiate(node.left, variable);
        const denominator = differentiate(node.right, variable);
        if (!numerator || !denominator) return null;
        return divide(
          subtract(multiply(numerator, node.right), multiply(node.left, denominator)),
          power(node.right, num(2)),
        );
      }
      if (node.op === '^') {
        const baseDepends = dependsOn(node.left, variable);
        const exponentDepends = dependsOn(node.right, variable);
        if (!baseDepends && !exponentDepends) return num(0);
        if (!exponentDepends) {
          const baseDerivative = differentiate(node.left, variable);
          if (!baseDerivative) return null;
          return multiply(
            multiply(node.right, power(node.left, subtract(node.right, num(1)))),
            baseDerivative,
          );
        }
        if (!baseDepends) {
          const exponentDerivative = differentiate(node.right, variable);
          if (!exponentDerivative) return null;
          return multiply(
            multiply(power(node.left, node.right), call('ln', node.left)),
            exponentDerivative,
          );
        }
        const baseDerivative = differentiate(node.left, variable);
        const exponentDerivative = differentiate(node.right, variable);
        if (!baseDerivative || !exponentDerivative) return null;
        return multiply(
          power(node.left, node.right),
          add(
            multiply(exponentDerivative, call('ln', node.left)),
            divide(multiply(node.right, baseDerivative), node.left),
          ),
        );
      }
      return null;
    }
    case 'compare':
      return num(0);
    case 'call': {
      const argument = node.args[0];
      if (!argument) return null;
      const outer = differentiate(argument, variable);
      if (!outer) return null;
      const chain = (inner: Node) => multiply(inner, outer);
      switch (node.name) {
        case 'sin':
          return chain(call('cos', argument));
        case 'cos':
          return chain({ kind: 'unary', op: '-', arg: call('sin', argument) });
        case 'tan':
          return chain(divide(num(1), power(call('cos', argument), num(2))));
        case 'cot':
          return chain({
            kind: 'unary',
            op: '-',
            arg: divide(num(1), power(call('sin', argument), num(2))),
          });
        case 'sec':
          return chain(multiply(call('sec', argument), call('tan', argument)));
        case 'csc':
          return chain({
            kind: 'unary',
            op: '-',
            arg: multiply(call('csc', argument), call('cot', argument)),
          });
        case 'asin':
        case 'arcsin':
          return chain(
            divide(num(1), call('sqrt', subtract(num(1), power(argument, num(2))))),
          );
        case 'acos':
        case 'arccos':
          return chain({
            kind: 'unary',
            op: '-',
            arg: divide(num(1), call('sqrt', subtract(num(1), power(argument, num(2))))),
          });
        case 'atan':
        case 'arctan':
          return chain(divide(num(1), add(num(1), power(argument, num(2)))));
        case 'acot':
          return chain({
            kind: 'unary',
            op: '-',
            arg: divide(num(1), add(num(1), power(argument, num(2)))),
          });
        case 'ln':
          return chain(divide(num(1), argument));
        case 'log':
        case 'log10':
          return chain(divide(num(1), multiply(argument, call('ln', num(10)))));
        case 'log2':
          return chain(divide(num(1), multiply(argument, call('ln', num(2)))));
        case 'logbase': {
          const base = node.args[0];
          if (dependsOn(base, variable)) return null;
          return chain(divide(num(1), multiply(argument, call('ln', base))));
        }
        case 'exp':
          return chain(call('exp', argument));
        case 'sqrt':
          return chain(divide(num(1), multiply(num(2), call('sqrt', argument))));
        case 'cbrt':
          return chain(
            divide(num(1), multiply(num(3), power(call('cbrt', argument), num(2)))),
          );
        case 'abs':
          return chain(call('sign', argument));
        case 'sinh':
          return chain(call('cosh', argument));
        case 'cosh':
          return chain(call('sinh', argument));
        case 'tanh':
          return chain(divide(num(1), power(call('cosh', argument), num(2))));
        case 'asinh':
          return chain(
            divide(num(1), call('sqrt', add(power(argument, num(2)), num(1)))),
          );
        case 'acosh':
          return chain(
            divide(num(1), call('sqrt', subtract(power(argument, num(2)), num(1)))),
          );
        case 'atanh':
          return chain(divide(num(1), subtract(num(1), power(argument, num(2)))));
        default:
          return null;
      }
    }
    case 'piecewise':
      return null;
    default:
      return null;
  }
}
