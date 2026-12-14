import { useMemo, useRef, useState } from 'react';
import { ModuleLesson } from '../types';
import {
  Pt,
  QUADRILATERAL_PRESETS,
  QUAD_PROPERTIES,
  PROPERTY_SCOPE,
  QuadKind,
  measureQuadrilateral,
  polygonInteriorAngles,
  regularExteriorAngle,
  regularInteriorAngle,
  irregularPolygonVertices,
  regularPolygonVertices,
  interiorAngleSum,
} from '../../mathematics/geometry';
import { Button, Callout, SelectField, SliderField, Badge } from '../../components/ui';
import { Math as Tex } from '../../components/shared/MathText';

/* --------------------------------- Content -------------------------------- */

const focus: Record<string, string> = {
  'angle-sum': 'A polygon with n sides can be cut into n − 2 triangles from one vertex, so its interior angles add to (n − 2) × 180°.',
  exterior: 'Each exterior angle is supplementary to its interior neighbour. Walking once around any convex polygon turns through 360°, so the exterior angles always add to 360°.',
  regular: 'A regular polygon has equal sides and equal angles. Dividing the fixed angle sum equally gives every interior angle; dividing 360° equally gives every exterior angle.',
  'missing-angle': 'Use the fixed angle sum as a budget: add the known angles and subtract from the total allowed.',
  'quad-properties': 'A quadrilateral has an interior angle sum of 360°. Special quadrilaterals add extra constraints on sides, angles and diagonals.',
  parallelogram: 'Opposite sides are equal and parallel, opposite angles are equal, and adjacent angles add to 180°. One property usually gives the rest.',
  'special-quads': 'Rectangles, rhombuses and squares are special parallelograms. A property of the special case is not automatically true for the whole family.',
  'side-lengths': 'In a parallelogram opposite sides are equal; in a rhombus all four are equal. Equal sides turn perimeter questions into arithmetic.',
  mixed: 'Most geometry questions combine an angle sum with a special-quadrilateral property. Identify which fact applies before calculating.',
};

const sections = [
  {
    title: 'Polygons',
    body: 'A polygon is a closed plane figure bounded by straight line segments. It is convex when every interior angle is less than 180° and every diagonal lies inside; otherwise it is concave. A regular polygon has all sides equal and all angles equal.',
  },
  {
    title: 'Interior and exterior angles',
    body: 'At each vertex the interior and exterior angles lie on a straight line, so they are supplementary. The interior angle sum depends on the number of sides; the exterior angle sum does not.',
    latex: '\\text{interior sum} = (n-2)\\times 180^{\\circ},\\qquad \\text{exterior sum} = 360^{\\circ}',
  },
  {
    title: 'Regular polygons',
    body: 'For a regular polygon every interior angle is equal and every exterior angle is equal, so the sums can be divided by n.',
    latex: '\\text{interior} = \\frac{(n-2)180^{\\circ}}{n},\\qquad \\text{exterior} = \\frac{360^{\\circ}}{n}',
  },
  {
    title: 'The quadrilateral family',
    body: 'A quadrilateral has four sides and an angle sum of 360°. A trapezium has one pair of parallel sides; a parallelogram has two. A rectangle adds right angles, a rhombus adds equal sides, and a square requires both. A kite has two pairs of adjacent equal sides.',
  },
  {
    title: 'Diagonals',
    body: 'Diagonals of a parallelogram bisect each other. In a rectangle the diagonals are equal; in a rhombus they are perpendicular. In a kite one diagonal bisects the other at right angles. These are consequences, not definitions.',
  },
];

/* --------------------------------- Rendering ------------------------------ */

const ARC_RADIUS = 26;

