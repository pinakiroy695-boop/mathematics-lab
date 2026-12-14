import { FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MathText } from '../shared/MathText';
import { Button, Icon } from '../ui';
import { askTutor, tutorModeAvailable } from '../../tutor/provider';
import { TutorContext, TutorMode, TutorResponse, TUTOR_MODE_LABELS } from '../../tutor/types';

interface Turn {
  id: number;
  prompt: string;
  response?: TutorResponse;
  error?: string;
}

const QUICK_MODES: TutorMode[] = ['explain', 'hint', 'steps', 'mistake', 'method', 'similar', 'why'];

let turnCounter = 0;

export function TutorPanel({
  open,
  context,
  onClose,
}: {
  open: boolean;
  context: TutorContext;
  onClose: () => void;
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [loading, setLoading] = useState(false);
  const [working, setWorking] = useState('');
  const [freeText, setFreeText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const status = tutorModeAvailable();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  const run = async (mode: TutorMode, message?: string) => {
    setLoading(true);
    setError(null);
    const id = ++turnCounter;
    const prompt = TUTOR_MODE_LABELS[mode];
    setTurns((previous) => [...previous, { id, prompt }]);
    try {
      const response = await askTutor({
        mode,
        context: { ...context, working: mode === 'check' ? working : context.working },
        message,
      });
      setTurns((previous) =>
        previous.map((turn) => (turn.id === id ? { ...turn, response } : turn)),
      );
    } catch {
      setError('The tutor could not answer just now. Your answer is unchanged — please try again.');
      setTurns((previous) =>
        previous.map((turn) =>
          turn.id === id ? { ...turn, error: 'No response was produced. Try another question mode.' } : turn,
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const submitFree = (event: FormEvent) => {
    event.preventDefault();
    if (!freeText.trim() || loading) return;
    const message = freeText.trim();
    setFreeText('');
    run('explain', message);
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <aside className="tutor-panel" aria-label="Mathematics tutor" ref={panelRef} tabIndex={-1}>
      <header className="tutor-head">
        <div>
          <div className="eyebrow"><span className="rule" /> Mathematics tutor</div>
          <strong>{context.topicTitle ?? 'Contextual help'}</strong>
          <div className="tiny muted">{status.label}</div>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close tutor">
          <Icon name="close" />
        </button>
      </header>

      <div className="tutor-context tiny muted">
        {context.classId === '7' ? 'Class 7' : 'Class 8'}
        {context.moduleName ? ` · ${context.moduleName}` : ''}
        {context.question ? ` · ${context.question.difficulty}` : ''}
      </div>

      <div className="tutor-quick" role="group" aria-label="Tutor actions">
        {QUICK_MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            className="chip"
            disabled={loading}
            onClick={() => run(mode)}
          >
            {TUTOR_MODE_LABELS[mode]}
          </button>
        ))}
      </div>

      <div className="tutor-work">
        <label htmlFor="tutor-working" className="tiny muted">Check my work</label>
        <textarea
          id="tutor-working"
          className="input textarea"
          rows={3}
          value={working}
          onChange={(event) => setWorking(event.target.value)}
          placeholder="Type the steps you have so far…"
        />
        <Button size="sm" onClick={() => run('check')} disabled={loading || !working.trim()}>
          Check these steps
        </Button>
      </div>

      <div className="tutor-conversation" aria-live="polite">
        {turns.length === 0 ? (
          <div className="tutor-empty small muted">
            <p>The tutor already knows this question, your answer and the verified solution.</p>
            <p>Ask for a hint, an explanation of a mistake, or a different method. Nothing here changes your answer.</p>
          </div>
        ) : null}
        {turns.map((turn) => (
          <div key={turn.id} className="tutor-turn">
            <div className="tutor-question">{turn.prompt}</div>
            {turn.error ? <div className="callout callout-error small">{turn.error}</div> : null}
            {turn.response ? (
              <div className="tutor-response">
                <strong>{turn.response.title}</strong>
                {turn.response.sections.map((section, i) => (
                  <div key={i} className="tutor-section">
                    <div className="tutor-section-head">{section.heading}</div>
                    {section.body ? (
                      <p className="small"><MathText text={section.body} /></p>
                    ) : null}
                    {section.latex ? (
                      <div className="math-block"><MathText text={`$${section.latex}$`} /></div>
                    ) : null}
                  </div>
                ))}
                {turn.response.followUps.length ? (
                  <div className="tutor-followups">
                    {turn.response.followUps.map((followUp) => (
                      <button
                        key={followUp}
                        type="button"
                        className="chip"
                        disabled={loading}
                        onClick={() => run('explain', followUp)}
                      >
                        {followUp}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="tiny muted">
                  {turn.response.source === 'ai' ? 'AI-assisted · verify with the worked solution' : 'Offline tutor · deterministic'}
                </div>
              </div>
            ) : loading ? <div className="tiny muted">Thinking…</div> : null}
          </div>
        ))}
      </div>

      {error ? <div className="callout callout-error small" role="alert">{error}</div> : null}

      <form className="tutor-free" onSubmit={submitFree}>
        <label htmlFor="tutor-free-text" className="sr-only">Ask the tutor</label>
        <input
          id="tutor-free-text"
          className="input"
          value={freeText}
          onChange={(event) => setFreeText(event.target.value)}
          placeholder="Ask about this question…"
        />
        <Button type="submit" size="sm" disabled={loading || !freeText.trim()}>Ask</Button>
      </form>
    </aside>,
    document.body,
  );
}
