import { useMemo, useRef, useState } from 'react';
import { LabFrame, Range, Choice, Readout, Steps, Note, polar } from './kit';
import { angleBetween, dist, regularPolygonVertices, Pt } from '../../../mathematics/geometry';

const D = Math.PI / 180;
const round = (n: number) => Math.round(n * 10) / 10;

/* ------------------------------- Angle pairs ------------------------------ */

function angleType(deg: number): string {
  if (deg === 0) return 'zero';
  if (deg < 90) return 'acute';
  if (deg === 90) return 'right';
  if (deg < 180) return 'obtuse';
  return 'straight';
}

export function AnglesLab() {
  const [mode, setMode] = useState<'pair' | 'parallel'>('pair');
  const [angle, setAngle] = useState(55);
  const [transversal, setTransversal] = useState(65);
  const [pair, setPair] = useState<'corresponding' | 'alternate' | 'co-interior'>('corresponding');

  const a = transversal;
  const coInterior = 180 - a;

  return (
    <LabFrame
      title="Angle explorer"
      note="Drag the slider to rotate the ray or transversal. Every measurement is calculated from the angle you set."
      controls={
        <>
          <Choice
            label="Workspace"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'pair', label: 'Angle pairs' },
              { value: 'parallel', label: 'Parallel lines' },
            ]}
          />
          {mode === 'pair' ? (
            <>
              <Range label="Angle" value={angle} min={0} max={180} onChange={setAngle} suffix="°" />
              <Readout label="Type" value={angleType(angle)} />
              <Readout label="Complement" value={angle < 90 ? `${90 - angle}°` : 'none (the angle is not acute)'} />
              <Readout label="Supplement" value={`${180 - angle}°`} />
              <Readout label="Reflex" value={`${360 - angle}°`} />
            </>
          ) : (
            <>
              <Range label="Transversal angle" value={transversal} min={20} max={160} onChange={setTransversal} suffix="°" />
              <Choice
                label="Highlight a pair"
                value={pair}
                onChange={setPair}
                options={[
                  { value: 'corresponding', label: 'Corresponding' },
                  { value: 'alternate', label: 'Alternate interior' },
                  { value: 'co-interior', label: 'Co-interior' },
                ]}
              />
              <Readout
                label={pair === 'corresponding' ? 'Corresponding angles' : pair === 'alternate' ? 'Alternate interior angles' : 'Co-interior angles'}
                value={pair === 'co-interior' ? `${a}° + ${coInterior}° = 180°` : `both ${a}°`}
                hint={pair === 'co-interior' ? 'They are supplementary, not equal.' : 'They are equal because the lines are parallel.'}
              />
            </>
          )}
        </>
      }
    >
      {mode === 'pair' ? (
        <svg viewBox="0 0 320 260" role="img" aria-label={`An angle of ${angle} degrees`}>
          <line x1={40} y1={200} x2={290} y2={200} stroke="var(--ink-2)" strokeWidth={2} />
          <line x1={40} y1={200} x2={polar(40, 200, 230, angle).x} y2={polar(40, 200, 230, angle).y} stroke="var(--accent)" strokeWidth={2.5} />
          <path
            d={`M 110 200 A 70 70 0 0 0 ${40 + 70 * Math.cos(angle * D)} ${200 - 70 * Math.sin(angle * D)}`}
            fill="none"
            stroke="var(--vis-orange)"
            strokeWidth={2}
          />
          <text x={120} y={188} fontSize={13} fill="var(--vis-orange)">{angle}°</text>
          <circle cx={40} cy={200} r={4} fill="var(--ink)" />
          {angle < 90 ? (
            <>
              <rect x={40} y={170} width={30} height={30} fill="none" stroke="var(--line-strong)" strokeDasharray="3 3" />
              <text x={76} y={150} fontSize={10} fill="var(--ink-2)">complement {90 - angle}°</text>
            </>
          ) : null}
        </svg>
      ) : (
        <svg viewBox="0 0 360 280" role="img" aria-label="Parallel lines cut by a transversal">
          <line x1={30} y1={90} x2={330} y2={90} stroke="var(--ink-2)" strokeWidth={2} />
          <line x1={30} y1={200} x2={330} y2={200} stroke="var(--ink-2)" strokeWidth={2} />
          <line
            x1={180 - 90 / Math.tan(transversal * D)}
            y1={290}
            x2={180 + 90 / Math.tan(transversal * D)}
            y2={10}
            stroke="var(--accent)"
            strokeWidth={2}
          />
          <text x={40} y={82} fontSize={10} fill="var(--ink-2)">line 1</text>
          <text x={40} y={192} fontSize={10} fill="var(--ink-2)">line 2</text>
          <text x={186 + 90 / Math.tan(transversal * D)} y={30} fontSize={11} fill="var(--accent)">{transversal}°</text>
          <text x={150} y={266} fontSize={11} fill="var(--vis-orange)">
            {pair === 'co-interior' ? `co-interior: ${transversal}° and ${coInterior}°` : `${pair}: ${transversal}° and ${transversal}°`}
          </text>
        </svg>
      )}
      {mode === 'pair' ? (
        <Steps>
          <div>An angle of {angle}° is {angleType(angle)}.</div>
          <div>{angle < 90 ? `Complement: 90° − ${angle}° = ${90 - angle}°.` : 'A complement needs an acute angle.'}</div>
          <div>Supplement: 180° − {angle}° = {180 - angle}°.</div>
        </Steps>
      ) : (
        <Steps>
          <div>Corresponding angles are in matching positions and are equal: {a}°.</div>
          <div>Alternate interior angles are on opposite sides of the transversal, between the parallels, and are equal: {a}°.</div>
          <div>Co-interior angles are on the same side and add to 180°: {a}° + {coInterior}° = 180°.</div>
        </Steps>
      )}
    </LabFrame>
  );
}

