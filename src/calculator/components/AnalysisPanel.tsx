import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AnalysisMarker,
  AnalysisOverlay,
  CalculatorDoc,
  CompiledFunction,
  EvalBase,
  GraphExpression,
  ParsedExpression,
  Viewport,
} from '../types';
import { Math as Tex } from '../../components/shared/MathText';
import { formatCoordinate, formatNumber } from '../engine/format';
import {
  analyseCartesianFunction,
  definiteIntegral,
  limitAt,
  tangentAt,
} from '../engine/calculus';
import { findIntersections } from '../engine/numerics';
import { nodeToLatex } from '../engine/latex';
import { useResolvedTheme } from '../../app/useResolvedTheme';
import { resolveCurveColor } from '../state/workspace';

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

interface Props {
  selectedId: string | null;
  selectedExpression: GraphExpression | undefined;
  parsed: ParsedExpression | undefined;
  expressions: GraphExpression[];
  parsedMap: Map<string, ParsedExpression>;
  doc: CalculatorDoc;
  params: Record<string, number>;
  definitions: Map<string, CompiledFunction>;
  overlay: AnalysisOverlay;
  onOverlayChange: (overlay: AnalysisOverlay) => void;
}

function EmptySelection() {
  return (
    <div className="calc-empty calc-empty--right">
      <span className="calc-empty__index">∅</span>
      <p>Select an expression to inspect it.</p>
      <p className="calc-hint">
        Roots, extrema, derivatives, tangent lines, definite integrals and intersections appear here for the selected
        graph.
      </p>
    </div>
  );
}

function ValueRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="calc-value-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function FunctionAnalysis({
  expression,
  parsed,
  doc,
  params,
  definitions,
  expressions,
  parsedMap,
  overlay,
  onOverlayChange,
}: {
  expression: GraphExpression;
  parsed: Extract<ParsedExpression, { kind: 'cartesian' } | { kind: 'definition' }>;
  doc: CalculatorDoc;
  params: Record<string, number>;
  definitions: Map<string, CompiledFunction>;
  expressions: GraphExpression[];
  parsedMap: Map<string, ParsedExpression>;
  overlay: AnalysisOverlay;
  onOverlayChange: (overlay: AnalysisOverlay) => void;
}) {
  const viewport = useDebounced<Viewport>(doc.viewport, 260);
  const base = useMemo<EvalBase>(
    () => ({ params, angleMode: doc.angleMode, functions: definitions }),
    [params, doc.angleMode, definitions],
  );
  const variable = parsed.kind === 'definition' ? parsed.param : 'x';
  const fn = useMemo(
    () => (value: number) => parsed.evaluate(value, base),
    [parsed, base],
  );
  const report = useMemo(
    () => analyseCartesianFunction(parsed.ast, fn, viewport.xMin, viewport.xMax, variable),
    [parsed.ast, fn, viewport.xMin, viewport.xMax, variable],
  );

  const [tangentX, setTangentX] = useState('1');
  const [tangentInfo, setTangentInfo] = useState<ReturnType<typeof tangentAt>>(null);
  const [integralFrom, setIntegralFrom] = useState('-2');
  const [integralTo, setIntegralTo] = useState('2');
  const [integralValue, setIntegralValue] = useState<number | null>(null);
  const [limitX, setLimitX] = useState('0');
  const [limitValue, setLimitValue] = useState<number | null>(null);
  const [limitTried, setLimitTried] = useState(false);
  const [intersections, setIntersections] = useState<
    { x: number; y: number; other: string }[] | null
  >(null);
  const [message, setMessage] = useState<string | null>(null);

  const activeTangent =
    overlay.tangent?.expressionId === expression.id ? overlay.tangent.at : null;
  const activeIntegral =
    overlay.integral?.expressionId === expression.id ? overlay.integral : null;

  const setMarkers = (markers: AnalysisMarker[]) => {
    onOverlayChange({ ...overlay, markers });
  };

  const showRootsAndExtrema = () => {
    const markers: AnalysisMarker[] = [
      ...report.roots.slice(0, 14).map((x) => ({
        x,
        y: fn(x),
        label: `(${formatCoordinate(x)}, 0)`,
        kind: 'root' as const,
      })),
      ...report.extrema.slice(0, 8).map((extremum) => ({
        x: extremum.x,
        y: extremum.y,
        label: `(${formatCoordinate(extremum.x)}, ${formatCoordinate(extremum.y)})`,
        kind: 'extremum' as const,
      })),
    ].filter((marker) => Number.isFinite(marker.y));
    setMarkers(markers);
    if (markers.length === 0) {
      setMessage('No roots or turning points were detected inside the current window.');
    } else {
      setMessage(null);
    }
  };

  const computeTangent = () => {
    const x = Number(tangentX);
    if (!Number.isFinite(x)) {
      setMessage('Enter a finite x-coordinate for the tangent.');
      return;
    }
    const info = tangentAt(fn, x);
    if (!info) {
      setMessage('A tangent cannot be computed at that point.');
      return;
    }
    setTangentInfo(info);
    onOverlayChange({
      ...overlay,
      tangent: { expressionId: expression.id, at: x },
    });
    setMessage(null);
  };

  const computeIntegral = () => {
    const from = Number(integralFrom);
    const to = Number(integralTo);
    if (!Number.isFinite(from) || !Number.isFinite(to)) {
      setMessage('Enter finite integration limits.');
      return;
    }
    if (from === to) {
      setMessage('The integration interval has zero width.');
      return;
    }
    const value = definiteIntegral(fn, from, to);
    if (value === null) {
      setMessage('The function is not finite throughout that interval, so the integral is unavailable.');
      setIntegralValue(null);
      return;
    }
    setIntegralValue(value);
    onOverlayChange({
      ...overlay,
      integral: { expressionId: expression.id, a: from, b: to },
    });
    setMessage(null);
  };

  const computeLimit = () => {
    const at = Number(limitX);
    setLimitTried(true);
    if (!Number.isFinite(at)) {
      setLimitValue(null);
      return;
    }
    setLimitValue(limitAt(fn, at));
  };

  const computeIntersections = () => {
    const found: { x: number; y: number; other: string }[] = [];
    for (const otherExpression of expressions) {
      if (otherExpression.id === expression.id || !otherExpression.visible) continue;
      const other = parsedMap.get(otherExpression.id);
      if (!other || other.issue) continue;
      if (other.kind !== 'cartesian' && other.kind !== 'definition') continue;
      const roots = findIntersections(
        fn,
        (value) => other.evaluate(value, base),
        viewport.xMin,
        viewport.xMax,
      );
      for (const x of roots.slice(0, 8)) {
        found.push({
          x,
          y: fn(x),
          other: otherExpression.label || otherExpression.input.slice(0, 28),
        });
      }
    }
    setIntersections(found);
    setMarkers(
      found.map((hit) => ({
        x: hit.x,
        y: hit.y,
        label: `(${formatCoordinate(hit.x)}, ${formatCoordinate(hit.y)})`,
        kind: 'intersection' as const,
      })),
    );
    setMessage(
      found.length === 0
        ? 'No intersections with the other visible y = f(x) graphs were detected in this window.'
        : null,
    );
  };

  const derivativeLatex = report.derivative ? nodeToLatex(report.derivative) : null;
  const secondLatex = report.secondDerivative ? nodeToLatex(report.secondDerivative) : null;

  return (
    <>
      <dl className="calc-props">
        <ValueRow label="Observed range">
          {report.observedRange
            ? `${formatNumber(report.observedRange.min)} to ${formatNumber(report.observedRange.max)}`
            : 'No finite values in this window'}
        </ValueRow>
        <ValueRow label="y-intercept">
          {report.yIntercept !== null ? formatNumber(report.yIntercept) : 'Undefined at x = 0'}
        </ValueRow>
        <ValueRow label="Symmetry">
          {report.symmetry === 'even'
            ? 'Appears even · f(−x) = f(x)'
            : report.symmetry === 'odd'
              ? 'Appears odd · f(−x) = −f(x)'
              : report.symmetry === 'neither'
                ? 'No symmetry detected numerically'
                : 'Not determined in this window'}
        </ValueRow>
        <ValueRow label="Domain note">
          {report.discontinuities.length === 0
            ? 'No excluded values detected in this window'
            : `Undefined or discontinuous near x ≈ ${report.discontinuities
                .slice(0, 4)
                .map((value) => formatNumber(value))
                .join(', ')}`}
        </ValueRow>
      </dl>
      <p className="calc-footnote">Numerical scan of the current window; not a symbolic domain proof.</p>

      <section className="calc-subsection" aria-labelledby="calc-roots-title">
        <div className="calc-subhead">
          <h3 id="calc-roots-title">Roots</h3>
          <button type="button" className="calc-textbtn" onClick={showRootsAndExtrema}>
            Mark on graph
          </button>
        </div>
        {report.roots.length === 0 ? (
          <p className="calc-hint">No roots detected in the current window.</p>
        ) : (
          <ul className="calc-values">
            {report.roots.slice(0, 10).map((root) => (
              <li key={root}>
                <span>x = {formatNumber(root)}</span>
                <span className="calc-tag">numerical</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="calc-subsection" aria-labelledby="calc-extrema-title">
        <div className="calc-subhead">
          <h3 id="calc-extrema-title">Turning points</h3>
        </div>
        {report.extrema.length === 0 ? (
          <p className="calc-hint">No local extrema detected in the current window.</p>
        ) : (
          <ul className="calc-values">
            {report.extrema.slice(0, 8).map((extremum) => (
              <li key={`${extremum.x}-${extremum.type}`}>
                <span>
                  {formatNumber(extremum.x)}, {formatNumber(extremum.y)}
                </span>
                <span className="calc-tag">{extremum.type === 'maximum' ? 'maximum' : 'minimum'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="calc-subsection" aria-labelledby="calc-derivative-title">
        <div className="calc-subhead">
          <h3 id="calc-derivative-title">Derivative</h3>
          <span className="calc-tag">{derivativeLatex ? 'symbolic' : 'unavailable'}</span>
        </div>
        {derivativeLatex ? (
          <div className="calc-formula">
            <Tex latex={`\\frac{d}{d${variable}}\\left[${parsed.latex ?? expression.input}\\right] = ${derivativeLatex}`} display />
          </div>
        ) : (
          <p className="calc-hint">
            A symbolic derivative is not available for this expression. The tangent slope below is still computed
            numerically.
          </p>
        )}
        {secondLatex ? (
          <div className="calc-formula calc-formula--small">
            <Tex latex={`\\frac{d^2}{d${variable}^2} = ${secondLatex}`} display />
          </div>
        ) : null}
      </section>

      <section className="calc-subsection" aria-labelledby="calc-tangent-title">
        <div className="calc-subhead">
          <h3 id="calc-tangent-title">Tangent line</h3>
          {activeTangent !== null ? (
            <button
              type="button"
              className="calc-textbtn"
              onClick={() => onOverlayChange({ ...overlay, tangent: undefined })}
            >
              Hide
            </button>
          ) : null}
        </div>
        <div className="calc-inline-tool">
          <label>
            <span>x =</span>
            <input type="number" value={tangentX} onChange={(event) => setTangentX(event.target.value)} />
          </label>
          <button type="button" className="btn btn-sm" onClick={computeTangent}>
            Show tangent
          </button>
        </div>
        {tangentInfo ? (
          <div className="calc-result">
            <p>
              Slope <strong>{formatNumber(tangentInfo.slope, 7)}</strong> at ({formatNumber(tangentInfo.x, 6)},{' '}
              {formatNumber(tangentInfo.y, 6)})
            </p>
            <p className="calc-result__equation">{tangentInfo.equation}</p>
            <p className="calc-footnote">Slope computed by a central finite difference (numerical).</p>
          </div>
        ) : null}
      </section>

      <section className="calc-subsection" aria-labelledby="calc-integral-title">
        <div className="calc-subhead">
          <h3 id="calc-integral-title">Definite integral</h3>
          {activeIntegral ? (
            <button
              type="button"
              className="calc-textbtn"
              onClick={() => onOverlayChange({ ...overlay, integral: undefined })}
            >
              Hide shading
            </button>
          ) : null}
        </div>
        <div className="calc-inline-tool calc-inline-tool--three">
          <label>
            <span>from</span>
            <input type="number" value={integralFrom} onChange={(event) => setIntegralFrom(event.target.value)} />
          </label>
          <label>
            <span>to</span>
            <input type="number" value={integralTo} onChange={(event) => setIntegralTo(event.target.value)} />
          </label>
          <button type="button" className="btn btn-sm" onClick={computeIntegral}>
            Shade area
          </button>
        </div>
        {integralValue !== null ? (
          <div className="calc-result">
            <p>
              <Tex
                latex={`\\int_{${Number(integralFrom)}}^{${Number(integralTo)}} ${parsed.latex ?? 'f(x)'}\\,dx \\approx ${formatNumber(integralValue, 8)}`}
                display
              />
            </p>
            <p className="calc-footnote">Adaptive Simpson integration · numerical approximation.</p>
          </div>
        ) : null}
      </section>

      <section className="calc-subsection" aria-labelledby="calc-limit-title">
        <div className="calc-subhead">
          <h3 id="calc-limit-title">Limit</h3>
          <span className="calc-tag">numerical</span>
        </div>
        <div className="calc-inline-tool">
          <label>
            <span>x →</span>
            <input type="number" value={limitX} onChange={(event) => setLimitX(event.target.value)} />
          </label>
          <button type="button" className="btn btn-sm" onClick={computeLimit}>
            Estimate limit
          </button>
        </div>
        {limitTried ? (
          <p className="calc-result">
            {limitValue !== null
              ? `Both sides settle near ${formatNumber(limitValue, 8)}.`
              : 'The two sides did not settle to one finite value.'}
          </p>
        ) : null}
      </section>

      <section className="calc-subsection" aria-labelledby="calc-intersections-title">
        <div className="calc-subhead">
          <h3 id="calc-intersections-title">Intersections</h3>
        </div>
        <button type="button" className="btn btn-sm" onClick={computeIntersections}>
          Find with visible graphs
        </button>
        {intersections ? (
          intersections.length === 0 ? (
            <p className="calc-hint">No intersections detected in the current window.</p>
          ) : (
            <ul className="calc-values calc-values--stack">
              {intersections.slice(0, 10).map((hit, index) => (
                <li key={`${hit.x}-${index}`}>
                  <span>
                    ({formatNumber(hit.x, 7)}, {formatNumber(hit.y, 7)})
                  </span>
                  <span className="calc-tag">with {hit.other}</span>
                </li>
              ))}
            </ul>
          )
        ) : null}
      </section>

      {message ? <p className="calc-notice calc-notice--inline" role="status">{message}</p> : null}
    </>
  );
}

export function AnalysisPanel({
  selectedId,
  selectedExpression,
  parsed,
  expressions,
  parsedMap,
  doc,
  params,
  definitions,
  overlay,
  onOverlayChange,
}: Props) {
  const theme = useResolvedTheme();
  if (!selectedId || !selectedExpression || !parsed) return <EmptySelection />;

  const base: EvalBase = {
    params,
    angleMode: doc.angleMode,
    functions: definitions,
  };

  const header = (
    <div className="calc-analysis-head">
      <span
        className="calc-color calc-color--static"
        style={{ background: resolveCurveColor(selectedExpression.color, theme) }}
        aria-hidden="true"
      />
      <div>
        <strong>{selectedExpression.label || selectedExpression.input || 'Selected expression'}</strong>
        <span className="tiny muted">
          {parsed.kind === 'definition'
            ? `Function definition · ${parsed.name}(${parsed.param})`
            : parsed.kind.replace('-', ' ')}
        </span>
      </div>
    </div>
  );

  if (parsed.kind === 'cartesian' || parsed.kind === 'definition') {
    return (
      <>
        {header}
        <FunctionAnalysis
          key={selectedExpression.id}
          expression={selectedExpression}
          parsed={parsed}
          doc={doc}
          params={params}
          definitions={definitions}
          expressions={expressions}
          parsedMap={parsedMap}
          overlay={overlay}
          onOverlayChange={onOverlayChange}
        />
      </>
    );
  }

  return (
    <>
      {header}
      {parsed.kind === 'point' ? (
        <dl className="calc-props">
          <ValueRow label="Point">{parsed.name ? parsed.name : 'Unnamed point'}</ValueRow>
          <ValueRow label="Coordinates">
            ({formatCoordinate(parsed.x)}, {formatCoordinate(parsed.y)})
          </ValueRow>
          <ValueRow label="Editing">Drag the point on the graph.</ValueRow>
        </dl>
      ) : parsed.kind === 'constant' ? (
        <dl className="calc-props">
          <ValueRow label="Parameter">{parsed.name}</ValueRow>
          <ValueRow label="Value">{formatNumber(parsed.value, 8)}</ValueRow>
          <ValueRow label="Adjustment">Use the parameter slider in the left panel.</ValueRow>
        </dl>
      ) : parsed.kind === 'sequence' ? (
        <div className="calc-subsection">
          <div className="calc-subhead">
            <h3>Sequence values</h3>
            <span className="calc-tag">discrete</span>
          </div>
          <ul className="calc-values">
            {Array.from({ length: 8 }, (_, index) => index + 1).map((n) => {
              let value = NaN;
              try {
                value = parsed.evaluate(n, base);
              } catch {
                value = NaN;
              }
              return (
                <li key={n}>
                  <span>
                    n = {n} · {formatNumber(value)}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="calc-hint">
            The sequence is plotted at integer n across the current window. Adjust the window to see further terms.
          </p>
        </div>
      ) : parsed.kind === 'parametric' ? (
        <dl className="calc-props">
          <ValueRow label="Curve">Parametric pair</ValueRow>
          <ValueRow label="Parameter">t (or θ)</ValueRow>
          <ValueRow label="Range">
            {formatNumber(selectedExpression.tMin ?? 0)} to {formatNumber(selectedExpression.tMax ?? Math.PI * 2)}
          </ValueRow>
          <ValueRow label="Editing">Set the parameter range in the expression options.</ValueRow>
        </dl>
      ) : parsed.kind === 'polar' ? (
        <dl className="calc-props">
          <ValueRow label="Curve">Polar r(θ)</ValueRow>
          <ValueRow label="Range">
            {formatNumber(selectedExpression.tMin ?? 0)} to {formatNumber(selectedExpression.tMax ?? Math.PI * 2)}
          </ValueRow>
          <ValueRow label="Editing">Set the angular range in the expression options.</ValueRow>
        </dl>
      ) : parsed.kind === 'implicit' ? (
        <dl className="calc-props">
          <ValueRow label="Graph">Implicit equation</ValueRow>
          <ValueRow label="Method">Marching-squares contour of F(x, y) = 0</ValueRow>
          <ValueRow label="Equation">
            <Tex latex={parsed.latex ?? selectedExpression.input} />
          </ValueRow>
        </dl>
      ) : parsed.kind === 'inequality' ? (
        <dl className="calc-props">
          <ValueRow label="Graph">Inequality region</ValueRow>
          <ValueRow label="Shading">
            {selectedExpression.visible ? 'Visible' : 'Hidden'}
          </ValueRow>
          <ValueRow label="Method">
            {parsed.boundary ? 'Half-plane fill against a sampled boundary' : 'Region sampling with the predicate'}
          </ValueRow>
          <ValueRow label="Predicate">
            <Tex latex={parsed.latex ?? selectedExpression.input} />
          </ValueRow>
        </dl>
      ) : parsed.kind === 'vertical' ? (
        <dl className="calc-props">
          <ValueRow label="Graph">x = f(y)</ValueRow>
          <ValueRow label="Equation">
            <Tex latex={parsed.latex ?? selectedExpression.input} />
          </ValueRow>
        </dl>
      ) : (
        <p className="calc-hint">This expression has no analysis yet. Correct its syntax to inspect it.</p>
      )}
    </>
  );
}
