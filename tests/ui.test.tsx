import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../src/app/App';
import { ProgressProvider, useProgress } from '../src/progress/ProgressProvider';
import { QuestionView } from '../src/components/practice/QuestionView';
import { PracticeConfig, Question } from '../src/types';
import { QuestionEntry, createEntry } from '../src/practice/session/types';
import { validateAnswer } from '../src/practice/validators';
import { useState } from 'react';

function renderApp() {
  return render(
    <ProgressProvider>
      <App />
    </ProgressProvider>,
  );
}

describe('application shell', () => {
  it('opens on the landing page and leads into the overview', async () => {
    window.location.hash = '';
    renderApp();
    expect(screen.getByRole('heading', { level: 1, name: /Numbers\s+come alive/i })).toBeTruthy();
    const cta = screen.getAllByRole('link', { name: /Start learning/i })[0];
    expect(cta.getAttribute('href')).toBe('#/overview');
    fireEvent.click(cta);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy();
    });
  });

  it('renders the overview with navigation and an honest empty state', () => {
    window.location.hash = '#/overview';
    renderApp();
    expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy();
    expect(screen.getAllByText(/Rational Numbers/).length).toBeGreaterThan(0);
    expect(screen.getByText('Your lab is ready')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeTruthy();
  });

  it('switches to dark mode from the sidebar', async () => {
    window.location.hash = '#/overview';
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Dark mode' }));
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('dark');
    });
    expect(screen.getByRole('button', { name: 'Light mode' })).toBeTruthy();
  });

  it('navigates to a module through the sidebar and hash router', async () => {
    window.location.hash = '#/overview';
    renderApp();
    const link = screen.getAllByText('Linear Equations')[0].closest('a')!;
    fireEvent.click(link);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Linear Equations' })).toBeTruthy();
    });
    expect(screen.getByText('One-step equations')).toBeTruthy();
  });
});

const question: Question = {
  id: 'fixture-1',
  moduleId: 'rational',
  topicId: 'add-sub',
  topicTitle: 'Addition and subtraction',
  difficulty: 'easy',
  type: 'fraction',
  prompt: 'Calculate $\\dfrac{1}{2} + \\dfrac{1}{4}$.',
  answer: { kind: 'rational', value: { n: 3, d: 4 } },
  hints: ['Use the common denominator 4.', 'Add the numerators.'],
  solution: [{ title: 'Common denominator', latex: '\\frac{2}{4} + \\frac{1}{4} = \\frac{3}{4}' }],
  rule: 'Use a common denominator.',
  marks: 1,
};

const practiceConfig: PracticeConfig = {
  mode: 'mixed', modules: ['rational'], topics: [], difficulties: ['easy'],
  types: [], count: 1, timed: false, feedback: 'immediate', allowRetry: true,
};

function QuestionHarness({ onResult }: { onResult?: (correct: boolean) => void }) {
  const [entry, setEntry] = useState<QuestionEntry>({ ...createEntry(question.id), answer: '' });
  return (
    <QuestionView
      question={question}
      entry={entry}
      config={practiceConfig}
      index={0}
      total={1}
      bookmarked={false}
      feedbackVisible
      onChange={(value) => setEntry((current) => ({ ...current, answer: value, status: 'ready' }))}
      onSubmit={() => {
        const result = validateAnswer(question, entry.answer ?? '');
        setEntry((current) => ({ ...current, status: 'answered', result, attempts: current.attempts + 1 }));
        onResult?.(result.correct);
      }}
      onNext={() => undefined}
      onHint={() => setEntry((current) => ({ ...current, hintsShown: Math.min(question.hints.length, current.hintsShown + 1) }))}
      onToggleSolution={() => setEntry((current) => ({ ...current, solutionShown: !current.solutionShown }))}
      onToggleFlag={() => setEntry((current) => ({ ...current, flagged: !current.flagged }))}
      onRetry={() => setEntry((current) => ({ ...current, status: 'ready', result: null }))}
      onBookmark={() => undefined}
      onAskTutor={() => undefined}
    />
  );
}

describe('question interface', () => {
  it('submits an answer and shows correct feedback', () => {
    let correct: boolean | null = null;
    render(<QuestionHarness onResult={(value) => { correct = value; }} />);
    fireEvent.change(screen.getByLabelText('Numerator'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Denominator'), { target: { value: '4' } });
    fireEvent.click(screen.getByText('Check answer'));
    expect(correct).toBe(true);
    expect(screen.getByText('Correct')).toBeTruthy();
    expect(screen.getByText('Finish session')).toBeTruthy();
  });

  it('shows hints progressively and reveals the worked solution only on request', () => {
    render(<QuestionHarness />);
    expect(screen.queryByText(/Common denominator/)).toBeNull();
    fireEvent.click(screen.getByText('Need a hint?'));
    expect(screen.getByText(/Use the common denominator/)).toBeTruthy();
    fireEvent.click(screen.getByText('Next hint'));
    expect(screen.getByText(/Add the numerators/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Numerator'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Denominator'), { target: { value: '4' } });
    fireEvent.click(screen.getByText('Check answer'));
    expect(screen.getByText('Not quite')).toBeTruthy();
    fireEvent.click(screen.getByText('Show worked solution'));
    expect(screen.getByText('Common denominator')).toBeTruthy();
  });
});

function ProgressProbe() {
  const { data, recordAttempt } = useProgress();
  const question: Question = {
    id: 'probe-1', moduleId: 'rational', topicId: 'add-sub', topicTitle: 'Addition',
    difficulty: 'easy', type: 'fraction', prompt: 'Probe question',
    answer: { kind: 'rational', value: { n: 1, d: 2 } }, hints: [], solution: [], marks: 1,
  };
  return (
    <div>
      <span data-testid="count">{data.attempts.length}</span>
      <button type="button" onClick={() => recordAttempt(question, true, 1200, 'session-1')}>Record</button>
    </div>
  );
}

describe('progress persistence', () => {
  it('counts a submission once and writes it to localStorage', async () => {
    localStorage.clear();
    render(
      <ProgressProvider>
        <ProgressProbe />
      </ProgressProvider>,
    );
    const button = screen.getByText('Record');
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => {
      expect(screen.getByTestId('count').textContent).toBe('1');
    });
    await waitFor(() => {
      const raw = localStorage.getItem('mathematics-lab:data');
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw!);
      expect(parsed.attempts).toHaveLength(1);
    });
  });
});
