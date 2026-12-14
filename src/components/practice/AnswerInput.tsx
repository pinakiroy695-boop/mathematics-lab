import { useMemo, useRef } from 'react';
import { AnswerResult, AnswerValue, Question } from '../../types';
import { MathText } from '../shared/MathText';
import { Icon } from '../ui';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export interface AnswerInputProps {
  question: Question;
  value: AnswerValue | null;
  onChange: (value: AnswerValue) => void;
  /** Submit the current answer (used by Enter on choice controls). */
  onSubmitRequest: (value?: AnswerValue) => void;
  disabled?: boolean;
  result?: AnswerResult | null;
  /** Prefix for input ids so two forms never clash. */
  idPrefix: string;
}

function asRecord(value: AnswerValue | null): Record<string, string> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function asList(value: AnswerValue | null, fallback: string[]): string[] {
  return Array.isArray(value) ? value : fallback;
}

function stableShuffle(items: string[], seed: string): string[] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    h = (h * 1664525 + 1013904223) >>> 0;
    const j = h % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function AnswerInput({
  question,
  value,
  onChange,
  onSubmitRequest,
  disabled = false,
  result,
  idPrefix,
}: AnswerInputProps) {
  const answer = question.answer;
  const answered = Boolean(result);
  const locked = disabled || answered;
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const text = typeof value === 'string' ? value : '';
  const wrongParts = new Set((result?.parts ?? []).filter((p) => !p.correct).map((p) => p.id));
  const matchingRights = useMemo(
    () => (answer.kind === 'matching'
      ? stableShuffle(answer.pairs.map((pair) => pair.right), question.prompt)
      : []),
    [answer, question.prompt],
  );

  /* --------------------------------- Choices -------------------------------- */
  if (answer.kind === 'choice') {
    const selected = text;
    return (
      <div className="choice-list answer-choices" role="radiogroup" aria-label="Answer options">
        {(question.choices ?? []).map((choice, i) => {
          const chosen = selected === String(i + 1);
          const correct = answer.index === i;
          const className = [
            'choice',
            chosen ? 'selected' : '',
            answered && correct ? 'correct' : '',
            answered && chosen && !correct ? 'incorrect' : '',
          ].filter(Boolean).join(' ');
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={chosen}
              className={className}
              disabled={locked}
              onClick={() => onChange(String(i + 1))}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  onChange(String(i + 1));
                  onSubmitRequest(String(i + 1));
                }
              }}
            >
              <span className="choice-letter">{LETTERS[i]}</span>
              <span>{choice.includes('\\') ? <MathText text={`$${choice}$`} /> : <MathText text={choice} />}</span>
            </button>
          );
        })}
      </div>
    );
  }

  /* ------------------------------- True / false ----------------------------- */
  if (answer.kind === 'boolean') {
    const selected = text.toLowerCase();
    return (
      <div className="row answer-boolean" role="radiogroup" aria-label="Answer">
        {['true', 'false'].map((choice) => {
          const chosen = selected === choice;
          const correct = answer.value === (choice === 'true');
          const className = [
            'choice',
            'choice-compact',
            chosen ? 'selected' : '',
            answered && correct ? 'correct' : '',
            answered && chosen && !correct ? 'incorrect' : '',
          ].filter(Boolean).join(' ');
          return (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={chosen}
              className={className}
              disabled={locked}
              onClick={() => onChange(choice)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  onChange(choice);
                  onSubmitRequest(choice);
                }
              }}
            >
              {choice === 'true' ? 'True' : 'False'}
            </button>
          );
        })}
      </div>
    );
  }

  /* ------------------------------- Multi-select ---------------------------- */
  if (answer.kind === 'multi') {
    const selected = asList(value, []);
    const toggle = (index: number) => {
      const id = String(index + 1);
      onChange(selected.includes(id) ? selected.filter((v) => v !== id) : [...selected, id]);
    };
    return (
      <div className="choice-list answer-choices" role="group" aria-label="Select all correct options">
        {(question.choices ?? []).map((choice, i) => {
          const chosen = selected.includes(String(i + 1));
          const correct = answer.indices.includes(i);
          return (
            <button
              key={i}
              type="button"
              role="checkbox"
              aria-checked={chosen}
              className={`choice ${chosen ? 'selected' : ''} ${answered && correct ? 'correct' : ''} ${answered && chosen && !correct ? 'incorrect' : ''}`.trim()}
              disabled={locked}
              onClick={() => toggle(i)}
            >
              <span className="choice-letter">{chosen ? '✓' : LETTERS[i]}</span>
              <span><MathText text={choice} /></span>
            </button>
          );
        })}
        <p className="tiny muted">Select every correct option. Partial credit is given on some questions.</p>
      </div>
    );
  }

  /* --------------------------------- Matching ------------------------------ */
  if (answer.kind === 'matching') {
    const current = asRecord(value);
    const rights = matchingRights;
    return (
      <div className="matching-grid" role="group" aria-label="Match each item">
        <div className="matching-head" aria-hidden="true">Left</div>
        <div className="matching-head" aria-hidden="true">Your match</div>
        {answer.pairs.map((pair) => {
          const id = `${idPrefix}-match-${pair.left}`;
          return (
            <div className="matching-row" key={pair.left}>
              <label htmlFor={id} className={wrongParts.has(pair.left) ? 'text-danger' : ''}>
                <MathText text={pair.left} />
              </label>
              <select
                id={id}
                className={`input ${wrongParts.has(pair.left) ? 'invalid' : ''}`.trim()}
                value={current[pair.left] ?? ''}
                disabled={locked}
                onChange={(event) => onChange({ ...current, [pair.left]: event.target.value })}
              >
                <option value="">Choose…</option>
                {rights.map((right) => (
                  <option key={right} value={right}>{right}</option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    );
  }

  /* --------------------------------- Ordering ------------------------------ */
  if (answer.kind === 'ordering') {
    const items = asList(value, question.choices ?? []);
    const move = (from: number, to: number) => {
      if (to < 0 || to >= items.length) return;
      const next = [...items];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      onChange(next);
    };
    return (
      <div className="ordering" role="list" aria-label="Reorder the items into the correct order">
        {items.map((item, i) => (
          <div
            key={`${item}-${i}`}
            role="listitem"
            className="ordering-item"
            draggable={!locked}
            onDragStart={(event) => event.dataTransfer.setData('text/plain', String(i))}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const from = Number(event.dataTransfer.getData('text/plain'));
              if (Number.isInteger(from)) move(from, i);
            }}
          >
            <span className="ordering-index">{i + 1}</span>
            <span className="ordering-text"><MathText text={item} /></span>
            <span className="ordering-controls">
              <button type="button" className="icon-btn" aria-label={`Move ${item} up`} disabled={locked || i === 0} onClick={() => move(i, i - 1)}>
                <Icon name="arrowLeft" size={14} className="rotate-up" />
              </button>
              <button type="button" className="icon-btn" aria-label={`Move ${item} down`} disabled={locked || i === items.length - 1} onClick={() => move(i, i + 1)}>
                <Icon name="arrowRight" size={14} className="rotate-down" />
              </button>
            </span>
          </div>
        ))}
        <p className="tiny muted">Drag an item, or use the arrow buttons, to put the list in the required order.</p>
      </div>
    );
  }

  /* ---------------------------------- Blanks ------------------------------- */
  if (answer.kind === 'blanks') {
    const current = asRecord(value);
    return (
      <div className="stack tight">
        {answer.blanks.map((blank) => {
          const id = `${idPrefix}-blank-${blank.id}`;
          return (
            <label key={blank.id} className="blank-row" htmlFor={id}>
              <span>{blank.label}</span>
              <input
                id={id}
                className={`input ${wrongParts.has(blank.id) ? 'invalid' : ''}`.trim()}
                value={current[blank.id] ?? ''}
                disabled={locked}
                inputMode={blank.mode === 'numeric' ? 'decimal' : undefined}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => onChange({ ...current, [blank.id]: event.target.value })}
                placeholder={blank.mode === 'fraction' ? 'e.g. 3/4' : blank.mode === 'expression' ? 'e.g. 2x' : 'Your answer'}
              />
            </label>
          );
        })}
      </div>
    );
  }

  /* ---------------------------------- Table -------------------------------- */
  if (answer.kind === 'table') {
    const current = asRecord(value);
    const cellsFor = (row: number, column: number) =>
      answer.cells.find((cell) => cell.row === row && cell.column === question.table?.headers[column]);
    return (
      <div className="table-wrap answer-table">
        <table className="data">
          <thead>
            <tr>
              {(question.table?.headers ?? []).map((header) => <th key={header} scope="col">{header}</th>)}
            </tr>
          </thead>
          <tbody>
            {(question.table?.rows ?? []).map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cellText, columnIndex) => {
                  const spec = cellsFor(rowIndex, columnIndex);
                  if (!spec) return <td key={columnIndex}>{cellText}</td>;
                  return (
                    <td key={columnIndex}>
                      <label className="sr-only" htmlFor={`${idPrefix}-cell-${spec.id}`}>{spec.label}</label>
                      <input
                        id={`${idPrefix}-cell-${spec.id}`}
                        className={`input input-compact ${wrongParts.has(spec.id) ? 'invalid' : ''}`.trim()}
                        value={current[spec.id] ?? ''}
                        disabled={locked}
                        autoComplete="off"
                        onChange={(event) => onChange({ ...current, [spec.id]: event.target.value })}
                        placeholder="?"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  /* -------------------------------- Number line ---------------------------- */
  if (answer.kind === 'numberline') {
    const range = 10;
    const parsed = Number(text);
    const current = Number.isFinite(parsed) ? parsed : 0;
    return (
      <div className="numberline-input">
        <label htmlFor={`${idPrefix}-numberline`} className="tiny muted">Position on the number line</label>
        <input
          id={`${idPrefix}-numberline`}
          type="range"
          min={-range}
          max={range}
          step={0.25}
          value={Math.max(-range, Math.min(range, current))}
          disabled={locked}
          onChange={(event) => onChange(event.target.value)}
          aria-valuetext={`${current}`}
        />
        <div className="numberline-scale" aria-hidden="true">
          <span>-10</span><span>-5</span><span>0</span><span>5</span><span>10</span>
        </div>
        <label className="blank-row" htmlFor={`${idPrefix}-numberline-value`}>
          <span>Exact value</span>
          <input
            id={`${idPrefix}-numberline-value`}
            className="input"
            inputMode="decimal"
            value={text}
            disabled={locked}
            onChange={(event) => onChange(event.target.value)}
            placeholder="e.g. -3"
          />
        </label>
      </div>
    );
  }

  /* ---------------------------------- Reasoning ---------------------------- */
  if (answer.kind === 'reasoning') {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    return (
      <div>
        <label htmlFor={`${idPrefix}-reasoning`} className="tiny muted">Your explanation</label>
        <textarea
          id={`${idPrefix}-reasoning`}
          ref={(node) => { inputRef.current = node; }}
          className={`input textarea ${wrongParts.size > 0 ? 'invalid' : ''}`.trim()}
          rows={5}
          value={text}
          disabled={locked}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              onSubmitRequest();
            }
          }}
          placeholder="Explain the rule or method in your own words…"
        />
        <div className="row between">
          <span className="tiny muted">{words} words · Enter starts a new line · Ctrl + Enter submits</span>
        </div>
      </div>
    );
  }

  /* ---------------------------------- Fraction ----------------------------- */
  if (question.type === 'fraction' || answer.kind === 'rational') {
    const [numerator = '', denominator = ''] = text.split('/');
    const setFraction = (n: string, d: string) => onChange(d === '' && n === '' ? '' : `${n}/${d}`);
    return (
      <div className="fraction-input" role="group" aria-label="Fraction answer">
        <label className="sr-only" htmlFor={`${idPrefix}-numerator`}>Numerator</label>
        <input
          id={`${idPrefix}-numerator`}
          className="input fraction-field"
          inputMode="numeric"
          value={numerator}
          disabled={locked}
          onChange={(event) => setFraction(event.target.value.replace(/[^\d-]/g, ''), denominator)}
          placeholder="numerator"
          autoComplete="off"
        />
        <span className="fraction-bar" aria-hidden="true" />
        <label className="sr-only" htmlFor={`${idPrefix}-denominator`}>Denominator</label>
        <input
          id={`${idPrefix}-denominator`}
          className="input fraction-field"
          inputMode="numeric"
          value={denominator}
          disabled={locked}
          onChange={(event) => setFraction(numerator, event.target.value.replace(/[^\d-]/g, ''))}
          placeholder="denominator"
          autoComplete="off"
        />
      </div>
    );
  }

  /* ------------------------------------ Unit ------------------------------- */
  if (answer.kind === 'unit') {
    const parsed = text.match(/^(-?[\d.]+)\s*(.*)$/);
    const number = parsed?.[1] ?? '';
    const unit = parsed?.[2] || answer.unit;
    const units = question.type === 'conversion'
      ? ['mm', 'cm', 'm', 'km', 'm/s', 'km/h', 's', 'min', 'h']
      : [answer.unit];
    return (
      <div className="answer-row">
        <input
          id={`${idPrefix}-unit-number`}
          className="input"
          inputMode="decimal"
          value={number}
          disabled={locked}
          onChange={(event) => onChange(`${event.target.value} ${unit}`)}
          placeholder="Number"
          aria-label="Answer value"
          autoComplete="off"
        />
        {units.length > 1 ? (
          <select
            className="input input-unit"
            value={unit}
            disabled={locked}
            aria-label="Unit"
            onChange={(event) => onChange(`${number} ${event.target.value}`)}
          >
            {units.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        ) : (
          <span className="unit-suffix">{answer.unit}</span>
        )}
      </div>
    );
  }

  /* ------------------------------- Text / number --------------------------- */
  const showToolbar = question.type === 'expression' || answer.kind === 'expression';
  return (
    <div>
      {showToolbar ? (
        <div className="symbol-toolbar" role="toolbar" aria-label="Insert mathematical symbols">
          {['x', '²', '³', '×', '÷', '(', ')', '+', '−'].map((symbol) => (
            <button
              key={symbol}
              type="button"
              className="symbol-btn"
              disabled={locked}
              onClick={() => {
                const insertion = symbol === '²' ? '^2' : symbol === '³' ? '^3' : symbol === '×' ? '*' : symbol === '÷' ? '/' : symbol === '−' ? '-' : symbol;
                onChange(`${text}${insertion}`);
              }}
            >
              {symbol}
            </button>
          ))}
        </div>
      ) : null}
      <label className="sr-only" htmlFor={`${idPrefix}-answer`}>Your answer</label>
      <input
        id={`${idPrefix}-answer`}
        ref={(node) => { inputRef.current = node; }}
        className={`input ${wrongParts.size > 0 ? 'invalid' : ''}`.trim()}
        value={text}
        disabled={locked}
        onChange={(event) => onChange(event.target.value)}
        placeholder={
          answer.kind === 'sequence' ? 'e.g. 7, 9, 11'
            : question.type === 'expression' ? 'e.g. 2x + 3'
              : question.type === 'angle' ? 'Degrees, e.g. 108'
                : question.type === 'estimation' ? 'Your estimate'
                  : 'Your answer'
        }
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        inputMode={answer.kind === 'numeric' || answer.kind === 'angle' ? 'decimal' : undefined}
      />
      {answer.kind === 'sequence' ? (
        <p className="tiny muted">Separate the terms with commas or spaces.</p>
      ) : null}
    </div>
  );
}

