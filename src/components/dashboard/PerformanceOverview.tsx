import { useMemo, useState } from 'react';
import { useProgress } from '../../progress/ProgressProvider';
import { useClass } from '../../classes/ClassProvider';
import {
  ChartPoint,
  RANGE_OPTIONS,
  RangeKey,
  performanceSeries,
  topicPerformance,
} from '../../dashboard/derive';
import { Badge, EmptyState, Panel } from '../ui';
import { navigate } from '../../app/router';

const WIDTH = 560;
const HEIGHT = 168;
const PAD_X = 34;
const PAD_Y = 16;

function xFor(index: number, count: number): number {
  return PAD_X + (index * (WIDTH - PAD_X * 2)) / Math.max(1, count - 1);
}

function yFor(value: number): number {
  return PAD_Y + ((100 - value) / 100) * (HEIGHT - PAD_Y * 2);
}

function AccuracyChart({ points }: { points: ChartPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  // Days without attempts have no accuracy; joining through them would plot 0%.
  const measured = points
    .map((point, index) => ({ point, index }))
    .filter(({ point }) => point.attempted > 0);
  const line = measured
    .map(({ point, index }, position) =>
      `${position === 0 ? 'M' : 'L'}${xFor(index, points.length)},${yFor(point.accuracy)}`,
    )
    .join(' ');
  const first = measured[0];
  const last = measured[measured.length - 1];
  const area = first && last
    ? `${line} L${xFor(last.index, points.length)},${HEIGHT - PAD_Y} L${xFor(first.index, points.length)},${HEIGHT - PAD_Y} Z`
    : '';
  const selected = active !== null ? points[active] : null;
  if (measured.length === 0) return null;

  return (
    <div className="chart">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Accuracy over measured days. ${measured.map(({ point }) => `${point.label}: ${point.accuracy}%`).join(', ')}`}
        className="chart__svg"
      >
        {[0, 50, 100].map((value) => (
          <g key={value}>
            <line
              x1={PAD_X}
              x2={WIDTH - PAD_X}
              y1={yFor(value)}
              y2={yFor(value)}
              className="chart__grid"
            />
            <text x={PAD_X - 8} y={yFor(value) + 4} textAnchor="end" className="chart__axis">
              {value}%
            </text>
          </g>
        ))}
        <path d={area} className="chart__area" />
        <path d={line} className="chart__line" />
        {measured.map(({ point, index }) => (
          <circle
            key={point.key}
            cx={xFor(index, points.length)}
            cy={yFor(point.accuracy)}
            r={active === index ? 5 : 3}
            className="chart__dot"
            tabIndex={0}
            role="img"
            aria-label={`${point.label}: ${point.accuracy}% accuracy from ${point.attempted} questions`}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
          />
        ))}
      </svg>
      <div className="chart__labels" aria-hidden="true">
        <span>{points[0]?.label}</span>
        <span>{points[Math.floor(points.length / 2)]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </div>
      {selected ? (
        <div className="chart__tip" aria-live="polite">
          <strong>{selected.label}</strong>
          <span>{selected.accuracy}% accuracy</span>
          <span className="muted">{selected.attempted} attempted</span>
        </div>
      ) : null}
    </div>
  );
}

function AttemptsChart({ points }: { points: ChartPoint[] }) {
  const max = Math.max(1, ...points.map((point) => point.attempted));
  return (
    <div className="chart">
      <div
        className="chart__bars"
        role="img"
        aria-label={`Questions attempted over time. ${points.map((point) => `${point.label}: ${point.attempted}`).join(', ')}`}
      >
        {points.map((point) => (
          <span
            key={point.key}
            className={`chart__bar${point.correct === point.attempted && point.attempted > 0 ? ' chart__bar--exact' : ''}`}
            style={{ height: `${Math.max(2, (point.attempted / max) * 100)}%` }}
            title={`${point.label}: ${point.attempted} attempted, ${point.correct} correct`}
          />
        ))}
      </div>
      <div className="chart__labels" aria-hidden="true">
        <span>{points[0]?.label}</span>
        <span>{points[Math.floor(points.length / 2)]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </div>
      <p className="chart__caption tiny muted">Peak day: {max} question{max === 1 ? '' : 's'}</p>
    </div>
  );
}

export function PerformanceOverview() {
  const { data, topics } = useProgress();
  const { modules } = useClass();
  const [range, setRange] = useState<RangeKey>('30d');
  const series = useMemo(() => performanceSeries(data.attempts, range), [data.attempts, range]);
  const topicRows = useMemo(() => topicPerformance(topics, modules, 6), [topics, modules]);
  const inRange = series.reduce((sum, point) => sum + point.attempted, 0);
  const hasAnyAttempts = data.attempts.length > 0;

  return (
    <section aria-labelledby="performance-heading">
      <div className="section-head dash-section-head">
        <div>
          <h2 id="performance-heading">Performance Overview</h2>
          <div className="section-note">
            {hasAnyAttempts
              ? `${inRange} question${inRange === 1 ? '' : 's'} in this period, calculated from recorded answers.`
              : 'Your charts appear once you submit answers.'}
          </div>
        </div>
        <div className="segmented" role="group" aria-label="Performance period">
          {RANGE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={range === option.id ? 'active' : ''}
              aria-pressed={range === option.id}
              onClick={() => setRange(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {!hasAnyAttempts ? (
        <Panel>
          <EmptyState
            title="No performance data yet"
            mark="◔"
            action={
              <button type="button" className="btn btn-primary" onClick={() => navigate('/practice')}>
                Start a practice session
              </button>
            }
          >
            Accuracy and question counts are derived from answers you actually submit, so nothing is shown until
            then.
          </EmptyState>
        </Panel>
      ) : (
        <div className="dash-charts">
          <Panel>
            <div className="panel-head">
              <div>
                <h3>Accuracy over time</h3>
                <p>Correct answers as a share of questions attempted.</p>
              </div>
              <Badge tone="outline">{RANGE_OPTIONS.find((option) => option.id === range)?.label}</Badge>
            </div>
            {inRange === 0 ? (
              <p className="small muted">No questions were attempted in this period. Choose a wider range.</p>
            ) : (
              <AccuracyChart points={series} />
            )}
          </Panel>

          <Panel>
            <div className="panel-head">
              <div>
                <h3>Questions attempted</h3>
                <p>Volume of work per {range === 'all' ? 'month' : 'day'}.</p>
              </div>
            </div>
            {inRange === 0 ? (
              <p className="small muted">No questions were attempted in this period. Choose a wider range.</p>
            ) : (
              <AttemptsChart points={series} />
            )}
          </Panel>

          <Panel className="dash-charts__wide">
            <div className="panel-head">
              <div>
                <h3>Topic-wise performance</h3>
                <p>Your six most-practised topics in this class.</p>
              </div>
            </div>
            {topicRows.length === 0 ? (
              <p className="small muted">No topic has recorded attempts yet.</p>
            ) : (
              <div className="topic-bars">
                {topicRows.map((row) => (
                  <div key={row.topicId} className="topic-bar">
                    <div className="row between">
                      <span className="topic-bar__label">
                        {row.title}
                        <span className="tiny muted"> · {row.moduleName}</span>
                      </span>
                      <span className="tabular tiny">
                        {row.accuracy}% · {row.attempted} attempted
                      </span>
                    </div>
                    <div
                      className="topic-bar__track"
                      role="progressbar"
                      aria-label={`${row.title} accuracy`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={row.accuracy}
                    >
                      <span style={{ width: `${row.accuracy}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}
    </section>
  );
}
