import { useMemo, useRef, useState } from 'react';
import {
  ChallengeCard,
  LabChoice,
  LabExplanation,
  LabLegend,
  LabNote,
  LabReadout,
  LabRange,
  LabReset,
  LabSelect,
  LabSteps,
  LabWorkspace,
} from '../components/controls';
import type { ExperimentViewProps } from './types';
import {
  measureQuadrilateral,
  QUAD_PROPERTIES,
  QUADRILATERAL_PRESETS,
  type Pt,
} from '../../mathematics/geometry';
import {
  cone,
  cube,
  cuboid,
  cylinder,
  sphere,
  type SolidResult,
} from '../../mathematics/mensuration';
import {
  compoundInterest,
  discount,
  percentageChange,
  profitLoss,
  simpleInterest,
  type CompoundingFrequency,
} from '../../mathematics/percentages';
import { formatNumber } from '../math';

const ink = 'var(--ink)';
const ink2 = 'var(--ink-2)';
const accent = 'var(--accent)';
const success = 'var(--success)';
const muted = 'var(--line-strong)';

/* -------------------------------------------------------------------------- */
/* 6. Quadrilaterals                                                          */
/* -------------------------------------------------------------------------- */

const CENTER = { x: 240, y: 180 };

const initialQuad: Pt[] = QUADRILATERAL_PRESETS[2].build().map((point) => ({
  x: CENTER.x + point.x * 1.05,
  y: CENTER.y + point.y * 1.05,
}));