/* -------------------------------- Triangles ------------------------------- */

const INITIAL: Pt[] = [
  { x: 70, y: 240 },
  { x: 300, y: 240 },
  { x: 130, y: 90 },
];

export function TrianglesLab() {
  const [points, setPoints] = useState<Pt[]>(INITIAL);
  const [drag, setDrag] = useState<number | null>(null);
  const [showMedians, setShowMedians] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const move = (event: React.PointerEvent<SVGSVGElement>) => {
    if (drag === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 360;
    const y = ((event.clientY - rect.top) / rect.height) * 280;
    setPoints((prev) => prev.map((p, i) => (i === drag ? { x: Math.max(20, Math.min(340, x)), y: Math.max(20, Math.min(260, y)) } : p)));
  };

  const angles = useMemo(
    () =>
      points.map((p, i) => {
        const a = points[(i + 1) % 3];
        const b = points[(i + 2) % 3];
        return round(angleBetween({ x: a.x - p.x, y: a.y - p.y }, { x: b.x - p.x, y: b.y - p.y }));
      }),
    [points],
  );
  const sides = useMemo(() => [dist(points[0], points[1]), dist(points[1], points[2]), dist(points[2], points[0])], [points]);
  const sum = round(angles.reduce((s, a) => s + a, 0));
  const equalCount = new Set(sides.map((s) => round(s))).size;

  const classification =
    equalCount === 1 ? 'Equilateral' : equalCount === 2 ? 'Isosceles' : 'Scalene';
  const angleClass = angles.some((a) => Math.abs(a - 90) < 1) ? 'Right-angled' : angles.every((a) => a < 90) ? 'Acute-angled' : 'Obtuse-angled';
  const valid = sides[0] + sides[1] > sides[2] && sides[1] + sides[2] > sides[0] && sides[2] + sides[0] > sides[1];

  return (
    <LabFrame
      title="Triangle explorer"
      note="Drag any vertex. Sides, angles and the classification are recalculated from the coordinates."
      controls={
        <>
          <Readout label="Sides" value={`${round(sides[0])}, ${round(sides[1])}, ${round(sides[2])}`} />
          <Readout label="Angles" value={`${angles[0]}°, ${angles[1]}°, ${angles[2]}°`} />
          <Readout label="Angle sum" value={`${sum}°`} hint="Always 180° in the plane." />
          <Readout label="Classification" value={`${classification} · ${angleClass}`} />
          <span className={`c7-verdict ${valid ? 'yes' : 'no'}`}>{valid ? 'Valid triangle' : 'Invalid: two sides do not reach'}</span>
          <Choice
            label="Auxiliary lines"
            value={showMedians ? 'medians' : 'none'}
            onChange={(v) => setShowMedians(v === 'medians')}
            options={[
              { value: 'none', label: 'None' },
              { value: 'medians', label: 'Medians' },
            ]}
          />
          <button type="button" onClick={() => setPoints(INITIAL)}>Reset vertices</button>
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox="0 0 360 280"
        role="img"
        aria-label={`Triangle with angles ${angles.join(', ')} degrees`}
        onPointerMove={move}
        onPointerUp={() => setDrag(null)}
        onPointerLeave={() => setDrag(null)}
        style={{ touchAction: 'none' }}
      >
        <polygon
          points={points.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="rgba(128,128,128,0.10)"
          stroke="var(--accent)"
          strokeWidth={2}
        />
        {showMedians
          ? points.map((p, i) => {
              const a = points[(i + 1) % 3];
              const b = points[(i + 2) % 3];
              const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
              return <line key={`m${i}`} x1={p.x} y1={p.y} x2={mid.x} y2={mid.y} stroke="var(--vis-orange)" strokeDasharray="4 3" />;
            })
          : null}
        {points.map((p, i) => {
          const mid = { x: (p.x + points[(i + 1) % 3].x) / 2, y: (p.y + points[(i + 1) % 3].y) / 2 };
          const outward = { x: (p.x + points[(i + 1) % 3].x + points[(i + 2) % 3].x) / 3, y: (p.y + points[(i + 1) % 3].y + points[(i + 2) % 3].y) / 3 };
          return (
            <text
              key={`a${i}`}
              x={mid.x + (mid.x - outward.x) * 0.25}
              y={mid.y + (mid.y - outward.y) * 0.25}
              fontSize={11}
              fill="var(--ink-2)"
              textAnchor="middle"
            >
              {angles[i]}°
            </text>
          );
        })}
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={9}
            fill="var(--surface)"
            stroke="var(--accent)"
            strokeWidth={2}
            style={{ cursor: 'grab' }}
            onPointerDown={(e) => {
              e.preventDefault();
              setDrag(i);
            }}
          />
        ))}
      </svg>
      <Steps>
        <div>Angle sum: {angles[0]}° + {angles[1]}° + {angles[2]}° = {sum}°.</div>
        <div>{classification} because {equalCount === 1 ? 'all three sides are equal.' : equalCount === 2 ? 'exactly two sides are equal.' : 'no two sides are equal.'}</div>
        <div>{angleClass} because {angles.some((a) => Math.abs(a - 90) < 1) ? 'one angle is 90°.' : angles.every((a) => a < 90) ? 'every angle is below 90°.' : 'one angle is greater than 90°.'}</div>
        <div>
          Triangle inequality: {round(sides[0])} + {round(sides[1])} &gt; {round(sides[2])} — {valid ? 'satisfied' : 'not satisfied'}.
        </div>
      </Steps>
    </LabFrame>
  );
}

