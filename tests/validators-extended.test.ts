import { describe, expect, it } from 'vitest';
import { Question } from '../src/types';
import { checkCompleteness, parseNumeric, validateAnswer } from '../src/practice/validators';

const base: Question = {
  id: 'base',
  moduleId: 'ns',
  topicId: 'fractions',
  topicTitle: 'Fractions',
  difficulty: 'easy',
  type: 'fraction',
  prompt: 'Question',
  answer: { kind: 'numeric', value: 1 },
  hints: ['hint'],
  solution: [{ title: 'step' }],
  marks: 2,
};

describe('answer validation regressions', () => {
  it('compares values between bounds correctly for negative fractions', () => {
    const question: Question = {
      ...base,
      answer: { kind: 'between', low: { n: -1, d: 2 }, high: { n: -1, d: 3 } },
    };
    expect(validateAnswer(question, '-5/12').correct).toBe(true);
    expect(validateAnswer(question, '-0.4').correct).toBe(true);
    expect(validateAnswer(question, '-1/2').correct).toBe(false);
    expect(validateAnswer(question, '-1/3').correct).toBe(false);
    expect(validateAnswer(question, '1/12').correct).toBe(false);
  });

  it('does not extract a number from unrelated text', () => {
    expect(parseNumeric('12')).toBe(12);
    expect(parseNumeric('12 cm')).toBeNull();
    expect(parseNumeric('2x + 3')).toBeNull();
    expect(parseNumeric('-3/4')).toBe(-0.75);
    expect(validateAnswer({ ...base, answer: { kind: 'numeric', value: 12 } }, '12 cm').correct).toBe(false);
  });

  it('accepts the text or letter of a multiple-choice option', () => {
    const question: Question = {
      ...base, type: 'mcq', choices: ['x < 4', 'x > 4', 'x = 4'], answer: { kind: 'choice', index: 1 },
    };
    expect(validateAnswer(question, 'x > 4').correct).toBe(true);
    expect(validateAnswer(question, 'B').correct).toBe(true);
    expect(validateAnswer(question, '1').correct).toBe(false);
  });

  it('converts equivalent units only when configured', () => {
    const question: Question = {
      ...base, type: 'unit', unit: 'm',
      answer: { kind: 'unit', value: 1, unit: 'm', equivalentUnits: true },
    };
    expect(validateAnswer(question, '100 cm').correct).toBe(true);
    expect(validateAnswer(question, '1 m').correct).toBe(true);
    expect(validateAnswer(question, '1 cm²').correct).toBe(false);
    const strict: Question = { ...question, answer: { kind: 'unit', value: 1, unit: 'm' } };
    expect(validateAnswer(strict, '100 cm').correct).toBe(false);
  });
});

