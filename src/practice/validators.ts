import {
  AnswerPartResult,
  AnswerResult,
  AnswerSpec,
  AnswerValue,
  BlankSpec,
  Question,
  Unit,
} from '../types';
import { eq, gcd, parseFraction, toDecimal } from '../mathematics/fractions';
import {
  expressionsEquivalent,
  numericallyEquivalent,
  ExprError,
  parseExpression,
} from '../mathematics/algebra';
import { isEmptyAnswer } from './answerValue';

export const DEFAULT_TOLERANCE = 0.005;

function numericClose(actual: number, expected: number, tolerance = DEFAULT_TOLERANCE): boolean {
  const scale = Math.max(1, Math.abs(expected));
  return Math.abs(actual - expected) <= Math.max(tolerance, 1e-9 * scale);
}

/**
 * Strict numeric parser: the whole input must be a number, fraction, mixed
 * number or scientific notation. It never picks a number out of arbitrary text,
 * which previously turned "2x+3" into a silent "2".
 */
export function parseNumeric(raw: string): number | null {
  const cleaned = raw
    .replace(/\u2212/g, '-')
    .replace(/[,\s]/g, '')
    .replace(/×10\^?/g, 'e')
    .replace(/[xX]10\^?/g, 'e')
    .trim();
  if (!cleaned) return null;
  if (/^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i.test(cleaned)) {
    const v = Number(cleaned);
    return Number.isFinite(v) ? v : null;
  }
  const f = parseFraction(raw);
  return f ? toDecimal(f) : null;
}

const UNIT_ALIASES: Record<string, Unit> = {
  mm: 'mm', millimeter: 'mm', millimetre: 'mm', millimeters: 'mm', millimetres: 'mm',
  cm: 'cm', centimeter: 'cm', centimetre: 'cm', centimeters: 'cm', centimetres: 'cm',
  m: 'm', meter: 'm', metre: 'm', meters: 'm', metres: 'm',
  km: 'km', kilometer: 'km', kilometre: 'km', kilometers: 'km', kilometres: 'km',
  'mm2': 'mm²', 'mm²': 'mm²', 'mm^2': 'mm²', 'sqmm': 'mm²',
  'cm2': 'cm²', 'cm²': 'cm²', 'cm^2': 'cm²', 'sqcm': 'cm²', 'sq cm': 'cm²',
  'm2': 'm²', 'm²': 'm²', 'm^2': 'm²', 'sqm': 'm²', 'sq m': 'm²',
  'mm3': 'mm³', 'mm³': 'mm³', 'mm^3': 'mm³', 'cubicmm': 'mm³',
  'cm3': 'cm³', 'cm³': 'cm³', 'cm^3': 'cm³', 'cubiccm': 'cm³', 'cc': 'cm³',
  'm3': 'm³', 'm³': 'm³', 'm^3': 'm³', 'cubicm': 'm³',
  s: 's', sec: 's', secs: 's', second: 's', seconds: 's',
  min: 'min', mins: 'min', minute: 'min', minutes: 'min',
  h: 'h', hr: 'h', hrs: 'h', hour: 'h', hours: 'h',
  'km/h': 'km/h', kmph: 'km/h', kph: 'km/h', 'km/hr': 'km/h',
  'm/s': 'm/s', mps: 'm/s',
  g: 'g', gram: 'g', grams: 'g',
  kg: 'kg', kilogram: 'kg', kilograms: 'kg', kgs: 'kg',
};

export function parseUnitText(raw: string): { value: number; unit?: Unit; unitText: string } | null {
  const cleaned = raw.replace(/\u2212/g, '-').trim();
  if (!cleaned) return null;
  const match = cleaned.match(/^([+-]?\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?|\d+\s+\d+\s*\/\s*\d+)\s*([a-zA-Z°²³^0-9/]*)$/);
  if (!match) return null;
  const value = parseNumeric(match[1]);
  if (value === null) return null;
  const unitText = match[2].replace(/\s+/g, '').toLowerCase();
  return { value, unit: UNIT_ALIASES[unitText], unitText: match[2] };
}

type Dimension = 'length' | 'area' | 'volume' | 'time' | 'speed' | 'mass';

