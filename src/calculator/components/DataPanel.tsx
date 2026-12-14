import { useEffect, useMemo, useState } from 'react';
import { GraphTable } from '../types';
import { formatNumber } from '../engine/format';
import {
  RegressionType,
  REGRESSION_LABELS,
  fitRegression,
  regressionExpression,
} from '../engine/regression';
import {
  frequencyTable,
  histogram,
  summarise,
  type DataSummary,
} from '../engine/stats';

interface Props {
  tables: GraphTable[];
  onAddExpression: (input: string) => void;
}

function numericColumn(table: GraphTable | undefined, column: 'x' | 'y'): number[] {
  if (!table) return [];
  return table.rows
    .map((row) => Number(row[column]))
    .filter((value) => Number.isFinite(value));
}

function pairedValues(table: GraphTable | undefined): { x: number; y: number }[] {
  if (!table) return [];
  const points: { x: number; y: number }[] = [];
  for (const row of table.rows) {
    const x = Number(row.x);
    const y = Number(row.y);
    if (Number.isFinite(x) && Number.isFinite(y)) points.push({ x, y });
  }
  return points;
}

function SummaryRows({ summary }: { summary: DataSummary }) {
  return (
    <dl className="calc-props">
      <div className="calc-value-row">
        <dt>Count</dt>
        <dd>{summary.n}</dd>
      </div>
      <div className="calc-value-row">
        <dt>Mean</dt>
        <dd>{formatNumber(summary.mean, 7)}</dd>
      </div>
      <div className="calc-value-row">
        <dt>Median</dt>
        <dd>{formatNumber(summary.median, 7)}</dd>
      </div>
      <div className="calc-value-row">
        <dt>Mode</dt>
        <dd>
          {summary.mode.length === 0
            ? 'No repeated value'
            : summary.mode.map((value) => formatNumber(value, 7)).join(', ')}
        </dd>
      </div>
      <div className="calc-value-row">
        <dt>Range</dt>
        <dd>
          {formatNumber(summary.min, 7)} to {formatNumber(summary.max, 7)} · width {formatNumber(summary.range, 7)}
        </dd>
      </div>
      <div className="calc-value-row">
        <dt>Variance</dt>
        <dd>{formatNumber(summary.variance, 7)}</dd>
      </div>
      <div className="calc-value-row">
        <dt>Std deviation</dt>
        <dd>{formatNumber(summary.standardDeviation, 7)}</dd>
      </div>
      <div className="calc-value-row">
        <dt>Quartiles</dt>
        <dd>
          Q1 {formatNumber(summary.q1, 6)} · Q2 {formatNumber(summary.median, 6)} · Q3 {formatNumber(summary.q3, 6)}
        </dd>
      </div>
    </dl>
  );
}

function HistogramChart({ values }: { values: number[] }) {
  const chart = useMemo(() => histogram(values), [values]);
  if (!chart) return null;
  const width = 260;
  const height = 96;
  const max = chart.maxCount || 1;
  const barWidth = width / chart.bins.length;
  return (
    <figure className="calc-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Histogram of the selected column">
        {chart.bins.map((bin, index) => {
          const barHeight = (bin.count / max) * (height - 22);
          return (
            <rect
              key={`${bin.start}-${index}`}
              className="calc-chart__bar"
              x={index * barWidth + 2}
              y={height - 18 - barHeight}
              width={Math.max(1, barWidth - 4)}
              height={barHeight}
            />
          );
        })}
        <line className="calc-chart__axis" x1="0" y1={height - 17.5} x2={width} y2={height - 17.5} />
      </svg>
      <figcaption className="calc-chart__caption">
        {formatNumber(chart.bins[0].start, 5)} — {formatNumber(chart.bins[chart.bins.length - 1].end, 5)} · {chart.bins.length} bins
      </figcaption>
    </figure>
  );
}

function BoxPlot({ summary }: { summary: DataSummary }) {
  const width = 260;
  const height = 58;
  const span = summary.max - summary.min || 1;
  const x = (value: number) => 10 + ((value - summary.min) / span) * (width - 20);
  return (
    <figure className="calc-chart calc-chart--box">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Box plot of the selected column">
        <line className="calc-chart__axis" x1={x(summary.min)} y1={28} x2={x(summary.max)} y2={28} />
        <line className="calc-chart__axis" x1={x(summary.min)} y1={18} x2={x(summary.min)} y2={38} />
        <line className="calc-chart__axis" x1={x(summary.max)} y1={18} x2={x(summary.max)} y2={38} />
        <rect
          className="calc-chart__box"
          x={x(summary.q1)}
          y={16}
          width={Math.max(1, x(summary.q3) - x(summary.q1))}
          height={24}
        />
        <line className="calc-chart__median" x1={x(summary.median)} y1={12} x2={x(summary.median)} y2={44} />
      </svg>
      <figcaption className="calc-chart__caption">Box plot · quartiles and extremes</figcaption>
    </figure>
  );
}

