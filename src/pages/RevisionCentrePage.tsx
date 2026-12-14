import { useMemo, useState } from 'react';
import { useProgress } from '../progress/ProgressProvider';
import {
  COMMON_MISTAKES,
  FORMULA_LIBRARY,
  MODULE_BY_ID,
} from '../content/curriculum';
import { useClass } from '../classes/ClassProvider';
import { Bookmark, ModuleId, PracticeConfig } from '../types';
import { Badge, Button, EmptyState, Panel, SectionHead, TextField } from '../components/ui';
import GooeyNav from '../components/ui/GooeyNav';
import { Math as Tex, MathText } from '../components/shared/MathText';
import { PracticeSession } from '../components/practice/PracticeSession';
import { useResolvedTheme } from '../app/useResolvedTheme';
import { Link } from '../app/router';
import { ErrorBoundary } from '../components/errors/ErrorBoundary';

const REVISION_TABS = [
  { id: 'formulas', label: 'Formula library' },
  { id: 'rules', label: 'Rules' },
  { id: 'mistakes', label: 'Common mistakes' },
  { id: 'bookmarks', label: 'Bookmarks' },
] as const;

export function RevisionCentrePage() {
  const { data, toggleBookmark, isBookmarked } = useProgress();
  const { modules } = useClass();
  const theme = useResolvedTheme();
  const [moduleFilter, setModuleFilter] = useState<ModuleId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'formulas' | 'rules' | 'mistakes' | 'bookmarks'>('formulas');
  const [revisionConfig, setRevisionConfig] = useState<PracticeConfig | null>(null);
  const [revisionKey, setRevisionKey] = useState(0);

  const mistakes = Object.values(data.mistakes);

  const classModuleIds = useMemo(() => new Set(modules.map((m) => m.id)), [modules]);
  const formulas = useMemo(
    () =>
      FORMULA_LIBRARY.filter((formula) => classModuleIds.has(formula.moduleId))
        .filter((formula) => (moduleFilter === 'all' ? true : formula.moduleId === moduleFilter)).filter(
        (formula) =>
          !search.trim() ||
          `${formula.title} ${formula.note} ${formula.tags.join(' ')}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [moduleFilter, search, classModuleIds],
  );

  const mistakeLibrary = COMMON_MISTAKES.filter((m) => classModuleIds.has(m.moduleId)).filter(
    (m) => moduleFilter === 'all' || m.moduleId === moduleFilter,
  );

  const studiedTopics = Object.keys(data.studiedTopics);
  const quickRevision = () => {
    const topics = studiedTopics.length > 0
      ? studiedTopics.filter((t) => classModuleIds.has(t.split(':')[0] as ModuleId))
      : modules.slice(0, 1).flatMap((m) => m.topics.slice(0, 2).map((t) => `${m.id}:${t.id}`));
    setRevisionConfig({
      mode: 'revision',
      modules: [...new Set(topics.map((t) => t.split(':')[0] as ModuleId))],
      topics,
      difficulties: ['easy', 'medium'],
      types: [],
      count: 6,
      timed: false,
    });
    setRevisionKey((k) => k + 1);
  };

  const bookmarkFormula = (id: string, title: string, latex: string, moduleId: ModuleId) => {
    const bookmark: Bookmark = {
      id: `f:${id}`,
      kind: 'formula',
      label: title,
      detail: latex,
      moduleId,
      createdAt: new Date().toISOString(),
    };
    toggleBookmark(bookmark);
  };

  return (
    <>
      <header className="page-head">
        <div className="eyebrow"><span className="rule" /> Revision centre</div>
        <h1>Revise what you missed</h1>
        <p>
          The formula library, the rules that are easy to get wrong, the questions you answered incorrectly, and
          your bookmarks, all in one place.
        </p>
      </header>

      <div className="grid-3" style={{ marginBottom: 24 }}>
        <Panel>
          <div className="tiny muted">Stored mistakes</div>
          <div className="stat-value" style={{ marginTop: 4 }}>{mistakes.length}</div>
          <p className="tiny muted" style={{ marginTop: 4 }}>Cleared automatically when you answer the same question correctly.</p>
        </Panel>
        <Panel>
          <div className="tiny muted">Bookmarks</div>
          <div className="stat-value" style={{ marginTop: 4 }}>{data.bookmarks.length}</div>
          <p className="tiny muted" style={{ marginTop: 4 }}>Questions and formulas you chose to keep.</p>
        </Panel>
        <Panel>
          <div className="tiny muted">Quick revision</div>
          <p className="small muted" style={{ marginTop: 6 }}>Six short questions from topics you have opened.</p>
          <Button variant="primary" size="sm" onClick={quickRevision}>Start quick revision</Button>
        </Panel>
      </div>

      {revisionConfig ? (
        <div style={{ marginBottom: 28 }}>
          <SectionHead title="Quick revision session" />
          <ErrorBoundary compact scope="revision-session" resetKey={String(revisionKey)}>
            <PracticeSession key={revisionKey} config={revisionConfig} autoStart compactIntro />
          </ErrorBoundary>
        </div>
      ) : null}

      <div style={{ marginBottom: 18 }}>
        <GooeyNav
          items={REVISION_TABS.map((entry) => ({ label: entry.label }))}
          activeIndex={Math.max(0, REVISION_TABS.findIndex((entry) => entry.id === tab))}
          onChange={(index) => setTab(REVISION_TABS[index].id)}
          theme={theme === 'light' ? 'light' : 'dark'}
          size="sm"
          frame
          particleCount={12}
          spread={46}
          animationTime={540}
          timeVariance={220}
          gooeyness={0.46}
          wobble={0.5}
          hoverEffect
        />
      </div>

      <div className="row between" style={{ marginBottom: 16, gap: 12 }}>
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className={`chip ${moduleFilter === 'all' ? 'active' : ''}`.trim()} onClick={() => setModuleFilter('all')}>All modules</button>
          {modules.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip ${moduleFilter === m.id ? 'active' : ''}`.trim()}
              onClick={() => setModuleFilter(m.id)}
            >
              {m.name}
            </button>
          ))}
        </div>
        {tab === 'formulas' ? (
          <div style={{ width: 240 }}>
            <TextField label="Search formulas" value={search} onChange={setSearch} placeholder="e.g. volume" />
          </div>
        ) : null}
      </div>

      {tab === 'formulas' ? (
        formulas.length === 0 ? (
          <EmptyState title="No formulas match">Try another search term or module filter.</EmptyState>
        ) : (
          <div className="grid-2">
            {formulas.map((formula) => (
              <div className="formula-card" key={formula.id}>
                <div className="row between" style={{ gap: 8 }}>
                  <div className="formula-title">{formula.title}</div>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={isBookmarked(`f:${formula.id}`) ? 'Remove bookmark' : 'Bookmark formula'}
                    onClick={() => bookmarkFormula(formula.id, formula.title, formula.latex, formula.moduleId)}
                    style={{ color: isBookmarked(`f:${formula.id}`) ? 'var(--accent)' : undefined }}
                  >
                    ★
                  </button>
                </div>
                <div className="formula-body"><Tex latex={formula.latex} display /></div>
                <div className="formula-note">{formula.note}</div>
                <Link to={`/module/${formula.moduleId}`} className="tiny" style={{ display: 'inline-block', marginTop: 6 }}>
                  {MODULE_BY_ID[formula.moduleId].name}
                </Link>
              </div>
            ))}
          </div>
        )
      ) : null}

      {tab === 'rules' ? (
        <div className="stack">
          {modules.filter((m) => moduleFilter === 'all' || m.id === moduleFilter).map((module) => (
            <Panel key={module.id}>
              <div className="panel-head">
                <div>
                  <h3>{module.name}</h3>
                  <p>{module.subtitle}</p>
                </div>
                <Link to={`/module/${module.id}`} className="small">Open module</Link>
              </div>
              <ul className="small" style={{ color: 'var(--ink-2)', paddingLeft: 16 }}>
                {module.objectives.map((objective) => <li key={objective}>{objective}</li>)}
              </ul>
              <div className="row" style={{ gap: 6, marginTop: 10 }}>
                {FORMULA_LIBRARY.filter((f) => f.moduleId === module.id).slice(0, 2).map((f) => (
                  <span className="badge badge-outline" key={f.id}><Tex latex={f.latex} /></span>
                ))}
              </div>
            </Panel>
          ))}
        </div>
      ) : null}

      {tab === 'mistakes' ? (
        <div className="stack">
          {mistakeLibrary.map((mistake) => (
            <Panel key={mistake.mistake}>
              <div className="row" style={{ gap: 8, marginBottom: 6 }}>
                <Badge tone="danger">Watch out</Badge>
                <span className="tiny muted">{MODULE_BY_ID[mistake.moduleId].name}</span>
              </div>
              <p className="small" style={{ fontWeight: 550 }}>{mistake.mistake}</p>
              <p className="small muted" style={{ marginTop: 4 }}>{mistake.correction}</p>
            </Panel>
          ))}
          <div>
            <SectionHead title="Your incorrect questions" note="Stored locally with full worked solutions." />
            {mistakes.length === 0 ? (
              <EmptyState title="No incorrect questions stored">
                Answer a question incorrectly in any practice session and it will appear here for revision.
              </EmptyState>
            ) : (
              <div className="result-list">
                {mistakes.map((question) => (
                  <details className="result-item" key={question.id}>
                    <summary>
                      <Badge tone="outline">{question.topicTitle}</Badge>
                      <span style={{ flex: 1 }}><MathText text={question.prompt} /></span>
                    </summary>
                    <div className="result-body">
                      <ol className="small" style={{ margin: '10px 0 0' }}>
                        {question.solution.map((step, i) => (
                          <li key={i} style={{ marginBottom: 8 }}>
                            <strong>{step.title}</strong>
                            {step.detail ? <div className="muted">{step.detail}</div> : null}
                            {step.latex ? <div style={{ marginTop: 3 }}><Tex latex={step.latex} display /></div> : null}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </details>
                ))}
              </div>
            )}
            {mistakes.length > 0 ? (
              <Button
                variant="primary"
                size="sm"
                style={{}}
                onClick={() => {
                  setRevisionConfig({
                    mode: 'incorrect',
                    modules: [...new Set(mistakes.map((m) => m.moduleId))],
                    topics: [],
                    difficulties: ['easy', 'medium', 'hard'],
                    types: [],
                    count: Math.min(10, mistakes.length),
                    timed: false,
                  });
                  setRevisionKey((k) => k + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Retry stored questions
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === 'bookmarks' ? (
        data.bookmarks.length === 0 ? (
          <EmptyState title="Nothing bookmarked yet">
            Bookmark a formula from the library, or bookmark a question while practising. Bookmarks are stored in this
            browser and persist across sessions.
          </EmptyState>
        ) : (
          <div className="grid-2">
            {data.bookmarks.map((bookmark) => (
              <Panel key={bookmark.id}>
                <div className="row between">
                  <Badge tone="outline">{bookmark.kind}</Badge>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => toggleBookmark(bookmark)}
                    aria-label={`Remove bookmark ${bookmark.label}`}
                  >
                    ★
                  </button>
                </div>
                <h3 style={{ marginTop: 8 }}>{bookmark.label}</h3>
                <div className="small muted" style={{ marginTop: 6 }}>
                  {bookmark.kind === 'question' ? <MathText text={bookmark.detail} /> : <Tex latex={bookmark.detail} display />}
                </div>
                {bookmark.moduleId ? (
                  <Link to={`/module/${bookmark.moduleId}`} className="tiny" style={{ display: 'inline-block', marginTop: 8 }}>
                    Open module
                  </Link>
                ) : null}
              </Panel>
            ))}
          </div>
        )
      ) : null}
    </>
  );
}
