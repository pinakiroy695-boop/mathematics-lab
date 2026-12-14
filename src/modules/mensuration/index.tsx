import { useMemo, useState } from 'react';
import { ModuleLesson } from '../types';
import {
  cube,
  cuboid,
  cylinder,
  cone,
  sphere,
  SolidResult,
  GeometryInputError,
  LinearUnit,
  UNIT_OPTIONS,
} from '../../mathematics/mensuration';
import { Button, Callout, Icon, NumberField, SelectField, SliderField, Badge } from '../../components/ui';
import { Math as Tex } from '../../components/shared/MathText';

/* --------------------------------- Content -------------------------------- */

const focus: Record<string, string> = {
  cube: 'A cube has six congruent square faces and twelve equal edges. One measurement — the edge — determines its surface area and volume completely.',
  cuboid: 'A cuboid has three pairs of congruent rectangular faces. Its surface area counts the skin; its volume counts the space.',
  cylinder: 'A cylinder has two congruent circular ends and one curved surface. Unrolled, that curved surface is a rectangle of width 2πr and height h.',
  cone: 'A cone has a circular base and a curved surface meeting at an apex. The slant height l, radius r and height h form a right triangle.',
  sphere: 'A sphere has a single curved surface. Every point on it is the same distance r from the centre.',
  'missing-dimension': 'Mensuration formulas can be rearranged. Given a surface area or volume, work backwards to the missing dimension.',
  'unit-conversion': 'Area units are squared length units; volume units are cubed length units. Convert every dimension to the same unit before substituting.',
  'word-problems': 'Real objects are combinations of these solids. Identify which surfaces exist, which are open, and which unit the answer needs.',
  combined: 'For solids joined without overlap, volumes add. Surface area needs care: the faces that touch are no longer on the surface.',
};

const sections = [
  {
    title: 'Surface area and volume',
    body: 'Surface area measures the total area of the boundary of a solid, in square units. Volume measures the space enclosed, in cubic units. Lateral or curved surface area excludes the flat ends; total surface area includes everything.',
  },
  {
    title: 'The formulas',
    body: 'Each formula comes from a geometric argument: a cube has six equal squares; a cylinder unrolls to a rectangle; a cone is one third of the cylinder with the same base and height; a sphere is four great circles of surface.',
    latex: '\\text{Cuboid TSA} = 2(lb+bh+hl),\\quad V = lbh',
  },
  {
    title: 'π and exact values',
    body: 'Unless a question states otherwise, this laboratory uses π = 3.14 so that decimal answers are reproducible. Curved surface areas and volumes of cylinders, cones and spheres are therefore approximate — the exact answer keeps π in it.',
  },
  {
    title: 'Units',
    body: '1 cm = 10 mm, 1 m = 100 cm. For area, square the factor: 1 cm² = 100 mm². For volume, cube it: 1 cm³ = 1000 mm³. One litre is 1000 cm³. Never substitute dimensions in different units.',
  },
  {
    title: 'Nets and cross-sections',
    body: 'A net is a flat pattern that folds into a solid. A cross-section is the shape revealed by slicing. Both are ways of seeing the surface area and volume formulas rather than memorising them.',
  },
];

/* -------------------------------- Projection ------------------------------- */

const DEG = Math.PI / 180;

function project(x: number, y: number, z: number, yaw: number, elev: number) {
  const cosY = Math.cos(yaw * DEG);
  const sinY = Math.sin(yaw * DEG);
  const xr = x * cosY + z * sinY;
  const zr = -x * sinY + z * cosY;
  return {
    x: xr,
    y: -y + zr * Math.sin(elev * DEG),
    depth: zr * Math.cos(elev * DEG),
  };
}

/* --------------------------------- 3D solids ------------------------------- */