export function DataPanel({ tables, onAddExpression }: Props) {
  const [tableId, setTableId] = useState(tables[0]?.id ?? '');
  const [column, setColumn] = useState<'x' | 'y'>('x');
  const [regression, setRegression] = useState<RegressionType>('linear');

  useEffect(() => {
    if (tables.length === 0) {
      if (tableId) setTableId('');
      return;
    }
    if (!tables.some((table) => table.id === tableId)) setTableId(tables[0].id);
  }, [tables, tableId]);

  const table = tables.find((candidate) => candidate.id === tableId) ?? tables[0];
  const values = useMemo(() => numericColumn(table, column), [table, column]);
  const summary = useMemo(() => summarise(values), [values]);
  const frequencies = useMemo(() => frequencyTable(values), [values]);
  const pairs = useMemo(() => pairedValues(table), [table]);
  const fit = useMemo(
    () => (pairs.length >= 2 ? fitRegression(regression, pairs) : null),
    [pairs, regression],
  );

  if (tables.length === 0) {
    return (
      <div className="calc-empty calc-empty--right">
        <span className="calc-empty__index">Σ</span>
        <p>No data yet.</p>
        <p className="calc-hint">
          Add a table in the left panel, type x and y observations, and summary statistics, histograms and regression
          fits appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="calc-data">
      <div className="calc-field-row">
        <label className="calc-label">
          <span>Table</span>
          <select value={table?.id ?? ''} onChange={(event) => setTableId(event.target.value)}>
            {tables.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.title}
              </option>
            ))}
          </select>
        </label>
        <label className="calc-label">
          <span>Column</span>
          <select value={column} onChange={(event) => setColumn(event.target.value as 'x' | 'y')}>
            <option value="x">x values</option>
            <option value="y">y values</option>
          </select>
        </label>
      </div>

      {!summary ? (
        <p className="calc-hint">This column has no numeric values yet.</p>
      ) : (
        <>
          <section className="calc-subsection">
            <div className="calc-subhead">
              <h3>Summary statistics</h3>
              <span className="calc-tag">population</span>
            </div>
            <SummaryRows summary={summary} />
            <p className="calc-footnote">Variance and standard deviation use the population divisor n.</p>
          </section>
          <section className="calc-subsection">
            <div className="calc-subhead">
              <h3>Distribution</h3>
            </div>
            <HistogramChart values={values} />
            <BoxPlot summary={summary} />
          </section>
          <section className="calc-subsection">
            <div className="calc-subhead">
              <h3>Frequency</h3>
              <span className="calc-tag">most repeated</span>
            </div>
            <div className="calc-frequency">
              {frequencies
                .sort((a, b) => b.count - a.count || a.value - b.value)
                .slice(0, 10)
                .map((row) => (
                  <div key={row.value}>
                    <span>{formatNumber(row.value, 7)}</span>
                    <span>{row.count}×</span>
                  </div>
                ))}
            </div>
          </section>
        </>
      )}

      <section className="calc-subsection">
        <div className="calc-subhead">
          <h3>Regression</h3>
          <span className="calc-tag">least squares</span>
        </div>
        <label className="calc-label calc-label--full">
          <span>Model</span>
          <select value={regression} onChange={(event) => setRegression(event.target.value as RegressionType)}>
            {(Object.keys(REGRESSION_LABELS) as RegressionType[]).map((type) => (
              <option key={type} value={type}>
                {REGRESSION_LABELS[type]}
              </option>
            ))}
          </select>
        </label>
        <p className="calc-hint">{pairs.length} paired x, y observation{pairs.length === 1 ? '' : 's'} in this table.</p>
        {fit ? (
          <div className="calc-result">
            <p className="calc-result__equation">{fit.equation}</p>
            <dl className="calc-props calc-props--tight">
              <div className="calc-value-row">
                <dt>R²</dt>
                <dd>{formatNumber(fit.r2, 7)}</dd>
              </div>
              <div className="calc-value-row">
                <dt>Residual SS</dt>
                <dd>
                  {formatNumber(
                    fit.residuals.reduce((sum, residual) => sum + residual.residual ** 2, 0),
                    7,
                  )}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onAddExpression(regressionExpression(fit))}
            >
              Plot fitted curve
            </button>
            <details className="calc-details">
              <summary>Residual details</summary>
              <div className="calc-residuals">
                <div className="calc-residuals__head">
                  <span>x</span>
                  <span>observed</span>
                  <span>predicted</span>
                  <span>residual</span>
                </div>
                {fit.residuals.slice(0, 12).map((residual, index) => (
                  <div key={`${residual.x}-${index}`} className="calc-residuals__row">
                    <span>{formatNumber(residual.x, 6)}</span>
                    <span>{formatNumber(residual.y, 6)}</span>
                    <span>{formatNumber(residual.predicted, 6)}</span>
                    <span>{formatNumber(residual.residual, 6)}</span>
                  </div>
                ))}
              </div>
            </details>
          </div>
        ) : (
          <p className="calc-hint">
            Not enough valid pairs for this model. Exponential and power models require positive y values; logarithmic
            and power models require positive x values.
          </p>
        )}
      </section>
    </div>
  );
}
