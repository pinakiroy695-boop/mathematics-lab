import { useEffect, useMemo, useState } from 'react';
import { useClass } from '../classes/ClassProvider';
import { useProgress } from '../progress/ProgressProvider';
import { weakTopics } from '../progress/statistics';
import { PracticeConfig, PracticeMode, QuestionType, Difficulty } from '../types';
import { DIFFICULTIES, QUESTION_TYPE_LABELS } from '../types';
import { Badge, Button, Callout, EmptyState, NumberField, Panel, SectionHead, Toggle } from '../components/ui';
import { PracticeSession } from '../components/practice/PracticeSession';
import { navigate } from '../app/router';
import { ErrorBoundary } from '../components/errors/ErrorBoundary';

export function PracticeCentrePage() {
  const { data, preferences, topics } = useProgress();
  const { modules: curriculum, info } = useClass();
  const [mode, setMode] = useState<PracticeMode>('mixed');
  const [selectedModules, setSelectedModules] = useState<string[]>(curriculum.map((m) => m.id));
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [difficulties, setDifficulties] = useState<Difficulty[]>([preferences.defaultDifficulty]);
  const [types, setTypes] = useState<QuestionType[]>([]);
  const [count, setCount] = useState('10');
  const [timed, setTimed] = useState(false);
  const [minutes, setMinutes] = useState('10');
  const [sessionConfig, setSessionConfig] = useState<PracticeConfig | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const [sessionOptions, setSessionOptions] = useState<{ difficultyForTopic?: Record<string, Difficulty> } | undefined>();
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedModules(curriculum.map((m) => m.id));
    setSelectedTopics([]);
    setSessionConfig(null);
  }, [curriculum]);

  const weak = weakTopics(data, 8, curriculum);
  const incorrectPool = Object.values(data.mistakes);
  // Adaptive rule, shown to the student: no data or below 50% → easy,
  // 50–79% → medium, 80% or more → hard.
  const adaptiveMap = useMemo(() => {
    const map: Record<string, Difficulty> = {};
    curriculum.forEach((module) => {
      module.topics.forEach((topic) => {
        const key = `${module.id}:${topic.id}`;
        const stat = topics.find((t) => t.topicId === key);
        if (!stat || stat.attempted === 0) map[key] = 'easy';
        else if (stat.accuracy < 50) map[key] = 'easy';
        else if (stat.accuracy < 80) map[key] = 'medium';
        else map[key] = 'hard';
      });
    });
    return map;
  }, [curriculum, topics]);
  const topicOptions = useMemo(
    () => curriculum.filter((m) => selectedModules.includes(m.id)).flatMap((m) => m.topics.map((t) => ({ module: m, topic: t }))),
    [selectedModules, curriculum],
  );

  const toggle = <T,>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const startSession = () => {
    const numericCount = Number(count);
    if (!Number.isInteger(numericCount) || numericCount < 1 || numericCount > 50) {
      setError('Choose between 1 and 50 questions.');
      return;
    }
    if (difficulties.length === 0) {
      setError('Select at least one difficulty.');
      return;
    }
    const limit = Number(minutes) * 60;
    if (timed && (!Number.isFinite(limit) || limit < 60)) {
      setError('Timed practice needs at least one minute.');
      return;
    }
    if (selectedModules.length === 0) {
      setError('Select at least one module.');
      return;
    }
    setError('');

    let config: PracticeConfig = {
      mode,
      modules: selectedModules as PracticeConfig['modules'],
      topics: selectedTopics,
      difficulties,
      types,
      count: numericCount,
      timed,
      timeLimitSec: timed ? limit : undefined,
      feedback: 'immediate',
      allowRetry: true,
    };

    if (mode === 'quick') {
      config = { ...config, difficulties: ['easy', 'medium'], count: Math.min(numericCount, 8), timed: false, timeLimitSec: undefined };
    }
    if (mode === 'adaptive') {
      config = { ...config, difficulties: ['easy', 'medium', 'hard'], adaptive: true };
    }
    if (mode === 'challenge') {
      config = { ...config, difficulties: ['hard'], count: Math.min(numericCount, 10) };
    }
    setSessionOptions(mode === 'adaptive' ? { difficultyForTopic: adaptiveMap } : undefined);

    if (mode === 'weak') {
      if (weak.length === 0) {
        setError('No weak topics yet. Attempt at least three questions in a topic and fall below 70% accuracy to create one.');
        return;
      }
      config = {
        ...config,
        topics: weak.map((t) => t.topicId),
        modules: [...new Set(weak.map((t) => t.moduleId))],
      };
    }
    if (mode === 'incorrect') {
      if (incorrectPool.length === 0) {
        setError('You have no incorrect questions stored. Complete a practice session first.');
        return;
      }
      config = { ...config, count: Math.min(numericCount, incorrectPool.length) };
    }

    setSessionConfig(config);
    setSessionKey((k) => k + 1);
  };

  const pool = mode === 'incorrect' ? incorrectPool : undefined;

  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> Practice centre · {info.label}</div>
        <h1>Build a practice session</h1>
        <p>
          Choose what to practise. Each session makes new questions with verified answers, and marks each
          submission once.
        </p>
      </header>

      <div className="settings-grid">
        <div className="stack">
          <Panel>
            <div className="panel-head">
              <div>
                <h3>Session type</h3>
                <p>Weak-topic and retry modes use your real activity.</p>
              </div>
            </div>
            <div className="choice-list" style={{ marginTop: 0 }}>
              {([
                ['quick', 'Quick practice', 'Up to 8 questions, hints and immediate feedback.'],
                ['topic', 'Topic practice', 'Limit the session to particular topics.'],
                ['mixed', 'Mixed practice', 'Questions from every topic you select, spread across modules.'],
                ['adaptive', 'Adaptive practice', 'Difficulty follows your real accuracy: under 50% easy, 50–79% medium, 80%+ hard.'],
                ['weak', 'Weak-topic practice', `Currently ${weak.length} topic${weak.length === 1 ? '' : 's'} under 70%.`],
                ['incorrect', 'Error revision', `${incorrectPool.length} stored question${incorrectPool.length === 1 ? '' : 's'} to retry.`],
                ['challenge', 'Challenge mode', 'Hard multi-step questions within the ICSE boundary.'],
                ['revision', 'Mixed revision', 'A balanced mix that prevents one module dominating.'],
              ] as const).map(([id, label, note]) => (
                <button
                  key={id}
                  type="button"
                  className={`choice ${mode === id ? 'selected' : ''}`.trim()}
                  onClick={() => { setMode(id); setError(''); }}
                >
                  <span className="choice-letter">{mode === id ? '●' : '○'}</span>
                  <span>
                    <strong style={{ fontWeight: 600 }}>{label}</strong>
                    <span className="tiny muted" style={{ display: 'block' }}>{note}</span>
                  </span>
                </button>
              ))}
            </div>
          </Panel>

          <Panel>
            <div className="panel-head">
              <div>
                <h3>Modules and topics</h3>
                <p>Nothing selected means the whole module.</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => { setSelectedModules(curriculum.map((m) => m.id)); setSelectedTopics([]); }}>
                Select all
              </Button>
            </div>
            <div className="row" style={{ gap: 6, marginBottom: 12 }}>
              {curriculum.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`chip ${selectedModules.includes(m.id) ? 'active' : ''}`.trim()}
                  onClick={() => {
                    setSelectedModules((prev) => toggle(prev, m.id));
                    setSelectedTopics((prev) => prev.filter((t) => !t.startsWith(`${m.id}:`)));
                  }}
                >
                  {m.name}
                </button>
              ))}
            </div>
            {topicOptions.length > 0 ? (
              <>
                <div className="tiny muted" style={{ marginBottom: 6 }}>Topics (optional)</div>
                <div className="row" style={{ gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                  {topicOptions.map(({ module, topic }) => {
                    const key = `${module.id}:${topic.id}`;
                    const stat = topics.find((t) => t.topicId === key);
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`chip ${selectedTopics.includes(key) ? 'active' : ''} ${stat?.completed ? 'complete' : ''}`.trim()}
                        onClick={() => setSelectedTopics((prev) => toggle(prev, key))}
                      >
                        {topic.title}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}
          </Panel>

          <Panel>
            <div className="panel-head"><h3>Difficulty and question type</h3></div>
            <div className="row" style={{ gap: 6, marginBottom: 12 }}>
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`chip ${difficulties.includes(d) ? 'active' : ''}`.trim()}
                  onClick={() => setDifficulties((prev) => toggle(prev, d))}
                >
                  {d[0].toUpperCase() + d.slice(1)}
                </button>
              ))}
            </div>
            <div className="row" style={{ gap: 6 }}>
              {Object.entries(QUESTION_TYPE_LABELS).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`chip ${types.includes(key as QuestionType) ? 'active' : ''}`.trim()}
                  onClick={() => setTypes((prev) => toggle(prev, key as QuestionType))}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="tiny muted" style={{ marginTop: 8 }}>
              With no type selected, every available type is included.
            </p>
          </Panel>
        </div>

        <div className="stack">
          <Panel>
            <div className="panel-head"><h3>Session settings</h3></div>
            <div className="stack tight">
              <NumberField label="Number of questions" value={count} onChange={setCount} min={1} max={50} hint="Between 1 and 50." />
              <Toggle label="Timed practice" checked={timed} onChange={setTimed} description="Untimed practice is never penalised for time." />
              {timed ? <NumberField label="Time limit (minutes)" value={minutes} onChange={setMinutes} min={1} max={60} /> : null}
            </div>
            {error ? <Callout tone="error">{error}</Callout> : null}
            <Button variant="primary" size="lg" onClick={startSession} className="" >
              Start session
            </Button>
            <p className="tiny muted" style={{ marginTop: 8 }}>
              {selectedTopics.length > 0
                ? `${selectedTopics.length} topic${selectedTopics.length === 1 ? '' : 's'} selected`
                : `${selectedModules.length} module${selectedModules.length === 1 ? '' : 's'} selected`}
              {' · '}{count || 0} questions
            </p>
          </Panel>

          <Panel>
            <div className="panel-head"><h3>Your stored revision pool</h3></div>
            {incorrectPool.length === 0 ? (
              <p className="small muted">Incorrect answers are saved automatically and appear here for retry.</p>
            ) : (
              <>
                <div className="row between" style={{ marginBottom: 8 }}>
                  <span className="small">Questions to revisit</span>
                  <Badge tone="danger">{incorrectPool.length}</Badge>
                </div>
                <div className="stack tight">
                  {incorrectPool.slice(0, 4).map((q) => (
                    <div key={q.id} className="tiny muted" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 6 }}>
                      {q.topicTitle}: {q.prompt.replace(/\$/g, '').slice(0, 80)}
                    </div>
                  ))}
                </div>
                <Button size="sm" variant="ghost" onClick={() => navigate('/revision')}>Open revision centre</Button>
              </>
            )}
          </Panel>

          <Panel>
            <div className="panel-head">
              <div>
                <h3>Tests and mock examinations</h3>
                <p>Topic, module, full-class and timed mock papers use a separate marked interface.</p>
              </div>
            </div>
            <Button size="sm" variant="secondary" onClick={() => navigate('/exam')}>Open examination practice</Button>
          </Panel>

          <Panel>
            <div className="panel-head"><h3>Saved bookmarks</h3></div>
            <div className="row between">
              <span className="small">Bookmarked items</span>
              <Badge tone="outline">{data.bookmarks.length}</Badge>
            </div>
            <Button size="sm" variant="ghost" onClick={() => navigate('/revision')}>View revision centre</Button>
          </Panel>
        </div>
      </div>

      <div style={{ marginTop: 30 }}>
        <SectionHead title="Session" note={sessionConfig ? 'Answers are marked as soon as you check them.' : 'Configure and start a session above.'} />
        {sessionConfig ? (
          <ErrorBoundary compact scope="practice-centre" resetKey={String(sessionKey)}>
            <PracticeSession
              key={sessionKey}
              config={sessionConfig}
              pool={pool}
              buildOptions={sessionOptions}
              autoStart
              compactIntro
            />
          </ErrorBoundary>
        ) : (
          <EmptyState
            title="No active session"
            action={<Button onClick={() => navigate(`/module/${info.firstModuleId}`)}>Study a topic first</Button>}
          >
            Choose a mode, modules and difficulty, then press Start session. The first question will appear here.
          </EmptyState>
        )}
      </div>
    </>
  );
}