const UNIT_TABLE: Record<Unit, { dimension: Dimension; factor: number }> = {
  mm: { dimension: 'length', factor: 0.001 },
  cm: { dimension: 'length', factor: 0.01 },
  m: { dimension: 'length', factor: 1 },
  km: { dimension: 'length', factor: 1000 },
  'mm²': { dimension: 'area', factor: 0.000001 },
  'cm²': { dimension: 'area', factor: 0.0001 },
  'm²': { dimension: 'area', factor: 1 },
  'mm³': { dimension: 'volume', factor: 1e-9 },
  'cm³': { dimension: 'volume', factor: 1e-6 },
  'm³': { dimension: 'volume', factor: 1 },
  s: { dimension: 'time', factor: 1 },
  min: { dimension: 'time', factor: 60 },
  h: { dimension: 'time', factor: 3600 },
  'km/h': { dimension: 'speed', factor: 1000 / 3600 },
  'm/s': { dimension: 'speed', factor: 1 },
  g: { dimension: 'mass', factor: 1 },
  kg: { dimension: 'mass', factor: 1000 },
};

/** Convert between units of the same dimension. Returns null when incompatible. */
export function convertUnit(value: number, from: Unit, to: Unit): number | null {
  const a = UNIT_TABLE[from];
  const b = UNIT_TABLE[to];
  if (!a || !b || a.dimension !== b.dimension) return null;
  return (value * a.factor) / b.factor;
}

const normaliseExpressionInput = (raw: string): string =>
  raw
    .replace(/\u2212/g, '-')
    .replace(/[×✕✖]/g, '*')
    .replace(/·/g, '*')
    .replace(/\s*[xX]\s*10\s*\^/g, '*10^')
    .replace(/\s*×\s*10\s*\^/g, '*10^')
    .replace(/\s*·\s*10\s*\^/g, '*10^')
    .trim();

function choiceIndex(value: string, choices: string[] | undefined): number {
  const t = value.trim().toLowerCase();
  if (/^\d+$/.test(t)) return Number(t) - 1;
  const letter = 'abcdefgh'.indexOf(t);
  if (letter >= 0) return letter;
  if (choices) {
    const byText = choices.findIndex((c) => c.trim().toLowerCase() === t);
    if (byText >= 0) return byText;
  }
  return -1;
}

function comparePart(spec: BlankSpec, raw: string): boolean {
  const value = (raw ?? '').trim();
  if (!value) return false;
  const mode = spec.mode ?? 'text';
  if (mode === 'text') {
    return spec.accepted.some((a) => a.trim().toLowerCase() === value.toLowerCase());
  }
  if (mode === 'fraction') {
    const parsed = parseFraction(value);
    return Boolean(parsed && spec.accepted.some((a) => {
      const expected = parseFraction(a);
      return expected ? eq(parsed, expected) : false;
    }));
  }
  if (mode === 'expression') {
    return spec.accepted.some((a) => expressionsEquivalent(value, a) || numericallyEquivalent(value, a));
  }
  const parsed = parseNumeric(value);
  if (parsed === null) return false;
  return spec.accepted.some((a) => {
    const expected = parseNumeric(a);
    return expected !== null && numericClose(parsed, expected, 0.005);
  });
}

function partResults(
  specs: BlankSpec[],
  value: Record<string, string>,
): { parts: AnswerPartResult[]; score: number; max: number } {
  const parts = specs.map((spec) => ({
    id: spec.id,
    label: spec.label,
    correct: comparePart(spec, value[spec.id] ?? ''),
    message: comparePart(spec, value[spec.id] ?? '') ? 'Correct' : `Check ${spec.label.toLowerCase()}.`,
  }));
  const max = specs.reduce((sum, spec) => sum + (spec.marks ?? 1), 0);
  const score = specs.reduce(
    (sum, spec, i) => sum + (parts[i].correct ? spec.marks ?? 1 : 0),
    0,
  );
  return { parts, score, max };
}

function asRecord(value: AnswerValue | null): Record<string, string> {
  if (!value || typeof value === 'string' || Array.isArray(value)) return {};
  return value;
}

function asList(value: AnswerValue): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string') return value.split(',').map((v) => v.trim()).filter(Boolean);
  return [];
}