function CuboidArt({ l, b, h, unit, yaw, elev }: { l: number; b: number; h: number; unit: string; yaw: number; elev: number }) {
  const scale = 190 / Math.max(l, b, h, 1);
  const cx = 260;
  const cy = 220;
  const map = (x: number, y: number, z: number) => {
    const p = project(x - l / 2, y - h / 2, z - b / 2, yaw, elev);
    return { x: cx + p.x * scale, y: cy + p.y * scale, depth: p.depth };
  };

  const v: Record<string, { x: number; y: number; depth: number }> = {};
  [0, 1].forEach((i) => [0, 1].forEach((j) => [0, 1].forEach((k) => {
    v[`${i}${j}${k}`] = map(i * l, j * h, k * b);
  })));

  const faces = [
    { keys: ['000', '100', '110', '010'], fill: '#e5e5e5' }, // back
    { keys: ['001', '101', '111', '011'], fill: '#f5f5f5' }, // front
    { keys: ['000', '001', '011', '010'], fill: '#ededed' }, // left
    { keys: ['100', '101', '111', '110'], fill: '#d4d4d4' }, // right
    { keys: ['010', '011', '111', '110'], fill: '#bfbfbf' }, // top
    { keys: ['000', '001', '101', '100'], fill: '#c9c9c9' }, // bottom
  ];

  faces.sort((a, b2) => {
    const da = a.keys.reduce((s, k) => s + v[k].depth, 0) / 4;
    const db = b2.keys.reduce((s, k) => s + v[k].depth, 0) / 4;
    return da - db;
  });

  return (
    <g>
      {faces.map((face, i) => (
        <polygon
          key={i}
          points={face.keys.map((k) => `${v[k].x},${v[k].y}`).join(' ')}
          fill={face.fill}
          stroke="var(--diagram-accent)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      ))}
      <text x={(v['001'].x + v['101'].x) / 2} y={(v['001'].y + v['101'].y) / 2 + 24} textAnchor="middle" fontSize="11" fill="var(--diagram-strong)">
        l = {l} {unit}
      </text>
      <text x={(v['101'].x + v['111'].x) / 2 + 18} y={(v['101'].y + v['111'].y) / 2} fontSize="11" fill="var(--diagram-strong)">
        b = {b}
      </text>
      <text x={v['100'].x + 10} y={(v['100'].y + v['110'].y) / 2} fontSize="11" fill="var(--diagram-strong)">
        h = {h}
      </text>
    </g>
  );
}

function CylinderArt({ r, h, unit, elev }: { r: number; h: number; unit: string; elev: number }) {
  const scale = 110 / Math.max(r, 1);
  const cx = 260;
  const baseY = 280;
  const rx = r * scale;
  const ry = Math.max(6, rx * Math.sin(elev * DEG));
  const topY = baseY - h * scale;
  return (
    <g>
      <path
        d={`M ${cx - rx} ${topY} L ${cx - rx} ${baseY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${baseY} L ${cx + rx} ${topY} Z`}
        fill="#e5e5e5"
        stroke="var(--diagram-accent)"
        strokeWidth="1.2"
      />
      <ellipse cx={cx} cy={topY} rx={rx} ry={ry} fill="#f5f5f5" stroke="var(--diagram-accent)" strokeWidth="1.2" />
      <path d={`M ${cx - rx} ${baseY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${baseY}`} fill="none" stroke="var(--diagram-accent)" strokeWidth="1.2" strokeDasharray="4 4" />
      <line x1={cx} y1={topY} x2={cx + rx} y2={topY} stroke="var(--diagram-muted)" strokeWidth="1" />
      <text x={cx + rx / 2} y={topY - 7} textAnchor="middle" fontSize="11" fill="var(--diagram-muted)">r = {r} {unit}</text>
      <line x1={cx + rx + 16} y1={topY} x2={cx + rx + 16} y2={baseY} stroke="var(--diagram-muted)" strokeWidth="1" />
      <text x={cx + rx + 22} y={(topY + baseY) / 2} fontSize="11" fill="var(--diagram-muted)">h = {h}</text>
    </g>
  );
}

function ConeArt({ r, h, unit, elev }: { r: number; h: number; unit: string; elev: number }) {
  const scale = 110 / Math.max(r, 1);
  const cx = 260;
  const baseY = 280;
  const rx = r * scale;
  const ry = Math.max(6, rx * Math.sin(elev * DEG));
  const apexY = baseY - Math.min(h * scale, 210);
  return (
    <g>
      <path d={`M ${cx} ${apexY} L ${cx - rx} ${baseY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${baseY} Z`} fill="#e5e5e5" stroke="var(--diagram-accent)" strokeWidth="1.2" />
      <path d={`M ${cx - rx} ${baseY} A ${rx} ${ry} 0 0 1 ${cx + rx} ${baseY}`} fill="none" stroke="var(--diagram-accent)" strokeWidth="1.2" strokeDasharray="4 4" />
      <line x1={cx} y1={apexY} x2={cx} y2={baseY} stroke="var(--diagram-muted)" strokeWidth="1" strokeDasharray="3 3" />
      <line x1={cx} y1={baseY} x2={cx + rx} y2={baseY} stroke="var(--diagram-accent)" strokeWidth="1" />
      <text x={cx + 5} y={(apexY + baseY) / 2} fontSize="11" fill="var(--diagram-muted)">h = {h}</text>
      <text x={cx + rx / 2} y={baseY + 16} textAnchor="middle" fontSize="11" fill="var(--diagram-strong)">r = {r} {unit}</text>
    </g>
  );
}

function SphereArt({ r, unit }: { r: number; unit: string }) {
  const cx = 260;
  const cy = 200;
  const rad = Math.min(150, r * 16);
  return (
    <g>
      <circle cx={cx} cy={cy} r={rad} fill="#e5e5e5" stroke="var(--diagram-accent)" strokeWidth="1.2" />
      <ellipse cx={cx} cy={cy} rx={rad} ry={rad * 0.34} fill="none" stroke="var(--diagram-accent)" strokeWidth="1" strokeDasharray="4 4" />
      <ellipse cx={cx} cy={cy} rx={rad * 0.34} ry={rad} fill="none" stroke="#a3a3a3" strokeWidth="0.8" strokeDasharray="2 5" />
      <line x1={cx} y1={cy} x2={cx + rad * 0.94} y2={cy - rad * 0.34} stroke="var(--diagram-muted)" strokeWidth="1" />
      <text x={cx + rad / 2} y={cy - 6} fontSize="11" fill="var(--diagram-muted)">r = {r} {unit}</text>
    </g>
  );
}

/* ----------------------------------- Nets --------------------------------- */

function NetArt({ result, shape, l, b, h, r, fold }: { result: SolidResult; shape: string; l: number; b: number; h: number; r: number; fold: number }) {
  const f = Math.max(0, Math.min(1, fold / 100));
  const cx = 260;

  if (shape === 'sphere') {
    return (
      <g>
        <circle cx={cx} cy={200} r="90" fill="#e5e5e5" stroke="var(--diagram-accent)" />
        <text x={cx} y="320" textAnchor="middle" fontSize="12" fill="var(--ink-2)">
          A sphere has no flat net — any flattening distorts the surface.
        </text>
      </g>
    );
  }

  if (shape === 'cylinder') {
    const width = 2 * Math.PI * r;
    const scale = Math.min(260 / width, 150 / Math.max(h, 1));
    const w = width * scale;
    const hh = h * scale;
    const top = 190 - hh / 2;
    const circleOffset = (40 + r * scale * 0.6) * f;
    return (
      <g>
        <rect x={cx - w / 2} y={top} width={w} height={hh} fill="#e5e5e5" stroke="var(--diagram-accent)" />
        <text x={cx} y={top + hh / 2 + 4} textAnchor="middle" fontSize="11" fill="var(--diagram-strong)">2πr = {Number(width.toFixed(2))}</text>
        <circle cx={cx} cy={top - circleOffset - r * scale} r={r * scale} fill="#f5f5f5" stroke="var(--diagram-accent)" />
        <circle cx={cx} cy={top + hh + circleOffset + r * scale} r={r * scale} fill="#f5f5f5" stroke="var(--diagram-accent)" />
        <text x={cx} y={top + hh + circleOffset + r * scale * 2 + 16} textAnchor="middle" fontSize="10" fill="var(--ink-2)">fold {fold}%</text>
      </g>
    );
  }

  if (shape === 'cone') {
    const slant = result.slant ?? Math.sqrt(r * r + h * h);
    const angle = (2 * Math.PI * r) / slant;
    const scale = Math.min(230 / slant, 150 / Math.max(slant, 1));
    const R = slant * scale;
    const start = -Math.PI / 2 - angle / 2;
    const end = -Math.PI / 2 + angle / 2;
    const p1 = { x: cx + R * Math.cos(start), y: 170 + R * Math.sin(start) };
    const p2 = { x: cx + R * Math.cos(end), y: 170 + R * Math.sin(end) };
    const largeArc = angle > Math.PI ? 1 : 0;
    const circleOffset = (40 + r * scale * 0.7) * f;
    return (
      <g>
        <path
          d={`M ${cx} 170 L ${p1.x} ${p1.y} A ${R} ${R} 0 ${largeArc} 1 ${p2.x} ${p2.y} Z`}
          fill="#e5e5e5"
          stroke="var(--diagram-accent)"
          strokeWidth="1.2"
        />
        <text x={cx} y={170 + R * 0.55} textAnchor="middle" fontSize="11" fill="var(--diagram-strong)">l = {Number(slant.toFixed(2))}</text>
        <circle cx={cx} cy={170 + R + circleOffset + r * scale} r={r * scale} fill="#f5f5f5" stroke="var(--diagram-accent)" />
        <text x={cx} y={170 + R + circleOffset + r * scale * 2 + 14} textAnchor="middle" fontSize="10" fill="var(--ink-2)">
          sector angle {Number((angle * 180 / Math.PI).toFixed(1))}° · fold {fold}%
        </text>
      </g>
    );
  }

  // Cube and cuboid nets: cross layout.
  const L = shape === 'cube' ? l : l;
  const B = shape === 'cube' ? l : b;
  const H = shape === 'cube' ? l : h;
  const netW = 2 * B + 2 * L;
  const netH = H + 2 * B;
  const scale = Math.min(320 / netW, 250 / netH);
  const originX = cx - (B + L) * scale + L * scale;
  const originY = 60 + B * scale;

  const base = { x: originX, y: originY };
  const collapse = (x: number, y: number) => ({
    x: base.x + (x - base.x) * f,
    y: base.y + (y - base.y) * f,
  });

  const faces = [
    { x: 0, y: 0, w: L, h: H, label: 'front', fill: '#e5e5e5' },
    { x: L, y: 0, w: B, h: H, label: 'side', fill: '#ededed' },
    { x: -B, y: 0, w: B, h: H, label: 'side', fill: '#ededed' },
    { x: L + B, y: 0, w: L, h: H, label: 'back', fill: '#d4d4d4' },
    { x: 0, y: -B, w: L, h: B, label: 'top', fill: '#f5f5f5' },
    { x: 0, y: H, w: L, h: B, label: 'bottom', fill: '#c9c9c9' },
  ];

  return (
    <g>
      {faces.map((face, i) => {
        const target = { x: originX + face.x * scale, y: originY + face.y * scale };
        const pos = collapse(target.x, target.y);
        return (
          <rect
            key={i}
            x={pos.x}
            y={pos.y}
            width={face.w * scale}
            height={face.h * scale}
            fill={face.fill}
            stroke="var(--diagram-accent)"
            strokeWidth="1.1"
          />
        );
      })}
      <text x={cx} y={originY + H * scale + B * scale + 34} textAnchor="middle" fontSize="11" fill="var(--ink-2)">
        {shape === 'cube' ? `cube net: six ${l} × ${l} squares` : `cuboid net: ${L} × ${H} front, plus top/bottom ${L} × ${B}`} · fold {fold}%
      </text>
      <text x={cx} y={30} textAnchor="middle" fontSize="11" fill="var(--diagram-strong)">
        surface area = {Number(result.tsa.toFixed(2))} square units
      </text>
      <line x1={cx} y1={40} x2={cx} y2={originY - B * scale - 6} stroke="var(--line)" strokeDasharray="3 4" />
      <text x={cx} y={originY + H * scale + B * scale + 52} textAnchor="middle" fontSize="10" fill="var(--ink-3)">
        fold = 0% stacks the faces; fold = 100% shows the flat net
      </text>
    </g>
  );
}

/* ------------------------------ Cross-sections ---------------------------- */

function SectionArt({ shape, r, h, t, elev }: { shape: string; r: number; h: number; t: number; elev: number }) {
  const cx = 160;
  const baseY = 300;
  const scale = 120 / Math.max(r, 1);
  const rx = r * scale;
  const ry = Math.max(5, rx * Math.sin(Math.max(elev, 12) * DEG));
  const height = Math.min(h * scale, 200);
  const cutY = baseY - height * (t / 100);

  if (shape === 'sphere') {
    const rad = Math.min(120, r * 15);
    const d = rad * (t / 100);
    const sectionR = Math.sqrt(Math.max(0, rad * rad - d * d));
    return (
      <g>
        <circle cx={230} cy={200} r={rad} fill="#e5e5e5" stroke="var(--diagram-accent)" />
        <line x1={230 - rad - 20} y1={200 - d} x2={230 + rad + 20} y2={200 - d} stroke="var(--diagram-muted)" strokeDasharray="5 4" />
        <ellipse cx={230} cy={200 - d} rx={sectionR} ry={Math.max(3, sectionR * 0.28)} fill="#fff" stroke="var(--diagram-muted)" />
        <text x={420} y={70} fontSize="11" fill="var(--ink-2)">cut at distance {Math.abs(Number(d.toFixed(1)))} from centre</text>
        <text x={420} y={92} fontSize="12" fill="var(--diagram-strong)">radius = √(r² − d²)</text>
        <text x={420} y={116} fontSize="13" fill="var(--ink)">= {Number((sectionR / 15).toFixed(2))} units</text>
      </g>
    );
  }

  if (shape === 'cone') {
    const apexY = baseY - height;
    const sectionR = rx * (1 - t / 100);
    return (
      <g>
        <path d={`M ${cx} ${apexY} L ${cx - 60} ${baseY} L ${cx + 60} ${baseY} Z`} fill="#e5e5e5" stroke="var(--diagram-accent)" />
        <line x1={cx - 80} y1={cutY} x2={cx + 80} y2={cutY} stroke="var(--diagram-muted)" strokeDasharray="5 4" />
        <ellipse cx={cx} cy={cutY} rx={Math.max(1, sectionR * 0.6)} ry={Math.max(2, sectionR * 0.2)} fill="#fff" stroke="var(--diagram-muted)" />
        <text x={400} y={80} fontSize="11" fill="var(--ink-2)">horizontal cut at {t}% of the height</text>
        <text x={400} y={104} fontSize="12" fill="var(--diagram-strong)">radius = r × (1 − t)</text>
        <text x={400} y={128} fontSize="13" fill="var(--ink)">= {Number((r * (1 - t / 100)).toFixed(2))} units</text>
        <text x={400} y={150} fontSize="11" fill="var(--diagram-soft)">shape: circle</text>
      </g>
    );
  }

  if (shape === 'cylinder') {
    return (
      <g>
        <rect x={cx - rx} y={baseY - height} width={rx * 2} height={height} fill="#e5e5e5" stroke="var(--diagram-accent)" />
        <ellipse cx={cx} cy={baseY} rx={rx} ry={ry} fill="#e5e5e5" stroke="var(--diagram-accent)" />
        <line x1={cx - rx - 20} y1={cutY} x2={cx + rx + 20} y2={cutY} stroke="var(--diagram-muted)" strokeDasharray="5 4" />
        <ellipse cx={cx} cy={cutY} rx={rx} ry={ry} fill="#fff" stroke="var(--diagram-muted)" />
        <text x={400} y={90} fontSize="11" fill="var(--ink-2)">horizontal cut at {t}% of the height</text>
        <text x={400} y={114} fontSize="12" fill="var(--diagram-strong)">radius stays r</text>
        <text x={400} y={138} fontSize="13" fill="var(--ink)">= {r} units</text>
        <text x={400} y={160} fontSize="11" fill="var(--diagram-soft)">shape: circle</text>
      </g>
    );
  }

  // Cuboid / cube: section parallel to the base.
  const l = shape === 'cube' ? r : r * 2;
  const bDim = shape === 'cube' ? r : r * 1.3;
  return (
    <g>
      <rect x={100} y={baseY - height} width={160} height={height} fill="#e5e5e5" stroke="var(--diagram-accent)" />
      <polygon points={`100,${baseY - height} 140,${baseY - height - 26} 300,${baseY - height - 26} 260,${baseY - height}`} fill="#f5f5f5" stroke="var(--diagram-accent)" />
      <line x1={70} y1={cutY} x2={320} y2={cutY} stroke="var(--diagram-muted)" strokeDasharray="5 4" />
      <rect x={390} y={120} width={140} height={90} fill="#fff" stroke="var(--diagram-muted)" />
      <text x={390} y={100} fontSize="12" fill="var(--diagram-strong)">rectangle {Number(l.toFixed(1))} × {Number(bDim.toFixed(1))}</text>
      <text x={390} y={232} fontSize="11" fill="var(--ink-2)">a cut parallel to a face gives a congruent rectangle</text>
    </g>
  );
}

/* ----------------------------------- Lab ---------------------------------- */

type ShapeId = 'cube' | 'cuboid' | 'cylinder' | 'cone' | 'sphere';

const SHAPES: { id: ShapeId; label: string }[] = [
  { id: 'cube', label: 'Cube' },
  { id: 'cuboid', label: 'Cuboid' },
  { id: 'cylinder', label: 'Cylinder' },
  { id: 'cone', label: 'Cone' },
  { id: 'sphere', label: 'Sphere' },
];

function MensurationLab({ topicId }: { topicId: string }) {
  const initial: ShapeId =
    topicId === 'cuboid' ? 'cuboid'
      : topicId === 'cylinder' ? 'cylinder'
        : topicId === 'cone' ? 'cone'
          : topicId === 'sphere' ? 'sphere'
            : 'cube';

  const [shape, setShape] = useState<ShapeId>(initial);
  const [edge, setEdge] = useState(6);
  const [l, setL] = useState(9);
  const [b, setB] = useState(5);
  const [h, setH] = useState(4);
  const [r, setR] = useState(4);
  const [height, setHeight] = useState(9);
  const [unit, setUnit] = useState<LinearUnit>('cm');
  const [yaw, setYaw] = useState(32);
  const [elev, setElev] = useState(28);
  const [mode, setMode] = useState<'solid' | 'net' | 'section'>('solid');
  const [fold, setFold] = useState(100);
  const [cut, setCut] = useState(50);

  const computed = useMemo(() => {
    try {
      let result: SolidResult;
      if (shape === 'cube') result = cube(edge, unit);
      else if (shape === 'cuboid') result = cuboid(l, b, h, unit);
      else if (shape === 'cylinder') result = cylinder(r, height, unit);
      else if (shape === 'cone') result = cone(r, height, unit);
      else result = sphere(r, unit);
      return { result, error: '' };
    } catch (error) {
      return { result: null, error: error instanceof GeometryInputError ? error.message : 'Check the dimensions.' };
    }
  }, [shape, edge, l, b, h, r, height, unit]);

  const resetCamera = () => { setYaw(32); setElev(28); };

  return (
    <div className="lab">
      <div className="lab-head">
        <div>
          <h3>3D area and volume visualiser</h3>
          <p>Dimensions drive the model and every calculation. π is taken as 3.14.</p>
        </div>
        <div className="toggle-row" style={{ maxWidth: 330 }}>
          <button type="button" className={mode === 'solid' ? 'active' : ''} onClick={() => setMode('solid')}>Solid</button>
          <button type="button" className={mode === 'net' ? 'active' : ''} onClick={() => setMode('net')}>Net</button>
          <button type="button" className={mode === 'section' ? 'active' : ''} onClick={() => setMode('section')}>Cross-section</button>
        </div>
      </div>

      <div className="lab-body">
        <div className="lab-canvas">
          <svg viewBox="0 0 520 400" role="img" aria-label={`${shape} visualisation`}>
            {computed.result ? (
              mode === 'solid' ? (
                shape === 'cube' || shape === 'cuboid' ? (
                  <CuboidArt
                    l={shape === 'cube' ? edge : l}
                    b={shape === 'cube' ? edge : b}
                    h={shape === 'cube' ? edge : h}
                    unit={unit}
                    yaw={yaw}
                    elev={elev}
                  />
                ) : shape === 'cylinder' ? (
                  <CylinderArt r={r} h={height} unit={unit} elev={elev} />
                ) : shape === 'cone' ? (
                  <ConeArt r={r} h={height} unit={unit} elev={elev} />
                ) : (
                  <SphereArt r={r} unit={unit} />
                )
              ) : mode === 'net' ? (
                <NetArt result={computed.result} shape={shape} l={l} b={b} h={h} r={r} fold={fold} />
              ) : (
                <SectionArt shape={shape} r={shape === 'cube' ? edge : shape === 'cuboid' ? l : r} h={shape === 'cube' ? edge : shape === 'cuboid' ? h : height} t={cut} elev={elev} />
              )
            ) : (
              <text x="260" y="200" textAnchor="middle" fontSize="13" fill="var(--diagram-deep)">{computed.error}</text>
            )}
          </svg>
          <div className="row" style={{ marginTop: 8 }}>
            <Button size="sm" variant="ghost" onClick={resetCamera}><Icon name="reset" size={13} /> Reset camera</Button>
            <span className="tiny muted">Rotation {yaw}° · view angle {elev}°</span>
          </div>
        </div>

        <div className="lab-controls">
          <SelectField
            label="Solid"
            value={shape}
            onChange={(v) => setShape(v as ShapeId)}
            options={SHAPES.map((s) => ({ value: s.id, label: s.label }))}
          />
          <SelectField
            label="Unit"
            value={unit}
            onChange={(v) => setUnit(v as LinearUnit)}
            options={UNIT_OPTIONS.map((u) => ({ value: u, label: u }))}
          />

          {shape === 'cube' ? (
            <>
              <SliderField label="Edge a" value={edge} onChange={setEdge} min={1} max={20} display={`${edge} ${unit}`} />
              <NumberField label="Edge (exact)" value={edge} onChange={(v) => setEdge(Number(v) || 0)} min={1} max={20} unit={unit} />
            </>
          ) : null}

          {shape === 'cuboid' ? (
            <>
              <SliderField label="Length l" value={l} onChange={setL} min={1} max={20} display={`${l} ${unit}`} />
              <SliderField label="Breadth b" value={b} onChange={setB} min={1} max={20} display={`${b} ${unit}`} />
              <SliderField label="Height h" value={h} onChange={setH} min={1} max={20} display={`${h} ${unit}`} />
              <div className="field-inline">
                <NumberField label="l" value={l} onChange={(v) => setL(Number(v) || 0)} unit={unit} />
                <NumberField label="b" value={b} onChange={(v) => setB(Number(v) || 0)} unit={unit} />
              </div>
            </>
          ) : null}

          {shape === 'cylinder' || shape === 'cone' ? (
            <>
              <SliderField label="Radius r" value={r} onChange={setR} min={1} max={15} display={`${r} ${unit}`} />
              <SliderField label="Height h" value={height} onChange={setHeight} min={1} max={20} display={`${height} ${unit}`} />
              <div className="field-inline">
                <NumberField label="r" value={r} onChange={(v) => setR(Number(v) || 0)} unit={unit} />
                <NumberField label="h" value={height} onChange={(v) => setHeight(Number(v) || 0)} unit={unit} />
              </div>
            </>
          ) : null}

          {shape === 'sphere' ? (
            <>
              <SliderField label="Radius r" value={r} onChange={setR} min={1} max={14} display={`${r} ${unit}`} />
              <NumberField label="Radius (exact)" value={r} onChange={(v) => setR(Number(v) || 0)} unit={unit} />
            </>
          ) : null}

          <SliderField label="Rotation" value={yaw} onChange={setYaw} min={0} max={355} step={5} display={`${yaw}°`} />
          <SliderField label="View angle" value={elev} onChange={setElev} min={8} max={70} display={`${elev}°`} />
          {mode === 'net' ? (
            <SliderField label="Unfold net" value={fold} onChange={setFold} min={0} max={100} display={`${fold}%`} />
          ) : null}
          {mode === 'section' ? (
            <SliderField label="Cutting plane (height)" value={cut} onChange={setCut} min={5} max={95} display={`${cut}%`} />
          ) : null}

          {computed.result ? (
            <>
              <div className="divider-label">Results</div>
              <div className="lab-readout">
                <div className="readout-row"><span>{shape === 'sphere' ? 'Surface area' : 'Curved / lateral area'}</span><strong>{Number(computed.result.lsa.toFixed(2))} {unit}²</strong></div>
                <div className="readout-row"><span>Total surface area</span><strong>{Number(computed.result.tsa.toFixed(2))} {unit}²</strong></div>
                <div className="readout-row"><span>Volume</span><strong>{Number(computed.result.volume.toFixed(2))} {unit}³</strong></div>
                {computed.result.slant ? (
                  <div className="readout-row"><span>Slant height</span><strong>{Number(computed.result.slant.toFixed(2))} {unit}</strong></div>
                ) : null}
              </div>
              <div className="stack tight">
                {computed.result.formulas.map((formula) => (
                  <div key={formula.label} className="tiny">
                    <div className="muted">{formula.label}</div>
                    <Tex latex={`${formula.formula} = ${formula.substitution} = ${Number(formula.value.toFixed(2))}`} display />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <Callout tone="error">{computed.error}</Callout>
          )}
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--line)', padding: '12px 18px' }}>
        <div className="row between">
          <span className="tiny muted">
            Answers are approximate because π = 3.14. Surface area uses {unit}²; volume uses {unit}³.
          </span>
          <Badge tone="outline">{shape}</Badge>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- Definition ------------------------------- */

export const mensurationLesson: ModuleLesson = {
  focus,
  sections,
  Lab: MensurationLab,
};

export default mensurationLesson;
