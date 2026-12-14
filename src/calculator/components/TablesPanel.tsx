import { useRef, useState } from 'react';
import {
  EvalBase,
  GraphTable,
  ParsedExpression,
  TableRow,
} from '../types';
import { formatNumber } from '../engine/format';
import { parseTableCsv, tableToCsv } from '../engine/csv';
import { downloadText, safeFileName } from '../state/files';
import { CURVE_PALETTE, resolveCurveColor } from '../state/workspace';
import { useResolvedTheme } from '../../app/useResolvedTheme';
import { Icon } from '../../components/ui';

interface Props {
  tables: GraphTable[];
  selectedParsed: ParsedExpression | undefined;
  evalBase: EvalBase;
  onAddTable: () => void;
  onUpdateTable: (id: string, patch: Partial<Omit<GraphTable, 'id'>>) => void;
  onDeleteTable: (id: string) => void;
  onSetRows: (id: string, rows: TableRow[]) => void;
  onAddRow: (id: string) => void;
  onDeleteRow: (id: string, rowId: string) => void;
  onUpdateRow: (id: string, rowId: string, field: 'x' | 'y', value: string) => void;
  onImportTable: (title: string, rows: TableRow[]) => void;
}

function isNumeric(value: string): boolean {
  return value.trim().length > 0 && Number.isFinite(Number(value));
}

