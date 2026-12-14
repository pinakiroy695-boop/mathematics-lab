import { useState } from 'react';
import { LabFrame, Range, Choice, Readout, Steps, Note } from './kit';

/* -------------------------------- Perimeter ------------------------------- */

type PerimeterShape = 'square' | 'rectangle' | 'triangle' | 'pentagon';

export function PerimeterLab() {
  const [shape, setShape] = useState<PerimeterShape>('rectangle');
  const [a, setA] = useState(6);
  const [b, setB] = useState(4);
  const [c, setC] = useState(5);

  const perimeter =
    shape === 'square' ? 4 * a : shape === 'rectangle' ? 2 * (a + b) : shape === 'triangle' ? a + b + c : 5 * a;
  const validTriangle = a + b > c && b + c > a && c + a > b;

  return (
    <LabFrame
      title="Perimeter explorer"
      note="Perimeter is the distance around the outside. Change a side and the boundary length updates immediately."
      controls={
        <>
          <Choice
            label="Shape"
            value={shape}
            onChange={setShape}
            options={[
              { value: 'square', label: 'Square' },
              { value: 'rectangle', label: 'Rectangle' },
              { value: 'triangle', label: 'Triangle' },
              { value: 'pentagon', label: 'Regular pentagon' },
            ]}
          />
          <Range label={shape === 'square' || shape === 'pentagon' ? 'Side' : 'Side a'} value={a} min={1} max={12} onChange={setA} suffix=" cm" />
          {shape === 'rectangle' || shape === 'triangle' ? <Range label="Side b" value={b} min={1} max={12} onChange={setB} suffix=" cm" /> : null}
          {shape === 'triangle' ? <Range label="Side c" value={c} min={1} max={12} onChange={setC} suffix=" cm" /> : null}
          <Readout label="Perimeter" value={`${perimeter.toFixed(1)} cm`} />
          <Readout label="Formula" value={shape === 'square' ? '4a' : shape === 'rectangle' ? '2(l + b)' : shape === 'triangle' ? 'a + b + c' : '5a'} />
          {shape === 'triangle' && !validTriangle ? <span className="c7-verdict no">These sides cannot form a triangle</span> : null}
        </>
      }
    >
      {shape === 'square' ? (
        <svg viewBox="0 0 300 240" role="img" aria-label="Square with perimeter highlighted">
          <rect x={60} y={40} width={160} height={160} fill="rgba(128,128,128,0.10)" stroke="var(--accent)" strokeWidth={4} />
          <text x={140} y={130} textAnchor="middle" fontSize={12} fill="var(--ink-2)">{a} cm</text>
        </svg>
      ) : shape === 'rectangle' ? (
        <svg viewBox="0 0 320 240" role="img" aria-label="Rectangle with perimeter highlighted">
          <rect x={40} y={50} width={240} height={130} fill="rgba(128,128,128,0.10)" stroke="var(--accent)" strokeWidth={4} />
          <text x={160} y={125} textAnchor="middle" fontSize={12} fill="var(--ink-2)">{a} cm</text>
          <text x={160} y={44} textAnchor="middle" fontSize={12} fill="var(--ink-2)">{b} cm</text>
        </svg>
      ) : shape === 'triangle' ? (
        <svg viewBox="0 0 320 240" role="img" aria-label="Triangle with perimeter highlighted">
          <polygon points="50,200 270,200 120,50" fill="rgba(128,128,128,0.10)" stroke="var(--accent)" strokeWidth={4} />
          <text x={160} y={218} textAnchor="middle" fontSize={11} fill="var(--ink-2)">a = {a}</text>
          <text x={80} y={120} fontSize={11} fill="var(--ink-2)">b = {b}</text>
          <text x={200} y={115} fontSize={11} fill="var(--ink-2)">c = {c}</text>
        </svg>
      ) : (
        <svg viewBox="0 0 300 240" role="img" aria-label="Regular pentagon with perimeter highlighted">
          <polygon
            points={Array.from({ length: 5 }, (_, i) => {
              const ang = (-90 + i * 72) * (Math.PI / 180);
              return `${150 + 80 * Math.cos(ang)},${110 + 80 * Math.sin(ang)}`;
            }).join(' ')}
            fill="rgba(128,128,128,0.10)"
            stroke="var(--accent)"
            strokeWidth={4}
          />
        </svg>
      )}
      <Steps>
        <div>{shape === 'square' ? 'All four sides are equal: 4 × ' + a + ' = ' + perimeter + ' cm.' : null}</div>
        <div>{shape === 'rectangle' ? `Two lengths and two widths: 2(${a} + ${b}) = ${perimeter} cm.` : null}</div>
        <div>{shape === 'triangle' ? `${a} + ${b} + ${c} = ${perimeter} cm.` : null}</div>
        <div>{shape === 'pentagon' ? `Five equal sides: 5 × ${a} = ${perimeter} cm.` : null}</div>
      </Steps>
    </LabFrame>
  );
}

/* ---------------------------------- Area ---------------------------------- */

type AreaShape = 'rectangle' | 'triangle' | 'parallelogram' | 'circle';

