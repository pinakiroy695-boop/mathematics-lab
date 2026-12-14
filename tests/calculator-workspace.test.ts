import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  DEFAULT_VIEWPORT,
  buildParams,
  buildStoredWorkspace,
  createInitialDoc,
  defaultSlider,
  docReducer,
  historyReducer,
  makeExpression,
  makeFolder,
  makeTable,
  makeTableRow,
  nextCurveColor,
} from '../src/calculator/state/workspace';
import {
  SAVED_GRAPHS_KEY,
  WORKSPACE_KEY,
  decodeShareLink,
  encodeShareLink,
  loadSavedGraphs,
  loadWorkspace,
  sanitizeDoc,
  sanitizeSliders,
  saveSavedGraphs,
  saveWorkspace,
} from '../src/calculator/state/storage';
import { parseTableCsv, tableToCsv } from '../src/calculator/engine/csv';
import type { SavedGraph } from '../src/calculator/types';
import type { HistoryState } from '../src/calculator/state/workspace';

function emptyHistory(): HistoryState {
  return { past: [], present: createInitialDoc(), future: [] };
}

describe('workspace history', () => {
  it('undoes and redoes document edits without touching the other direction', () => {
    const initial = emptyHistory();
    const expression = makeExpression('y = x + 1', []);
    const afterAdd = historyReducer(initial, {
      type: 'doc',
      action: { type: 'addExpression', expression },
    });
    expect(afterAdd.present.expressions).toHaveLength(2);
    expect(afterAdd.past).toHaveLength(1);
    expect(afterAdd.future).toHaveLength(0);

    const afterUndo = historyReducer(afterAdd, { type: 'undo' });
    expect(afterUndo.present.expressions).toHaveLength(1);
    expect(afterUndo.future).toHaveLength(1);

    const afterRedo = historyReducer(afterUndo, { type: 'redo' });
    expect(afterRedo.present.expressions).toHaveLength(2);
  });

  it('folds consecutive edits of the same field into one undo step', () => {
    const initial = emptyHistory();
    const id = initial.present.expressions[0].id;
    const first = historyReducer(initial, {
      type: 'doc',
      action: { type: 'updateExpression', id, patch: { input: 'y = x + 1' } },
      coalesce: 'expression:input',
    });
    const second = historyReducer(first, {
      type: 'doc',
      action: { type: 'updateExpression', id, patch: { input: 'y = x + 2' } },
      coalesce: 'expression:input',
    });
    expect(second.past).toHaveLength(1);
    expect(second.present.expressions[0].input).toBe('y = x + 2');
    expect(historyReducer(second, { type: 'undo' }).present.expressions[0].input).toBe('y = x^2 - 4');
  });

  it('keeps differently keyed edits as separate undo steps', () => {
    const initial = emptyHistory();
    const id = initial.present.expressions[0].id;
    const first = historyReducer(initial, {
      type: 'doc',
      action: { type: 'updateExpression', id, patch: { input: 'y = x + 1' } },
      coalesce: 'input',
    });
    const second = historyReducer(first, {
      type: 'doc',
      action: { type: 'updateExpression', id, patch: { label: 'Line' } },
      coalesce: 'label',
    });
    expect(second.past).toHaveLength(2);
  });

  it('does not create undo steps for transient viewport changes', () => {
    const initial = emptyHistory();
    const after = historyReducer(initial, {
      type: 'doc',
      action: {
        type: 'setViewport',
        viewport: { xMin: -5, xMax: 5, yMin: -4, yMax: 4 },
      },
    });
    expect(after.past).toHaveLength(0);
    expect(after.present.viewport.xMax).toBe(5);
  });

  it('ungroups expressions when their folder is deleted', () => {
    const doc = createInitialDoc();
    const folder = makeFolder('Quadratics');
    const expression = makeExpression('y = x^2', [], { folderId: folder.id });
    const withFolder = docReducer(doc, { type: 'addFolder', folder });
    const added = docReducer(withFolder, { type: 'addExpression', expression });
    const removed = docReducer(added, { type: 'deleteFolder', id: folder.id });
    expect(removed.folders).toHaveLength(0);
    expect(removed.expressions.find((item) => item.id === expression.id)?.folderId).toBeNull();
  });

  it('moves expressions only within their group', () => {
    const doc = createInitialDoc();
    const folder = makeFolder('Group');
    const insideA = makeExpression('y = x', [], { folderId: folder.id });
    const insideB = makeExpression('y = 2x', [], { folderId: folder.id });
    const withFolder = docReducer(doc, { type: 'addFolder', folder });
    const addedA = docReducer(withFolder, { type: 'addExpression', expression: insideA });
    const addedB = docReducer(addedA, { type: 'addExpression', expression: insideB });
    const moved = docReducer(addedB, {
      type: 'moveExpression',
      id: insideB.id,
      direction: -1,
    });
    const groupOrder = moved.expressions
      .filter((expression) => expression.folderId === folder.id)
      .map((expression) => expression.id);
    expect(groupOrder).toEqual([insideB.id, insideA.id]);
    expect(moved.expressions.filter((expression) => !expression.folderId)).toHaveLength(1);
  });
});

