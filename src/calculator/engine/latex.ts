import { Node } from '../types';

const GREEK: Record<string, string> = {
  pi: '\\pi',
  tau: '\\tau',
  theta: '\\theta',
  phi: '\\varphi',
  alpha: '\\alpha',
  beta: '\\beta',
  gamma: '\\gamma',
  delta: '\\delta',
  lambda: '\\lambda',
  mu: '\\mu',
  sigma: '\\sigma',
  omega: '\\omega',
};

const COMMAND_FUNCTIONS: Record<string, string> = {
  sin: '\\sin',
  cos: '\\cos',
  tan: '\\tan',
  cot: '\\cot',
  sec: '\\sec',
  csc: '\\csc',
  asin: '\\arcsin',
  acos: '\\arccos',
  atan: '\\arctan',
  arcsin: '\\arcsin',
  arccos: '\\arccos',
  arctan: '\\arctan',
  sinh: '\\sinh',
  cosh: '\\cosh',
  tanh: '\\tanh',
  coth: '\\coth',
  sech: '\\sech',
  csch: '\\csch',
  asinh: '\\operatorname{arsinh}',
  acosh: '\\operatorname{arcosh}',
  atanh: '\\operatorname{artanh}',
  ln: '\\ln',
  exp: '\\exp',
};

function latexNumber(value: number): string {
  if (Number.isNaN(value)) return '\\text{undefined}';
  if (!Number.isFinite(value)) return value > 0 ? '\\infty' : '-\\infty';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e7 || abs < 1e-5) {
    const [mantissa, exponent] = value.toExponential(4).split('e');
    return `${Number(mantissa)}\\times 10^{${Number(exponent)}}`;
  }
  return String(Number(value.toPrecision(10)));
}

function variableLatex(name: string): string {
  if (GREEK[name]) return GREEK[name];
  if (name === 'infinity') return '\\infty';
  if (name.includes('_')) {
    const [base, subscript] = name.split('_');
    return `${base}_{${subscript}}`;
  }
  return name;
}

const PRECEDENCE: Record<string, number> = {
  '+': 1,
  '-': 1,
  '*': 2,
  '/': 3,
  '%': 2,
  '^': 4,
  unary: 3,
  factorial: 5,
  atom: 6,
  compare: 0,
  logic: 0,
};

function precedenceOf(node: Node): number {
  switch (node.kind) {
    case 'binary':
      if (node.op === 'and' || node.op === 'or') return PRECEDENCE.logic;
      return PRECEDENCE[node.op] ?? 1;
    case 'unary':
      return PRECEDENCE.unary;
    case 'factorial':
      return PRECEDENCE.factorial;
    case 'compare':
      return PRECEDENCE.compare;
    case 'piecewise':
      return 0;
    default:
      return PRECEDENCE.atom;
  }
}

function wrap(node: Node, minimum: number): string {
  const latex = nodeToLatex(node);
  return precedenceOf(node) < minimum ? `\\left(${latex}\\right)` : latex;
}

export function nodeToLatex(node: Node): string {
  switch (node.kind) {
    case 'number':
      return latexNumber(node.value);
    case 'variable':
      return variableLatex(node.name);
    case 'unary':
      return `${node.op === '-' ? '-' : '+'}${wrap(node.arg, PRECEDENCE.unary)}`;
    case 'binary': {
      if (node.op === 'and') return `${wrap(node.left, 0)} \\land ${wrap(node.right, 0)}`;
      if (node.op === 'or') return `${wrap(node.left, 0)} \\lor ${wrap(node.right, 0)}`;
      if (node.op === '/') {
        return `\\frac{${nodeToLatex(node.left)}}{${nodeToLatex(node.right)}}`;
      }
      if (node.op === '^') {
        return `{${wrap(node.left, PRECEDENCE['^'])}}^{${nodeToLatex(node.right)}}`;
      }
      if (node.op === '%') {
        return `${wrap(node.left, PRECEDENCE['*'])} \\bmod ${wrap(node.right, PRECEDENCE['*'] + 1)}`;
      }
      const symbol = node.op === '*' ? '\\cdot' : node.op;
      return `${wrap(node.left, PRECEDENCE[node.op])} ${symbol} ${wrap(
        node.right,
        PRECEDENCE[node.op] + 1,
      )}`;
    }
    case 'factorial':
      return `${wrap(node.arg, PRECEDENCE.factorial)}!`;
    case 'compare': {
      const symbol =
        node.op === '<='
          ? '\\le'
          : node.op === '>='
            ? '\\ge'
            : node.op === '!='
              ? '\\ne'
              : node.op;
      return `${wrap(node.left, 0)} ${symbol} ${wrap(node.right, 0)}`;
    }
    case 'call': {
      const [first, second] = node.args;
      switch (node.name) {
        case 'abs':
          return `\\left|${nodeToLatex(first)}\\right|`;
        case 'sqrt':
          return `\\sqrt{${nodeToLatex(first)}}`;
        case 'cbrt':
          return `\\sqrt[3]{${nodeToLatex(first)}}`;
        case 'floor':
          return `\\left\\lfloor ${nodeToLatex(first)} \\right\\rfloor`;
        case 'ceil':
          return `\\left\\lceil ${nodeToLatex(first)} \\right\\rceil`;
        case 'fact':
          return `${wrap(first, PRECEDENCE.factorial)}!`;
        case 'logbase':
          return `\\log_{${nodeToLatex(first)}}\\left(${nodeToLatex(second)}\\right)`;
        case 'log':
          if (second) {
            return `\\log_{${nodeToLatex(first)}}\\left(${nodeToLatex(second)}\\right)`;
          }
          return `\\log\\left(${nodeToLatex(first)}\\right)`;
        case 'log2':
          return `\\log_{2}\\left(${nodeToLatex(first)}\\right)`;
        case 'log10':
          return `\\log\\left(${nodeToLatex(first)}\\right)`;
        default: {
          const command = COMMAND_FUNCTIONS[node.name] ?? `\\operatorname{${node.name}}`;
          return `${command}\\left(${node.args.map(nodeToLatex).join(', ')}\\right)`;
        }
      }
    }
    case 'piecewise': {
      const rows = node.branches
        .map((branch) => {
          if (!branch.condition) return `\\text{otherwise} &: ${nodeToLatex(branch.value)}`;
          return `${nodeToLatex(branch.condition)} &: ${nodeToLatex(branch.value)}`;
        })
        .join(' \\\\ ');
      return `\\begin{cases} ${rows} \\end{cases}`;
    }
    default:
      return '';
  }
}
