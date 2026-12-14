import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  AnswerResult,
  AnswerValue,
  ClassId,
  PracticeConfig,
  Question,
  SessionSummary,
} from '../../types';
import { buildPracticeSession, SessionBuildOptions } from '../engine';
import { checkCompleteness, validateAnswer } from '../validators';
import { isEmptyAnswer } from '../answerValue';
import { clearSession, loadSession, saveSession, shouldRestoreSession } from './persistence';
import { sessionReducer } from './reducer';
import { QuestionEntry, SessionState, signatureFor } from './types';
import { logEvent } from '../telemetry';

export interface SubmitOutcome {
  question: Question;
  result: AnswerResult;
  entry: QuestionEntry;
  sessionId: string;
}

interface Options {
  classId: ClassId;
  config: PracticeConfig;
  pool?: Question[];
  autoStart?: boolean;
  /** Extra generation constraints (weak topics, challenge level). */
  buildOptions?: SessionBuildOptions;
  /** Pre-built questions (examination papers). Ignored when resuming a saved session. */
  buildQuestions?: (config: PracticeConfig) => Question[];
  onAttempt?: (outcome: SubmitOutcome) => void;
  onComplete?: (summary: SessionSummary) => void;
}

let sessionCounter = 0;

function newSessionId(): string {
  sessionCounter += 1;
  return `s${Date.now().toString(36)}-${sessionCounter}`;
}

export function summarise(state: SessionState): SessionSummary {
  const entries = state.questions.map((q) => state.entries[q.id]);
  // A blank paper submission marks every entry answered without an attempt, so
  // count by status: otherwise a fully submitted paper reports "0 of 0 correct".
  const answeredEntries = entries.filter((e) => e.status === 'answered' || e.status === 'skipped');
  const totalMarks = state.questions.reduce((sum, q) => sum + q.marks, 0);
  const earnedMarks = entries.reduce((sum, e) => sum + (e.status === 'answered' ? e.earned : 0), 0);
  const endedAt = state.finishedAt ?? Date.now();
  return {
    id: state.sessionId,
    startedAt: new Date(state.startedAt).toISOString(),
    endedAt: new Date(endedAt).toISOString(),
    mode: state.config.mode,
    modules: [...new Set(state.questions.map((q) => q.moduleId))],
    topics: [...new Set(state.questions.map((q) => `${q.moduleId}:${q.topicId}`))],
    questionCount: state.questions.length,
    answered: answeredEntries.length,
    correct: entries.filter((e) => e.status === 'answered' && e.result?.correct).length,
    totalMarks,
    earnedMarks,
    durationMs: Math.max(0, endedAt - state.startedAt),
    timed: state.config.timed,
    timeLimitSec: state.config.timeLimitSec,
  };
}

/**
 * The single owner of a question session. Components read from it and send
 * intents; no component keeps a second copy of the current answer.
 */
