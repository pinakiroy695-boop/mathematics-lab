import {
  CompiledFunction,
  ConstantParsed,
  EvalBase,
  EvalContext,
  Evaluator,
  GraphExpression,
  InequalityBoundary,
  Node,
  ParameterUsage,
  ParseIssue,
  ParsedExpression,
  WorkspaceAnalysis,
} from '../types';
import {
  BUILTIN_FUNCTION_NAMES,
  CONSTANTS,
  CONSTANT_NAMES,
} from './functions';
import { ParseError } from './parser';
import { compileNode, CompileError, collectVariables, evaluateNode } from './compiler';
import { Parser } from './parser';
import { Token, TokenizeError, tokenize } from './tokenizer';
import { nodeToLatex } from './latex';

/* ----------------------------- token utilities ---------------------------- */

function topLevelIndexes(tokens: Token[], predicate: (token: Token) => boolean): number[] {
  const out: number[] = [];
  let brackets = 0;
  let bars = 0;
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const atTop = brackets === 0 && bars === 0;
    if (atTop && predicate(token)) out.push(i);
    if (token.type === 'lparen' || token.type === 'lbrace') brackets += 1;
    else if (token.type === 'rparen' || token.type === 'rbrace') brackets -= 1;
    else if (token.type === 'bar') bars = bars === 0 ? 1 : 0;
  }
  return out;
}

function splitTopLevelCommas(tokens: Token[]): Token[][] {
  const parts: Token[][] = [];
  let current: Token[] = [];
  let brackets = 0;
  let bars = 0;
  for (const token of tokens) {
    const atTop = brackets === 0 && bars === 0;
    if (atTop && token.type === 'comma') {
      parts.push(current);
      current = [];
      continue;
    }
    current.push(token);
    if (token.type === 'lparen' || token.type === 'lbrace') brackets += 1;
    else if (token.type === 'rparen' || token.type === 'rbrace') brackets -= 1;
    else if (token.type === 'bar') bars = bars === 0 ? 1 : 0;
  }
  parts.push(current);
  return parts;
}

function readTuple(tokens: Token[]): Token[][] | null {
  if (tokens.length < 3 || tokens[0].type !== 'lparen') return null;
  let depth = 0;
  let close = -1;
  for (let i = 0; i < tokens.length; i += 1) {
    if (tokens[i].type === 'lparen') depth += 1;
    else if (tokens[i].type === 'rparen') {
      depth -= 1;
      if (depth === 0) {
        close = i;
        break;
      }
    }
  }
  if (close !== tokens.length - 1) return null;
  const inner = tokens.slice(1, close);
  const parts = splitTopLevelCommas(inner);
  return parts.length >= 2 ? parts : null;
}

function isSingleVariable(tokens: Token[], name: string): boolean {
  return tokens.length === 1 && tokens[0].type === 'identifier' && tokens[0].value === name;
}

function variablesOf(node: Node): Set<string> {
  return collectVariables(node);
}

function issueFrom(error: unknown): ParseIssue {
  if (error instanceof ParseError || error instanceof TokenizeError) {
    return { message: error.message, position: error.position };
  }
  if (error instanceof CompileError) return { message: error.message };
  if (error instanceof Error) return { message: error.message };
  return { message: 'This expression could not be read.' };
}

/* ------------------------------- structures ------------------------------- */

interface BoundarySpec {
  axis: 'x' | 'y';
  ast: Node;
  strict: boolean;
  below: boolean;
}

interface Structure {
  kind:
    | 'cartesian'
    | 'vertical'
    | 'implicit'
    | 'inequality'
    | 'parametric'
    | 'polar'
    | 'point'
    | 'constant'
    | 'definition'
    | 'sequence'
    | 'empty'
    | 'error';
  ast?: Node;
  left?: Node;
  right?: Node;
  xAst?: Node;
  yAst?: Node;
  condition?: Node;
  boundary?: BoundarySpec;
  name?: string;
  param?: string;
  point?: { x: number; y: number };
  value?: number;
  issue?: ParseIssue;
}

