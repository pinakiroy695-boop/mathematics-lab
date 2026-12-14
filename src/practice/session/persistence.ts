import { AnswerValue, ClassId, PracticeConfig, Question } from '../../types';
import { QuestionEntry, SESSION_SCHEMA_VERSION, SessionState, createEntry, signatureFor } from './types';

export const SESSION_KEY_PREFIX = 'mathematics-lab:session';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function sessionKey(classId: ClassId): string {
  return `${SESSION_KEY_PREFIX}:${classId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAnswerValue(value: unknown): value is AnswerValue {
  if (typeof value === 'string') return true;
  if (Array.isArray(value)) return value.every((v) => typeof v === 'string');
  if (isRecord(value)) return Object.values(value).every((v) => typeof v === 'string');
  return false;
}

function sanitiseConfig(raw: unknown): PracticeConfig | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.mode !== 'string' || !Array.isArray(raw.modules)) return null;
  return {
    mode: raw.mode as PracticeConfig['mode'],
    modules: raw.modules.filter((m): m is PracticeConfig['modules'][number] => typeof m === 'string'),
    topics: Array.isArray(raw.topics) ? raw.topics.filter((t): t is string => typeof t === 'string') : [],
    difficulties: Array.isArray(raw.difficulties)
      ? raw.difficulties.filter((d): d is PracticeConfig['difficulties'][number] => d === 'easy' || d === 'medium' || d === 'hard')
      : ['medium'],
    types: Array.isArray(raw.types) ? raw.types.filter((t): t is PracticeConfig['types'][number] => typeof t === 'string') : [],
    count: typeof raw.count === 'number' ? Math.max(1, Math.min(50, raw.count)) : 10,
    timed: raw.timed === true,
    timeLimitSec: typeof raw.timeLimitSec === 'number' ? raw.timeLimitSec : undefined,
    feedback: raw.feedback === 'delayed' ? 'delayed' : 'immediate',
    allowRetry: raw.allowRetry === true,
    adaptive: raw.adaptive === true,
  };
}

function sanitiseQuestion(raw: unknown): Question | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.prompt !== 'string') return null;
  if (typeof raw.moduleId !== 'string' || typeof raw.topicId !== 'string') return null;
  if (!isRecord(raw.answer) || typeof raw.answer.kind !== 'string') return null;
  if (!Array.isArray(raw.hints) || !Array.isArray(raw.solution)) return null;
  if (typeof raw.marks !== 'number') return null;
  return raw as unknown as Question;
}

function sanitiseEntry(raw: unknown, question: Question): QuestionEntry {
  const base = createEntry(question.id);
  if (!isRecord(raw)) return base;
  const answer = isAnswerValue(raw.answer) ? (raw.answer as AnswerValue) : null;
  const status = ['unanswered', 'answering', 'ready', 'submitting', 'answered', 'error', 'skipped'].includes(String(raw.status))
    ? (raw.status as QuestionEntry['status'])
    : 'unanswered';
  return {
    ...base,
    answer,
    status: status === 'submitting' ? (answer ? 'ready' : 'unanswered') : status,
    result: isRecord(raw.result) && typeof raw.result.correct === 'boolean'
      ? (raw.result as unknown as QuestionEntry['result'])
      : null,
    hintsShown: typeof raw.hintsShown === 'number' ? Math.max(0, Math.min(50, raw.hintsShown)) : 0,
    solutionShown: raw.solutionShown === true,
    flagged: raw.flagged === true,
    visited: raw.visited === true,
    attempts: typeof raw.attempts === 'number' ? Math.max(0, raw.attempts) : 0,
    timeMs: typeof raw.timeMs === 'number' && raw.timeMs >= 0 ? raw.timeMs : 0,
    recorded: raw.recorded === true,
    earned: typeof raw.earned === 'number' && raw.earned >= 0 ? raw.earned : 0,
    error: typeof raw.error === 'string' ? raw.error : null,
  };
}

/** Read and validate a stored session. Never throws; corrupted data is discarded. */
export function loadSession(classId: ClassId, now = Date.now()): SessionState | null {
  try {
    const raw = window.localStorage.getItem(sessionKey(classId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (parsed.version !== SESSION_SCHEMA_VERSION) return null;
    if (parsed.status !== 'active') return null;
    if (typeof parsed.sessionId !== 'string' || typeof parsed.configSignature !== 'string') return null;
    if (typeof parsed.startedAt !== 'number' || now - parsed.startedAt > MAX_AGE_MS) {
      clearSession(classId);
      return null;
    }
    const config = sanitiseConfig(parsed.config);
    if (!config) return null;
    const questions = Array.isArray(parsed.questions)
      ? parsed.questions.map(sanitiseQuestion).filter((q): q is Question => q !== null)
      : [];
    if (questions.length === 0) return null;
    // Duplicate ids would make answers and progress ambiguous.
    const ids = new Set(questions.map((q) => q.id));
    if (ids.size !== questions.length) return null;

    const entries: Record<string, QuestionEntry> = {};
    questions.forEach((q, i) => {
      const stored = Array.isArray(parsed.questions) ? parsed.questions[i] : undefined;
      const rawEntry = isRecord(stored) && isRecord((stored as Record<string, unknown>).entry)
        ? (stored as Record<string, unknown>).entry
        : undefined;
      entries[q.id] = sanitiseEntry(rawEntry, q);
    });
    // Entries may also be stored separately by the saver.
    if (isRecord(parsed.entries)) {
      Object.keys(entries).forEach((id) => {
        entries[id] = sanitiseEntry((parsed.entries as Record<string, unknown>)[id], questions.find((q) => q.id === id)!);
      });
    }

    const deadlineAt = typeof parsed.deadlineAt === 'number' ? parsed.deadlineAt : null;
    return {
      version: SESSION_SCHEMA_VERSION,
      sessionId: parsed.sessionId,
      classId,
      config,
      configSignature: parsed.configSignature,
      questions,
      entries,
      index:
        typeof parsed.index === 'number'
          ? Math.max(0, Math.min(questions.length - 1, parsed.index))
          : 0,
      status: 'active',
      startedAt: parsed.startedAt,
      lastTickAt: now,
      deadlineAt,
      finishedAt: null,
      saveState: 'saved',
      saveError: null,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : null,
    };
  } catch {
    return null;
  }
}

export function saveSession(state: SessionState): { ok: boolean; error?: string } {
  if (state.status !== 'active' || state.questions.length === 0) return { ok: true };
  try {
    window.localStorage.setItem(
      sessionKey(state.classId),
      JSON.stringify({ ...state, saveState: 'saved', saveError: null }),
    );
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof DOMException && (error.name === 'QuotaExceededError' || error.code === 22)
        ? 'Browser storage is full, so this session cannot be autosaved. Your answers are still kept in this tab.'
        : 'This session could not be saved in this browser. Your answers are kept in this tab.';
    return { ok: false, error: message };
  }
}

/**
 * A stored session may only be restored into the practice screen that matches
 * its configuration. Without this guard, a refreshed mock paper would reappear
 * inside lesson practice (or a revision session) after the page reloaded.
 */
export function shouldRestoreSession(stored: SessionState | null, config: PracticeConfig): boolean {
  return Boolean(stored && stored.configSignature === signatureFor(config));
}

export function clearSession(classId: ClassId): void {
  try {
    window.localStorage.removeItem(sessionKey(classId));
  } catch {
    /* storage unavailable; nothing to clear */
  }
}

export function peekSession(classId: ClassId): { sessionId: string; signature: string; answered: number; total: number } | null {
  const state = loadSession(classId);
  if (!state) return null;
  return {
    sessionId: state.sessionId,
    signature: state.configSignature,
    answered: Object.values(state.entries).filter((e) => e.status === 'answered').length,
    total: state.questions.length,
  };
}