export function QuadrilateralExplorer({ completed, onComplete }: ExperimentViewProps) {
  const [points, setPoints] = useState<Pt[]>(initialQuad);
  const [drag, setDrag] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const move = (event: React.PointerEvent<SVGSVGElement>) => {
    if (drag === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 480;
    const y = ((event.clientY - rect.top) / rect.height) * 360;
    setPoints((previous) =>
      previous.map((point, index) =>
        index === drag
          ? { x: Math.max(24, Math.min(456, x)), y: Math.max(24, Math.min(336, y)) }
          : point,
      ),
    );
  };

  const measurements = useMemo(() => measureQuadrilateral(points), [points]);
  const primary = measurements.kinds[0] ?? 'quadrilateral';
  const kindLabel = primary.charAt(0).toUpperCase() + primary.slice(1);
  const met = measurements.kinds.includes('rectangle');
  const centroid = {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };

  const preset = (id: string) => {
    const found = QUADRILATERAL_PRESETS.find((entry) => entry.id === id);
    if (!found) return;
    setPoints(
      found.build().map((point) => ({
        x: CENTER.x + point.x * 1.05,
        y: CENTER.y + point.y * 1.05,
      })),
    );
  };

  return (
    <>
      <LabWorkspace
        label="Quadrilateral workspace"
        controls={
          <>
            <div className="lab-control">
              <span className="lab-control-label">Starting shapes</span>
              <div className="lab-choice" role="group" aria-label="Load a quadrilateral">
                {QUADRILATERAL_PRESETS.map((entry) => (
                  <button key={entry.id} type="button" onClick={() => preset(entry.id)}>
                    {entry.name}
                  </button>
                ))}
              </div>
            </div>
            <LabReadout label="Classification" value={kindLabel} hint={measurements.kinds.join(' · ')} />
            <LabReadout label="Sides" value={measurements.sides.map((side) => formatNumber(side, 1)).join(' · ')} />
            <LabReadout label="Angles" value={measurements.angles.map((angle) => `${formatNumber(angle, 1)}°`).join(' · ')} />
            <LabReadout label="Angle sum" value={`${formatNumber(measurements.angleSum, 1)}°`} hint="A quadrilateral always totals 360°." />
            <LabReadout label="Diagonals" value={measurements.diagonals.map((value) => formatNumber(value, 1)).join(' · ')} />
            <LabReadout
              label="Parallel pairs"
              value={measurements.parallelPairs.length}
              hint={measurements.parallelPairs.length ? 'Opposite sides detected as parallel.' : 'No opposite sides are parallel.'}
            />
            <span className={`c7-verdict ${measurements.isConvex ? 'yes' : 'no'}`.trim()}>
              {measurements.selfIntersecting ? 'Sides cross — not a simple quadrilateral' : measurements.isConvex ? 'Convex quadrilateral' : 'Concave quadrilateral'}
            </span>
            <LabReset
              label="Reset shape"
              onClick={() => setPoints(initialQuad)}
            />
          </>
        }
      >
        <svg
          ref={svgRef}
          viewBox="0 0 480 360"
          role="img"
          aria-label={`Quadrilateral classified as ${kindLabel}`}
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
            const next = points[(index + 1) % 4];
            return (
              <text
                key={`side-${index}`}
                x={(point.x + next.x) / 2}
                y={(point.y + next.y) / 2}
                textAnchor="middle"
                fontSize={10}
                fill={ink2}
              >
                {formatNumber(measurements.sides[index], 1)}
              </text>
            );
          })}
          {points.map((point, index) => (
            <text
              key={`angle-${index}`}
              x={point.x + (centroid.x - point.x) * 0.22}
              y={point.y + (centroid.y - point.y) * 0.22}
              textAnchor="middle"
              fontSize={10}
              fill={ink}
              fontWeight={600}
            >
              {formatNumber(measurements.angles[index] ?? 0, 0)}°
            </text>
          ))}
          {points.map((point, index) => (
            <circle
              key={`handle-${index}`}
              cx={point.x}
              cy={point.y}
              r={9}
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
          <text x={24} y={348} fontSize={10} fill={ink2}>
            Drag any vertex. Properties are recalculated from the four coordinates.
          </text>
        </svg>
      </LabWorkspace>

      <LabExplanation>
        <p>
          A quadrilateral is classified by its sides and angles, not by how it is drawn. A square has four equal sides
          and four right angles; a rectangle has right angles without requiring equal sides; a parallelogram has two
          pairs of parallel sides; a rhombus has four equal sides; a trapezium has exactly one pair of parallel sides.
        </p>
        <p>
          The interior angles of every quadrilateral add to 360°, because a diagonal splits it into two triangles of
          180° each. Here the measured sum is {formatNumber(measurements.angleSum, 1)}°.
        </p>
        <LabSteps>
          <li>Measured sides: {measurements.sides.map((side) => formatNumber(side, 1)).join(', ')}.</li>
          <li>Measured angles: {measurements.angles.map((angle) => `${formatNumber(angle, 1)}°`).join(', ')}.</li>
          <li>
            {measurements.parallelPairs.length === 2
              ? 'Both pairs of opposite sides are parallel.'
              : measurements.parallelPairs.length === 1
                ? 'Exactly one pair of opposite sides is parallel.'
                : 'No pair of opposite sides is parallel.'}
          </li>
          <li>The strongest classification is {kindLabel}. {QUAD_PROPERTIES[primary][0]}</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Adjust the quadrilateral until it is a rectangle. A square also counts."
        met={met}
        metText="The shape has four right angles and two pairs of parallel sides, so it is a rectangle."
        unmetText={`Current classification: ${kindLabel}. Adjust the vertices or load the rectangle preset.`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Mensuration                                                             */
/* -------------------------------------------------------------------------- */

type SolidShape = 'cube' | 'cuboid' | 'cylinder' | 'cone' | 'sphere';

function prettyFormula(value: string): string {
  return value
    .replace(/\\pi/g, 'π')
    .replace(/\\times/g, '×')
    .replace(/\\tfrac\{1\}\{3\}/g, '⅓')
    .replace(/\\tfrac\{4\}\{3\}/g, '⁴⁄₃')
    .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\/g, '');
}

export function MensurationVisualiser({ completed, onComplete }: ExperimentViewProps) {
  const [shape, setShape] = useState<SolidShape>('cuboid');
  const [length, setLength] = useState(5);
  const [breadth, setBreadth] = useState(3);
  const [height, setHeight] = useState(2);
  const [radius, setRadius] = useState(3);

  const result = useMemo<SolidResult | null>(() => {
    try {
      if (shape === 'cube') return cube(length, 'cm');
      if (shape === 'cuboid') return cuboid(length, breadth, height, 'cm');
      if (shape === 'cylinder') return cylinder(radius, height, 'cm');
      if (shape === 'cone') return cone(radius, height, 'cm');
      return sphere(radius, 'cm');
    } catch {
      return null;
    }
  }, [shape, length, breadth, height, radius]);

  const met =
    shape === 'cuboid' &&
    Boolean(result) &&
    Math.abs((result?.volume ?? 0) - 24) < 1e-9 &&
    Math.abs((result?.tsa ?? 0) - 52) < 1e-9;

  const maxDimension = Math.max(length, breadth, height, radius, 1);
  const scale = 170 / maxDimension;
  // A cube has equal edges; its single control drives every drawn dimension.
  const drawDepth = shape === 'cube' ? length : breadth;
  const drawHeight = shape === 'cube' ? length : height;
  const frontWidth = length * scale;
  const frontHeight = drawHeight * scale;
  const depth = drawDepth * scale * 0.45;
  const ox = 120;
  const oy = 250;

  const reset = () => {
    setShape('cuboid');
    setLength(5);
    setBreadth(3);
    setHeight(2);
    setRadius(3);
  };

  const volume = result?.volume ?? 0;
  const tsa = result?.tsa ?? 0;

  return (
    <>
      <LabWorkspace
        label="Mensuration workspace"
        controls={
          <>
            <LabSelect
              label="Solid"
              value={shape}
              onChange={setShape}
              options={[
                { value: 'cube', label: 'Cube' },
                { value: 'cuboid', label: 'Cuboid' },
                { value: 'cylinder', label: 'Cylinder' },
                { value: 'cone', label: 'Cone' },
                { value: 'sphere', label: 'Sphere' },
              ]}
            />
            {shape === 'cube' ? (
              <LabRange label="Edge" value={length} min={1} max={12} onChange={setLength} suffix=" cm" />
            ) : null}
            {shape === 'cuboid' ? (
              <>
                <LabRange label="Length" value={length} min={1} max={12} onChange={setLength} suffix=" cm" />
                <LabRange label="Breadth" value={breadth} min={1} max={12} onChange={setBreadth} suffix=" cm" />
                <LabRange label="Height" value={height} min={1} max={12} onChange={setHeight} suffix=" cm" />
              </>
            ) : null}
            {shape === 'cylinder' || shape === 'cone' ? (
              <>
                <LabRange label="Radius" value={radius} min={1} max={10} onChange={setRadius} suffix=" cm" />
                <LabRange label="Height" value={height} min={1} max={12} onChange={setHeight} suffix=" cm" />
              </>
            ) : null}
            {shape === 'sphere' ? (
              <LabRange label="Radius" value={radius} min={1} max={10} onChange={setRadius} suffix=" cm" />
            ) : null}
            <LabReadout label="Surface area" value={`${formatNumber(tsa, 2)} cm²`} hint={`Lateral/curved: ${formatNumber(result?.lsa ?? 0, 2)} cm²`} />
            <LabReadout label="Volume" value={`${formatNumber(volume, 2)} cm³`} />
            {result?.slant ? <LabReadout label="Slant height" value={`${formatNumber(result.slant, 2)} cm`} /> : null}
            <LabReset onClick={reset} />
          </>
        }
      >
        <svg viewBox="0 0 460 330" role="img" aria-label={`${shape} with the chosen dimensions`}>
          {shape === 'cube' || shape === 'cuboid' ? (
            <>
              <polygon
                points={`${ox},${oy - frontHeight} ${ox + frontWidth},${oy - frontHeight} ${ox + frontWidth + depth},${oy - frontHeight - depth} ${ox + depth},${oy - frontHeight - depth}`}
                fill="var(--surface-2)"
                stroke={ink2}
              />
              <polygon
                points={`${ox + frontWidth},${oy - frontHeight} ${ox + frontWidth + depth},${oy - frontHeight - depth} ${ox + frontWidth + depth},${oy - depth} ${ox + frontWidth},${oy}`}
                fill="var(--lab-fill-neutral-strong)"
                stroke={ink2}
              />
              <rect
                x={ox}
                y={oy - frontHeight}
                width={frontWidth}
                height={frontHeight}
                fill="var(--lab-fill-accent)"
                stroke={accent}
                strokeWidth={2}
              />
              <text x={ox + frontWidth / 2} y={oy + 16} textAnchor="middle" fontSize={10} fill={ink2}>
                {shape === 'cube' ? `edge ${length} cm` : `length ${length} cm`}
              </text>
              <text x={ox - 8} y={oy - frontHeight / 2} textAnchor="end" fontSize={10} fill={ink2}>
                {drawHeight} cm
              </text>
              <text x={ox + frontWidth + depth + 6} y={oy - depth / 2} fontSize={10} fill={ink2}>
                {drawDepth} cm
              </text>
            </>
          ) : shape === 'cylinder' ? (
            <>
              <ellipse cx={220} cy={270} rx={radius * scale} ry={radius * scale * 0.28} fill="var(--lab-fill-neutral-strong)" stroke={ink2} />
              <rect x={220 - radius * scale} y={270 - height * scale} width={radius * scale * 2} height={height * scale} fill="var(--lab-fill-accent)" stroke={accent} />
              <ellipse cx={220} cy={270 - height * scale} rx={radius * scale} ry={radius * scale * 0.28} fill="var(--surface-2)" stroke={accent} />
              <line x1={220} y1={270} x2={220 + radius * scale} y2={270} stroke={ink2} strokeDasharray="3 3" />
              <text x={220} y={300} textAnchor="middle" fontSize={10} fill={ink2}>r = {radius} cm</text>
              <text x={220 + radius * scale + 6} y={270 - height * scale / 2} fontSize={10} fill={ink2}>h = {height} cm</text>
            </>
          ) : shape === 'cone' ? (
            <>
              <ellipse cx={220} cy={270} rx={radius * scale} ry={radius * scale * 0.28} fill="var(--lab-fill-neutral-strong)" stroke={ink2} />
              <polygon points={`220,${270 - height * scale} ${220 - radius * scale},270 ${220 + radius * scale},270`} fill="var(--lab-fill-accent)" stroke={accent} strokeWidth={1.6} />
              <line x1={220} y1={270 - height * scale} x2={220 + radius * scale} y2={270} stroke={ink2} strokeDasharray="3 3" />
              <text x={220} y={300} textAnchor="middle" fontSize={10} fill={ink2}>r = {radius} cm</text>
              <text x={220 + 8} y={270 - height * scale / 2} fontSize={10} fill={ink2}>h = {height} cm</text>
              <text x={220 + radius * scale / 2 + 10} y={270 - height * scale / 2 - 6} fontSize={10} fill={ink2}>l = {formatNumber(result?.slant ?? 0, 1)} cm</text>
            </>
          ) : (
            <>
              <circle cx={220} cy={190} r={Math.min(120, radius * scale)} fill="var(--lab-fill-accent)" stroke={accent} strokeWidth={1.6} />
              <ellipse cx={220} cy={190} rx={Math.min(120, radius * scale)} ry={Math.min(34, radius * scale * 0.28)} fill="none" stroke={muted} strokeDasharray="4 3" />
              <line x1={220} y1={190} x2={220 + Math.min(120, radius * scale)} y2={190} stroke={ink2} strokeDasharray="3 3" />
              <text x={220} y={330} textAnchor="middle" fontSize={10} fill={ink2}>r = {radius} cm</text>
            </>
          )}
          <text x={40} y={40} fontSize={11} fill={ink} fontWeight={600}>
            {shape === 'cube' ? `${length} cm cube` : shape === 'cuboid' ? `${length} × ${breadth} × ${height} cm` : `${shape} (r = ${radius} cm)`}
          </text>
        </svg>
        {result ? (
          <div className="lab-formula-list">
            {result.formulas.map((formula) => (
              <div key={formula.label} className="lab-formula-row">
                <span>{formula.label}</span>
                <span className="mono">
                  {prettyFormula(formula.formula)} = {formatNumber(formula.value, 2)} {formula.unit}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </LabWorkspace>

      <LabExplanation>
        <p>
          Surface area measures the skin of a solid in square units; volume measures the space inside in cubic units.
          Every formula below is evaluated from the dimensions you set, not copied from an example.
        </p>
        <p>
          <span className="lab-formula">Cube: TSA = 6a², V = a³</span>.{' '}
          <span className="lab-formula">Cuboid: TSA = 2(lb + bh + hl), V = lbh</span>.{' '}
          <span className="lab-formula">Cylinder: TSA = 2πr(r + h), V = πr²h</span>.
        </p>
        <LabSteps>
          {result?.formulas.map((formula) => (
            <li key={formula.label}>
              {formula.label}: {prettyFormula(formula.formula)} = {prettyFormula(formula.substitution)} = {formatNumber(formula.value, 2)} {formula.unit}.
            </li>
          ))}
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Build a cuboid with volume 24 cm³ and total surface area 52 cm²."
        met={met}
        metText={`${length} × ${breadth} × ${height} cm gives V = 24 cm³ and TSA = 52 cm².`}
        unmetText={`Current volume ${formatNumber(volume, 2)} cm³, surface area ${formatNumber(tsa, 2)} cm².`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Exponents                                                               */
/* -------------------------------------------------------------------------- */

export function ExponentsExplorer({ completed, onComplete }: ExperimentViewProps) {
  const [base, setBase] = useState(2);
  const [exponent, setExponent] = useState(4);
  const [extra, setExtra] = useState(3);

  const value = Math.pow(base, exponent);
  const extraValue = Math.pow(base, extra);
  const product = Math.pow(base, exponent + extra);
  const powerOfPower = Math.pow(base, exponent * extra);
  const factors = Array.from({ length: exponent }, () => base);
  const maxBar = Math.max(product, powerOfPower, 1);
  const met = value === 64 && exponent >= 2;

  const reset = () => {
    setBase(2);
    setExponent(4);
    setExtra(3);
  };

  return (
    <>
      <LabWorkspace
        label="Exponents workspace"
        controls={
          <>
            <LabRange label="Base a" value={base} min={2} max={10} onChange={setBase} />
            <LabRange label="Exponent m" value={exponent} min={0} max={8} onChange={setExponent} />
            <LabRange label="Second exponent n" value={extra} min={1} max={6} onChange={setExtra} />
            <LabReadout label="Value" value={`${base}^${exponent} = ${value.toLocaleString('en-IN')}`} />
            <LabReadout
              label="Repeated multiplication"
              value={exponent === 0 ? '1 (zero factors)' : exponent <= 5 ? factors.join(' × ') : `${factors.slice(0, 5).join(' × ')} × … (${exponent} factors)`}
            />
            <LabReadout label="Product law" value={`${base}^${exponent} × ${base}^${extra} = ${base}^${exponent + extra}`} hint={`Both sides equal ${product.toLocaleString('en-IN')}.`} />
            <LabReadout label="Quotient law" value={`${base}^${exponent + extra} ÷ ${base}^${extra} = ${base}^${exponent}`} />
            <LabReadout label="Power of a power" value={`(${base}^${exponent})^${extra} = ${base}^${exponent * extra}`} hint={`Equals ${powerOfPower.toLocaleString('en-IN')}.`} />
            <LabReadout label="Compare" value={`${base}^${exponent} = ${value} · ${base}^${extra} = ${extraValue}`} />
            <LabReset onClick={reset} />
          </>
        }
      >
        <svg viewBox="0 0 460 280" role="img" aria-label="Bar chart comparing powers of the chosen base">
          {[0, 1, 2, 3, 4, 5, 6].map((power) => {
            const powerValue = Math.pow(base, power);
            const barHeight = (Math.log10(powerValue + 1) / Math.log10(maxBar + 1)) * 200;
            const x = 40 + power * 58;
            return (
              <g key={power}>
                <rect x={x} y={230 - barHeight} width={38} height={barHeight} rx={2} fill={power === exponent ? accent : muted} opacity={power === exponent ? 0.88 : 0.55} />
                <text x={x + 19} y={246} textAnchor="middle" fontSize={9} fill={ink2}>{base}^{power}</text>
                <text x={x + 19} y={230 - barHeight - 4} textAnchor="middle" fontSize={8} fill={ink2}>
                  {powerValue >= 100000 ? `${Math.round(powerValue / 1000)}k` : powerValue}
                </text>
              </g>
            );
          })}
          <line x1={34} y1={230} x2={446} y2={230} stroke={ink2} />
          <text x={40} y={270} fontSize={10} fill={ink2}>Bar heights use a logarithmic scale so very large powers stay visible.</text>
        </svg>
        <LabNote>
          Powers of ten: 10⁰ = 1, 10¹ = 10, 10² = 100, 10³ = 1 000, 10⁴ = 10 000, 10⁵ = 100 000, 10⁶ = 1 000 000.
          Each increase of 1 in the exponent multiplies by 10.
        </LabNote>
      </LabWorkspace>

      <LabExplanation>
        <p>
          A power is repeated multiplication. In {base}
          <sup>{exponent}</sup>, the base is {base} and the exponent counts how many copies are multiplied together.
          The exponent is not a multiplier: 2³ = 8, not 6.
        </p>
        <p>
          Same base, different operations: <span className="lab-formula">aᵐ × aⁿ = aᵐ⁺ⁿ</span>,{' '}
          <span className="lab-formula">aᵐ ÷ aⁿ = aᵐ⁻ⁿ</span>, and <span className="lab-formula">(aᵐ)ⁿ = aᵐⁿ</span>.
          Also a⁰ = 1 for any non-zero a.
        </p>
        <LabSteps>
          <li>{base}^{exponent} means {exponent} factors of {base}, giving {value.toLocaleString('en-IN')}.</li>
          <li>Product law: {base}^{exponent} × {base}^{extra} = {base}^{exponent + extra} = {product.toLocaleString('en-IN')}.</li>
          <li>Quotient law: {base}^{exponent + extra} ÷ {base}^{extra} = {base}^{exponent} = {value.toLocaleString('en-IN')}.</li>
          <li>Power of a power: ({base}^{exponent})^{extra} = {base}^{exponent * extra} = {powerOfPower.toLocaleString('en-IN')}.</li>
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="Find a base and an exponent of at least 2 that give a value of 64."
        met={met}
        metText={`${base}^${exponent} = 64.`}
        unmetText={`Currently ${base}^${exponent} = ${value.toLocaleString('en-IN')}.`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Comparing quantities                                                    */
/* -------------------------------------------------------------------------- */

type QuantityMode = 'change' | 'profit' | 'discount' | 'interest';

export function ComparingQuantities({ completed, onComplete }: ExperimentViewProps) {
  const [mode, setMode] = useState<QuantityMode>('interest');
  const [interestType, setInterestType] = useState<'simple' | 'compound'>('simple');
  const [original, setOriginal] = useState(200);
  const [next, setNext] = useState(250);
  const [costPrice, setCostPrice] = useState(500);
  const [sellingPrice, setSellingPrice] = useState(650);
  const [markedPrice, setMarkedPrice] = useState(1200);
  const [discountPercent, setDiscountPercent] = useState(15);
  const [principal, setPrincipal] = useState(6000);
  const [rate, setRate] = useState(5);
  const [time, setTime] = useState(2);
  const [frequency, setFrequency] = useState<CompoundingFrequency>('annual');

  const change = percentageChange(original, next);
  const shop = profitLoss(costPrice, sellingPrice);
  const sale = discount(markedPrice, discountPercent);
  const simple = simpleInterest(principal, rate, time);
  const compound = compoundInterest(principal, rate, time, frequency);
  const simpleProbe = simpleInterest(principal, rate, time);

  const met =
    mode === 'interest' &&
    interestType === 'simple' &&
    Math.abs(time - 2) < 1e-9 &&
    Math.abs(simpleProbe.interest - 500) < 1e-6;

  const reset = () => {
    setMode('interest');
    setInterestType('simple');
    setOriginal(200);
    setNext(250);
    setCostPrice(500);
    setSellingPrice(650);
    setMarkedPrice(1200);
    setDiscountPercent(15);
    setPrincipal(6000);
    setRate(5);
    setTime(2);
    setFrequency('annual');
  };

  return (
    <>
      <LabWorkspace
        label="Comparing quantities workspace"
        controls={
          <>
            <LabChoice
              label="Topic"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'change', label: 'Percentage change' },
                { value: 'profit', label: 'Profit and loss' },
                { value: 'discount', label: 'Discount' },
                { value: 'interest', label: 'Interest' },
              ]}
            />
            {mode === 'change' ? (
              <>
                <LabRange label="Original value" value={original} min={100} max={1000} step={50} onChange={setOriginal} />
                <LabRange label="New value" value={next} min={100} max={1500} step={50} onChange={setNext} />
                <LabReadout label={change.direction === 'decrease' ? 'Percentage decrease' : change.direction === 'increase' ? 'Percentage increase' : 'Change'} value={`${formatNumber(change.percent, 2)}%`} />
                <LabReadout label="Difference" value={`${formatNumber(change.difference, 2)}`} hint={`Calculated on the original value ${original}.`} />
              </>
            ) : null}
            {mode === 'profit' ? (
              <>
                <LabRange label="Cost price" value={costPrice} min={100} max={2000} step={50} onChange={setCostPrice} />
                <LabRange label="Selling price" value={sellingPrice} min={100} max={3000} step={50} onChange={setSellingPrice} />
                <LabReadout label={shop.outcome === 'loss' ? 'Loss' : shop.outcome === 'profit' ? 'Profit' : 'No profit or loss'} value={`${formatNumber(shop.amount, 2)}`} />
                <LabReadout label={`${shop.outcome === 'loss' ? 'Loss' : 'Profit'} percentage`} value={`${formatNumber(shop.percent, 2)}%`} hint="Always calculated on the cost price." />
              </>
            ) : null}
            {mode === 'discount' ? (
              <>
                <LabRange label="Marked price" value={markedPrice} min={100} max={5000} step={100} onChange={setMarkedPrice} />
                <LabRange label="Discount" value={discountPercent} min={0} max={90} step={1} onChange={setDiscountPercent} suffix="%" />
                <LabReadout label="Discount amount" value={`${formatNumber(sale.discount, 2)}`} hint="A percentage of the marked price." />
                <LabReadout label="Selling price" value={`${formatNumber(sale.sellingPrice, 2)}`} />
              </>
            ) : null}
            {mode === 'interest' ? (
              <>
                <LabChoice
                  label="Interest type"
                  value={interestType}
                  onChange={setInterestType}
                  options={[
                    { value: 'simple', label: 'Simple' },
                    { value: 'compound', label: 'Compound' },
                  ]}
                />
                <LabRange label="Principal" value={principal} min={100} max={20000} step={100} onChange={setPrincipal} />
                <LabRange label="Annual rate" value={rate} min={0} max={20} step={0.5} onChange={setRate} suffix="%" />
                <LabRange label="Time" value={time} min={1} max={5} step={0.5} onChange={setTime} suffix=" years" />
                {interestType === 'compound' ? (
                  <LabSelect
                    label="Compounding"
                    value={frequency}
                    onChange={setFrequency}
                    options={[
                      { value: 'annual', label: 'Annually' },
                      { value: 'half-yearly', label: 'Half-yearly' },
                      { value: 'quarterly', label: 'Quarterly' },
                    ]}
                  />
                ) : null}
                <LabReadout
                  label={interestType === 'simple' ? 'Simple interest' : 'Compound interest'}
                  value={`${formatNumber(interestType === 'simple' ? simple.interest : compound.interest, 2)}`}
                />
                <LabReadout
                  label="Amount"
                  value={`${formatNumber(interestType === 'simple' ? simple.amount : compound.amount, 2)}`}
                  hint={`Principal ${formatNumber(principal, 2)}.`}
                />
              </>
            ) : null}
            <LabReset onClick={reset} />
          </>
        }
      >
        {mode === 'interest' ? (
          <svg viewBox="0 0 460 260" role="img" aria-label="Principal and interest in the final amount">
            <rect x={40} y={80} width={380} height={50} rx={4} fill={muted} opacity={0.5} />
            <rect
              x={40}
              y={80}
              width={380 * (principal / Math.max(1, interestType === 'simple' ? simple.amount : compound.amount))}
              height={50}
              rx={4}
              fill={accent}
              opacity={0.8}
            />
            <text x={50} y={110} fontSize={11} fill="var(--lab-on-accent)">Principal {formatNumber(principal, 0)}</text>
            <text x={420} y={70} textAnchor="end" fontSize={10} fill={ink2}>
              Interest {formatNumber(interestType === 'simple' ? simple.interest : compound.interest, 2)}
            </text>
            <text x={420} y={155} textAnchor="end" fontSize={11} fill={ink} fontWeight={600}>
              Amount {formatNumber(interestType === 'simple' ? simple.amount : compound.amount, 2)}
            </text>
            <text x={40} y={196} fontSize={10} fill={ink2}>
              {interestType === 'simple' ? 'Simple interest is earned on the principal only.' : 'Compound interest is earned on the running balance.'}
            </text>
            <text x={40} y={216} fontSize={10} fill={ink2}>
              {interestType === 'simple'
                ? `SI = P × R × T ÷ 100 = ${principal} × ${rate} × ${time} ÷ 100`
                : `A = P(1 + r/n)^(nt), compounded ${frequency.replace('-', ' ')}.`}
            </text>
          </svg>
        ) : (
          <svg viewBox="0 0 460 240" role="img" aria-label="Comparison of the two money values">
            {(() => {
              const first = mode === 'change' ? original : mode === 'profit' ? costPrice : markedPrice;
              const second = mode === 'change' ? next : mode === 'profit' ? sellingPrice : sale.sellingPrice;
              const max = Math.max(first, second, 1);
              return (
                <>
                  <rect x={60} y={50} width={(330 * first) / max} height={44} rx={3} fill={accent} opacity={0.7} />
                  <text x={70} y={78} fontSize={11} fill="var(--lab-on-accent)">
                    {mode === 'change' ? 'Original' : mode === 'profit' ? 'Cost' : 'Marked'} {formatNumber(first, 0)}
                  </text>
                  <rect x={60} y={120} width={(330 * second) / max} height={44} rx={3} fill={success} opacity={0.7} />
                  <text x={70} y={148} fontSize={11} fill="var(--lab-on-success)">
                    {mode === 'change' ? 'New' : mode === 'profit' ? 'Selling' : 'Selling'} {formatNumber(second, 0)}
                  </text>
                  <text x={60} y={210} fontSize={10} fill={ink2}>
                    {mode === 'change'
                      ? `${change.direction === 'increase' ? 'Increase' : change.direction === 'decrease' ? 'Decrease' : 'No change'} of ${formatNumber(change.percent, 2)}%.`
                      : mode === 'profit'
                        ? `${shop.outcome === 'profit' ? 'Profit' : shop.outcome === 'loss' ? 'Loss' : 'Break even'} of ${formatNumber(shop.amount, 2)} (${formatNumber(shop.percent, 2)}%).`
                        : `Discount ${formatNumber(sale.discount, 2)}; selling price ${formatNumber(sale.sellingPrice, 2)}.`}
                  </text>
                </>
              );
            })()}
          </svg>
        )}
        {mode === 'interest' && interestType === 'compound' ? (
          <div className="lab-table-scroll">
            <table className="lab-place-table" aria-label="Compound interest schedule">
              <caption>Year-by-year compound interest</caption>
              <thead>
                <tr>
                  <th scope="col">Period</th>
                  <th scope="col">Opening</th>
                  <th scope="col">Interest</th>
                  <th scope="col">Closing</th>
                </tr>
              </thead>
              <tbody>
                {compound.schedule.slice(0, 8).map((period) => (
                  <tr key={period.index}>
                    <td>{period.label}</td>
                    <td>{formatNumber(period.opening, 2)}</td>
                    <td>{formatNumber(period.interest, 2)}</td>
                    <td>{formatNumber(period.closing, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {compound.fractionalNote ? <p className="lab-note">{compound.fractionalNote}</p> : null}
          </div>
        ) : null}
        <LabLegend
          items={[
            { label: 'Starting amount', mark: 'var(--accent)' },
            { label: 'After the change', mark: 'var(--success)' },
          ]}
        />
      </LabWorkspace>

      <LabExplanation>
        <p>
          Every percentage needs a base. Percentage change uses the original value, profit and loss use the cost
          price, and discount uses the marked price. Using the wrong base is the commonest error in this chapter.
        </p>
        <p>
          <span className="lab-formula">Change % = (new − original) ÷ original × 100</span>. For interest,{' '}
          <span className="lab-formula">SI = PRT ÷ 100</span>, while compound interest applies each period's rate to
          the running balance: <span className="lab-formula">A = P(1 + r/n)^(nt)</span>.
        </p>
        <LabSteps>
          {mode === 'change' ? (
            <>
              <li>Difference: {next} − {original} = {formatNumber(change.difference, 2)}.</li>
              <li>Divide by the original: {formatNumber(change.difference, 2)} ÷ {original} = {formatNumber(change.percent / 100, 4)}.</li>
              <li>Multiply by 100: {formatNumber(change.percent, 2)}% {change.direction === 'none' ? '(no change).' : `${change.direction}.`}</li>
            </>
          ) : mode === 'profit' ? (
            <>
              <li>SP − CP = {sellingPrice} − {costPrice} = {formatNumber(shop.outcome === 'loss' ? -shop.amount : shop.amount, 2)}.</li>
              <li>Divide the profit or loss by the cost price: {formatNumber(shop.amount, 2)} ÷ {costPrice} = {formatNumber(shop.percent / 100, 4)}.</li>
              <li>{shop.outcome === 'none' ? 'Cost and selling price are equal.' : `${formatNumber(shop.percent, 2)}% ${shop.outcome}.`}</li>
            </>
          ) : mode === 'discount' ? (
            <>
              <li>Discount = {discountPercent}% of {markedPrice} = {formatNumber(sale.discount, 2)}.</li>
              <li>Selling price = {markedPrice} − {formatNumber(sale.discount, 2)} = {formatNumber(sale.sellingPrice, 2)}.</li>
              <li>The discount is a percentage of the marked price, not of the selling price.</li>
            </>
          ) : (
            <>
              <li>Principal × rate × time ÷ 100 = {principal} × {rate} × {time} ÷ 100 = {formatNumber(simple.interest, 2)} (simple interest).</li>
              <li>Amount on simple interest = {formatNumber(simple.amount, 2)}.</li>
              <li>
                Compound amount = {formatNumber(compound.amount, 2)}, so compound interest = {formatNumber(compound.interest, 2)}.
                {compound.interest > simple.interest ? ' Compound interest is larger because each period earns interest on the previous interest.' : ''}
              </li>
            </>
          )}
        </LabSteps>
      </LabExplanation>

      <ChallengeCard
        prompt="In simple-interest mode with a time of 2 years, choose a principal and rate so that the interest is exactly ₹500."
        met={met}
        metText={`Simple interest is ₹${formatNumber(simpleProbe.interest, 2)}.`}
        unmetText={`Current simple interest is ₹${formatNumber(simpleProbe.interest, 2)} over ${time} years.`}
        completed={completed}
        onComplete={onComplete}
      />
    </>
  );
}