function errorStructure(message: string, position?: number): Structure {
  return { kind: 'error', issue: { message, position } };
}

const RESERVED_NAMES = new Set([
  'x',
  'y',
  'r',
  't',
  'n',
  'theta',
  'i',
  ...CONSTANT_NAMES,
  ...BUILTIN_FUNCTION_NAMES,
]);

const COMPARATOR_VALUES = new Set(['<', '<=', '>', '>=', '!=']);

function scanDefinitionNames(expressions: GraphExpression[]): Set<string> {
  const names = new Set<string>();
  for (const expression of expressions) {
    let tokens: Token[];
    try {
      tokens = tokenize(expression.input);
    } catch {
      continue;
    }
    const equals = topLevelIndexes(
      tokens,
      (token) => token.type === 'operator' && token.value === '=',
    );
    if (equals.length !== 1) continue;
    const lhs = tokens.slice(0, equals[0]);
    if (
      lhs.length === 4 &&
      lhs[0].type === 'identifier' &&
      lhs[1].type === 'lparen' &&
      lhs[2].type === 'identifier' &&
      lhs[3].type === 'rparen' &&
      !BUILTIN_FUNCTION_NAMES.includes(lhs[0].value)
    ) {
      names.add(lhs[0].value);
    }
  }
  return names;
}

function parseSlice(tokens: Token[], extraFunctions: Set<string>): Node {
  if (tokens.length === 0) throw new ParseError('An expression is missing here.', 0);
  return new Parser(tokens, extraFunctions).parse();
}

function numericNodeValue(
  ast: Node,
  constants: Record<string, number>,
  functions: Map<string, CompiledFunction>,
): number {
  return evaluateNode(ast, { ...constants }, functions, 'rad');
}

