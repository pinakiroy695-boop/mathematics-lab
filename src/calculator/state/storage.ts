import {
  CalculatorDoc,
  GraphExpression,
  GraphFolder,
  GraphSettings,
  GraphTable,
  SavedGraph,
  SliderState,
  StoredWorkspace,
  TableRow,
  Viewport,
} from '../types';
import {
  CURVE_PALETTE,
  DEFAULT_SETTINGS,
  DEFAULT_VIEWPORT,
  makeId,
  nextCurveColor,
} from './workspace';

export const WORKSPACE_KEY = 'mathematics-lab:graphing-calculator';
export const SAVED_GRAPHS_KEY = 'mathematics-lab:graphing-calculator-saved';

const MAX_EXPRESSIONS = 160;
const MAX_TABLES = 40;
const MAX_ROWS = 500;
const MAX_FOLDERS = 60;
const MAX_SLIDERS = 80;
const MAX_INPUT_LENGTH = 6000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback?: number): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function booleanValue(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function stringValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.slice(0, MAX_INPUT_LENGTH) : fallback;
}

function colorValue(value: unknown, existing: string[]): string {
  const valid = CURVE_PALETTE.some((entry) => entry.id === value);
  if (valid) return String(value);
  return nextCurveColor(existing);
}

function sanitizeViewport(value: unknown): Viewport {
  if (!isRecord(value)) return { ...DEFAULT_VIEWPORT };
  const xMin = finiteNumber(value.xMin);
  const xMax = finiteNumber(value.xMax);
  const yMin = finiteNumber(value.yMin);
  const yMax = finiteNumber(value.yMax);
  if (
    xMin === undefined ||
    xMax === undefined ||
    yMin === undefined ||
    yMax === undefined ||
    !(xMax > xMin) ||
    !(yMax > yMin)
  ) {
    return { ...DEFAULT_VIEWPORT };
  }
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;
  if (!(xSpan > 1e-10 && xSpan < 1e12 && ySpan > 1e-10 && ySpan < 1e12)) {
    return { ...DEFAULT_VIEWPORT };
  }
  return { xMin, xMax, yMin, yMax };
}

function sanitizeSettings(value: unknown): GraphSettings {
  if (!isRecord(value)) return { ...DEFAULT_SETTINGS };
  return {
    showGrid: booleanValue(value.showGrid, DEFAULT_SETTINGS.showGrid),
    showMinorGrid: booleanValue(value.showMinorGrid, DEFAULT_SETTINGS.showMinorGrid),
    showAxes: booleanValue(value.showAxes, DEFAULT_SETTINGS.showAxes),
    showPolarGrid: booleanValue(value.showPolarGrid, DEFAULT_SETTINGS.showPolarGrid),
    showLabels: booleanValue(value.showLabels, DEFAULT_SETTINGS.showLabels),
    shadingOpacity:
      typeof value.shadingOpacity === 'number' && Number.isFinite(value.shadingOpacity)
        ? Math.min(0.4, Math.max(0.04, value.shadingOpacity))
        : DEFAULT_SETTINGS.shadingOpacity,
  };
}

export function sanitizeDoc(value: unknown): CalculatorDoc | null {
  if (!isRecord(value)) return null;
  const rawExpressions = Array.isArray(value.expressions) ? value.expressions : [];
  const seenIds = new Set<string>();
  const colors: string[] = [];
  const expressions: GraphExpression[] = [];

  for (const raw of rawExpressions.slice(0, MAX_EXPRESSIONS)) {
    if (!isRecord(raw)) continue;
    const id = stringValue(raw.id);
    if (!id || seenIds.has(id)) continue;
    const input = stringValue(raw.input);
    seenIds.add(id);
    const expression: GraphExpression = {
      id,
      input,
      color: colorValue(raw.color, colors),
      visible: booleanValue(raw.visible, true),
      folderId: typeof raw.folderId === 'string' ? raw.folderId : null,
    };
    colors.push(expression.color);
    if (typeof raw.label === 'string') expression.label = raw.label.slice(0, 80);
    const tMin = finiteNumber(raw.tMin);
    const tMax = finiteNumber(raw.tMax);
    if (tMin !== undefined) expression.tMin = tMin;
    if (tMax !== undefined) expression.tMax = tMax;
    expressions.push(expression);
  }

  const folders: GraphFolder[] = [];
  const folderIds = new Set<string>();
  if (Array.isArray(value.folders)) {
    for (const raw of value.folders.slice(0, MAX_FOLDERS)) {
      if (!isRecord(raw)) continue;
      const id = stringValue(raw.id);
      if (!id || folderIds.has(id)) continue;
      folderIds.add(id);
      folders.push({
        id,
        name: stringValue(raw.name, 'Group').trim().slice(0, 80) || 'Group',
        collapsed: booleanValue(raw.collapsed, false),
      });
    }
  }

  const tables: GraphTable[] = [];
  const tableIds = new Set<string>();
  if (Array.isArray(value.tables)) {
    for (const raw of value.tables.slice(0, MAX_TABLES)) {
      if (!isRecord(raw)) continue;
      const id = stringValue(raw.id);
      if (!id || tableIds.has(id)) continue;
      tableIds.add(id);
      const rows: TableRow[] = [];
      const rowIds = new Set<string>();
      if (Array.isArray(raw.rows)) {
        for (const rawRow of raw.rows.slice(0, MAX_ROWS)) {
          if (!isRecord(rawRow)) continue;
          let rowId = stringValue(rawRow.id) || makeId('row');
          if (rowIds.has(rowId)) rowId = makeId('row');
          rowIds.add(rowId);
          const x =
            typeof rawRow.x === 'number' ? String(rawRow.x) : stringValue(rawRow.x);
          const y =
            typeof rawRow.y === 'number' ? String(rawRow.y) : stringValue(rawRow.y);
          rows.push({ id: rowId, x, y });
        }
      }
      tables.push({
        id,
        title: stringValue(raw.title, 'Table').trim().slice(0, 80) || 'Table',
        color: colorValue(raw.color, colors),
        visible: booleanValue(raw.visible, true),
        connect: booleanValue(raw.connect, true),
        folderId: typeof raw.folderId === 'string' ? raw.folderId : null,
        rows,
      });
    }
  }

  // Drop folder references that do not exist in this document.
  const validFolder = (folderId: string | null | undefined) =>
    folderId && folderIds.has(folderId) ? folderId : null;
  for (const expression of expressions) expression.folderId = validFolder(expression.folderId);
  for (const table of tables) table.folderId = validFolder(table.folderId);

  const angleMode = value.angleMode === 'deg' ? 'deg' : 'rad';

  return {
    expressions,
    tables,
    folders,
    viewport: sanitizeViewport(value.viewport),
    settings: sanitizeSettings(value.settings),
    angleMode,
  };
}

