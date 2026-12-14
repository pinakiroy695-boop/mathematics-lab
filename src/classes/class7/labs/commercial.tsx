import { useEffect, useMemo, useState } from 'react';
import { LabFrame, Range, NumberBox, Choice, Readout, Steps, Note } from './kit';
import { frac, gcd, fractionToString } from '../../../mathematics/fractions';

const money = (n: number) => `₹${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const num = (n: number) => Number(n.toFixed(2)).toLocaleString();

/* --------------------------------- Ratio --------------------------------- */

export function RatioLab() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [scale, setScale] = useState(2);
  const [total, setTotal] = useState(500);
  const g = gcd(a, b);
  const ra = a / g;
  const rb = b / g;
  const parts = a + b;
  const unit = total / parts;

  return (
    <LabFrame
      title="Ratio mixer"
      note="A ratio compares parts, not amounts. Scaling both terms by the same number keeps the comparison."
      controls={
        <>
          <Range label="First term" value={a} min={1} max={9} onChange={setA} />
          <Range label="Second term" value={b} min={1} max={9} onChange={setB} />
          <Range label="Scale factor" value={scale} min={1} max={6} onChange={setScale} />
          <NumberBox label="Total to share" value={total} onChange={setTotal} min={0} step={10} />
          <Readout label="Simplified ratio" value={`${a} : ${b} = ${ra} : ${rb}`} hint={`Divide both terms by ${g}.`} />
          <Readout label="Scaling" value={`${ra} : ${rb} = ${ra * scale} : ${rb * scale}`} hint="Equivalent ratios." />
          <Readout label="Sharing" value={`${parts} parts, one part = ${money(unit)}`} hint={`Shares: ${money(unit * a)} and ${money(unit * b)}`} />
        </>
      }
    >
      <svg viewBox="0 0 380 200" role="img" aria-label={`Ratio ${a} to ${b} shown as blocks`}>
        <text x={0} y={14} fontSize={11} fill="var(--ink-2)">Ratio {a} : {b} (scaled ×{scale})</text>
        {Array.from({ length: a * scale }, (_, i) => (
          <rect key={`a${i}`} x={i * (340 / (a * scale))} y={26} width={340 / (a * scale) - 2} height={54} rx={3} fill="var(--vis-blue)" opacity={0.8} />
        ))}
        {Array.from({ length: b * scale }, (_, i) => (
          <rect key={`b${i}`} x={i * (340 / (b * scale))} y={90} width={340 / (b * scale) - 2} height={54} rx={3} fill="var(--vis-orange)" opacity={0.8} />
        ))}
        <text x={0} y={172} fontSize={11} fill="var(--ink-2)">
          {a * scale} blue to {b * scale} orange — the same comparison as {a} : {b}.
        </text>
      </svg>
      <Steps>
        <div>Total parts = {a} + {b} = {parts}.</div>
        <div>One part = {money(total)} ÷ {parts} = {money(unit)}.</div>
        <div>First share = {a} × {money(unit)} = {money(unit * a)}.</div>
        <div>Second share = {b} × {money(unit)} = {money(unit * b)}.</div>
        <div>Check: {money(unit * a)} + {money(unit * b)} = {money(total)}.</div>
      </Steps>
    </LabFrame>
  );
}

/* ------------------------------ Unitary method ---------------------------- */

export function UnitaryLab() {
  const [units, setUnits] = useState(5);
  const [cost, setCost] = useState(100);
  const [wanted, setWanted] = useState(8);
  const [mode, setMode] = useState<'direct' | 'inverse'>('direct');

  const unitCost = cost / units;
  const answer = unitCost * wanted;
  const inverseDays = (units * cost) / Math.max(1, wanted);

  return (
    <LabFrame
      title="One unit at a time"
      note="Find the value of a single unit first, then multiply. Inverse variation divides instead of multiplying."
      controls={
        <>
          <Choice
            label="Variation"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'direct', label: 'Direct proportion' },
              { value: 'inverse', label: 'Inverse proportion' },
            ]}
          />
          {mode === 'direct' ? (
            <>
              <NumberBox label="Number of units" value={units} onChange={(v) => setUnits(Math.max(1, Math.round(v)))} min={1} max={100} />
              <NumberBox label="Total cost (₹)" value={cost} onChange={(v) => setCost(Math.max(0, v))} min={0} step={5} />
              <NumberBox label="Units wanted" value={wanted} onChange={(v) => setWanted(Math.max(1, Math.round(v)))} min={1} max={100} />
              <Readout label="Cost of one unit" value={money(unitCost)} />
              <Readout label={`Cost of ${wanted}`} value={money(answer)} hint={`${money(unitCost)} × ${wanted}`} />
            </>
          ) : (
            <>
              <NumberBox label="Workers available" value={units} onChange={(v) => setUnits(Math.max(1, Math.round(v)))} min={1} max={50} />
              <NumberBox label="Days they need" value={cost} onChange={(v) => setCost(Math.max(1, v))} min={1} step={1} />
              <NumberBox label="Workers instead" value={wanted} onChange={(v) => setWanted(Math.max(1, Math.round(v)))} min={1} max={50} />
              <Readout label="Total work" value={`${units} × ${cost} = ${units * cost} worker-days`} />
              <Readout label="Days needed" value={`${num(inverseDays)} days`} hint="More workers means fewer days." />
            </>
          )}
        </>
      }
    >
      {mode === 'direct' ? (
        <svg viewBox="0 0 380 210" role="img" aria-label="Unit bars showing cost per unit">
          {Array.from({ length: Math.min(units, 20) }, (_, i) => (
            <rect key={i} x={10 + i * (350 / Math.min(units, 20))} y={30} width={350 / Math.min(units, 20) - 3} height={48} rx={3} fill="var(--vis-blue)" opacity={0.75} />
          ))}
          <text x={10} y={22} fontSize={11} fill="var(--ink-2)">{units} units cost {money(cost)}</text>
          <rect x={10} y={110} width={350} height={34} rx={4} fill="var(--accent-wash)" stroke="var(--accent)" />
          <text x={18} y={132} fontSize={11} fill="var(--accent-deep)">One unit = {money(unitCost)}</text>
          <text x={10} y={178} fontSize={11} fill="var(--ink-2)">{wanted} units = {wanted} × {money(unitCost)} = {money(answer)}</text>
        </svg>
      ) : (
        <table className="c7-table">
          <caption>Inverse proportion: work stays fixed</caption>
          <thead><tr><th>Workers</th><th>Days</th><th>Worker-days</th></tr></thead>
          <tbody>
            <tr><td>{units}</td><td>{num(cost)}</td><td>{num(units * cost)}</td></tr>
            <tr><td>{wanted}</td><td>{num(inverseDays)}</td><td>{num(wanted * inverseDays)}</td></tr>
          </tbody>
        </table>
      )}
      <Steps>
        {mode === 'direct' ? (
          <>
            <div>Cost of 1 unit = {money(cost)} ÷ {units} = {money(unitCost)}.</div>
            <div>Cost of {wanted} units = {money(unitCost)} × {wanted} = {money(answer)}.</div>
          </>
        ) : (
          <>
            <div>Fixed work = {units} × {num(cost)} = {num(units * cost)} worker-days.</div>
            <div>Days with {wanted} workers = {num(units * cost)} ÷ {wanted} = {num(inverseDays)} days.</div>
          </>
        )}
      </Steps>
    </LabFrame>
  );
}

/* -------------------------------- Percentage ------------------------------ */

export function PercentageLab() {
  const [percent, setPercent] = useState(25);
  const [total, setTotal] = useState(240);
  const filled = Math.round(percent);
  const value = (percent / 100) * total;
  const f = frac(percent, 100);

  return (
    <LabFrame
      title="Percentage grid"
      note="A 10 × 10 grid is one whole. Each square is one hundredth, so each square is 1%."
      controls={
        <>
          <Range label="Percentage" value={percent} min={0} max={100} onChange={setPercent} suffix="%" />
          <NumberBox label="Of what number?" value={total} onChange={setTotal} min={0} step={10} />
          <Readout label="As a fraction" value={`${percent}% = ${fractionToString(f)}`} />
          <Readout label="As a decimal" value={String(percent / 100)} />
          <Readout label="Calculation" value={`${fractionToString(f)} × ${total} = ${num(value)}`} />
        </>
      }
    >
      <svg viewBox="0 0 360 340" role="img" aria-label={`Grid with ${filled} percent shaded`}>
        {Array.from({ length: 100 }, (_, i) => {
          const col = i % 10;
          const row = Math.floor(i / 10);
          return (
            <rect
              key={i}
              x={10 + col * 33}
              y={10 + row * 33}
              width={31}
              height={31}
              rx={2}
              fill={i < filled ? 'var(--accent)' : 'var(--surface-2)'}
              stroke="var(--line-strong)"
              strokeWidth={0.6}
              opacity={i < filled ? 0.82 : 1}
            />
          );
        })}
        <text x={10} y={336} fontSize={11} fill="var(--ink-2)">
          {filled}% = {filled}/100 = {value.toFixed(2)} out of {total}
        </text>
      </svg>
      <Steps>
        <div>{percent}% means {percent} out of 100, written {fractionToString(f)} in lowest terms.</div>
        <div>{percent}% of {total} = ({percent} ÷ 100) × {total} = {num(value)}.</div>
      </Steps>
    </LabFrame>
  );
}

/* --------------------------- Profit, loss, discount ----------------------- */

export function ShopLab() {
  const [cp, setCp] = useState(400);
  const [mp, setMp] = useState(600);
  const [discount, setDiscount] = useState(20);
  const sp = mp * (1 - discount / 100);
  const profit = sp - cp;
  const profitPercent = cp === 0 ? 0 : (profit / cp) * 100;
  const discountAmount = mp - sp;

  return (
    <LabFrame
      title="Shop simulator"
      note="Discount is a percentage of the marked price. Profit or loss is compared with the cost price."
      controls={
        <>
          <NumberBox label="Cost price (₹)" value={cp} onChange={(v) => setCp(Math.max(1, v))} min={1} step={10} />
          <NumberBox label="Marked price (₹)" value={mp} onChange={(v) => setMp(Math.max(1, v))} min={1} step={10} />
          <Range label="Discount" value={discount} min={0} max={80} onChange={setDiscount} suffix="%" />
          <Readout label="Selling price" value={money(sp)} hint={`${money(mp)} − ${money(discountAmount)} discount`} />
          <Readout
            label={profit >= 0 ? 'Profit' : 'Loss'}
            value={`${money(Math.abs(profit))} (${Math.abs(profitPercent).toFixed(1)}%)`}
            hint={profit >= 0 ? 'Profit % = profit ÷ CP × 100' : 'Loss % = loss ÷ CP × 100'}
          />
        </>
      }
    >
      <table className="c7-table">
        <caption>Transaction summary</caption>
        <tbody>
          <tr><th scope="row">Cost price</th><td>{money(cp)}</td></tr>
          <tr><th scope="row">Marked price</th><td>{money(mp)}</td></tr>
          <tr><th scope="row">Discount ({discount}% of MP)</th><td>{money(discountAmount)}</td></tr>
          <tr><th scope="row">Selling price</th><td>{money(sp)}</td></tr>
          <tr><th scope="row">{profit >= 0 ? 'Profit' : 'Loss'}</th><td>{money(Math.abs(profit))}</td></tr>
        </tbody>
      </table>
      <Steps>
        <div>Discount = {discount}% of {money(mp)} = {money(discountAmount)}.</div>
        <div>Selling price = {money(mp)} − {money(discountAmount)} = {money(sp)}.</div>
        <div>
          {profit >= 0 ? 'Profit' : 'Loss'} = |{money(sp)} − {money(cp)}| = {money(Math.abs(profit))}, measured against the cost price.
        </div>
        <div>
          Percentage = ({money(Math.abs(profit))} ÷ {money(cp)}) × 100 = {Math.abs(profitPercent).toFixed(2)}%.
        </div>
      </Steps>
    </LabFrame>
  );
}

/* ------------------------------ Simple interest --------------------------- */

export function InterestLab() {
  const [principal, setPrincipal] = useState(8000);
  const [rate, setRate] = useState(7.5);
  const [years, setYears] = useState(3);
  const si = (principal * rate * years) / 100;

  const rows = useMemo(
    () =>
      Array.from({ length: Math.max(0, Math.min(10, Math.round(years))) }, (_, i) => {
        const year = i + 1;
        const interest = (principal * rate) / 100;
        return { year, interest, closing: principal + interest };
      }),
    [principal, rate, years],
  );

  return (
    <LabFrame
      title="Interest growth"
      note="Simple interest is always calculated on the original principal, never on last year's amount."
      controls={
        <>
          <NumberBox label="Principal P (₹)" value={principal} onChange={(v) => setPrincipal(Math.max(0, v))} min={0} step={100} />
          <Range label="Rate R" value={rate} min={0} max={20} step={0.5} onChange={setRate} suffix="%" />
          <Range label="Time T" value={years} min={0} max={10} onChange={setYears} suffix=" years" />
          <Readout label="Interest" value={money(si)} />
          <Readout label="Amount" value={money(principal + si)} hint="A = P + SI" />
        </>
      }
    >
      <div className="c7-big" style={{ marginBottom: 10 }}>
        SI = (P × R × T) / 100 = ({principal.toLocaleString()} × {rate} × {years}) / 100 = {money(si)}
      </div>
      <table className="c7-table">
        <caption>Year by year — the principal never changes</caption>
        <thead>
          <tr><th scope="col">Year</th><th scope="col">Principal used</th><th scope="col">Interest</th><th scope="col">Balance</th></tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={4}>Choose at least one year.</td></tr>
          ) : (
            rows.map((row) => (
              <tr key={row.year}>
                <td>{row.year}</td>
                <td>{money(principal)}</td>
                <td>{money(row.interest)}</td>
                <td>{money(row.closing)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <Note>
        Amount after {years} year{years === 1 ? '' : 's'} = {money(principal)} + {money(si)} = {money(principal + si)}.
      </Note>
    </LabFrame>
  );
}

/* -------------------------- Speed, distance, time ------------------------- */

export function JourneyLab() {
  const [speed, setSpeed] = useState(40);
  const [hours, setHours] = useState(2);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setElapsed((e) => {
        if (e >= hours) {
          setPlaying(false);
          return hours;
        }
        return Math.min(hours, Number((e + 0.05).toFixed(2)));
      });
    }, 60);
    return () => window.clearInterval(timer);
  }, [playing, hours]);

  const distance = speed * hours;
  const covered = speed * elapsed;
  const ratio = hours === 0 ? 0 : elapsed / hours;
  const width = 380;
  const startX = 24;
  const endX = width - 24;

  return (
    <LabFrame
      title="Journey simulator"
      note="The dot moves at the speed you set. The graph below plots distance against time; a straight line means constant speed."
      controls={
        <>
          <Range label="Speed" value={speed} min={5} max={120} step={5} onChange={setSpeed} suffix=" km/h" />
          <Range label="Time" value={hours} min={0.5} max={10} step={0.5} onChange={(v) => { setHours(v); setElapsed(0); setPlaying(false); }} suffix=" h" />
          <div className="c7-choice-row" style={{ marginBottom: 10 }}>
            <button type="button" onClick={() => { setElapsed(0); setPlaying(true); }}>Play</button>
            <button type="button" onClick={() => setPlaying(false)}>Pause</button>
            <button type="button" onClick={() => { setElapsed(0); setPlaying(false); }}>Reset</button>
          </div>
          <Readout label="Distance" value={`${num(distance)} km`} hint="D = S × T" />
          <Readout label="Covered so far" value={`${num(covered)} km`} hint={`After ${elapsed.toFixed(2)} h`} />
          <Readout label="In m/s" value={`${num((speed * 5) / 18)} m/s`} hint="km/h × 5/18 = m/s" />
        </>
      }
    >
      <svg viewBox={`0 0 ${width} 150`} role="img" aria-label={`A dot travelling ${distance} kilometres`}>
        <line x1={startX} y1={64} x2={endX} y2={64} stroke="var(--line-strong)" strokeWidth={3} />
        {Array.from({ length: 11 }, (_, i) => (
          <line key={i} x1={startX + (i * (endX - startX)) / 10} y1={58} x2={startX + (i * (endX - startX)) / 10} y2={70} stroke="var(--line-strong)" />
        ))}
        <circle cx={startX + ratio * (endX - startX)} cy={64} r={8} fill="var(--accent)" />
        <text x={startX} y={44} fontSize={11} fill="var(--ink-2)">0 km</text>
        <text x={endX} y={44} fontSize={11} fill="var(--ink-2)" textAnchor="end">{num(distance)} km</text>
        <text x={startX + ratio * (endX - startX)} y={94} fontSize={11} textAnchor="middle" fill="var(--accent-deep)">
          {num(covered)} km
        </text>
        <text x={startX} y={136} fontSize={11} fill="var(--ink-2)">
          {speed} km/h for {hours} h — dot at {Math.round(ratio * 100)}% of the journey.
        </text>
      </svg>

      <svg viewBox="0 0 340 180" role="img" aria-label="Distance-time graph" style={{ marginTop: 12 }}>
        <line x1={36} y1={150} x2={330} y2={150} stroke="var(--line-strong)" />
        <line x1={36} y1={10} x2={36} y2={150} stroke="var(--line-strong)" />
        <text x={36} y={168} fontSize={10} fill="var(--ink-2)">time (h)</text>
        <text x={6} y={16} fontSize={10} fill="var(--ink-2)">distance</text>
        <line x1={36} y1={150} x2={36 + 280} y2={150 - 130} stroke="var(--accent)" strokeWidth={2} />
        <line x1={36 + 280 * ratio} y1={150} x2={36 + 280 * ratio} y2={150 - 130 * ratio} stroke="var(--vis-orange)" strokeDasharray="3 3" />
        <circle cx={36 + 280 * ratio} cy={150 - 130 * ratio} r={4} fill="var(--vis-orange)" />
        <text x={290} y={140} fontSize={10} fill="var(--ink-2)">{distance} km</text>
      </svg>
    </LabFrame>
  );
}