/* ------------------------------- Pythagoras ------------------------------- */

export function PythagorasLab() {
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const c = Math.hypot(a, b);
  const scale = 26;
  const ox = 60;
  const oy = 300;
  const A = { x: ox, y: oy };
  const B = { x: ox + a * scale, y: oy };
  const C = { x: ox, y: oy - b * scale };
  const square = (p: Pt, q: Pt) => {
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    return `${p.x},${p.y} ${q.x},${q.y} ${q.x - dy},${q.y + dx} ${p.x - dy},${p.y + dx}`;
  };

  return (
    <LabFrame
      title="Pythagorean squares"
      note="Squares are drawn on both legs and on the hypotenuse. Their areas are computed from the side lengths."
      controls={
        <>
          <Range label="Leg a" value={a} min={2} max={10} onChange={setA} suffix=" cm" />
          <Range label="Leg b" value={b} min={2} max={10} onChange={setB} suffix=" cm" />
          <Readout label="Hypotenuse c" value={`${c.toFixed(2)} cm`} hint="c = √(a² + b²)" />
          <Readout label="Areas" value={`${a * a} + ${b * b} = ${a * a + b * b}`} />
          <Readout label="Square on c" value={`${(c * c).toFixed(2)}`} />
          <span className="c7-verdict yes">{Math.abs(a * a + b * b - c * c) < 1e-6 ? 'a² + b² = c² holds' : 'does not hold'}</span>
        </>
      }
    >
      <svg viewBox="0 0 380 360" role="img" aria-label="Right triangle with squares on each side">
        <polygon points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`} fill="rgba(128,128,128,0.12)" stroke="var(--accent)" strokeWidth={2} />
        <polygon points={square(A, B)} fill="rgba(64,64,64,0.14)" stroke="var(--vis-green)" strokeDasharray="3 2" />
        <polygon points={square(A, C)} fill="rgba(96,96,96,0.16)" stroke="var(--vis-orange)" strokeDasharray="3 2" />
        <polygon points={square(B, C)} fill="rgba(192,192,192,0.18)" stroke="var(--vis-violet)" strokeDasharray="3 2" />
        <rect x={A.x} y={A.y - 14} width={14} height={14} fill="none" stroke="var(--ink-2)" />
        <text x={(A.x + B.x) / 2} y={A.y + 18} fontSize={11} textAnchor="middle" fill="var(--vis-green)">a = {a}, area {a * a}</text>
        <text x={A.x - 12} y={(A.y + C.y) / 2} fontSize={11} textAnchor="end" fill="var(--vis-orange)">b = {b}, area {b * b}</text>
        <text x={(B.x + C.x) / 2 + 22} y={(B.y + C.y) / 2 - 8} fontSize={11} fill="var(--vis-violet)">c = {c.toFixed(2)}, area {c.toFixed(2)}²</text>
      </svg>
      <Steps>
        <div>a² = {a}² = {a * a} square centimetres.</div>
        <div>b² = {b}² = {b * b} square centimetres.</div>
        <div>Sum = {a * a + b * b}.</div>
        <div>c² = {a * a} + {b * b} = {a * a + b * b}, so c = √{a * a + b * b} = {c.toFixed(3)} cm.</div>
      </Steps>
      {Math.abs(a * a + b * b - c * c) < 1e-6 ? null : <Note>Rounding can make the last digit differ; the exact relation still holds.</Note>}
    </LabFrame>
  );
}

/* ------------------------------- Congruence ------------------------------- */

type Info = 'sss' | 'sas' | 'asa' | 'rhs' | 'aaa' | 'ss';

export function CongruenceLab() {
  const [info, setInfo] = useState<Info>('sas');
  const verdicts: Record<Info, { ok: boolean; text: string; reason: string }> = {
    sss: { ok: true, text: 'Congruent by SSS', reason: 'Three pairs of corresponding sides are equal.' },
    sas: { ok: true, text: 'Congruent by SAS', reason: 'Two sides and the included angle are equal.' },
    asa: { ok: true, text: 'Congruent by ASA', reason: 'Two angles and the included side are equal.' },
    rhs: { ok: true, text: 'Congruent by RHS', reason: 'Right angle, hypotenuse and one side are equal.' },
    aaa: { ok: false, text: 'Not a congruence test', reason: 'AAA fixes the shape only; the triangles may be different sizes.' },
    ss: { ok: false, text: 'Not enough information', reason: 'Two sides alone do not fix the triangle — the included angle is missing.' },
  };
  const v = verdicts[info];

  return (
    <LabFrame
      title="Congruence checker"
      note="Choose the information you are given. Only the four standard criteria prove congruence."
      controls={
        <>
          <Choice
            label="Given information"
            value={info}
            onChange={setInfo}
            options={[
              { value: 'sss', label: '3 sides' },
              { value: 'sas', label: '2 sides + included angle' },
              { value: 'asa', label: '2 angles + included side' },
              { value: 'rhs', label: 'Right angle + hypotenuse + side' },
              { value: 'aaa', label: '3 angles' },
              { value: 'ss', label: '2 sides only' },
            ]}
          />
          <span className={`c7-verdict ${v.ok ? 'yes' : 'no'}`}>{v.text}</span>
          <Note>{v.reason}</Note>
        </>
      }
    >
      <svg viewBox="0 0 380 220" role="img" aria-label="Two triangles with corresponding parts marked">
        <polygon points="30,180 150,180 70,60" fill="rgba(128,128,128,0.12)" stroke="var(--accent)" strokeWidth={2} />
        <polygon points="220,180 340,180 260,60" fill="rgba(96,96,96,0.12)" stroke="var(--vis-orange)" strokeWidth={2} />
        {info === 'sss' ? (
          <>
            <line x1={30} y1={184} x2={150} y2={184} stroke="var(--accent)" strokeWidth={3} />
            <line x1={220} y1={184} x2={340} y2={184} stroke="var(--vis-orange)" strokeWidth={3} />
            <text x={90} y={202} fontSize={10} textAnchor="middle" fill="var(--ink-2)">equal side</text>
            <text x={280} y={202} fontSize={10} textAnchor="middle" fill="var(--ink-2)">equal side</text>
          </>
        ) : null}
        <text x={190} y={30} fontSize={12} textAnchor="middle" fill="var(--ink-2)">{info.toUpperCase()} information</text>
        <text x={80} y={120} fontSize={11} fill="var(--accent)">△ABC</text>
        <text x={275} y={120} fontSize={11} fill="var(--vis-orange)">△PQR</text>
      </svg>
      <Steps>
        <div>Write the correspondence explicitly: A ↔ P, B ↔ Q, C ↔ R.</div>
        <div>Check that the equal parts are in corresponding positions, not just equal in size.</div>
        <div>{v.ok ? `Then ${v.text.toLowerCase()} and every remaining part is equal too.` : v.reason}</div>
      </Steps>
    </LabFrame>
  );
}

/* ------------------------------ Construction ------------------------------ */

type Tool = 'point' | 'segment' | 'circle' | 'arc' | 'erase';
interface CircleObj { center: Pt; radius: number; kind: 'circle' | 'arc'; to?: Pt }
interface Diagram { points: Pt[]; segments: [Pt, Pt][]; circles: CircleObj[] }

const EMPTY: Diagram = { points: [], segments: [], circles: [] };

export function ConstructionLab() {
  const [tool, setTool] = useState<Tool>('point');
  const [diagram, setDiagram] = useState<Diagram>(EMPTY);
  const [pending, setPending] = useState<Pt[]>([]);
  const [undoStack, setUndoStack] = useState<Diagram[]>([]);
  const [redoStack, setRedoStack] = useState<Diagram[]>([]);
  const [challenge, setChallenge] = useState<'perpendicular' | 'bisector'>('perpendicular');
  const [feedback, setFeedback] = useState('');

  const commit = (next: Diagram) => {
    setUndoStack((u) => [...u, diagram]);
    setRedoStack([]);
    setDiagram(next);
    setFeedback('');
  };

  const click = (event: React.MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const p = {
      x: ((event.clientX - rect.left) / rect.width) * 400,
      y: ((event.clientY - rect.top) / rect.height) * 300,
    };
    if (tool === 'erase') {
      const nearest = diagram.points.reduce<{ i: number; d: number }>(
        (best, pt, i) => (dist(pt, p) < best.d ? { i, d: dist(pt, p) } : best),
        { i: -1, d: 18 },
      );
      if (nearest.i >= 0) {
        const removed = diagram.points[nearest.i];
        commit({
          points: diagram.points.filter((_, i) => i !== nearest.i),
          segments: diagram.segments.filter(([a, b]) => a !== removed && b !== removed),
          circles: diagram.circles.filter((c) => c.center !== removed),
        });
      }
      return;
    }
    if (tool === 'point') {
      commit({ ...diagram, points: [...diagram.points, p] });
      return;
    }
    if (tool === 'segment') {
      if (pending.length === 0) setPending([p]);
      else {
        commit({ ...diagram, segments: [...diagram.segments, [pending[0], p]], points: [...diagram.points, p] });
        setPending([]);
      }
      return;
    }
    if (tool === 'circle' || tool === 'arc') {
      if (pending.length === 0) setPending([p]);
      else {
        commit({
          ...diagram,
          circles: [...diagram.circles, { center: pending[0], radius: Math.max(6, dist(pending[0], p)), kind: tool === 'circle' ? 'circle' : 'arc', to: p }],
        });
        setPending([]);
      }
    }
  };

  const undo = () => {
    if (!undoStack.length) return;
    setRedoStack((r) => [...r, diagram]);
    setDiagram(undoStack[undoStack.length - 1]);
    setUndoStack((u) => u.slice(0, -1));
    setPending([]);
  };
  const redo = () => {
    if (!redoStack.length) return;
    setUndoStack((u) => [...u, diagram]);
    setDiagram(redoStack[redoStack.length - 1]);
    setRedoStack((r) => r.slice(0, -1));
  };

  const validate = () => {
    if (challenge === 'perpendicular') {
      const mid = { x: 200, y: 230 };
      const ok = diagram.segments.some(([p, q]) => {
        const isMid = dist(p, mid) < 8 || dist(q, mid) < 8;
        const dx = Math.abs(q.x - p.x);
        const dy = Math.abs(q.y - p.y);
        return isMid && dx <= dy * 0.15 && dy > 40;
      });
      setFeedback(ok ? 'Correct: your line passes through the midpoint and is perpendicular to AB.' : 'Not yet: the line must pass through the midpoint of AB at 90°.');
    } else {
      const O = { x: 60, y: 250 };
      const A = { x: 340, y: 250 };
      const B = { x: 240, y: 60 };
      const dirOA = { x: A.x - O.x, y: A.y - O.y };
      const dirOB = { x: B.x - O.x, y: B.y - O.y };
      const target = Math.atan2(dirOA.y + dirOB.y, dirOA.x + dirOB.x);
      const ok = diagram.segments.some(([p, q]) => {
        if (dist(p, O) > 12) return false;
        const angle = Math.atan2(q.y - p.y, q.x - p.x);
        const diff = Math.abs(Math.atan2(Math.sin(angle - target), Math.cos(angle - target)));
        return diff < 3 * D && dist(p, q) > 40;
      });
      setFeedback(ok ? 'Correct: the line from O bisects the angle.' : 'Not yet: draw a ray from O along the middle of the angle.');
    }
  };

  return (
    <LabFrame
      title="Construction board"
      note="Click to place points or draw. Circles use the first click as centre and the second as a point on the circle."
      controls={
        <>
          <div className="c7-toolbar">
            {(['point', 'segment', 'circle', 'arc', 'erase'] as Tool[]).map((t) => (
              <button key={t} type="button" className={tool === t ? 'active' : ''} onClick={() => { setTool(t); setPending([]); }}>
                {t}
              </button>
            ))}
          </div>
          <div className="c7-toolbar">
            <button type="button" onClick={undo} disabled={!undoStack.length}>Undo</button>
            <button type="button" onClick={redo} disabled={!redoStack.length}>Redo</button>
            <button type="button" onClick={() => { commit(EMPTY); setPending([]); }}>Reset</button>
          </div>
          <Choice
            label="Challenge"
            value={challenge}
            onChange={setChallenge}
            options={[
              { value: 'perpendicular', label: 'Perpendicular bisector' },
              { value: 'bisector', label: 'Angle bisector' },
            ]}
          />
          <button type="button" onClick={validate}>Check my construction</button>
          {feedback ? <Note>{feedback}</Note> : null}
          <Readout label="Objects" value={`${diagram.points.length} points · ${diagram.segments.length} segments · ${diagram.circles.length} arcs`} />
        </>
      }
    >
      <svg viewBox="0 0 400 300" role="img" aria-label="Geometry construction workspace" onClick={click} style={{ cursor: 'crosshair', background: 'var(--surface-2)', borderRadius: 8 }}>
        {challenge === 'perpendicular' ? (
          <>
            <line x1={100} y1={230} x2={300} y2={230} stroke="var(--ink-2)" strokeWidth={2} />
            <circle cx={100} cy={230} r={3} fill="var(--ink)" /><circle cx={300} cy={230} r={3} fill="var(--ink)" />
            <text x={92} y={250} fontSize={12} fill="var(--ink-2)">A</text>
            <text x={306} y={250} fontSize={12} fill="var(--ink-2)">B</text>
          </>
        ) : (
          <>
            <line x1={60} y1={250} x2={340} y2={250} stroke="var(--ink-2)" strokeWidth={2} />
            <line x1={60} y1={250} x2={240} y2={60} stroke="var(--ink-2)" strokeWidth={2} />
            <text x={350} y={254} fontSize={12} fill="var(--ink-2)">A</text>
            <text x={246} y={54} fontSize={12} fill="var(--ink-2)">B</text>
            <text x={44} y={254} fontSize={12} fill="var(--ink-2)">O</text>
          </>
        )}
        {diagram.circles.map((c, i) =>
          c.kind === 'circle' ? (
            <circle key={i} cx={c.center.x} cy={c.center.y} r={c.radius} fill="none" stroke="var(--vis-violet)" strokeDasharray="4 3" />
          ) : (
            <path
              key={i}
              d={`M ${c.center.x + c.radius} ${c.center.y} A ${c.radius} ${c.radius} 0 0 1 ${c.to?.x ?? c.center.x} ${c.to?.y ?? c.center.y - c.radius}`}
              fill="none"
              stroke="var(--vis-violet)"
              strokeDasharray="4 3"
            />
          ),
        )}
        {diagram.segments.map(([a, b], i) => (
          <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--accent)" strokeWidth={1.8} />
        ))}
        {diagram.points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={3.2} fill="var(--ink)" />
        ))}
        {pending.map((p, i) => (
          <circle key={`p${i}`} cx={p.x} cy={p.y} r={5} fill="none" stroke="var(--accent)" />
        ))}
      </svg>
      <Note>Construction marks (arcs and dashed circles) stay visible so you can see the method, not only the answer.</Note>
    </LabFrame>
  );
}

/* -------------------------------- Symmetry -------------------------------- */

const SHAPES: Record<string, Pt[]> = {
  Square: [{ x: -50, y: -50 }, { x: 50, y: -50 }, { x: 50, y: 50 }, { x: -50, y: 50 }],
  Rectangle: [{ x: -70, y: -40 }, { x: 70, y: -40 }, { x: 70, y: 40 }, { x: -70, y: 40 }],
  'Equilateral triangle': [{ x: 0, y: -60 }, { x: 52, y: 30 }, { x: -52, y: 30 }],
  'Regular hexagon': regularPolygonVertices(6, 60),
};

export function SymmetryLab() {
  const [shapeName, setShapeName] = useState<keyof typeof SHAPES>('Square');
  const [mirror, setMirror] = useState<'vertical' | 'horizontal'>('vertical');
  const [angle, setAngle] = useState(0);
  const shape = SHAPES[shapeName];
  const transformed = shape.map((p) => (mirror === 'vertical' ? { x: -p.x, y: p.y } : { x: p.x, y: -p.y }));
  const rotate = (p: Pt) => ({ x: p.x * Math.cos(angle * D) - p.y * Math.sin(angle * D), y: p.x * Math.sin(angle * D) + p.y * Math.cos(angle * D) });
  const rotated = shape.map(rotate);
  const toScreen = (p: Pt) => ({ x: 190 + p.x, y: 150 + p.y });
  const poly = (pts: Pt[]) => pts.map((p) => `${toScreen(p).x},${toScreen(p).y}`).join(' ');

  return (
    <LabFrame
      title="Symmetry studio"
      note="The image is reflected at an equal distance on the other side of the mirror line. Rotation is about the centre."
      controls={
        <>
          <Choice
            label="Shape"
            value={shapeName}
            onChange={setShapeName}
            options={Object.keys(SHAPES).map((s) => ({ value: s as keyof typeof SHAPES, label: s }))}
          />
          <Choice
            label="Mirror line"
            value={mirror}
            onChange={setMirror}
            options={[
              { value: 'vertical', label: 'Vertical' },
              { value: 'horizontal', label: 'Horizontal' },
            ]}
          />
          <Range label="Rotate by" value={angle} min={0} max={345} step={15} onChange={setAngle} suffix="°" />
          <Readout label="Shape" value={shapeName} />
          <Readout
            label="Lines of symmetry"
            value={shapeName === 'Rectangle' ? '2' : shapeName === 'Square' ? '4' : shapeName === 'Equilateral triangle' ? '3' : '6'}
          />
          <Readout label="Rotational order" value={shapeName === 'Rectangle' ? '2' : shapeName === 'Square' ? '4' : shapeName === 'Equilateral triangle' ? '3' : '6'} />
        </>
      }
    >
      <svg viewBox="0 0 380 300" role="img" aria-label={`${shapeName} reflected in a ${mirror} mirror line`}>
        {mirror === 'vertical' ? (
          <line x1={190} y1={10} x2={190} y2={290} stroke="var(--vis-red)" strokeDasharray="6 4" />
        ) : (
          <line x1={10} y1={150} x2={370} y2={150} stroke="var(--vis-red)" strokeDasharray="6 4" />
        )}
        <polygon points={poly(shape)} fill="rgba(128,128,128,0.20)" stroke="var(--accent)" strokeWidth={2} />
        <polygon points={poly(transformed)} fill="rgba(96,96,96,0.14)" stroke="var(--vis-orange)" strokeWidth={2} strokeDasharray="5 3" />
        <polygon points={poly(rotated)} fill="none" stroke="var(--vis-green)" strokeWidth={1.4} opacity={0.8} />
        <text x={190} y={22} textAnchor="middle" fontSize={10} fill="var(--ink-2)">original · image · rotation</text>
      </svg>
      <Steps>
        <div>Mirror: {mirror}. Each image point is the same distance from the line on the opposite side.</div>
        <div>Reflection reverses the orientation of the shape but keeps all lengths and angles.</div>
        <div>A {shapeName.toLowerCase()} maps onto itself {angle === 0 ? 'at 0°' : `at ${angle}°`}; the full turn is 360°.</div>
      </Steps>
    </LabFrame>
  );
}

/* ------------------------------- 3D in 2D --------------------------------- */

export function SolidsLab() {
  const [kind, setKind] = useState<'cube' | 'cuboid'>('cube');
  const [a, setA] = useState(4);
  const [b, setB] = useState(3);
  const [h, setH] = useState(2);
  const [show, setShow] = useState<'solid' | 'net' | 'views'>('solid');
  const [rot, setRot] = useState(30);

  const w = kind === 'cube' ? a : a;
  const d = kind === 'cube' ? a : b;
  const height = kind === 'cube' ? a : h;
  const k = 8;
  const iso = (x: number, y: number, z: number) => ({
    x: 150 + (x - z) * Math.cos(rot * D) * k,
    y: 170 - y * k + (x + z) * Math.sin(rot * D) * k * 0.5,
  });
  const faces = {
    front: [iso(0, 0, 0), iso(w, 0, 0), iso(w, height, 0), iso(0, height, 0)],
    top: [iso(0, height, 0), iso(w, height, 0), iso(w, height, d), iso(0, height, d)],
    side: [iso(w, 0, 0), iso(w, 0, d), iso(w, height, d), iso(w, height, 0)],
  };

  return (
    <LabFrame
      title="3D shape studio"
      note="Faces, edges and vertices are counted from the solid you choose. The net and the three views are drawn to scale."
      controls={
        <>
          <Choice
            label="Solid"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'cube', label: 'Cube' },
              { value: 'cuboid', label: 'Cuboid' },
            ]}
          />
          <Choice
            label="Display"
            value={show}
            onChange={setShow}
            options={[
              { value: 'solid', label: 'Solid' },
              { value: 'net', label: 'Net' },
              { value: 'views', label: 'Views' },
            ]}
          />
          <Range label={kind === 'cube' ? 'Edge' : 'Length'} value={a} min={2} max={6} onChange={setA} />
          {kind === 'cuboid' ? <Range label="Breadth" value={b} min={2} max={6} onChange={setB} /> : null}
          {kind === 'cuboid' ? <Range label="Height" value={h} min={2} max={6} onChange={setH} /> : null}
          <Range label="Viewing angle" value={rot} min={10} max={70} onChange={setRot} suffix="°" />
          <Readout label="Faces · edges · vertices" value={`${kind === 'cube' ? '6 · 12 · 8' : '6 · 12 · 8'}`} />
          <Readout label="Volume" value={`${w * d * height} cubic units`} />
        </>
      }
    >
      {show === 'solid' ? (
        <svg viewBox="0 0 320 300" role="img" aria-label="Isometric drawing of the solid">
          <polygon points={faces.front.map((p) => `${p.x},${p.y}`).join(' ')} fill="rgba(128,128,128,0.18)" stroke="var(--accent)" />
          <polygon points={faces.top.map((p) => `${p.x},${p.y}`).join(' ')} fill="rgba(128,128,128,0.28)" stroke="var(--accent)" />
          <polygon points={faces.side.map((p) => `${p.x},${p.y}`).join(' ')} fill="rgba(128,128,128,0.12)" stroke="var(--accent)" />
          <text x={16} y={20} fontSize={10} fill="var(--ink-2)">{w} × {d} × {height}</text>
        </svg>
      ) : show === 'net' ? (
        <svg viewBox="0 0 340 300" role="img" aria-label="Net of the solid">
          {[
            { x: 110, y: 40 },
            { x: 110, y: 110 },
            { x: 40, y: 110 },
            { x: 180, y: 110 },
            { x: 250, y: 110 },
            { x: 110, y: 180 },
          ].map((pos, i) => (
            <rect key={i} x={pos.x} y={pos.y} width={68} height={68} fill="rgba(128,128,128,0.12)" stroke="var(--accent)" strokeDasharray="3 2" />
          ))}
          <text x={8} y={286} fontSize={10} fill="var(--ink-2)">Six rectangles fold into the solid; the cube's net is six equal squares.</text>
        </svg>
      ) : (
        <svg viewBox="0 0 340 280" role="img" aria-label="Front, side and top views">
          <text x={50} y={20} fontSize={11} fill="var(--ink-2)">Front</text>
          <rect x={40} y={40} width={w * 22} height={height * 22} fill="rgba(128,128,128,0.16)" stroke="var(--accent)" />
          <text x={50} y={150} fontSize={11} fill="var(--ink-2)">Side</text>
          <rect x={150} y={120} width={d * 22} height={height * 22} fill="rgba(96,96,96,0.16)" stroke="var(--vis-orange)" />
          <text x={50} y={200} fontSize={11} fill="var(--ink-2)">Top</text>
          <rect x={150} y={190} width={w * 22} height={d * 22} fill="rgba(64,64,64,0.16)" stroke="var(--vis-green)" />
        </svg>
      )}
      <Steps>
        <div>A cuboid has 6 rectangular faces, 12 edges and 8 vertices.</div>
        <div>Volume = length × breadth × height = {w} × {d} × {height} = {w * d * height} cubic units.</div>
        <div>The front view shows {w} × {height}, the side view {d} × {height}, and the top view {w} × {d}.</div>
      </Steps>
    </LabFrame>
  );
}

/* -------------------------------- Polygons -------------------------------- */

export function PolygonsLab() {
  const [n, setN] = useState(5);
  const [regular, setRegular] = useState(true);
  const vertices = regular
    ? regularPolygonVertices(n, 95)
    : regularPolygonVertices(n, 95).map((p, i) => ({ x: p.x * (1 + ((i * 37) % 11) / 40), y: p.y * (1 + ((i * 17) % 9) / 30) }));
  const sum = (n - 2) * 180;
  const each = sum / n;

  return (
    <LabFrame
      title="Polygon angles"
      note="The interior angle sum depends only on the number of sides, not on the shape's regularity."
      controls={
        <>
          <Range label="Number of sides" value={n} min={3} max={12} onChange={setN} />
          <Choice
            label="Shape"
            value={regular ? 'regular' : 'irregular'}
            onChange={(v) => setRegular(v === 'regular')}
            options={[
              { value: 'regular', label: 'Regular' },
              { value: 'irregular', label: 'Irregular' },
            ]}
          />
          <Readout label="Angle sum" value={`(${n} − 2) × 180° = ${sum}°`} />
          <Readout label="Each interior angle (regular)" value={`${each.toFixed(1)}°`} />
          <Readout label="Each exterior angle (regular)" value={`${(360 / n).toFixed(1)}°`} />
          <Readout label="Exterior sum" value="360° in every convex polygon" />
        </>
      }
    >
      <svg viewBox="0 0 280 280" role="img" aria-label={`Regular ${n}-sided polygon`}>
        <polygon points={vertices.map((p) => `${140 + p.x},${140 + p.y}`).join(' ')} fill="rgba(64,64,64,0.12)" stroke="var(--vis-green)" strokeWidth={2} />
        <circle cx={140} cy={140} r={95} fill="none" stroke="var(--line)" strokeDasharray="3 3" />
      </svg>
      <Steps>
        <div>Split the polygon into triangles from one vertex: {n} − 2 = {n - 2} triangles.</div>
        <div>Each triangle contributes 180°, so the sum is {sum}°.</div>
        <div>{regular ? `A regular polygon shares the sum equally, so each interior angle is ${each.toFixed(2)}°.` : 'An irregular polygon has the same sum but unequal individual angles.'}</div>
      </Steps>
    </LabFrame>
  );
}

/* --------------------------------- Circles -------------------------------- */

export function CirclesLab() {
  const [r, setR] = useState(7);
  const circumference = 2 * Math.PI * r;
  const area = Math.PI * r * r;

  return (
    <LabFrame
      title="Circle explorer"
      note="The circumference and area respond to the radius; doubling the radius doubles the circumference but quadruples the area."
      controls={
        <>
          <Range label="Radius" value={r} min={1} max={14} onChange={setR} suffix=" cm" />
          <Readout label="Diameter" value={`${2 * r} cm`} />
          <Readout label="Circumference" value={`${circumference.toFixed(2)} cm`} hint="C = 2πr" />
          <Readout label="Area" value={`${area.toFixed(2)} cm²`} hint="A = πr²" />
          <Readout label="Ratio C ÷ d" value={(circumference / (2 * r)).toFixed(4)} hint="Always π." />
        </>
      }
    >
      <svg viewBox="0 0 280 280" role="img" aria-label={`Circle of radius ${r} centimetres`}>
        <circle cx={140} cy={140} r={r * 9} fill="rgba(128,128,128,0.12)" stroke="var(--accent)" strokeWidth={2} />
        <line x1={140} y1={140} x2={140 + r * 9} y2={140} stroke="var(--vis-orange)" strokeWidth={2} />
        <circle cx={140} cy={140} r={3} fill="var(--ink)" />
        <text x={140 + (r * 9) / 2} y={132} textAnchor="middle" fontSize={11} fill="var(--vis-orange)">r = {r}</text>
        <line x1={140 - r * 9} y1={170} x2={140 + r * 9} y2={170} stroke="var(--vis-violet)" strokeDasharray="4 3" />
        <text x={140} y={186} textAnchor="middle" fontSize={10} fill="var(--vis-violet)">d = {2 * r}</text>
      </svg>
      <Steps>
        <div>Diameter = 2r = 2 × {r} = {2 * r} cm.</div>
        <div>Circumference = 2πr ≈ 2 × 3.1416 × {r} = {circumference.toFixed(2)} cm.</div>
        <div>Area = πr² ≈ 3.1416 × {r}² = {area.toFixed(2)} cm².</div>
      </Steps>
    </LabFrame>
  );
}
