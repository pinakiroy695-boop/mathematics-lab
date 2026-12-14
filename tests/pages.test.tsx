import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { parseRoute, routeHref } from '../src/app/router';
import { FAQ_CATEGORIES, searchFaq, countFaqEntries } from '../src/content/faq';
import { ErrorBoundary } from '../src/components/errors/ErrorBoundary';
import { QuestionView } from '../src/components/practice/QuestionView';
import { createEntry } from '../src/practice/session/types';
import { PracticeConfig, Question } from '../src/types';

describe('router — reference and error routes', () => {
  it('parses the FAQ and Terms routes', () => {
    expect(parseRoute('#/faq')).toEqual({ name: 'faq' });
    expect(parseRoute('#/terms')).toEqual({ name: 'terms' });
  });

  it('parses /404 and unknown addresses as not-found', () => {
    expect(parseRoute('#/404')).toEqual({ name: 'notfound', path: '404' });
    expect(parseRoute('#/this/does/not/exist')).toEqual({ name: 'notfound', path: 'this/does/not/exist' });
  });

  it('treats malformed percent-encoding as not-found instead of throwing', () => {
    expect(() => parseRoute('#/%E0%A4%A')).not.toThrow();
    expect(parseRoute('#/%E0%A4%A').name).toBe('notfound');
  });

  it('builds hrefs for the new routes', () => {
    expect(routeHref({ name: 'faq' })).toBe('#/faq');
    expect(routeHref({ name: 'terms' })).toBe('#/terms');
  });
});

describe('FAQ content and search', () => {
  it('contains all 30 questions across six categories', () => {
    expect(FAQ_CATEGORIES).toHaveLength(6);
    expect(countFaqEntries(FAQ_CATEGORIES)).toBe(30);
  });

  it('matches question titles and answer text, ignoring case', () => {
    const byQuestion = searchFaq(FAQ_CATEGORIES, 'ACCOUNT');
    expect(countFaqEntries(byQuestion)).toBeGreaterThan(0);

    const byAnswer = searchFaq(FAQ_CATEGORIES, 'accuracy');
    expect(countFaqEntries(byAnswer)).toBeGreaterThan(0);
    expect(byAnswer.every((category) => category.entries.length > 0)).toBe(true);
  });

  it('returns no categories for a query with no matches', () => {
    expect(searchFaq(FAQ_CATEGORIES, 'zzzz-no-such-question')).toEqual([]);
  });

  it('returns every category for an empty query', () => {
    expect(searchFaq(FAQ_CATEGORIES, '   ')).toHaveLength(FAQ_CATEGORIES.length);
  });
});

describe('question submission failure', () => {
  const config: PracticeConfig = {
    mode: 'topic', modules: ['linear'], topics: ['linear:two-step'], difficulties: ['easy'],
    types: [], count: 1, timed: false, feedback: 'immediate', allowRetry: true,
  };
  const question: Question = {
    id: 'q-fail', moduleId: 'linear', topicId: 'two-step', topicTitle: 'Two-step equations',
    difficulty: 'easy', type: 'numeric', prompt: 'Solve $2x = 10$.', display: '2x = 10',
    answer: { kind: 'numeric', value: 5 }, hints: ['Divide both sides by 2.'],
    solution: [{ title: 'Divide by 2', latex: 'x = 5' }], marks: 1,
  };
  const noop = () => {};

  it('shows the failure, keeps the typed answer and allows another attempt', () => {
    const entry = {
      ...createEntry(question.id),
      answer: '42',
      status: 'ready' as const,
      error: 'The answer could not be checked just now. Your answer is kept — please try again.',
    };
    render(
      <QuestionView
        question={question}
        entry={entry}
        config={config}
        index={0}
        total={1}
        bookmarked={false}
        onChange={noop}
        onSubmit={noop}
        onNext={noop}
        onPrevious={noop}
        onHint={noop}
        onToggleSolution={noop}
        onToggleFlag={noop}
        onRetry={noop}
        onBookmark={noop}
        onAskTutor={noop}
      />,
    );
    expect(screen.getByText('Answer not submitted')).toBeTruthy();
    expect(screen.getByDisplayValue('42')).toBeTruthy();
    const submit = screen.getByRole('button', { name: 'Check answer' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(false);
  });
});

function Boom(): JSX.Element {
  throw new Error('simulated render failure');
}

describe('error boundary', () => {
  it('shows the friendly server error instead of a blank screen', () => {
    render(
      <ErrorBoundary scope="test" resetKey="a">
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Something went wrong.')).toBeTruthy();
    expect(screen.queryByText('simulated render failure')).toBeNull();
  });

  it('shows an inline notice in compact mode', () => {
    render(
      <ErrorBoundary scope="test" resetKey="a" compact>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByText('This section could not be displayed')).toBeTruthy();
    expect(screen.getByText('The rest of the page is still usable.')).toBeTruthy();
  });
});