describe('workspace persistence', () => {
  it('sanitises malformed documents instead of throwing', () => {
    const sanitized = sanitizeDoc({
      expressions: [
        { id: 'a', input: 'y = x', color: 'not-a-colour', visible: 'yes' },
        { id: 'a', input: 'y = 2x' },
        { id: 'b', input: 'y = x^2', folderId: 'missing-folder', tMin: 'nope' },
      ],
      folders: [{ id: 'known', name: '  ', collapsed: 'false' }],
      tables: [
        {
          id: 't',
          title: 'Data',
          color: 'rust',
          rows: [{ id: 'r1', x: 1, y: '2' }, { id: 'r2', x: 3, y: 4 }],
        },
      ],
      viewport: { xMin: 2, xMax: -2, yMin: 0, yMax: 1 },
      settings: { showGrid: false, shadingOpacity: 4 },
      angleMode: 'turns',
    });
    expect(sanitized).not.toBeNull();
    expect(sanitized?.expressions).toHaveLength(2);
    expect(sanitized?.expressions.find((item) => item.id === 'a')?.visible).toBe(true);
    expect(sanitized?.expressions.find((item) => item.id === 'b')?.folderId).toBeNull();
    expect(sanitized?.folders[0].name).toBe('Group');
    expect(sanitized?.viewport).toEqual(DEFAULT_VIEWPORT);
    expect(sanitized?.settings.showGrid).toBe(false);
    expect(sanitized?.settings.shadingOpacity).toBe(0.4);
    expect(sanitized?.angleMode).toBe('rad');
    expect(sanitized?.tables[0].rows[0]).toMatchObject({ x: '1', y: '2' });
  });

  it('preserves empty editor rows and clears unknown folder references', () => {
    const sanitized = sanitizeDoc({
      expressions: [{ id: 'a', input: 'y = x', folderId: 'nope' }],
      folders: [],
      tables: [
        {
          id: 't',
          rows: [
            { id: 'r1', x: '', y: '' },
            { id: 'r2', x: 1, y: 2 },
          ],
          folderId: 'nope',
        },
      ],
    });
    expect(sanitized?.expressions[0].folderId).toBeNull();
    expect(sanitized?.tables[0].folderId).toBeNull();
    expect(sanitized?.tables[0].rows).toHaveLength(2);
  });

  it('validates slider ranges and clamps values', () => {
    const sliders = sanitizeSliders({
      a: { value: 50, min: -1, max: 1, step: 0.1, speed: 1, playing: true },
      b: { value: 1, min: 2, max: 1, step: 0.1, speed: 1 },
      c: { value: 1, min: 0, max: 1, step: 0, speed: 1 },
      '2bad': { value: 1, min: 0, max: 2, step: 1, speed: 1 },
    });
    expect(sliders.a?.value).toBe(1);
    expect(sliders.a?.playing).toBe(false);
    expect(sliders.b).toBeUndefined();
    expect(sliders.c).toBeUndefined();
    expect(sliders['2bad']).toBeUndefined();
  });

  it('round-trips a workspace through a share link', () => {
    const doc = createInitialDoc();
    const table = makeTable('slate', 'Measurements');
    table.rows = [makeTableRow('1', '2'), makeTableRow('2', '4')];
    const workspace = buildStoredWorkspace(
      { ...doc, tables: [table] },
      { a: defaultSlider(2) },
    );
    const encoded = encodeShareLink(workspace);
    expect(encoded).toBeTruthy();
    const decoded = encoded ? decodeShareLink(encoded) : null;
    expect(decoded?.doc.expressions[0].input).toBe('y = x^2 - 4');
    expect(decoded?.doc.tables[0].rows).toHaveLength(2);
    expect(decoded?.sliders.a?.value).toBe(2);
  });

  it('reads back saved workspaces and ignores corrupted saved graphs', () => {
    const workspace = buildStoredWorkspace(createInitialDoc(), {});
    expect(saveWorkspace(workspace)).toBe(true);
    expect(loadWorkspace()?.doc.expressions).toHaveLength(1);
    window.localStorage.setItem(WORKSPACE_KEY, '{not json');
    expect(loadWorkspace()).toBeNull();

    const saved = [
      {
        id: 'graph-1',
        name: 'Parabola',
        savedAt: new Date().toISOString(),
        workspace,
      },
      { id: 'graph-2', name: 'Broken', savedAt: 'now', workspace: { nope: true } },
    ] as unknown as SavedGraph[];
    expect(saveSavedGraphs(saved)).toBe(true);
    expect(loadSavedGraphs()).toHaveLength(1);
    window.localStorage.setItem(SAVED_GRAPHS_KEY, '[]');
    expect(loadSavedGraphs()).toEqual([]);
  });

  it('merges free parameters and named constants deterministically', () => {
    const analysis = {
      parsed: new Map(),
      definitions: new Map(),
      constants: { k: 5 },
      parameters: [
        { name: 'a', expressions: ['e1'] },
        { name: 'k', expressions: [], constant: true, value: 5 },
      ],
      errorCount: 0,
    };
    const params = buildParams(analysis, { a: defaultSlider(3), k: defaultSlider(99) });
    expect(params.a).toBe(3);
    expect(params.k).toBe(5);
  });

  it('assigns a distinct palette colour until the palette is exhausted', () => {
    const used = ['ink', 'slate'];
    expect(nextCurveColor(used)).toBe('rust');
    expect(nextCurveColor([])).toBe('ink');
    expect(nextCurveColor(['ink', 'slate', 'rust', 'olive', 'plum', 'ochre'])).toBe('ink');
  });

  it('keeps default settings immutable across documents', () => {
    const first = createInitialDoc();
    first.settings.showGrid = false;
    expect(DEFAULT_SETTINGS.showGrid).toBe(true);
    expect(DEFAULT_VIEWPORT.xMax).toBeGreaterThan(DEFAULT_VIEWPORT.xMin);
  });
});

