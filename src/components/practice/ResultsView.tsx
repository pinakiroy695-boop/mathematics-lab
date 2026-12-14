import { useState } from 'react';
import { Question, SessionSummary } from '../../types';
import { Button, ProgressBar } from '../ui';
import { MathText } from '../shared/MathText';
import { formatDuration } from '../../progress/statistics';
import { MODULE_BY_ID } from '../../content/curriculum';
import { expectedAnswerText } from '../../practice/validators';
import { TutorLauncher } from '../tutor/TutorLauncher';
import { classOfModule } from '../../classes/registry';

interface RecordLike {
  question: Question;
  raw: string;
  correct: boolean;
  timeMs: number;
}

export function ResultsView({
  summary,
  records,
  onRetry,
  onRetryIncorrect,
}: {
  summary: SessionSummary;
  records: RecordLike[];
  onRetry: () => void;
  onRetryIncorrect?: () => void;
}) {
  const [openSolution, setOpenSolution] = useState<string | null>(null);
  const percentage = summary.answered > 0 ? Math.round((summary.correct / summary.answered) * 100) : 0;
  const accuracy = summary.answered > 0 ? (summary.correct / summary.answered) * 100 : 0;
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const dash = (accuracy / 100) * circumference;

  const byTopic = new Map<string, { title: string; module: string; total: number; correct: number }>();
  records.forEach((record) => {
    const key = `${record.question.moduleId}:${record.question.topicId}`;
    const entry = byTopic.get(key) ?? {
      title: record.question.topicTitle,
      module: MODULE_BY_ID[record.question.moduleId]?.name ?? '',
      total: 0,
      correct: 0,
    };
    entry.total += 1;
    if (record.correct) entry.correct += 1;
    byTopic.set(key, entry);
  });

  const incorrect = records.filter((r) => !r.correct);
  const byModule = new Map<string, { name: string; total: number; correct: number; marks: number; earned: number }>();
  records.forEach((record) => {
    const id = record.question.moduleId;
    const entry = byModule.get(id) ?? {
      name: MODULE_BY_ID[id]?.name ?? id,
      total: 0,
      correct: 0,
      marks: 0,
      earned: 0,
    };
    entry.total += 1;
    entry.marks += record.question.marks;
    if (record.correct) {
      entry.correct += 1;
      entry.earned += record.question.marks;
    }
    byModule.set(id, entry);
  });

  return (
    <div className="stack loose">
      <div className="result-hero">
        <svg className="score-ring" viewBox="0 0 116 116" role="img" aria-label={`Accuracy ${percentage} percent`}>
          <circle cx="58" cy="58" r={radius} fill="none" stroke="var(--surface-3)" strokeWidth="8" />
          <circle
            cx="58"
            cy="58"
            r={radius}
            fill="none"
            stroke={percentage >= 70 ? 'var(--success)' : percentage >= 40 ? 'var(--warning)' : 'var(--danger)'}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
            transform="rotate(-90 58 58)"
          />
          <text x="58" y="55" textAnchor="middle" fontSize="24" fontFamily="var(--serif)" fill="var(--ink)">
            {percentage}%
          </text>
          <text x="58" y="72" textAnchor="middle" fontSize="9" fill="var(--ink-2)" letterSpacing="0.08em">
            ACCURACY
          </text>
        </svg>
        <div>
          <div className="eyebrow" style={{ marginBottom: 6 }}><span className="rule" /> Session complete</div>
          <h2 style={{ marginBottom: 8 }}>
            {summary.correct} of {summary.answered} correct
          </h2>
          <div className="row" style={{ gap: 18, fontSize: '0.83rem', color: 'var(--ink-2)' }}>
            <span><strong style={{ color: 'var(--ink)' }}>{summary.earnedMarks}</strong> / {summary.totalMarks} marks</span>
            <span>{formatDuration(summary.durationMs)}</span>
            <span>{summary.questionCount} question{summary.questionCount === 1 ? '' : 's'}</span>
            {summary.timed ? <span>Timed mode</span> : null}
          </div>
          <div className="btn-row" style={{ marginTop: 16 }}>
            {incorrect.length > 0 && onRetryIncorrect ? (
              <Button variant="primary" onClick={onRetryIncorrect}>
                Retry {incorrect.length} incorrect question{incorrect.length === 1 ? '' : 's'}
              </Button>
            ) : null}
            <Button onClick={onRetry}>New session</Button>
          </div>
        </div>
      </div>

      {byModule.size > 1 ? (
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Module performance</h3>
              <p>Calculated from this session only.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr><th>Module</th><th className="num">Questions</th><th className="num">Correct</th><th className="num">Marks</th><th className="num">Accuracy</th></tr>
              </thead>
              <tbody>
                {[...byModule.entries()].map(([id, entry]) => (
                  <tr key={id}>
                    <td>{entry.name}</td>
                    <td className="num">{entry.total}</td>
                    <td className="num">{entry.correct}</td>
                    <td className="num">{entry.earned}/{entry.marks}</td>
                    <td className="num">{Math.round((entry.correct / entry.total) * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="grid-2">
        <div className="panel">
          <div className="panel-head"><h3>Topic performance</h3></div>
          <div className="stack tight">
            {[...byTopic.entries()].map(([key, entry]) => (
              <div key={key}>
                <div className="progress-row">
                  <span>{entry.title} <span className="tiny muted">· {entry.module}</span></span>
                  <span className="tabular">{entry.correct}/{entry.total}</span>
                </div>
                <ProgressBar value={(entry.correct / entry.total) * 100} success={entry.correct / entry.total >= 0.7} />
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><h3>What to do next</h3></div>
          {incorrect.length === 0 ? (
            <p className="small muted">
              Every answer was correct. Move to a harder difficulty or a new topic to keep the session productive.
            </p>
          ) : (
            <ul className="small" style={{ color: 'var(--ink-2)' }}>
              <li>Read the worked solution for each incorrect answer below.</li>
              <li>Retry only the incorrect questions while the method is fresh.</li>
              <li>Revisit the formula reference for this topic before the next session.</li>
            </ul>
          )}
        </div>
      </div>

      <div>
        <div className="section-head">
          <h2>Question review</h2>
          <span className="section-note">{records.length} answered</span>
        </div>
        <div className="result-list">
          {records.map((record, i) => {
            const key = `${record.question.id}-${i}`;
            const open = openSolution === key;
            return (
              <div className="result-item" key={key}>
                <details
                  open={open}
                  onToggle={(event) => {
                    const isOpen = (event.target as HTMLDetailsElement).open;
                    setOpenSolution(isOpen ? key : openSolution === key ? null : openSolution);
                  }}
                >
                  <summary>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 18, height: 18, borderRadius: '50%', display: 'grid', placeItems: 'center',
                        background: record.correct ? 'var(--success-wash)' : 'var(--danger-wash)',
                        color: record.correct ? 'var(--success)' : 'var(--danger)',
                        fontSize: 11, fontWeight: 700, flex: 'none',
                      }}
                    >
                      {record.correct ? '✓' : '✕'}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span className="tiny muted">Q{i + 1} · {record.question.topicTitle}</span>
                      <span style={{ display: 'block' }}>
                        <MathText text={record.question.prompt} />
                      </span>
                    </span>
                  </summary>
                  <div className="result-body">
                    <div className="small" style={{ margin: '10px 0' }}>
                      Your answer: <span className="mono">{record.raw || '—'}</span>
                      <br />
                      Expected: <span className="mono">{expectedAnswerText(record.question)}</span>
                    </div>
                    <TutorLauncher
                      context={{
                        classId: classOfModule(record.question.moduleId),
                        moduleId: record.question.moduleId,
                        topicTitle: record.question.topicTitle,
                        question: record.question,
                        studentAnswer: record.raw,
                        result: { correct: record.correct },
                      }}
                      label="Ask the tutor about this question"
                      size="sm"
                    />
                    <ol className="small" style={{ margin: 0 }}>
                      {record.question.solution.map((step, stepIndex) => (
                        <li key={stepIndex} style={{ marginBottom: 8 }}>
                          <strong>{step.title}</strong>
                          {step.detail ? <div className="muted">{step.detail}</div> : null}
                          {step.latex ? (
                            <div style={{ marginTop: 4 }}>
                              <MathText text={`$${step.latex}$`} />
                            </div>
                          ) : null}
                        </li>
                      ))}
                    </ol>
                  </div>
                </details>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
