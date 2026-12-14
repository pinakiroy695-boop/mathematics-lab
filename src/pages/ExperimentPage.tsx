import { useEffect } from 'react';
import { Link, navigate } from '../app/router';
import { useClass } from '../classes/ClassProvider';
import { useProgress } from '../progress/ProgressProvider';
import { Badge, Button, EmptyState } from '../components/ui';
import { ErrorBoundary } from '../components/errors/ErrorBoundary';
import { getExperiment, LAB_CATEGORIES } from '../lab/catalog';
import { EXPERIMENT_VIEWS } from '../lab/experiments';

export function ExperimentPage({ experimentId, from }: { experimentId: string; from?: string }) {
  const { classId, setClass, info } = useClass();
  const { data, markLabOpened, markLabCompleted } = useProgress();
  const experiment = getExperiment(experimentId);
  const View = experiment ? EXPERIMENT_VIEWS[experiment.id] : undefined;

  // A direct address must switch to the class that owns the experiment before
  // progress is written, even if the page is opened outside the normal router.
  useEffect(() => {
    if (experiment && experiment.classId !== classId) setClass(experiment.classId);
  }, [experiment, classId, setClass]);

  useEffect(() => {
    if (experiment) markLabOpened(experiment.id);
  }, [experiment, markLabOpened]);

  if (!experiment) {
    return (
      <EmptyState
        title="Experiment not found"
        action={<Button onClick={() => navigate('/lab')}>Back to the laboratory</Button>}
      >
        That experiment does not exist. Choose one from the laboratory list.
      </EmptyState>
    );
  }

  if (!View) {
    return (
      <EmptyState
        title="Experiment unavailable"
        action={<Button onClick={() => navigate('/lab')}>Back to the laboratory</Button>}
      >
        This experiment has not been published yet. The rest of the laboratory is still available.
      </EmptyState>
    );
  }

  const category = LAB_CATEGORIES[experiment.category];
  const completed = Boolean(data.lab[experiment.id]?.completedAt);
  const backHref = from ? `/${from}` : '/lab';
  const backLabel = from ? 'Back to the lesson' : 'Back to the laboratory';

  return (
    <div className="lab-page experiment-page">
      <nav className="lab-experiment-nav" aria-label="Breadcrumb">
        <Link to="/lab" className="crumb">Interactive Lab</Link>
        <span className="sep">/</span>
        <span className="crumb">{category.label}</span>
        <span className="sep">/</span>
        <span className="crumb" aria-current="page">{experiment.title}</span>
      </nav>

      <header className="lab-experiment-header">
        <div>
          <div className="lab-meta">
            <Badge tone={experiment.classId === '7' ? 'accent' : 'outline'}>
              Class {experiment.classId}
            </Badge>
            <span>{category.label}</span>
            <span aria-hidden="true">·</span>
            <span>{experiment.minutes} min</span>
            <span aria-hidden="true">·</span>
            <Badge tone={experiment.difficulty}>
              {experiment.difficulty[0].toUpperCase() + experiment.difficulty.slice(1)}
            </Badge>
            {completed ? <Badge tone="success">Completed</Badge> : null}
          </div>
          <h1>{experiment.title}</h1>
          <p>{experiment.summary}</p>
        </div>
        <div className="lab-header-actions">
          <Link to={backHref} className="btn btn-ghost btn-sm">{backLabel}</Link>
          {from ? <Link to="/lab" className="btn btn-ghost btn-sm">All experiments</Link> : null}
        </div>
      </header>

      <section className="lab-objective" aria-labelledby="experiment-objective-title">
        <strong id="experiment-objective-title">Learning objective</strong>
        <p>{experiment.objective}</p>
        <p className="small muted">
          {info.label} · {info.board}. The workspace, explanation and challenge below all use the same live values.
        </p>
      </section>

      <ErrorBoundary scope={`experiment:${experiment.id}`} resetKey={experiment.id} compact>
        <View
          completed={completed}
          onComplete={() => markLabCompleted(experiment.id)}
        />
      </ErrorBoundary>
    </div>
  );
}
