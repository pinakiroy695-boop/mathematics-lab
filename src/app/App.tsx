import { lazy, Suspense, useEffect } from 'react';
import { Link, useRoute } from './router';
import { AppShell } from '../components/layout/AppShell';
import { useClass } from '../classes/ClassProvider';
import { classOfModule } from '../classes/registry';
import { ExamPage } from '../pages/ExamPage';
import { OlympiadPage } from '../pages/OlympiadPage';
import { ReferencePage } from '../pages/ReferencePage';
import { OverviewPage } from '../pages/OverviewPage';
import { ModulePage } from '../pages/ModulePage';
import { LessonPage } from '../pages/LessonPage';
import { PracticeCentrePage } from '../pages/PracticeCentrePage';
import { RevisionCentrePage } from '../pages/RevisionCentrePage';
import { ProgressPage } from '../pages/ProgressPage';
import { SettingsPage } from '../pages/SettingsPage';
import { LandingPage } from '../pages/LandingPage';
import { ErrorBoundary } from '../components/errors/ErrorBoundary';
import { NotFoundPage, ServerErrorPage } from '../components/errors/ErrorScreens';
import { logDiagnostic } from '../lib/diagnostics';
import { getExperiment } from '../lab/catalog';

// Secondary pages are split out of the initial bundle.
const MyClassesPage = lazy(() =>
  import('../pages/MyClassesPage').then((module) => ({ default: module.MyClassesPage })),
);
const TopicsPage = lazy(() =>
  import('../pages/TopicsPage').then((module) => ({ default: module.TopicsPage })),
);
const TestHistoryPage = lazy(() =>
  import('../pages/TestHistoryPage').then((module) => ({ default: module.TestHistoryPage })),
);
const HelpPage = lazy(() =>
  import('../pages/HelpPage').then((module) => ({ default: module.HelpPage })),
);
const FaqPage = lazy(() =>
  import('../pages/FaqPage').then((module) => ({ default: module.FaqPage })),
);
const TermsPage = lazy(() =>
  import('../pages/TermsPage').then((module) => ({ default: module.TermsPage })),
);
const LabPage = lazy(() =>
  import('../pages/LabPage').then((module) => ({ default: module.LabPage })),
);
const ExperimentPage = lazy(() =>
  import('../pages/ExperimentPage').then((module) => ({ default: module.ExperimentPage })),
);
const GraphingCalculatorPage = lazy(() =>
  import('../pages/GraphingCalculatorPage').then((module) => ({ default: module.GraphingCalculatorPage })),
);
const GeometryBoardPage = lazy(() =>
  import('../pages/GeometryBoardPage').then((module) => ({ default: module.GeometryBoardPage })),
);

function ClassEightOnly({ instrument }: { instrument: string }) {
  const { setClass } = useClass();
  return (
    <section className="class-gate" aria-labelledby="class-gate-title">
      <span className="class-gate-mark" aria-hidden="true">8</span>
      <p className="eyebrow"><span className="rule" />Class 8 instrument</p>
      <h1 id="class-gate-title">{instrument} opens in Class 8.</h1>
      <p className="class-gate-body">
        The geometry board and graphing calculator are part of the Class 8 course. Switch class to
        open this instrument; your Class 7 work and progress stay exactly as they are.
      </p>
      <div className="btn-row class-gate-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={() => setClass('8')}>
          Switch to Class 8
        </button>
        <Link to="/overview" className="btn btn-lg">Back to overview</Link>
      </div>
    </section>
  );
}

function PageSkeleton() {
  return (
    <div className="page-skeleton" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading page</span>
      <div className="skeleton skeleton--title" />
      <div className="skeleton skeleton--line" />
      <div className="skeleton skeleton--card" />
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const { classId, setClass } = useClass();

  // A deep link to a module always opens the class that owns it, so progress
  // can never be recorded against the wrong class.
  useEffect(() => {
    if ('moduleId' in route) {
      const owner = classOfModule(route.moduleId);
      if (owner !== classId) setClass(owner);
      return;
    }
    // An experiment belongs to exactly one class; opening it directly must
    // never leave the class switch pointing at the other syllabus.
    if (route.name === 'experiment') {
      const experiment = getExperiment(route.experimentId);
      if (experiment && experiment.classId !== classId) setClass(experiment.classId);
    }
  }, [route, classId, setClass]);

  // Unhandled errors are logged for developers only; they never surface as raw
  // text in the interface.
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      logDiagnostic('window', event.error ?? event.message);
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      logDiagnostic('promise', event.reason);
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  if (route.name === 'home') {
    return (
      <ErrorBoundary scope="landing" resetKey="home">
        <LandingPage />
      </ErrorBoundary>
    );
  }

  const routeKey = 'moduleId' in route
    ? `${route.name}:${route.moduleId}:${'topicId' in route ? route.topicId : ''}`
    : route.name === 'experiment'
      ? `experiment:${route.experimentId}`
      : route.name;

  let page = <OverviewPage />;
  switch (route.name) {
    case 'overview':
      page = <OverviewPage />;
      break;
    case 'module':
      page = <ModulePage moduleId={route.moduleId} />;
      break;
    case 'lesson':
      page = <LessonPage moduleId={route.moduleId} topicId={route.topicId} />;
      break;
    case 'classes':
      page = <MyClassesPage />;
      break;
    case 'topics':
      page = <TopicsPage />;
      break;
    case 'practice':
      page = <PracticeCentrePage />;
      break;
    case 'revision':
      page = <RevisionCentrePage />;
      break;
    case 'exam':
      page = <ExamPage />;
      break;
    case 'history':
      page = <TestHistoryPage />;
      break;
    case 'help':
      page = <HelpPage />;
      break;
    case 'faq':
      page = <FaqPage />;
      break;
    case 'terms':
      page = <TermsPage />;
      break;
    case 'lab':
      page = <LabPage />;
      break;
    case 'graphingCalculator':
      page = classId === '8' ? <GraphingCalculatorPage /> : <ClassEightOnly instrument="Graphing Calculator" />;
      break;
    case 'geometryBoard':
      page = classId === '8' ? <GeometryBoardPage /> : <ClassEightOnly instrument="Geometry Board" />;
      break;
    case 'experiment':
      page = <ExperimentPage experimentId={route.experimentId} from={route.from} />;
      break;
    case 'olympiad':
      page = <OlympiadPage />;
      break;
    case 'reference':
      page = <ReferencePage />;
      break;
    case 'progress':
      page = <ProgressPage />;
      break;
    case 'settings':
      page = <SettingsPage />;
      break;
    case 'error':
      page = <ServerErrorPage onRetry={() => window.location.reload()} />;
      break;
    case 'notfound':
      page = <NotFoundPage path={route.path} />;
      break;
    default:
      page = <NotFoundPage />;
  }

  return (
    <AppShell route={route}>
      <div className="page-view" key={routeKey}>
        {/* The boundary sits inside the shell, so navigation stays usable even
            when a single page fails. It resets whenever the route changes. */}
        <ErrorBoundary scope={`route:${routeKey}`} resetKey={routeKey}>
          <Suspense fallback={<PageSkeleton />}>{page}</Suspense>
        </ErrorBoundary>
      </div>
    </AppShell>
  );
}