function expectedText(spec: AnswerSpec, question: Question): string {
  switch (spec.kind) {
    case 'rational': return `${spec.value.n}/${spec.value.d}`;
    case 'numeric':
    case 'angle': return String(Number(spec.value.toFixed(4)));
    case 'unit': return `${spec.value} ${spec.unit}`;
    case 'expression': return question.expectedExpression ?? '';
    case 'choice': return question.choices?.[spec.index] ?? '';
    case 'boolean': return spec.value ? 'True' : 'False';
    case 'between': return `between ${spec.low.n}/${spec.low.d} and ${spec.high.n}/${spec.high.d}`;
    case 'multi': return (spec.indices.map((i) => question.choices?.[i] ?? String(i + 1))).join(', ');
    case 'matching': return spec.pairs.map((p) => `${p.left} → ${p.right}`).join('; ');
    case 'ordering': return spec.order.map((i) => question.choices?.[i]).join(' → ');
    case 'blanks': return spec.blanks.map((b) => `${b.label}: ${b.accepted[0]}`).join('; ');
    case 'table': return spec.cells.map((c) => `${c.label}: ${c.accepted[0]}`).join('; ');
    case 'numberline': return String(spec.value);
    case 'sequence': return spec.values.join(', ');
    case 'estimation': return `${spec.low}–${spec.high}`;
    case 'reasoning': return spec.rubric.map((r) => r.theme).join(', ');
  }
}

/**
 * Validate a student answer against a question. Never throws; an internal
 * failure is reported as a retryable error rather than as a wrong answer.
 */