function classify(input: string, extraFunctions: Set<string>): Structure {
  if (!input.trim()) return { kind: 'empty' };

  let tokens: Token[];
  try {
    tokens = tokenize(input);
  } catch (error) {
    return { kind: 'error', issue: issueFrom(error) };
  }
  if (tokens.length === 0) return { kind: 'empty' };

  try {
    const equals = topLevelIndexes(
      tokens,
      (token) => token.type === 'operator' && token.value === '=',
    );

    if (equals.length > 1) {
      return errorStructure('Use a single equals sign for an equation.');
    }

    if (equals.length === 1) {
      const eq = equals[0];
      const lhs = tokens.slice(0, eq);
      const rhs = tokens.slice(eq + 1);
      if (lhs.length === 0 || rhs.length === 0) {
        return errorStructure('An equation needs expressions on both sides.');
      }

      const tuple = readTuple(rhs);
      const lhsSingle =
        lhs.length === 1 && lhs[0].type === 'identifier' ? lhs[0].value : null;

      if (tuple && lhsSingle) {
        if (tuple.length !== 2) {
          return errorStructure('A point needs exactly two coordinates.');
        }
        if (RESERVED_NAMES.has(lhsSingle)) {
          return errorStructure(`"${lhsSingle}" is reserved and cannot name a point.`);
        }
        return {
          kind: 'point',
          xAst: parseSlice(tuple[0], extraFunctions),
          yAst: parseSlice(tuple[1], extraFunctions),
          name: lhsSingle,
        };
      }

      // Function definition: f(x) = ...
      if (
        lhs.length === 4 &&
        lhs[0].type === 'identifier' &&
        lhs[1].type === 'lparen' &&
        lhs[2].type === 'identifier' &&
        lhs[3].type === 'rparen'
      ) {
        const name = lhs[0].value;
        const param = lhs[2].value;
        if (RESERVED_NAMES.has(name)) {
          return errorStructure(`"${name}" is reserved and cannot be redefined.`);
        }
        if (!/^[a-z][a-z0-9]*$/.test(param)) {
          return errorStructure('A function parameter must be a short letter name.');
        }
        return {
          kind: 'definition',
          name,
          param,
          ast: parseSlice(rhs, extraFunctions),
        };
      }

      if (lhsSingle) {
        const name = lhsSingle;
        if (name === 'y' || name === 'x' || name === 'r') {
          const right = parseSlice(rhs, extraFunctions);
          const rightVars = variablesOf(right);
          if (name === 'y') {
            if (rightVars.has('y')) {
              return {
                kind: 'implicit',
                left: { kind: 'variable', name: 'y' },
                right,
              };
            }
            return { kind: 'cartesian', ast: right };
          }
          if (name === 'x') {
            if (rightVars.has('x')) {
              return {
                kind: 'implicit',
                left: { kind: 'variable', name: 'x' },
                right,
              };
            }
            return { kind: 'vertical', ast: right };
          }
          if (rightVars.has('x') || rightVars.has('y')) {
            return errorStructure('A polar equation may use theta or t, not x or y.');
          }
          return { kind: 'polar', ast: right };
        }

        if (RESERVED_NAMES.has(name)) {
          return errorStructure(`"${name}" is reserved and cannot be redefined.`);
        }

        const right = parseSlice(rhs, extraFunctions);
        const rightVars = variablesOf(right);

        if (
          name.includes('_') &&
          (name.endsWith('_n') || rightVars.has('n'))
        ) {
          return { kind: 'sequence', name, ast: right };
        }

        if (rightVars.has('x') || rightVars.has('y')) {
          return errorStructure('A constant definition cannot contain x or y.');
        }

        if (rightVars.has('t') || rightVars.has('theta')) {
          return errorStructure('A constant definition cannot contain t or theta.');
        }

        return { kind: 'constant', name, ast: right };
      }

      const leftAst = parseSlice(lhs, extraFunctions);
      const rightAst = parseSlice(rhs, extraFunctions);
      const leftVars = variablesOf(leftAst);
      const rightVars = variablesOf(rightAst);
      const usesAxes =
        leftVars.has('x') ||
        leftVars.has('y') ||
        rightVars.has('x') ||
        rightVars.has('y');
      if (!usesAxes) {
        return errorStructure('This equation has no x or y to graph.');
      }
      return { kind: 'implicit', left: leftAst, right: rightAst };
    }

    const tuple = readTuple(tokens);
    if (tuple) {
      if (tuple.length !== 2) {
        return errorStructure('A pair needs exactly two components.');
      }
      const xAst = parseSlice(tuple[0], extraFunctions);
      const yAst = parseSlice(tuple[1], extraFunctions);
      const vars = new Set([...variablesOf(xAst), ...variablesOf(yAst)]);
      const usesT = vars.has('t') || vars.has('theta');
      const usesAxes = vars.has('x') || vars.has('y');
      if (usesAxes) {
        return errorStructure('A parametric pair uses t or theta, not x or y.');
      }
      if (usesT) return { kind: 'parametric', xAst, yAst };

      // Coordinates may refer to constants defined elsewhere in the workspace;
      // they are evaluated during the workspace pass.
      return { kind: 'point', xAst, yAst };
    }

    const comparators = topLevelIndexes(
      tokens,
      (token) =>
        token.type === 'operator' && COMPARATOR_VALUES.has(token.value),
    );

    if (comparators.length > 0) {
      const condition = parseSlice(tokens, extraFunctions);
      let boundary: BoundarySpec | undefined;
      let strict = false;

      if (comparators.length === 1) {
        const index = comparators[0];
        const op = tokens[index].value;
        strict = op === '<' || op === '>' || op === '!=';
        const leftTokens = tokens.slice(0, index);
        const rightTokens = tokens.slice(index + 1);
        const leftAst = parseSlice(leftTokens, extraFunctions);
        const rightAst = parseSlice(rightTokens, extraFunctions);
        const leftVars = variablesOf(leftAst);
        const rightVars = variablesOf(rightAst);

        // `!=` is everything except a line, which is not a half-plane.
        if (op === '!=') {
          return { kind: 'inequality', condition };
        }

        if (isSingleVariable(leftTokens, 'y') && !rightVars.has('y')) {
          boundary = {
            axis: 'y',
            ast: rightAst,
            strict,
            below: op === '<' || op === '<=',
          };
        } else if (isSingleVariable(rightTokens, 'y') && !leftVars.has('y')) {
          boundary = {
            axis: 'y',
            ast: leftAst,
            strict,
            below: op === '>' || op === '>=',
          };
        } else if (isSingleVariable(leftTokens, 'x') && !rightVars.has('x')) {
          boundary = {
            axis: 'x',
            ast: rightAst,
            strict,
            below: op === '<' || op === '<=',
          };
        } else if (isSingleVariable(rightTokens, 'x') && !leftVars.has('x')) {
          boundary = {
            axis: 'x',
            ast: leftAst,
            strict,
            below: op === '>' || op === '>=',
          };
        }
      }

      return { kind: 'inequality', condition, boundary };
    }

    const ast = parseSlice(tokens, extraFunctions);

    if (ast.kind === 'compare') {
      return { kind: 'inequality', condition: ast };
    }

    if (variablesOf(ast).has('y')) {
      return { kind: 'implicit', left: ast, right: { kind: 'number', value: 0 } };
    }

    return { kind: 'cartesian', ast };
  } catch (error) {
    return { kind: 'error', issue: issueFrom(error) };
  }
}

