import { useEffect, useMemo, useState } from 'react';
import { MODULE_LESSONS } from '../modules';
import { useClass } from '../classes/ClassProvider';
import { Link, navigate } from '../app/router';
import { useProgress } from '../progress/ProgressProvider';
import { Badge, Button, EmptyState } from '../components/ui';
import GooeyNav from '../components/ui/GooeyNav';
import { useResolvedTheme } from '../app/useResolvedTheme';
import { GuidedExamples } from '../components/lesson/GuidedExamples';
import { LessonRail, ReviewSection, UnderstandSection } from '../components/lesson/LessonParts';
import { PracticeSession } from '../components/practice/PracticeSession';
import { ModuleId, PracticeConfig, Difficulty } from '../types';
import { TutorLauncher } from '../components/tutor/TutorLauncher';
import { ErrorBoundary } from '../components/errors/ErrorBoundary';
import { experimentForTopic } from '../lab/catalog';

const SECTIONS = [
  { id: 'understand', label: 'Understand', index: 1 },
  { id: 'explore', label: 'Explore', index: 2 },
  { id: 'examples', label: 'Guided examples', index: 3 },
  { id: 'practise', label: 'Practise', index: 4 },
  { id: 'review', label: 'Review', index: 5 },
];

const nextDifficulty = (d: Difficulty): Difficulty => (d === 'easy' ? 'medium' : 'hard');

/** Modules whose lessons are supported by a board construction activity. */
const GEOMETRY_MODULES = new Set<ModuleId>(['geo7', 'quadrilaterals', 'mensuration']);

