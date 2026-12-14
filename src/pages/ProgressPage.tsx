import { useMemo, useState } from 'react';
import { useProgress } from '../progress/ProgressProvider';
import { useClass } from '../classes/ClassProvider';
import { MODULE_BY_ID } from '../content/curriculum';
import {
  activitySeries,
  formatDuration,
  weakTopics,
} from '../progress/statistics';
import { Badge, Button, EmptyState, Panel, ProgressBar, SectionHead, Stat } from '../components/ui';
import { navigate, Link } from '../app/router';
import { ModuleId } from '../types';
import { learningInsights, modeBreakdown } from '../progress/insights';
import { TutorLauncher } from '../components/tutor/TutorLauncher';

export function ProgressPage() {
  const { data, overall, modules, topics } = useProgress();
  const { info, modules: curriculum, classId } = useClass();
  const [openModule, setOpenModule] = useState<ModuleId | null>(null);
  const series = useMemo(() => activitySeries(data.attempts, 30), [data.attempts]);
  const maxDay = Math.max(1, ...series.map((d) => d.attempted));
  const weak = weakTopics(data, 5, curriculum);
  const insights = learningInsights(data, topics, curriculum);
  const modes = modeBreakdown(data);
  const sessions = [...data.sessions].sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt)).slice(0, 12);

  if (data.attempts.length === 0 && data.sessions.length === 0) {
    return (
      <>
        <header className="page-head">
          <div className="eyebrow"><span className="rule" /> Progress and statistics</div>
          <h1>Progress</h1>
          <p>Numbers appear once you submit answers. Opening a lesson does not count as an attempt.</p>
        </header>
        <EmptyState
          title="No activity recorded yet"
          action={<Button variant="primary" onClick={() => navigate(`/module/${info.firstModuleId}`)}>Start the first topic</Button>}
          mark="◔"
        >
          Attempt a practice question and this page will show accuracy, topic completion, streaks and session history
          calculated from your own work.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> Progress and statistics</div>
        <h1>Progress</h1>
        <p>Built from {data.attempts.length} submitted answers across {data.sessions.length} sessions.</p>
        <div className="btn-row" style={{ marginTop: 10 }}>
          <TutorLauncher
            context={{ classId, topicTitle: 'Understanding my progress' }}
            label="Explain my progress"
            variant="secondary"
          />
        </div>
      </header>

      <div className="stat-grid" style={{ marginBottom: 22 }}>
        <Stat value={overall.attempted} label="Questions attempted" />
        <Stat value={overall.correct} label="Correct answers" />
        <Stat value={overall.accuracy} suffix="%" label="Overall accuracy" />
        <Stat value={overall.streak} suffix={overall.streak === 1 ? 'day' : 'days'} label="Current streak" />
      </div>

      <Panel style={{ marginBottom: 24 }}>
        <div className="panel-head">
          <div>
            <h3>Learning insights</h3>
            <p>Derived from your recorded answers, not generic advice.</p>
          </div>
          <Badge tone="outline">
            {modes.practiceSessions} practice · {modes.mockSessions} mock
          </Badge>
        </div>
        <div className="insight-list">
          {insights.map((insight) => (
            <div key={insight.title} className={`insight ${insight.tone}`}>
              <div className="insight-title">{insight.title}</div>
              <div className="small muted">{insight.detail}</div>
              {insight.href ? (
                <Link to={insight.href} className="tiny">Practise this →</Link>
              ) : null}
            </div>
          ))}
        </div>
        <div className="grid-2" style={{ marginTop: 12 }}>
          <div className="mini-stat"><span>Practice accuracy</span><strong>{modes.practiceAccuracy}%</strong></div>
          <div className="mini-stat"><span>Mock examination accuracy</span><strong>{modes.mockAccuracy}%</strong></div>
        </div>
      </Panel>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <Panel>
          <div className="panel-head">
            <div>
              <h3>Activity, last 30 days</h3>
              <p>{overall.activeDays} active day{overall.activeDays === 1 ? '' : 's'} in total.</p>
            </div>
            <Badge tone="outline">{formatDuration(overall.timeSpentMs)} studied</Badge>
          </div>
          <div className="activity-bars" aria-hidden="true">
            {series.map((day) => (
              <div className="bar" key={day.key} title={`${day.label}: ${day.attempted} attempted, ${day.correct} correct`}>
                <span style={{ height: `${(day.attempted / maxDay) * 100}%`, width: '100%', background: day.correct === day.attempted && day.attempted > 0 ? 'var(--success)' : 'var(--accent)' }} />
              </div>
            ))}
          </div>
          <div className="activity-labels">
            <span>{series[0]?.label}</span>
            <span>{series[Math.floor(series.length / 2)]?.label}</span>
            <span>{series[series.length - 1]?.label}</span>
          </div>
        </Panel>

        <Panel>
          <div className="panel-head"><h3>Topics to revisit</h3></div>
          {weak.length === 0 ? (
            <p className="small muted">
              No topic currently sits below 70% accuracy with at least three attempts. Keep practising at a higher
              difficulty to keep the data meaningful.
            </p>
          ) : (
            <div className="stack tight">
              {weak.map((topic) => (
                <div key={topic.topicId}>
                  <div className="progress-row">
                    <span>{topic.title} <span className="tiny muted">· {topic.attempted} attempts</span></span>
                    <span className="tabular">{topic.accuracy}%</span>
                  </div>
                  <ProgressBar value={topic.accuracy} />
                </div>
              ))}
            </div>
          )}
          {weak.length > 0 ? (
            <Button size="sm" onClick={() => navigate('/practice')}>Build a weak-topic session</Button>
          ) : null}
        </Panel>
      </div>

      <SectionHead title="Module breakdown" note="Select a module to inspect its topics." />
      <div className="table-wrap" style={{ marginBottom: 24 }}>
        <table className="data">
          <thead>
            <tr>
              <th>Module</th>
              <th className="num">Attempted</th>
              <th className="num">Accuracy</th>
              <th className="num">Topics complete</th>
              <th style={{ width: 170 }}>Completion</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {modules.map((stat) => (
              <tr key={stat.moduleId} className={openModule === stat.moduleId ? 'highlight' : ''}>
                <td>
                  <strong style={{ fontWeight: 600 }}>{MODULE_BY_ID[stat.moduleId].name}</strong>
                  <div className="tiny muted">Module {MODULE_BY_ID[stat.moduleId].index}</div>
                </td>
                <td className="num">{stat.attempted}</td>
                <td className="num">{stat.accuracy}%</td>
                <td className="num">{stat.completedTopics}/{stat.totalTopics}</td>
                <td>
                  <ProgressBar value={stat.completion} success={stat.completion === 100} />
                  <div className="tiny muted" style={{ marginTop: 3 }}>{stat.completion}%</div>
                </td>
                <td className="num">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setOpenModule(openModule === stat.moduleId ? null : stat.moduleId)}
                  >
                    {openModule === stat.moduleId ? 'Hide' : 'Topics'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {openModule ? (
        <Panel style={{ marginBottom: 24 }}>
          <div className="panel-head">
            <div>
              <h3>{MODULE_BY_ID[openModule].name}: topic detail</h3>
              <p>Completion needs six questions at 70% accuracy.</p>
            </div>
            <Link to={`/module/${openModule}`} className="small">Open module</Link>
          </div>
          <div className="stack tight">
            {topics.filter((t) => t.moduleId === openModule).map((topic) => (
              <div key={topic.topicId}>
                <div className="progress-row">
                  <span>
                    {topic.title}{' '}
                    {topic.completed ? <Badge tone="success">Complete</Badge> : topic.studied ? <Badge tone="outline">Studied</Badge> : null}
                  </span>
                  <span className="tabular tiny">
                    {topic.attempted} attempted · {topic.accuracy}%
                  </span>
                </div>
                <ProgressBar value={Math.min(100, (topic.attempted / 6) * 100)} success={topic.completed} />
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      <SectionHead title="Session history" note="Only completed or ended sessions are stored." />
      {sessions.length === 0 ? (
        <EmptyState title="No sessions yet">Starting a practice session creates a record here.</EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>When</th>
                <th>Mode</th>
                <th className="num">Questions</th>
                <th className="num">Correct</th>
                <th className="num">Accuracy</th>
                <th className="num">Marks</th>
                <th className="num">Duration</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => {
                const accuracy = session.answered > 0 ? Math.round((session.correct / session.answered) * 100) : 0;
                return (
                  <tr key={session.id}>
                    <td>{new Date(session.endedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td className="capitalize">{session.mode}{session.timed ? ' · timed' : ''}</td>
                    <td className="num">{session.answered}/{session.questionCount}</td>
                    <td className="num">{session.correct}</td>
                    <td className="num">{accuracy}%</td>
                    <td className="num">{session.earnedMarks}/{session.totalMarks}</td>
                    <td className="num">{formatDuration(session.durationMs)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ marginTop: 20 }} className="row">
        <Button onClick={() => navigate('/settings')}>Export or reset data</Button>
        <span className="tiny muted">All progress is stored in this browser only.</span>
      </div>
    </>
  );
}