/* ---------------------------- compilation pass ---------------------------- */

const BOUND_VARIABLES: Record<string, string[]> = {
  cartesian: ['x'],
  vertical: ['y'],
  implicit: ['x', 'y'],
  inequality: ['x', 'y'],
  parametric: ['t', 'theta'],
  polar: ['theta', 't'],
  sequence: ['n'],
  definition: [],
  constant: [],
  point: [],
  empty: [],
  error: [],
};

function contextFor(base: EvalBase, vars: Record<string, number>): EvalContext {
  return {
    vars: { ...base.params, ...vars },
    angleMode: base.angleMode,
    functions: base.functions,
    depth: 0,
  };
}

function parametersFor(
  asts: Node[],
  bound: string[],
  constants: Record<string, number>,
): string[] {
  const boundSet = new Set(bound);
  const found = new Set<string>();
  for (const ast of asts) {
    for (const name of collectVariables(ast)) {
      if (boundSet.has(name)) continue;
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) continue;
      if (Object.prototype.hasOwnProperty.call(constants, name)) continue;
      found.add(name);
    }
  }
  return [...found].sort();
}

function displayNumber(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  return String(Number(value.toPrecision(10)));
}

export function analyseWorkspace(expressions: GraphExpression[]): WorkspaceAnalysis {
  const extraFunctions = scanDefinitionNames(expressions);
  const structures = new Map<string, Structure>();

  for (const expression of expressions) {
    structures.set(expression.id, classify(expression.input, extraFunctions));
  }

  const parsed = new Map<string, ParsedExpression>();
  const issueById = new Map<string, ParseIssue>();
  const functionBodies = new Map<string, Evaluator>();
  const functions = new Map<string, CompiledFunction>();

  // Register names first so forward references and recursion resolve.
  const seenDefinitions = new Set<string>();
  const definitionEntries: { id: string; structure: Structure }[] = [];
  for (const expression of expressions) {
    const structure = structures.get(expression.id);
    if (!structure || structure.kind !== 'definition' || !structure.name) continue;
    if (seenDefinitions.has(structure.name)) {
      issueById.set(expression.id, {
        message: `"${structure.name}" is defined more than once.`,
      });
      continue;
    }
    seenDefinitions.add(structure.name);
    const name = structure.name;
    const param = structure.param ?? 'x';
    functions.set(name, {
      name,
      param,
      body: (context) => {
        const body = functionBodies.get(name);
        return body ? body(context) : NaN;
      },
    });
    definitionEntries.push({ id: expression.id, structure });
  }

  for (const entry of definitionEntries) {
    if (!entry.structure.ast || !entry.structure.name) continue;
    try {
      functionBodies.set(
        entry.structure.name,
        compileNode(entry.structure.ast, functions),
      );
    } catch (error) {
      issueById.set(entry.id, issueFrom(error));
    }
  }

  // Resolve numeric constant definitions in dependency order.
  const constants: Record<string, number> = {};
  const constantEntries: { id: string; structure: Structure }[] = [];
  const seenConstants = new Set<string>();
  for (const expression of expressions) {
    const structure = structures.get(expression.id);
    if (!structure || structure.kind !== 'constant' || !structure.name) continue;
    if (seenConstants.has(structure.name)) {
      issueById.set(expression.id, {
        message: `"${structure.name}" is defined more than once.`,
      });
      continue;
    }
    seenConstants.add(structure.name);
    constantEntries.push({ id: expression.id, structure });
  }

  let pending = [...constantEntries];
  for (let pass = 0; pass <= constantEntries.length && pending.length > 0; pass += 1) {
    const next: typeof pending = [];
    let progressed = false;
    for (const entry of pending) {
      if (!entry.structure.ast || !entry.structure.name) continue;
      try {
        const value = numericNodeValue(entry.structure.ast, constants, functions);
        if (Number.isFinite(value)) {
          constants[entry.structure.name] = value;
          progressed = true;
        } else {
          next.push(entry);
        }
      } catch (error) {
        issueById.set(entry.id, issueFrom(error));
      }
    }
    if (!progressed) {
      pending = next;
      break;
    }
    pending = next;
  }
  for (const entry of pending) {
    if (!entry.structure.name) continue;
    issueById.set(entry.id, {
      message: `"${entry.structure.name}" cannot be determined from the other definitions.`,
    });
  }

  function tryCompile(ast: Node): { evaluator: Evaluator; issue?: ParseIssue } {
    try {
      return { evaluator: compileNode(ast, functions) };
    } catch (error) {
      return { evaluator: () => NaN, issue: issueFrom(error) };
    }
  }

  const usage = new Map<string, Set<string>>();

  for (const expression of expressions) {
    const structure = structures.get(expression.id);
    const base = {
      input: expression.input,
      variables: [] as string[],
      parameters: [] as string[],
    };

    if (!structure) {
      parsed.set(expression.id, { ...base, kind: 'empty' });
      continue;
    }

    const issue = structure.issue ?? issueById.get(expression.id);
    const bound = BOUND_VARIABLES[structure.kind] ?? [];

    if (structure.kind === 'empty') {
      parsed.set(expression.id, { ...base, kind: 'empty' });
      continue;
    }

    if (structure.kind === 'error') {
      parsed.set(expression.id, { ...base, kind: 'empty', issue: structure.issue });
      continue;
    }

    let asts: Node[] = [];

    if (structure.kind === 'cartesian' && structure.ast) {
      const { evaluator, issue: compileIssue } = tryCompile(structure.ast);
      asts = [structure.ast];
      const result: ParsedExpression = {
        ...base,
        kind: 'cartesian',
        ast: structure.ast,
        variables: [...variablesOf(structure.ast)].sort(),
        parameters: parametersFor(asts, bound, constants),
        latex: nodeToLatex(structure.ast),
        issue: issue ?? compileIssue,
        evaluate: (x, ctxBase) => evaluator(contextFor(ctxBase, { x })),
      };
      parsed.set(expression.id, result);
    } else if (structure.kind === 'vertical' && structure.ast) {
      const { evaluator, issue: compileIssue } = tryCompile(structure.ast);
      asts = [structure.ast];
      parsed.set(expression.id, {
        ...base,
        kind: 'vertical',
        ast: structure.ast,
        variables: [...variablesOf(structure.ast)].sort(),
        parameters: parametersFor(asts, bound, constants),
        latex: `x = ${nodeToLatex(structure.ast)}`,
        issue: issue ?? compileIssue,
        evaluate: (y, ctxBase) => evaluator(contextFor(ctxBase, { y })),
      });
    } else if (
      structure.kind === 'implicit' &&
      structure.left &&
      structure.right
    ) {
      const left = tryCompile(structure.left);
      const right = tryCompile(structure.right);
      asts = [structure.left, structure.right];
      const latex = `${nodeToLatex(structure.left)} = ${nodeToLatex(structure.right)}`;
      parsed.set(expression.id, {
        ...base,
        kind: 'implicit',
        ast: { kind: 'compare', op: '=', left: structure.left, right: structure.right },
        variables: [...new Set([...variablesOf(structure.left), ...variablesOf(structure.right)])].sort(),
        parameters: parametersFor(asts, bound, constants),
        latex,
        issue: issue ?? left.issue ?? right.issue,
        evaluate: (x, y, ctxBase) =>
          left.evaluator(contextFor(ctxBase, { x, y })) -
          right.evaluator(contextFor(ctxBase, { x, y })),
      });
    } else if (structure.kind === 'inequality' && structure.condition) {
      const condition = tryCompile(structure.condition);
      const boundaryCompiled = structure.boundary
        ? tryCompile(structure.boundary.ast)
        : null;
      asts = [structure.condition];
      let boundary: InequalityBoundary | undefined;
      if (structure.boundary && boundaryCompiled) {
        const spec = structure.boundary;
        boundary = {
          axis: spec.axis,
          strict: spec.strict,
          below: spec.below,
          evaluate: (value, ctxBase) =>
            boundaryCompiled.evaluator(
              contextFor(ctxBase, spec.axis === 'y' ? { x: value } : { y: value }),
            ),
        };
      }
      parsed.set(expression.id, {
        ...base,
        kind: 'inequality',
        ast: structure.condition,
        variables: [...variablesOf(structure.condition)].sort(),
        parameters: parametersFor(asts, bound, constants),
        latex: nodeToLatex(structure.condition),
        issue:
          issue ??
          condition.issue ??
          boundaryCompiled?.issue,
        predicate: (x, y, ctxBase) =>
          condition.evaluator(contextFor(ctxBase, { x, y })) > 0,
        boundary,
      });
    } else if (
      structure.kind === 'parametric' &&
      structure.xAst &&
      structure.yAst
    ) {
      const xCompiled = tryCompile(structure.xAst);
      const yCompiled = tryCompile(structure.yAst);
      asts = [structure.xAst, structure.yAst];
      parsed.set(expression.id, {
        ...base,
        kind: 'parametric',
        xAst: structure.xAst,
        yAst: structure.yAst,
        variables: [...new Set([...variablesOf(structure.xAst), ...variablesOf(structure.yAst)])].sort(),
        parameters: parametersFor(asts, bound, constants),
        latex: `\\left(${nodeToLatex(structure.xAst)},\\ ${nodeToLatex(structure.yAst)}\\right)`,
        issue: issue ?? xCompiled.issue ?? yCompiled.issue,
        evaluate: (t, ctxBase) => ({
          x: xCompiled.evaluator(contextFor(ctxBase, { t, theta: t })),
          y: yCompiled.evaluator(contextFor(ctxBase, { t, theta: t })),
        }),
      });
    } else if (structure.kind === 'polar' && structure.ast) {
      const { evaluator, issue: compileIssue } = tryCompile(structure.ast);
      asts = [structure.ast];
      parsed.set(expression.id, {
        ...base,
        kind: 'polar',
        ast: structure.ast,
        variables: [...variablesOf(structure.ast)].sort(),
        parameters: parametersFor(asts, bound, constants),
        latex: `r = ${nodeToLatex(structure.ast)}`,
        issue: issue ?? compileIssue,
        evaluate: (theta, ctxBase) =>
          evaluator(contextFor(ctxBase, { theta, t: theta })),
      });
    } else if (structure.kind === 'sequence' && structure.ast && structure.name) {
      const { evaluator, issue: compileIssue } = tryCompile(structure.ast);
      asts = [structure.ast];
      parsed.set(expression.id, {
        ...base,
        kind: 'sequence',
        name: structure.name,
        ast: structure.ast,
        variables: [...variablesOf(structure.ast)].sort(),
        parameters: parametersFor(asts, bound, constants),
        latex: `${structure.name.replace('_', '_{')} = ${nodeToLatex(structure.ast)}`,
        issue: issue ?? compileIssue,
        evaluate: (n, ctxBase) => evaluator(contextFor(ctxBase, { n })),
      });
    } else if (
      structure.kind === 'point' &&
      structure.xAst &&
      structure.yAst
    ) {
      let x = NaN;
      let y = NaN;
      let pointIssue = issue;
      try {
        x = numericNodeValue(structure.xAst, constants, functions);
        y = numericNodeValue(structure.yAst, constants, functions);
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          pointIssue = { message: 'Point coordinates must be finite numbers.' };
        }
      } catch (error) {
        pointIssue = issueFrom(error);
      }
      parsed.set(expression.id, {
        ...base,
        kind: 'point',
        x,
        y,
        name: structure.name,
        latex: structure.name
          ? `${structure.name} = \\left(${displayNumber(x)},\\ ${displayNumber(y)}\\right)`
          : `\\left(${displayNumber(x)},\\ ${displayNumber(y)}\\right)`,
        issue: pointIssue,
      });
    } else if (structure.kind === 'constant' && structure.name && structure.ast) {
      const value = constants[structure.name];
      const result: ConstantParsed = {
        ...base,
        kind: 'constant',
        name: structure.name,
        value: Number.isFinite(value) ? value : NaN,
        latex: `${structure.name} = ${Number.isFinite(value) ? displayNumber(value) : '?'}`,
        issue: issue ?? (Number.isFinite(value)
          ? undefined
          : { message: `"${structure.name}" cannot be evaluated.` }),
      };
      parsed.set(expression.id, result);
    } else if (
      structure.kind === 'definition' &&
      structure.name &&
      structure.ast
    ) {
      const param = structure.param ?? 'x';
      asts = [structure.ast];
      const body = functionBodies.get(structure.name);
      const compiledBody = body;
      parsed.set(expression.id, {
        ...base,
        kind: 'definition',
        name: structure.name,
        param,
        ast: structure.ast,
        variables: [...variablesOf(structure.ast)].sort(),
        parameters: parametersFor(asts, [param], constants),
        latex: `${structure.name}\\left(${param}\\right) = ${nodeToLatex(structure.ast)}`,
        issue,
        evaluate: (x, ctxBase) =>
          compiledBody
            ? compiledBody(contextFor(ctxBase, { [param]: x }))
            : NaN,
      });
    } else {
      parsed.set(expression.id, {
        ...base,
        kind: 'empty',
        issue: issue ?? { message: 'This expression could not be classified.' },
      });
    }

    const result = parsed.get(expression.id);
    if (result && result.parameters.length > 0) {
      for (const name of result.parameters) {
        if (!usage.has(name)) usage.set(name, new Set());
        usage.get(name)?.add(expression.id);
      }
    }
  }

  // Constants are adjustable too: expose them as parameter rows.
  for (const entry of constantEntries) {
    const structure = entry.structure;
    if (!structure.name) continue;
    const value = constants[structure.name];
    if (!Number.isFinite(value)) continue;
    if (!usage.has(structure.name)) usage.set(structure.name, new Set());
    usage.get(structure.name)?.add(entry.id);
  }

  const parameters: ParameterUsage[] = [...usage.entries()]
    .map(([name, ids]) => {
      const constantEntry = constantEntries.find((entry) => entry.structure.name === name);
      return {
        name,
        expressions: [...ids].sort(),
        constant: Boolean(constantEntry),
        sourceId: constantEntry?.id,
        value: constantEntry ? constants[name] : undefined,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  let errorCount = 0;
  for (const expression of expressions) {
    if (parsed.get(expression.id)?.issue) errorCount += 1;
  }

  return { parsed, definitions: functions, constants, parameters, errorCount };
}
