import { Vec } from '../engine/vec';
import { Scene } from '../model/evaluate';
import { GeometryDocument, GeometryObject, HistoryEntry } from '../model/types';
import { objectSummary } from '../model/document';
import { LocusResult } from '../model/locus';
import { ConstructionGuide, GuideCheck } from '../guides/guides';
import { Badge, Button, SelectField } from '../../components/ui';

export type BottomTab = 'history' | 'objects' | 'measurements' | 'instructions' | 'locus';

export interface BottomPanelProps {
  doc: GeometryDocument;
  scene: Scene;
  history: HistoryEntry[];
  selection: string[];
  tab: BottomTab;
  collapsed: boolean;
  onTab: (tab: BottomTab) => void;
  onToggleCollapsed: () => void;
  onSelect: (id: string, additive: boolean) => void;
  onToggleVisible: (id: string) => void;
  onDelete: (id: string) => void;
  measurements: Array<{ id: string; label: string; text: string; exact: boolean }>;
  onExportMeasurements: () => void;
  guide: ConstructionGuide | null;
  guideStep: number;
  guideHint: number;
  guideCheck: GuideCheck | null;
  onGuideHint: () => void;
  onGuideStep: (step: number) => void;
  onCloseGuide: () => void;
  locus: {
    result: LocusResult | null;
    dependent: string;
    driver: string;
    candidates: GeometryObject[];
    onDependent: (id: string) => void;
    onDriver: (id: string) => void;
    onCompute: () => void;
    onClear: () => void;
    message: string;
    playing: boolean;
    speed: number;
    onPlay: () => void;
    onPause: () => void;
    onReset: () => void;
    onSpeed: (value: number) => void;
    onStep: (direction: 1 | -1) => void;
    tracePoints: Vec[];
    onClearTrace: () => void;
  };
}

