import { useEffect, useMemo, useState } from 'react';
import { useClass } from '../classes/ClassProvider';
import { CHALLENGES, OLYMPIAD_LEVEL_LABEL } from '../classes/class7/olympiad';
import { Badge, Button, Callout, EmptyState, Panel, ProgressBar, SectionHead, Stat } from '../components/ui';
import { MathText } from '../components/shared/MathText';

type Phase = 'setup' | 'running' | 'done';

const ROUND_SIZE = 6;
const ROUND_SECONDS = 12 * 60;

export function OlympiadPage() {
  const { classId } = useClass();
  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [phase, setPhase] = useState<Phase>('setup');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [seconds, setSeconds] = useState(ROUND_SECONDS);
  const [results, setResults] = useState<{ correct: number; total: number; seconds: number } | null>(null);

  const pool = useMemo(() => CHALLENGES.filter((c) => c.level === level).slice(0, ROUND_SIZE), [level]);

  const finish = () => {
    const correct = pool.filter((challenge) => answers[challenge.id] === challenge.correct).length;
    setResults({ correct, total: pool.length, seconds: ROUND_SECONDS - seconds });
    setPhase('done');
  };

  const start = () => {
    setAnswers({});
    setIndex(0);
    setSeconds(ROUND_SECONDS);
    setResults(null);
    setPhase('running');
  };

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'running' && seconds === 0) {
      const correct = pool.filter((challenge) => answers[challenge.id] === challenge.correct).length;
      setResults({ correct, total: pool.length, seconds: ROUND_SECONDS });
      setPhase('done');
    }
  }, [phase, seconds, pool, answers]);

  if (classId !== '7') {
    return (
      <EmptyState title="Olympiad foundation is part of Class 7">
        Switch to Class 7 to open the reasoning rounds. Class 8 practice stays exactly where it was.
      </EmptyState>
    );
  }

  const challenge = pool[index];
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> Olympiad foundation · Class 7</div>
        <h1>Reasoning rounds</h1>
        <p>
          Extra practice if you want it: patterns, divisibility, logic and multi-step problems. These scores stay
          apart from your ICSE progress and never change your practice accuracy.
        </p>
      </header>

      {phase === 'setup' ? (
        <div className="settings-grid">
          <div className="stack">
            <Panel>
              <div className="panel-head"><h3>Choose a level</h3></div>
              {([1, 2, 3] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`choice ${level === id ? 'selected' : ''}`.trim()}
                  onClick={() => setLevel(id)}
                >
                  <span className="choice-letter">{level === id ? '●' : '○'}</span>
                  <span>
                    <strong style={{ fontWeight: 600 }}>{OLYMPIAD_LEVEL_LABEL[id]}</strong>
                    <span className="tiny muted" style={{ display: 'block' }}>
                      {CHALLENGES.filter((c) => c.level === id).length} challenges available
                    </span>
                  </span>
                </button>
              ))}
            </Panel>
            <Panel>
              <div className="panel-head"><h3>Round rules</h3></div>
              <ul className="small" style={{ color: 'var(--ink-2)', paddingLeft: 16 }}>
                <li>{ROUND_SIZE} questions in {ROUND_SECONDS / 60} minutes.</li>
                <li>Every question is multiple choice; the explanation appears after submission.</li>
                <li>No hints are given. The point is to reason under a little pressure.</li>
                <li>Scores are not added to school progress.</li>
              </ul>
            </Panel>
          </div>
          <div className="stack">
            <Panel>
              <div className="panel-head"><h3>Ready?</h3></div>
              <div className="mini-stat"><span>Level</span><strong>{OLYMPIAD_LEVEL_LABEL[level]}</strong></div>
              <div className="mini-stat"><span>Questions</span><strong>{pool.length}</strong></div>
              <div className="mini-stat"><span>Time</span><strong>{ROUND_SECONDS / 60} min</strong></div>
              <Button variant="primary" size="lg" onClick={start}>Start round</Button>
            </Panel>
            <Callout tone="info">
              Olympiad questions often need one idea beyond the textbook. If a challenge feels impossible, read the
              explanation, then try the level again. Repetition is part of the training.
            </Callout>
          </div>
        </div>
      ) : null}

      {phase === 'running' && challenge ? (
        <div className="stack">
          <div className="panel exam-bar">
            <div className="row" style={{ gap: 14 }}>
              <Badge tone={seconds < 120 ? 'danger' : 'outline'}>Time {clock}</Badge>
              <span className="small muted">Question {index + 1} of {pool.length}</span>
              <span className="small muted">{Object.keys(answers).length} answered</span>
            </div>
            <Button variant="primary" onClick={finish}>Finish round</Button>
          </div>

          <Panel>
            <div className="row between" style={{ marginBottom: 10 }}>
              <Badge tone="outline">{challenge.topic}</Badge>
              <span className="tiny muted">Level {challenge.level}</span>
            </div>
            <div style={{ fontSize: '1rem', lineHeight: 1.75 }}>
              <MathText text={challenge.prompt} />
            </div>
            <div className="stack tight" style={{ marginTop: 16 }}>
              {challenge.choices.map((choice, i) => (
                <label key={choice} className="exam-option">
                  <input
                    type="radio"
                    name={challenge.id}
                    checked={answers[challenge.id] === i}
                    onChange={() => setAnswers((prev) => ({ ...prev, [challenge.id]: i }))}
                  />
                  <span><MathText text={choice} /></span>
                </label>
              ))}
            </div>
            <div className="row between" style={{ marginTop: 16 }}>
              <Button onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>Previous</Button>
              <Button onClick={() => setIndex((i) => Math.min(pool.length - 1, i + 1))} disabled={index === pool.length - 1}>Next</Button>
            </div>
            <ProgressBar value={((index + 1) / pool.length) * 100} />
          </Panel>
        </div>
      ) : null}

      {phase === 'done' && results ? (
        <div className="stack loose">
          <SectionHead title="Round result" note="Olympiad only. Not included in school progress." />
          <div className="stat-grid">
            <Stat value={results.correct} label={`Correct out of ${results.total}`} />
            <Stat value={Math.round((results.correct / results.total) * 100)} suffix="%" label="Round score" />
            <Stat value={Math.floor(results.seconds / 60)} suffix="m" label="Time used" />
            <Stat value={pool.length - results.correct} label="To review" />
          </div>
          <div className="stack">
            {pool.map((item) => {
              const chosen = answers[item.id];
              const right = chosen === item.correct;
              return (
                <Panel key={item.id}>
                  <div className="row between" style={{ marginBottom: 6 }}>
                    <Badge tone={right ? 'success' : 'danger'}>{right ? 'Correct' : chosen === undefined ? 'Not answered' : 'Incorrect'}</Badge>
                    <span className="tiny muted">{item.topic}</span>
                  </div>
                  <p className="small" style={{ fontWeight: 550 }}><MathText text={item.prompt} /></p>
                  <p className="small muted" style={{ marginTop: 6 }}>
                    Correct answer: <strong>{item.choices[item.correct]}</strong>
                  </p>
                  <div className="callout" style={{ marginTop: 8 }}>{item.why}</div>
                </Panel>
              );
            })}
          </div>
          <div className="row">
            <Button variant="primary" onClick={() => setPhase('setup')}>Choose another level</Button>
            <Button onClick={start}>Retry this level</Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
