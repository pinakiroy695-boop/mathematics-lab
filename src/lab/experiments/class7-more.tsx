import { useMemo, useRef, useState } from 'react';
import {
  ChallengeCard,
  LabChoice,
  LabExplanation,
  LabLegend,
  LabNote,
  LabNumber,
  LabRange,
  LabReadout,
  LabReset,
  LabSteps,
  LabWorkspace,
} from '../components/controls';
import type { ExperimentViewProps } from './types';
import { angleBetween, dist, Pt } from '../../mathematics/geometry';
import {
  formatNumber,
  frequencyTable,
  mean,
  median,
  mode,
  parseDataset,
  round,
} from '../math';

const ink = 'var(--ink)';
const ink2 = 'var(--ink-2)';
const accent = 'var(--accent)';
const success = 'var(--success)';
const muted = 'var(--line-strong)';

function polar(cx: number, cy: number, radius: number, degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  return { x: cx + radius * Math.cos(radians), y: cy - radius * Math.sin(radians) };
}

/* -------------------------------------------------------------------------- */
/* 6. Algebra balance                                                         */
/* -------------------------------------------------------------------------- */

interface EquationState {
  a: number;
  b: number;
  c: number;
}

const PRESETS = [
  { label: 'x + 3 = 7', a: 1, b: 3, c: 7 },
  { label: '2x + 5 = 11', a: 2, b: 5, c: 11 },
  { label: '3x − 4 = 8', a: 3, b: -4, c: 8 },
];

const numberText = (value: number) =>
  Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));

function linearText(a: number, b: number): string {
  if (a === 0) return numberText(b);
  const coefficient = a === 1 ? '' : a === -1 ? '−' : numberText(a);
  if (b === 0) return `${coefficient}x`;
  return `${coefficient}x ${b > 0 ? '+' : '−'} ${numberText(Math.abs(b))}`;
}

