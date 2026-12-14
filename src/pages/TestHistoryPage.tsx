import { useClass } from '../classes/ClassProvider';
import { useProgress } from '../progress/ProgressProvider';
import { accuracy, formatDuration } from '../progress/statistics';
import { testSessions, activityTypeLabel } from '../dashboard/derive';
import { Badge, Button, EmptyState, Panel, Stat } from '../components/ui';
import { navigate } from '../app/router';

export function TestHistoryPage() {
  const { data } = useProgress();
  const { info, modules } = useClass();
  const tests = testSessions(data.sessions).sort(
    (a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt),
  );
  const answered = tests.reduce((sum, session) => sum + session.answered, 0);
  const correct = tests.reduce((sum, session) => sum + session.correct, 0);
  const best = tests.reduce((max, session) => {
    const value = accuracy(session.correct, session.answered);
    return session.answered > 0 && value > max ? value : max;
  }, 0);

  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> {info.label} assessment</div>
        <h1>Test History</h1>
        <p>Finished mock papers, module tests and topic tests, with the marks and accuracy saved when you submitted.</p>
      </header>

      {tests.length === 0 ? (
        <EmptyState
          title="No tests submitted yet"
          mark="✎"
          action={<Button variant="primary" onClick={() => navigate('/exam')}>Set up a mock test</Button>}
        >
          When you submit a test, it is listed here with its accuracy, marks and duration. Practice sessions are not
          counted as tests.
        </EmptyState>
      ) : (
        <>
          <div className="stat-grid" style={{ marginBottom: 22 }}>
            <Stat value={tests.length} label="Tests completed" />
            <Stat value={accuracy(correct, answered)} suffix="%" label="Average accuracy" />
            <Stat value={best} suffix="%" label="Best accuracy" />
            <Stat value={tests.reduce((sum, session) => sum + session.earnedMarks, 0)} label="Marks earned" />
          </div>

          <Panel>
            <div className="panel-head">
              <div>
                <h3>Submitted tests</h3>
                <p>Newest first. Only completed sessions are stored.</p>
              </div>
              <Badge tone="outline">{tests.length} total</Badge>
            </div>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Paper</th>
                    <th>Modules</th>
                    <th className="num">Score</th>
                    <th className="num">Accuracy</th>
                    <th className="num">Marks</th>
                    <th className="num">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.map((session) => {
                    const names = session.modules
                      .map((id) => modules.find((module) => module.id === id)?.name ?? id)
                      .join(', ');
                    return (
                      <tr key={session.id}>
                        <td>{new Date(session.endedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                        <td>{activityTypeLabel(session.mode)}{session.timed ? ' · timed' : ''}</td>
                        <td className="small muted">{names || 'Mixed'}</td>
                        <td className="num">{session.correct}/{session.answered}</td>
                        <td className="num">{accuracy(session.correct, session.answered)}%</td>
                        <td className="num">{session.earnedMarks}/{session.totalMarks}</td>
                        <td className="num">{formatDuration(session.durationMs)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="btn-row" style={{ marginTop: 18 }}>
            <Button onClick={() => navigate('/exam')}>Take another test</Button>
            <Button variant="ghost" onClick={() => navigate('/progress')}>Full performance breakdown</Button>
          </div>
        </>
      )}
    </>
  );
}
