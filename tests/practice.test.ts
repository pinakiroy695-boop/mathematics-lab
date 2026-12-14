import { describe, expect, it } from 'vitest';
import { MODULES } from '../src/content/curriculum';
import { DIFFICULTIES, PracticeConfig, Question } from '../src/types';
import { generateForTopic, hasGenerator } from '../src/practice/generators';
import { buildPracticeSession, shuffleChoices } from '../src/practice/engine';
import { validateAnswer } from '../src/practice/validators';
import { canonicalAnswer } from '../src/practice/quality';
import { Rng } from '../src/mathematics/random';
import { parseFraction } from '../src/mathematics/fractions';

function correctInput(question: Question): string | string[] | Record<string, string> {
  return canonicalAnswer(question);
}

describe('question generators', () => {
  it('every topic generates valid questions at every difficulty', () => {
    MODULES.forEach((module) => {
      module.topics.forEach((topic) => {
        expect(hasGenerator(module.id, topic.id)).toBe(true);
        DIFFICULTIES.forEach((difficulty) => {
          for (let seed = 1; seed <= 12; seed++) {
            const question = generateForTopic(module.id, topic.id, difficulty, new Rng(seed * 97 + topic.id.length));
            expect(question, `${module.id}/${topic.id}/${difficulty}`).not.toBeNull();
            if (!question) continue;
            expect(question.prompt.length).toBeGreaterThan(5);
            expect(question.solution.length).toBeGreaterThan(0);
            expect(question.hints.length).toBeGreaterThan(0);
            expect(question.marks).toBeGreaterThan(0);
            expect(question.topicTitle.length).toBeGreaterThan(0);
            const check = validateAnswer(question, correctInput(question));
            expect(check.correct, `${module.id}/${topic.id}/${difficulty}: ${question.prompt} -> ${correctInput(question)}`).toBe(true);
          }
        });
      });
    });
  });
});

describe('answer validation', () => {
  const fractionQuestion: Question = {
    id: 'q1', moduleId: 'rational', topicId: 'add-sub', topicTitle: 'Addition',
    difficulty: 'easy', type: 'fraction', prompt: '1/2 + 1/4',
    answer: { kind: 'rational', value: { n: 3, d: 4 } },
    hints: ['common denominator'], solution: [{ title: 'add' }], marks: 1,
  };

  it('accepts equivalent fractions, decimals and mixed numbers', () => {
    expect(validateAnswer(fractionQuestion, '3/4').correct).toBe(true);
    expect(validateAnswer(fractionQuestion, '0.75').correct).toBe(true);
    expect(validateAnswer(fractionQuestion, '9/12').correct).toBe(true);
    expect(validateAnswer(fractionQuestion, ' 3 / 4 ').correct).toBe(true);
    expect(validateAnswer(fractionQuestion, '2/4').correct).toBe(false);
  });

  it('enforces lowest terms only when asked', () => {
    const strict: Question = { ...fractionQuestion, requiredForm: 'lowest-terms' };
    expect(validateAnswer(strict, '9/12').correct).toBe(false);
    expect(validateAnswer(strict, '3/4').correct).toBe(true);
  });

  it('rejects invalid input without throwing', () => {
    expect(validateAnswer(fractionQuestion, '').correct).toBe(false);
    expect(validateAnswer(fractionQuestion, 'abc').correct).toBe(false);
    expect(validateAnswer(fractionQuestion, '3/0').correct).toBe(false);
  });

  it('checks algebraic equivalence instead of text', () => {
    const algebra: Question = {
      ...fractionQuestion,
      type: 'expression',
      answer: { kind: 'expression' },
      expectedExpression: 'x^2 + 5x + 6',
    };
    expect(validateAnswer(algebra, 'x^2 + 5x + 6').correct).toBe(true);
    expect(validateAnswer(algebra, '(x+2)(x+3)').correct).toBe(true);
    expect(validateAnswer(algebra, 'x^2 + 5x + 7').correct).toBe(false);
    expect(validateAnswer(algebra, 'x^2 +').correct).toBe(false);
    expect(validateAnswer(algebra, 'Not an expression').correct).toBe(false);
  });

  it('requires units for unit answers', () => {
    const unit: Question = {
      ...fractionQuestion,
      type: 'unit',
      unit: 'cm²',
      answer: { kind: 'unit', value: 24, unit: 'cm²' },
    };
    expect(validateAnswer(unit, '24 cm²').correct).toBe(true);
    expect(validateAnswer(unit, '24 cm2').correct).toBe(true);
    expect(validateAnswer(unit, '24').correct).toBe(false);
    expect(validateAnswer(unit, '24 cm³').correct).toBe(false);
    expect(validateAnswer(unit, '26 cm²').correct).toBe(false);
  });

  it('accepts any number strictly between the bounds', () => {
    const between: Question = {
      ...fractionQuestion,
      answer: { kind: 'between', low: { n: 1, d: 3 }, high: { n: 1, d: 2 } },
    };
    expect(validateAnswer(between, '2/5').correct).toBe(true);
    expect(validateAnswer(between, '0.4').correct).toBe(true);
    expect(validateAnswer(between, '1/3').correct).toBe(false);
    expect(validateAnswer(between, '3/4').correct).toBe(false);
  });

  it('checks choice, boolean and numeric tolerance', () => {
    const choice: Question = { ...fractionQuestion, type: 'mcq', choices: ['<', '>', '='], answer: { kind: 'choice', index: 1 } };
    expect(validateAnswer(choice, '2').correct).toBe(true);
    expect(validateAnswer(choice, 'B').correct).toBe(true);
    expect(validateAnswer(choice, '1').correct).toBe(false);

    const bool: Question = { ...fractionQuestion, type: 'truefalse', answer: { kind: 'boolean', value: true } };
    expect(validateAnswer(bool, 'true').correct).toBe(true);
    expect(validateAnswer(bool, 'no').correct).toBe(false);

    const numeric: Question = { ...fractionQuestion, type: 'decimal', answer: { kind: 'numeric', value: 3.14, tolerance: 0.01 } };
    expect(validateAnswer(numeric, '3.145').correct).toBe(true);
    expect(validateAnswer(numeric, '3.2').correct).toBe(false);
  });
});

