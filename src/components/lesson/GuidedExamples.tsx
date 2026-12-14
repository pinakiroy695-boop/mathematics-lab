import { useMemo, useState } from 'react';
import { Difficulty, ModuleId, Question } from '../../types';
import { generateForTopic } from '../../practice/generators';
import { answerStatement } from '../../practice/answerText';
import { Rng, hashSeed } from '../../mathematics/random';
import { Math as Tex, MathText } from '../shared/MathText';
import { Badge, Button, DifficultyBadge } from '../ui';
import { Icon } from '../ui';
import { TutorLauncher } from '../tutor/TutorLauncher';
import { classOfModule } from '../../classes/registry';

const EXAMPLES_PER_TOPIC = 5;
const RAMP: Difficulty[] = ['easy', 'easy', 'medium', 'medium', 'hard'];

function buildExamples(moduleId: ModuleId, topicId: string, difficulty: Difficulty): Question[] {
  const out: Question[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 40 && out.length < EXAMPLES_PER_TOPIC; i++) {
    const target = RAMP[out.length] ?? difficulty;
    const seed = hashSeed(`${moduleId}:${topicId}:${target}:${i}`);
    const question = generateForTopic(moduleId, topicId, target, new Rng(seed));
    if (!question) continue;
    if (seen.has(question.prompt)) continue;
    seen.add(question.prompt);
    out.push({ ...question, id: `example-${moduleId}-${topicId}-${i}`, difficulty: target });
  }
  return out;
}

function ExampleCard({ question, index }: { question: Question; index: number }) {
  const [revealed, setRevealed] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const total = question.solution.length;
  const visible = showAll ? total : revealed;

  return (
    <article className="example">
      <div className="example-head">
        <div>
          <div className="row" style={{ gap: 7, marginBottom: 6 }}>
            <Badge tone="outline">Worked example {index + 1}</Badge>
            <DifficultyBadge difficulty={question.difficulty} />
          </div>
          <div style={{ fontSize: '0.97rem', lineHeight: 1.7 }}>
            <MathText text={question.prompt} />
          </div>
        </div>
        <div className="row" style={{ gap: 4 }}>
          <TutorLauncher
            context={{
              classId: classOfModule(question.moduleId),
              moduleId: question.moduleId,
              topicTitle: question.topicTitle,
              question,
            }}
            label="Ask about this example"
            size="sm"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setShowAll((s) => !s);
              setRevealed(total);
            }}
          >
            {showAll ? 'Step through' : 'Show all steps'}
          </Button>
        </div>
      </div>

      <div className="example-steps">
        {question.solution.map((step, i) => {
          const isVisible = i < visible;
          if (!isVisible) {
            return (
              <div className="step-card masked" key={i}>
                <div className="step-title">Step {i + 1} — hidden</div>
              </div>
            );
          }
          return (
            <div className={`step-card revealed ${i === visible - 1 && !showAll ? 'current' : ''}`.trim()} key={i}>
              <div className="step-title">
                Step {i + 1}. {step.title}
              </div>
              {step.detail ? <div className="step-detail">{step.detail}</div> : null}
              {step.latex ? (
                <div style={{ marginTop: 5 }}>
                  <Tex latex={step.latex} display />
                </div>
              ) : null}
            </div>
          );
        })}

        {visible >= total ? (
          <div className="callout success" style={{ marginTop: 6 }}>
            <strong>Answer. </strong>
            <span className="mono" style={{ fontSize: '0.92rem' }}>{answerStatement(question)}</span>
            {question.rule ? (
              <div className="small muted" style={{ marginTop: 4 }}>
                Why it works: <MathText text={question.rule} />
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="row between" style={{ marginTop: 14 }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setShowAll(false); setRevealed((r) => Math.max(1, r - 1)); }}
            disabled={revealed <= 1 || showAll}
          >
            <Icon name="arrowLeft" size={14} /> Previous step
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => { setShowAll(false); setRevealed((r) => Math.min(total, r + 1)); }}
            disabled={revealed >= total || showAll}
          >
            Next step <Icon name="arrowRight" size={14} />
          </Button>
        </div>
      </div>
    </article>
  );
}

export function GuidedExamples({ moduleId, topicId }: { moduleId: ModuleId; topicId: string }) {
  const examples = useMemo(() => buildExamples(moduleId, topicId, 'medium'), [moduleId, topicId]);

  if (examples.length === 0) {
    return (
      <div className="callout warning">
        Worked examples for this topic are still being generated. Open the Practice tab to attempt the topic.
      </div>
    );
  }

  return (
    <div className="stack">
      <p className="small muted" style={{ maxWidth: '68ch' }}>
        Each example is generated with its own numbers, and every step is produced by the same calculation engine
        that marks your practice answers. Reveal one step at a time, or read the whole solution.
      </p>
      {examples.map((question, index) => (
        <ExampleCard key={question.id} question={question} index={index} />
      ))}
    </div>
  );
}
