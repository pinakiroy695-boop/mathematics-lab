import { SessionAction, SessionState, createEntry } from './types';

/** Mark the current question visited and accumulate its timing. */
function touch(state: SessionState, now: number): SessionState {
  const current = state.questions[state.index];
  if (!current) return state;
  const entry = state.entries[current.id];
  if (!entry) return state;
  const elapsed = Math.max(0, now - state.lastTickAt);
  return {
    ...state,
    lastTickAt: now,
    entries: {
      ...state.entries,
      [current.id]: { ...entry, visited: true, timeMs: entry.timeMs + elapsed },
    },
  };
}

/**
 * The single source of truth for a practice session. Every transition is
 * explicit; a wrong or duplicate transition returns the previous state rather
 * than destroying an answer.
 */
export function sessionReducer(state: SessionState | null, action: SessionAction): SessionState | null {
  switch (action.type) {
    case 'restore':
      return action.state;

    case 'start': {
      const questions = action.questions;
      const entries: SessionState['entries'] = {};
      questions.forEach((q) => (entries[q.id] = createEntry(q.id)));
      const first = questions[0];
      if (first) entries[first.id] = { ...entries[first.id], visited: true };
      return {
        version: state?.version ?? 1,
        sessionId: action.sessionId,
        classId: action.classId,
        config: action.config,
        configSignature: action.configSignature,
        questions,
        entries,
        index: 0,
        status: 'active',
        startedAt: action.now,
        lastTickAt: action.now,
        deadlineAt:
          action.config.timed && action.config.timeLimitSec
            ? action.now + action.config.timeLimitSec * 1000
            : null,
        finishedAt: null,
        saveState: 'idle',
        saveError: null,
        savedAt: null,
      };
    }

    case 'answer': {
      if (!state) return state;
      const entry = state.entries[action.questionId];
      if (!entry || entry.status === 'submitting') return state;
      // A submitted question keeps its submitted answer until an explicit retry.
      if (entry.status === 'answered') return state;
      return {
        ...state,
        entries: {
          ...state.entries,
          [action.questionId]: {
            ...entry,
            answer: action.value,
            status: action.complete ? 'ready' : 'answering',
            error: null,
            ...(entry.result ? { result: null } : {}),
          },
        },
      };
    }

    case 'begin-submit': {
      if (!state) return state;
      const entry = state.entries[action.questionId];
      if (!entry) return state;
      if (entry.status === 'submitting' || entry.status === 'answered') return state;
      return {
        ...state,
        entries: {
          ...state.entries,
          [action.questionId]: { ...entry, status: 'submitting', error: null },
        },
      };
    }

    case 'commit': {
      if (!state) return state;
      const entry = state.entries[action.questionId];
      if (!entry) return state;
      if (entry.status === 'answered') return state;
      return {
        ...state,
        entries: {
          ...state.entries,
          [action.questionId]: {
            ...entry,
            status: 'answered',
            result: action.result,
            attempts: entry.attempts + 1,
            earned: action.earned,
            recorded: true,
            error: null,
          },
        },
      };
    }

    case 'submit-error': {
      if (!state) return state;
      const entry = state.entries[action.questionId];
      if (!entry) return state;
      return {
        ...state,
        entries: {
          ...state.entries,
          [action.questionId]: {
            ...entry,
            status: entry.answer ? 'ready' : 'unanswered',
            error: action.message,
          },
        },
      };
    }

    case 'retry': {
      if (!state || !state.config.allowRetry) return state;
      const entry = state.entries[action.questionId];
      if (!entry || entry.status !== 'answered') return state;
      return {
        ...state,
        entries: {
          ...state.entries,
          [action.questionId]: { ...entry, status: 'ready', result: null },
        },
      };
    }

    case 'goto':
    case 'next':
    case 'previous': {
      if (!state) return state;
      const target =
        action.type === 'goto'
          ? action.index
          : action.type === 'next'
            ? state.index + 1
            : state.index - 1;
      if (target < 0 || target >= state.questions.length) return state;
      const moved = touch(state, action.now);
      const next = moved.questions[target];
      const entry = moved.entries[next.id];
      return {
        ...moved,
        index: target,
        entries: {
          ...moved.entries,
          [next.id]: { ...entry, visited: true },
        },
      };
    }

    case 'hint': {
      if (!state) return state;
      const entry = state.entries[action.questionId];
      if (!entry) return state;
      const question = state.questions.find((q) => q.id === action.questionId);
      if (!question) return state;
      return {
        ...state,
        entries: {
          ...state.entries,
          [action.questionId]: {
            ...entry,
            hintsShown: Math.min(question.hints.length, entry.hintsShown + 1),
          },
        },
      };
    }

    case 'solution': {
      if (!state) return state;
      const entry = state.entries[action.questionId];
      if (!entry) return state;
      return {
        ...state,
        entries: {
          ...state.entries,
          [action.questionId]: { ...entry, solutionShown: !entry.solutionShown },
        },
      };
    }

    case 'flag': {
      if (!state) return state;
      const entry = state.entries[action.questionId];
      if (!entry) return state;
      return {
        ...state,
        entries: {
          ...state.entries,
          [action.questionId]: { ...entry, flagged: !entry.flagged },
        },
      };
    }

    case 'skip': {
      if (!state) return state;
      const entry = state.entries[action.questionId];
      if (!entry || entry.status === 'answered') return state;
      return {
        ...state,
        entries: {
          ...state.entries,
          [action.questionId]: { ...entry, status: 'skipped', visited: true },
        },
      };
    }

    case 'add-time': {
      if (!state) return state;
      const entry = state.entries[action.questionId];
      if (!entry) return state;
      return {
        ...state,
        entries: {
          ...state.entries,
          [action.questionId]: { ...entry, timeMs: entry.timeMs + Math.max(0, action.ms) },
        },
      };
    }

    case 'save-state': {
      if (!state) return state;
      return {
        ...state,
        saveState: action.state,
        saveError: action.error ?? (action.state === 'saved' ? null : state.saveError),
        savedAt: action.state === 'saved' ? action.now ?? Date.now() : state.savedAt,
      };
    }

    case 'complete': {
      if (!state || state.status === 'completed') return state;
      const final = touch(state, action.now);
      return { ...final, status: 'completed', finishedAt: action.now };
    }

    case 'mark-all': {
      if (!state || state.status === 'completed') return state;
      const final = touch(state, action.now);
      return {
        ...final,
        entries: action.entries,
        status: 'completed',
        finishedAt: action.now,
      };
    }

    default:
      return state;
  }
}
