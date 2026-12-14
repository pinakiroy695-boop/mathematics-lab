import { FormEvent } from 'react';
import { AnswerValue, PracticeConfig, Question } from '../../types';
import { Math as Tex, MathText } from '../shared/MathText';
import { Badge, Button, Callout, DifficultyBadge, Icon } from '../ui';
import { AnswerInput } from './AnswerInput';
import { QuestionEntry } from '../../practice/session/types';
import { checkCompleteness, expectedAnswerText } from '../../practice/validators';
import { answerToString } from '../../practice/answerValue';

export interface QuestionViewProps {
  question: Question;
  entry: QuestionEntry;
  config: PracticeConfig;
  index: number;
  total: number;
  bookmarked: boolean;
  notice?: string | null;
  /** Delayed-feedback examinations hide correctness until the paper is marked. */
  feedbackVisible?: boolean;
  /** Examination mode: answers autosave, no per-question marking, no tutor. */
  deferred?: boolean;
  allowTutor?: boolean;
  sectionLabel?: string;
  onChange: (value: AnswerValue) => void;
  onSubmit: (value?: AnswerValue) => void;
  onNext: () => void;
  onPrevious?: () => void;
  onSkip?: () => void;
  onHint: () => void;
  onToggleSolution: () => void;
  onToggleFlag: () => void;
  onRetry: () => void;
  onBookmark: () => void;
  onAskTutor: () => void;
  submitting?: boolean;
}

const TYPE_LABELS: Record<string, string> = {
  integer: 'Whole number answer',
  decimal: 'Decimal answer',
  fraction: 'Fraction answer',
  expression: 'Expression answer',
  mcq: 'Multiple choice',
  truefalse: 'True or false',
  multiselect: 'Select all that apply',
  matching: 'Match the following',
  ordering: 'Ordering',
  fillblanks: 'Fill in the blanks',
  table: 'Complete the table',
  numberline: 'Number line',
  sequence: 'Sequence',
  estimation: 'Estimation',
  error: 'Find the error',
  reasoning: 'Written reasoning',
  conversion: 'Unit conversion',
  unit: 'Answer with a unit',
  angle: 'Angle answer',
  numeric: 'Numeric answer',
  missing: 'Missing value',
  multistep: 'Multi-step',
};

function Diagram({ question }: { question: Question }) {
  const diagram = question.diagram;
  if (!diagram) return null;
  const label = diagram.label ?? 'Diagram for the question';
  if (diagram.kind === 'angle') {
    const angle = diagram.values?.[0] ?? 60;
    return (
      <svg className="question-diagram" viewBox="0 0 220 110" role="img" aria-label={label}>
        <line x1="20" y1="90" x2="200" y2="90" stroke="var(--ink-2)" strokeWidth="2" />
        <line x1="110" y1="90" x2={110 + 90 * Math.cos((-angle * Math.PI) / 180)} y2={90 + 90 * Math.sin((-angle * Math.PI) / 180)} stroke="var(--accent)" strokeWidth="2" />
        <path d={`M 150 90 A 40 40 0 0 0 ${110 + 40 * Math.cos((-angle * Math.PI) / 180)} ${90 + 40 * Math.sin((-angle * Math.PI) / 180)}`} fill="none" stroke="var(--accent)" strokeDasharray="3 3" />
        <text x="128" y="78" fontSize="11" fill="var(--ink-2)">{angle}°</text>
        <text x="30" y="105" fontSize="10" fill="var(--ink-2)">straight line</text>
      </svg>
    );
  }
  if (diagram.kind === 'triangle') {
    return (
      <svg className="question-diagram" viewBox="0 0 220 130" role="img" aria-label={label}>
        <polygon points="30,105 190,105 110,20" fill="none" stroke="var(--accent)" strokeWidth="2" />
        {(diagram.labels ?? []).map((text, i) => {
          const positions = [[100, 120], [190, 95], [95, 15]];
          return <text key={i} x={positions[i]?.[0]} y={positions[i]?.[1]} fontSize="11" fill="var(--ink-2)">{text}</text>;
        })}
      </svg>
    );
  }
  if (diagram.kind === 'rectangle') {
    const [w, h] = diagram.values ?? [4, 3];
    return (
      <svg className="question-diagram" viewBox="0 0 220 130" role="img" aria-label={label}>
        <rect x="35" y="25" width="150" height="90" fill="none" stroke="var(--accent)" strokeWidth="2" />
        <text x="105" y="18" fontSize="11" fill="var(--ink-2)">{w} units long</text>
        <text x="188" y="75" fontSize="11" fill="var(--ink-2)" transform="rotate(90 188 75)">{h} high</text>
      </svg>
    );
  }
  if (diagram.kind === 'circle') {
    return (
      <svg className="question-diagram" viewBox="0 0 160 130" role="img" aria-label={label}>
        <circle cx="80" cy="65" r="52" fill="none" stroke="var(--accent)" strokeWidth="2" />
        <line x1="80" y1="65" x2="132" y2="65" stroke="var(--ink-2)" strokeDasharray="3 3" />
        <text x="98" y="59" fontSize="11" fill="var(--ink-2)">{diagram.values?.[0] ?? 'r'}</text>
      </svg>
    );
  }
  if (diagram.kind === 'bar') {
    const values = diagram.values ?? [3, 5, 2, 6];
    const max = Math.max(...values, 1);
    return (
      <svg className="question-diagram" viewBox="0 0 240 140" role="img" aria-label={label}>
        {values.map((value, i) => {
          const height = (value / max) * 100;
          return <rect key={i} x={25 + i * 50} y={120 - height} width="30" height={height} fill="var(--vis-blue)" rx="2" />;
        })}
        <line x1="15" y1="120" x2="225" y2="120" stroke="var(--ink-2)" />
      </svg>
    );
  }
  return null;
}

