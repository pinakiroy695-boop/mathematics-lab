import { useMemo, useState } from 'react';
import { LabFrame, Range, Choice, Readout, Steps, Note } from './kit';
import { Rng, hashSeed } from '../../../mathematics/random';

/* ------------------------------- Data handling ---------------------------- */

function parseData(raw: string): number[] {
  return raw
    .split(/[,;\s]+/)
    .map((v) => Number(v.trim()))
    .filter((v) => Number.isFinite(v));
}

function tallyMark(count: number): string {
  const fives = Math.floor(count / 5);
  const rest = count % 5;
  return `${'𝍫'.repeat(fives)}${'|'.repeat(rest)}`;
}

export function DataLab() {
  const [raw, setRaw] = useState('4, 7, 2, 7, 9, 4, 7, 5');
  const data = parseData(raw);
  const sorted = [...data].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = n ? data.reduce((s, v) => s + v, 0) / n : 0;
  const median = n === 0 ? 0 : n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const frequencies = useMemo(() => {
    const map = new Map<number, number>();
    sorted.forEach((v) => map.set(v, (map.get(v) ?? 0) + 1));
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [sorted]);
  const maxFreq = Math.max(1, ...frequencies.map(([, f]) => f));
  const modes = frequencies.filter(([, f]) => f === maxFreq && f > 1).map(([v]) => v);
  const modeText = modes.length === 0 ? 'no mode (every value occurs once)' : modes.length === 1 ? String(modes[0]) : `multiple modes: ${modes.join(', ')}`;

  return (
    <LabFrame
      title="Data explorer"
      note="Type your own data. The table, chart and averages all recalculate together."
      controls={
        <>
          <label className="c7-field">
            <span>Data set</span>
            <input value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="4, 7, 2, 7, 9" />
          </label>
          <Readout label="Number of observations" value={String(n)} />
          <Readout label="Mean" value={n ? mean.toFixed(2) : '—'} hint={n ? `${data.reduce((s, v) => s + v, 0)} ÷ ${n}` : 'Add some data'} />
          <Readout label="Median" value={n ? String(median) : '—'} hint={n ? 'Sorted data first' : undefined} />
          <Readout label="Mode" value={modeText} />
          <Readout label="Range" value={n ? String(Math.max(...data) - Math.min(...data)) : '—'} />
        </>
      }
    >
      <div className="c7-chip-row" style={{ marginBottom: 10 }}>
        {sorted.map((v, i) => (
          <span key={`${v}-${i}`}>{v}</span>
        ))}
      </div>
      <table className="c7-table" style={{ marginBottom: 12 }}>
        <caption>Frequency table</caption>
        <thead><tr><th scope="col">Value</th><th scope="col">Tally</th><th scope="col">Frequency</th></tr></thead>
        <tbody>
          {frequencies.length === 0 ? (
            <tr><td colSpan={3}>No data yet.</td></tr>
          ) : (
            frequencies.map(([value, freq]) => (
              <tr key={value}><td>{value}</td><td>{tallyMark(freq)}</td><td>{freq}</td></tr>
            ))
          )}
        </tbody>
      </table>
      <svg viewBox="0 0 340 200" role="img" aria-label="Bar chart of the data frequencies">
        <line x1={30} y1={170} x2={330} y2={170} stroke="var(--line-strong)" />
        <line x1={30} y1={10} x2={30} y2={170} stroke="var(--line-strong)" />
        {frequencies.map(([value, freq], i) => {
          const barWidth = Math.min(34, 280 / Math.max(1, frequencies.length) - 6);
          const x = 40 + i * (290 / Math.max(1, frequencies.length));
          const height = (freq / maxFreq) * 140;
          return (
            <g key={value}>
              <rect x={x} y={170 - height} width={barWidth} height={height} fill="var(--accent)" opacity={0.75} rx={2} />
              <text x={x + barWidth / 2} y={184} fontSize={10} textAnchor="middle" fill="var(--ink-2)">{value}</text>
              <text x={x + barWidth / 2} y={164 - height} fontSize={10} textAnchor="middle" fill="var(--ink-2)">{freq}</text>
            </g>
          );
        })}
      </svg>
      <Steps>
        <div>Ordered data: {sorted.join(', ') || '—'}.</div>
        <div>Mean = sum ÷ count = {n ? `${data.reduce((s, v) => s + v, 0)} ÷ ${n} = ${mean.toFixed(2)}` : 'undefined'}.</div>
        <div>
          Median: {n === 0 ? 'no data' : n % 2 ? `the middle of ${n} values is ${median}.` : `the mean of the two middle values is (${sorted[n / 2 - 1]} + ${sorted[n / 2]}) ÷ 2 = ${median}.`}
        </div>
        <div>Mode: the most frequent value(s) — {modeText}.</div>
      </Steps>
    </LabFrame>
  );
}

/* -------------------------------- Probability ----------------------------- */

type Experiment = 'coin' | 'dice' | 'spinner';

const SPINNER = ['Red', 'Blue', 'Green', 'Yellow'];

export function ProbabilityLab() {
  const [experiment, setExperiment] = useState<Experiment>('dice');
  const [trials, setTrials] = useState(60);
  const [results, setResults] = useState<Record<string, number>>({});
  const [seed, setSeed] = useState(1);

  const outcomes = experiment === 'coin' ? ['Heads', 'Tails'] : experiment === 'dice' ? ['1', '2', '3', '4', '5', '6'] : SPINNER;
  const total = Object.values(results).reduce((s, v) => s + v, 0);

  const run = () => {
    const rng = new Rng(hashSeed(`${experiment}-${seed}-${trials}`));
    const next: Record<string, number> = {};
    outcomes.forEach((o) => { next[o] = 0; });
    for (let i = 0; i < Math.max(1, Math.min(2000, trials)); i++) {
      const outcome = experiment === 'coin' ? (rng.bool() ? 'Tails' : 'Heads') : experiment === 'dice' ? String(rng.int(1, 6)) : SPINNER[rng.int(0, 3)];
      next[outcome] += 1;
    }
    setResults(next);
    setSeed((s) => s + 1);
  };

  const theoretical = experiment === 'coin' ? 1 / 2 : experiment === 'dice' ? 1 / 6 : 1 / 4;
  const maxCount = Math.max(1, ...Object.values(results));

  return (
    <LabFrame
      title="Probability simulator"
      note="Run the experiment and compare the observed relative frequency with the theoretical probability."
      controls={
        <>
          <Choice
            label="Experiment"
            value={experiment}
            onChange={(v) => { setExperiment(v); setResults({}); }}
            options={[
              { value: 'coin', label: 'Coin toss' },
              { value: 'dice', label: 'Dice roll' },
              { value: 'spinner', label: 'Spinner' },
            ]}
          />
          <Range label="Trials" value={trials} min={10} max={500} step={10} onChange={setTrials} />
          <button type="button" onClick={run}>Run experiment</button>
          <Readout label="Trials so far" value={String(total)} />
          <Readout label="Theoretical probability" value={theoretical.toFixed(3)} hint={`P(each outcome) = 1 ÷ ${outcomes.length}`} />
          <Readout label="Experimental" value={total ? outcomes.map((o) => `${o}: ${((results[o] ?? 0) / total).toFixed(3)}`).join(' · ') : 'run to collect data'} />
        </>
      }
    >
      <svg viewBox="0 0 340 220" role="img" aria-label="Bar chart of experimental frequencies">
        <line x1={30} y1={180} x2={330} y2={180} stroke="var(--line-strong)" />
        <line x1={30} y1={10} x2={30} y2={180} stroke="var(--line-strong)" />
        {outcomes.map((o, i) => {
          const barWidth = Math.min(40, 280 / outcomes.length - 6);
          const x = 42 + i * (290 / outcomes.length);
          const count = results[o] ?? 0;
          const height = (count / maxCount) * 150;
          return (
            <g key={o}>
              <rect x={x} y={180 - height} width={barWidth} height={height} fill="var(--accent)" opacity={0.75} rx={2} />
              <text x={x + barWidth / 2} y={194} fontSize={10} textAnchor="middle" fill="var(--ink-2)">{o}</text>
              <text x={x + barWidth / 2} y={174 - height} fontSize={10} textAnchor="middle" fill="var(--ink-2)">{count}</text>
            </g>
          );
        })}
        <text x={30} y={214} fontSize={10} fill="var(--ink-2)">
          {total ? `${total} trials — frequencies, not guarantees` : 'No trials yet.'}
        </text>
      </svg>
      <Steps>
        <div>Sample space: {outcomes.join(', ')} ({outcomes.length} equally likely outcomes).</div>
        <div>Theoretical probability of each outcome = 1 ÷ {outcomes.length} = {theoretical.toFixed(3)}.</div>
        <div>
          {total
            ? `Experimental probabilities after ${total} trials: ${outcomes.map((o) => `${o} ${(((results[o] ?? 0) / total) * 100).toFixed(1)}%`).join(', ')}.`
            : 'Run the experiment to generate experimental frequencies.'}
        </div>
        <div>Relative frequency approaches the theoretical value as the number of trials grows, but short runs can differ a lot.</div>
      </Steps>
      <Note>Probability is between 0 and 1. A probability of 0 is impossible; 1 is certain.</Note>
    </LabFrame>
  );
}