function pointInPolygon(point: Pt, polygon: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y;
    const xj = polygon[j].x, yj = polygon[j].y;
    if (yi > point.y !== yj > point.y && point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function angleArc(points: Pt[], index: number, angleDeg: number, color: string, label: string, labelRadius = 44) {
  const n = points.length;
  const cur = points[index];
  const prev = points[(index - 1 + n) % n];
  const a1 = Math.atan2(prev.y - cur.y, prev.x - cur.x);
  const theta = (angleDeg * Math.PI) / 180;

  const sample = (direction: 1 | -1) => {
    const midAngle = a1 + direction * (theta / 2);
    const midPoint = { x: cur.x + Math.cos(midAngle) * ARC_RADIUS * 0.5, y: cur.y + Math.sin(midAngle) * ARC_RADIUS * 0.5 };
    return pointInPolygon(midPoint, points) ? direction : -direction;
  };
  const direction = sample(1);

  const segments = 12;
  const arcPoints: string[] = [];
  for (let i = 0; i <= segments; i++) {
    const angle = a1 + direction * theta * (i / segments);
    arcPoints.push(`${(cur.x + Math.cos(angle) * ARC_RADIUS).toFixed(2)},${(cur.y + Math.sin(angle) * ARC_RADIUS).toFixed(2)}`);
  }
  const labelAngle = a1 + direction * (theta / 2);
  const lx = cur.x + Math.cos(labelAngle) * labelRadius;
  const ly = cur.y + Math.sin(labelAngle) * labelRadius;

  return (
    <g key={`arc-${index}`}>
      <polyline points={arcPoints.join(' ')} fill="none" stroke={color} strokeWidth="1.6" />
      <text x={lx} y={ly} textAnchor="middle" fontSize="10.5" fill={color} fontWeight="600">
        {label}
      </text>
    </g>
  );
}

/* ------------------------------ Polygon explorer --------------------------- */

function PolygonExplorer() {
  const [sides, setSides] = useState(6);
  const [regular, setRegular] = useState(true);
  const [rotation, setRotation] = useState(0);
  const [showExterior, setShowExterior] = useState(false);

  const radius = 140;
  const points = useMemo(() => {
    const base = regular
      ? regularPolygonVertices(sides, radius, -90)
      : irregularPolygonVertices(sides, radius, sides * 13 + 7);
    const angle = (rotation * Math.PI) / 180;
    return base.map((p) => ({
      x: p.x * Math.cos(angle) - p.y * Math.sin(angle),
      y: p.x * Math.sin(angle) + p.y * Math.cos(angle),
    }));
  }, [sides, regular, rotation]);

  const angles = polygonInteriorAngles(points);
  const sum = interiorAngleSum(sides);
  const each = regularInteriorAngle(sides);
  const eachExt = regularExteriorAngle(sides);
  const note = regular
    ? `Each interior angle = ${Number(each.toFixed(2))}°, each exterior angle = ${Number(eachExt.toFixed(2))}°.`
    : 'Irregular mode keeps all sides on a circle but changes their lengths, so the angles are no longer equal.';

  return (
    <div className="lab">
      <div className="lab-head">
        <div>
          <h3>Polygon explorer</h3>
          <p>Change the number of sides, switch between regular and irregular, then rotate.</p>
        </div>
        <Badge tone="accent">{sides}-gon</Badge>
      </div>
      <div className="lab-body">
        <div className="lab-canvas">
          <svg viewBox="-200 -190 400 380" role="img" aria-label={`A ${sides}-sided polygon`}>
            <circle cx="0" cy="0" r={radius} fill="none" stroke="var(--line)" strokeDasharray="3 5" />
            <polygon
              points={points.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="var(--diagram-accent)"
              fillOpacity="0.06"
              stroke="var(--diagram-accent)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {points.map((p, i) => {
              const q = points[(i + 1) % points.length];
              return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="var(--diagram-accent)" strokeWidth="1.8" />;
            })}
            {points.map((_, i) =>
              angleArc(points, i, angles[i] ?? 0, showExterior ? 'var(--diagram-muted)' : 'var(--diagram-accent)', sides <= 10 ? `${Math.round(angles[i] ?? 0)}°` : ''),
            )}
            {showExterior
              ? points.map((p, i) => {
                  const prev = points[(i - 1 + points.length) % points.length];
                  const dir = { x: p.x - prev.x, y: p.y - prev.y };
                  const len = Math.hypot(dir.x, dir.y) || 1;
                  return (
                    <line
                      key={`ext-${i}`}
                      x1={p.x}
                      y1={p.y}
                      x2={p.x + (dir.x / len) * 42}
                      y2={p.y + (dir.y / len) * 42}
                      stroke="var(--diagram-muted)"
                      strokeWidth="1.2"
                      strokeDasharray="4 3"
                    />
                  );
                })
              : null}
            {points.map((p, i) => (
              <g key={`v-${i}`}>
                <circle cx={p.x} cy={p.y} r="3.4" fill="var(--ink)" />
                <text x={p.x * 1.16} y={p.y * 1.16 + 4} textAnchor="middle" fontSize="11" fill="var(--ink-2)">
                  {String.fromCharCode(65 + i)}
                </text>
              </g>
            ))}
          </svg>
          <div className="legend">
            <span><i style={{ background: 'var(--diagram-accent)' }} />interior angle</span>
            {showExterior ? <span><i style={{ background: 'var(--diagram-muted)' }} />exterior angle</span> : null}
          </div>
        </div>
        <div className="lab-controls">
          <SliderField label="Number of sides" value={sides} onChange={setSides} min={3} max={12} display={`${sides}`} />
          <div className="field">
            <span className="field-label">Shape</span>
            <div className="toggle-row">
              <button type="button" className={regular ? 'active' : ''} onClick={() => setRegular(true)}>Regular</button>
              <button type="button" className={!regular ? 'active' : ''} onClick={() => setRegular(false)}>Irregular</button>
            </div>
          </div>
          <SliderField label="Rotation" value={rotation} onChange={setRotation} min={0} max={345} step={15} display={`${rotation}°`} />
          <div className="toggle-row">
            <button type="button" className={!showExterior ? 'active' : ''} onClick={() => setShowExterior(false)}>Interior</button>
            <button type="button" className={showExterior ? 'active' : ''} onClick={() => setShowExterior(true)}>Exterior</button>
          </div>
          <div className="lab-readout">
            <div className="readout-row"><span>Interior angle sum</span><strong>{sum}°</strong></div>
            <div className="readout-row"><span>Exterior angle sum</span><strong>360°</strong></div>
            <div className="readout-row"><span>Each interior {regular ? '(regular)' : '(measured)'}</span><strong>{regular ? `${Number(each.toFixed(2))}°` : `${Number((angles.reduce((s, a) => s + a, 0) / sides).toFixed(2))}° avg`}</strong></div>
            <div className="readout-row"><span>Each exterior {regular ? '(regular)' : ''}</span><strong>{regular ? `${Number(eachExt.toFixed(2))}°` : `${Number((360 / sides).toFixed(2))}° avg`}</strong></div>
            <div className="readout-row"><span>Measured angle sum</span><strong>{Number(angles.reduce((s, a) => s + a, 0).toFixed(1))}°</strong></div>
          </div>
          <div className="math-block">
            <Tex latex={`(n-2)\\times 180^{\\circ} = (${sides}-2)\\times 180^{\\circ} = ${sum}^{\\circ}`} display />
          </div>
          <p className="tiny muted">{note}</p>
        </div>
      </div>
    </div>
  );
}

