import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PracticeConfig, Question, SessionSummary } from '../../types';
import { useProgress } from '../../progress/ProgressProvider';
import { useClass } from '../../classes/ClassProvider';
import { MODULE_BY_ID } from '../../content/curriculum';
import { Badge, Button, Callout, DifficultyBadge, ProgressBar } from '../ui';
import { QuestionView } from './QuestionView';
import { ResultsView } from './ResultsView';
import { playSound } from '../../lib/sound';
import { usePracticeSession } from '../../practice/session/usePracticeSession';
import type { SessionBuildOptions } from '../../practice/engine';
import { answerToString } from '../../practice/answerValue';
import { TutorPanel } from '../tutor/TutorPanel';

export interface PracticeSessionProps {
  config: PracticeConfig;
  title?: string;
  description?: string;
  pool?: Question[];
  autoStart?: boolean;
  onComplete?: (summary: SessionSummary, records: QuestionRecord[]) => void;
  compactIntro?: boolean;
  /** Pre-built paper, used by the examination page. */
  presetQuestions?: Question[];
  /** Adaptive difficulty or weak-topic constraints. */
  buildOptions?: SessionBuildOptions;
  /** Leave the session and return to a paper/configuration picker. */
  onRetryRequest?: () => void;
  /** Examinations do not offer a retry-only run. */
  allowRetryIncorrect?: boolean;
}

export interface QuestionRecord {
  question: Question;
  raw: string;
  correct: boolean;
  timeMs: number;
}