export function AreaLab() {
  const [shape, setShape] = useState<AreaShape>('rectangle');
  const [b, setB] = useState(6);
  const [h, setH] = useState(4);
  const [r, setR] = useState(5);
  const area = shape === 'rectangle' ? b * h : shape === 'triangle' ? 0.5 * b * h : shape === 'parallelogram' ? b * h : Math.PI * r * r;
  const formula = shape === 'rectangle' ? 'l × b' : shape === 'triangle' ? '½ × b × h' : shape === 'parallelogram' ? 'b × h' : 'πr²';

  return (
    <LabFrame
      title="Area studio"
      note="Count the square units inside the figure. The formula is a shortcut for that count."
      controls={
        <>
          <Choice
            label="Shape"
            value={shape}
            onChange={setShape}
            options={[
              { value: 'rectangle', label: 'Rectangle' },
              { value: 'triangle', label: 'Triangle' },
              { value: 'parallelogram', label: 'Parallelogram' },
              { value: 'circle', label: 'Circle' },
            ]}
          />
          {shape === 'circle' ? (
            <Range label="Radius" value={r} min={1} max={10} onChange={setR} suffix=" cm" />
          ) : (
            <>
              <Range label="Base" value={b} min={1} max={12} onChange={setB} suffix=" cm" />
              <Range label={shape === 'rectangle' ? 'Length (b)' : 'Perpendicular height'} value={h} min={1} max={10} onChange={setH} suffix=" cm" />
            </>
          )}
          <Readout label="Area" value={`${area.toFixed(2)} cm²`} />
          <Readout label="Formula" value={formula} />
          <Readout label="In millimetres" value={`${(area * 100).toFixed(1)} mm²`} hint="1 cm² = 100 mm²" />
          <Readout label="In square metres" value={`${(area / 10000).toFixed(5)} m²`} hint="1 m² = 10 000 cm²" />
        </>
      }
    >
      <svg viewBox="0 0 340 260" role="img" aria-label={`${shape} with area ${area.toFixed(2)} square centimetres`}>
        <defs>
          <pattern id="c7-area-grid" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M 16 0 L 0 0 0 16" fill="none" stroke="var(--line)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x={20} y={30} width={300} height={200} fill="url(#c7-area-grid)" />
        {shape === 'rectangle' ? (
          <rect x={40} y={60} width={b * 22} height={h * 22} fill="rgba(128,128,128,0.18)" stroke="var(--accent)" strokeWidth={2} />
        ) : shape === 'triangle' ? (
          <polygon points={`${40},${60 + h * 22} ${40 + b * 22},${60 + h * 22} ${40},${60}`} fill="rgba(128,128,128,0.18)" stroke="var(--accent)" strokeWidth={2} />
        ) : shape === 'parallelogram' ? (
          <polygon points={`${40},${60 + h * 22} ${40 + b * 22},${60 + h * 22} ${40 + b * 22 + 30},${60} ${70},${60}`} fill="rgba(128,128,128,0.18)" stroke="var(--accent)" strokeWidth={2} />
        ) : (
          <circle cx={170} cy={130} r={r * 14} fill="rgba(128,128,128,0.18)" stroke="var(--accent)" strokeWidth={2} />
        )}
      </svg>
      <Steps>
        <div>{shape === 'circle' ? `Area = π × ${r}² = ${area.toFixed(2)} cm².` : `Area = ${formula} = ${area.toFixed(2)} cm².`}</div>
        <div>{shape === 'triangle' ? 'A triangle is half of the rectangle with the same base and height.' : shape === 'parallelogram' ? 'A parallelogram can be rearranged into a rectangle with the same base and height.' : shape === 'circle' ? 'The radius must be squared before multiplying by π.' : 'Multiply the two perpendicular dimensions.'}</div>
      </Steps>
      <Note>Area is measured in square units. A length is not an area.</Note>
    </LabFrame>
  );
}

/* --------------------------- Volume and surface --------------------------- */

export function SolidMeasureLab() {
  const [l, setL] = useState(4);
  const [b, setB] = useState(3);
  const [h, setH] = useState(2);
  const volume = l * b * h;
  const tsa = 2 * (l * b + b * h + h * l);

  return (
    <LabFrame
      title="Volume and surface area"
      note="Volume counts cubic units inside; surface area adds the areas of all six faces."
      controls={
        <>
          <Range label="Length" value={l} min={1} max={8} onChange={setL} suffix=" cm" />
          <Range label="Breadth" value={b} min={1} max={8} onChange={setB} suffix=" cm" />
          <Range label="Height" value={h} min={1} max={8} onChange={setH} suffix=" cm" />
          <Readout label="Volume" value={`${volume} cm³`} hint="V = lbh" />
          <Readout label="Total surface area" value={`${tsa} cm²`} hint="TSA = 2(lb + bh + hl)" />
          <Readout label="Lateral surface area" value={`${2 * h * (l + b)} cm²`} hint="LSA = 2h(l + b)" />
        </>
      }
    >
      <svg viewBox="0 0 320 240" role="img" aria-label="Cuboid with dimensions">
        <polygon points="40,180 200,180 200,80 40,80" fill="rgba(128,128,128,0.14)" stroke="var(--accent)" />
        <polygon points="40,180 80,150 240,150 200,180" fill="rgba(128,128,128,0.22)" stroke="var(--accent)" />
        <polygon points="200,180 240,150 240,50 200,80" fill="rgba(128,128,128,0.10)" stroke="var(--accent)" />
        <text x={120} y={200} fontSize={11} textAnchor="middle" fill="var(--ink-2)">l = {l}</text>
        <text x={30} y={135} fontSize={11} fill="var(--ink-2)">h = {h}</text>
        <text x={250} y={115} fontSize={11} fill="var(--ink-2)">b = {b}</text>
      </svg>
      <Steps>
        <div>V = {l} × {b} × {h} = {volume} cm³.</div>
        <div>Faces: two {l}×{b}, two {b}×{h}, two {h}×{l}.</div>
        <div>TSA = 2({l}×{b} + {b}×{h} + {h}×{l}) = {tsa} cm².</div>
      </Steps>
    </LabFrame>
  );
}
