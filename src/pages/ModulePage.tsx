import { useProgress } from '../progress/ProgressProvider';
import { useClass } from '../classes/ClassProvider';
import { getModule } from '../content/curriculum';
import { Link, navigate } from '../app/router';
import { Badge, Button, Panel, ProgressBar, SectionHead, EmptyState } from '../components/ui';
import { ModuleId } from '../types';
import { LAB_EXPERIMENTS } from '../lab/catalog';

export function ModulePage({ moduleId }: { moduleId: ModuleId }) {
  const { modules: classModules } = useClass();
  // Prefer the active class's filtered list so optional topics disabled in
  // Settings never appear (and never link to a lesson that cannot open).
  const module = classModules.find((entry) => entry.id === moduleId) ?? getModule(moduleId);
  const { modules, topics, data } = useProgress();

  if (!module) {
    return (
      <EmptyState title="Module not found" action={<Button onClick={() => navigate('/overview')}>Back to overview</Button>}>
        That module does not exist.
      </EmptyState>
    );
  }

  const stat = modules.find((m) => m.moduleId === moduleId);
  const topicStats = topics.filter((t) => t.moduleId === moduleId);
  const firstIncomplete = module.topics.find((t) => {
    const s = topicStats.find((ts) => ts.topicId === `${moduleId}:${t.id}`);
    return !s?.completed;
  });
  const studiedAt = (topicId: string) => data.studiedTopics[`${moduleId}:${topicId}`] ?? '';
  const lastStudied = [...module.topics]
    .filter((t) => studiedAt(t.id))
    .sort((a, b) => Date.parse(studiedAt(b.id)) - Date.parse(studiedAt(a.id)))[0];
  const estimated = module.topics.reduce((s, t) => s + t.estimatedMinutes, 0);
  const labExperiment = LAB_EXPERIMENTS.find((experiment) => experiment.moduleId === moduleId);

  return (
    <>
      <nav className="lesson-nav" aria-label="Breadcrumb">
        <Link to="/overview" className="crumb">Overview</Link>
        <span className="sep">/</span>
        <span className="crumb" aria-current="page">{module.name}</span>
      </nav>

      <header className="module-header">
        <div>
          <div className="module-number">
            <strong>{String(module.index).padStart(2, '0')}</strong>
            <span>{module.subtitle}</span>
          </div>
          <h1 style={{ marginTop: 10 }}>{module.name}</h1>
          <p className="lead">{module.description}</p>
          <div className="btn-row" style={{ marginTop: 18 }}>
            {lastStudied ? (
              <Button variant="primary" onClick={() => navigate(`/module/${moduleId}/${lastStudied.id}`)}>
                Resume learning
              </Button>
            ) : null}
            <Button
              variant={lastStudied ? 'secondary' : 'primary'}
              onClick={() => navigate(`/module/${moduleId}/${(firstIncomplete ?? module.topics[0]).id}`)}
            >
              {stat?.studied ? 'Continue module' : `Start learning`}
            </Button>
            <Button variant="ghost" onClick={() => navigate('/practice')}>Practise this module</Button>
            {labExperiment ? (
              <Button variant="ghost" onClick={() => navigate(`/lab/${labExperiment.id}`)}>
                Interactive Lab
              </Button>
            ) : null}
          </div>
        </div>
        <div className="module-stats">
          <div className="row between">
            <span className="small muted">Completion</span>
            <strong className="small">{stat?.completion ?? 0}%</strong>
          </div>
          <ProgressBar value={stat?.completion ?? 0} success={(stat?.completion ?? 0) === 100} />
          <div className="mini-stat"><span>Topics complete</span><strong>{stat?.completedTopics ?? 0} / {module.topics.length}</strong></div>
          <div className="mini-stat"><span>Questions attempted</span><strong>{stat?.attempted ?? 0}</strong></div>
          <div className="mini-stat"><span>Accuracy</span><strong>{stat?.accuracy ?? 0}%</strong></div>
          <div className="mini-stat"><span>Estimated time</span><strong>{estimated} min</strong></div>
        </div>
      </header>

      <div className="lesson-grid">
        <div className="stack loose">
          <section>
            <SectionHead title="Topics" note="Each topic is a full lesson. You read it, try it, work through examples, then practise." />
            <div className="topic-list">
              {module.topics.map((topic, index) => {
                const s = topicStats.find((ts) => ts.topicId === `${moduleId}:${topic.id}`);
                return (
                  <Link key={topic.id} to={`/module/${moduleId}/${topic.id}`} className="topic-row">
                    <span className="topic-row-index">{String(index + 1).padStart(2, '0')}</span>
                    <span>
                      <span className="topic-row-title">{topic.title}</span>
                      <span className="topic-row-sub">{topic.summary}</span>
                    </span>
                    <span className="row" style={{ gap: 10 }}>
                      {s?.completed ? <Badge tone="success">Complete</Badge> : s?.studied ? <Badge tone="outline">Started</Badge> : null}
                      <span className="topic-row-meta">{s?.attempted ? `${s.accuracy}% accuracy` : `${topic.estimatedMinutes} min`}</span>
                      <span className={`topic-dot ${s?.completed ? 'complete' : s?.studied ? 'studied' : ''}`.trim()} aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          <section>
            <SectionHead title="Learning objectives" />
            <Panel>
              <ul className="small" style={{ color: 'var(--ink-2)', paddingLeft: 17 }}>
                {module.objectives.map((objective) => (
                  <li key={objective} style={{ marginBottom: 7 }}>{objective}</li>
                ))}
              </ul>
            </Panel>
          </section>
        </div>

        <aside className="rail" aria-label="Module details">
          <Panel>
            <div className="eyebrow" style={{ marginBottom: 8 }}>How a topic works</div>
            <ol className="small" style={{ color: 'var(--ink-2)', paddingLeft: 16 }}>
              <li><strong style={{ color: 'var(--ink)' }}>Understand</strong>: the idea, the rule, the notation.</li>
              <li><strong style={{ color: 'var(--ink)' }}>Explore</strong>: a laboratory that runs on real calculations.</li>
              <li><strong style={{ color: 'var(--ink)' }}>Examples</strong>: worked solutions, one step at a time.</li>
              <li><strong style={{ color: 'var(--ink)' }}>Practise</strong>: fresh questions with hints and feedback.</li>
              <li><strong style={{ color: 'var(--ink)' }}>Review</strong>: formulas, common mistakes and a self-check.</li>
            </ol>
          </Panel>
          <Panel>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Completion rule</div>
            <p className="small muted">
              A topic counts as complete after six submitted questions at 70% accuracy or better. Opening the page
              does not count.
            </p>
          </Panel>
        </aside>
      </div>
    </>
  );
}
