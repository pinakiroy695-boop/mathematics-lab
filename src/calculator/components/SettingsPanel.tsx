import { useEffect, useState } from 'react';
import { AngleMode, CalculatorDoc, GraphSettings, Viewport } from '../types';
import { useProgress } from '../../progress/ProgressProvider';

interface Props {
  doc: CalculatorDoc;
  onSettings: (patch: Partial<GraphSettings>) => void;
  onAngleMode: (mode: AngleMode) => void;
  onViewport: (viewport: Viewport) => void;
  onResetView: () => void;
  onFit: () => void;
  onOpenShortcuts: () => void;
}

export function SettingsPanel({
  doc,
  onSettings,
  onAngleMode,
  onViewport,
  onResetView,
  onFit,
  onOpenShortcuts,
}: Props) {
  const { preferences, updatePreferences } = useProgress();
  const [windowValues, setWindowValues] = useState({
    xMin: String(Number(doc.viewport.xMin.toPrecision(8))),
    xMax: String(Number(doc.viewport.xMax.toPrecision(8))),
    yMin: String(Number(doc.viewport.yMin.toPrecision(8))),
    yMax: String(Number(doc.viewport.yMax.toPrecision(8))),
  });
  const [windowError, setWindowError] = useState<string | null>(null);

  useEffect(() => {
    setWindowValues({
      xMin: String(Number(doc.viewport.xMin.toPrecision(8))),
      xMax: String(Number(doc.viewport.xMax.toPrecision(8))),
      yMin: String(Number(doc.viewport.yMin.toPrecision(8))),
      yMax: String(Number(doc.viewport.yMax.toPrecision(8))),
    });
  }, [doc.viewport]);

  const applyWindow = () => {
    const xMin = Number(windowValues.xMin);
    const xMax = Number(windowValues.xMax);
    const yMin = Number(windowValues.yMin);
    const yMax = Number(windowValues.yMax);
    if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || !Number.isFinite(yMin) || !Number.isFinite(yMax)) {
      setWindowError('Every limit must be a finite number.');
      return;
    }
    if (xMax <= xMin || yMax <= yMin) {
      setWindowError('Each maximum must be greater than its minimum.');
      return;
    }
    if (xMax - xMin < 1e-8 || yMax - yMin < 1e-8) {
      setWindowError('The window is too small to display.');
      return;
    }
    setWindowError(null);
    onViewport({ xMin, xMax, yMin, yMax });
  };

  return (
    <div className="calc-settings">
      <section className="calc-subsection">
        <div className="calc-subhead">
          <h3>Angle mode</h3>
          <span className="calc-tag">applies to trigonometry</span>
        </div>
        <div className="calc-segmented" role="group" aria-label="Angle mode">
          {(['rad', 'deg'] as AngleMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={doc.angleMode === mode}
              className={doc.angleMode === mode ? 'active' : ''}
              onClick={() => onAngleMode(mode)}
            >
              {mode === 'rad' ? 'Radians' : 'Degrees'}
            </button>
          ))}
        </div>
      </section>

      <section className="calc-subsection">
        <div className="calc-subhead">
          <h3>Graph display</h3>
        </div>
        <div className="calc-settings-toggles">
          {(
            [
              ['showGrid', 'Grid'],
              ['showMinorGrid', 'Minor grid'],
              ['showAxes', 'Axes'],
              ['showPolarGrid', 'Polar grid'],
              ['showLabels', 'Point labels'],
            ] as [keyof GraphSettings, string][]
          ).map(([key, label]) => (
            <label className="check-row" key={key}>
              <input
                type="checkbox"
                checked={Boolean(doc.settings[key])}
                onChange={(event) => onSettings({ [key]: event.target.checked } as Partial<GraphSettings>)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <label className="calc-range-field">
          <span>
            Inequality shading <strong>{Math.round(doc.settings.shadingOpacity * 100)}%</strong>
          </span>
          <input
            type="range"
            min="0.04"
            max="0.4"
            step="0.01"
            value={doc.settings.shadingOpacity}
            onChange={(event) => onSettings({ shadingOpacity: Number(event.target.value) })}
          />
        </label>
      </section>

      <section className="calc-subsection">
        <div className="calc-subhead">
          <h3>Window</h3>
        </div>
        <div className="calc-window-grid">
          {(
            [
              ['xMin', 'x min'],
              ['xMax', 'x max'],
              ['yMin', 'y min'],
              ['yMax', 'y max'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="calc-label">
              <span>{label}</span>
              <input
                type="number"
                value={windowValues[key]}
                onChange={(event) =>
                  setWindowValues((current) => ({ ...current, [key]: event.target.value }))
                }
              />
            </label>
          ))}
        </div>
        {windowError ? <p className="calc-form-error" role="alert">{windowError}</p> : null}
        <div className="calc-button-row">
          <button type="button" className="btn btn-sm btn-primary" onClick={applyWindow}>
            Apply window
          </button>
          <button type="button" className="btn btn-sm" onClick={onResetView}>
            Reset view
          </button>
          <button type="button" className="btn btn-sm" onClick={onFit}>
            Fit visible graphs
          </button>
        </div>
      </section>

      <section className="calc-subsection">
        <div className="calc-subhead">
          <h3>Appearance</h3>
          <span className="calc-tag">saved with the site</span>
        </div>
        <div className="calc-segmented" role="group" aria-label="Theme">
          {(['light', 'dark', 'system'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={preferences.theme === mode}
              className={preferences.theme === mode ? 'active' : ''}
              onClick={() => updatePreferences({ theme: mode })}
            >
              {mode === 'light' ? 'Light' : mode === 'dark' ? 'Dark' : 'System'}
            </button>
          ))}
        </div>
        <p className="calc-hint">
          The graph grid, labels and curves adapt to the Mathematics Lab theme. This preference also applies to the
          rest of the site.
        </p>
      </section>

      <section className="calc-subsection">
        <div className="calc-subhead">
          <h3>Reference</h3>
        </div>
        <button type="button" className="btn btn-sm" onClick={onOpenShortcuts}>
          Keyboard shortcuts
        </button>
      </section>
    </div>
  );
}