export function validateAnswer(question: Question, raw: AnswerValue): AnswerResult {
  const answer = question.answer;
  try {
    switch (answer.kind) {
      case 'rational': {
        const text = String(raw ?? '');
        if (!text.trim()) return { correct: false, message: 'Enter a number.' };
        const parsed = parseFraction(text);
        if (!parsed) {
          return { correct: false, message: 'That is not a valid number. Try 3, -2/5 or 0.75.' };
        }
        if (question.requiredForm === 'lowest-terms') {
          const rawFraction = text.trim().match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
          if (rawFraction) {
            const n = Number(rawFraction[1]);
            const d = Number(rawFraction[2]);
            if (d === 0 || gcd(Math.abs(n), Math.abs(d)) !== 1 || d < 0) {
              return { correct: false, message: 'Reduce the fraction to its lowest terms with a positive denominator.' };
            }
          }
        }
        return {
          correct: eq(parsed, answer.value),
          normalized: `${parsed.n}/${parsed.d}`,
          message: eq(parsed, answer.value) ? undefined : `Expected ${answer.value.n}/${answer.value.d}.`,
        };
      }
      case 'numeric':
      case 'numberline':
      case 'angle': {
        const text = String(raw ?? '');
        if (!text.trim()) return { correct: false, message: 'Enter a number.' };
        const parsed = parseNumeric(text);
        if (parsed === null) {
          return { correct: false, message: 'Enter a numeric answer, for example 12, -3/4 or 0.75.' };
        }
        const tolerance = 'tolerance' in answer && answer.tolerance != null
          ? answer.tolerance
          : answer.kind === 'angle' ? 0.5 : DEFAULT_TOLERANCE;
        const correct = numericClose(parsed, answer.value, tolerance);
        return {
          correct,
          normalized: String(parsed),
          message: correct ? undefined : `Not correct. The expected value is ${Number(answer.value.toFixed(4))}.`,
        };
      }
      case 'unit': {
        const text = String(raw ?? '');
        if (!text.trim()) return { correct: false, message: `Enter a number with a unit, for example 24 ${answer.unit}.` };
        const parsed = parseUnitText(text);
        if (!parsed) return { correct: false, message: `Enter a value such as 24 ${answer.unit}.` };
        if (!parsed.unit) {
          return { correct: false, message: `Include the unit — the answer should be in ${answer.unit}.` };
        }
        if (parsed.unit !== answer.unit) {
          const converted = answer.equivalentUnits ? convertUnit(parsed.value, parsed.unit, answer.unit) : null;
          if (converted !== null && numericClose(converted, answer.value, answer.tolerance ?? 0.05)) {
            return {
              correct: true,
              normalized: `${converted} ${answer.unit}`,
              message: `${parsed.value} ${parsed.unit} is the same as ${Number(converted.toFixed(4))} ${answer.unit}.`,
            };
          }
          return {
            correct: false,
            message: `Use ${answer.unit} for this answer. You entered ${parsed.unit}.`,
          };
        }
        const correct = numericClose(parsed.value, answer.value, answer.tolerance ?? 0.05);
        return {
          correct,
          normalized: `${parsed.value} ${parsed.unit}`,
          message: correct ? undefined : 'The number is not correct. Check your arithmetic.',
        };
      }
      case 'expression': {
        const text = String(raw ?? '');
        if (!text.trim()) return { correct: false, message: 'Enter an expression.' };
        const expected = question.expectedExpression;
        if (!expected) return { correct: false, message: 'This question is misconfigured and was not marked. Please retry.' };
        const cleaned = normaliseExpressionInput(text);
        if (question.requiredForm === 'standard-form' && !/^-?\d+(\.\d+)?\*10\^\{?-?\d+\}?$/.test(cleaned.replace(/\s+/g, ''))) {
          return { correct: false, message: 'Write the answer in standard form, a × 10ⁿ with 1 ≤ |a| < 10.' };
        }
        try {
          parseExpression(cleaned);
        } catch (err) {
          const msg = err instanceof ExprError ? err.message : 'The expression could not be read.';
          return { correct: false, message: msg };
        }
        const symbolic = expressionsEquivalent(cleaned, expected);
        const numeric = symbolic ? true : numericallyEquivalent(cleaned, expected);
        return {
          correct: symbolic || numeric,
          message: symbolic || numeric
            ? 'Your expression is equivalent to the expected answer.'
            : 'That expression is not equivalent to the answer.',
        };
      }
      case 'between': {
        const text = String(raw ?? '');
        if (!text.trim()) return { correct: false, message: 'Enter a number.' };
        const parsed = parseFraction(text);
        if (!parsed) return { correct: false, message: 'Enter a valid fraction or decimal.' };
        // Compare p/q with a/b by cross multiplication (p·b vs a·q). The old
        // implementation compared against the wrong denominator product.
        const aboveLow = parsed.n * answer.low.d > answer.low.n * parsed.d;
        const belowHigh = parsed.n * answer.high.d < answer.high.n * parsed.d;
        const correct = parsed.d > 0 ? aboveLow && belowHigh : belowHigh && aboveLow;
        return {
          correct,
          message: correct
            ? 'That number lies strictly between the two values.'
            : 'Your number is not strictly between the two given values.',
        };
      }
      case 'choice': {
        const text = String(raw ?? '');
        if (!text.trim()) return { correct: false, message: 'Choose an option.' };
        const chosen = choiceIndex(text, question.choices);
        if (chosen < 0 || (question.choices && chosen >= question.choices.length)) {
          return { correct: false, message: 'Choose one of the listed options.' };
        }
        const correct = chosen === answer.index;
        return {
          correct,
          normalized: String(chosen + 1),
          message: correct ? undefined : `That option is not correct. The correct option is ${question.choices?.[answer.index] ?? String(answer.index + 1)}.`,
        };
      }
      case 'boolean': {
        const t = String(raw ?? '').trim().toLowerCase();
        if (!['true', 'false', 'yes', 'no', 't', 'f'].includes(t)) {
          return { correct: false, message: 'Answer true or false.' };
        }
        const chosen = ['true', 'yes', 't'].includes(t);
        return {
          correct: chosen === answer.value,
          message: chosen === answer.value ? undefined : `The statement is ${answer.value ? 'true' : 'false'}.`,
        };
      }
      case 'multi': {
        const selected = asList(raw).map((v) => choiceIndex(v, question.choices)).filter((i) => i >= 0);
        const expected = [...answer.indices].sort((a, b) => a - b);
        const actual = [...new Set(selected)].sort((a, b) => a - b);
        if (actual.length === 0) return { correct: false, message: 'Select at least one option.' };
        const correct = actual.length === expected.length && actual.every((v, i) => v === expected[i]);
        if (!answer.partial) {
          return { correct, message: correct ? undefined : 'Your selection does not match the complete set of correct options.' };
        }
        const hits = actual.filter((v) => expected.includes(v)).length;
        const wrong = actual.filter((v) => !expected.includes(v)).length;
        const score = Math.max(0, hits - wrong);
        return {
          correct,
          partiallyCorrect: !correct && hits > 0,
          score,
          maxScore: expected.length,
          message: correct
            ? undefined
            : `${hits} of ${expected.length} correct option${expected.length === 1 ? '' : 's'} selected${wrong ? `, plus ${wrong} incorrect` : ''}.`,
        };
      }
      case 'matching': {
        const map = asRecord(raw);
        const parts: AnswerPartResult[] = answer.pairs.map((pair) => ({
          id: pair.left,
          label: pair.left,
          correct: (map[pair.left] ?? '').trim() === pair.right.trim(),
        }));
        const score = parts.filter((p) => p.correct).length;
        const all = score === answer.pairs.length;
        if (!answer.partial && !all) {
          return { correct: false, parts, message: 'One or more matches are wrong. Check each pair.' };
        }
        return {
          correct: all,
          partiallyCorrect: !all && score > 0,
          score,
          maxScore: answer.pairs.length,
          parts,
          message: all ? undefined : `${score} of ${answer.pairs.length} matches are correct.`,
        };
      }
      case 'ordering': {
        const items = asList(raw);
        const expected = answer.order.map((i) => question.choices?.[i] ?? String(i));
        if (items.length !== expected.length) {
          return { correct: false, message: 'Place every item in the list before submitting.' };
        }
        const positionHits = items.filter((v, i) => v === expected[i]).length;
        const correct = positionHits === expected.length;
        if (!answer.partial) {
          return { correct, message: correct ? undefined : 'The order is not correct.' };
        }
        return {
          correct,
          partiallyCorrect: !correct && positionHits > 0,
          score: positionHits,
          maxScore: expected.length,
          message: correct ? undefined : `${positionHits} of ${expected.length} items are in the right position.`,
        };
      }
      case 'blanks': {
        const record = asRecord(raw);
        const { parts, score, max } = partResults(answer.blanks, record);
        const all = parts.every((p) => p.correct);
        return {
          correct: all,
          partiallyCorrect: !all && score > 0,
          score,
          maxScore: max,
          parts,
          message: all ? undefined : `${score} of ${max} marks for this question.`,
        };
      }
      case 'table': {
        const record = asRecord(raw);
        const { parts, score, max } = partResults(answer.cells, record);
        const all = parts.every((p) => p.correct);
        return {
          correct: all,
          partiallyCorrect: !all && score > 0,
          score,
          maxScore: max,
          parts,
          message: all ? undefined : `${score} of ${max} cells are correct.`,
        };
      }
      case 'sequence': {
        const text = Array.isArray(raw) ? raw.join(',') : String(raw ?? '');
        const values = text
          .split(/[,\s;]+/)
          .map((v) => parseNumeric(v))
          .filter((v): v is number => v !== null);
        if (values.length === 0) return { correct: false, message: 'Enter the next values separated by commas.' };
        const tolerance = answer.tolerance ?? DEFAULT_TOLERANCE;
        const expected = answer.values;
        const matched = answer.ordered === false
          ? [...values].sort((a, b) => a - b).every((v, i) => numericClose(v, [...expected].sort((a, b) => a - b)[i], tolerance))
          : values.length === expected.length && values.every((v, i) => numericClose(v, expected[i], tolerance));
        return {
          correct: matched && values.length === expected.length,
          message: matched && values.length === expected.length ? undefined : `Check the pattern. Expected: ${expected.join(', ')}.`,
        };
      }
      case 'estimation': {
        const value = typeof raw === 'string' ? parseNumeric(raw) : null;
        if (value === null) return { correct: false, message: 'Enter your estimate as a number.' };
        const correct = value >= answer.low && value <= answer.high;
        return {
          correct,
          message: correct
            ? 'That is a reasonable estimate.'
            : `A sensible estimate lies between ${answer.low} and ${answer.high}.`,
        };
      }
      case 'reasoning': {
        const text = Array.isArray(raw) ? raw.join(' ') : String(raw ?? '');
        if (!text.trim()) return { correct: false, message: 'Write your reasoning before submitting.' };
        const words = text.trim().split(/\s+/).length;
        const minWords = answer.minWords ?? 15;
        const lower = text.toLowerCase();
        const matched = answer.rubric.filter((group) =>
          group.keywords.some((keyword) => lower.includes(keyword.toLowerCase())),
        );
        const parts = answer.rubric.map((group) => ({
          id: group.theme,
          label: group.theme,
          correct: matched.includes(group),
        }));
        const all = matched.length === answer.rubric.length && words >= minWords;
        return {
          correct: all,
          partiallyCorrect: !all && matched.length > 0 && words >= Math.ceil(minWords / 2),
          score: matched.length,
          maxScore: answer.rubric.length,
          parts,
          message: all
            ? 'Your explanation covers the key ideas. This is formative feedback, not an official mark.'
            : `Include ${answer.rubric.filter((g) => !matched.includes(g)).map((g) => g.theme).join(', ')} and write at least ${minWords} words.`,
        };
      }
    }
  } catch {
    // An application failure must never be reported as a wrong answer.
    return {
      correct: false,
      message: 'This answer could not be checked because of a temporary problem. Your answer is saved — please try submitting again.',
    };
  }
}

