import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { AnswerValue, PracticeConfig, Question } from '../src/types';
import { QuestionView } from '../src/components/practice/QuestionView';
import { QuestionEntry, SessionState, createEntry } from '../src/practice/session/types';
import { sessionReducer } from '../src/practice/session/reducer';
import { summarise } from '../src/practice/session/usePracticeSession';
import { validateAnswer } from '../src/practice/validators';

const config: PracticeConfig = {
  mode: 'mixed',
  modules: ['rational'],
  topics: [],
  difficulties: ['easy'],
  types: [],
  count: 2,
  timed: false,
  feedback: 'immediate',
  allowRetry: true,
};

const numeric: Question = {
  id: 'q-num',
  moduleId: 'linear',
  topicId: 'two-step',
  topicTitle: 'Two-step equations',
  difficulty: 'easy',
  type: 'numeric',
  prompt: 'Solve $2x = 10$.',
  answer: { kind: 'numeric', value: 5 },
  hints: ['Divide both sides by 2.'],
  solution: [{ title: 'Divide by 2', latex: 'x = 5' }],
  marks: 1,
};

const choice: Question = {
  ...numeric,
  id: 'q-choice',
  type: 'mcq',
  prompt: 'Which is the solution of $x + 3 = 7$?',
  choices: ['3', '4', '5'],
  answer: { kind: 'choice', index: 1 },
};

const reasoning: Question = {
  ...numeric,
  id: 'q-reason',
  type: 'reasoning',
  prompt: 'Explain why the angles on a straight line sum to 180 degrees.',
  answer: {
    kind: 'reasoning',
    minWords: 5,
    rubric: [{ theme: 'straight angle', keywords: ['half turn', 'straight angle'] }],
  },
};

function Harness({
  question,
  onSubmitted,
}: {
  question: Question;
  onSubmitted?: (value: AnswerValue) => void;
}) {
  const [entry, setEntry] = useState<QuestionEntry>({ ...createEntry(question.id), answer: '' });
  const [submissions, setSubmissions] = useState(0);
  const handleSubmit = (override?: AnswerValue) => {
    if (entry.status === 'answered') return;
    const answer = override ?? entry.answer;
    const result = validateAnswer(question, answer ?? '');
    setEntry((current) => ({
      ...current,
      answer,
      status: 'answered',
      result,
      attempts: current.attempts + 1,
    }));
    setSubmissions((n) => n + 1);
    onSubmitted?.(answer ?? '');
  };
  return (
    <div>
      <QuestionView
        question={question}
        entry={entry}
        config={config}
        index={0}
        total={1}
        bookmarked={false}
        feedbackVisible
        onChange={(value) => setEntry((current) => ({ ...current, answer: value, status: 'ready' }))}
        onSubmit={handleSubmit}
        onNext={() => undefined}
        onHint={() => undefined}
        onToggleSolution={() => undefined}
        onToggleFlag={() => undefined}
        onRetry={() => setEntry((current) => ({ ...current, status: 'ready', result: null }))}
        onBookmark={() => undefined}
        onAskTutor={() => undefined}
      />
      <span data-testid="submissions">{submissions}</span>
    </div>
  );
}

