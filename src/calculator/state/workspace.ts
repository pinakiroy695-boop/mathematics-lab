import {
  AngleMode,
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
  WorkspaceAnalysis,
} from '../types';
import { defaultViewport } from '../render/viewport';

export const CURVE_PALETTE = [
  { id: 'ink', light: '#171717', dark: '#ededed' },
  { id: 'slate', light: '#3f5d6b', dark: '#93b7c6' },
  { id: 'rust', light: '#8a4b34', dark: '#d99f83' },
  { id: 'olive', light: '#4f5f3f', dark: '#aec495' },
  { id: 'plum', light: '#5e4b66', dark: '#c2acd0' },
  { id: 'ochre', light: '#7a6238', dark: '#d8bd87' },
] as const;

export function resolveCurveColor(color: string, theme: 'light' | 'dark'): string {
  const found = CURVE_PALETTE.find(
    (entry) => entry.id === color || entry.light === color || entry.dark === color,
  );
  return found ? found[theme] : color;
}

let idCounter = 0;

export function makeId(prefix: string): string {
  idCounter += 1;
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${idCounter}-${random}`;
}

export const DEFAULT_SETTINGS: GraphSettings = {
  showGrid: true,
  showMinorGrid: true,
  showAxes: true,
  showPolarGrid: false,
  showLabels: true,
  shadingOpacity: 0.16,
};

export const DEFAULT_VIEWPORT: Viewport = defaultViewport(16 / 10);

export function nextCurveColor(existing: string[]): string {
  const used = new Set(existing);
  return (
    CURVE_PALETTE.find((entry) => !used.has(entry.id))?.id ??
    CURVE_PALETTE[existing.length % CURVE_PALETTE.length].id
  );
}

export function makeExpression(
  input: string,
  existingColors: string[],
  options: Partial<Omit<GraphExpression, 'id' | 'input' | 'color'>> = {},
): GraphExpression {
  return {
    id: makeId('expr'),
    input,
    color: nextCurveColor(existingColors),
    visible: true,
    folderId: null,
    ...options,
  };
}

export function makeTableRow(x = '', y = ''): TableRow {
  return { id: makeId('row'), x, y };
}

export function makeTable(color: string, title = 'Table'): GraphTable {
  return {
    id: makeId('table'),
    title,
    color,
    visible: true,
    connect: true,
    rows: [makeTableRow('1', ''), makeTableRow('2', ''), makeTableRow('3', '')],
  };
}

export function makeFolder(name: string): GraphFolder {
  return { id: makeId('folder'), name, collapsed: false };
}

export function createInitialDoc(): CalculatorDoc {
  const expression = makeExpression('y = x^2 - 4', []);
  return {
    expressions: [expression],
    tables: [],
    folders: [],
    viewport: { ...DEFAULT_VIEWPORT },
    settings: { ...DEFAULT_SETTINGS },
    angleMode: 'rad',
  };
}

/* --------------------------------- reducer -------------------------------- */

export type DocAction =
  | { type: 'addExpression'; expression: GraphExpression; afterId?: string }
  | { type: 'updateExpression'; id: string; patch: Partial<Omit<GraphExpression, 'id'>> }
  | { type: 'deleteExpression'; id: string }
  | { type: 'moveExpression'; id: string; direction: -1 | 1 }
  | { type: 'addTable'; table: GraphTable }
  | { type: 'updateTable'; id: string; patch: Partial<Omit<GraphTable, 'id'>> }
  | { type: 'deleteTable'; id: string }
  | { type: 'setTableRows'; id: string; rows: TableRow[] }
  | { type: 'addFolder'; folder: GraphFolder }
  | { type: 'updateFolder'; id: string; patch: Partial<Omit<GraphFolder, 'id'>> }
  | { type: 'deleteFolder'; id: string }
  | { type: 'setViewport'; viewport: Viewport }
  | { type: 'setSettings'; patch: Partial<GraphSettings> }
  | { type: 'setAngleMode'; mode: AngleMode }
  | { type: 'replaceDoc'; doc: CalculatorDoc };

const TRANSIENT_ACTIONS = new Set(['setViewport', 'setSettings', 'setAngleMode']);

function moveWithinFolder(
  expressions: GraphExpression[],
  id: string,
  direction: -1 | 1,
): GraphExpression[] {
  const target = expressions.find((expression) => expression.id === id);
  if (!target) return expressions;
  const folderId = target.folderId ?? null;
  const group = expressions.filter((expression) => (expression.folderId ?? null) === folderId);
  const groupIndex = group.findIndex((expression) => expression.id === id);
  const neighbour = group[groupIndex + direction];
  if (!neighbour) return expressions;
  const firstIndex = expressions.findIndex((expression) => expression.id === id);
  const secondIndex = expressions.findIndex((expression) => expression.id === neighbour.id);
  const next = [...expressions];
  [next[firstIndex], next[secondIndex]] = [next[secondIndex], next[firstIndex]];
  return next;
}

export function docReducer(doc: CalculatorDoc, action: DocAction): CalculatorDoc {
  switch (action.type) {
    case 'addExpression': {
      const next = [...doc.expressions];
      if (action.afterId) {
        const index = next.findIndex((expression) => expression.id === action.afterId);
        next.splice(index >= 0 ? index + 1 : next.length, 0, action.expression);
      } else {
        next.push(action.expression);
      }
      return { ...doc, expressions: next };
    }
    case 'updateExpression':
      return {
        ...doc,
        expressions: doc.expressions.map((expression) =>
          expression.id === action.id ? { ...expression, ...action.patch } : expression,
        ),
      };
    case 'deleteExpression':
      return {
        ...doc,
        expressions: doc.expressions.filter((expression) => expression.id !== action.id),
      };
    case 'moveExpression':
      return {
        ...doc,
        expressions: moveWithinFolder(doc.expressions, action.id, action.direction),
      };
    case 'addTable':
      return { ...doc, tables: [...doc.tables, action.table] };
    case 'updateTable':
      return {
        ...doc,
        tables: doc.tables.map((table) =>
          table.id === action.id ? { ...table, ...action.patch } : table,
        ),
      };
    case 'deleteTable':
      return { ...doc, tables: doc.tables.filter((table) => table.id !== action.id) };
    case 'setTableRows':
      return {
        ...doc,
        tables: doc.tables.map((table) =>
          table.id === action.id ? { ...table, rows: action.rows } : table,
        ),
      };
    case 'addFolder':
      return { ...doc, folders: [...doc.folders, action.folder] };
    case 'updateFolder':
      return {
        ...doc,
        folders: doc.folders.map((folder) =>
          folder.id === action.id ? { ...folder, ...action.patch } : folder,
        ),
      };
    case 'deleteFolder':
      return {
        ...doc,
        folders: doc.folders.filter((folder) => folder.id !== action.id),
        expressions: doc.expressions.map((expression) =>
          expression.folderId === action.id ? { ...expression, folderId: null } : expression,
        ),
        tables: doc.tables.map((table) =>
          table.folderId === action.id ? { ...table, folderId: null } : table,
        ),
      };
    case 'setViewport':
      return { ...doc, viewport: action.viewport };
    case 'setSettings':
      return { ...doc, settings: { ...doc.settings, ...action.patch } };
    case 'setAngleMode':
      return { ...doc, angleMode: action.mode };
    case 'replaceDoc':
      return action.doc;
    default:
      return doc;
  }
}

export interface HistoryState {
  past: CalculatorDoc[];
  present: CalculatorDoc;
  future: CalculatorDoc[];
  /** Consecutive edits of one field are folded into a single undo step. */
  lastCoalesce?: { key: string; at: number };
}

export type HistoryAction =
  | { type: 'doc'; action: DocAction; coalesce?: string }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset'; doc: CalculatorDoc };

export function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  if (action.type === 'undo') {
    if (state.past.length === 0) return state;
    const previous = state.past[state.past.length - 1];
    return {
      past: state.past.slice(0, -1),
      present: previous,
      future: [state.present, ...state.future].slice(0, 60),
      lastCoalesce: undefined,
    };
  }
  if (action.type === 'redo') {
    if (state.future.length === 0) return state;
    const next = state.future[0];
    return {
      past: [...state.past, state.present].slice(-60),
      present: next,
      future: state.future.slice(1),
      lastCoalesce: undefined,
    };
  }
  if (action.type === 'reset') {
    return { past: [], present: action.doc, future: [], lastCoalesce: undefined };
  }
  const next = docReducer(state.present, action.action);
  if (next === state.present) return state;
  if (TRANSIENT_ACTIONS.has(action.action.type)) {
    return { ...state, present: next };
  }
  const now = Date.now();
  if (
    action.coalesce &&
    state.lastCoalesce?.key === action.coalesce &&
    now - state.lastCoalesce.at < 800
  ) {
    return {
      past: state.past,
      present: next,
      future: [],
      lastCoalesce: { key: action.coalesce, at: now },
    };
  }
  return {
    past: [...state.past, state.present].slice(-60),
    present: next,
    future: [],
    lastCoalesce: action.coalesce ? { key: action.coalesce, at: now } : undefined,
  };
}

/* ------------------------------ derived values ----------------------------- */

export function defaultSlider(value = 1): SliderState {
  return {
    value,
    min: Math.min(-10, Math.floor(value) - 2),
    max: Math.max(10, Math.ceil(value) + 2),
    step: 0.1,
    speed: 1,
    playing: false,
  };
}

export function buildParams(
  analysis: WorkspaceAnalysis,
  sliders: Record<string, SliderState>,
): Record<string, number> {
  const params: Record<string, number> = {};
  for (const parameter of analysis.parameters) {
    if (parameter.constant) continue;
    const slider = sliders[parameter.name];
    params[parameter.name] = slider ? slider.value : 1;
  }
  for (const [name, value] of Object.entries(analysis.constants)) {
    params[name] = value;
  }
  return params;
}

export function buildStoredWorkspace(
  doc: CalculatorDoc,
  sliders: Record<string, SliderState>,
): StoredWorkspace {
  return { version: 2, doc, sliders };
}

export function graphTitle(doc: CalculatorDoc): string {
  const first = doc.expressions.find((expression) => expression.input.trim());
  return first ? first.input.slice(0, 48) : 'Untitled graph';
}

export function savedGraphName(saved: SavedGraph): string {
  return saved.name || 'Untitled graph';
}
