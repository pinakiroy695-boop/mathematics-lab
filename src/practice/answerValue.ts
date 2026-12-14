import { AnswerValue, Question } from '../types';

/** True when nothing has been entered for this question yet. */
export function isEmptyAnswer(value: AnswerValue | null | undefined): boolean {
  if (value == null) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0 || value.every((v) => !String(v).trim());
  return Object.values(value).every((v) => !String(v ?? '').trim());
}

/** Read a single string part from an answer value. */
export function partValue(value: AnswerValue | null | undefined, key: string): string {
  if (!value) return '';
  if (typeof value === 'string') return key === 'value' ? value : '';
  if (Array.isArray(value)) return value[Number(key)] ?? '';
  return value[key] ?? '';
}

/** Render any answer shape as compact text for review screens. */
export function answerToString(value: AnswerValue | null | undefined): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.join(', ');
  return Object.entries(value)
    .filter(([, v]) => String(v ?? '').trim())
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ');
}

/** An empty value of the right shape for a question. */
export function initialAnswerFor(question: Question): AnswerValue {
  switch (question.answer.kind) {
    case 'multi':
      return [];
    case 'ordering':
      return [...(question.choices ?? [])];
    case 'matching': {
      const out: Record<string, string> = {};
      question.answer.pairs.forEach((pair) => (out[pair.left] = ''));
      return out;
    }
    case 'blanks':
      return Object.fromEntries(question.answer.blanks.map((b) => [b.id, '']));
    case 'table':
      return Object.fromEntries(question.answer.cells.map((c) => [c.id, '']));
    default:
      return '';
  }
}