export function sanitizeSliders(value: unknown): Record<string, SliderState> {
  if (!isRecord(value)) return {};
  const out: Record<string, SliderState> = {};
  let count = 0;
  for (const [name, raw] of Object.entries(value)) {
    if (count >= MAX_SLIDERS) break;
    if (!/^[a-z][a-z0-9_]*$/i.test(name) || !isRecord(raw)) continue;
    const number = finiteNumber(raw.value);
    const min = finiteNumber(raw.min);
    const max = finiteNumber(raw.max);
    const step = finiteNumber(raw.step);
    const speed = finiteNumber(raw.speed);
    if (
      number === undefined ||
      min === undefined ||
      max === undefined ||
      step === undefined ||
      !(max > min) ||
      !(step > 0)
    ) {
      continue;
    }
    out[name] = {
      value: Math.min(max, Math.max(min, number)),
      min,
      max,
      step: Math.min(max - min, Math.max(1e-9, step)),
      speed: speed === undefined ? 1 : Math.min(5, Math.max(0.1, speed)),
      playing: false,
    };
    count += 1;
  }
  return out;
}

export function sanitizeWorkspace(value: unknown): StoredWorkspace | null {
  if (!isRecord(value)) return null;
  const docCandidate = isRecord(value.doc) ? value.doc : value;
  const doc = sanitizeDoc(docCandidate);
  if (!doc) return null;
  return {
    version: 2,
    doc,
    sliders: sanitizeSliders(value.sliders),
  };
}

export function loadWorkspace(): StoredWorkspace | null {
  try {
    const raw = window.localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return null;
    return sanitizeWorkspace(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveWorkspace(workspace: StoredWorkspace): boolean {
  try {
    window.localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspace));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedGraphs(): SavedGraph[] {
  try {
    const raw = window.localStorage.getItem(SAVED_GRAPHS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: SavedGraph[] = [];
    for (const item of parsed.slice(0, 40)) {
      if (!isRecord(item)) continue;
      const id = stringValue(item.id);
      if (!id || seen.has(id)) continue;
      // A saved graph is always the versioned envelope; a bare document here
      // means the record is corrupted or from an unrelated store.
      if (!isRecord(item.workspace) || !isRecord(item.workspace.doc)) continue;
      const workspace = sanitizeWorkspace(item.workspace);
      if (!workspace) continue;
      seen.add(id);
      out.push({
        id,
        name: stringValue(item.name, 'Untitled graph').slice(0, 100) || 'Untitled graph',
        savedAt: stringValue(item.savedAt, new Date().toISOString()),
        workspace,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveSavedGraphs(graphs: SavedGraph[]): boolean {
  try {
    window.localStorage.setItem(SAVED_GRAPHS_KEY, JSON.stringify(graphs.slice(0, 40)));
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------- share links ------------------------------- */

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeShareLink(workspace: StoredWorkspace): string | null {
  try {
    const encoded = toBase64Url(JSON.stringify(workspace));
    return encoded.length <= 90000 ? encoded : null;
  } catch {
    return null;
  }
}

export function decodeShareLink(encoded: string): StoredWorkspace | null {
  try {
    return sanitizeWorkspace(JSON.parse(fromBase64Url(encoded)));
  } catch {
    return null;
  }
}

export function shareParamFromHash(hash: string): string | null {
  const queryIndex = hash.indexOf('?');
  if (queryIndex < 0) return null;
  const params = new URLSearchParams(hash.slice(queryIndex + 1));
  return params.get('s');
}

export function shareUrlFor(workspace: StoredWorkspace): string | null {
  const encoded = encodeShareLink(workspace);
  if (!encoded) return null;
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/graphing-calculator?s=${encoded}`;
}