export function LessonPage({ moduleId, topicId }: { moduleId: ModuleId; topicId: string }) {
  const { modules: classModules, classId } = useClass();
  const theme = useResolvedTheme();
  const module = classModules.find((m) => m.id === moduleId);
  const topic = module?.topics.find((t) => t.id === topicId);
  const lesson = MODULE_LESSONS[moduleId];
  const { markStudied, data, topics } = useProgress();
  const [section, setSection] = useState('understand');

  useEffect(() => {
    if (module && topic) markStudied(moduleId, topic.id);
    setSection('understand');
  }, [moduleId, topicId, module, topic, markStudied]);

  const practiceConfig = useMemo<PracticeConfig>(
    () => ({
      mode: 'topic',
      modules: [moduleId],
      topics: [`${moduleId}:${topicId}`],
      difficulties: [data.preferences.defaultDifficulty, nextDifficulty(data.preferences.defaultDifficulty)],
      types: [],
      count: 8,
      timed: false,
    }),
    [moduleId, topicId, data.preferences.defaultDifficulty],
  );

  if (!module || !topic || !lesson) {
    return (
      <EmptyState title="Topic not found" action={<Button onClick={() => navigate('/overview')}>Back to overview</Button>}>
        That lesson does not exist. Choose a module from the sidebar.
      </EmptyState>
    );
  }

  const stat = topics.find((t) => t.topicId === `${moduleId}:${topicId}`);
  const topicIndex = module.topics.findIndex((t) => t.id === topic.id);
  const labExperiment = experimentForTopic(moduleId, topic.id);

  return (
    <>
      <nav className="lesson-nav" aria-label="Breadcrumb">
        <Link to="/overview" className="crumb">Overview</Link>
        <span className="sep">/</span>
        <Link to={`/module/${moduleId}`} className="crumb">{module.name}</Link>
        <span className="sep">/</span>
        <span className="crumb" aria-current="page">{topic.title}</span>
      </nav>

      <header style={{ marginBottom: 18 }}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div>
            <div className="eyebrow">
              <span className="rule" /> Module {module.index} · Topic {topicIndex + 1} of {module.topics.length}
            </div>
            <h1>{topic.title}</h1>
            <p className="muted" style={{ marginTop: 6, maxWidth: '64ch' }}>{topic.summary}</p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            {stat?.completed ? <Badge tone="success">Complete</Badge> : <Badge tone="outline">{stat?.attempted ?? 0} attempted</Badge>}
            <Badge tone="outline">{topic.estimatedMinutes} min</Badge>
            {labExperiment ? (
              <Link
                to={`/lab/${labExperiment.id}?from=module/${moduleId}/${topic.id}`}
                className="btn btn-ghost btn-sm"
              >
                Explore in Interactive Lab
              </Link>
            ) : null}
            {classId === '8' && GEOMETRY_MODULES.has(moduleId) ? (
              <Link to="/geometry-board" className="btn btn-ghost btn-sm">
                Open Geometry Board
              </Link>
            ) : null}
            <TutorLauncher
              context={{
                classId,
                moduleId,
                moduleName: module.name,
                topicTitle: topic.title,
              }}
              label="Teach me this topic"
              variant="secondary"
              size="sm"
            />
          </div>
        </div>
      </header>

      <div className="topic-chips" role="navigation" aria-label="Topics in this module">
        {module.topics.map((t) => {
          const s = topics.find((ts) => ts.topicId === `${moduleId}:${t.id}`);
          return (
            <Link
              key={t.id}
              to={`/module/${moduleId}/${t.id}`}
              className={`chip ${t.id === topicId ? 'active' : ''} ${s?.completed ? 'complete' : ''}`.trim()}
              ariaCurrent={t.id === topicId ? 'page' : undefined}
              ariaLabel={`${t.title}${s?.completed ? ', complete' : ''}`}
            >
              {t.title}
            </Link>
          );
        })}
      </div>

      <div className="lesson-grid">
        <div>
          <div style={{ marginBottom: 18 }}>
            <GooeyNav
              items={SECTIONS.map((entry) => ({ label: entry.label }))}
              activeIndex={Math.max(0, SECTIONS.findIndex((entry) => entry.id === section))}
              onChange={(index) => setSection(SECTIONS[index].id)}
              theme={theme === 'light' ? 'light' : 'dark'}
              size="sm"
              frame
              particleCount={12}
              spread={44}
              animationTime={520}
              timeVariance={220}
              gooeyness={0.46}
              wobble={0.5}
            />
          </div>
          <div
            className="tab-panel"
            role="region"
            id={`panel-${section}`}
            aria-label={SECTIONS.find((entry) => entry.id === section)?.label ?? 'Lesson section'}
            key={`${topicId}-${section}`}
          >
            {section === 'understand' ? (
              <UnderstandSection
                module={module}
                topic={topic}
                focus={lesson.focus[topic.id] ?? topic.summary}
                sections={lesson.topicSections?.[topic.id] ?? lesson.sections}
              />
            ) : null}

            {section === 'explore' ? (
              <div className="stack">
                <div>
                  <h2>Explore</h2>
                  <p className="small muted" style={{ marginTop: 6 }}>
                    Change the controls and watch the mathematical result update. The numbers below are computed,
                    not pre-written.
                  </p>
                </div>
                <lesson.Lab topicId={topic.id} />
              </div>
            ) : null}

            {section === 'examples' ? (
              <div className="stack">
                <div>
                  <h2>Guided examples</h2>
                  <p className="small muted" style={{ marginTop: 6 }}>
                    Work through each solution step by step before trying the practice set.
                  </p>
                </div>
                <GuidedExamples moduleId={moduleId} topicId={topic.id} />
              </div>
            ) : null}

            {section === 'practise' ? (
              <div className="stack">
                <div>
                  <h2>Practise</h2>
                  <p className="small muted" style={{ marginTop: 6, maxWidth: '66ch' }}>
                    Eight questions on {topic.title.toLowerCase()}. Hints are available without penalty; the full
                    solution appears only after you submit.
                  </p>
                </div>
                <ErrorBoundary compact scope={`practice:${moduleId}:${topic.id}`} resetKey={`${moduleId}:${topic.id}`}>
                  <PracticeSession config={practiceConfig} title={`Practice: ${topic.title}`} />
                </ErrorBoundary>
              </div>
            ) : null}

            {section === 'review' ? <ReviewSection module={module} topicId={topic.id} /> : null}
          </div>
        </div>

        <LessonRail module={module} topic={topic}>
          <div className="panel">
            <div className="eyebrow" style={{ marginBottom: 8 }}>Topic progress</div>
            <div className="row between small">
              <span className="muted">Accuracy</span>
              <strong>{stat?.accuracy ?? 0}%</strong>
            </div>
            <div className="row between small" style={{ marginTop: 6 }}>
              <span className="muted">Attempted</span>
              <strong>{stat?.attempted ?? 0}</strong>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className=""
              onClick={() => setSection('practise')}
            >
              Start practice
            </Button>
          </div>
        </LessonRail>
      </div>
    </>
  );
}