function formatTime(value: number): string {
  try {
    return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

export function BottomPanel({
  doc,
  scene,
  history,
  selection,
  tab,
  collapsed,
  onTab,
  onToggleCollapsed,
  onSelect,
  onToggleVisible,
  onDelete,
  measurements,
  onExportMeasurements,
  guide,
  guideStep,
  guideHint,
  guideCheck,
  onGuideHint,
  onGuideStep,
  onCloseGuide,
  locus,
}: BottomPanelProps) {
  const tabs: Array<{ id: BottomTab; label: string; count?: number }> = [
    { id: 'history', label: 'Construction history', count: history.length },
    { id: 'objects', label: 'Objects', count: doc.objects.length },
    { id: 'measurements', label: 'Measurements', count: measurements.length },
    { id: 'instructions', label: 'Instructions' },
    { id: 'locus', label: 'Locus and animation' },
  ];

  return (
    <section className={`geometry-bottom ${collapsed ? 'is-collapsed' : ''}`.trim()} aria-label="Construction panel">
      <div className="geometry-bottom__bar">
        <div className="geometry-bottom__tabs" role="tablist" aria-label="Construction detail">
          {tabs.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={tab === entry.id && !collapsed}
              className={`geometry-bottom__tab ${tab === entry.id && !collapsed ? 'is-active' : ''}`.trim()}
              onClick={() => {
                if (collapsed) onToggleCollapsed();
                onTab(entry.id);
              }}
            >
              {entry.label}
              {entry.count !== undefined ? <span className="geometry-bottom__count">{entry.count}</span> : null}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
        >
          {collapsed ? 'Expand panel' : 'Collapse panel'}
        </button>
      </div>

      {collapsed ? null : (
        <div className="geometry-bottom__body">
          {tab === 'history' ? (
            <>
              <div className="geometry-bottom__head">
                <h3>Construction history</h3>
                <span className="small muted">Undo with Ctrl/⌘ Z, redo with Ctrl/⌘ Y</span>
              </div>
              {history.length === 0 ? (
                <p className="small muted">Nothing constructed yet. Place a point to begin.</p>
              ) : (
                <ol className="geometry-history">
                  {history.map((entry) => (
                    <li key={entry.id}>
                      <span className="geometry-history__time">{formatTime(entry.at)}</span>
                      <span>{entry.text}</span>
                    </li>
                  ))}
                </ol>
              )}
            </>
          ) : null}

          {tab === 'objects' ? (
            <>
              <div className="geometry-bottom__head">
                <h3>Objects</h3>
                <span className="small muted">Select to edit, hide with the eye, delete with the bin.</span>
              </div>
              <div className="geometry-object-list">
                {doc.objects.length === 0 ? <p className="small muted">No objects.</p> : null}
                {doc.objects.map((object) => (
                  <div
                    key={object.id}
                    className={`geometry-object-row ${selection.includes(object.id) ? 'is-selected' : ''}`.trim()}
                  >
                    <button type="button" className="geometry-object-row__pick" onClick={() => onSelect(object.id, false)}>
                      <span className="geometry-object-row__label">{object.label}</span>
                      <span className="small muted">{objectSummary(object)}</span>
                    </button>
                    <div className="geometry-object-row__actions">
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={object.visible ? `Hide ${object.label}` : `Show ${object.label}`}
                        onClick={() => onToggleVisible(object.id)}
                      >
                        {object.visible ? '◉' : '○'}
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Delete ${object.label}`}
                        onClick={() => onDelete(object.id)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}

          {tab === 'measurements' ? (
            <>
              <div className="geometry-bottom__head">
                <h3>Measurements</h3>
                <Button size="sm" onClick={onExportMeasurements} disabled={!measurements.length}>Export CSV</Button>
              </div>
              {measurements.length === 0 ? (
                <p className="small muted">Select two points, a segment, polygon or circle and choose Measure to add a reading.</p>
              ) : (
                <table className="geometry-measure-table">
                  <thead>
                    <tr><th>Measurement</th><th>Value</th><th>Kind</th></tr>
                  </thead>
                  <tbody>
                    {measurements.map((row) => (
                      <tr key={row.id}>
                        <td>{row.label}</td>
                        <td className="tabular">{row.text}</td>
                        <td className="small muted">{row.exact ? 'exact' : 'approximate'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : null}

          {tab === 'instructions' ? (
            <>
              {guide ? (
                <>
                  <div className="geometry-bottom__head">
                    <div>
                      <h3>{guide.title}</h3>
                      <p className="small muted">{guide.objective}</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={onCloseGuide}>Close guide</Button>
                  </div>
                  <div className="geometry-guide-meta">
                    <Badge tone={guide.level === 'core' ? 'outline' : 'accent'}>{guide.level}</Badge>
                    <span className="small muted">Instruments: {guide.instruments.join(', ')}</span>
                  </div>
                  <ol className="geometry-guide-steps">
                    {guide.steps.map((step, index) => (
                      <li key={step} className={index === guideStep ? 'is-current' : index < guideStep ? 'is-done' : ''}>
                        <button type="button" onClick={() => onGuideStep(index)}>{step}</button>
                      </li>
                    ))}
                  </ol>
                  <div className="geometry-guide-foot">
                    <div>
                      {guideHint > 0 ? (
                        <ul className="geometry-guide-hints">
                          {guide.hints.slice(0, guideHint).map((hint) => <li key={hint}>{hint}</li>)}
                        </ul>
                      ) : null}
                      {guideHint < guide.hints.length ? (
                        <Button size="sm" onClick={onGuideHint}>Show a hint</Button>
                      ) : (
                        <span className="small muted">All hints shown.</span>
                      )}
                    </div>
                    <div className="geometry-guide-check">
                      {guideCheck ? (
                        <Badge tone={guideCheck.met ? 'success' : 'outline'}>
                          {guideCheck.met ? 'Construction detected' : 'Not detected yet'}
                        </Badge>
                      ) : null}
                      <p className="small muted">{guideCheck?.detail}</p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="geometry-bottom__head">
                    <h3>Construction instructions</h3>
                  </div>
                  <p className="small muted">
                    Open a guide from the Guides panel to see its steps here. The board never completes a step for you:
                    every point, line and circle is constructed with the tools.
                  </p>
                  <p className="small muted">
                    The expected result of each guide is checked against your actual construction, and the check only
                    reports what it can detect — it is not a grade.
                  </p>
                </>
              )}
            </>
          ) : null}

          {tab === 'locus' ? (
            <>
              <div className="geometry-bottom__head">
                <h3>Locus and animation</h3>
                <Button size="sm" variant="ghost" onClick={locus.onClearTrace} disabled={!locus.tracePoints.length}>
                  Clear trace ({locus.tracePoints.length})
                </Button>
              </div>
              <div className="geometry-locus-controls">
                <SelectField
                  label="Dependent point (the locus)"
                  value={locus.dependent}
                  onChange={locus.onDependent}
                  options={[
                    { value: '', label: 'Choose a point' },
                    ...locus.candidates.filter((object) => object.kind === 'point').map((object) => ({
                      value: object.id,
                      label: `${object.label} (${object.def.type === 'free' ? 'free' : 'dependent'})`,
                    })),
                  ]}
                />
                <SelectField
                  label="Driver point (moves on a circle)"
                  value={locus.driver}
                  onChange={locus.onDriver}
                  options={[
                    { value: '', label: 'Choose a free point' },
                    ...locus.candidates
                      .filter((object) => object.kind === 'point' && object.def.type === 'free')
                      .map((object) => ({ value: object.id, label: object.label })),
                  ]}
                />
                <div className="row" style={{ gap: 6 }}>
                  <Button size="sm" onClick={locus.onCompute}>Compute locus</Button>
                  <Button size="sm" variant="ghost" onClick={locus.onClear} disabled={!locus.result}>Clear</Button>
                </div>
              </div>
              <p className="small muted">{locus.message}</p>
              <div className="geometry-animation">
                <div className="row" style={{ gap: 6 }}>
                  <Button size="sm" onClick={locus.playing ? locus.onPause : locus.onPlay}>
                    {locus.playing ? 'Pause' : 'Play'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => locus.onStep(-1)} ariaLabel="Step backwards">◀ Step</Button>
                  <Button size="sm" variant="ghost" onClick={() => locus.onStep(1)} ariaLabel="Step forwards">Step ▶</Button>
                  <Button size="sm" variant="ghost" onClick={locus.onReset}>Reset</Button>
                </div>
                <label className="geometry-speed">
                  <span className="small">Speed</span>
                  <input
                    type="range"
                    min={0.2}
                    max={4}
                    step={0.2}
                    value={locus.speed}
                    onChange={(event) => locus.onSpeed(Number(event.target.value))}
                  />
                  <span className="small tabular">{locus.speed.toFixed(1)}×</span>
                </label>
              </div>
              <p className="tiny muted">
                A computed locus re-runs the whole construction at each parameter value. A trace is only the path recorded
                while dragging, so the two are drawn differently and labelled differently.
              </p>
            </>
          ) : null}
        </div>
      )}
      <span className="sr-only">{scene.points.size} points constructed</span>
    </section>
  );
}
