import {
  AnswerResult,
  AnswerValue,
  ClassId,
  PracticeConfig,
  Question,
} from '../../types';

export const SESSION_SCHEMA_VERSION = 1;

export type SubmissionStatus =
  | 'unanswered'
  | 'answering'
  | 'ready'
  | 'submitting'
  | 'answered'
  | 'error'
  | 'skipped';

export interface QuestionEntry {
  questionId: string;
  /** Draft or submitted answer; never cleared by navigation. */
  answer: AnswerValue | null;
  status: SubmissionStatus;
  result: AnswerResult | null;
  hintsShown: number;
  solutionShown: boolean;
  flagged: boolean;
  visited: boolean;
  attempts: number;
  /** Accumulated time on this question in milliseconds. */
  timeMs: number;
  /** Whether this submission has already been written to progress. */
  recorded: boolean;
  /** Marks awarded by the last validated submission. */
  earned: number;
  error?: string | null;
}

export interface SessionState {
  version: number;
  sessionId: string;
  classId: ClassId;
  config: PracticeConfig;
  /** Stable signature of the configuration this session was built for. */
  configSignature: string;
  questions: Question[];
  entries: Record<string, QuestionEntry>;
  index: number;
  status: 'active' | 'completed';
  startedAt: number;
  /** Last time the active question's clock was read, so time is never double-counted. */
  lastTickAt: number;
  /** Absolute deadline for timed sessions, so refresh cannot reset the clock. */
  deadlineAt: number | null;
  finishedAt: number | null;
  saveState: 'idle' | 'saving' | 'saved' | 'error';
  saveError: string | null;
  savedAt: number | null;
}

export type SessionAction =
  | { type: 'restore'; state: SessionState }
  | {
      type: 'start';
      sessionId: string;
      classId: ClassId;
      config: PracticeConfig;
      configSignature: string;
      questions: Question[];
      now: number;
    }
  | { type: 'answer'; questionId: string; value: AnswerValue; complete: boolean; now: number }
  | { type: 'begin-submit'; questionId: string; now: number }
  | { type: 'commit'; questionId: string; result: AnswerResult; earned: number; now: number }
  | { type: 'submit-error'; questionId: string; message: string }
  | { type: 'retry'; questionId: string }
  | { type: 'goto'; index: number; now: number }
  | { type: 'next'; now: number }
  | { type: 'previous'; now: number }
  | { type: 'hint'; questionId: string }
  | { type: 'solution'; questionId: string }
  | { type: 'flag'; questionId: string }
  | { type: 'skip'; questionId: string; now: number }
  | { type: 'add-time'; questionId: string; ms: number }
  | { type: 'save-state'; state: SessionState['saveState']; error?: string | null; now?: number }
  | { type: 'complete'; now: number }
  | { type: 'mark-all'; entries: Record<string, QuestionEntry>; now: number };

export function createEntry(questionId: string): QuestionEntry {
  return {
    questionId,
    answer: null,
    status: 'unanswered',
    result: null,
    hintsShown: 0,
    solutionShown: false,
    flagged: false,
    visited: false,
    attempts: 0,
    timeMs: 0,
    recorded: false,
    earned: 0,
    error: null,
  };
}

export function signatureFor(config: PracticeConfig): string {
  return [
    config.mode,
    config.modules.join(','),
    config.topics.join(','),
    config.difficulties.join(','),
    config.types.join(','),
    config.count,
    config.timed ? config.timeLimitSec ?? 0 : 'untimed',
    config.feedback ?? 'immediate',
  ].join('|');
}
