import { AnswerSpec, Difficulty, Question, QuestionType, SolutionStep, Unit } from '../../../types';
import { frac } from '../../../mathematics/fractions';

export const marksFor = (difficulty: Difficulty): number =>
  difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;

export interface QuestionSeed {
  difficulty: Difficulty;
  type: QuestionType;
  prompt: string;
  display?: string;
  choices?: string[];
  answer: AnswerSpec;
  hints: string[];
  solution: SolutionStep[];
  rule?: string;
  unit?: Unit;
  expectedExpression?: string;
  requiredForm?: 'lowest-terms' | 'standard-form';
}

/** Fill in the identity fields; the generator registry adds module and topic. */
export function makeQuestion(seed: QuestionSeed): Question {
  return {
    id: 'generated',
    moduleId: 'ns',
    topicId: 'generated',
    topicTitle: 'Generated',
    difficulty: seed.difficulty,
    type: seed.type,
    prompt: seed.prompt,
    display: seed.display,
    choices: seed.choices,
    answer: seed.answer,
    hints: seed.hints,
    solution: seed.solution,
    rule: seed.rule,
    marks: marksFor(seed.difficulty),
    unit: seed.unit,
    expectedExpression: seed.expectedExpression,
    requiredForm: seed.requiredForm,
  };
}

export const num = (value: number, tolerance = 0.01) => ({ kind: 'numeric' as const, value, tolerance });
export const fracAnswer = (n: number, d = 1) => ({ kind: 'rational' as const, value: frac(n, d) });
