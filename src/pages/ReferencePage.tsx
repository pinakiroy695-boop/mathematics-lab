import { useMemo, useState } from 'react';
import { useClass } from '../classes/ClassProvider';
import { useProgress } from '../progress/ProgressProvider';
import { COMMON_MISTAKES, FORMULA_LIBRARY } from '../content/curriculum';
import { Bookmark, ModuleId } from '../types';
import { Badge, Button, EmptyState, Panel, TextField } from '../components/ui';
import { Math as Tex } from '../components/shared/MathText';
import { Link } from '../app/router';

export function ReferencePage() {
  const { modules, info } = useClass();
  const { data, toggleBookmark, isBookmarked } = useProgress();
  const [moduleFilter, setModuleFilter] = useState<ModuleId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [showMistakes, setShowMistakes] = useState(false);

  const moduleIds = useMemo(() => new Set(modules.map((m) => m.id)), [modules]);
  const formulas = useMemo(
    () =>
      FORMULA_LIBRARY.filter((formula) => moduleIds.has(formula.moduleId))
        .filter((formula) => moduleFilter === 'all' || formula.moduleId === moduleFilter)
        .filter(
          (formula) =>
            !search.trim() ||
            `${formula.title} ${formula.note} ${formula.tags.join(' ')}`.toLowerCase().includes(search.trim().toLowerCase()),
        ),
    [moduleIds, moduleFilter, search],
  );
  const mistakes = COMMON_MISTAKES.filter((m) => moduleIds.has(m.moduleId)).filter(
    (m) => moduleFilter === 'all' || m.moduleId === moduleFilter,
  );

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
        <div className="eyebrow"><span className="rule" /> Formula and concept library · {info.label}</div>
        <h1>Reference</h1>
        <p>
          Definitions, formulas and common mistakes for the modules enabled in {info.label}. Bookmark anything you
          want to keep. Bookmarks are saved with this class&apos;s progress.
        </p>
      </header>

      <div className="row between" style={{ gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className={`chip ${moduleFilter === 'all' ? 'active' : ''}`.trim()} onClick={() => setModuleFilter('all')}>
            All modules
          </button>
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
        <div style={{ width: 260 }}>
          <TextField label="Search the library" value={search} onChange={setSearch} placeholder="e.g. perimeter, interest" />
        </div>
      </div>

      <div className="row" style={{ gap: 8, marginBottom: 16 }}>
        <Button variant={showMistakes ? 'secondary' : 'primary'} size="sm" onClick={() => setShowMistakes(false)}>
          Formulas ({formulas.length})
        </Button>
        <Button variant={showMistakes ? 'primary' : 'secondary'} size="sm" onClick={() => setShowMistakes(true)}>
          Common mistakes ({mistakes.length})
        </Button>
        <Badge tone="outline">{data.bookmarks.filter((b) => b.kind === 'formula').length} bookmarked</Badge>
      </div>

      {!showMistakes ? (
        formulas.length === 0 ? (
          <EmptyState title="No entries match">Try another word, or clear the module filter.</EmptyState>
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
                    aria-pressed={isBookmarked(`f:${formula.id}`)}
                    onClick={() => bookmarkFormula(formula.id, formula.title, formula.latex, formula.moduleId)}
                    style={{ color: isBookmarked(`f:${formula.id}`) ? 'var(--accent)' : undefined }}
                  >
                    ★
                  </button>
                </div>
                <div className="formula-body"><Tex latex={formula.latex} display /></div>
                <div className="formula-note">{formula.note}</div>
                <div className="row between" style={{ marginTop: 8 }}>
                  <span className="tiny muted">{modules.find((m) => m.id === formula.moduleId)?.name}</span>
                  <Link to={`/module/${formula.moduleId}`} className="tiny">Open module</Link>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="stack">
          {mistakes.map((mistake) => (
            <Panel key={mistake.mistake}>
              <div className="row" style={{ gap: 8, marginBottom: 6 }}>
                <Badge tone="danger">Watch out</Badge>
                <span className="tiny muted">{modules.find((m) => m.id === mistake.moduleId)?.name}</span>
              </div>
              <p className="small" style={{ fontWeight: 550 }}>{mistake.mistake}</p>
              <p className="small muted" style={{ marginTop: 4 }}>{mistake.correction}</p>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