describe('Enter key and submission', () => {
  it('submits a numeric answer with Enter, keeps the answer and marks it once', () => {
    let submitted: AnswerValue = '';
    render(<Harness question={numeric} onSubmitted={(value) => { submitted = value; }} />);
    const input = screen.getByLabelText('Your answer') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '5' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(submitted).toBe('5');
    expect(screen.getByText('Correct')).toBeTruthy();
    expect(input.value).toBe('5');
    expect(screen.getByTestId('submissions').textContent).toBe('1');
  });

  it('submits a multiple-choice selection with Enter', () => {
    let submitted: AnswerValue = '';
    render(<Harness question={choice} onSubmitted={(value) => { submitted = value; }} />);
    const option = screen.getByRole('radio', { name: /4/ });
    fireEvent.keyDown(option, { key: 'Enter' });
    expect(submitted).toBe('2');
    expect(screen.getByText('Correct')).toBeTruthy();
  });

  it('keeps Enter for a new line in a written answer and submits with Ctrl+Enter', () => {
    let submitted: AnswerValue = '';
    render(<Harness question={reasoning} onSubmitted={(value) => { submitted = value; }} />);
    const textarea = screen.getByLabelText('Your explanation');
    fireEvent.change(textarea, { target: { value: 'A straight angle is a half turn.' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(submitted).toBe('');
    fireEvent.keyDown(textarea, { key: 'Enter', ctrlKey: true });
    expect(submitted).toBe('A straight angle is a half turn.');
  });

  it('does not mark an empty answer as a submission in the session transaction', () => {
    const result = validateAnswer(numeric, '');
    expect(result.correct).toBe(false);
    expect(result.message).toBeTruthy();
  });
});

function started(): SessionState {
  const state = sessionReducer(null, {
    type: 'start',
    sessionId: 'session-test',
    classId: '8',
    config,
    configSignature: 'sig',
    questions: [numeric, choice],
    now: 1_000,
  });
  if (!state) throw new Error('session did not start');
  return state;
}

describe('question lifecycle reducer', () => {
  it('keeps drafts and submitted results when navigating away and back', () => {
    let state = started();
    state = sessionReducer(state, { type: 'answer', questionId: numeric.id, value: '5', complete: true, now: 1_100 })!;
    expect(state.entries[numeric.id].answer).toBe('5');

    state = sessionReducer(state, { type: 'next', now: 1_200 })!;
    expect(state.index).toBe(1);
    expect(state.entries[numeric.id].answer).toBe('5');

    state = sessionReducer(state, { type: 'previous', now: 1_300 })!;
    expect(state.index).toBe(0);
    expect(state.entries[numeric.id].answer).toBe('5');
  });

  it('moves through submitting to answered and never counts a duplicate commit', () => {
    let state = started();
    state = sessionReducer(state, { type: 'answer', questionId: numeric.id, value: '5', complete: true, now: 1_100 })!;
    state = sessionReducer(state, { type: 'begin-submit', questionId: numeric.id, now: 1_200 })!;
    expect(state.entries[numeric.id].status).toBe('submitting');
    state = sessionReducer(state, {
      type: 'commit', questionId: numeric.id, result: { correct: true }, earned: 1, now: 1_300,
    })!;
    expect(state.entries[numeric.id].status).toBe('answered');
    expect(state.entries[numeric.id].attempts).toBe(1);

    state = sessionReducer(state, {
      type: 'commit', questionId: numeric.id, result: { correct: true }, earned: 1, now: 1_400,
    })!;
    expect(state.entries[numeric.id].attempts).toBe(1);
  });

  it('only allows a retry when the session config permits it', () => {
    let state = started();
    state = sessionReducer(state, { type: 'answer', questionId: numeric.id, value: '5', complete: true, now: 1_100 })!;
    state = sessionReducer(state, { type: 'commit', questionId: numeric.id, result: { correct: false }, earned: 0, now: 1_200 })!;
    state = sessionReducer(state, { type: 'retry', questionId: numeric.id })!;
    expect(state.entries[numeric.id].status).toBe('ready');

    let locked = started();
    locked = { ...locked, config: { ...locked.config, allowRetry: false } };
    locked = sessionReducer(locked, { type: 'answer', questionId: numeric.id, value: '5', complete: true, now: 1_100 })!;
    locked = sessionReducer(locked, { type: 'commit', questionId: numeric.id, result: { correct: false }, earned: 0, now: 1_200 })!;
    locked = sessionReducer(locked, { type: 'retry', questionId: numeric.id })!;
    expect(locked.entries[numeric.id].status).toBe('answered');
  });

  it('accumulates time without counting the same interval twice', () => {
    let state = started();
    state = sessionReducer(state, { type: 'next', now: 2_500 })!;
    const first = state.entries[numeric.id].timeMs;
    expect(first).toBe(1500);
    state = sessionReducer(state, { type: 'previous', now: 3_000 })!;
    expect(state.entries[choice.id].timeMs).toBe(500);
    expect(state.entries[numeric.id].timeMs).toBe(first);
  });

  it('flags and skips without clearing answers', () => {
    let state = started();
    state = sessionReducer(state, { type: 'answer', questionId: choice.id, value: '2', complete: true, now: 1_100 })!;
    state = sessionReducer(state, { type: 'flag', questionId: choice.id + '' })!;
    expect(state.entries[choice.id].flagged).toBe(true);
    state = sessionReducer(state, { type: 'skip', questionId: choice.id, now: 1_200 })!;
    expect(state.entries[choice.id].answer).toBe('2');
  });
});

describe('session summary', () => {
  it('counts blanks submitted with the paper as answered', () => {
    const state: SessionState = {
      ...started(),
      status: 'completed',
      entries: {
        [numeric.id]: { ...createEntry(numeric.id), status: 'answered', attempts: 0 },
        [choice.id]: { ...createEntry(choice.id), status: 'answered', attempts: 0 },
      },
    };
    const summary = summarise(state);
    expect(summary.answered).toBe(2);
    expect(summary.questionCount).toBe(2);
  });
});