export function AlgebraBalance({ completed, onComplete }: ExperimentViewProps) {
  const [presetIndex, setPresetIndex] = useState(0);
  const [state, setState] = useState<EquationState>({ a: 1, b: 3, c: 7 });
  const [amount, setAmount] = useState(3);
  const [log, setLog] = useState<string[]>(['x + 3 = 7']);
  const [history, setHistory] = useState<EquationState[]>([]);
  const [message, setMessage] = useState('');

  const solved = Math.abs(state.a - 1) < 1e-9 && Math.abs(state.b) < 1e-9;
  const met = solved;

  const choosePreset = (index: number) => {
    const preset = PRESETS[index];
    setPresetIndex(index);
    setState({ a: preset.a, b: preset.b, c: preset.c });
    setHistory([]);
    setLog([preset.label]);
    setMessage('');
  };

  const apply = (operation: 'add' | 'subtract' | 'multiply' | 'divide') => {
    if (!Number.isFinite(amount)) {
      setMessage('Enter a finite number.');
      return;
    }
    if (operation === 'divide' && amount === 0) {
      setMessage('Division by zero is undefined, so the equation cannot be divided by 0.');
      return;
    }
    if (operation === 'multiply' && amount === 0) {
      setMessage('Multiplying both sides by 0 would lose the variable. That step is not reversible.');
      return;
    }
    const next: EquationState =
      operation === 'add'
        ? { a: state.a, b: state.b + amount, c: state.c + amount }
        : operation === 'subtract'
          ? { a: state.a, b: state.b - amount, c: state.c - amount }
          : operation === 'multiply'
            ? { a: state.a * amount, b: state.b * amount, c: state.c * amount }
            : { a: state.a / amount, b: state.b / amount, c: state.c / amount };

    setHistory((previous) => [...previous, state]);
    setState(next);
    setLog((previous) => [
      ...previous,
      `${operation === 'add' ? 'Add' : operation === 'subtract' ? 'Subtract' : operation === 'multiply' ? 'Multiply by' : 'Divide by'} ${numberText(amount)} on both sides → ${linearText(next.a, next.b)} = ${numberText(next.c)}`,
    ]);
    setMessage('');
  };

  const undo = () => {
    if (!history.length) return;
    setState(history[history.length - 1]);
    setHistory((previous) => previous.slice(0, -1));
    setLog((previous) => previous.slice(0, -1));
    setMessage('');
  };

  const solution = Math.abs(state.a) < 1e-9 ? null : state.c / state.a;

  return (
    <>
      <LabWorkspace
        label="Equation balance workspace"
        controls={
          <>
            <LabChoice
              label="Equation"
              value={String(presetIndex)}
              onChange={(value) => choosePreset(Number(value))}
              options={PRESETS.map((preset, index) => ({ value: String(index), label: preset.label }))}
            />
            <LabReadout label="Current equation" value={`${linearText(state.a, state.b)} = ${numberText(state.c)}`} />
            <LabNumber label="Number to use" value={amount} onChange={setAmount} min={-50} max={50} step={1} />
            <div className="lab-choice" role="group" aria-label="Operations applied to both sides">
              <button type="button" onClick={() => apply('add')}>Add both sides</button>
              <button type="button" onClick={() => apply('subtract')}>Subtract both sides</button>
              <button type="button" onClick={() => apply('multiply')}>Multiply both sides</button>
              <button type="button" onClick={() => apply('divide')}>Divide both sides</button>
            </div>
            <div className="lab-choice" role="group" aria-label="History">
              <button type="button" onClick={undo} disabled={!history.length}>Undo</button>
              <button type="button" onClick={() => choosePreset(presetIndex)}>Reset</button>
            </div>
            {message ? <p className="form-error" role="alert">{message}</p> : null}
            <LabReadout
              label="Status"
              value={solved ? `x = ${numberText(state.c)}` : 'Variable not isolated'}
              hint={
                solved
                  ? 'The coefficient is 1 and the constant is 0.'
                  : solution !== null
                    ? `Divide both sides by ${numberText(state.a)} to finish.`
                    : 'The variable has disappeared — reset the equation.'
              }
            />
          </>
        }
      >
        <svg viewBox="0 0 480 270" role="img" aria-label="Balance scale showing both sides of the equation">
          <line x1={60} y1={78} x2={420} y2={78} stroke={ink} strokeWidth={2} />
          <line x1={240} y1={78} x2={240} y2={190} stroke={ink} strokeWidth={2} />
          <polygon points="205,220 275,220 240,190" fill={muted} />
          <line x1={110} y1={78} x2={110} y2={108} stroke={ink2} />
          <line x1={370} y1={78} x2={370} y2={108} stroke={ink2} />
          <rect x={48} y={108} width={124} height={9} rx={3} fill={muted} />
          <rect x={308} y={108} width={124} height={9} rx={3} fill={muted} />
          <rect x={62} y={64} width={96} height={30} rx={4} fill={accent} opacity={0.88} />
          <text x={110} y={84} textAnchor="middle" fontSize={13} fill="var(--lab-on-accent)" fontWeight={600}>
            {linearText(state.a, state.b)}
          </text>
          <rect x={322} y={64} width={96} height={30} rx={4} fill={success} opacity={0.88} />
          <text x={370} y={84} textAnchor="middle" fontSize={13} fill="var(--lab-on-success)" fontWeight={600}>
            {numberText(state.c)}
          </text>
          <text x={240} y={246} textAnchor="middle" fontSize={11} fill={ink2}>
            Left side {linearText(state.a, state.b)} · right side {numberText(state.c)}
          </text>
          <text x={240} y={262} textAnchor="middle" fontSize={10} fill={ink2}>
            The beam is level because equal operations were applied to both sides.
          </text>
        </svg>
        <LabLegend
          items={[
            { label: 'Left-hand expression', mark: 'var(--accent)' },
            { label: 'Right-hand value', mark: 'var(--success)' },
          ]}
        />
      </LabWorkspace>

      <LabExplanation>
        <p>
          An equation is a balance. Whatever you do to one side, you must do to the other; otherwise the two sides no
          longer name the same number. Adding, subtracting, multiplying or dividing both sides by the same non-zero
          number produces an equivalent equation with exactly the same solution.
        </p>
        <p>
          The aim is to isolate the variable: first remove the constant, then divide by the coefficient.{' '}
          <span className="lab-formula">ax + b = c ⇒ x = (c − b) / a</span>.
        </p>
        <LabSteps>
          {log.slice(-5).map((line, index) => (
            <li key={`${line}-${index}`}>{line}</li>
          ))}
        </LabSteps>
        {solved ? (
          <LabNote>
            Check: substitute x = {numberText(state.c)} into the original equation and both sides agree.
          </LabNote>
        ) : null}
      </LabExplanation>

      <ChallengeCard
        prompt="Solve the equation shown until the variable stands alone with coefficient 1 and no constant on its side."
        met={met}
        metText={`Solved: x = ${numberText(state.c)}.`}
        unmetText={`The current equation is ${linearText(state.a, state.b)} = ${numberText(state.c)}.`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Angles                                                                  */
/* -------------------------------------------------------------------------- */

export function GeometryAngles({ completed, onComplete }: ExperimentViewProps) {
  const [mode, setMode] = useState<'pair' | 'parallel'>('pair');
  const [angle, setAngle] = useState(55);
  const [transversal, setTransversal] = useState(65);
  const [pair, setPair] = useState<'vertical' | 'linear'>('vertical');

  const supplementary = 180 - angle;
  const coInterior = 180 - transversal;
  const met = mode === 'pair' ? angle === 90 : transversal === 90;

  const cx = 240;
  const cy = 150;
  const radius = 180;
  const far = polar(cx, cy, radius, angle);
  const near = polar(cx, cy, radius, angle + 180);

  const labelFor = (degrees: number, value: string, color: string) => {
    const point = polar(cx, cy, 102, degrees);
    return (
      <text x={point.x} y={point.y} textAnchor="middle" fontSize={12} fill={color} fontWeight={600}>
        {value}
      </text>
    );
  };

  const reset = () => {
    setMode('pair');
    setAngle(55);
    setTransversal(65);
    setPair('vertical');
  };

  return (
    <>
      <LabWorkspace
        label="Angle workspace"
        controls={
          <>
            <LabChoice
              label="Workspace"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'pair', label: 'Intersecting lines' },
                { value: 'parallel', label: 'Parallel lines' },
              ]}
            />
            {mode === 'pair' ? (
              <>
                <LabRange label="Rotate the second line" value={angle} min={0} max={180} onChange={setAngle} suffix="°" />
                <LabChoice
                  label="Highlight a pair"
                  value={pair}
                  onChange={setPair}
                  options={[
                    { value: 'vertical', label: 'Vertically opposite' },
                    { value: 'linear', label: 'Linear pair' },
                  ]}
                />
                <LabReadout label="All four angles" value={`${angle}°, ${supplementary}°, ${angle}°, ${supplementary}°`} />
                <LabReadout
                  label={pair === 'vertical' ? 'Vertically opposite' : 'Linear pair'}
                  value={pair === 'vertical' ? `${angle}° and ${angle}°` : `${angle}° + ${supplementary}° = 180°`}
                  hint={pair === 'vertical' ? 'They are equal.' : 'They sit on a straight line.'}
                />
              </>
            ) : (
              <>
                <LabRange label="Transversal angle" value={transversal} min={20} max={160} onChange={setTransversal} suffix="°" />
                <LabChoice
                  label="Highlight a pair"
                  value={pair === 'vertical' ? 'vertical' : 'linear'}
                  onChange={(value) => setPair(value)}
                  options={[
                    { value: 'vertical', label: 'Alternate interior' },
                    { value: 'linear', label: 'Co-interior' },
                  ]}
                />
                <LabReadout
                  label={pair === 'vertical' ? 'Alternate interior' : 'Co-interior'}
                  value={pair === 'vertical' ? `${transversal}° and ${transversal}°` : `${transversal}° + ${coInterior}° = 180°`}
                  hint="The two horizontal lines are parallel."
                />
                <LabReadout label="Corresponding" value={`${transversal}° and ${transversal}°`} hint="Equal, in matching positions." />
              </>
            )}
            <LabReset onClick={reset} />
          </>
        }
      >
        {mode === 'pair' ? (
          <svg viewBox="0 0 480 300" role="img" aria-label={`Two intersecting lines with angles ${angle} and ${supplementary} degrees`}>
            <line x1={40} y1={cy} x2={440} y2={cy} stroke={ink2} strokeWidth={1.6} />
            <line x1={near.x} y1={near.y} x2={far.x} y2={far.y} stroke={accent} strokeWidth={2} />
            <path
              d={`M ${polar(cx, cy, 58, 0).x} ${polar(cx, cy, 58, 0).y} A 58 58 0 ${angle > 180 ? 1 : 0} 0 ${polar(cx, cy, 58, angle).x} ${polar(cx, cy, 58, angle).y}`}
              fill="none"
              stroke={success}
              strokeWidth={1.6}
            />
            {labelFor(angle / 2, `${angle}°`, pair === 'vertical' ? success : ink)}
            {labelFor((angle + 180) / 2, `${supplementary}°`, pair === 'linear' ? success : ink)}
            {labelFor(180 + angle / 2, `${angle}°`, pair === 'vertical' ? success : ink)}
            {labelFor(270 + angle / 2, `${supplementary}°`, pair === 'linear' ? success : ink)}
            <circle cx={cx} cy={cy} r={4} fill={ink} />
            <text x={40} y={286} fontSize={10} fill={ink2}>
              {pair === 'vertical'
                ? 'Vertically opposite angles are equal.'
                : 'Adjacent angles on a straight line add to 180°.'}
            </text>
          </svg>
        ) : (
          <svg viewBox="0 0 480 300" role="img" aria-label="Two parallel lines cut by a transversal">
            <line x1={40} y1={100} x2={440} y2={100} stroke={ink2} strokeWidth={1.6} />
            <line x1={40} y1={220} x2={440} y2={220} stroke={ink2} strokeWidth={1.6} />
            {(() => {
              const slopeRatio = Math.cos((transversal * Math.PI) / 180) / Math.sin((transversal * Math.PI) / 180);
              const topX = cx + (cy - 100) * slopeRatio;
              const bottomX = cx + (cy - 220) * slopeRatio;
              return (
                <>
                  <line
                    x1={cx + (cy - 20) * slopeRatio}
                    y1={20}
                    x2={cx + (cy - 280) * slopeRatio}
                    y2={280}
                    stroke={accent}
                    strokeWidth={2}
                  />
                  <circle cx={topX} cy={100} r={3.5} fill={ink} />
                  <circle cx={bottomX} cy={220} r={3.5} fill={ink} />
                  <text x={topX + 8} y={92} fontSize={11} fill={pair === 'vertical' ? success : ink}>
                    {transversal}°
                  </text>
                  <text x={topX - 8} y={92} fontSize={11} textAnchor="end" fill={pair === 'linear' ? success : ink2}>
                    {coInterior}°
                  </text>
                  <text x={bottomX + 8} y={212} fontSize={11} fill={pair === 'linear' ? success : ink2}>
                    {transversal}°
                  </text>
                  <text x={bottomX - 8} y={212} fontSize={11} textAnchor="end" fill={pair === 'vertical' ? success : ink}>
                    {coInterior}°
                  </text>
                  <text x={40} y={286} fontSize={10} fill={ink2}>
                    {pair === 'vertical'
                      ? `Alternate interior angles: ${coInterior}° and ${coInterior}°.`
                      : `Co-interior angles: ${transversal}° + ${coInterior}° = 180°.`}
                  </text>
                </>
              );
            })()}
          </svg>
        )}
      </LabWorkspace>

      <LabExplanation>
        <p>
          When two straight lines cross, four angles are formed. Angles opposite each other are <strong>vertically
          opposite</strong> and are equal. Angles next to each other along a straight line form a <strong>linear
          pair</strong> and add to 180°.
        </p>
        <p>
          A transversal cuts two parallel lines at matching angles. Corresponding angles are equal, alternate interior
          angles are equal, and co-interior angles add to 180°:{' '}
          <span className="lab-formula">co-interior: θ + (180° − θ) = 180°</span>.
        </p>
        <LabSteps>
          {mode === 'pair' ? (
            <>
              <li>The second line is rotated {angle}° from the first.</li>
              <li>Horizontal line and rotated line create {angle}°, {supplementary}°, {angle}°, {supplementary}° around the crossing.</li>
              <li>{angle === 90 ? 'All four angles are 90°: the lines are perpendicular.' : 'Vertical pairs match; adjacent pairs add to 180°.'}</li>
            </>
          ) : (
            <>
              <li>The transversal makes {transversal}° with the parallel lines.</li>
              <li>Corresponding and alternate interior angles are also {transversal}°.</li>
              <li>Co-interior angles are supplementary: {transversal}° + {coInterior}° = 180°.</li>
            </>
          )}
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Make every angle at the crossings a right angle (90°)."
        met={met}
        metText="Every angle at the crossing is 90°."
        unmetText={mode === 'pair' ? `The angles are ${angle}° and ${supplementary}°.` : `The transversal is at ${transversal}°.`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Triangles                                                               */
/* -------------------------------------------------------------------------- */

const INITIAL_TRIANGLE: Pt[] = [
  { x: 70, y: 260 },
  { x: 380, y: 260 },
  { x: 150, y: 70 },
];

export function TriangleExplorer({ completed, onComplete }: ExperimentViewProps) {
  const [points, setPoints] = useState<Pt[]>(INITIAL_TRIANGLE);
  const [drag, setDrag] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const move = (event: React.PointerEvent<SVGSVGElement>) => {
    if (drag === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 480;
    const y = ((event.clientY - rect.top) / rect.height) * 320;
    setPoints((previous) =>
      previous.map((point, index) =>
        index === drag
          ? { x: Math.max(24, Math.min(456, x)), y: Math.max(24, Math.min(296, y)) }
          : point,
      ),
    );
  };

  const angles = useMemo(
    () =>
      points.map((point, index) => {
        const next = points[(index + 1) % 3];
        const previous = points[(index + 2) % 3];
        return round(
          angleBetween({ x: next.x - point.x, y: next.y - point.y }, { x: previous.x - point.x, y: previous.y - point.y }),
          1,
        );
      }),
    [points],
  );

  const sides = useMemo(
    () => [dist(points[0], points[1]), dist(points[1], points[2]), dist(points[2], points[0])],
    [points],
  );
  const sum = round(angles.reduce((total, value) => total + value, 0), 1);
  const sorted = [...sides].sort((a, b) => a - b);
  const isosceles = Math.abs(sorted[0] - sorted[1]) < 1.5 || Math.abs(sorted[1] - sorted[2]) < 1.5;
  const equilateral = Math.abs(sorted[0] - sorted[2]) < 1.5;
  const obtuse = angles.some((value) => value > 90.5);
  const right = angles.some((value) => Math.abs(value - 90) < 1.5);
  const sideType = equilateral ? 'Equilateral' : isosceles ? 'Isosceles' : 'Scalene';
  const angleType = right ? 'Right-angled' : obtuse ? 'Obtuse-angled' : 'Acute-angled';
  const valid =
    sides[0] + sides[1] > sides[2] &&
    sides[1] + sides[2] > sides[0] &&
    sides[2] + sides[0] > sides[1];
  const met = valid && isosceles && obtuse && !equilateral;

  const centroid = {
    x: (points[0].x + points[1].x + points[2].x) / 3,
    y: (points[0].y + points[1].y + points[2].y) / 3,
  };

  return (
    <>
      <LabWorkspace
        label="Triangle workspace"
        controls={
          <>
            <LabReadout label="Side lengths" value={sides.map((side) => formatNumber(side, 1)).join(' · ')} hint="Measured in diagram units." />
            <LabReadout label="Angles" value={angles.map((value) => `${value}°`).join(' · ')} />
            <LabReadout label="Angle sum" value={`${sum}°`} hint="The interior angles of a triangle total 180°." />
            <LabReadout label="By sides" value={sideType} />
            <LabReadout label="By angles" value={angleType} />
            <span className={`c7-verdict ${valid ? 'yes' : 'no'}`.trim()}>
              {valid ? 'Triangle inequality holds' : 'Invalid triangle: two sides cannot reach'}
            </span>
            <LabNote>Drag any vertex. Classification tolerates a 1.5-unit difference when dragging.</LabNote>
            <LabReset onClick={() => setPoints(INITIAL_TRIANGLE)} label="Reset vertices" />
          </>
        }
      >
        <svg
          ref={svgRef}
          viewBox="0 0 480 320"
          role="img"
          aria-label={`Triangle with angles ${angles.join(', ')} degrees`}
          onPointerMove={move}
          onPointerUp={() => setDrag(null)}
          onPointerLeave={() => setDrag(null)}
        >
          <polygon
            points={points.map((point) => `${point.x},${point.y}`).join(' ')}
            fill="var(--lab-fill-neutral)"
            stroke={accent}
            strokeWidth={2}
          />
          {points.map((point, index) => {
            const next = points[(index + 1) % 3];
            const midpoint = { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 };
            return (
              <text key={`side-${index}`} x={midpoint.x} y={midpoint.y} textAnchor="middle" fontSize={10} fill={ink2}>
                {formatNumber(sides[index], 1)}
              </text>
            );
          })}
          {points.map((point, index) => (
            <text
              key={`angle-${index}`}
              x={point.x + (centroid.x - point.x) * 0.28}
              y={point.y + (centroid.y - point.y) * 0.28}
              textAnchor="middle"
              fontSize={11}
              fill={obtuse && angles[index] > 90 ? ink : ink2}
              fontWeight={600}
            >
              {angles[index]}°
            </text>
          ))}
          {points.map((point, index) => (
            <circle
              key={`handle-${index}`}
              cx={point.x}
              cy={point.y}
              r={10}
              fill="var(--surface)"
              stroke={accent}
              strokeWidth={2}
              className="lab-drag"
              onPointerDown={(event) => {
                event.preventDefault();
                setDrag(index);
                event.currentTarget.setPointerCapture?.(event.pointerId);
              }}
            />
          ))}
          <text x={24} y={310} fontSize={10} fill={ink2}>
            {angles[0]}° + {angles[1]}° + {angles[2]}° = {sum}°
          </text>
        </svg>
      </LabWorkspace>

      <LabExplanation>
        <p>
          The three interior angles of any triangle in the plane add to 180°. Split the triangle with a line parallel
          to one side through the opposite vertex, and the two alternate angles equal the other two interior angles;
          together with the vertex angle they form a straight line.
        </p>
        <p>
          The longest side lies opposite the largest angle. The <strong>triangle inequality</strong> says any two
          sides together must exceed the third:{' '}
          <span className="lab-formula">
            {formatNumber(sides[0], 1)} + {formatNumber(sides[1], 1)} &gt; {formatNumber(sides[2], 1)}
          </span>.
        </p>
        <LabSteps>
          <li>{sideType}: {isosceles ? 'two or more sides are equal within dragging tolerance.' : 'no two sides are equal.'}</li>
          <li>{angleType}: {right ? 'one angle is 90°.' : obtuse ? 'one angle is greater than 90°.' : 'every angle is less than 90°.'}</li>
          <li>Angle sum: {angles[0]}° + {angles[1]}° + {angles[2]}° = {sum}°.</li>
          <li>{valid ? 'The triangle inequality is satisfied, so the three vertices form a real triangle.' : 'The points are collinear or too close; move a vertex to restore a real triangle.'}</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Build an isosceles triangle that also has one obtuse angle."
        met={met}
        metText={`Isosceles and obtuse: angles ${angles.join('°, ')}°.`}
        unmetText={`Currently ${sideType.toLowerCase()} and ${angleType.toLowerCase()}.`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Perimeter and area                                                      */
/* -------------------------------------------------------------------------- */

export function PerimeterArea({ completed, onComplete }: ExperimentViewProps) {
  const [shape, setShape] = useState<'rectangle' | 'square'>('rectangle');
  const [length, setLength] = useState(5);
  const [breadth, setBreadth] = useState(3);
  const [highlight, setHighlight] = useState<'perimeter' | 'area'>('area');

  const width = shape === 'square' ? length : length;
  const height = shape === 'square' ? length : breadth;
  const perimeter = 2 * (width + height);
  const area = width * height;
  const met = shape === 'rectangle' && perimeter === 24 && area === 32;

  const unit = Math.min(340 / width, 200 / height);
  const rectWidth = width * unit;
  const rectHeight = height * unit;
  const left = 240 - rectWidth / 2;
  const top = 150 - rectHeight / 2;

  const reset = () => {
    setShape('rectangle');
    setLength(5);
    setBreadth(3);
    setHighlight('area');
  };

  return (
    <>
      <LabWorkspace
        label="Perimeter and area workspace"
        controls={
          <>
            <LabChoice
              label="Shape"
              value={shape}
              onChange={setShape}
              options={[
                { value: 'rectangle', label: 'Rectangle' },
                { value: 'square', label: 'Square' },
              ]}
            />
            <LabRange label={shape === 'square' ? 'Side' : 'Length'} value={length} min={1} max={30} onChange={setLength} suffix=" m" />
            {shape === 'rectangle' ? (
              <LabRange label="Breadth" value={breadth} min={1} max={30} onChange={setBreadth} suffix=" m" />
            ) : null}
            <LabChoice
              label="Highlight"
              value={highlight}
              onChange={setHighlight}
              options={[
                { value: 'area', label: 'Area' },
                { value: 'perimeter', label: 'Perimeter' },
              ]}
            />
            <LabReadout label="Perimeter" value={`${perimeter} m`} hint="Distance around the boundary." />
            <LabReadout label="Area" value={`${area} m²`} hint="Surface covered." />
            <LabReadout
              label="If length increases by 1 m"
              value={`Area ${(width + 1) * height} m² · perimeter ${2 * (width + 1 + height)} m`}
              hint="Area rises by the breadth; perimeter rises by 2."
            />
            <LabReset onClick={reset} />
          </>
        }
      >
        <svg viewBox="0 0 480 300" role="img" aria-label={`Rectangle ${width} metres by ${height} metres`}>
          <rect
            x={left}
            y={top}
            width={rectWidth}
            height={rectHeight}
            fill={highlight === 'area' ? 'var(--lab-fill-accent-strong)' : 'var(--surface-2)'}
            stroke={accent}
            strokeWidth={highlight === 'perimeter' ? 5 : 1.6}
          />
          <text x={240} y={top - 10} textAnchor="middle" fontSize={11} fill={ink2}>
            {width} m
          </text>
          <text x={left - 12} y={150} textAnchor="end" fontSize={11} fill={ink2}>
            {height} m
          </text>
          <text x={240} y={top + rectHeight / 2 + 4} textAnchor="middle" fontSize={12} fill={ink} fontWeight={600}>
            {area} m²
          </text>
          <text x={240} y={282} textAnchor="middle" fontSize={11} fill={ink2}>
            A room {width} m by {height} m needs {area} m² of flooring and {perimeter} m of skirting.
          </text>
        </svg>
        <LabLegend
          items={[
            { label: 'Boundary (perimeter)', mark: 'var(--accent)' },
            { label: 'Surface (area)', mark: 'var(--line-strong)' },
          ]}
        />
      </LabWorkspace>

      <LabExplanation>
        <p>
          Perimeter and area answer different questions. Perimeter measures the length of the boundary in metres;
          area measures the surface inside in square metres. Changing one dimension changes both, but not in the same
          proportion.
        </p>
        <p>
          For a rectangle, <span className="lab-formula">P = 2(l + b)</span> and{' '}
          <span className="lab-formula">A = l × b</span>. A square is the special case l = b, giving P = 4a and A = a².
        </p>
        <LabSteps>
          <li>Perimeter: 2 × ({width} + {height}) = {perimeter} m.</li>
          <li>Area: {width} × {height} = {area} m².</li>
          <li>Doubling both dimensions would multiply the perimeter by 2 but the area by 4 — lengths and areas scale differently.</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Build a rectangle with perimeter 24 m and area 32 m²."
        met={met}
        metText={`${width} m by ${height} m gives perimeter 24 m and area 32 m².`}
        unmetText={`Current perimeter ${perimeter} m, area ${area} m².`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. Data                                                                   */
/* -------------------------------------------------------------------------- */

export function DataHandling({ completed, onComplete }: ExperimentViewProps) {
  const [raw, setRaw] = useState('4, 6, 4, 8, 5, 3');
  const { values, invalidTokens } = useMemo(() => parseDataset(raw), [raw]);
  const rows = useMemo(() => frequencyTable(values), [values]);
  const average = mean(values);
  const middle = median(values);
  const modes = mode(values);
  const maximumCount = rows.reduce((max, row) => Math.max(max, row.count), 0);
  const met = average !== null && Math.abs(average - 5) < 1e-6 && modes.unique && modes.values[0] === 4;

  const reset = () => setRaw('4, 6, 4, 8, 5, 3');

  return (
    <>
      <LabWorkspace
        label="Data handling workspace"
        controls={
          <>
            <div className="lab-control">
              <label htmlFor="lab-dataset">Data set</label>
              <input
                id="lab-dataset"
                className="input"
                value={raw}
                onChange={(event) => setRaw(event.target.value)}
                placeholder="4, 6, 4, 8, 5, 3"
              />
              <span className="lab-control-hint">Separate values with commas or spaces. Up to 60 values.</span>
            </div>
            {invalidTokens.length ? (
              <p className="form-error" role="alert">
                Ignored because they are not numbers: {invalidTokens.join(', ')}.
              </p>
            ) : null}
            <LabReadout label="Observations" value={values.length} />
            <LabReadout label="Mean" value={average === null ? '—' : formatNumber(average, 2)} />
            <LabReadout
              label="Median"
              value={middle === null ? '—' : formatNumber(middle, 2)}
              hint="Middle value after sorting; average of the two middle values for an even count."
            />
            <LabReadout
              label="Mode"
              value={modes.values.length ? modes.values.join(', ') : '—'}
              hint={modes.values.length ? (modes.unique ? 'One most frequent value.' : 'More than one most frequent value.') : 'No observations yet.'}
            />
            <LabReadout
              label="Range"
              value={values.length ? `${formatNumber(Math.min(...values), 2)} to ${formatNumber(Math.max(...values), 2)}` : '—'}
            />
            <LabReset onClick={reset} />
          </>
        }
      >
        {values.length ? (
          <svg viewBox="0 0 460 280" role="img" aria-label="Bar graph of the frequency of each value">
            <line x1={40} y1={230} x2={440} y2={230} stroke={ink2} strokeWidth={1.4} />
            <line x1={40} y1={230} x2={40} y2={30} stroke={ink2} strokeWidth={1.4} />
            {[0, 1, 2, 3, 4, 5].map((tick) => {
              const maxTick = Math.max(maximumCount, 1);
              if (tick > maxTick) return null;
              const y = 230 - (tick / maxTick) * 180;
              return (
                <g key={tick}>
                  <line x1={36} y1={y} x2={40} y2={y} stroke={muted} />
                  <text x={32} y={y + 3} textAnchor="end" fontSize={9} fill={ink2}>
                    {tick}
                  </text>
                </g>
              );
            })}
            {rows.map((row, index) => {
              const barWidth = Math.max(4, Math.min(46, 380 / rows.length - 8));
              const gap = 380 / rows.length;
              const height = (row.count / Math.max(maximumCount, 1)) * 180;
              const x = 56 + index * gap + (gap - barWidth) / 2;
              return (
                <g key={row.value}>
                  <rect x={x} y={230 - height} width={barWidth} height={height} rx={2} fill={accent} opacity={0.82} />
                  <text x={x + barWidth / 2} y={230 - height - 5} textAnchor="middle" fontSize={10} fill={ink}>
                    {row.count}
                  </text>
                  <text x={x + barWidth / 2} y={246} textAnchor="middle" fontSize={10} fill={ink2}>
                    {row.value}
                  </text>
                </g>
              );
            })}
            <text x={240} y={270} textAnchor="middle" fontSize={10} fill={ink2}>
              Value on the horizontal axis; frequency on the vertical axis.
            </text>
          </svg>
        ) : (
          <div className="lab-empty">Enter at least one number to draw the frequency graph.</div>
        )}
        {rows.length ? (
          <div className="lab-table-scroll">
          <table className="lab-place-table" aria-label="Frequency table">
            <caption>Frequency table</caption>
            <thead>
              <tr>
                <th scope="col">Value</th>
                {rows.map((row) => (
                  <th key={row.value} scope="col">{row.value}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Frequency</th>
                {rows.map((row) => (
                  <td key={row.value}>{row.count}</td>
                ))}
              </tr>
            </tbody>
          </table>
          </div>
        ) : null}
      </LabWorkspace>

      <LabExplanation>
        <p>
          A frequency table counts how often each value occurs. The bar graph shows those counts as heights, so the
          shape of the data becomes visible. The scale must start at zero and use equal steps, or the picture
          exaggerates differences.
        </p>
        <p>
          The mean uses every observation, the median is the middle after sorting, and the mode is the most frequent
          value. <span className="lab-formula">mean = sum ÷ count</span>.
        </p>
        <LabSteps>
          <li>Sorted values: {[...values].sort((a, b) => a - b).join(', ') || '—'}.</li>
          <li>Sum = {formatNumber(values.reduce((total, value) => total + value, 0), 2)}; count = {values.length}.</li>
          <li>Mean = {average === null ? '—' : formatNumber(average, 2)}; median = {middle === null ? '—' : formatNumber(middle, 2)}; mode = {modes.values.join(', ') || '—'}.</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Enter a data set whose mean is 5 and whose mode is 4."
        met={met}
        metText={`Mean ${formatNumber(average ?? 0, 2)} and unique mode 4.`}
        unmetText={
          average === null
            ? 'Enter some numbers first.'
            : `Current mean ${formatNumber(average, 2)}; mode ${modes.values.join(', ') || 'none'}.`
        }
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}