/* --------------------------- Quadrilateral explorer ------------------------ */

function QuadrilateralExplorer() {
  const [preset, setPreset] = useState<QuadKind>('parallelogram');
  const [points, setPoints] = useState<Pt[]>(() => QUADRILATERAL_PRESETS.find((p) => p.id === 'parallelogram')!.build());
  const [dragging, setDragging] = useState<number | null>(null);
  const [free, setFree] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const measured = useMemo(() => measureQuadrilateral(points), [points]);
  const primaryKind: QuadKind = measured.kinds[0] ?? 'quadrilateral';
  const selfIntersecting = measured.selfIntersecting;

  const applyPreset = (id: QuadKind) => {
    const found = QUADRILATERAL_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPreset(id);
    setPoints(found.build());
    setFree(false);
  };

  const toSvg = (clientX: number, clientY: number): Pt | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * 520 - 260,
      y: ((clientY - rect.top) / rect.height) * 420 - 210,
    };
  };

  const n = 4;
  return (
    <div className="lab">
      <div className="lab-head">
        <div>
          <h3>Quadrilateral explorer</h3>
          <p>Choose a preset, or drag a vertex in free mode. All measurements are recalculated.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Badge tone={selfIntersecting ? 'danger' : 'accent'}>{selfIntersecting ? 'Crossed' : primaryKind}</Badge>
          <Button size="sm" variant="ghost" onClick={() => applyPreset(preset)}>Reset shape</Button>
        </div>
      </div>
      <div className="lab-body">
        <div className="lab-canvas">
          <svg
            ref={svgRef}
            viewBox="-260 -210 520 420"
            role="img"
            aria-label={`${primaryKind} with measured angles`}
            onPointerMove={(event) => {
              if (dragging === null) return;
              const point = toSvg(event.clientX, event.clientY);
              if (!point) return;
              const clamped = {
                x: Math.max(-250, Math.min(250, point.x)),
                y: Math.max(-200, Math.min(200, point.y)),
              };
              setPoints((prev) => prev.map((p, i) => (i === dragging ? clamped : p)));
            }}
            onPointerUp={() => setDragging(null)}
            onPointerLeave={() => setDragging(null)}
          >
            <defs>
              <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse">
                <path d="M 26 0 L 0 0 0 26" fill="none" stroke="var(--line)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect x="-260" y="-210" width="520" height="420" fill="url(#grid)" />

            <polygon
              points={points.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="var(--diagram-soft)"
              fillOpacity="0.06"
              stroke="none"
            />
            <line x1={points[0].x} y1={points[0].y} x2={points[2].x} y2={points[2].y} stroke="var(--diagram-muted)" strokeWidth="1.1" strokeDasharray="4 4" />
            <line x1={points[1].x} y1={points[1].y} x2={points[3].x} y2={points[3].y} stroke="var(--diagram-muted)" strokeWidth="1.1" strokeDasharray="4 4" />
            {points.map((p, i) => {
              const q = points[(i + 1) % n];
              return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="var(--diagram-soft)" strokeWidth="2" />;
            })}

            {measured.parallelPairs.map(([a, b]) => {
              const p1 = points[a];
              const p2 = points[(a + 1) % 4];
              const q1 = points[b];
              const q2 = points[(b + 1) % 4];
              const marker = (start: Pt, end: Pt, offset: number) => {
                const dx = end.x - start.x;
                const dy = end.y - start.y;
                const len = Math.hypot(dx, dy) || 1;
                const ux = dx / len, uy = dy / len;
                const mx = (start.x + end.x) / 2 + ux * offset;
                const my = (start.y + end.y) / 2 + uy * offset;
                return (
                  <path
                    key={`${mx}-${my}`}
                    d={`M ${mx - ux * 6 - uy * 5} ${my - uy * 6 + ux * 5} L ${mx + ux * 6 - uy * 5} ${my + uy * 6 + ux * 5} M ${mx - ux * 6 + uy * 5} ${my - uy * 6 - ux * 5} L ${mx + ux * 6 + uy * 5} ${my + uy * 6 - ux * 5}`}
                    stroke="var(--diagram-strong)"
                    strokeWidth="1.2"
                    fill="none"
                  />
                );
              };
              return [marker(p1, p2, 0), marker(q1, q2, 0)];
            })}

            {points.map((_, i) =>
              angleArc(points, i, measured.angles[i] ?? 0, 'var(--diagram-soft)', `${Math.round(measured.angles[i] ?? 0)}°`),
            )}

            {points.map((p, i) => (
              <g key={`handle-${i}`}>
                <circle cx={p.x} cy={p.y} r="16" fill="transparent" stroke="none" />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={7}
                  fill={dragging === i ? 'var(--diagram-soft)' : '#fff'}
                  stroke="var(--diagram-soft)"
                  strokeWidth="2"
                  className="drag-handle"
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    (event.target as Element).setPointerCapture?.(event.pointerId);
                    setDragging(i);
                    setFree(true);
                  }}
                />
                <text
                  x={p.x + (p.x > 0 ? 14 : -14)}
                  y={p.y + (p.y > 0 ? 18 : -10)}
                  textAnchor={p.x > 0 ? 'start' : 'end'}
                  fontSize="11"
                  fill="var(--ink)"
                  fontWeight="600"
                >
                  {String.fromCharCode(65 + i)}
                </text>
              </g>
            ))}

            {selfIntersecting ? (
              <text x="0" y="-190" textAnchor="middle" fontSize="11" fill="var(--diagram-deep)">
                Sides cross — this is not a simple quadrilateral
              </text>
            ) : null}
          </svg>
          <div className="legend">
            <span><i style={{ background: 'var(--diagram-soft)' }} />sides</span>
            <span><i style={{ background: 'var(--diagram-muted)' }} />diagonals</span>
            <span><i style={{ background: 'var(--diagram-strong)' }} />parallel marks</span>
            <span><i style={{ background: '#fff', border: '1.5px solid var(--diagram-soft)' }} />drag a vertex</span>
          </div>
        </div>

        <div className="lab-controls">
          <SelectField
            label="Preset"
            value={preset}
            onChange={(v) => applyPreset(v as QuadKind)}
            options={QUADRILATERAL_PRESETS.map((p) => ({ value: p.id, label: p.name }))}
          />
          <div className="lab-readout">
            <div className="readout-row"><span>Classification</span><strong className="capitalize">{measured.kinds.join(', ')}</strong></div>
            <div className="readout-row"><span>Angle sum</span><strong>{measured.angleSum}°</strong></div>
            <div className="readout-row"><span>Convex</span><strong>{measured.isConvex ? 'Yes' : 'No'}</strong></div>
            <div className="readout-row"><span>Parallel pairs</span><strong>{measured.parallelPairs.length}</strong></div>
          </div>

          <div className="divider-label">Sides</div>
          <div className="stack tight">
            {measured.sides.map((side, i) => (
              <div className="readout-row" key={i} style={{ fontSize: '0.79rem' }}>
                <span>{String.fromCharCode(65 + i)}{String.fromCharCode(65 + ((i + 1) % 4))}</span>
                <strong>{Number(side.toFixed(1))} units</strong>
              </div>
            ))}
          </div>

          <div className="divider-label">Angles</div>
          <div className="stack tight">
            {measured.angles.map((angle, i) => (
              <div className="readout-row" key={i} style={{ fontSize: '0.79rem' }}>
                <span>∠{String.fromCharCode(65 + i)}</span>
                <strong>{Number(angle.toFixed(1))}°</strong>
              </div>
            ))}
          </div>

          <div className="divider-label">Diagonals</div>
          <div className="lab-readout">
            <div className="readout-row"><span>AC</span><strong>{Number(measured.diagonals[0].toFixed(1))}</strong></div>
            <div className="readout-row"><span>BD</span><strong>{Number(measured.diagonals[1].toFixed(1))}</strong></div>
            <div className="readout-row"><span>Equal diagonals</span><strong>{Math.abs(measured.diagonals[0] - measured.diagonals[1]) < 0.8 ? 'Yes' : 'No'}</strong></div>
            <div className="readout-row"><span>Right angles</span><strong>{measured.rightAngles.length}</strong></div>
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--line)', padding: 18 }}>
        <div className="row between" style={{ marginBottom: 10 }}>
          <h3 style={{ fontFamily: 'var(--serif)', fontSize: '1.02rem', fontWeight: 500 }}>
            Properties of a {primaryKind}
          </h3>
          <div className="row" style={{ gap: 5 }}>
            {measured.kinds.map((kind) => <Badge key={kind} tone="outline">{kind}</Badge>)}
          </div>
        </div>
        <ul className="small" style={{ color: 'var(--ink-2)', paddingLeft: 16 }}>
          {QUAD_PROPERTIES[primaryKind].map((property) => (
            <li key={property}>{property}</li>
          ))}
        </ul>
        <p className="tiny muted" style={{ marginTop: 8 }}>{PROPERTY_SCOPE[primaryKind]}</p>
        {!free ? (
          <p className="tiny muted" style={{ marginTop: 6 }}>
            Drag any vertex to move into free mode; the classification updates from the measured shape.
          </p>
        ) : null}
        {measured.isConvex ? null : <Callout tone="warning">The dragged shape is concave or crossed. Its angle sum still totals 360°, but one interior angle is reflex.</Callout>}
      </div>
    </div>
  );
}

/* ----------------------------------- Lab ---------------------------------- */

function GeometryLab({ topicId }: { topicId: string }) {
  const [mode, setMode] = useState<'polygon' | 'quadrilateral'>(
    ['quad-properties', 'parallelogram', 'special-quads', 'side-lengths', 'mixed'].includes(topicId) ? 'quadrilateral' : 'polygon',
  );

  return (
    <div className="stack">
      <div className="toggle-row" style={{ maxWidth: 340 }}>
        <button type="button" className={mode === 'polygon' ? 'active' : ''} onClick={() => setMode('polygon')}>Polygon explorer</button>
        <button type="button" className={mode === 'quadrilateral' ? 'active' : ''} onClick={() => setMode('quadrilateral')}>Quadrilateral explorer</button>
      </div>
      {mode === 'polygon' ? <PolygonExplorer /> : <QuadrilateralExplorer />}
    </div>
  );
}

/* -------------------------------- Definition ------------------------------- */

export const quadrilateralsLesson: ModuleLesson = {
  focus,
  sections,
  Lab: GeometryLab,
};

export default quadrilateralsLesson;