describe('practice engine', () => {
  const baseConfig: PracticeConfig = {
    mode: 'mixed',
    modules: MODULES.map((m) => m.id),
    topics: [],
    difficulties: ['easy', 'medium'],
    types: [],
    count: 12,
    timed: false,
  };

  it('builds the requested number of unique questions', () => {
    const session = buildPracticeSession(baseConfig, { seed: 12345 });
    expect(session.questions).toHaveLength(12);
    const ids = new Set(session.questions.map((q) => q.id));
    expect(ids.size).toBe(12);
    const prompts = new Set(session.questions.map((q) => q.prompt));
    expect(prompts.size).toBe(12);
  });

  it('is deterministic for a given seed', () => {
    const a = buildPracticeSession({ ...baseConfig, count: 5 }, { seed: 42 });
    const b = buildPracticeSession({ ...baseConfig, count: 5 }, { seed: 42 });
    expect(a.questions.map((q) => q.prompt)).toEqual(b.questions.map((q) => q.prompt));
  });

  it('respects topic and difficulty filters', () => {
    const session = buildPracticeSession(
      { ...baseConfig, topics: ['algebra:identities'], difficulties: ['hard'], count: 5 },
      { seed: 7 },
    );
    expect(session.questions.length).toBeGreaterThan(0);
    session.questions.forEach((q) => {
      expect(q.moduleId).toBe('algebra');
      expect(q.topicId).toBe('identities');
      expect(q.difficulty).toBe('hard');
    });
  });

  it('can rebuild a session from an incorrect pool', () => {
    const first = buildPracticeSession({ ...baseConfig, count: 4 }, { seed: 99 });
    const retry = buildPracticeSession({ ...baseConfig, mode: 'incorrect', count: 4 }, { seed: 100, pool: first.questions });
    expect(retry.questions).toHaveLength(4);
    expect(retry.questions[0].prompt).toBeTruthy();
  });

  it('keeps MCQ answers aligned when shuffling choices', () => {
    const question: Question = {
      id: 'q', moduleId: 'quadrilaterals', topicId: 'angle-sum', topicTitle: 'Angles',
      difficulty: 'easy', type: 'mcq', prompt: 'Pick', choices: ['a', 'b', 'c', 'd'],
      answer: { kind: 'choice', index: 2 }, hints: [], solution: [], marks: 1,
    };
    for (let seed = 1; seed < 30; seed++) {
      const shuffled = shuffleChoices(question, new Rng(seed));
      if (shuffled.answer.kind !== 'choice') throw new Error('wrong kind');
      expect(shuffled.choices?.[shuffled.answer.index]).toBe('c');
    }
  });
});

describe('fraction parsing boundary cases', () => {
  it('handles zero and negative zero', () => {
    expect(parseFraction('0')).toEqual({ n: 0, d: 1 });
    expect(parseFraction('-0')).toEqual({ n: 0, d: 1 });
    expect(parseFraction('-3/-6')).toEqual({ n: 1, d: 2 });
  });
});
