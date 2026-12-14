import { AnswerValue, Question } from '../types';
import { validateAnswer } from './validators';

/** Build a value the validator is expected to accept for a question. */
export function canonicalAnswer(question: Question): AnswerValue {
  const answer = question.answer;
  switch (answer.kind) {
    case 'rational': return `${answer.value.n}/${answer.value.d}`;
    case 'numeric':
    case 'angle':
    case 'numberline': return String(answer.value);
    case 'estimation': return String((answer.low + answer.high) / 2);
    case 'unit': return `${answer.value} ${answer.unit}`;
    case 'expression': return question.expectedExpression ?? '';
    case 'between': {
      const mid = (answer.low.n * answer.high.d + answer.high.n * answer.low.d) /
        (2 * answer.low.d * answer.high.d);
      return String(mid);
    }
    case 'choice': return String(answer.index + 1);
    case 'boolean': return answer.value ? 'true' : 'false';
    case 'multi': return answer.indices.map((i) => String(i + 1));
    case 'matching': return Object.fromEntries(answer.pairs.map((p) => [p.left, p.right]));
    case 'ordering': return answer.order.map((i) => question.choices?.[i] ?? String(i));
    case 'blanks': return Object.fromEntries(answer.blanks.map((b) => [b.id, b.accepted[0]]));
    case 'table': return Object.fromEntries(answer.cells.map((c) => [c.id, c.accepted[0]]));
    case 'sequence': return answer.values.join(', ');
    case 'reasoning':
      return `${answer.rubric.map((row) => row.keywords.join(' and ')).join('. ')}. This reasoning explains the method, connects each step to the result and states why the conclusion follows, so the explanation can be checked against the rubric.`;
  }
}

export interface QualityReport {
  ok: boolean;
  reasons: string[];
}

/**
 * Reject incomplete or mathematically inconsistent questions before they can
 * reach a student. A generated question that fails is replaced, never shown.
 */
export function validateQuestionQuality(question: Question): QualityReport {
  const reasons: string[] = [];
  if (!question.id) reasons.push('missing id');
  if (!question.prompt || question.prompt.trim().length < 8) reasons.push('prompt too short');
  if (!question.moduleId || !question.topicId) reasons.push('missing topic');
  if (!question.answer) reasons.push('missing answer');
  if (!question.hints || question.hints.length === 0) reasons.push('missing hints');
  if (!question.solution || question.solution.length === 0) reasons.push('missing solution');
  if (!Number.isFinite(question.marks) || question.marks <= 0) reasons.push('invalid marks');
  if (question.answer.kind === 'choice' && (!question.choices || question.choices.length < 2)) {
    reasons.push('choice question needs options');
  }
  if (question.answer.kind === 'expression' && !question.expectedExpression) {
    reasons.push('expression question needs an expected expression');
  }
  if (question.answer.kind === 'multi') {
    const max = question.choices?.length ?? 0;
    if (question.answer.indices.length === 0 || question.answer.indices.some((i) => i < 0 || i >= max)) {
      reasons.push('multi-select answer out of range');
    }
  }
  if (question.answer.kind === 'ordering') {
    const max = question.choices?.length ?? 0;
    if (question.answer.order.length !== max || new Set(question.answer.order).size !== max) {
      reasons.push('ordering answer is not a permutation of the items');
    }
  }
  if (question.answer.kind === 'matching') {
    if (question.answer.pairs.length < 2) reasons.push('matching needs at least two pairs');
    if (new Set(question.answer.pairs.map((p) => p.right)).size !== question.answer.pairs.length) {
      reasons.push('matching has duplicate right-hand values');
    }
  }
  if (reasons.length === 0) {
    // The strongest check: the canonical answer must actually validate.
    const result = validateAnswer(question, canonicalAnswer(question));
    if (!result.correct) {
      reasons.push(`canonical answer rejected (${result.message ?? 'no message'})`);
    }
  }
  return { ok: reasons.length === 0, reasons };
}
