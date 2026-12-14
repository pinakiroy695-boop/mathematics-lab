import { beforeEach, describe, expect, it } from 'vitest';
import { PracticeConfig, Question } from '../src/types';
import {
  clearSession,
  loadSession,
  saveSession,
  sessionKey,
  shouldRestoreSession,
} from '../src/practice/session/persistence';
import { SessionState, signatureFor } from '../src/practice/session/types';
import { sessionReducer } from '../src/practice/session/reducer';

const config: PracticeConfig = {
  mode: 'mixed', modules: ['rational'], topics: [], difficulties: ['easy'],
  types: [], count: 2, timed: true, timeLimitSec: 600, feedback: 'immediate', allowRetry: true,
};

const question: Question = {
  id: 'q1', moduleId: 'rational', topicId: 'add-sub', topicTitle: 'Addition',
  difficulty: 'easy', type: 'fraction', prompt: 'Add the fractions.',
  answer: { kind: 'rational', value: { n: 3, d: 4 } },
  hints: ['common denominator'], solution: [{ title: 'Add' }], marks: 1,
};

function start(): SessionState {
  const state = sessionReducer(null, {
    type: 'start', sessionId: 's1', classId: '8', config, configSignature: 'sig',
    questions: [question, { ...question, id: 'q2', prompt: 'Second question.' }], now: Date.now(),
  });
  if (!state) throw new Error('no session');
  return state;
}

beforeEach(() => localStorage.clear());

describe('session persistence', () => {
  it('restores drafts, navigation, flags and the absolute deadline', () => {
    let state = start();
    state = sessionReducer(state, { type: 'answer', questionId: 'q1', value: '3/4', complete: true, now: 1100 })!;
    state = sessionReducer(state, { type: 'flag', questionId: 'q1' })!;
    state = sessionReducer(state, { type: 'next', now: 1200 })!;
    expect(saveSession(state).ok).toBe(true);

    const loaded = loadSession('8', 1300);
    expect(loaded).not.toBeNull();
    expect(loaded!.sessionId).toBe('s1');
    expect(loaded!.entries.q1.answer).toBe('3/4');
    expect(loaded!.entries.q1.flagged).toBe(true);
    expect(loaded!.entries.q1.status).toBe('ready');
    expect(loaded!.index).toBe(1);
    expect(loaded!.deadlineAt).toBe(state.startedAt + 600_000);
  });

  it('keeps Class 7 and Class 8 sessions separate', () => {
    const state = start();
    saveSession({ ...state, classId: '7', sessionId: 'class-7-session' });
    saveSession({ ...state, classId: '8', sessionId: 'class-8-session' });
    expect(loadSession('7')!.sessionId).toBe('class-7-session');
    expect(loadSession('8')!.sessionId).toBe('class-8-session');
    clearSession('7');
    expect(loadSession('7')).toBeNull();
    expect(loadSession('8')!.sessionId).toBe('class-8-session');
  });

  it('discards corrupted or newer-version data without throwing', () => {
    localStorage.setItem(sessionKey('8'), '{not valid json');
    expect(loadSession('8')).toBeNull();

    const state = start();
    localStorage.setItem(sessionKey('8'), JSON.stringify({ ...state, version: 99 }));
    expect(loadSession('8')).toBeNull();

    localStorage.setItem(sessionKey('8'), JSON.stringify({ ...state, questions: [] }));
    expect(loadSession('8')).toBeNull();
  });

  it('does not persist a completed session as resumable', () => {
    const state = start();
    const completed = sessionReducer(state, { type: 'complete', now: 2000 })!;
    saveSession(completed);
    expect(localStorage.getItem(sessionKey('8'))).toBeNull();
  });

  it('only restores a stored session into a screen with the same configuration', () => {
    const state = { ...start(), configSignature: signatureFor(config) };
    saveSession(state);
    const stored = loadSession('8');
    expect(shouldRestoreSession(stored, config)).toBe(true);
    expect(shouldRestoreSession(stored, { ...config, count: 9 })).toBe(false);
    expect(shouldRestoreSession(stored, { ...config, mode: 'revision' })).toBe(false);
    expect(shouldRestoreSession(null, config)).toBe(false);
  });

  it('rejects duplicate question ids that would make answers ambiguous', () => {
    const state = start();
    const duplicated = {
      ...state,
      questions: [question, { ...question }],
    };
    localStorage.setItem(sessionKey('8'), JSON.stringify(duplicated));
    expect(loadSession('8')).toBeNull();
  });
});
