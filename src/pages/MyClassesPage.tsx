import { useMemo } from 'react';
import { useClass } from '../classes/ClassProvider';
import { CLASSES } from '../classes/registry';
import { useProgress } from '../progress/ProgressProvider';
import { CLASS_IDS } from '../types';
import { loadAppData } from '../progress/storage';
import { computeModuleStats, computeTopicStats } from '../progress/statistics';
import { classSnapshot, continueLearning } from '../dashboard/derive';
import { Badge, Button, ProgressBar, SectionHead } from '../components/ui';
import { Link, navigate } from '../app/router';

export function MyClassesPage() {
  const { classId, modules } = useClass();
  const { data } = useProgress();

  const cards = useMemo(
    () =>
      CLASS_IDS.map((id) => {
        const classData = id === classId ? data : loadAppData(id);
        const classModules = id === classId ? modules : CLASSES[id].modules;
        const topics = computeTopicStats(classData, classModules);
        const moduleStats = computeModuleStats(classData, topics, classModules);
        const target = continueLearning(classData, classModules, topics);
        return {
          id,
          snapshot: classSnapshot(id, classData, classModules, id === classId),
          moduleStats,
          target,
        };
      }),
    [classId, data, modules],
  );

  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> Learning</div>
        <h1>My Classes</h1>
        <p>Each class keeps its own modules, topics and progress. Open one to carry on where you stopped.</p>
      </header>

      <div className="class-page-grid">
        {cards.map(({ id, snapshot, moduleStats, target }) => {
          const info = CLASSES[id];
          return (
            <section key={id} className="class-page-card" aria-labelledby={`class-${id}-heading`}>
              <div className="class-page-card__head">
                <div>
                  <span className="eyebrow" style={{ marginBottom: 4 }}>{info.board} Mathematics</span>
                  <h2 id={`class-${id}-heading`}>{info.label}</h2>
                </div>
                {id === classId ? <Badge tone="accent">Current class</Badge> : <Badge tone="outline">Switch on open</Badge>}
              </div>
              <p className="small muted">{info.statement}</p>
              <dl className="class-facts">
                <div><dt>Modules</dt><dd>{snapshot.moduleCount}</dd></div>
                <div><dt>Topics complete</dt><dd>{snapshot.completedTopics} / {snapshot.topicCount}</dd></div>
                <div><dt>Accuracy</dt><dd>{snapshot.attempted === 0 ? '—' : `${snapshot.accuracy}%`}</dd></div>
              </dl>
              <div className="row between tiny">
                <span>Completion</span>
                <span className="tabular">{snapshot.completion}%</span>
              </div>
              <ProgressBar value={snapshot.completion} label={`${info.label} completion`} />
              <div className="btn-row">
                <Button
                  variant={id === classId ? 'primary' : 'secondary'}
                  onClick={() => navigate(`/module/${target?.moduleId ?? snapshot.firstModuleId}`)}
                >
                  {snapshot.attempted === 0 ? 'Start learning' : 'Continue learning'}
                </Button>
                {target ? (
                  <Button variant="ghost" onClick={() => navigate(target.href.replace('#', ''))}>
                    Open {target.topicTitle}
                  </Button>
                ) : null}
              </div>

              <div className="class-module-table">
                {moduleStats.map((stat) => (
                  <div key={stat.moduleId} className="class-module-row">
                    <span className="class-module-row__index">{String(moduleStats.indexOf(stat) + 1).padStart(2, '0')}</span>
                    <span className="class-module-row__name">
                      <Link to={`/module/${stat.moduleId}`}>{CLASSES[id].modules.find((m) => m.id === stat.moduleId)?.name}</Link>
                      <span className="tiny muted">{stat.completedTopics} / {stat.totalTopics} topics · {stat.attempted} attempted</span>
                    </span>
                    <span className="class-module-row__progress">
                      <ProgressBar value={stat.completion} label={`${CLASSES[id].modules.find((m) => m.id === stat.moduleId)?.name} completion`} />
                      <span className="tiny tabular">{stat.completion}%</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <SectionHead
        title="How class records work"
        note="Switching class changes the whole workspace, including practice pools and mock papers."
      />
      <p className="small muted">
        Progress for Class 7 and Class 8 is stored separately in this browser. Opening a module from either panel
        switches to that class automatically, so an attempt can never be recorded against the wrong year group.
      </p>
    </>
  );
}
