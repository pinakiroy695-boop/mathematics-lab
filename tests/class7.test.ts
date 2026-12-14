import { beforeEach, describe, expect, it } from 'vitest';
import {
  CLASS7_MODULES,
  CLASS7_OPTIONAL_TOPIC_KEYS,
} from '../src/classes/class7/curriculum';
import { CLASS7_GENERATORS, CLASS7_GENERATOR_TOPIC_COUNT } from '../src/classes/class7/questions';
import { allOptionalTopicKeys, filterTopics } from '../src/classes/registry';
import { CLASS7_LAB_TOPICS, CLASS7_LESSONS } from '../src/classes/class7/lessons';
import { generateForTopic } from '../src/practice/generators';
import { validateAnswer } from '../src/practice/validators';
import { hashSeed, Rng } from '../src/mathematics/random';
import { buildExamPaper, ExamSection } from '../src/classes/exam';
import { add, div, eq, frac, gcd, lcm, mul, sub } from '../src/mathematics/fractions';
import { regularInteriorAngle } from '../src/mathematics/geometry';
import {
  CLASS7_STORAGE_KEY,
  exportFilename,
  loadAppData,
  saveAppData,
  STORAGE_KEY,
  storageKeyFor,
} from '../src/progress/storage';
import { AppData, AttemptRecord, Difficulty, Question } from '../src/types';
import { canonicalAnswer } from '../src/practice/quality';

function rawAnswer(question: Question): string | string[] | Record<string, string> {
  return canonicalAnswer(question);
}

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

describe('Class 7 curriculum', () => {
  it('defines six modules and twenty-nine topics', () => {
    expect(CLASS7_MODULES).toHaveLength(6);
    expect(CLASS7_MODULES.every((m) => m.classId === '7')).toBe(true);
    const topics = CLASS7_MODULES.flatMap((m) => m.topics);
    expect(topics).toHaveLength(29);
    expect(CLASS7_OPTIONAL_TOPIC_KEYS).toHaveLength(3);
    expect(allOptionalTopicKeys('7')).toEqual(expect.arrayContaining(['geo7:polygons', 'geo7:circles', 'men7:volume-surface']));
  });

  it('filters optional topics without touching core topics', () => {
    const coreOnly = filterTopics(CLASS7_MODULES, []);
    expect(coreOnly.flatMap((m) => m.topics)).toHaveLength(26);
    expect(coreOnly.flatMap((m) => m.topics).some((t) => t.optional)).toBe(false);

    const all = filterTopics(CLASS7_MODULES, CLASS7_OPTIONAL_TOPIC_KEYS);
    expect(all.flatMap((m) => m.topics)).toHaveLength(29);
  });

  it('gives every topic a focus, lesson sections and an interactive lab', () => {
    CLASS7_MODULES.forEach((module) => {
      const lesson = CLASS7_LESSONS[module.id];
      expect(lesson, `${module.id} has no lesson`).toBeTruthy();
      module.topics.forEach((topic) => {
        expect(lesson?.focus[topic.id], `${module.id}:${topic.id} has no focus`).toBeTruthy();
        expect(lesson?.topicSections?.[topic.id]?.length ?? 0).toBeGreaterThanOrEqual(3);
        expect(CLASS7_LAB_TOPICS[module.id]).toContain(topic.id);
      });
    });
  });

  it('has a generator for every core topic', () => {
    const coreTopics = CLASS7_MODULES.flatMap((module) =>
      module.topics.filter((topic) => !topic.optional).map((topic) => `${module.id}:${topic.id}`),
    );
    const generated = Object.entries(CLASS7_GENERATORS).flatMap(([moduleId, topics]) =>
      Object.keys(topics).map((topicId) => `${moduleId}:${topicId}`),
    );
    coreTopics.forEach((key) => expect(generated).toContain(key));
    expect(CLASS7_GENERATOR_TOPIC_COUNT).toBeGreaterThanOrEqual(26);
  });
});

describe('Class 7 question generators', () => {
  it('produces valid, solvable questions for every generated topic', () => {
    Object.entries(CLASS7_GENERATORS).forEach(([moduleId, topics]) => {
      Object.keys(topics).forEach((topicId) => {
        DIFFICULTIES.forEach((difficulty) => {
          for (let i = 0; i < 4; i++) {
            const question = generateForTopic(
              moduleId as Question['moduleId'],
              topicId,
              difficulty,
              new Rng(hashSeed(`check:${moduleId}:${topicId}:${difficulty}:${i}`)),
            );
            expect(question, `${moduleId}:${topicId} produced no question`).not.toBeNull();
            if (!question) continue;
            expect(question.prompt.trim().length).toBeGreaterThan(0);
            expect(question.solution.length).toBeGreaterThan(0);
            expect(question.hints.length).toBeGreaterThan(0);
            expect(question.marks).toBeGreaterThan(0);
            if (question.answer.kind === 'choice') {
              expect(question.choices?.length).toBeGreaterThan(1);
              expect(question.answer.index).toBeGreaterThanOrEqual(0);
              expect(question.answer.index).toBeLessThan(question.choices?.length ?? 0);
            }
            const result = validateAnswer(question, rawAnswer(question));
            expect(result.correct, `${moduleId}:${topicId} (${difficulty}) marked its own answer wrong`).toBe(true);
          }
        });
      });
    });
  });

  it('is deterministic for a fixed seed', () => {
    const a = generateForTopic('ns', 'integers', 'medium', new Rng(12345));
    const b = generateForTopic('ns', 'integers', 'medium', new Rng(12345));
    expect(a?.prompt).toBe(b?.prompt);
    expect(a?.solution).toEqual(b?.solution);
  });

  it('rejects a wrong numeric answer', () => {
    const question = generateForTopic('cm', 'percentage', 'easy', new Rng(hashSeed('wrong-answer')));
    expect(question).not.toBeNull();
    if (!question || question.answer.kind !== 'numeric') return;
    const wrong = validateAnswer(question, String(question.answer.value + 1));
    expect(wrong.correct).toBe(false);
  });
});

