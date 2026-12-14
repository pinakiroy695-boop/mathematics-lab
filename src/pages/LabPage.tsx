import { Link } from '../app/router';
import { useClass } from '../classes/ClassProvider';
import { useProgress } from '../progress/ProgressProvider';
import { Badge, Panel, ProgressBar } from '../components/ui';
import {
  categoriesForClass,
  experimentsForClass,
  experimentsInCategory,
  LAB_CATEGORIES,
  recentlyOpened,
  summariseLab,
} from '../lab/catalog';

export function LabPage() {
  const { classId, info, setClass } = useClass();
  const { data } = useProgress();
  const experiments = experimentsForClass(classId);
  const categories = categoriesForClass(classId);
  const summary = summariseLab(classId, data.lab);
  const recent = recentlyOpened(classId, data.lab, 3);

  return (
    <div className="lab-page">
      <header className="lab-hero">
        <div>
          <div className="eyebrow">
            <span className="rule" />
            Laboratory
          </div>
          <h1>Change a number. Watch what happens.</h1>
          <p>
            This is a place to test ideas with real calculations. Change a value, move a point or rebuild an
            expression, and the result updates straight away. Nothing here is a picture drawn in advance.
          </p>
          <p>
            Choose an experiment for your class, read the mathematics beside it, then finish the challenge to mark
            it complete.
          </p>
        </div>
        <aside className="lab-hero-aside" aria-label="Laboratory settings">
          <div>
            <div className="lab-control-label" id="lab-class-label">Class</div>
            <div className="lab-class-switch" role="group" aria-labelledby="lab-class-label">
              {(['7', '8'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={classId === id}
                  onClick={() => setClass(id)}
                >
                  Class {id}
                </button>
              ))}
            </div>
          </div>
          <div className="lab-progress-line">
            <div className="row between small">
              <span className="muted">Completed experiments</span>
              <strong>{summary.completed} / {summary.total}</strong>
            </div>
            <ProgressBar value={summary.percent} success={summary.percent === 100} label="Experiments completed" />
          </div>
          {classId === '8' ? (
            <>
              <Link to="/graphing-calculator" className="lab-recent">
                <strong>Graphing Calculator</strong>
                <span>Plot functions, relations and data · open the graphing environment →</span>
              </Link>
              <Link to="/geometry-board" className="lab-recent">
                <strong>Geometry Board</strong>
                <span>Construct with ruler and compass, measure and constrain figures →</span>
              </Link>
            </>
          ) : (
            <p className="lab-intro-note">
              The geometry board and graphing calculator join the laboratory in Class 8.
            </p>
          )}
          <p className="lab-intro-note">
            {info.label} · {info.board}. Laboratory activity is saved with this class&apos;s progress in this browser.
            Switching class changes both the experiment list and the progress record.
          </p>
        </aside>
      </header>

      <dl className="lab-summary">
        <div>
          <dt>Experiments</dt>
          <dd>{summary.total} <small>available</small></dd>
        </div>
        <div>
          <dt>Opened</dt>
          <dd>{summary.opened} <small>of {summary.total}</small></dd>
        </div>
        <div>
          <dt>Completed</dt>
          <dd>{summary.completed} <small>challenges met</small></dd>
        </div>
        <div>
          <dt>Categories</dt>
          <dd>{categories.length} <small>topics</small></dd>
        </div>
      </dl>

      {recent.length ? (
        <section className="section" aria-labelledby="lab-recent-title">
          <div className="lab-section-head">
            <h2 id="lab-recent-title">Recently opened</h2>
            <span className="lab-section-note">Pick up where you left off</span>
          </div>
          <div className="lab-recent-list">
            {recent.map((experiment) => {
              const activity = data.lab[experiment.id];
              return (
                <Link key={experiment.id} to={`/lab/${experiment.id}`} className="lab-recent">
                  <strong>{experiment.title}</strong>
                  <span>
                    {activity?.completedAt ? 'Completed' : 'In progress'} ·{' '}
                    {LAB_CATEGORIES[experiment.category].label}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {categories.length ? (
        categories.map((category) => {
          const items = experimentsInCategory(classId, category.id);
          return (
            <section className="lab-category" key={category.id} aria-labelledby={`category-${category.id}`}>
              <div className="lab-category-head">
                <div>
                  <h3 id={`category-${category.id}`}>{category.label}</h3>
                  <p>{category.note}</p>
                </div>
                <span>{items.length} experiment{items.length === 1 ? '' : 's'}</span>
              </div>
              <div className="lab-grid">
                {items.map((experiment, index) => {
                  const completed = Boolean(data.lab[experiment.id]?.completedAt);
                  const opened = Boolean(data.lab[experiment.id]);
                  return (
                    <Link key={experiment.id} to={`/lab/${experiment.id}`} className="lab-card">
                      <div className="lab-card-top">
                        <span className="lab-card-index">{String(index + 1).padStart(2, '0')}</span>
                        <span className="row" style={{ gap: 6 }}>
                          {completed ? <Badge tone="success">Completed</Badge> : opened ? <Badge tone="outline">Opened</Badge> : null}
                          <Badge tone={experiment.difficulty}>{experiment.difficulty}</Badge>
                        </span>
                      </div>
                      <h3>{experiment.title}</h3>
                      <p>{experiment.summary}</p>
                      <div className="lab-card-foot">
                        <span>{experiment.minutes} min</span>
                        <span aria-hidden="true">Open experiment →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })
      ) : (
        <Panel>
          <p className="muted">No experiments are configured for this class yet.</p>
        </Panel>
      )}

      <section className="section" aria-labelledby="lab-how-title">
        <div className="lab-section-head">
          <h2 id="lab-how-title">How the laboratory works</h2>
        </div>
        <div className="grid-3">
          <Panel>
            <div className="eyebrow">01 · Experiment</div>
            <h3>Change one thing</h3>
            <p className="small muted" style={{ marginTop: 6 }}>
              Every control is tied to a real calculation. Move a slider, type a value or drag a vertex, and the
              diagram updates with it.
            </p>
          </Panel>
          <Panel>
            <div className="eyebrow">02 · Explain</div>
            <h3>Read the reasoning</h3>
            <p className="small muted" style={{ marginTop: 6 }}>
              The explanation names the rule, puts your numbers in and shows each step, so the answer is not a
              surprise.
            </p>
          </Panel>
          <Panel>
            <div className="eyebrow">03 · Challenge</div>
            <h3>Prove you can use it</h3>
            <p className="small muted" style={{ marginTop: 6 }}>
              Finish the short challenge to complete the experiment. Opening it is not enough.
            </p>
          </Panel>
        </div>
      </section>

      <p className="small muted">
        The laboratory has {experiments.length} experiments in {categories.length} curriculum categories for{' '}
        {info.label}. Progress is saved on this device with the rest of your data.
      </p>
    </div>
  );
}
