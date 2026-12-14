import { ReactNode } from 'react';
import { ModuleInfo, Topic } from '../../types';
import { COMMON_MISTAKES, FORMULA_LIBRARY, TOPIC_COMPLETION_ACCURACY, TOPIC_COMPLETION_MIN_QUESTIONS } from '../../content/curriculum';
import { useProgress } from '../../progress/ProgressProvider';
import { Badge, Panel, ProgressBar } from '../ui';
import { Math as Tex, MathText } from '../shared/MathText';
import { Link } from '../../app/router';

export function UnderstandSection({
  module,
  topic,
  focus,
  sections,
}: {
  module: ModuleInfo;
  topic: Topic;
  focus: string;
  sections: { title: string; body: string; latex?: string }[];
}) {
  return (
    <div className="stack loose">
      <div>
        <div className="eyebrow"><span className="rule" /> Topic {topic.id ? '' : ''}{topic.title}</div>
        <h2>{topic.title}</h2>
        <p className="muted" style={{ marginTop: 8, fontSize: '0.95rem', lineHeight: 1.7, maxWidth: '68ch' }}>
          {focus}
        </p>
      </div>

      {sections.map((section) => (
        <section key={section.title}>
          <h3 style={{ marginBottom: 6 }}>{section.title}</h3>
          <p className="small" style={{ lineHeight: 1.7, color: 'var(--ink)', maxWidth: '70ch' }}>
            <MathText text={section.body} />
          </p>
          {section.latex ? (
            <div className="math-block" style={{ marginTop: 10 }}>
              <Tex latex={section.latex} display />
            </div>
          ) : null}
        </section>
      ))}

      <div className="callout">
        <strong>Why this matters. </strong>
        {module.description}
      </div>
    </div>
  );
}

export function ReviewSection({ module, topicId }: { module: ModuleInfo; topicId: string }) {
  const formulas = FORMULA_LIBRARY.filter((f) => f.moduleId === module.id);
  const mistakes = COMMON_MISTAKES.filter((m) => m.moduleId === module.id);
  const { topics } = useProgress();
  const stat = topics.find((t) => t.topicId === `${module.id}:${topicId}`);

  return (
    <div className="stack loose">
      <div>
        <h2>Review</h2>
        <p className="small muted" style={{ marginTop: 6, maxWidth: '66ch' }}>
          Read the formulas, check yourself against the common mistakes, then run a short revision set.
        </p>
      </div>

      <section>
        <h3 style={{ marginBottom: 10 }}>Formula reference</h3>
        <div className="grid-2">
          {formulas.map((formula) => (
            <div className="formula-card" key={formula.id}>
              <div className="formula-title">{formula.title}</div>
              <div className="formula-body"><Tex latex={formula.latex} display /></div>
              <div className="formula-note">{formula.note}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 style={{ marginBottom: 8 }}>Common mistakes</h3>
        <ul className="small" style={{ color: 'var(--ink-2)', maxWidth: '72ch' }}>
          {mistakes.map((m) => (
            <li key={m.mistake}>
              <strong style={{ color: 'var(--danger)', fontWeight: 600 }}>{m.mistake}</strong>{' '}
              {m.correction}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 style={{ marginBottom: 8 }}>Self-assessment</h3>
        <div className="stack tight">
          {[
            'Can you state the key rule for this topic without looking?',
            'Can you do one example with negative numbers without a sign error?',
            'Can you explain why the rule is true, not just how to use it?',
          ].map((prompt) => (
            <div className="callout" key={prompt}>
              {prompt}
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="row between" style={{ gap: 14 }}>
          <div>
            <h3>Topic status</h3>
            <p className="small muted" style={{ marginTop: 3 }}>
              A topic completes after {TOPIC_COMPLETION_MIN_QUESTIONS} questions at {TOPIC_COMPLETION_ACCURACY}% accuracy or better.
            </p>
          </div>
          {stat?.completed ? <Badge tone="success">Complete</Badge> : <Badge tone="outline">In progress</Badge>}
        </div>
        <div style={{ marginTop: 10 }}>
          <ProgressBar value={stat ? Math.min(100, (stat.attempted / TOPIC_COMPLETION_MIN_QUESTIONS) * 100) : 0} />
          <div className="tiny muted" style={{ marginTop: 5 }}>
            {stat?.attempted ?? 0} attempted · {stat?.accuracy ?? 0}% accuracy
          </div>
        </div>
      </section>
    </div>
  );
}

export function LessonRail({
  module,
  topic,
  children,
}: {
  module: ModuleInfo;
  topic: Topic;
  children?: ReactNode;
}) {
  const formulas = FORMULA_LIBRARY.filter((f) => f.moduleId === module.id).slice(0, 3);
  const index = module.topics.findIndex((t) => t.id === topic.id);
  const next = module.topics[index + 1];

  return (
    <aside className="rail" aria-label="Lesson support">
      <Panel>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Objectives</div>
        <ul className="small" style={{ color: 'var(--ink-2)', paddingLeft: 16 }}>
          {module.objectives.slice(0, 3).map((objective) => (
            <li key={objective}>{objective}</li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Formulas</div>
        <div className="stack tight">
          {formulas.map((formula) => (
            <div key={formula.id}>
              <div className="tiny muted" style={{ marginBottom: 2 }}>{formula.title}</div>
              <Tex latex={formula.latex} display />
            </div>
          ))}
        </div>
      </Panel>

      {children}

      <Panel>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Estimated time</div>
        <div className="row between">
          <span className="small">This topic</span>
          <strong className="small">{topic.estimatedMinutes} min</strong>
        </div>
        {next ? (
          <div style={{ marginTop: 12 }}>
            <div className="tiny muted">Next topic</div>
            <Link to={`/module/${module.id}/${next.id}`} className="small">{next.title}</Link>
          </div>
        ) : (
          <div style={{ marginTop: 12 }}>
            <div className="tiny muted">Module complete</div>
            <Link to="/practice" className="small">Practise all modules</Link>
          </div>
        )}
      </Panel>
    </aside>
  );
}