export interface Completeness {
  ok: boolean;
  message?: string;
}

/** Explicit completeness check per question type, used before submission. */
export function checkCompleteness(question: Question, value: AnswerValue | null): Completeness {
  if (isEmptyAnswer(value)) return { ok: false, message: 'Enter or select an answer before submitting.' };
  const answer = question.answer;
  const text = typeof value === 'string' ? value : '';
  switch (answer.kind) {
    case 'choice': {
      const index = choiceIndex(text, question.choices);
      if (index < 0) return { ok: false, message: 'Select one of the options.' };
      return { ok: true };
    }
    case 'multi': {
      if (!Array.isArray(value) || value.length === 0) return { ok: false, message: 'Select at least one option.' };
      return { ok: true };
    }
    case 'ordering': {
      const expected = question.choices?.length ?? 0;
      if (!Array.isArray(value) || value.length !== expected) {
        return { ok: false, message: 'Place every item in order first.' };
      }
      return { ok: true };
    }
    case 'matching': {
      const record = asRecord(value);
      const missing = answer.pairs.filter((p) => !(record[p.left] ?? '').trim());
      if (missing.length) {
        return { ok: false, message: `Match every item. Still unmatched: ${missing.map((p) => p.left).join(', ')}.` };
      }
      return { ok: true };
    }
    case 'blanks': {
      const record = asRecord(value);
      const missing = answer.blanks.filter((b) => !(record[b.id] ?? '').trim());
      if (missing.length) return { ok: false, message: `Complete: ${missing.map((b) => b.label).join(', ')}.` };
      return { ok: true };
    }
    case 'table': {
      const record = asRecord(value);
      const missing = answer.cells.filter((c) => !(record[c.id] ?? '').trim());
      if (missing.length) return { ok: false, message: `Complete: ${missing.map((c) => c.label).join(', ')}.` };
      return { ok: true };
    }
    case 'expression': {
      if (!text.trim()) return { ok: false, message: 'Enter an expression.' };
      try {
        parseExpression(normaliseExpressionInput(text));
      } catch (err) {
        return {
          ok: false,
          message: err instanceof ExprError ? err.message : 'That expression cannot be read yet.',
        };
      }
      return { ok: true };
    }
    case 'unit': {
      const parsed = parseUnitText(text);
      if (!parsed) return { ok: false, message: `Enter a number and a unit, for example 24 ${answer.unit}.` };
      if (!parsed.unit) return { ok: false, message: `Add the unit ${answer.unit}.` };
      return { ok: true };
    }
    case 'numeric':
    case 'numberline':
    case 'angle': {
      if (parseNumeric(text) === null) return { ok: false, message: 'Enter a valid number.' };
      return { ok: true };
    }
    case 'rational': {
      if (!parseFraction(text)) return { ok: false, message: 'Enter a valid number or fraction.' };
      return { ok: true };
    }
    case 'sequence': {
      const values = text.split(/[,\s;]+/).filter(Boolean);
      if (values.length === 0) return { ok: false, message: 'Enter the missing values.' };
      return { ok: true };
    }
    case 'estimation': {
      const v = parseNumeric(text);
      if (v === null || v < 0) return { ok: false, message: 'Enter a positive estimate.' };
      return { ok: true };
    }
    case 'reasoning': {
      if (text.trim().split(/\s+/).length < 8) {
        return { ok: false, message: 'Write at least a sentence explaining your reasoning.' };
      }
      return { ok: true };
    }
    default:
      return { ok: true };
  }
}

/** Human-readable statement of the expected answer, for review screens. */
export function expectedAnswerText(question: Question): string {
  return expectedText(question.answer, question);
}

/** Kind of input control to render for a question type. */
export function inputPlaceholder(question: Question): string {
  switch (question.type) {
    case 'fraction': return 'e.g. 3/4';
    case 'decimal': return 'e.g. 0.75';
    case 'integer': return 'Whole number';
    case 'angle': return 'Degrees, e.g. 108';
    case 'unit': return `e.g. 24 ${question.unit ?? 'cm²'}`;
    case 'conversion': return `e.g. 1.5 ${question.unit ?? 'm'}`;
    case 'expression': return 'e.g. 2x + 3';
    case 'multistep': return 'e.g. 5';
    case 'estimation': return 'Your estimate';
    case 'sequence': return 'e.g. 7, 9, 11';
    default: return 'Your answer';
  }
}
