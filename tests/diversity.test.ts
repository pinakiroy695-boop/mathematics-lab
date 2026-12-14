import { describe, expect, it } from 'vitest';
import { buildPracticeSession, questionBankSummary } from '../src/practice/engine';
import { CURATED_QUESTIONS } from '../src/practice/curated';
import { validateQuestionQuality } from '../src/practice/quality';
import { structuralSignature } from '../src/practice/diversity';
import { PracticeConfig, Question } from '../src/types';
import { CLASS7_MODULES } from '../src/classes/class7/curriculum';
import { MODULES } from '../src/content/curriculum';

const config: PracticeConfig = {
  mode: 'mixed',
  modules: [...MODULES, ...CLASS7_MODULES].map((m) => m.id),
  topics: [],
  difficulties: ['easy', 'medium', 'hard'],
  types: [],
  count: 20,
  timed: false,
  feedback: 'immediate',
};

describe('curated question bank', () => {
  it('every curated question passes the quality gate', () => {
    const failures = CURATED_QUESTIONS
      .map((question) => ({ question, report: validateQuestionQuality(question) }))
      .filter(({ report }) => !report.ok);
    expect(
      failures.map(({ question, report }) => `${question.moduleId}/${question.topicId}: ${report.reasons.join(', ')}`),
    ).toEqual([]);
  });

  it('uses unique template ids so similarity detection can work', () => {
    const templates = CURATED_QUESTIONS.map((q) => q.templateId);
    expect(new Set(templates).size).toBe(templates.length);
    CURATED_QUESTIONS.forEach((question) => expect(question.templateId).toBeTruthy());
  });

  it('covers a wide set of question formats', () => {
    const types = new Set(CURATED_QUESTIONS.map((q) => q.type));
    [
      'mcq', 'truefalse', 'numeric', 'fraction', 'unit', 'expression', 'multiselect',
      'matching', 'ordering', 'fillblanks', 'table', 'numberline', 'sequence',
      'estimation', 'error', 'reasoning', 'conversion',
    ].forEach((type) => expect(types.has(type as Question['type']), type).toBe(true));
    expect(questionBankSummary().curated).toBeGreaterThan(40);
  });
});

describe('session diversity', () => {
  it('does not repeat the same structure when alternatives exist', () => {
    const session = buildPracticeSession({ ...config, count: 20 }, { seed: 2026 });
    expect(session.questions).toHaveLength(20);
    const signatures = session.questions.map(structuralSignature);
    expect(new Set(signatures).size).toBeGreaterThanOrEqual(16);
  });

  it('spreads questions across modules rather than filling from one', () => {
    const session = buildPracticeSession({ ...config, count: 18 }, { seed: 77 });
    const modules = new Set(session.questions.map((q) => q.moduleId));
    expect(modules.size).toBeGreaterThan(5);
  });

  it('produces different content for different seeds and identical content for the same seed', () => {
    const a = buildPracticeSession({ ...config, count: 8 }, { seed: 11 });
    const b = buildPracticeSession({ ...config, count: 8 }, { seed: 11 });
    const c = buildPracticeSession({ ...config, count: 8 }, { seed: 12 });
    expect(a.questions.map((q) => q.prompt)).toEqual(b.questions.map((q) => q.prompt));
    expect(a.questions.map((q) => q.prompt)).not.toEqual(c.questions.map((q) => q.prompt));
  });

  it('applies adaptive difficulty from recorded topic accuracy', () => {
    const session = buildPracticeSession(
      { ...config, count: 6, adaptive: true, topics: ['ns:integers'], modules: ['ns'] },
      { seed: 5, difficultyForTopic: { 'ns:integers': 'hard' } },
    );
    expect(session.questions.length).toBeGreaterThan(0);
    expect(session.questions.every((q) => q.difficulty === 'hard')).toBe(true);
  });
});

describe('quality gate', () => {
  const broken: Question = {
    id: '',
    moduleId: 'ns',
    topicId: 'integers',
    topicTitle: '',
    difficulty: 'easy',
    type: 'mcq',
    prompt: 'Too short',
    choices: ['one'],
    answer: { kind: 'choice', index: 3 },
    hints: [],
    solution: [],
    marks: 0,
  };

  it('rejects incomplete questions before they reach a student', () => {
    const report = validateQuestionQuality(broken);
    expect(report.ok).toBe(false);
    expect(report.reasons.length).toBeGreaterThan(2);
  });

  it('rejects an answer that the validator will not accept', () => {
    const report = validateQuestionQuality({
      ...broken,
      id: 'bad-answer',
      prompt: 'What is the value of the expression when x equals 4?',
      answer: { kind: 'choice', index: 1 },
      hints: ['hint'],
      solution: [{ title: 'step' }],
      marks: 1,
      // Corrupt the answer so the canonical option is out of range.
      choices: ['1'],
    });
    expect(report.ok).toBe(false);
  });
});