export function TablesPanel({
  tables,
  selectedParsed,
  evalBase,
  onAddTable,
  onUpdateTable,
  onDeleteTable,
  onSetRows,
  onAddRow,
  onDeleteRow,
  onUpdateRow,
  onImportTable,
}: Props) {
  const themeName = useResolvedTheme();
  const [notice, setNotice] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const result = parseTableCsv(text);
      if (result.rows.length === 0) {
        setNotice({
          tone: 'warn',
          text:
            result.invalid.length > 0
              ? `No rows imported. ${result.invalid.slice(0, 3).join(' ')}`
              : 'No numeric x, y pairs were found in that file.',
        });
        return;
      }
      const title = file.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'Imported table';
      onImportTable(title, result.rows);
      setNotice({
        tone: result.invalid.length > 0 ? 'warn' : 'ok',
        text:
          `Imported ${result.rows.length} row${result.rows.length === 1 ? '' : 's'}` +
          (result.headerSkipped ? ' (the header row was skipped)' : '') +
          (result.invalid.length > 0
            ? `. ${result.invalid.length} invalid line${result.invalid.length === 1 ? ' was' : 's were'} not imported: ${result.invalid
                .slice(0, 3)
                .join(' ')}`
            : '.'),
      });
    } catch {
      setNotice({ tone: 'warn', text: 'That file could not be read as CSV.' });
    }
  };

  const copyTable = async (table: GraphTable) => {
    try {
      await navigator.clipboard.writeText(tableToCsv(table));
      setNotice({ tone: 'ok', text: `Copied ${table.title} as CSV.` });
    } catch {
      setNotice({ tone: 'warn', text: 'Clipboard access was blocked by the browser.' });
    }
  };

  const pasteTable = async (table: GraphTable) => {
    try {
      const text = await navigator.clipboard.readText();
      const result = parseTableCsv(text);
      if (result.rows.length === 0) {
        setNotice({ tone: 'warn', text: 'The clipboard did not contain a numeric x, y table.' });
        return;
      }
      if (table.rows.length > 0 && !window.confirm(`Replace the ${table.rows.length} existing rows of "${table.title}"?`)) {
        return;
      }
      onSetRows(table.id, result.rows);
      setNotice({
        tone: result.invalid.length > 0 ? 'warn' : 'ok',
        text: `Pasted ${result.rows.length} rows${result.invalid.length > 0 ? `; ${result.invalid.length} invalid lines were skipped: ${result.invalid.slice(0, 2).join(' ')}` : '.'}`,
      });
    } catch {
      setNotice({ tone: 'warn', text: 'Pasting needs clipboard permission from the browser.' });
    }
  };

  const fillFromSelected = (table: GraphTable) => {
    if (!selectedParsed || (selectedParsed.kind !== 'cartesian' && selectedParsed.kind !== 'definition')) {
      setNotice({ tone: 'warn', text: 'Select a y = f(x) expression first, then fill the table from it.' });
      return;
    }
    if (selectedParsed.issue) {
      setNotice({ tone: 'warn', text: 'The selected expression has an error, so it cannot fill a table.' });
      return;
    }
    let filled = 0;
    let failed = 0;
    const rows = table.rows.map((row) => {
      if (!isNumeric(row.x)) {
        failed += 1;
        return row;
      }
      const x = Number(row.x);
      try {
        const y = selectedParsed.evaluate(x, evalBase);
        if (Number.isFinite(y)) {
          filled += 1;
          return { ...row, y: formatNumber(y, 8) };
        }
      } catch {
        // Counted as a failure below.
      }
      failed += 1;
      return row;
    });
    onSetRows(table.id, rows);
    setNotice({
      tone: failed > 0 ? 'warn' : 'ok',
      text: `Filled ${filled} value${filled === 1 ? '' : 's'} from the selected expression${
        failed > 0 ? `; ${failed} row${failed === 1 ? ' had' : 's had'} no finite value at that x` : ''
      }.`,
    });
  };

  return (
    <div className="calc-tables">
      <div className="calc-panel-actions">
        <button type="button" className="btn btn-sm" onClick={onAddTable}>
          <Icon name="plus" size={13} /> Add table
        </button>
        <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>
          Import CSV
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv,.tsv,text/tab-separated-values"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleImportFile(file);
            event.target.value = '';
          }}
        />
      </div>

      {notice ? (
        <div className={`calc-notice ${notice.tone === 'warn' ? 'calc-notice--warn' : ''}`.trim()} role="status">
          <span>{notice.text}</span>
          <button type="button" className="calc-iconbtn" onClick={() => setNotice(null)} aria-label="Dismiss message">
            <Icon name="close" size={12} />
          </button>
        </div>
      ) : null}

      {tables.length === 0 ? (
        <p className="calc-hint">
          Tables plot observations and feed the statistical tools. Add one, type x and y values, then connect the points
          or fit a regression curve.
        </p>
      ) : null}

      {tables.map((table) => {
        const resolved = resolveCurveColor(table.color, themeName);
        const numericRows = table.rows.filter((row) => isNumeric(row.x) && isNumeric(row.y)).length;
        return (
          <article className="calc-table" key={table.id}>
            <header className="calc-table__head">
              <button
                type="button"
                className="calc-color"
                style={{ background: resolved }}
                onClick={() => {
                  const index = CURVE_PALETTE.findIndex((entry) => entry.id === table.color);
                  const next = CURVE_PALETTE[(index + 1) % CURVE_PALETTE.length];
                  onUpdateTable(table.id, { color: next.id });
                }}
                aria-label="Change table colour"
                title="Change table colour"
              />
              <input
                className="calc-table__title"
                value={table.title}
                maxLength={60}
                onChange={(event) => onUpdateTable(table.id, { title: event.target.value })}
                aria-label="Table title"
              />
              <button
                type="button"
                className="calc-iconbtn"
                onClick={() => onUpdateTable(table.id, { visible: !table.visible })}
                aria-label={table.visible ? 'Hide table points' : 'Show table points'}
                aria-pressed={!table.visible}
                title={table.visible ? 'Hide table points' : 'Show table points'}
              >
                <Icon name={table.visible ? 'eye' : 'eyeOff'} size={14} />
              </button>
              <button
                type="button"
                className="calc-iconbtn"
                onClick={() => {
                  if (window.confirm(`Delete the table "${table.title}"?`)) onDeleteTable(table.id);
                }}
                aria-label="Delete table"
                title="Delete table"
              >
                <Icon name="close" size={14} />
              </button>
            </header>

            <div className="calc-table__meta">
              <label className="check-row calc-check-inline">
                <input
                  type="checkbox"
                  checked={table.connect}
                  onChange={(event) => onUpdateTable(table.id, { connect: event.target.checked })}
                />
                Connect points
              </label>
              <span className="tiny muted">
                {numericRows}/{table.rows.length} plotted
              </span>
            </div>

            <div className="calc-table__grid" role="group" aria-label={`${table.title} values`}>
              <span className="calc-table__heading">x</span>
              <span className="calc-table__heading">y</span>
              <span />
              {table.rows.map((row, index) => (
                <div className="calc-table__row" key={row.id}>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={row.x}
                    onChange={(event) => onUpdateRow(table.id, row.id, 'x', event.target.value)}
                    className={row.x && !isNumeric(row.x) ? 'is-invalid' : ''}
                    aria-label={`Row ${index + 1} x`}
                    placeholder="x"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={row.y}
                    onChange={(event) => onUpdateRow(table.id, row.id, 'y', event.target.value)}
                    className={row.y && !isNumeric(row.y) ? 'is-invalid' : ''}
                    aria-label={`Row ${index + 1} y`}
                    placeholder="y"
                  />
                  <button
                    type="button"
                    className="calc-iconbtn"
                    onClick={() => onDeleteRow(table.id, row.id)}
                    aria-label={`Delete row ${index + 1}`}
                    title="Delete row"
                  >
                    <Icon name="minus" size={13} />
                  </button>
                </div>
              ))}
            </div>

            <div className="calc-table__actions">
              <button type="button" className="calc-textbtn" onClick={() => onAddRow(table.id)}>
                + Add row
              </button>
              <button type="button" className="calc-textbtn" onClick={() => fillFromSelected(table)}>
                Fill y from selected
              </button>
              <button type="button" className="calc-textbtn" onClick={() => void copyTable(table)}>
                Copy CSV
              </button>
              <button type="button" className="calc-textbtn" onClick={() => void pasteTable(table)}>
                Paste CSV
              </button>
              <button
                type="button"
                className="calc-textbtn"
                onClick={() =>
                  downloadText(safeFileName(table.title, 'csv'), tableToCsv(table), 'text/csv')
                }
              >
                Export CSV
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
