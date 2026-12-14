import {
  BinaryOp,
  CompareOp,
  CompiledFunction,
  EvalContext,
  Evaluator,
  Node,
} from '../types';
import { BUILTIN_FUNCTIONS, CONSTANTS, factorial } from './functions';

export class CompileError extends Error {
  position?: number;

  constructor(message: string) {
    super(message);
    this.name = 'CompileError';
  }
}

function truthy(value: number): boolean {
  return Number.isFinite(value) && value !== 0;
}

function compare(op: CompareOp, left: number, right: number): number {
  switch (op) {
    case '<':
      return left < right ? 1 : 0;
    case '<=':
      return left <= right ? 1 : 0;
    case '>':
      return left > right ? 1 : 0;
    case '>=':
      return left >= right ? 1 : 0;
    case '=':
      return Math.abs(left - right) < 1e-12 ? 1 : 0;
    case '!=':
      return Math.abs(left - right) >= 1e-12 ? 1 : 0;
    default:
      return 0;
  }
}

/** Compile an AST into a closure. No source text is ever evaluated as code. */
export function compileNode(node: Node, functions: Map<string, CompiledFunction>): Evaluator {
  switch (node.kind) {
    case 'number': {
      const value = node.value;
      return () => value;
    }
    case 'variable': {
      const name = node.name;
      if (name === 'i') {
        throw new CompileError('Complex numbers are not supported in this calculator.');
      }
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) {
        const value = CONSTANTS[name];
        return () => value;
      }
      return (context) => {
        const value = context.vars[name];
        return typeof value === 'number' ? value : NaN;
      };
    }
    case 'unary': {
      const arg = compileNode(node.arg, functions);
      if (node.op === '-') return (context) => -arg(context);
      return (context) => +arg(context);
    }
    case 'binary': {
      const left = compileNode(node.left, functions);
      const right = compileNode(node.right, functions);
      const op: BinaryOp = node.op;
      switch (op) {
        case '+':
          return (context) => left(context) + right(context);
        case '-':
          return (context) => left(context) - right(context);
        case '*':
          return (context) => left(context) * right(context);
        case '/':
          return (context) => {
            const divisor = right(context);
            return divisor === 0 ? NaN : left(context) / divisor;
          };
        case '^':
          return (context) => {
            const base = left(context);
            const exponent = right(context);
            if (base < 0 && !Number.isInteger(exponent)) {
              // Odd-denominator rational exponents of negatives are real.
              const reciprocal = 1 / exponent;
              if (Math.abs(reciprocal - Math.round(reciprocal)) < 1e-9 && Math.round(reciprocal) % 2 !== 0) {
                return -Math.pow(-base, exponent);
              }
              return NaN;
            }
            return Math.pow(base, exponent);
          };
        case '%':
          return (context) => {
            const divisor = right(context);
            return divisor === 0 ? NaN : left(context) % divisor;
          };
        case 'and':
          return (context) => (truthy(left(context)) && truthy(right(context)) ? 1 : 0);
        case 'or':
          return (context) => (truthy(left(context)) || truthy(right(context)) ? 1 : 0);
        default:
          return () => NaN;
      }
    }
    case 'compare': {
      const left = compileNode(node.left, functions);
      const right = compileNode(node.right, functions);
      const op = node.op;
      return (context) => compare(op, left(context), right(context));
    }
    case 'factorial': {
      const arg = compileNode(node.arg, functions);
      return (context) => factorial(arg(context));
    }
    case 'call': {
      const args = node.args.map((arg) => compileNode(arg, functions));
      const name = node.name;

      const builtin = BUILTIN_FUNCTIONS[name];
      if (builtin) {
        if (args.length < builtin.minArgs || args.length > builtin.maxArgs) {
          const arity =
            builtin.minArgs === builtin.maxArgs
              ? `${builtin.minArgs}`
              : builtin.maxArgs === Infinity
                ? `at least ${builtin.minArgs}`
                : `${builtin.minArgs} to ${builtin.maxArgs}`;
          throw new CompileError(`${name}() expects ${arity} argument${builtin.minArgs === 1 && builtin.maxArgs === 1 ? '' : 's'}.`);
        }
        return (context) => builtin.fn(args.map((arg) => arg(context)), context.angleMode);
      }

      const custom = functions.get(name);
      if (custom) {
        if (args.length !== 1) {
          throw new CompileError(`${name}() expects 1 argument.`);
        }
        const argument = args[0];
        return (context) => {
          if (context.depth > 40) return NaN;
          const value = argument(context);
          const nextVars = { ...context.vars, [custom.param]: value };
          return custom.body({
            vars: nextVars,
            angleMode: context.angleMode,
            functions: context.functions,
            depth: context.depth + 1,
          });
        };
      }

      throw new CompileError(`Unknown function "${name}".`);
    }
    case 'piecewise': {
      const branches = node.branches.map((branch) => ({
        condition: branch.condition ? compileNode(branch.condition, functions) : null,
        value: compileNode(branch.value, functions),
      }));
      return (context) => {
        for (const branch of branches) {
          if (!branch.condition || truthy(branch.condition(context))) {
            return branch.value(context);
          }
        }
        return NaN;
      };
    }
    default:
      return () => NaN;
  }
}

/** Collect every variable name referenced by an AST. */
export function collectVariables(node: Node, into: Set<string> = new Set()): Set<string> {
  switch (node.kind) {
    case 'variable':
      into.add(node.name);
      break;
    case 'unary':
      collectVariables(node.arg, into);
      break;
    case 'binary':
      collectVariables(node.left, into);
      collectVariables(node.right, into);
      break;
    case 'factorial':
      collectVariables(node.arg, into);
      break;
    case 'compare':
      collectVariables(node.left, into);
      collectVariables(node.right, into);
      break;
    case 'call':
      node.args.forEach((arg) => collectVariables(arg, into));
      break;
    case 'piecewise':
      node.branches.forEach((branch) => {
        if (branch.condition) collectVariables(branch.condition, into);
        collectVariables(branch.value, into);
      });
      break;
    default:
      break;
  }
  return into;
}

/** Evaluate an AST once with the supplied variables (used for constants/points). */
export function evaluateNode(
  node: Node,
  vars: Record<string, number>,
  functions: Map<string, CompiledFunction> = new Map(),
  angleMode: EvalContext['angleMode'] = 'rad',
): number {
  const evaluator = compileNode(node, functions);
  return evaluator({ vars, angleMode, functions, depth: 0 });
}
