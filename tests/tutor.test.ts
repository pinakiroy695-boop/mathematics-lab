import { describe, expect, it } from 'vitest';
import { Question } from '../src/types';
import { offlineTutor } from '../src/tutor/offlineTutor';
import { askTutor, tutorModeAvailable } from '../src/tutor/provider';
import { TutorContext } from '../src/tutor/types';

const question: Question = {
  id: 'tutor-1',
  moduleId: 'alg7',
  topicId: 'equations',
  topicTitle: 'Linear equations',
  difficulty: 'medium',
  type: 'numeric',
  prompt: 'Solve $4x - 7 = 21$.',
  answer: { kind: 'numeric', value: 7 },
  hints: ['Add 7 to both sides.', 'Divide both sides by 4.'],
  solution: [
    { title: 'Add 7', latex: '4x = 28' },
    { title: 'Divide by 4', latex: 'x = 7' },
  ],
  rule: 'Perform the same operation on both sides of an equation.',
  marks: 2,
};

const context: TutorContext = {
  classId: '7',
  moduleId: 'alg7',
  moduleName: 'Algebra',
  topicTitle: 'Linear equations',
  question,
  studentAnswer: '-7',
  result: { correct: false },
};

describe('offline mathematics tutor', () => {
  it('explains the question using verified data', async () => {
    const response = await offlineTutor.respond({ mode: 'explain', context });
    expect(response.source).toBe('offline');
    expect(response.sections[0].body).toContain('4x - 7 = 21');
    expect(response.sections.some((section) => section.body.includes('both sides'))).toBe(true);
  });

  it('gives one hint at a time without revealing the answer', async () => {
    const first = await offlineTutor.respond({ mode: 'hint', context, message: '1' });
    expect(first.title).toBe('Hint 1');
    expect(first.sections[0].body).toContain('Add 7');
    expect(first.sections.every((section) => !/\b7\b/.test(section.body) || section.body.includes('Add 7'))).toBe(true);

    const second = await offlineTutor.respond({ mode: 'hint', context: { ...context, hintLevel: 2 } });
    expect(second.sections[0].body).toContain('Divide');
  });

  it('shows the full verified solution with its final answer', async () => {
    const response = await offlineTutor.respond({ mode: 'steps', context });
    expect(response.sections.map((s) => s.heading)).toContain('Divide by 4');
    expect(response.sections[response.sections.length - 1]?.body).toContain('7');
  });

  it('classifies a sign error instead of saying only “incorrect”', async () => {
    const response = await offlineTutor.respond({ mode: 'mistake', context });
    const body = response.sections.map((s) => s.body).join(' ');
    expect(body).toMatch(/sign/i);
    expect(body).toContain('7');
  });

  it('checks typed working against the verified answer', async () => {
    const response = await offlineTutor.respond({
      mode: 'check',
      context,
      message: '4x - 7 = 21, so 4x = 28 and x = 7.',
    });
    expect(response.sections[1].body).toMatch(/final number matches/i);
  });

  it('offers a genuinely different structure for a similar question', async () => {
    const response = await offlineTutor.respond({ mode: 'similar', context });
    expect(response.sections[0].heading).toBe('New question');
    expect(response.sections[0].body.length).toBeGreaterThan(10);
  });

  it('falls back to the offline tutor when no AI proxy is configured', async () => {
    expect(tutorModeAvailable().online).toBe(false);
    const response = await askTutor({ mode: 'explain', context });
    expect(response.source).toBe('offline');
    expect(response.sections.length).toBeGreaterThan(0);
  });

  it('works without a question, using only topic context', async () => {
    const response = await offlineTutor.respond({
      mode: 'topic',
      context: { classId: '8', moduleId: 'rational', moduleName: 'Rational Numbers', topicTitle: 'Comparing rational numbers' },
    });
    expect(response.sections[0].body.length).toBeGreaterThan(10);
    expect(response.followUps.length).toBeGreaterThan(0);
  });
});
