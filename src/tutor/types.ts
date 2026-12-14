import { AnswerResult, ClassId, Question } from '../types';

export type TutorMode =
  | 'explain'
  | 'hint'
  | 'steps'
  | 'mistake'
  | 'method'
  | 'similar'
  | 'topic'
  | 'check'
  | 'why';

export interface TutorContext {
  classId: ClassId;
  moduleId?: string;
  moduleName?: string;
  topicTitle?: string;
  question?: Question;
  studentAnswer?: string;
  result?: AnswerResult | null;
  hintLevel?: number;
  /** Work typed by the student in the tutor's "check my work" box. */
  working?: string;
}

export interface TutorSection {
  heading: string;
  body: string;
  latex?: string;
}

export interface TutorResponse {
  mode: TutorMode;
  title: string;
  sections: TutorSection[];
  followUps: string[];
  source: 'offline' | 'ai';
}

export interface TutorRequest {
  mode: TutorMode;
  context: TutorContext;
  message?: string;
}

export interface TutorProvider {
  readonly name: string;
  available(): boolean;
  respond(request: TutorRequest): Promise<TutorResponse>;
}

export const TUTOR_MODE_LABELS: Record<TutorMode, string> = {
  explain: 'Explain this',
  hint: 'Give me a hint',
  steps: 'Show me step by step',
  mistake: 'Explain my mistake',
  method: 'Another method',
  similar: 'A similar question',
  topic: 'Teach me this topic',
  check: 'Check my work',
  why: 'Why does this rule work?',
};
