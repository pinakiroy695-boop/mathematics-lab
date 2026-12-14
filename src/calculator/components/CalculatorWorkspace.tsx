import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  AngleMode,
  AnalysisOverlay,
  GraphExpression,
  GraphSettings,
  GraphTable,
  SavedGraph,
  SliderState,
  StoredWorkspace,
  TableRow,
  Viewport,
} from '../types';
import { analyseWorkspace } from '../engine/classify';
import { formatCoordinate } from '../engine/format';
import {
  CURVE_PALETTE,
  buildParams,
  buildStoredWorkspace,
  createInitialDoc,
  defaultSlider,
  graphTitle,
  historyReducer,
  makeExpression,
  makeFolder,
  makeId,
  makeTable,
  makeTableRow,
  nextCurveColor,
} from '../state/workspace';
import {
  decodeShareLink,
  loadSavedGraphs,
  loadWorkspace,
  saveSavedGraphs,
  saveWorkspace,
  shareParamFromHash,
  shareUrlFor,
} from '../state/storage';
import {
  downloadText,
  exportCanvasPng,
  exportTablesCsv,
  printCanvas,
  safeFileName,
} from '../state/files';
import { GraphCanvas, GraphCanvasHandle } from './GraphCanvas';
import { ExpressionEditor } from './ExpressionEditor';
import { MathKeypad } from './MathKeypad';
import { SlidersPanel } from './SlidersPanel';
import { TablesPanel } from './TablesPanel';
import { AnalysisPanel } from './AnalysisPanel';
import { DataPanel } from './DataPanel';
import { SettingsPanel } from './SettingsPanel';
import { SaveDialog, ShareDialog, ShortcutsDialog } from './CalculatorDialogs';
import { Icon } from '../../components/ui';

type RightTab = 'analysis' | 'data' | 'settings';
type Dialog = 'shortcuts' | 'save' | 'share' | null;
type Notice = { tone: 'ok' | 'warn'; text: string };

const EXAMPLES: { group: string; items: { label: string; input: string }[] }[] = [
  {
    group: 'Algebra',
    items: [
      { label: 'Line', input: 'y = 2x + 3' },
      { label: 'Quadratic with roots', input: 'y = x^2 - 4' },
      { label: 'Cubic', input: 'y = x^3 - 3x' },
      { label: 'Rational function', input: 'y = 1 / (x - 2)' },
      { label: 'Absolute value', input: 'y = |x - 3|' },
      { label: 'Piecewise', input: 'y = {x < 0: -x, x >= 0: x}' },
    ],
  },
  {
    group: 'Geometry and curves',
    items: [
      { label: 'Circle', input: 'x^2 + y^2 = 25' },
      { label: 'Ellipse', input: 'x^2/9 + y^2/4 = 1' },
      { label: 'Parametric circle', input: '(2cos(t), 2sin(t))' },
      { label: 'Polar rose', input: 'r = 3sin(2θ)' },
      { label: 'Half-plane', input: 'y <= 2x + 1' },
    ],
  },
  {
    group: 'Functions and data',
    items: [
      { label: 'Sine wave', input: 'y = sin(x)' },
      { label: 'Exponential decay', input: 'y = e^(-0.3x)' },
      { label: 'Function definition', input: 'f(x) = x^2 - 2x' },
      { label: 'Sequence', input: 'a_n = n^2' },
    ],
  },
];

const DEFAULT_SLIDER_VALUE = 1;

function loadInitialWorkspace(): { workspace: StoredWorkspace; shared: boolean } {
  const share = typeof window === 'undefined' ? null : shareParamFromHash(window.location.hash);
  if (share) {
    const shared = decodeShareLink(share);
    if (shared) return { workspace: shared, shared: true };
  }
  return {
    workspace: loadWorkspace() ?? buildStoredWorkspace(createInitialDoc(), {}),
    shared: false,
  };
}

