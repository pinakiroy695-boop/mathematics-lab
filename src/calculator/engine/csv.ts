import { GraphTable, TableRow } from '../types';
import { makeId } from '../state/workspace';

export interface CsvImportResult {
  rows: TableRow[];
  invalid: string[];
  headerSkipped: boolean;
}

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/).find((line) => line.trim().length > 0) ?? '';
  if (firstLine.includes('\t')) return '\t';
  if (firstLine.includes(';')) return ';';
  return ',';
}

function parseRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let index = 0;

  const pushField = () => {
    row.push(field);
    field = '';
  };
  const pushRow = () => {
    pushField();
    if (row.some((value) => value.trim().length > 0)) rows.push(row);
    row = [];
  };

  while (index < text.length) {
    const char = text[index];
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 2;
          continue;
        }
        quoted = false;
        index += 1;
        continue;
      }
      field += char;
      index += 1;
      continue;
    }
    if (char === '"') {
      quoted = true;
      index += 1;
      continue;
    }
    if (char === delimiter) {
      pushField();
      index += 1;
      continue;
    }
    if (char === '\n' || char === '\r') {
      pushRow();
      if (char === '\r' && text[index + 1] === '\n') index += 2;
      else index += 1;
      continue;
    }
    field += char;
    index += 1;
  }
  if (field.length > 0 || row.length > 0) pushRow();
  return rows;
}

function isNumeric(value: string): boolean {
  if (!value.trim()) return false;
  return Number.isFinite(Number(value));
}

/** Parse a two-column CSV. Invalid lines are returned, never silently dropped. */
export function parseTableCsv(text: string, limit = 500): CsvImportResult {
  const delimiter = detectDelimiter(text);
  const rawRows = parseRows(text, delimiter);
  const rows: TableRow[] = [];
  const invalid: string[] = [];
  let headerSkipped = false;

  rawRows.forEach((fields, index) => {
    if (rows.length >= limit) {
      invalid.push(`Line ${index + 1}: the ${limit}-row import limit was reached.`);
      return;
    }
    const x = (fields[0] ?? '').trim();
    const y = (fields[1] ?? '').trim();
    if (index === 0 && !isNumeric(x) && !isNumeric(y)) {
      headerSkipped = true;
      return;
    }
    if (!x && !y) return;
    if (fields.length < 2 || !isNumeric(x) || !isNumeric(y)) {
      invalid.push(`Line ${index + 1}: "${fields.join(delimiter)}" is not a numeric x, y pair.`);
      return;
    }
    rows.push({ id: makeId('row'), x, y });
  });

  return { rows, invalid, headerSkipped };
}

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function tableToCsv(table: GraphTable): string {
  const lines = ['x,y', ...table.rows.map((row) => `${escapeCsv(row.x)},${escapeCsv(row.y)}`)];
  return lines.join('\n');
}
