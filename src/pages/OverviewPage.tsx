import { useMemo } from 'react';
import { useProgress } from '../progress/ProgressProvider';
import { useClass } from '../classes/ClassProvider';
import { CLASSES } from '../classes/registry';
import { CLASS_IDS } from '../types';
import { Link, navigate } from '../app/router';
import { loadAppData } from '../progress/storage';
import {
  classSnapshot,
  continueLearning,
  dailyProgress,
  lastSessionAt,
  recommendedPractice,
  recentActivity,
  testSessions,
} from '../dashboard/derive';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { PerformanceOverview } from '../components/dashboard/PerformanceOverview';
import {
  Badge,
  Button,
  DifficultyBadge,
  EmptyState,
  Icon,
  Panel,
  ProgressBar,
  SectionHead,
} from '../components/ui';

const STAT_ICONS = ['book', 'clipboard', 'target', 'flask'] as const;

export function OverviewPage() {
  const { data, overall, topics } = useProgress();
  const { info, classId, modules: curriculum } = useClass();
  const target = continueLearning(data, curriculum, topics);
  const daily = dailyProgress(data);
  const activity = recentActivity(data, curriculum, 4);
  const picks = recommendedPractice(data, topics, curriculum, 3);
  const tests = testSessions(data.sessions).length;
  const isEmpty = data.attempts.length === 0 && overall.completedTopics === 0;
  const lastSession = lastSessionAt(data);

  const snapshots = useMemo(
    () =>
      CLASS_IDS.map((id) => {
        const classData = id === classId ? data : loadAppData(id);
        const classModules = id === classId ? curriculum : CLASSES[id].modules;
        return classSnapshot(id, classData, classModules, id === classId);
      }),
    [classId, data, curriculum],
  );

  const stats = [
    {
      key: 'topics',
      value: `${overall.completedTopics}`,
      suffix: `/ ${overall.totalTopics}`,
      label: 'Topics completed',
      note: `${overall.completion}% of this class`,
      href: '/topics',
    },
    {
      key: 'questions',
      value: `${overall.attempted}`,
      suffix: '',
      label: 'Questions attempted',
      note: overall.attempted === 0 ? 'No answers yet' : `${overall.activeDays} active day${overall.activeDays === 1 ? '' : 's'}`,
      href: '/progress',
    },
    {
      key: 'accuracy',
      value: `${overall.accuracy}`,
      suffix: '%',
      label: 'Overall accuracy',
      note: overall.attempted === 0 ? 'Awaiting first answer' : `${overall.correct} correct answers`,
      href: '/progress',
    },
    {
      key: 'tests',
      value: `${tests}`,
      suffix: '',
      label: 'Tests completed',
      note: tests === 0 ? 'No submitted papers' : 'Mock, module and topic papers',
      href: '/history',
    },
  ];

  return (
    <>
      <DashboardHeader />

      <section className="dash-welcome" aria-labelledby="workspace-heading">
        <div className="dash-welcome__copy">
          <h2 id="workspace-heading">Your workspace</h2>
          <p>Read a topic, practise it, and see what changed.</p>
          {isEmpty ? (
            <div className="dash-first-run">
              <strong>{info.emptyTitle}</strong>
              <span>{info.emptyBody}</span>
            </div>
          ) : (
            <p className="dash-welcome__note">
              {lastSession
                ? `Last session ${lastSession}. ${target ? `Next up: ${target.topicTitle}.` : ''}`
                : 'Every number here comes from work you have submitted.'}
            </p>
          )}
        </div>
        <div className="dash-quick-actions">
          <Button
            variant="primary"
            size="lg"
            className="dash-action-primary"
            onClick={() => navigate(target ? target.href.replace('#', '') : '/practice')}
          >
            <Icon name="arrowRight" size={15} />
            Continue learning
          </Button>
          <Button onClick={() => navigate('/practice')}>
            <Icon name="flask" size={15} />
            Start practice
          </Button>
          <Button onClick={() => navigate('/exam')}>
            <Icon name="clipboard" size={15} />
            Take a mock test
          </Button>
        </div>
      </section>

      <SectionHead
        title="Learning overview"
        note="Totals for this class. Select one to see the detail."
      />
      <div className="dash-stats">
        {stats.map((stat, index) => (
          <Link key={stat.key} to={stat.href} className="dash-stat">
            <span className="dash-stat__icon" aria-hidden="true">
              <Icon name={STAT_ICONS[index]} size={17} />
            </span>
            <span className="dash-stat__value">
              {stat.value}
              {stat.suffix ? <small> {stat.suffix}</small> : null}
            </span>
            <span className="dash-stat__label">{stat.label}</span>
            <span className="dash-stat__note">{stat.note}</span>
          </Link>
        ))}
      </div>

      <div className="dash-workspace">
        <section className="dash-continue" aria-labelledby="continue-heading">
          <div className="dash-continue__head">
            <div>
              <div className="eyebrow"><span className="rule" /> Continue learning</div>
              <h2 id="continue-heading" className="dash-continue__title">
                {target ? target.topicTitle : 'Choose a topic to begin'}
              </h2>
              <p className="small muted">
                {target
                  ? `${target.moduleName} · ${info.label} · ${target.attempted} of ${target.needed} questions towards completion`
                  : 'No topics are available for this class yet.'}
              </p>
            </div>
            {target ? <Badge tone={target.status === 'In progress' ? 'accent' : 'outline'}>{target.status}</Badge> : null}
          </div>
          {target ? <ProgressBar value={(target.attempted / target.needed) * 100} label="Topic progress" /> : null}
          <div className="btn-row">
            <Button variant="primary" onClick={() => navigate(target ? target.href.replace('#', '') : '/practice')}>
              {target?.status === 'In progress' ? 'Resume topic' : 'Start topic'}
            </Button>
            <Button variant="ghost" onClick={() => navigate('/practice')}>Practise instead</Button>
          </div>
        </section>

        <section className="dash-daily" aria-labelledby="daily-heading">
          <div className="dash-daily__head">
            <div>
              <div className="eyebrow"><span className="rule" /> Daily practice</div>
              <h2 id="daily-heading" className="dash-daily__count">
                {daily.completed}<span className="muted"> / {daily.target}</span>
              </h2>
              <p className="tiny muted">questions today</p>
            </div>
            <span className="dash-daily__mark" aria-hidden="true">
              <Icon name="target" size={20} />
            </span>
          </div>
          <ProgressBar value={daily.percent} success={daily.remaining === 0} label="Daily question target" />
          <p className="small">
            {daily.remaining === 0
              ? 'Today’s target is done. Carry on if you like.'
              : `${daily.remaining} question${daily.remaining === 1 ? '' : 's'} to go today.`}
          </p>
          <div className="row between">
            <Button size="sm" onClick={() => navigate('/practice')}>Start practice</Button>
            <Link to="/settings" className="tiny muted">Adjust target</Link>
          </div>
        </section>
      </div>

      {classId === '8' ? (
        <section className="dash-instruments" aria-labelledby="dash-instruments-title">
          <div className="dash-instruments__head">
            <div>
              <div className="eyebrow"><span className="rule" /> Class 8 instruments</div>
              <h2 id="dash-instruments-title">Two ways to work with it.</h2>
            </div>
            <p className="tiny muted">Both open full window and save on this device.</p>
          </div>
          <div className="dash-instrument-grid">
            <Link to="/geometry-board" className="dash-instrument">
              <span className="dash-instrument__mark" aria-hidden="true">
                <Icon name="target" size={18} />
              </span>
              <span className="dash-instrument__body">
                <strong>Geometry board</strong>
                <span className="tiny muted">Construct, constrain and measure. Every object keeps its definition.</span>
              </span>
              <span className="dash-instrument__arrow" aria-hidden="true">
                <Icon name="arrowRight" size={15} />
              </span>
            </Link>
            <Link to="/graphing-calculator" className="dash-instrument">
              <span className="dash-instrument__mark" aria-hidden="true">
                <Icon name="trend" size={18} />
              </span>
              <span className="dash-instrument__body">
                <strong>Graphing calculator</strong>
                <span className="tiny muted">Plot functions with their tables and analysis beside them.</span>
              </span>
              <span className="dash-instrument__arrow" aria-hidden="true">
                <Icon name="arrowRight" size={15} />
              </span>
            </Link>
          </div>
        </section>
      ) : null}

      <SectionHead
        title="My Classes"
        note="Both year groups keep separate progress records."
        action={<Link to="/classes" className="tiny">View all classes</Link>}
      />
      <div className="class-overview">
        {snapshots.map((snapshot) => {
          const classInfo = CLASSES[snapshot.classId];
          return (
            <Link key={snapshot.classId} to={`/module/${snapshot.firstModuleId}`} className="class-panel">
              <div className="class-panel__head">
                <span className="class-panel__label">{classInfo.label}</span>
                {snapshot.active ? <Badge tone="accent">Current</Badge> : <Badge tone="outline">{classInfo.board}</Badge>}
              </div>
              <p className="small muted">{classInfo.statement}</p>
              <div className="class-panel__meta">
                <span>{snapshot.moduleCount} learning modules</span>
                <span>{snapshot.completedTopics} / {snapshot.topicCount} topics complete</span>
              </div>
              <div className="row between tiny">
                <span>Progress</span>
                <span className="tabular">{snapshot.completion}%</span>
              </div>
              <ProgressBar value={snapshot.completion} success={snapshot.completion === 100} label={`${classInfo.label} completion`} />
              <span className="class-panel__cta">
                {snapshot.attempted === 0 ? 'Start this class' : 'Continue this class'}
                <Icon name="arrowRight" size={14} />
              </span>
            </Link>
          );
        })}
      </div>

      <div className="dash-columns">
        <section aria-labelledby="recommended-heading">
          <div className="section-head dash-section-head">
            <div>
              <h2 id="recommended-heading">Recommended Practice</h2>
              <div className="section-note">
                {data.attempts.length === 0
                  ? 'Suggestions from the syllabus. No answers recorded yet.'
                  : 'Chosen from your accuracy, your saved mistakes and when you last practised.'}
              </div>
            </div>
          </div>
          {picks.length === 0 ? (
            <Panel>
              <p className="small muted">Nothing to do here. Every topic is complete and no mistakes are saved.</p>
            </Panel>
          ) : (
            <div className="recommend-list">
              {picks.map((pick) => (
                <Panel key={pick.key} className="recommend">
                  <div className="recommend__body">
                    <div className="row between">
                      <strong>{pick.title}</strong>
                      <DifficultyBadge difficulty={pick.difficulty} />
                    </div>
                    <span className="tiny muted">{pick.moduleName}</span>
                    <p className="small muted">{pick.reason}</p>
                  </div>
                  <Button size="sm" onClick={() => navigate('/practice')}>Practise now</Button>
                </Panel>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="recent-heading">
          <div className="section-head dash-section-head">
            <div>
              <h2 id="recent-heading">Recent Activity</h2>
              <div className="section-note">Completed sessions, newest first.</div>
            </div>
            <Link to="/progress" className="tiny">View all</Link>
          </div>
          {activity.length === 0 ? (
            <Panel>
              <EmptyState title="No activity yet" mark="◔">
                Finish a practice session and it appears here with its score.
              </EmptyState>
            </Panel>
          ) : (
            <ul className="activity-list">
              {activity.map((entry) => (
                <li key={entry.id} className="activity-item">
                  <div className="activity-item__main">
                    <strong>{entry.title}</strong>
                    <span className="tiny muted">
                      {entry.type} · {entry.answered} question{entry.answered === 1 ? '' : 's'} · {entry.date}
                    </span>
                  </div>
                  <div className="activity-item__meta">
                    <span className="tabular">{entry.accuracy}%</span>
                    <Badge tone={entry.accuracy >= 70 ? 'success' : 'outline'}>
                      {entry.accuracy >= 70 ? 'Completed' : 'Needs review'}
                    </Badge>
                    <Link to={entry.href} className="tiny">Details</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <PerformanceOverview />
    </>
  );
}