export function usePracticeSession({
  classId,
  config,
  pool,
  autoStart = false,
  buildOptions,
  buildQuestions,
  onAttempt,
  onComplete,
}: Options) {
  const [state, dispatch] = useReducer(sessionReducer, null);
  const [notice, setNotice] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [restored, setRestored] = useState(false);

  const stateRef = useRef<SessionState | null>(null);
  stateRef.current = state;
  const configRef = useRef(config);
  configRef.current = config;
  const poolRef = useRef(pool);
  poolRef.current = pool;
  const buildRef = useRef(buildOptions);
  buildRef.current = buildOptions;
  const buildQuestionsRef = useRef(buildQuestions);
  buildQuestionsRef.current = buildQuestions;
  const onAttemptRef = useRef(onAttempt);
  onAttemptRef.current = onAttempt;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const initialisedRef = useRef(false);
  const lockedRef = useRef<Set<string>>(new Set());
  const recordedQuestionsRef = useRef<Set<string>>(new Set());
  const finishingRef = useRef(false);
  const savedSignatureRef = useRef<string>('');
  const lastTickRef = useRef(Date.now());
  const summaryRef = useRef<SessionSummary | null>(null);

  const start = useCallback(
    (override?: Partial<PracticeConfig>, poolOverride?: Question[]) => {
      const active: PracticeConfig = { ...configRef.current, ...override };
      const seed = Math.floor(Math.random() * 2 ** 31);
      const preset = buildQuestionsRef.current?.(active);
      const built = preset?.length
        ? { questions: preset.map((question, i) => ({ ...question, id: `q${i}` })), seed, replaced: 0 }
        : buildPracticeSession(active, {
            seed,
            pool: poolOverride ?? poolRef.current,
            ...buildRef.current,
          });
      if (built.questions.length === 0) {
        setNotice('No questions match this selection. Widen the modules, difficulty or question types and try again.');
        return false;
      }
      lockedRef.current = new Set();
      recordedQuestionsRef.current = new Set();
      finishingRef.current = false;
      savedSignatureRef.current = '';
      lastTickRef.current = Date.now();
      summaryRef.current = null;
      setSummary(null);
      setRestored(false);
      setNotice(null);
      dispatch({
        type: 'start',
        sessionId: newSessionId(),
        classId,
        config: active,
        configSignature: signatureFor(active),
        questions: built.questions,
        now: Date.now(),
      });
      logEvent({ event: 'session_started', sessionId: String(seed), detail: `${built.questions.length} questions` });
      return true;
    },
    [classId],
  );

  const resume = useCallback(
    (stored: SessionState) => {
      lockedRef.current = new Set(
        Object.values(stored.entries)
          .filter((e) => e.status === 'answered')
          .map((e) => e.questionId),
      );
      recordedQuestionsRef.current = new Set(
        Object.values(stored.entries)
          .filter((e) => e.recorded)
          .map((e) => e.questionId),
      );
      finishingRef.current = false;
      savedSignatureRef.current = '';
      lastTickRef.current = Date.now();
      setRestored(true);
      setSummary(null);
      dispatch({ type: 'restore', state: stored });
    },
    [],
  );

  // Restore an interrupted session (or start one) exactly once per class.
  useEffect(() => {
    initialisedRef.current = false;
  }, [classId]);

  useEffect(() => {
    if (initialisedRef.current) return;
    initialisedRef.current = true;
    const stored = loadSession(classId);
    if (shouldRestoreSession(stored, configRef.current) && stored) {
      resume(stored);
      setNotice(
        `Restored your unfinished session (${Object.values(stored.entries).filter((e) => e.status === 'answered').length} of ${stored.questions.length} answered).`,
      );
      return;
    }
    if (autoStart) start();
    // The session is intentionally built from the mount-time configuration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId]);

  // Clock: drives the countdown and accumulates per-question time.
  useEffect(() => {
    if (state?.status !== 'active') return;
    const timer = window.setInterval(() => {
      const stamp = Date.now();
      setNow(stamp);
      const elapsed = stamp - lastTickRef.current;
      lastTickRef.current = stamp;
      const current = stateRef.current?.questions[stateRef.current.index];
      if (current && elapsed > 0) {
        dispatch({ type: 'add-time', questionId: current.id, ms: elapsed });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [state?.status, state?.sessionId]);

  // Autosave with a short debounce. The signature guard prevents save loops.
  useEffect(() => {
    if (!state || state.status !== 'active' || state.questions.length === 0) return;
    const payload = {
      index: state.index,
      entries: state.entries,
      status: state.status,
      deadlineAt: state.deadlineAt,
    };
    const signature = JSON.stringify(payload);
    if (signature === savedSignatureRef.current) return;
    savedSignatureRef.current = signature;
    dispatch({ type: 'save-state', state: 'saving' });
    const timer = window.setTimeout(() => {
      const live = stateRef.current;
      if (!live) return;
      const result = saveSession(live);
      dispatch({
        type: 'save-state',
        state: result.ok ? 'saved' : 'error',
        error: result.error ?? null,
        now: Date.now(),
      });
    }, 250);
    return () => window.clearTimeout(timer);
    // saveState is deliberately excluded: it is a result, not an input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.index, state?.entries, state?.status, state?.sessionId]);

  /** Mark every answer at once for delayed-feedback papers (mock examinations). */
  const markAll = useCallback(() => {
    const live = stateRef.current;
    if (!live || live.status !== 'active' || finishingRef.current) return;
    finishingRef.current = true;
    const now = Date.now();
    const entries: Record<string, QuestionEntry> = { ...live.entries };
    live.questions.forEach((question) => {
      const entry = entries[question.id];
      if (!entry || entry.status === 'answered') return;
      if (isEmptyAnswer(entry.answer)) {
        entries[question.id] = {
          ...entry,
          status: 'answered',
          result: { correct: false, message: 'Not answered. No marks are awarded for a blank answer.' },
          earned: 0,
        };
        return;
      }
      let result: AnswerResult;
      try {
        result = validateAnswer(question, entry.answer ?? '');
      } catch {
        result = { correct: false, message: 'This answer could not be checked.' };
      }
      const earned = result.score != null
        ? Math.min(question.marks, result.maxScore ? (result.score / result.maxScore) * question.marks : result.score)
        : result.correct ? question.marks : 0;
      const updated: QuestionEntry = {
        ...entry,
        status: 'answered',
        result,
        attempts: entry.attempts + 1,
        earned: Math.round(earned * 100) / 100,
        recorded: true,
      };
      entries[question.id] = updated;
      if (!recordedQuestionsRef.current.has(question.id)) {
        recordedQuestionsRef.current.add(question.id);
        onAttemptRef.current?.({
          question,
          result,
          entry: updated,
          sessionId: live.sessionId,
        });
      }
    });
    const finalState: SessionState = { ...live, entries, status: 'completed', finishedAt: now };
    const built = summarise(finalState);
    summaryRef.current = built;
    setSummary(built);
    dispatch({ type: 'mark-all', entries, now });
    clearSession(classId);
    onCompleteRef.current?.(built);
    logEvent({ event: 'session_completed', sessionId: live.sessionId, detail: `paper marked: ${built.answered}/${built.questionCount} answered` });
  }, [classId]);

  const finish = useCallback(() => {
    const live = stateRef.current;
    if (!live || live.status !== 'active' || finishingRef.current) return;
    if (live.config.feedback === 'delayed') {
      markAll();
      return;
    }
    finishingRef.current = true;
    const finalState: SessionState = { ...live, status: 'completed', finishedAt: Date.now() };
    const built = summarise(finalState);
    summaryRef.current = built;
    setSummary(built);
    dispatch({ type: 'complete', now: Date.now() });
    clearSession(classId);
    onCompleteRef.current?.(built);
    logEvent({ event: 'session_completed', sessionId: live.sessionId, detail: `${built.answered}/${built.questionCount} answered` });
  }, [classId, markAll]);

  // Time-up auto submission uses the stored absolute deadline.
  useEffect(() => {
    if (!state || state.status !== 'active' || !state.deadlineAt) return;
    if (now >= state.deadlineAt) finish();
  }, [now, state, finish]);

  const submit = useCallback((questionId?: string, valueOverride?: AnswerValue) => {
    const live = stateRef.current;
    if (!live) return;
    const question = questionId
      ? live.questions.find((q) => q.id === questionId)
      : live.questions[live.index];
    if (!question) return;
    const entry = live.entries[question.id];
    if (!entry) return;
    if (live.config.feedback === 'delayed') return;
    if (entry.status === 'answered' || lockedRef.current.has(question.id)) return;
    // A choice selected with Enter is validated in the same transaction, so the
    // submission can never read the previous render's empty answer.
    const answer: AnswerValue = valueOverride !== undefined ? valueOverride : (entry.answer ?? '');
    const completeness = checkCompleteness(question, answer);
    if (!completeness.ok) {
      setNotice(completeness.message ?? 'Complete your answer first.');
      return;
    }
    lockedRef.current.add(question.id);
    if (valueOverride !== undefined) {
      dispatch({ type: 'answer', questionId: question.id, value: answer, complete: true, now: Date.now() });
    }
    dispatch({ type: 'begin-submit', questionId: question.id, now: Date.now() });
    let result: AnswerResult;
    try {
      result = validateAnswer(question, answer ?? '');
    } catch {
      lockedRef.current.delete(question.id);
      dispatch({
        type: 'submit-error',
        questionId: question.id,
        message: 'The answer could not be checked just now. Your answer is kept — please try again.',
      });
      return;
    }
    const earned =
      result.score != null
        ? Math.min(question.marks, result.maxScore ? (result.score / result.maxScore) * question.marks : result.score)
        : result.correct
          ? question.marks
          : 0;
    dispatch({
      type: 'commit',
      questionId: question.id,
      result,
      earned: Math.round(earned * 100) / 100,
      now: Date.now(),
    });
    setNotice(null);
    const timeMs = Math.max(1000, entry.timeMs);
    onAttemptRef.current?.({
      question,
      result,
      entry: { ...entry, answer, status: 'answered', result, attempts: entry.attempts + 1, timeMs, earned },
      sessionId: live.sessionId,
    });
    logEvent({
      event: 'answer_submitted',
      sessionId: live.sessionId,
      questionId: question.id,
      detail: result.correct ? 'correct' : result.partiallyCorrect ? 'partial' : 'incorrect',
    });
  }, []);

  const retry = useCallback(() => {
    const live = stateRef.current;
    if (!live) return;
    const question = live.questions[live.index];
    if (!question) return;
    lockedRef.current.delete(question.id);
    dispatch({ type: 'retry', questionId: question.id });
  }, []);

  const setAnswer = useCallback((value: AnswerValue) => {
    const live = stateRef.current;
    if (!live) return;
    const question = live.questions[live.index];
    if (!question) return;
    const entry = live.entries[question.id];
    if (!entry || entry.status === 'answered' || entry.status === 'submitting') return;
    const complete = checkCompleteness(question, value).ok;
    dispatch({ type: 'answer', questionId: question.id, value, complete, now: Date.now() });
  }, []);

  const goto = useCallback((index: number) => dispatch({ type: 'goto', index, now: Date.now() }), []);
  const next = useCallback(() => {
    const live = stateRef.current;
    if (!live) return;
    if (live.index >= live.questions.length - 1) {
      finish();
      return;
    }
    dispatch({ type: 'next', now: Date.now() });
  }, [finish]);
  const previous = useCallback(() => dispatch({ type: 'previous', now: Date.now() }), []);

  const activeConfig = state?.config ?? config;
  const current = state?.questions[state.index] ?? null;
  const entry = current && state ? state.entries[current.id] ?? null : null;

  const questionTimeMs = entry ? entry.timeMs : 0;
  const remainingSec = useMemo(() => {
    if (!state?.deadlineAt) return null;
    return Math.max(0, Math.ceil((state.deadlineAt - now) / 1000));
  }, [state?.deadlineAt, now]);

  const answeredCount = state
    ? state.questions.filter((q) => {
        const e = state.entries[q.id];
        return e && (e.status === 'answered' || e.status === 'skipped');
      }).length
    : 0;
  const correctCount = state
    ? state.questions.filter((q) => state.entries[q.id]?.result?.correct).length
    : 0;

  const saveLabel =
    state?.saveState === 'saving'
      ? 'Saving…'
      : state?.saveState === 'error'
        ? 'Unable to save'
        : state?.saveState === 'saved'
          ? 'Saved'
          : state?.status === 'active'
            ? 'Not saved yet'
            : '';

  return {
    state,
    config: activeConfig,
    current,
    entry,
    index: state?.index ?? 0,
    questions: state?.questions ?? [],
    total: state?.questions.length ?? 0,
    isLast: state ? state.index >= state.questions.length - 1 : true,
    status: state?.status ?? 'idle',
    notice,
    restored,
    summary,
    remainingSec,
    questionTimeMs,
    answeredCount,
    correctCount,
    saveLabel,
    saveError: state?.saveError ?? null,
    start,
    resume,
    submit,
    retry,
    setAnswer,
    goto,
    next,
    previous,
    finish,
    markAll,
    hint: () => {
      if (!current) return;
      dispatch({ type: 'hint', questionId: current.id });
    },
    toggleSolution: () => {
      if (!current) return;
      dispatch({ type: 'solution', questionId: current.id });
    },
    flag: () => {
      if (!current) return;
      dispatch({ type: 'flag', questionId: current.id });
    },
    skip: () => {
      if (!current) return;
      dispatch({ type: 'skip', questionId: current.id, now: Date.now() });
      if (state && state.index < state.questions.length - 1) next();
    },
    dismissNotice: () => setNotice(null),
  };
}