export function QuestionView({
  question,
  entry,
  config,
  index,
  total,
  bookmarked,
  notice,
  feedbackVisible = true,
  deferred = false,
  allowTutor = true,
  sectionLabel,
  onChange,
  onSubmit,
  onNext,
  onPrevious,
  onSkip,
  onHint,
  onToggleSolution,
  onToggleFlag,
  onRetry,
  onBookmark,
  onAskTutor,
  submitting = false,
}: QuestionViewProps) {
  const answered = entry.status === 'answered' && entry.result !== null;
  const result = entry.result;
  const completeness = checkCompleteness(question, entry.answer);
  const hints = question.hints.slice(0, entry.hintsShown);
  const showFeedback = answered && feedbackVisible;
  const canRetry = showFeedback && !result?.correct && config.allowRetry !== false && config.feedback !== 'delayed';
  const hasTable = question.table && question.answer.kind !== 'table';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (deferred || answered) return;
    onSubmit();
  };

  /**
   * Enter is handled once, at the form level. Textareas keep Enter for a new
   * line; buttons handle their own activation. This prevents the browser's
   * implicit form submission from firing a second transaction.
   */
  const handleFormKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== 'Enter') return;
    const target = event.target as HTMLElement;
    if (target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON') return;
    event.preventDefault();
    if (deferred || answered) return;
    onSubmit();
  };

  return (
    <section className="question-panel" aria-labelledby={`question-${question.id}`}>
      <div className="row between question-topline">
        <div className="row question-badges">
          <span className="tiny muted tabular">Question {index + 1} of {total}</span>
          <Badge tone="outline">{question.marks} {question.marks === 1 ? 'mark' : 'marks'}</Badge>
          <DifficultyBadge difficulty={question.difficulty} />
          <Badge tone="outline">{TYPE_LABELS[question.type] ?? question.type}</Badge>
          {sectionLabel ? <Badge tone="outline">{sectionLabel}</Badge> : null}
          {entry.flagged ? <Badge tone="danger">Flagged</Badge> : null}
        </div>
        <div className="row" style={{ gap: 2 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleFlag}
            aria-pressed={entry.flagged}
            aria-label={entry.flagged ? 'Remove review flag' : 'Mark for review'}
            title={entry.flagged ? 'Remove review flag' : 'Mark for review'}
            style={{ color: entry.flagged ? 'var(--warning)' : undefined }}
          >
            <Icon name="target" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onBookmark}
            aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this question'}
            title={bookmarked ? 'Remove bookmark' : 'Bookmark this question'}
            style={{ color: bookmarked ? 'var(--accent)' : undefined }}
          >
            <Icon name="bookmark" />
          </button>
        </div>
      </div>

      <div className="question-text" id={`question-${question.id}`}>
        <MathText text={question.prompt} />
      </div>
      {question.display ? (
        <div className="math-block" style={{ marginTop: 10 }}>
          <Tex latex={question.display} display />
        </div>
      ) : null}

      <Diagram question={question} />

      {hasTable ? (
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="data">
            <thead>
              <tr>{question.table!.headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr>
            </thead>
            <tbody>
              {question.table!.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <form className="answer-form" onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} noValidate aria-label="Answer form">
        <AnswerInput
          question={question}
          value={entry.answer}
          onChange={onChange}
          onSubmitRequest={(value) => { if (!answered && !deferred) onSubmit(value); }}
          disabled={answered}
          result={showFeedback ? result : null}
          idPrefix={`q-${question.id}`}
        />

        {entry.error && !answered ? (
          <Callout tone="error" title="Answer not submitted">
            <p className="small">{entry.error}</p>
          </Callout>
        ) : null}

        {!answered && !deferred ? (
          <div className="answer-actions">
            <div className="answer-help" id={`help-${question.id}`}>
              <span className="tiny muted">{completeness.ok ? 'Press Enter or choose Check answer.' : completeness.message}</span>
              <Button variant="ghost" size="sm" onClick={onHint} disabled={hints.length >= question.hints.length}>
                <Icon name="hint" size={14} />
                {hints.length === 0 ? 'Need a hint?' : 'Next hint'}
              </Button>
              {onSkip ? (
                <Button variant="ghost" size="sm" onClick={onSkip}>
                  Skip for now
                </Button>
              ) : null}
            </div>
            <Button type="submit" variant="primary" disabled={!completeness.ok || submitting}>
              {submitting ? 'Checking…' : 'Check answer'}
            </Button>
          </div>
        ) : null}
        {deferred ? (
          <div className="answer-actions deferred-note">
            <span className="tiny muted">Your answer saves automatically. It is marked only when you submit the paper.</span>
          </div>
        ) : null}
      </form>

      {notice ? <div className="callout callout-warning" role="status" style={{ marginTop: 12 }}>{notice}</div> : null}

      {hints.length > 0 && !deferred ? (
        <div className="hints" aria-live="polite">
          {hints.map((hint, i) => (
            <div className="hint-item" key={i}>
              <strong style={{ fontWeight: 600 }}>Hint {i + 1}. </strong>
              <MathText text={hint} />
            </div>
          ))}
        </div>
      ) : null}

      {showFeedback ? (
        <div className={`feedback ${result?.correct ? 'correct' : result?.partiallyCorrect ? 'partial' : 'incorrect'}`} role="status">
          <div className="feedback-title">
            <Icon name={result?.correct ? 'check' : result?.partiallyCorrect ? 'hint' : 'cross'} size={15} />
            {result?.correct ? 'Correct' : result?.partiallyCorrect ? 'Partly correct' : 'Not quite'}
          </div>
          {result?.message ? <p>{result.message}</p> : null}
          {!result?.correct ? (
            <p className="small feedback-compare">
              Your answer: <span className="mono">{answerToString(entry.answer) || '—'}</span>
              <br />
              Expected: <span className="mono">{expectedAnswerText(question)}</span>
            </p>
          ) : null}
          {result?.firstError ? <p className="small"><strong>First slip. </strong>{result.firstError}</p> : null}
          {result?.parts && result.parts.length > 1 ? (
            <ul className="feedback-parts small">
              {result.parts.map((part) => (
                <li key={part.id} className={part.correct ? 'ok' : 'bad'}>
                  {part.correct ? '✓' : '✕'} {part.label}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="feedback-actions">
            <Button variant="ghost" size="sm" onClick={onToggleSolution}>
              {entry.solutionShown ? 'Hide worked solution' : 'Show worked solution'}
            </Button>
            <Button variant="ghost" size="sm" onClick={onAskTutor}>
              Ask the tutor
            </Button>
            {canRetry ? (
              <Button size="sm" onClick={onRetry}>Try this question again</Button>
            ) : null}
            <Button variant="primary" onClick={onNext}>
              {index + 1 >= total ? 'Finish session' : 'Next question'}
              <Icon name="arrowRight" size={14} />
            </Button>
          </div>

          {entry.solutionShown ? (
            <div className="solution">
              <ol>
                {question.solution.map((step, i) => (
                  <li key={i}>
                    <strong style={{ fontWeight: 600 }}>{step.title}</strong>
                    {step.detail ? <div className="small muted">{step.detail}</div> : null}
                    {step.latex ? <div style={{ marginTop: 4 }}><Tex latex={step.latex} display /></div> : null}
                  </li>
                ))}
              </ol>
              {question.rule ? (
                <div className="callout" style={{ marginTop: 12 }}>
                  <strong>Rule. </strong>
                  <MathText text={question.rule} />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="question-footer">
        <div className="row" style={{ gap: 6 }}>
          {onPrevious ? (
            <Button size="sm" variant="ghost" onClick={onPrevious} disabled={index === 0}>
              <Icon name="arrowLeft" size={14} /> Previous
            </Button>
          ) : null}
          {deferred ? (
            <Button size="sm" onClick={onNext}>
              {index + 1 >= total ? 'Review paper' : 'Save and next'}
              <Icon name="arrowRight" size={14} />
            </Button>
          ) : null}
          {allowTutor && !deferred ? (
            <Button size="sm" variant="ghost" onClick={onAskTutor}>
              <Icon name="hint" size={14} /> Tutor
            </Button>
          ) : null}
        </div>
        <span className="tiny muted">
          {deferred
            ? (entry.answer ? 'Answer saved · you can change it until submission' : 'Not answered yet')
            : entry.attempts > 0
              ? `${entry.attempts} submission${entry.attempts === 1 ? '' : 's'}`
              : 'Not submitted yet'}
          {entry.timeMs > 0 ? ` · ${Math.round(entry.timeMs / 1000)}s on this question` : ''}
        </span>
      </div>
    </section>
  );
}
