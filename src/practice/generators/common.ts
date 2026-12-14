import { AnswerSpec, Difficulty, Question, QuestionType, SolutionStep, Unit } from '../../types';

export const marksFor = (difficulty: Difficulty): number =>
  difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;

export interface BuildArgs {
  moduleId: Question['moduleId'];
  topicId: string;
  difficulty: Difficulty;
  type: QuestionType;
  prompt: string;
  display?: string;
  choices?: string[];
  unit?: Unit;
  answer: AnswerSpec;
  expectedExpression?: string;
  hints: string[];
  solution: SolutionStep[];
  rule?: string;
  marks?: number;
  requiredForm?: Question['requiredForm'];
}

export function makeQuestion(args: BuildArgs): Question {
  return {
    id: 'pending',
    topicTitle: '',
    marks: args.marks ?? marksFor(args.difficulty),
    ...args,
  };
}

/** Format a number for display without floating-point noise. */
export const num = (x: number, digits = 2): string => {
  const rounded = Number(x.toFixed(digits));
  return String(rounded);
};

export const sign = (x: number): string => (x < 0 ? '-' : '+');