const MODE_LABELS: Record<string, string> = {
  mixed: 'Mixed practice',
  topic: 'Topic practice',
  weak: 'Weak-topic practice',
  incorrect: 'Error revision',
  revision: 'Revision',
  quick: 'Quick practice',
  module: 'Module practice',
  full: 'Full class practice',
  mock: 'Mock examination',
  adaptive: 'Adaptive practice',
  challenge: 'Challenge mode',
};

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PracticeSession({
  config,
  title = 'Practice',
  description,
  pool,
  autoStart = false,
  onComplete,
  compactIntro = false,
  presetQuestions,
  buildOptions,
  onRetryRequest,
  allowRetryIncorrect = true,
}: PracticeSessionProps) {
  const { classId } = useClass();
  const { recordAttempt, recordSession, data, toggleBookmark } = useProgress();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const recordedSummaryRef = useRef<string | null>(null);
  const sessionRootRef = useRef<HTMLDivElement>(null);
  const announcedSessionRef = useRef<string | null>(null);

  const session = usePracticeSession({
    classId,
    config,
    pool,
    autoStart,
    buildOptions,
    buildQuestions: presetQuestions?.length ? () => presetQuestions : undefined,
    onAttempt: ({ question, result, entry, sessionId }) => {
      if (!result.partiallyCorrect) {
        playSound(result.correct ? 'correct' : 'incorrect', data.preferences.sound);
      }
      recordAttempt(question, result.correct, entry.timeMs, sessionId);
    },
  });

  const { state, current, entry, questions, index, total } = session;

  // A new session is the thing the student came for: bring it to the middle of
  // the screen, put keyboard focus inside it, and play a short ready cue. A
  // session restored after a reload is not announced again.
  const activeSessionId = state?.status === 'active' ? state.sessionId : null;
  useEffect(() => {
    if (!activeSessionId) return;
    if (announcedSessionRef.current === activeSessionId) return;
    announcedSessionRef.current = activeSessionId;

    // A restored session is brought into view too, but without a second cue.
    if (!session.restored) playSound('start', data.preferences.sound);

    const node = sessionRootRef.current;
    if (!node) return;
    const reduce =
      document.documentElement.dataset.reduceMotion === 'true' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (typeof node.scrollIntoView !== 'function') return;
    const behaviour: ScrollBehavior = reduce ? 'auto' : 'smooth';
    const reveal = () => {
      // A session taller than the viewport is aligned to its top; centring it
      // would push the first question off-screen above.
      const tooTall = node.getBoundingClientRect().height > window.innerHeight - 120;
      node.scrollIntoView({ behavior: behaviour, block: tooTall ? 'start' : 'center' });
    };
    // The question body can settle a frame or two after the first paint (fonts,
    // maths typesetting), so the element is re-centred once that layout lands.
    const firstFrame = window.requestAnimationFrame(reveal);
    const settleTimer = window.setTimeout(reveal, 250);
    try {
      node.focus({ preventScroll: true });
    } catch {
      /* focus options are unsupported in a few older engines */
    }
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.clearTimeout(settleTimer);
    };
  }, [activeSessionId, session.restored, data.preferences.sound]);

  const buildRecords = useCallback((): QuestionRecord[] => {
    const live = session.state;
    if (!live) return [];
    return live.questions
      .map((question) => {
        const qEntry = live.entries[question.id];
        if (!qEntry || (qEntry.status !== 'answered' && qEntry.status !== 'skipped')) return null;
        return {
          question,
          raw: answerToString(qEntry.answer),
          correct: Boolean(qEntry.result?.correct),
          timeMs: qEntry.timeMs,
        };
      })
      .filter((record): record is QuestionRecord => record !== null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.state]);

  const records = useMemo(() => buildRecords(), [buildRecords]);

  // Record the completed session exactly once, after the reducer has produced
  // the final summary. This avoids the stale-closure race in the old handler.
  useEffect(() => {
    const summary = session.summary;
    if (!summary || recordedSummaryRef.current === summary.id) return;
    recordedSummaryRef.current = summary.id;
    recordSession(summary);
    onComplete?.(summary, records);
  }, [session.summary, records, recordSession, onComplete]);
  const answeredCount = session.answeredCount;
  const progress = total > 0 ? (answeredCount / total) * 100 : 0;
  const flagged = state ? Object.values(state.entries).filter((e) => e.flagged).length : 0;
  const configForUi = session.config;
  const moduleName = current ? MODULE_BY_ID[current.moduleId]?.name : undefined;

  const toggleBookmarkCurrent = () => {
    if (!current) return;
    const id = `q:${current.moduleId}:${current.topicId}:${current.prompt}`;
    toggleBookmark({
      id,
      kind: 'question',
      label: current.topicTitle,
      detail: current.prompt,
      moduleId: current.moduleId,
      createdAt: new Date().toISOString(),
    });
  };

  if (session.summary) {
    const recordsForResults = records;
    return (
      <ResultsView
        summary={session.summary}
        records={recordsForResults}
        onRetry={onRetryRequest ?? (() => session.start())}
        onRetryIncorrect={allowRetryIncorrect ? () => {
          const wrong = recordsForResults.filter((r) => !r.correct).map((r) => r.question);
          if (!wrong.length) return;
          session.start({ mode: 'incorrect', count: wrong.length }, wrong);
        } : undefined}
      />
    );
  }

  if (!state || !current || !entry) {
    return (
      <div className="panel">
        {!compactIntro ? (
          <>
            <div className="panel-head">
              <div>
                <h3>{title}</h3>
                {description ? <p>{description}</p> : null}
              </div>
              <Badge tone="outline">{config.count} questions</Badge>
            </div>
            <div className="grid-3" style={{ marginBottom: 18 }}>
              <div>
                <div className="tiny muted">Difficulty</div>
                <div className="row" style={{ gap: 5, marginTop: 4 }}>
                  {config.difficulties.map((d) => <DifficultyBadge key={d} difficulty={d} />)}
                </div>
              </div>
              <div>
                <div className="tiny muted">Mode</div>
                <div className="small" style={{ marginTop: 4 }}>{MODE_LABELS[config.mode] ?? config.mode}</div>
              </div>
              <div>
                <div className="tiny muted">Timing</div>
                <div className="small" style={{ marginTop: 4 }}>
                  {config.timed ? `${Math.round((config.timeLimitSec ?? 0) / 60)} min` : 'Untimed'}
                </div>
              </div>
            </div>
          </>
        ) : null}
        {session.notice ? <Callout tone="warning">{session.notice}</Callout> : null}
        <Button variant="primary" onClick={() => session.start()}>Start practice</Button>
      </div>
    );
  }

  return (
    <div className="practice-layout" ref={sessionRootRef} tabIndex={-1}>
      <div className="practice-main">
        <div className="session-top">
          <div className="session-meta">
            <span><strong style={{ color: 'var(--ink)' }}>{MODE_LABELS[configForUi.mode] ?? 'Practice'}</strong></span>
            <span>{index + 1} / {total}</span>
            {session.remainingSec !== null ? (
              <span className={session.remainingSec <= 60 ? 'timer warning' : 'timer'} aria-live="off">
                ⏱ {formatClock(session.remainingSec)} left
              </span>
            ) : null}
            {session.saveLabel ? (
              <span className={`save-state ${state.saveState}`} title={session.saveError ?? undefined}>
                {state.saveState === 'error' ? '⚠ ' : ''}{session.saveLabel}
              </span>
            ) : null}
          </div>
          <div style={{ flex: 1, maxWidth: 220 }}>
            <ProgressBar value={progress} label="Session progress" />
          </div>
          <Button variant="ghost" size="sm" onClick={() => setShowPalette((v) => !v)} aria-expanded={showPalette}>
            Question map
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirmEnd(true)}>
            {configForUi.feedback === 'delayed' ? 'Submit paper' : 'End session'}
          </Button>
        </div>

        {session.restored && session.notice ? (
          <Callout tone="success" title="Session restored">
            <p className="small">{session.notice} Draft answers and the timer were restored from this browser.</p>
            <div className="row" style={{ gap: 6, marginTop: 8 }}>
              <Button size="sm" onClick={session.dismissNotice}>Continue session</Button>
              <Button size="sm" variant="ghost" onClick={() => session.start()}>Start a new session</Button>
            </div>
          </Callout>
        ) : null}

        {session.notice && !session.restored ? (
          <Callout tone="warning" title="Before you can submit">
            <p className="small">{session.notice}</p>
          </Callout>
        ) : null}

        <QuestionView
          question={current}
          entry={entry}
          config={configForUi}
          index={index}
          total={total}
          bookmarked={data.bookmarks.some((b) => b.id === `q:${current.moduleId}:${current.topicId}:${current.prompt}`)}
          feedbackVisible={configForUi.feedback !== 'delayed'}
          deferred={configForUi.feedback === 'delayed'}
          allowTutor={configForUi.feedback !== 'delayed'}
          sectionLabel={
            configForUi.feedback === 'delayed' && current.subtopic
              ? `Section ${current.subtopic}`
              : undefined
          }
          onChange={session.setAnswer}
          onSubmit={(value) => session.submit(undefined, value)}
          onNext={() => session.next()}
          onPrevious={session.previous}
          onSkip={configForUi.feedback === 'delayed' ? session.skip : undefined}
          onHint={session.hint}
          onToggleSolution={session.toggleSolution}
          onToggleFlag={session.flag}
          onRetry={session.retry}
          onBookmark={toggleBookmarkCurrent}
          onAskTutor={() => setTutorOpen(true)}
          submitting={entry.status === 'submitting'}
        />

        <div className="row between" style={{ marginTop: 12 }}>
          <span className="tiny muted">{moduleName} · {current.topicTitle}</span>
          <span className="tiny muted tabular">
            {session.correctCount} fully correct / {answeredCount} answered · {flagged} flagged
          </span>
        </div>
      </div>

      <aside className={`session-palette ${showPalette ? 'open' : ''}`} aria-label="Question navigator">
        <div className="panel-head">
          <h3>Question map</h3>
          <Badge tone="outline">{answeredCount}/{total}</Badge>
        </div>
        <div className="exam-map">
          {questions.map((question, i) => {
            const qEntry = state.entries[question.id];
            const cls = [
              i === index ? 'current' : '',
              qEntry?.status === 'answered' ? (qEntry.result?.correct ? 'answered correct' : 'answered wrong') : '',
              qEntry?.status === 'skipped' ? 'skipped' : '',
              qEntry?.flagged ? 'flagged' : '',
              qEntry?.visited && qEntry.status !== 'answered' ? 'visited' : '',
            ].filter(Boolean).join(' ');
            const label = [
              `Question ${i + 1}`,
              qEntry?.status === 'answered' ? (qEntry.result?.correct ? 'answered correctly' : 'answered incorrectly') : 'not answered',
              qEntry?.flagged ? 'marked for review' : '',
            ].filter(Boolean).join(', ');
            return (
              <button
                key={question.id}
                type="button"
                className={cls}
                aria-label={label}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => { session.goto(i); setShowPalette(false); }}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <div className="palette-legend tiny muted">
          <span><i className="dot current" /> Current</span>
          <span><i className="dot correct" /> Correct</span>
          <span><i className="dot wrong" /> Incorrect</span>
          <span><i className="dot flagged" /> Flagged</span>
        </div>
        <div className="stack tight" style={{ marginTop: 12 }}>
          <div className="mini-stat"><span>Answered</span><strong>{answeredCount}</strong></div>
          <div className="mini-stat"><span>Correct</span><strong>{session.correctCount}</strong></div>
          <div className="mini-stat"><span>Flagged</span><strong>{flagged}</strong></div>
          <div className="mini-stat"><span>Session time</span><strong>{formatClock(Math.round((Date.now() - state.startedAt) / 1000))}</strong></div>
        </div>
      </aside>

      <TutorPanel
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
        context={{
          classId,
          moduleId: current.moduleId,
          moduleName,
          topicTitle: current.topicTitle,
          question: current,
          studentAnswer: answerToString(entry.answer),
          result: entry.result,
          hintLevel: entry.hintsShown || 1,
        }}
      />

      {confirmEnd ? (
        <div className="confirm-card" role="dialog" aria-modal="false" aria-labelledby="end-session-title">
          <h3 id="end-session-title">
            {configForUi.feedback === 'delayed' ? 'Submit this paper?' : 'End this session?'}
          </h3>
          <ul className="small">
            <li>{answeredCount} of {total} questions answered</li>
            <li>{total - answeredCount} unanswered</li>
            <li>{flagged} marked for review</li>
            {session.remainingSec !== null ? <li>{formatClock(session.remainingSec)} remaining</li> : null}
          </ul>
          <p className="small muted">
            {configForUi.feedback === 'delayed'
              ? 'Once submitted, answers cannot be changed. Every question is marked in one pass and the result analysis is shown immediately.'
              : 'Your drafts stay in this browser until you finish or start another session. Answered questions keep their recorded result.'}
          </p>
          <div className="row" style={{ gap: 6 }}>
            <Button variant="primary" onClick={() => { setConfirmEnd(false); session.finish(); }}>
              {configForUi.feedback === 'delayed' ? 'Submit and mark paper' : 'End and see results'}
            </Button>
            <Button onClick={() => setConfirmEnd(false)}>Keep working</Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
