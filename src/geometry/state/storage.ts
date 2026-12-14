/**
 * Local storage for the geometry board.
 *
 * Two stores are kept: the working board (restored when the page is reopened)
 * and a library of saved constructions with folders. Every value that comes
 * back from storage is sanitised, because a corrupted or hand-edited entry must
 * never crash the board.
 */

import {
  DEFAULT_SETTINGS,
  DEFAULT_STYLE,
  DEFAULT_VIEWPORT,
  BoardSettings,
  Constraint,
  GeometryDocument,
  GeometryObject,
  ObjectStyle,
  PaletteId,
} from '../model/types';

export const BOARD_KEY = 'mathematics-lab:geometry-board';
export const SAVED_BOARDS_KEY = 'mathematics-lab:geometry-board-saved';
export const LIBRARY_FOLDERS_KEY = 'mathematics-lab:geometry-board-folders';

const MAX_OBJECTS = 1200;
const MAX_CONSTRAINTS = 200;
const MAX_BOARDS = 60;
const MAX_FOLDERS = 24;

export interface SavedBoard {
  id: string;
  name: string;
  folderId: string | null;
  savedAt: string;
  doc: GeometryDocument;
}

export interface BoardFolder {
  id: string;
  name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.slice(0, 4000) : fallback;
}

function boolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

const PALETTE: PaletteId[] = ['ink', 'graphite', 'slate', 'steel', 'accent', 'muted'];
const KINDS = new Set(['point', 'line', 'segment', 'ray', 'vector', 'circle', 'arc', 'angle', 'polygon', 'measure', 'text']);

function sanitizeStyle(value: unknown): ObjectStyle {
  if (!isRecord(value)) return { ...DEFAULT_STYLE };
  const color = PALETTE.includes(value.color as PaletteId) ? (value.color as PaletteId) : 'ink';
  return {
    color,
    lineWidth: Math.min(6, Math.max(0.6, finite(value.lineWidth, DEFAULT_STYLE.lineWidth))),
    dashed: boolean(value.dashed, false),
    fill: Math.min(0.8, Math.max(0, finite(value.fill, DEFAULT_STYLE.fill))),
    pointSize: Math.min(12, Math.max(2, finite(value.pointSize, DEFAULT_STYLE.pointSize))),
    showLabel: boolean(value.showLabel, true),
  };
}

function sanitizeSettings(value: unknown): BoardSettings {
  if (!isRecord(value)) return { ...DEFAULT_SETTINGS };
  const precision = [0, 1, 2, 3, 4, 5].includes(Number(value.precision)) ? (Number(value.precision) as BoardSettings['precision']) : 2;
  return {
    showGrid: boolean(value.showGrid, true),
    showAxes: boolean(value.showAxes, true),
    showOrigin: boolean(value.showOrigin, true),
    gridSize: Math.min(50, Math.max(0.02, finite(value.gridSize, 1))),
    snapToGrid: boolean(value.snapToGrid, false),
    snapToPoints: boolean(value.snapToPoints, true),
    showLabels: boolean(value.showLabels, true),
    precision,
    angleMode: value.angleMode === 'rad' ? 'rad' : 'deg',
    preferExact: boolean(value.preferExact, true),
    trace: boolean(value.trace, false),
  };
}

function sanitizeDef(value: unknown): Record<string, unknown> | null {
  if (!isRecord(value) || typeof value.type !== 'string') return null;
  return value;
}

export function sanitizeDocument(value: unknown): GeometryDocument | null {
  if (!isRecord(value)) return null;
  const rawObjects = Array.isArray(value.objects) ? value.objects : [];
  const objects: GeometryObject[] = [];
  const ids = new Set<string>();

  for (const raw of rawObjects.slice(0, MAX_OBJECTS)) {
    if (!isRecord(raw)) continue;
    const id = text(raw.id);
    const kind = text(raw.kind);
    const def = sanitizeDef(raw.def);
    if (!id || ids.has(id) || !KINDS.has(kind) || !def) continue;
    ids.add(id);
    const label = text(raw.label, '?').slice(0, 12) || '?';
    const base = {
      id,
      label,
      visible: boolean(raw.visible, true),
      locked: boolean(raw.locked, false),
      groupId: typeof raw.groupId === 'string' ? raw.groupId : null,
      style: sanitizeStyle(raw.style),
      order: finite(raw.order, objects.length),
    };
    if (kind === 'point') {
      objects.push({ ...base, kind: 'point', def: def as never, fixed: boolean(raw.fixed, false) });
    } else {
      objects.push({ ...base, kind: kind as GeometryObject['kind'], def: def as never } as GeometryObject);
    }
  }

  // Drop objects whose references do not exist: a construction that depended on
  // a deleted object cannot be constructed, and keeping it would break the board.
  // Removing a parent can orphan its children, so repeat until nothing changes.
  let filtered = objects;
  for (;;) {
    const present = new Set(filtered.map((object) => object.id));
    const next = filtered.filter((object) =>
      collectReferences(object).every((ref) => present.has(ref)),
    );
    if (next.length === filtered.length) break;
    filtered = next;
  }

  const constraints: Constraint[] = [];
  const rawConstraints = Array.isArray(value.constraints) ? value.constraints : [];
  for (const raw of rawConstraints.slice(0, MAX_CONSTRAINTS)) {
    if (!isRecord(raw) || typeof raw.kind !== 'string' || typeof raw.id !== 'string') continue;
    const constraint = raw as unknown as Constraint;
    const refs = collectConstraintReferences(constraint);
    if (refs.every((ref) => filtered.some((object) => object.id === ref))) constraints.push(constraint);
  }

  const viewport = isRecord(value.viewport) ? value.viewport : {};
  const centre = isRecord(viewport.centre) ? viewport.centre : {};
  const scale = finite(viewport.scale, DEFAULT_VIEWPORT.scale);

  return {
    version: 3,
    title: text(value.title, 'Untitled construction').slice(0, 120) || 'Untitled construction',
    objects: filtered,
    constraints,
    settings: sanitizeSettings(value.settings),
    viewport: {
      centre: { x: finite(centre.x, 0), y: finite(centre.y, 0) },
      scale: Math.min(400, Math.max(6, scale)),
    },
  };
}