describe('Class 7 mathematics utilities', () => {
  it('computes gcd and lcm', () => {
    expect(gcd(48, 18)).toBe(6);
    expect(lcm(4, 6)).toBe(12);
    expect(lcm(3, 5)).toBe(15);
  });

  it('does exact fraction arithmetic', () => {
    expect(eq(add(frac(1, 2), frac(1, 3)), frac(5, 6))).toBe(true);
    expect(eq(sub(frac(3, 4), frac(1, 2)), frac(1, 4))).toBe(true);
    expect(eq(mul(frac(2, 3), frac(9, 4)), frac(3, 2))).toBe(true);
    expect(eq(div(frac(5, 6), frac(10, 3)), frac(1, 4))).toBe(true);
  });

  it('computes regular polygon angles', () => {
    expect(regularInteriorAngle(8)).toBe(135);
    expect(regularInteriorAngle(5)).toBe(108);
  });
});

describe('Class 7 exam builder', () => {
  const sections: ExamSection[] = [
    { id: 'A', label: 'Section A', difficulty: 'easy', count: 4, marks: 1 },
    { id: 'B', label: 'Section B', difficulty: 'medium', count: 3, marks: 2 },
    { id: 'C', label: 'Section C', difficulty: 'hard', count: 2, marks: 3 },
  ];

  it('builds the requested sections with the right marks', () => {
    const paper = buildExamPaper(CLASS7_MODULES, sections, { seed: 424242 });
    expect(paper.questions).toHaveLength(9);
    expect(paper.questions.filter((q) => q.marks === 1)).toHaveLength(4);
    expect(paper.questions.filter((q) => q.marks === 2)).toHaveLength(3);
    expect(paper.questions.filter((q) => q.marks === 3)).toHaveLength(2);
    const prompts = new Set(paper.questions.map((q) => q.prompt));
    expect(prompts.size).toBe(paper.questions.length);
    paper.questions.forEach((question) => {
      expect(validateAnswer(question, rawAnswer(question)).correct).toBe(true);
      expect(paper.sectionFor[question.id]).toBeTruthy();
    });
  });

  it('restricts a topic test to that topic', () => {
    const paper = buildExamPaper([CLASS7_MODULES[0]], [{ id: 'A', label: 'A', difficulty: 'easy', count: 3, marks: 1 }], {
      topics: ['ns:integers'],
      seed: 7,
    });
    expect(paper.questions.length).toBe(3);
    expect(paper.questions.every((q) => q.moduleId === 'ns' && q.topicId === 'integers')).toBe(true);
  });
});

function attempt(id: string): AttemptRecord {
  return {
    id,
    sessionId: 's',
    questionId: id,
    moduleId: 'rational',
    topicId: 'add-sub',
    topicTitle: 'Addition and subtraction',
    difficulty: 'easy',
    type: 'fraction',
    correct: true,
    marks: 1,
    timeMs: 3000,
    at: new Date().toISOString(),
  };
}

describe('per-class progress storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('uses a separate key for each class', () => {
    expect(storageKeyFor('7')).toBe(CLASS7_STORAGE_KEY);
    expect(storageKeyFor('8')).toBe(STORAGE_KEY);
    expect(exportFilename('7')).not.toBe(exportFilename('8'));
  });

  it('never mixes Class 7 and Class 8 attempts', () => {
    const class8: AppData = { ...loadAppData('8'), attempts: [attempt('c8')] };
    const class7: AppData = { ...loadAppData('7'), attempts: [attempt('c7-1'), attempt('c7-2')] };
    expect(saveAppData(class8, '8').ok).toBe(true);
    expect(saveAppData(class7, '7').ok).toBe(true);

    expect(loadAppData('8').attempts.map((a) => a.id)).toEqual(['c8']);
    expect(loadAppData('7').attempts.map((a) => a.id)).toEqual(['c7-1', 'c7-2']);
    expect(loadAppData('7').classId).toBe('7');
    expect(loadAppData('8').classId).toBe('8');
  });
});