function ToolButton({
  icon,
  label,
  onClick,
  disabled = false,
  active = false,
  className = '',
  showLabel = false,
  text,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  className?: string;
  showLabel?: boolean;
  text?: string;
}) {
  return (
    <button
      type="button"
      className={`calc-tool ${active ? 'is-active' : ''} ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
    >
      <Icon name={icon} size={16} />
      {showLabel ? <span className="calc-tool__label">{text ?? label}</span> : null}
    </button>
  );
}

export function CalculatorWorkspace() {
  const [initial] = useState(loadInitialWorkspace);
  const [history, dispatch] = useReducer(historyReducer, initial.workspace.doc, (doc) => ({
    past: [],
    present: doc,
    future: [],
  }));
  const doc = history.present;
  const [sliders, setSliders] = useState<Record<string, SliderState>>(initial.workspace.sliders);
  const [selectedId, setSelectedId] = useState<string | null>(doc.expressions[0]?.id ?? null);
  const [autoFocusId, setAutoFocusId] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<AnalysisOverlay>({ markers: [] });
  const [rightTab, setRightTab] = useState<RightTab>('analysis');
  const [rightCollapsed, setRightCollapsed] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1480px)').matches,
  );
  const [leftCollapsed, setLeftCollapsed] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches,
  );
  const [dialog, setDialog] = useState<Dialog>(null);
  const [maximized, setMaximized] = useState(true);
  const [savedGraphs, setSavedGraphs] = useState<SavedGraph[]>(() => loadSavedGraphs());
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saveState, setSaveState] = useState<'saving' | 'saved' | 'error'>('saved');
  const [draft, setDraft] = useState('');
  const graphRef = useRef<GraphCanvasHandle>(null);
  const inputRefs = useRef(new Map<string, HTMLInputElement>());
  const activeEditor = useRef<{ id: string; start: number; end: number } | null>(null);
  const directions = useRef<Record<string, 1 | -1>>({});
  const sharedNoticeShown = useRef(false);

  const analysis = useMemo(() => analyseWorkspace(doc.expressions), [doc.expressions]);
  const params = useMemo(() => buildParams(analysis, sliders), [analysis, sliders]);
  const freeParameters = useMemo(
    () => analysis.parameters.filter((parameter) => !parameter.constant),
    [analysis.parameters],
  );
  const selectedExpression = doc.expressions.find((expression) => expression.id === selectedId);
  const selectedParsed = selectedId ? analysis.parsed.get(selectedId) : undefined;
  const allColors = useMemo(
    () => [...doc.expressions.map((expression) => expression.color), ...doc.tables.map((table) => table.color)],
    [doc.expressions, doc.tables],
  );

  const closeDialog = useCallback(() => setDialog(null), []);
  const narrowViewport = () =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 1040px)').matches;

  const toggleLeftPanel = useCallback(() => {
    setLeftCollapsed((collapsed) => {
      const next = !collapsed;
      if (!next && narrowViewport()) setRightCollapsed(true);
      return next;
    });
  }, []);

  const toggleRightPanel = useCallback(() => {
    setRightCollapsed((collapsed) => {
      const next = !collapsed;
      if (!next && narrowViewport()) setLeftCollapsed(true);
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(max-width: 1040px)');
    const onChange = () => {
      // Overlaid panels must never stack on top of each other on a phone.
      if (query.matches) {
        setRightCollapsed(true);
        setLeftCollapsed(true);
      }
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const latestWorkspace = useRef({ doc, sliders });
  latestWorkspace.current = { doc, sliders };

  useEffect(
    () => () => {
      saveWorkspace(buildStoredWorkspace(latestWorkspace.current.doc, latestWorkspace.current.sliders));
    },
    [],
  );

  useEffect(() => {
    if (initial.shared && !sharedNoticeShown.current) {
      sharedNoticeShown.current = true;
      setNotice({ tone: 'ok', text: 'Opened from a shared link. Save it to keep a copy in this browser.' });
    }
  }, [initial.shared]);

  useEffect(() => {
    if (selectedId && !doc.expressions.some((expression) => expression.id === selectedId)) {
      setSelectedId(doc.expressions[0]?.id ?? null);
      setOverlay({ markers: [] });
    }
  }, [doc.expressions, selectedId]);

  useEffect(() => {
    setSliders((previous) => {
      let changed = false;
      const next = { ...previous };
      for (const parameter of freeParameters) {
        if (!next[parameter.name]) {
          next[parameter.name] = defaultSlider(DEFAULT_SLIDER_VALUE);
          changed = true;
        }
      }
      return changed ? next : previous;
    });
  }, [freeParameters]);

  const hasPlaying = Object.values(sliders).some((slider) => slider.playing);
  useEffect(() => {
    if (!hasPlaying) return;
    const timer = window.setInterval(() => {
      setSliders((previous) => {
        let changed = false;
        const next = { ...previous };
        for (const [name, slider] of Object.entries(previous)) {
          if (!slider.playing) continue;
          const direction = directions.current[name] ?? 1;
          let value = slider.value + slider.step * slider.speed * 0.45 * direction;
          if (value >= slider.max) {
            value = slider.max;
            directions.current[name] = -1;
          } else if (value <= slider.min) {
            value = slider.min;
            directions.current[name] = 1;
          }
          next[name] = { ...slider, value };
          changed = true;
        }
        return changed ? next : previous;
      });
    }, 50);
    return () => window.clearInterval(timer);
  }, [hasPlaying]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 7000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // The calculator opens over the page chrome. Make the covered navigation
  // unreachable by keyboard until it is minimized again.
  useEffect(() => {
    if (typeof document === 'undefined' || !maximized) return;
    const background = [
      document.querySelector('.sidebar'),
      document.querySelector('.skip-link'),
      document.querySelector('.mobile-bar'),
    ].filter((element): element is HTMLElement => element instanceof HTMLElement);
    background.forEach((element) => element.setAttribute('inert', ''));
    return () => {
      background.forEach((element) => element.removeAttribute('inert'));
    };
  }, [maximized]);

  useEffect(() => {
    setSaveState('saving');
    const timer = window.setTimeout(() => {
      const ok = saveWorkspace(buildStoredWorkspace(doc, sliders));
      setSaveState(ok ? 'saved' : 'error');
      if (!ok) {
        setNotice({ tone: 'warn', text: 'This graph could not be saved. Browser storage may be full or unavailable.' });
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [doc, sliders]);

  const registerInput = useCallback((id: string, element: HTMLInputElement | null) => {
    if (element) inputRefs.current.set(id, element);
    else inputRefs.current.delete(id);
  }, []);

  const focusEditor = useCallback((id: string, caret?: number) => {
    window.requestAnimationFrame(() => {
      const input = inputRefs.current.get(id);
      if (!input) return;
      input.focus();
      const position = caret ?? input.value.length;
      input.setSelectionRange(position, position);
      activeEditor.current = { id, start: position, end: position };
    });
  }, []);

  const selectExpression = useCallback((id: string | null) => {
    setSelectedId(id);
    setOverlay({ markers: [] });
  }, []);

  const updateExpression = useCallback(
    (id: string, patch: Partial<Omit<GraphExpression, 'id'>>, coalesceKey?: string) => {
      const textEdit =
        'input' in patch || 'label' in patch || 'tMin' in patch || 'tMax' in patch;
      dispatch({
        type: 'doc',
        action: { type: 'updateExpression', id, patch },
        coalesce:
          coalesceKey ??
          (textEdit ? `expression:${id}:${Object.keys(patch).sort().join(',')}` : undefined),
      });
    },
    [],
  );

  const addExpression = useCallback(
    (input = '', focus = true) => {
      const expression = makeExpression(input, allColors);
      dispatch({ type: 'doc', action: { type: 'addExpression', expression } });
      setSelectedId(expression.id);
      setOverlay({ markers: [] });
      if (focus) {
        setAutoFocusId(expression.id);
        focusEditor(expression.id);
      } else {
        setAutoFocusId(null);
      }
      return expression.id;
    },
    [allColors, focusEditor],
  );

  const deleteExpression = useCallback(
    (id: string) => {
      const index = doc.expressions.findIndex((expression) => expression.id === id);
      if (index < 0) return;
      const next = doc.expressions[index + 1] ?? doc.expressions[index - 1] ?? null;
      dispatch({ type: 'doc', action: { type: 'deleteExpression', id } });
      if (selectedId === id) setSelectedId(next?.id ?? null);
      setOverlay({ markers: [] });
      inputRefs.current.delete(id);
    },
    [doc.expressions, selectedId],
  );

  const duplicateExpression = useCallback(
    (id: string) => {
      const source = doc.expressions.find((expression) => expression.id === id);
      if (!source) return;
      const copy = makeExpression(source.input, allColors, {
        folderId: source.folderId ?? null,
        label: source.label ? `${source.label} copy` : undefined,
        tMin: source.tMin,
        tMax: source.tMax,
      });
      dispatch({ type: 'doc', action: { type: 'addExpression', expression: copy, afterId: id } });
      setSelectedId(copy.id);
      setAutoFocusId(copy.id);
      focusEditor(copy.id);
    },
    [allColors, doc.expressions, focusEditor],
  );

  const moveExpression = useCallback((id: string, direction: -1 | 1) => {
    dispatch({ type: 'doc', action: { type: 'moveExpression', id, direction } });
  }, []);

  const cycleColor = useCallback(
    (id: string) => {
      const expression = doc.expressions.find((candidate) => candidate.id === id);
      if (!expression) return;
      const index = CURVE_PALETTE.findIndex((entry) => entry.id === expression.color);
      const next = CURVE_PALETTE[(index + 1) % CURVE_PALETTE.length];
      updateExpression(id, { color: next.id });
    },
    [doc.expressions, updateExpression],
  );

  const insertToken = useCallback(
    (token: string) => {
      const active = activeEditor.current;
      let id = active?.id ?? selectedId ?? doc.expressions[0]?.id ?? null;
      let input = id ? inputRefs.current.get(id) : null;

      if (!id || !input) {
        id = addExpression(token);
        const newId = id;
        focusEditor(newId);
        return;
      }

      const current = input.value;
      const start =
        active && active.id === id
          ? Math.min(active.start, current.length)
          : current.length;
      const end =
        active && active.id === id
          ? Math.min(active.end, current.length)
          : start;
      let text = token;
      let caret = start + token.length;
      if (token === '()' || token === '||' || token === '{}') {
        text = token;
        caret = start + 1;
      }
      const nextValue = current.slice(0, start) + text + current.slice(end);
      updateExpression(id, { input: nextValue });
      setOverlay({ markers: [] });
      focusEditor(id, caret);
    },
    [addExpression, doc.expressions, focusEditor, selectedId, updateExpression],
  );

  const revealExpressions = useCallback(() => {
    if (narrowViewport()) {
      setRightCollapsed(true);
      setLeftCollapsed(false);
    }
  }, []);

  const addExpressionFromToolbar = useCallback(() => {
    revealExpressions();
    addExpression('', true);
  }, [addExpression, revealExpressions]);

  const addTable = useCallback(() => {
    const table = makeTable(nextCurveColor(allColors), `Table ${doc.tables.length + 1}`);
    dispatch({ type: 'doc', action: { type: 'addTable', table } });
    setNotice({ tone: 'ok', text: `${table.title} added. Type x and y values to plot it.` });
  }, [allColors, doc.tables.length]);

  const addTableFromToolbar = useCallback(() => {
    revealExpressions();
    addTable();
  }, [addTable, revealExpressions]);

  const updateTable = useCallback(
    (id: string, patch: Partial<Omit<GraphTable, 'id'>>) => {
      dispatch({
        type: 'doc',
        action: { type: 'updateTable', id, patch },
        coalesce: 'title' in patch ? `table:${id}:title` : undefined,
      });
    },
    [],
  );

  const setTableRows = useCallback((id: string, rows: TableRow[], coalesceKey?: string) => {
    dispatch({
      type: 'doc',
      action: { type: 'setTableRows', id, rows },
      coalesce: coalesceKey,
    });
  }, []);

  const updateTableRow = useCallback(
    (tableId: string, rowId: string, field: 'x' | 'y', value: string) => {
      const table = doc.tables.find((candidate) => candidate.id === tableId);
      if (!table) return;
      setTableRows(
        tableId,
        table.rows.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)),
        `cell:${tableId}:${rowId}:${field}`,
      );
    },
    [doc.tables, setTableRows],
  );

  const addTableRow = useCallback(
    (tableId: string) => {
      const table = doc.tables.find((candidate) => candidate.id === tableId);
      if (!table) return;
      setTableRows(tableId, [...table.rows, makeTableRow()]);
    },
    [doc.tables, setTableRows],
  );

  const deleteTableRow = useCallback(
    (tableId: string, rowId: string) => {
      const table = doc.tables.find((candidate) => candidate.id === tableId);
      if (!table) return;
      setTableRows(
        tableId,
        table.rows.filter((row) => row.id !== rowId),
      );
    },
    [doc.tables, setTableRows],
  );

  const importTable = useCallback(
    (title: string, rows: TableRow[]) => {
      const table = makeTable(nextCurveColor(allColors), title);
      table.rows = rows;
      dispatch({ type: 'doc', action: { type: 'addTable', table } });
    },
    [allColors],
  );

  const movePoint = useCallback(
    (id: string, x: number, y: number) => {
      const parsed = analysis.parsed.get(id);
      const prefix = parsed?.kind === 'point' && parsed.name ? `${parsed.name} = ` : '';
      updateExpression(
        id,
        { input: `${prefix}(${formatCoordinate(x)}, ${formatCoordinate(y)})` },
        `point:${id}`,
      );
    },
    [analysis, updateExpression],
  );

  const changeSliderValue = useCallback((name: string, value: number) => {
    setSliders((previous) => {
      const slider = previous[name];
      if (!slider) return previous;
      return {
        ...previous,
        [name]: {
          ...slider,
          value: Math.min(slider.max, Math.max(slider.min, value)),
        },
      };
    });
  }, []);

  const toggleSliderPlay = useCallback((name: string) => {
    directions.current[name] = 1;
    setSliders((previous) => {
      const slider = previous[name] ?? defaultSlider(DEFAULT_SLIDER_VALUE);
      return { ...previous, [name]: { ...slider, playing: !slider.playing } };
    });
  }, []);

  const configureSlider = useCallback(
    (name: string, patch: Partial<Pick<SliderState, 'min' | 'max' | 'step' | 'speed'>>) => {
      setSliders((previous) => {
        const slider = previous[name] ?? defaultSlider(DEFAULT_SLIDER_VALUE);
        const next = { ...slider, ...patch };
        if (!(next.max > next.min) || !(next.step > 0)) return previous;
        next.value = Math.min(next.max, Math.max(next.min, next.value));
        return { ...previous, [name]: next };
      });
    },
    [],
  );

  const resetSlider = useCallback((name: string) => {
    setSliders((previous) => ({
      ...previous,
      [name]: { ...defaultSlider(DEFAULT_SLIDER_VALUE), playing: false },
    }));
  }, []);

  const handleSave = useCallback(
    (name: string) => {
      const workspace = buildStoredWorkspace(doc, sliders);
      const entry: SavedGraph = {
        id: makeId('graph'),
        name,
        savedAt: new Date().toISOString(),
        workspace,
      };
      const next = [entry, ...savedGraphs].slice(0, 40);
      setSavedGraphs(next);
      const ok = saveSavedGraphs(next) && saveWorkspace(workspace);
      setNotice({
        tone: ok ? 'ok' : 'warn',
        text: ok ? `Saved "${name}" in this browser.` : 'Saving failed. Browser storage may be full.',
      });
    },
    [doc, savedGraphs, sliders],
  );

  const handleOpenSaved = useCallback((id: string) => {
    const saved = savedGraphs.find((candidate) => candidate.id === id);
    if (!saved) return;
    dispatch({ type: 'reset', doc: saved.workspace.doc });
    setSliders(saved.workspace.sliders);
    setSelectedId(saved.workspace.doc.expressions[0]?.id ?? null);
    setOverlay({ markers: [] });
    setDialog(null);
    setNotice({ tone: 'ok', text: `Opened "${saved.name}".` });
  }, [savedGraphs]);

  const handleDeleteSaved = useCallback(
    (id: string) => {
      const next = savedGraphs.filter((saved) => saved.id !== id);
      setSavedGraphs(next);
      saveSavedGraphs(next);
    },
    [savedGraphs],
  );

  const handleDuplicateSaved = useCallback(
    (id: string) => {
      const saved = savedGraphs.find((candidate) => candidate.id === id);
      if (!saved) return;
      const copy: SavedGraph = {
        ...saved,
        id: makeId('graph'),
        name: `${saved.name} copy`.slice(0, 100),
        savedAt: new Date().toISOString(),
      };
      const next = [copy, ...savedGraphs].slice(0, 40);
      setSavedGraphs(next);
      saveSavedGraphs(next);
    },
    [savedGraphs],
  );

  const handleRenameSaved = useCallback(
    (id: string, name: string) => {
      const next = savedGraphs.map((saved) =>
        saved.id === id ? { ...saved, name: name.slice(0, 100) } : saved,
      );
      setSavedGraphs(next);
      saveSavedGraphs(next);
    },
    [savedGraphs],
  );

  const openShare = useCallback(() => {
    const url = shareUrlFor(buildStoredWorkspace(doc, sliders));
    setShareUrl(url);
    setDialog('share');
    if (!url) {
      setNotice({ tone: 'warn', text: 'This graph is too large for a share link. Save or export it instead.' });
    }
  }, [doc, sliders]);

  const exportAs = useCallback(
    async (kind: 'png' | 'csv' | 'expressions' | 'print') => {
      if (kind === 'png' || kind === 'print') {
        const canvas = graphRef.current?.getCanvas();
        if (!canvas) {
          setNotice({ tone: 'warn', text: 'The graph is not ready to export yet.' });
          return;
        }
        if (kind === 'png') {
          const ok = await exportCanvasPng(canvas, graphTitle(doc));
          setNotice(ok ? { tone: 'ok', text: 'Graph exported as PNG.' } : { tone: 'warn', text: 'The image could not be exported.' });
        } else {
          const ok = printCanvas(canvas, graphTitle(doc));
          if (!ok) setNotice({ tone: 'warn', text: 'The print window was blocked by the browser.' });
        }
        return;
      }
      if (kind === 'csv') {
        if (doc.tables.length === 0) {
          setNotice({ tone: 'warn', text: 'Add a table before exporting data as CSV.' });
          return;
        }
        const ok = exportTablesCsv(doc.tables, graphTitle(doc));
        setNotice(ok ? { tone: 'ok', text: 'Tables exported as CSV.' } : { tone: 'warn', text: 'The CSV could not be exported.' });
        return;
      }
      const lines = doc.expressions
        .filter((expression) => expression.input.trim())
        .map((expression) => (expression.label ? `${expression.label}: ${expression.input}` : expression.input));
      if (lines.length === 0) {
        setNotice({ tone: 'warn', text: 'There are no expressions to export.' });
        return;
      }
      const ok = downloadText(
        safeFileName(graphTitle(doc), 'txt'),
        lines.join('\n'),
        'text/plain',
      );
      setNotice(ok ? { tone: 'ok', text: 'Expressions exported as a text file.' } : { tone: 'warn', text: 'The file could not be created.' });
    },
    [doc],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target !== null &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (event.key === 'F11') {
        event.preventDefault();
        setMaximized(true);
        return;
      }
      if (event.key === 'Escape' && dialog) {
        setDialog(null);
        return;
      }
      if (event.key === 'Escape' && maximized) {
        event.preventDefault();
        setMaximized(false);
        return;
      }
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key === 'Enter') {
        event.preventDefault();
        addExpressionFromToolbar();
        return;
      }
      if (!typing && mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) dispatch({ type: 'redo' });
        else dispatch({ type: 'undo' });
        return;
      }
      if (!typing && mod && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        dispatch({ type: 'redo' });
        return;
      }
      if (typing || dialog) return;
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId) {
        event.preventDefault();
        deleteExpression(selectedId);
        return;
      }
      if (event.key === '[') {
        event.preventDefault();
        setLeftCollapsed((value) => !value);
        return;
      }
      if (event.key === ']') {
        event.preventDefault();
        setRightCollapsed((value) => !value);
        return;
      }
      if (event.key === '?') {
        event.preventDefault();
        setDialog('shortcuts');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addExpressionFromToolbar, deleteExpression, dialog, maximized, selectedId]);

  const errors = analysis.errorCount;
  const saveLabel =
    saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Not saved' : 'Saved locally';

  return (
    <div className={`calc-shell ${leftCollapsed ? 'left-collapsed' : ''} ${rightCollapsed ? 'right-collapsed' : ''} ${maximized ? 'calc-shell--maximized' : ''}`.trim()}>
      <div className="calc-toolbar" role="toolbar" aria-label="Graphing calculator toolbar">
        <div className="calc-toolbar__group">
          <button type="button" className="calc-tool calc-tool--text" onClick={addExpressionFromToolbar} title="Add expression (Ctrl / ⌘ + Enter)">
            <Icon name="plus" size={15} />
            <span>Expression</span>
          </button>
          <button type="button" className="calc-tool calc-tool--text" onClick={addTableFromToolbar} title="Add a data table">
            <Icon name="table" size={15} />
            <span>Table</span>
          </button>
          <ToolButton
            icon="layers"
            label="New group"
            onClick={() => {
              revealExpressions();
              dispatch({ type: 'doc', action: { type: 'addFolder', folder: makeFolder(`Group ${doc.folders.length + 1}`) } });
            }}
          />
          <div className="calc-tool-sep" aria-hidden="true" />
          <ToolButton icon="undo" label="Undo" onClick={() => dispatch({ type: 'undo' })} disabled={history.past.length === 0} />
          <ToolButton icon="redo" label="Redo" onClick={() => dispatch({ type: 'redo' })} disabled={history.future.length === 0} />
        </div>

        <div className="calc-toolbar__group calc-toolbar__group--center">
          <details className="calc-dropdown">
            <summary className="calc-tool calc-tool--text" title="Load an example">
              <Icon name="book" size={15} />
              <span>Examples</span>
            </summary>
            <div className="calc-dropdown__panel calc-examples">
              {EXAMPLES.map((group) => (
                <section key={group.group}>
                  <h3>{group.group}</h3>
                  {group.items.map((example) => (
                    <button
                      key={example.input}
                      type="button"
                      onClick={(event) => {
                        addExpression(example.input, false);
                        event.currentTarget.closest('details')?.removeAttribute('open');
                      }}
                    >
                      <span>{example.label}</span>
                      <code>{example.input}</code>
                    </button>
                  ))}
                </section>
              ))}
            </div>
          </details>
          <details className="calc-dropdown">
            <summary className="calc-tool calc-tool--text" title="Export or print">
              <Icon name="download" size={15} />
              <span>Export</span>
            </summary>
            <div className="calc-dropdown__panel calc-export-menu">
              <button type="button" onClick={() => void exportAs('png')}>
                Graph image <span>.png</span>
              </button>
              <button type="button" onClick={() => void exportAs('csv')}>
                Data tables <span>.csv</span>
              </button>
              <button type="button" onClick={() => void exportAs('expressions')}>
                Expressions <span>.txt</span>
              </button>
              <button type="button" onClick={() => void exportAs('print')}>
                Print graph
              </button>
            </div>
          </details>
          <ToolButton
            icon="share"
            label="Share link"
            onClick={openShare}
          />
          <ToolButton icon="save" label="Save graph" onClick={() => setDialog('save')} />
        </div>

        <div className="calc-toolbar__group calc-toolbar__group--right">
          <ToolButton icon="zoomIn" label="Zoom in" onClick={() => graphRef.current?.zoomIn()} />
          <ToolButton icon="zoomOut" label="Zoom out" onClick={() => graphRef.current?.zoomOut()} />
          <ToolButton icon="reset" label="Reset window" onClick={() => graphRef.current?.reset()} />
          <ToolButton icon="target" label="Go to origin" onClick={() => graphRef.current?.centerOrigin()} />
          <ToolButton icon="fit" label="Fit visible graphs" onClick={() => graphRef.current?.fit()} />
          <div className="calc-tool-sep" aria-hidden="true" />
          <ToolButton
            icon="settings"
            label="Graph settings"
            active={!rightCollapsed && rightTab === 'settings'}
            onClick={() => {
              setRightTab('settings');
              if (narrowViewport()) setLeftCollapsed(true);
              setRightCollapsed(false);
            }}
          />
          <ToolButton icon="keyboard" label="Keyboard shortcuts" onClick={() => setDialog('shortcuts')} />
          <ToolButton
            icon={maximized ? 'collapse' : 'expand'}
            label={maximized ? 'Minimize calculator (Esc)' : 'Maximize calculator (F11)'}
            onClick={() => setMaximized((value) => !value)}
            active={maximized}
          />
          <ToolButton
            icon="layers"
            label={leftCollapsed ? 'Show expressions panel' : 'Hide expressions panel'}
            active={!leftCollapsed}
            onClick={toggleLeftPanel}
            showLabel
            text="Expressions"
          />
          <ToolButton
            icon="sliders"
            label={rightCollapsed ? 'Analysis' : 'Hide analysis'}
            active={!rightCollapsed}
            onClick={toggleRightPanel}
            showLabel
            text="Analysis"
          />
        </div>
      </div>

      <div className="calc-body">
        {!leftCollapsed ? (
          <aside className="calc-panel calc-panel--left" aria-label="Expressions and data">
            <div className="calc-panel__head">
              <div>
                <span className="calc-panel__eyebrow">Expressions</span>
                <span className="calc-panel__count">{doc.expressions.length}</span>
              </div>
              <button
                type="button"
                className="calc-iconbtn"
                onClick={() => setLeftCollapsed(true)}
                aria-label="Hide expressions panel"
                title="Hide expressions panel"
              >
                <Icon name="collapse" size={14} />
              </button>
            </div>
            <form
              className="calc-add"
              onSubmit={(event) => {
                event.preventDefault();
                addExpression(draft.trim(), true);
                setDraft('');
              }}
            >
              <label className="sr-only" htmlFor="calc-new-expression">New expression</label>
              <input
                id="calc-new-expression"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Add y = x^2 - 4"
                spellCheck={false}
                autoComplete="off"
              />
              <button type="submit" aria-label="Add expression" title="Add expression">
                <Icon name="plus" size={16} />
              </button>
            </form>

            <div className="calc-panel__scroll">
              <ExpressionEditor
                expressions={doc.expressions}
                folders={doc.folders}
                parsed={analysis.parsed}
                selectedId={selectedId}
                autoFocusId={autoFocusId}
                onSelect={selectExpression}
                onInput={(id, input) => {
                  updateExpression(id, { input }, `expression:${id}:input`);
                  setOverlay({ markers: [] });
                }}
                onUpdate={updateExpression}
                onToggleVisible={(id) => {
                  const expression = doc.expressions.find((candidate) => candidate.id === id);
                  if (expression) updateExpression(id, { visible: !expression.visible });
                }}
                onDelete={deleteExpression}
                onDuplicate={duplicateExpression}
                onMove={moveExpression}
                onCycleColor={cycleColor}
                onCaret={(id, start, end) => {
                  activeEditor.current = { id, start, end };
                  setSelectedId(id);
                }}
                registerInput={registerInput}
                onAddFolder={() =>
                  dispatch({
                    type: 'doc',
                    action: { type: 'addFolder', folder: makeFolder(`Group ${doc.folders.length + 1}`) },
                  })
                }
                onUpdateFolder={(id, patch) =>
                  dispatch({
                    type: 'doc',
                    action: { type: 'updateFolder', id, patch },
                    coalesce: 'name' in patch ? `folder:${id}:name` : undefined,
                  })
                }
                onDeleteFolder={(id) => dispatch({ type: 'doc', action: { type: 'deleteFolder', id } })}
              />

              <MathKeypad onInsert={insertToken} onAddExpression={() => addExpression('', true)} />

              <details className="calc-panel-section" open>
                <summary>
                  <span>
                    <Icon name="sliders" size={14} /> Parameters
                  </span>
                  <span className="calc-panel-section__count">{freeParameters.length}</span>
                </summary>
                <div className="calc-panel-section__body">
                  <SlidersPanel
                    parameters={freeParameters}
                    getSlider={(name) => sliders[name] ?? defaultSlider(DEFAULT_SLIDER_VALUE)}
                    onValueChange={changeSliderValue}
                    onTogglePlay={toggleSliderPlay}
                    onConfigChange={configureSlider}
                    onReset={resetSlider}
                  />
                </div>
              </details>

              <details className="calc-panel-section" open>
                <summary>
                  <span>
                    <Icon name="table" size={14} /> Tables
                  </span>
                  <span className="calc-panel-section__count">{doc.tables.length}</span>
                </summary>
                <div className="calc-panel-section__body">
                  <TablesPanel
                    tables={doc.tables}
                    selectedParsed={selectedParsed}
                    evalBase={{
                      params,
                      angleMode: doc.angleMode,
                      functions: analysis.definitions,
                    }}
                    onAddTable={addTable}
                    onUpdateTable={updateTable}
                    onDeleteTable={(id) => dispatch({ type: 'doc', action: { type: 'deleteTable', id } })}
                    onSetRows={setTableRows}
                    onAddRow={addTableRow}
                    onDeleteRow={deleteTableRow}
                    onUpdateRow={updateTableRow}
                    onImportTable={importTable}
                  />
                </div>
              </details>
            </div>
          </aside>
        ) : null}

        <section className="calc-stage" aria-label="Graph">
          <GraphCanvas
            ref={graphRef}
            doc={doc}
            analysis={analysis}
            params={params}
            selectedId={selectedId}
            overlay={overlay}
            onSelect={selectExpression}
            onViewportChange={(viewport: Viewport) =>
              dispatch({ type: 'doc', action: { type: 'setViewport', viewport } })
            }
            onMovePoint={movePoint}
          />
          <div className="calc-canvas-tools" role="group" aria-label="Graph window controls">
            <button type="button" onClick={() => graphRef.current?.zoomIn()} aria-label="Zoom in" title="Zoom in">
              <Icon name="zoomIn" size={16} />
            </button>
            <button type="button" onClick={() => graphRef.current?.zoomOut()} aria-label="Zoom out" title="Zoom out">
              <Icon name="zoomOut" size={16} />
            </button>
            <button type="button" onClick={() => graphRef.current?.reset()} aria-label="Reset window" title="Reset window">
              <Icon name="reset" size={16} />
            </button>
            <button type="button" onClick={() => graphRef.current?.centerOrigin()} aria-label="Go to origin" title="Go to origin">
              <Icon name="target" size={16} />
            </button>
            <button type="button" onClick={() => graphRef.current?.fit()} aria-label="Fit graphs" title="Fit visible graphs">
              <Icon name="fit" size={16} />
            </button>
          </div>
          <button
            type="button"
            className="calc-angle"
            onClick={() =>
              dispatch({
                type: 'doc',
                action: { type: 'setAngleMode', mode: doc.angleMode === 'rad' ? 'deg' : 'rad' },
              })
            }
            title="Switch angle mode"
            aria-label={`Angle mode: ${doc.angleMode === 'rad' ? 'radians' : 'degrees'}. Switch mode.`}
          >
            {doc.angleMode === 'rad' ? 'RAD' : 'DEG'}
          </button>
          <div className="calc-stage__status" aria-live="polite">
            <span>{saveLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{errors === 0 ? 'All expressions valid' : `${errors} expression${errors === 1 ? '' : 's'} with an error`}</span>
            <span aria-hidden="true">·</span>
            <span className="calc-stage__hint">Drag to pan · scroll to zoom</span>
          </div>
        </section>

        {!rightCollapsed ? (
          <aside className="calc-panel calc-panel--right" aria-label="Analysis and settings">
            <div className="calc-panel__head calc-panel__head--tabs">
              <div className="calc-tabs" role="tablist" aria-label="Analysis tools">
                {(
                  [
                    ['analysis', 'Analysis'],
                    ['data', 'Data'],
                    ['settings', 'Settings'],
                  ] as [RightTab, string][]
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    id={`calc-tab-${tab}`}
                    aria-selected={rightTab === tab}
                    aria-controls={`calc-tabpanel-${tab}`}
                    className={rightTab === tab ? 'active' : ''}
                    onClick={() => setRightTab(tab)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="calc-iconbtn"
                onClick={() => setRightCollapsed(true)}
                aria-label="Hide analysis panel"
                title="Hide analysis panel"
              >
                <Icon name="collapse" size={14} />
              </button>
            </div>
            <div
              className="calc-panel__scroll calc-panel__scroll--right"
              role="tabpanel"
              id={`calc-tabpanel-${rightTab}`}
              aria-labelledby={`calc-tab-${rightTab}`}
            >
              {rightTab === 'analysis' ? (
                <AnalysisPanel
                  selectedId={selectedId}
                  selectedExpression={selectedExpression}
                  parsed={selectedParsed}
                  expressions={doc.expressions}
                  parsedMap={analysis.parsed}
                  doc={doc}
                  params={params}
                  definitions={analysis.definitions}
                  overlay={overlay}
                  onOverlayChange={setOverlay}
                />
              ) : null}
              {rightTab === 'data' ? (
                <DataPanel
                  tables={doc.tables}
                  onAddExpression={(input) => addExpression(input, false)}
                />
              ) : null}
              {rightTab === 'settings' ? (
                <SettingsPanel
                  doc={doc}
                  onSettings={(patch: Partial<GraphSettings>) =>
                    dispatch({ type: 'doc', action: { type: 'setSettings', patch } })
                  }
                  onAngleMode={(mode: AngleMode) =>
                    dispatch({ type: 'doc', action: { type: 'setAngleMode', mode } })
                  }
                  onViewport={(viewport) =>
                    dispatch({ type: 'doc', action: { type: 'setViewport', viewport } })
                  }
                  onResetView={() => graphRef.current?.reset()}
                  onFit={() => graphRef.current?.fit()}
                  onOpenShortcuts={() => setDialog('shortcuts')}
                />
              ) : null}
            </div>
          </aside>
        ) : null}
      </div>

      {notice ? (
        <div className={`calc-toast ${notice.tone === 'warn' ? 'calc-toast--warn' : ''}`.trim()} role="status">
          <span>{notice.text}</span>
          <button type="button" className="calc-iconbtn" onClick={() => setNotice(null)} aria-label="Dismiss message">
            <Icon name="close" size={13} />
          </button>
        </div>
      ) : null}

      {dialog === 'shortcuts' ? <ShortcutsDialog onClose={closeDialog} /> : null}
      {dialog === 'save' ? (
        <SaveDialog
          savedGraphs={savedGraphs}
          defaultName={graphTitle(doc)}
          onClose={closeDialog}
          onSave={handleSave}
          onOpen={handleOpenSaved}
          onDelete={handleDeleteSaved}
          onDuplicate={handleDuplicateSaved}
          onRename={handleRenameSaved}
        />
      ) : null}
      {dialog === 'share' ? <ShareDialog url={shareUrl} onClose={closeDialog} /> : null}
    </div>
  );
}