describe('CSV tables', () => {
  it('parses a header and reports invalid lines instead of discarding them silently', () => {
    const result = parseTableCsv(
      'x,y\n1,2\n2,4\nnot-a-number,5\n6\n\n' +
        '"7","8"\n',
    );
    expect(result.headerSkipped).toBe(true);
    expect(result.rows).toHaveLength(3);
    expect(result.rows.map((row) => [row.x, row.y])).toEqual([
      ['1', '2'],
      ['2', '4'],
      ['7', '8'],
    ]);
    expect(result.invalid).toHaveLength(2);
    expect(result.invalid[0]).toContain('Line 4');
    expect(result.invalid[1]).toContain('Line 5');
  });

  it('detects tab-separated data and preserves quoted commas', () => {
    const tabbed = parseTableCsv('x\ty\n1\t2\n3\t4');
    expect(tabbed.rows).toHaveLength(2);
    expect(tabbed.rows[1].y).toBe('4');

    // A quoted comma-decimal is preserved in the diagnostic, not guessed at.
    const quoted = parseTableCsv('x,y\n"1","2,5"');
    expect(quoted.rows).toHaveLength(0);
    expect(quoted.invalid[0]).toContain('2,5');
  });

  it('exports a stable CSV header and escapes reserved characters', () => {
    const table = makeTable('ink', 'Values');
    table.rows = [makeTableRow('1', '2,5'), makeTableRow('"x"', '3')];
    const csv = tableToCsv(table);
    expect(csv.split('\n')[0]).toBe('x,y');
    expect(csv).toContain('1,"2,5"');
    expect(csv).toContain('"""x""",3');
  });

  it('stops at the configured row limit and records why', () => {
    const text = ['0,0', '1,1', '2,2', '3,3'].join('\n');
    const result = parseTableCsv(text, 2);
    expect(result.rows).toHaveLength(2);
    expect(result.invalid.length).toBeGreaterThanOrEqual(2);
    expect(result.invalid[0]).toContain('limit');
  });
});