describe('new question types', () => {
  it('scores select-all partially and never rewards wrong selections', () => {
    const question: Question = {
      ...base, type: 'multiselect', choices: ['2', '4', '6', '8', '10'],
      answer: { kind: 'multi', indices: [0, 1, 2, 3], partial: true },
    };
    expect(validateAnswer(question, ['1', '2', '3', '4']).correct).toBe(true);
    const partial = validateAnswer(question, ['1', '2', '5']);
    expect(partial.correct).toBe(false);
    expect(partial.partiallyCorrect).toBe(true);
    expect(partial.score).toBe(1);
    expect(validateAnswer(question, []).correct).toBe(false);
  });

  it('scores matching pairs from a left-to-right record', () => {
    const question: Question = {
      ...base, type: 'matching',
      answer: {
        kind: 'matching', partial: true,
        pairs: [{ left: '1/2', right: '0.5' }, { left: '3/4', right: '0.75' }],
      },
    };
    expect(validateAnswer(question, { '1/2': '0.5', '3/4': '0.75' }).correct).toBe(true);
    const partial = validateAnswer(question, { '1/2': '0.5', '3/4': '0.5' });
    expect(partial.partiallyCorrect).toBe(true);
    expect(partial.score).toBe(1);
  });

  it('validates a complete ordering, not just the first item', () => {
    const question: Question = {
      ...base, type: 'ordering', choices: ['2', '-1', '0', '-5'],
      answer: { kind: 'ordering', order: [3, 1, 2, 0], partial: true },
    };
    expect(validateAnswer(question, ['-5', '-1', '0', '2']).correct).toBe(true);
    expect(validateAnswer(question, ['-1', '-5', '0', '2']).partiallyCorrect).toBe(true);
    expect(validateAnswer(question, ['-5', '-1', '0']).correct).toBe(false);
  });

  it('validates blanks and tables cell by cell with partial credit', () => {
    const blanks: Question = {
      ...base, type: 'fillblanks',
      answer: {
        kind: 'blanks', partial: true,
        blanks: [
          { id: 'a', label: 'Numerator', accepted: ['8'], mode: 'numeric' },
          { id: 'b', label: 'Quantity', accepted: ['12'], mode: 'numeric' },
        ],
      },
    };
    expect(validateAnswer(blanks, { a: '8', b: '12' }).correct).toBe(true);
    const partial = validateAnswer(blanks, { a: '8', b: '10' });
    expect(partial.partiallyCorrect).toBe(true);
    expect(partial.parts?.find((p) => p.id === 'b')?.correct).toBe(false);
    expect(checkCompleteness(blanks, { a: '8', b: '' }).ok).toBe(false);

    const table: Question = {
      ...base, type: 'table',
      answer: {
        kind: 'table',
        cells: [{ id: '0-1', label: '25% of 36', column: 'Value', row: 0, accepted: ['9'], mode: 'numeric' }],
      },
    };
    expect(validateAnswer(table, { '0-1': '9' }).correct).toBe(true);
  });

  it('validates number lines, sequences and estimation within tolerance', () => {
    const line: Question = { ...base, type: 'numberline', answer: { kind: 'numberline', value: -3, tolerance: 0.4 } };
    expect(validateAnswer(line, '-3').correct).toBe(true);
    expect(validateAnswer(line, '-2.5').correct).toBe(false);

    const sequence: Question = { ...base, type: 'sequence', answer: { kind: 'sequence', values: [5, 8] } };
    expect(validateAnswer(sequence, '5, 8').correct).toBe(true);
    expect(validateAnswer(sequence, '8, 5').correct).toBe(false);

    const estimate: Question = { ...base, type: 'estimation', answer: { kind: 'estimation', value: 10, low: 9, high: 11 } };
    expect(validateAnswer(estimate, '10').correct).toBe(true);
    expect(validateAnswer(estimate, '12').correct).toBe(false);
  });

  it('marks reasoning with a rubric and formative partial credit', () => {
    const question: Question = {
      ...base, type: 'reasoning',
      answer: {
        kind: 'reasoning', minWords: 12,
        rubric: [
          { theme: 'half turn', keywords: ['half turn'] },
          { theme: 'two right angles', keywords: ['right angle', '90'] },
        ],
      },
    };
    const full = validateAnswer(question, 'A straight line is a half turn, which is the same as two right angles of 90 degrees.');
    expect(full.correct).toBe(true);
    const partial = validateAnswer(question, 'It is a half turn of a full rotation so the total is flat.');
    expect(partial.partiallyCorrect).toBe(true);
    expect(partial.message).toMatch(/right angle/i);
  });
});

describe('completeness checks', () => {
  it('reports exactly which parts are missing', () => {
    const blanks: Question = {
      ...base, type: 'fillblanks',
      answer: {
        kind: 'blanks',
        blanks: [
          { id: 'a', label: 'First blank', accepted: ['1'] },
          { id: 'b', label: 'Second blank', accepted: ['2'] },
        ],
      },
    };
    const missing = checkCompleteness(blanks, { a: '1', b: '' });
    expect(missing.ok).toBe(false);
    expect(missing.message).toContain('Second blank');
  });

  it('rejects an unreadable expression without clearing it', () => {
    const question: Question = {
      ...base, type: 'expression', answer: { kind: 'expression' }, expectedExpression: '2x+7',
    };
    const check = checkCompleteness(question, '2x +');
    expect(check.ok).toBe(false);
    expect(check.message).toBeTruthy();
  });
});
