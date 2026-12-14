import { useEffect, useState } from 'react';
import { useClass } from '../classes/ClassProvider';
import { buildExamPaper, type ExamSection } from '../classes/exam';
import { ModuleId, PracticeConfig, Question } from '../types';
import { PracticeSession } from '../components/practice/PracticeSession';
import { Badge, Button, Callout, EmptyState, NumberField, Panel, SelectField } from '../components/ui';
import GooeyNav from '../components/ui/GooeyNav';
import { useResolvedTheme } from '../app/useResolvedTheme';
import { loadSession } from '../practice/session/persistence';
import { ErrorBoundary } from '../components/errors/ErrorBoundary';

const SECTION_TEMPLATE: ExamSection[] = [
  { id: 'A', label: 'Section A: Objective', difficulty: 'easy', count: 5, marks: 1 },
  { id: 'B', label: 'Section B: Short answer', difficulty: 'medium', count: 4, marks: 2 },
  { id: 'C', label: 'Section C: Longer calculation', difficulty: 'hard', count: 2, marks: 3 },
];

type PaperKind = 'topic' | 'module' | 'full' | 'mock';

interface ActivePaper {
  config: PracticeConfig;
  questions?: Question[];
  startedAt: number;
}

export function ExamPage() {
  const { modules, info, classId } = useClass();
  const [kind, setKind] = useState<PaperKind>('mock');
  const [moduleId, setModuleId] = useState(modules[0]?.id ?? 'ns');
  const [topicId, setTopicId] = useState(modules[0]?.topics[0]?.id ?? 'integers');
  const [minutes, setMinutes] = useState('45');
  const [counts, setCounts] = useState({ A: '5', B: '4', C: '2' });
  const [paper, setPaper] = useState<ActivePaper | null>(null);
  const [error, setError] = useState('');
  const [resumed, setResumed] = useState<PracticeConfig | null>(null);

  const activeModule = modules.find((m) => m.id === moduleId) ?? modules[0];
  const theme = useResolvedTheme();
  const paperTypes: { id: PaperKind; label: string; note: string }[] = [
    { id: 'mock', label: 'Mock examination', note: 'Full paper, realistic instructions, no hints or feedback until submission.' },
    { id: 'topic', label: 'Topic test', note: 'One topic, sectioned paper.' },
    { id: 'module', label: 'Module test', note: 'A whole module, mixed topics.' },
    { id: 'full', label: `Full ${info.label} test`, note: 'Every enabled module in this class.' },
  ];

  // A mock paper is restored by the session engine after a refresh.
  useEffect(() => {
    const stored = loadSession(classId);
    if (stored && stored.config.mode === 'mock') setResumed(stored.config);
    else setResumed(null);
  }, [classId]);

  useEffect(() => {
    if (!activeModule) return;
    if (!activeModule.topics.some((t) => t.id === topicId)) {
      setTopicId(activeModule.topics[0]?.id ?? '');
    }
  }, [activeModule, topicId]);

  const sections = SECTION_TEMPLATE.map((section) => ({
    ...section,
    count: Math.max(0, Math.min(15, Number(counts[section.id as 'A' | 'B' | 'C']) || 0)),
  }));
  const totalMarks = sections.reduce((sum, s) => sum + s.count * s.marks, 0);
  const totalQuestions = sections.reduce((sum, s) => sum + s.count, 0);

  const start = () => {
    if (!activeModule) return;
    if (totalQuestions === 0) {
      setError('Include at least one question.');
      return;
    }
    const duration = Number(minutes);
    if (!Number.isFinite(duration) || duration < 1 || duration > 180) {
      setError('Choose a duration between 1 and 180 minutes.');
      return;
    }
    const modulesForPaper = kind === 'full' || kind === 'mock' ? modules : [activeModule];
    const built = buildExamPaper(modulesForPaper, sections, {
      topics: kind === 'topic' ? [`${activeModule.id}:${topicId}`] : [],
    });
    if (built.questions.length === 0) {
      setError('No questions could be built for this selection. Widen the topic or section counts.');
      return;
    }
    const config: PracticeConfig = {
      mode: 'mock',
      modules: modulesForPaper.map((m) => m.id),
      topics: kind === 'topic' ? [`${activeModule.id}:${topicId}`] : [],
      difficulties: ['easy', 'medium', 'hard'],
      types: [],
      count: built.questions.length,
      timed: true,
      timeLimitSec: (kind === 'mock' ? Math.max(duration, 30) : duration) * 60,
      feedback: 'delayed',
      allowRetry: false,
    };
    setError('');
    setResumed(null);
    setPaper({ config, questions: built.questions, startedAt: Date.now() });
  };

  if (resumed) {
    return (
      <>
        <header className="page-head">
          <div className="eyebrow"><span className="rule" /> Examination · {info.label}</div>
          <h1>Examination in progress</h1>
          <p>Your paper, answers, flags and the original deadline came back after the page reloaded.</p>
        </header>
        <ErrorBoundary compact scope="exam-resumed" resetKey="exam-resumed">
          <PracticeSession config={resumed} autoStart title="Mock examination" />
        </ErrorBoundary>
      </>
    );
  }

  if (paper) {
    return (
      <>
        <header className="page-head">
          <div className="eyebrow"><span className="rule" /> Examination practice · {info.label}</div>
          <h1>{kind === 'mock' ? 'Mock examination' : 'Examination paper'}</h1>
          <p>
            {paper.config.count} questions · {totalMarks} marks · {Math.round((paper.config.timeLimitSec ?? 0) / 60)} minutes.
            Answers are marked when you submit the paper.
          </p>
        </header>
        <ErrorBoundary compact scope="exam-paper" resetKey={String(paper.startedAt)}>
          <PracticeSession
            key={paper.startedAt}
            config={paper.config}
            presetQuestions={paper.questions}
            autoStart
            allowRetryIncorrect={false}
            onRetryRequest={() => { setPaper(null); }}
          />
        </ErrorBoundary>
      </>
    );
  }

  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> Examination practice · {info.label}</div>
        <h1>Exam practice</h1>
        <p>
          Build a topic test, a module test, a full {info.label} paper or a timed mock examination. Every paper comes
          from the verified question engine and is not an official CISCE paper.
        </p>
      </header>

      <div className="settings-grid">
        <div className="stack">
          <Panel>
            <div className="panel-head"><h3>Paper type</h3></div>
            <GooeyNav
              items={paperTypes.map((entry) => ({ label: entry.label }))}
              activeIndex={Math.max(0, paperTypes.findIndex((entry) => entry.id === kind))}
              onChange={(index) => setKind(paperTypes[index].id)}
              theme={theme === 'light' ? 'light' : 'dark'}
              size="sm"
              frame
              particleCount={12}
              spread={46}
              animationTime={540}
              timeVariance={240}
              gooeyness={0.48}
              wobble={0.5}
            />
            <p className="tiny muted" style={{ marginTop: 10 }}>
              {paperTypes.find((entry) => entry.id === kind)?.note}
            </p>
            {kind === 'topic' || kind === 'module' ? (
              <div style={{ marginTop: 14 }}>
                <SelectField
                  label="Module"
                  value={moduleId}
                  onChange={(value) => setModuleId(value as ModuleId)}
                  options={modules.map((m) => ({ value: m.id, label: m.name }))}
                />
                {kind === 'topic' ? (
                  <SelectField
                    label="Topic"
                    value={topicId}
                    onChange={setTopicId}
                    options={(activeModule?.topics ?? []).map((t) => ({ value: t.id, label: t.title }))}
                  />
                ) : null}
              </div>
            ) : null}
          </Panel>

          <Panel>
            <div className="panel-head">
              <div>
                <h3>Paper structure</h3>
                <p>Marks are fixed per section; questions are drawn and validated to match.</p>
              </div>
              <Badge tone="outline">{totalMarks} marks</Badge>
            </div>
            <table className="c7-table" style={{ marginBottom: 12 }}>
              <thead>
                <tr><th scope="col">Section</th><th scope="col">Marks each</th><th scope="col">Questions</th><th scope="col">Total</th></tr>
              </thead>
              <tbody>
                {sections.map((section) => (
                  <tr key={section.id}>
                    <td>{section.label}</td>
                    <td>{section.marks}</td>
                    <td>{section.count}</td>
                    <td>{section.count * section.marks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="grid-3">
              {(['A', 'B', 'C'] as const).map((id) => (
                <NumberField
                  key={id}
                  label={`Section ${id} questions`}
                  value={counts[id]}
                  onChange={(v) => setCounts((prev) => ({ ...prev, [id]: v }))}
                  min={0}
                  max={15}
                />
              ))}
            </div>
          </Panel>
        </div>

        <div className="stack">
          <Panel>
            <div className="panel-head"><h3>Duration</h3></div>
            <NumberField
              label="Minutes allowed"
              value={minutes}
              onChange={setMinutes}
              min={1}
              max={180}
              hint="The deadline is stored, so a refresh does not reset the clock."
            />
            <div className="mini-stat"><span>Questions</span><strong>{totalQuestions}</strong></div>
            <div className="mini-stat"><span>Marks</span><strong>{totalMarks}</strong></div>
            <div className="mini-stat"><span>Feedback</span><strong>After submission</strong></div>
            {error ? <Callout tone="error">{error}</Callout> : null}
            <Button variant="primary" size="lg" onClick={start} disabled={totalQuestions === 0}>
              Start paper
            </Button>
          </Panel>
          <Panel>
            <div className="panel-head"><h3>Examination instructions</h3></div>
            <ul className="small" style={{ color: 'var(--ink-2)', paddingLeft: 16 }}>
              <li>The paper has three sections. Section A is objective, Section B short answer and Section C longer calculation.</li>
              <li>Answers save automatically. You can move between questions and flag any for review.</li>
              <li>No hints, worked solutions or tutor answers are available during the paper.</li>
              <li>The timer is calculated from a stored deadline; leaving or refreshing the page does not pause it.</li>
              <li>Answers are marked in one pass when you submit, with partial credit where a question has parts.</li>
              <li>These papers are generated for practice. They are not official CISCE question papers.</li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

export function ExamEmptyState() {
  return <EmptyState title="Exam practice is unavailable">Turn on at least one topic in Settings → Curriculum.</EmptyState>;
}