function collectReferences(object: GeometryObject): string[] {
  const def = object.def as Record<string, unknown>;
  const out: string[] = [];
  for (const key of ['a', 'b', 'c', 'centre', 'through', 'source', 'object', 'vertex', 'first', 'second', 'line', 'from', 'to', 'point']) {
    const value = def[key];
    if (typeof value === 'string') out.push(value);
  }
  if (Array.isArray(def.points)) {
    for (const value of def.points) if (typeof value === 'string') out.push(value);
  }
  return out;
}

function collectConstraintReferences(constraint: Constraint): string[] {
  switch (constraint.kind) {
    case 'fixedLength':
      return [constraint.segment];
    case 'equalLength':
    case 'parallel':
    case 'perpendicular':
    case 'equalAngle':
      return [constraint.first, constraint.second];
    case 'fixedRadius':
      return [constraint.circle];
    case 'pointOn':
      return [constraint.point, constraint.object];
    case 'fixedPoint':
      return [constraint.point];
    default:
      return [];
  }
}

/* -------------------------------- workspace -------------------------------- */

export function loadWorkingBoard(): GeometryDocument | null {
  try {
    const raw = window.localStorage.getItem(BOARD_KEY);
    if (!raw) return null;
    return sanitizeDocument(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveWorkingBoard(doc: GeometryDocument): boolean {
  try {
    window.localStorage.setItem(
      BOARD_KEY,
      JSON.stringify({ version: 3, doc, savedAt: new Date().toISOString() }),
    );
    return true;
  } catch {
    return false;
  }
}

/* --------------------------------- library --------------------------------- */

export function loadLibrary(): SavedBoard[] {
  try {
    const raw = window.localStorage.getItem(SAVED_BOARDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: SavedBoard[] = [];
    for (const item of parsed.slice(0, MAX_BOARDS)) {
      if (!isRecord(item)) continue;
      const id = text(item.id);
      if (!id || seen.has(id)) continue;
      const doc = sanitizeDocument(item.doc ?? item);
      if (!doc) continue;
      seen.add(id);
      out.push({
        id,
        name: text(item.name, doc.title).slice(0, 100) || 'Untitled construction',
        folderId: typeof item.folderId === 'string' ? item.folderId : null,
        savedAt: text(item.savedAt, new Date().toISOString()),
        doc,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveLibrary(boards: SavedBoard[]): boolean {
  try {
    window.localStorage.setItem(SAVED_BOARDS_KEY, JSON.stringify(boards.slice(0, MAX_BOARDS)));
    return true;
  } catch {
    return false;
  }
}

export function loadFolders(): BoardFolder[] {
  try {
    const raw = window.localStorage.getItem(LIBRARY_FOLDERS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: BoardFolder[] = [];
    const seen = new Set<string>();
    for (const item of parsed.slice(0, MAX_FOLDERS)) {
      if (!isRecord(item)) continue;
      const id = text(item.id);
      const name = text(item.name).slice(0, 60);
      if (!id || !name || seen.has(id)) continue;
      seen.add(id);
      out.push({ id, name });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveFolders(folders: BoardFolder[]): boolean {
  try {
    window.localStorage.setItem(LIBRARY_FOLDERS_KEY, JSON.stringify(folders.slice(0, MAX_FOLDERS)));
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
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeBoard(doc: GeometryDocument): string | null {
  try {
    const encoded = toBase64Url(JSON.stringify({ v: 3, doc }));
    return encoded.length <= 120000 ? encoded : null;
  } catch {
    return null;
  }
}

export function decodeBoard(encoded: string): GeometryDocument | null {
  try {
    const parsed: unknown = JSON.parse(fromBase64Url(encoded));
    if (!isRecord(parsed)) return null;
    return sanitizeDocument(parsed.doc ?? parsed);
  } catch {
    return null;
  }
}

export function shareParamFromHash(hash: string): string | null {
  const queryIndex = hash.indexOf('?');
  if (queryIndex < 0) return null;
  return new URLSearchParams(hash.slice(queryIndex + 1)).get('b');
}

export function shareUrlFor(doc: GeometryDocument): string | null {
  const encoded = encodeBoard(doc);
  if (!encoded) return null;
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/geometry-board?b=${encoded}`;
}

export function duplicateName(existing: string): string {
  const match = existing.match(/^(.*?)(?: \((\d+)\))?$/);
  const stem = match?.[1] ?? existing;
  const next = Number(match?.[2] ?? 1) + 1;
  return `${stem} (${next})`;
}
