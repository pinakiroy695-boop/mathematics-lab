/**
 * The geometry board workspace.
 *
 * This component owns the document and the tool session; every panel below it
 * is presentational. Constructions are committed to an undo stack, live drags
 * and pans replace the present without a history entry, and a completed drag
 * pushes its starting document so one undo returns to where the drag began.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type Konva from 'konva';
import { useResolvedTheme } from '../../app/useResolvedTheme';
import { Badge, Button } from '../../components/ui';
import { clampToCircle } from '../engine/circles';
import { projectPointOnLine } from '../engine/lines';
import { Vec, distance } from '../engine/vec';
import { dragPoint, solveConstraints } from '../model/constraints';
import {
  addAngle,
  addCircle,
  addDependentPoint,
  addLinear,
  addPoint,
  addPolygon,
  clearDocument,
  deleteObjects,
  duplicateObjects,
  emptyDocument,
  groupObjects,
  makeId,
  newObjectIds,
  renameObject,
  setPointFixed,
  setSettings,
  setViewport,
  transformObjects,
  updateObject,
  updatePointDef,
} from '../model/document';
import { evaluateDocument, Scene } from '../model/evaluate';
import { computeLocus, LocusResult } from '../model/locus';
import {
  BoardSettings,
  Constraint,
  ConstraintDraft,
  GeometryDocument,
  GeometryObject,
  GeometryTool,
  HistoryEntry,
  TriangleCentreKind,
} from '../model/types';
import {
  createHistory,
  canRedo,
  canUndo,
  commit as pushHistory,
  HistoryStack,
  redo as redoHistory,
  replace as replacePresent,
  undo as undoHistory,
} from '../state/history';
import {
  BoardFolder,
  SavedBoard,
  duplicateName,
  loadFolders,
  loadLibrary,
  loadWorkingBoard,
  saveFolders,
  saveLibrary,
  saveWorkingBoard,
  shareUrlFor,
} from '../state/storage';
import {
  boardJson,
  copyToClipboard,
  downloadDataUrl,
  downloadText,
  measurementsCsv,
  openPrintWindow,
  safeFileName,
} from '../state/exportFiles';
import { GUIDE_BY_ID, checkGuide } from '../guides/guides';
import { QuadrilateralType } from '../engine/classify';
import { Projection, buildSceneModel, snapTarget, themeColors } from '../render/view';
import { printSvgDocument, sceneToSvg } from '../render/svg';
import { BoardStage } from './BoardStage';
import { ToolPalette } from './ToolPalette';
import { PropertiesPanel } from './PropertiesPanel';
import { BottomPanel, BottomTab } from './BottomPanel';
import { InstrumentsPanel, InstrumentAction } from './InstrumentsPanel';
import { TransformPanel, TransformRequest } from './TransformPanel';
import { GuidesPanel } from './GuidesPanel';
import { TriangleExplorer, TriangleLineKind } from './TriangleExplorer';
import { QuadrilateralExplorer } from './QuadrilateralExplorer';
import {
  ConfirmDialog,
  ExportDialog,
  OpenBoardDialog,
  SaveBoardDialog,
  ShortcutsDialog,
} from './BoardDialogs';
import {
  DEFAULT_PARAMS,
  ToolParams,
  ToolSession,
  applyClick,
  beginSession,
  measureSelection as measureSelectionObjects,
  placeText as placeTextObject,
  sessionHint,
} from '../tools/tools';

interface Snapshot {
  doc: GeometryDocument;
  log: HistoryEntry[];
}

type SidePanel = 'properties' | 'instruments' | 'transform' | 'guides' | 'triangle' | 'quadrilateral';
type DialogId = 'save' | 'open' | 'export' | 'shortcuts' | 'clear' | null;

function starterDocument(): GeometryDocument {
  const empty = emptyDocument('Untitled construction');
  return empty;
}

function logEntry(text: string, objectIds: string[] = []): HistoryEntry {
  return { id: makeId('log'), at: Date.now(), text, objectIds };
}

/**
 * Numeric tool setting that can be typed freely. The previous raw number input
 * clamped on every keystroke, so clearing the field reset it to the default and
 * the value could never be changed by typing.
 */
function ToolNumberField({
  label,
  value,
  min,
  max,
  step = 1,
  decimals = 0,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  decimals?: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const normalize = (input: number) => {
    const clamped = Math.max(min, Math.min(max, input));
    return decimals > 0 ? Math.round(clamped * 10 ** decimals) / 10 ** decimals : Math.round(clamped);
  };

  const commit = (raw: string) => {
    const parsed = Number(raw);
    if (raw.trim() === '' || !Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const next = normalize(parsed);
    onChange(next);
    setDraft(String(next));
  };

  return (
    <label className="small geometry-param">
      <span>{label}</span>
      <span className="geometry-stepper">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(normalize(value - step))}
        >
          −
        </button>
        <input
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={draft}
          aria-label={label}
          onChange={(event) => {
            const raw = event.target.value;
            setDraft(raw);
            const parsed = Number(raw);
            if (raw.trim() !== '' && Number.isFinite(parsed) && parsed >= min && parsed <= max) {
              onChange(normalize(parsed));
            }
          }}
          onBlur={(event) => commit(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit((event.target as HTMLInputElement).value);
          }}
        />
        <button
          type="button"
          aria-label={`Increase ${label}`}
          onClick={() => onChange(normalize(value + step))}
        >
          +
        </button>
      </span>
      {suffix ? <span className="tiny muted">{suffix}</span> : null}
    </label>
  );
}

export function GeometryWorkspace({
  initialDoc,
  initialGuideId = null,
}: {
  initialDoc?: GeometryDocument | null;
  initialGuideId?: string | null;
}) {
  const theme = useResolvedTheme();
  const [stack, setStack] = useState<HistoryStack<Snapshot>>(() =>
    createHistory<Snapshot>({ doc: initialDoc ?? loadWorkingBoard() ?? starterDocument(), log: [] }),
  );
  const snapshot = stack.present;
  const doc = snapshot.doc;

  const [session, setSession] = useState<ToolSession>(() => beginSession('select'));
  const [params, setParams] = useState<ToolParams>(DEFAULT_PARAMS);
  const [selection, setSelection] = useState<string[]>([]);
  const [hovered, setHovered] = useState<string | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 900, height: 560 });
  const [bottomTab, setBottomTab] = useState<BottomTab>('history');
  const [bottomCollapsed, setBottomCollapsed] = useState(false);
  const [sidePanel, setSidePanel] = useState<SidePanel>('properties');
  const [dialog, setDialog] = useState<DialogId>(null);
  // Like the graphing calculator, the board opens occupying the whole viewport;
  // Esc (or the toolbar toggle) returns it to the page.
  const [maximized, setMaximized] = useState(true);
  const [message, setMessage] = useState<string>('');
  const [guideId, setGuideId] = useState<string | null>(initialGuideId);
  const [guideStep, setGuideStep] = useState(0);
  const [guideHint, setGuideHint] = useState(0);
  const [clipboard, setClipboard] = useState<string[]>([]);
  const [textDraft, setTextDraft] = useState('');
  const [library, setLibrary] = useState<SavedBoard[]>([]);
  const [folders, setFolders] = useState<BoardFolder[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null);
  const [transformMessage, setTransformMessage] = useState('');
  const [instrument, setInstrument] = useState<{ kind: 'ruler' | 'protractor'; a: Vec; b: Vec } | null>(null);
  const [trace, setTrace] = useState<{ pointId: string; points: Vec[] }>({ pointId: '', points: [] });
  const [locusState, setLocusState] = useState<{
    dependent: string;
    driver: string;
    result: LocusResult | null;
    message: string;
  }>({ dependent: '', driver: '', result: null, message: 'Choose a dependent point and a free driver point.' });
  const [animation, setAnimation] = useState({ playing: false, speed: 1 });

  const stageRef = useRef<Konva.Stage>(null);
  const dragRef = useRef<
    | { mode: 'point'; pointId: string; base: GeometryDocument }
    | { mode: 'pan'; startScreen: Vec; startCentre: Vec; startDoc: GeometryDocument }
    | { mode: 'instrument'; handle: 'a' | 'b' }
    | null
  >(null);
  const docRef = useRef(doc);
  docRef.current = doc;
  const animationBase = useRef<GeometryDocument | null>(null);
  const animationSetup = useRef<{ id: string; origin: Vec; centre: Vec; radius: number } | null>(null);
  const animationAngle = useRef(0);

  useEffect(() => {
    setLibrary(loadLibrary());
    setFolders(loadFolders());
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => saveWorkingBoard(doc), 400);
    return () => window.clearTimeout(timer);
  }, [doc]);

  const bounds = useMemo(() => {
    const halfWidth = canvasSize.width / 2 / doc.viewport.scale;
    const halfHeight = canvasSize.height / 2 / doc.viewport.scale;
    return {
      minX: doc.viewport.centre.x - halfWidth - 2,
      maxX: doc.viewport.centre.x + halfWidth + 2,
      minY: doc.viewport.centre.y - halfHeight - 2,
      maxY: doc.viewport.centre.y + halfHeight + 2,
    };
  }, [canvasSize, doc.viewport]);

  const scene: Scene = useMemo(() => evaluateDocument(doc, { bounds }), [doc, bounds]);
  const projection: Projection = useMemo(() => ({ viewport: doc.viewport, size: canvasSize }), [doc.viewport, canvasSize]);
  const guide = guideId ? GUIDE_BY_ID[guideId] ?? null : null;
  const guideCheck = useMemo(() => (guideId ? checkGuide(guideId, doc, scene) : null), [guideId, doc, scene]);

  const measurements = useMemo(() => {
    const rows: Array<{ id: string; label: string; text: string; exact: boolean }> = [];
    for (const object of doc.objects) {
      if (!object.visible) continue;
      if (object.kind === 'measure') {
        const display = scene.measures.get(object.id);
        if (display) rows.push({ id: object.id, label: `${object.label} (${object.def.type})`, text: display.text, exact: display.exact });
      }
    }
    return rows;
  }, [doc.objects, scene]);

  const measurementCsvRows = useMemo(() => {
    const rows: Array<{ label: string; text: string; exact: boolean }> = [];
    for (const object of doc.objects) {
      if (!object.visible) continue;
      if (object.kind !== 'measure') continue;
      const display = scene.measures.get(object.id);
      if (display) rows.push({ label: `${object.label} ${object.def.type}`, text: display.text, exact: display.exact });
    }
    return rows;
  }, [doc.objects, scene]);

  const shareUrl = useMemo(() => shareUrlFor(doc), [doc]);

  const locusPaths = useMemo(() => {
    if (!locusState.result) return [];
    const { points, gaps } = locusState.result;
    if (!gaps.length) return [points];
    const paths: Vec[][] = [];
    let start = 0;
    for (const gap of gaps) {
      paths.push(points.slice(start, gap + 1));
      start = gap + 1;
    }
    paths.push(points.slice(start));
    return paths.filter((path) => path.length > 1);
  }, [locusState.result]);

  /* --------------------------------- history -------------------------------- */

  const commitDoc = useCallback((next: GeometryDocument, text?: string, ids: string[] = []) => {
    setStack((current) => {
      const log = text ? [...current.present.log.slice(-199), logEntry(text, ids)] : current.present.log;
      return pushHistory(current, { doc: next, log });
    });
  }, []);

  const liveDoc = useCallback((next: GeometryDocument) => {
    setStack((current) => replacePresent(current, { ...current.present, doc: next }));
  }, []);

  const commitFrom = useCallback((base: GeometryDocument, next: GeometryDocument, text: string) => {
    setStack((current) => ({
      past: [...current.past, { ...current.present, doc: base }].slice(-120),
      present: { ...current.present, doc: next, log: [...current.present.log.slice(-199), logEntry(text)] },
      future: [],
    }));
  }, []);

  const undo = () => setStack((current) => undoHistory(current));
  const redo = () => setStack((current) => redoHistory(current));
  const canUndoNow = canUndo(stack);
  const canRedoNow = canRedo(stack);

  /* -------------------------------- selection ------------------------------- */

  const select = useCallback((id: string | null, additive = false) => {
    if (!id) {
      setSelection([]);
      return;
    }
    setSelection((current) => {
      if (!additive) return [id];
      return current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id];
    });
  }, []);

  /* --------------------------------- picking -------------------------------- */

  const anchorPoint = useCallback(
    (objectId: string | undefined, world: Vec): Vec => {
      if (!objectId) return world;
      const line = scene.lines.get(objectId);
      if (line) return projectPointOnLine(line, world);
      const circle = scene.circles.get(objectId);
      if (circle) return clampToCircle(circle, world);
      const arc = scene.arcs.get(objectId);
      if (arc) return clampToCircle({ centre: arc.centre, radius: arc.radius }, world);
      const polygon = scene.polygons.get(objectId);
      if (polygon && polygon.length) {
        let best = polygon[0];
        let bestGap = Number.POSITIVE_INFINITY;
        polygon.forEach((point, index) => {
          const next = polygon[(index + 1) % polygon.length];
          const ab = { x: next.x - point.x, y: next.y - point.y };
          const lengthSquared = ab.x * ab.x + ab.y * ab.y;
          const t = lengthSquared > 0 ? Math.max(0, Math.min(1, ((world.x - point.x) * ab.x + (world.y - point.y) * ab.y) / lengthSquared)) : 0;
          const foot = { x: point.x + ab.x * t, y: point.y + ab.y * t };
          const gap = distance(foot, world);
          if (gap < bestGap) {
            bestGap = gap;
            best = foot;
          }
        });
        return best;
      }
      return world;
    },
    [scene],
  );

  const handlePointerDown = useCallback(
    (info: import('./BoardStage').PointerInfo) => {
      setMessage('');
      if (instrument && info.hit && (info.hit.kind === 'instrument-a' || info.hit.kind === 'instrument-b')) {
        dragRef.current = { mode: 'instrument', handle: info.hit.kind === 'instrument-a' ? 'a' : 'b' };
        return;
      }
      // Control with the compass planted means "draw another arc from this
      // centre", so it is not the pan modifier in that one case.
      const keepCompass = info.ctrl && session.tool === 'compass' && Boolean(session.compass);
      if ((info.secondary && !keepCompass) || session.tool === 'move') {
        dragRef.current = {
          mode: 'pan',
          startScreen: info.screen,
          startCentre: doc.viewport.centre,
          startDoc: doc,
        };
        return;
      }
      if (session.tool === 'select' || session.tool === 'trace') {
        if (info.hit?.kind === 'point') {
          select(info.hit.id, info.shift);
          const movable = scene.movable.has(info.hit.id);
          if (movable) {
            dragRef.current = { mode: 'point', pointId: info.hit.id, base: doc };
          }
          return;
        }
        if (info.hit?.kind === 'object') {
          select(info.hit.id, info.shift);
          return;
        }
        if (!info.shift) setSelection([]);
        return;
      }
      if (session.tool === 'text' && session.pendingText) return;

      // Honour the board's snap settings: a click near an existing point, line,
      // circle or grid intersection is resolved to that exact location instead
      // of an arbitrary free coordinate.
      const snapped = snapTarget(projection, doc.settings, scene, doc, info.screen, 12);
      const pointId = info.hit?.kind === 'point' ? info.hit.id : snapped.pointId;
      const objectId = info.hit?.kind === 'object'
        ? info.hit.id
        : snapped.objectId && snapped.objectId !== pointId
          ? snapped.objectId
          : undefined;
      const point = pointId
        ? scene.points.get(pointId) ?? snapped.point
        : anchorPoint(objectId, snapped.point);
      const result = applyClick(
        doc,
        scene,
        session,
        { point, pointId, objectId, keepCompass },
        params,
      );
      setSession(result.session);
      if (result.error) setMessage(result.error);
      if (result.doc !== doc) {
        const created = newObjectIds(doc, result.doc);
        commitDoc(result.doc, result.event ?? 'Construction', created);
        if (result.select?.length) setSelection(result.select);
        if (session.tool === 'locus' && result.session.locus?.driver) {
          setLocusState({
            dependent: result.session.locus.dependent,
            driver: result.session.locus.driver,
            result: null,
            message: 'Locus points chosen. Compute the locus to sample its path.',
          });
          setBottomTab('locus');
          setBottomCollapsed(false);
        }
      }
    },
    [anchorPoint, commitDoc, doc, instrument, params, projection, scene, select, session],
  );

  const handlePointerMove = useCallback(
    (info: import('./BoardStage').PointerInfo) => {
      setSession((current) => {
        if (!current.compass) return { ...current, cursor: info.world };
        // A real compass keeps swinging: accumulate the signed angle turned
        // since the last mouse position, so even more than a semicircle works.
        const centre = scene.points.get(current.compass.centre);
        const previous = current.cursor;
        if (!centre || !previous) return { ...current, cursor: info.world };
        const angle = Math.atan2(info.world.y - centre.y, info.world.x - centre.x);
        const previousAngle = Math.atan2(previous.y - centre.y, previous.x - centre.x);
        const delta = Math.atan2(Math.sin(angle - previousAngle), Math.cos(angle - previousAngle));
        const sweep = Math.max(-Math.PI * 2, Math.min(Math.PI * 2, current.compass.sweep + delta));
        return { ...current, cursor: info.world, compass: { ...current.compass, sweep } };
      });
      const hitId = info.hit?.id ?? null;
      setHovered((current) => (current === hitId ? current : hitId));

      const drag = dragRef.current;
      if (!drag) return;
      if (drag.mode === 'point') {
        // Snap-to-grid applies while dragging a free point, so placed points land
        // on exact grid coordinates rather than arbitrary decimals.
        const step = Math.max(1e-6, doc.settings.gridSize);
        const target = doc.settings.snapToGrid
          ? { x: Math.round(info.world.x / step) * step, y: Math.round(info.world.y / step) * step }
          : info.world;
        const moved = dragPoint(doc, scene, drag.pointId, target);
        if (moved) {
          liveDoc(moved.doc);
          if (moved.message) setMessage(moved.message);
          if (session.tool === 'trace' || doc.settings.trace) {
            setTrace((current) => {
              const last = current.points[current.points.length - 1];
              if (current.pointId !== drag.pointId) return { pointId: drag.pointId, points: [info.world] };
              if (last && distance(last, info.world) < 1e-4) return current;
              return { pointId: drag.pointId, points: [...current.points, info.world].slice(-2400) };
            });
          }
        }
        return;
      }
      if (drag.mode === 'pan') {
        const dx = (info.screen.x - drag.startScreen.x) / doc.viewport.scale;
        const dy = (info.screen.y - drag.startScreen.y) / doc.viewport.scale;
        const next = setViewport(drag.startDoc, { x: drag.startCentre.x - dx, y: drag.startCentre.y + dy }, doc.viewport.scale);
        liveDoc({ ...docRef.current, viewport: next.viewport });
        return;
      }
      if (drag.mode === 'instrument') {
        setInstrument((current) => {
          if (!current) return current;
          return drag.handle === 'a' ? { ...current, a: info.world } : { ...current, b: info.world };
        });
      }
    },
    [doc, liveDoc, scene, session.tool],
  );

  const handlePointerUp = useCallback(
    (info: import('./BoardStage').PointerInfo) => {
      const drag = dragRef.current;
      dragRef.current = null;
      if (!drag) return;
      if (drag.mode === 'point') {
        const moved = dragPoint(drag.base, evaluateDocument(drag.base), drag.pointId, info.world);
        if (moved) commitFrom(drag.base, moved.doc, 'Point moved');
      }
      if (drag.mode === 'instrument') {
        setMessage('Instrument repositioned. Its reading is live.');
      }
    },
    [commitFrom],
  );

  const handlePointerLeave = useCallback(() => {
    setHovered(null);
    setSession((current) => ({ ...current, cursor: null }));
  }, []);

  const handleWheel = useCallback(
    (delta: number, screen: Vec) => {
      const before = {
        x: doc.viewport.centre.x + (screen.x - canvasSize.width / 2) / doc.viewport.scale,
        y: doc.viewport.centre.y - (screen.y - canvasSize.height / 2) / doc.viewport.scale,
      };
      const factor = delta < 0 ? 1.12 : 1 / 1.12;
      const scale = Math.min(400, Math.max(6, doc.viewport.scale * factor));
      const centre = {
        x: before.x - (screen.x - canvasSize.width / 2) / scale,
        y: before.y + (screen.y - canvasSize.height / 2) / scale,
      };
      liveDoc(setViewport(doc, centre, scale));
    },
    [canvasSize, doc, liveDoc],
  );

  const finishPolygon = useCallback(() => {
    if ((session.tool !== 'polygon' && session.tool !== 'triangle') || session.vertices.length < 3) {
      setMessage('A polygon needs at least three vertices.');
      return;
    }
    const created = addPolygon(doc, { type: 'vertices', points: session.vertices });
    commitDoc(created.doc, `Polygon closed with ${session.vertices.length} vertices`, [created.id]);
    setSelection([created.id]);
    setSession(beginSession(session.tool));
  }, [commitDoc, doc, session]);

  /* -------------------------------- keyboard -------------------------------- */

  const deleteSelection = useCallback(() => {
    if (!selection.length) return;
    const result = deleteObjects(doc, selection);
    if (result.blocked.length) {
      setMessage(`${result.blocked.join(', ')} ${result.blocked.length === 1 ? 'is' : 'are'} locked. Unlock before deleting.`);
      return;
    }
    commitDoc(result.doc, `Deleted ${result.removed.length} object${result.removed.length === 1 ? '' : 's'}`, result.removed);
    setSelection([]);
  }, [commitDoc, doc, selection]);

  const duplicateSelection = useCallback(() => {
    if (!selection.length) return;
    const result = duplicateObjects(doc, selection);
    commitDoc(result.doc, `Duplicated ${result.newIds.length} object${result.newIds.length === 1 ? '' : 's'}`, result.newIds);
    setSelection(result.newIds);
  }, [commitDoc, doc, selection]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (mod && event.key.toLowerCase() === 'c') {
        event.preventDefault();
        if (selection.length) setClipboard(selection);
        return;
      }
      if (mod && event.key.toLowerCase() === 'v') {
        event.preventDefault();
        if (clipboard.length) {
          const result = duplicateObjects(doc, clipboard);
          commitDoc(result.doc, 'Pasted', result.newIds);
          setSelection(result.newIds);
        }
        return;
      }
      if (mod && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        duplicateSelection();
        return;
      }
      if (event.key === 'F11') {
        event.preventDefault();
        setMaximized((value) => !value);
        return;
      }
      if (event.key === 'Escape') {
        if (session.picks.length || session.vertices.length || session.pendingText) {
          setSession(beginSession(session.tool));
          setTextDraft('');
        } else if (maximized) {
          setMaximized(false);
        } else {
          setSelection([]);
        }
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        deleteSelection();
        return;
      }
      if (event.key === 'Enter') {
        finishPolygon();
        return;
      }
      const typingTarget = event.target as HTMLElement | null;
      const typing = Boolean(
        typingTarget &&
          (typingTarget.tagName === 'INPUT' ||
            typingTarget.tagName === 'TEXTAREA' ||
            typingTarget.tagName === 'SELECT' ||
            typingTarget.isContentEditable),
      );
      if (!typing && session.tool === 'regular' && (event.key === '[' || event.key === ']')) {
        event.preventDefault();
        setParams((current) => ({
          ...current,
          sides: Math.max(3, Math.min(24, current.sides + (event.key === ']' ? 1 : -1))),
        }));
        return;
      }
      if (mod || event.altKey) return;
      const shortcuts: Record<string, GeometryTool> = {
        v: 'select',
        h: 'move',
        p: 'point',
        s: 'segment',
        c: 'circle',
        l: 'perpendicular',
        a: 'angle',
        m: 'midpoint',
      };
      const next = shortcuts[event.key.toLowerCase()];
      if (next) {
        setSession(beginSession(next));
        setMessage('');
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [clipboard, commitDoc, deleteSelection, doc, duplicateSelection, finishPolygon, maximized, selection, session]);

  /* ------------------------------- operations ------------------------------- */

  const handleRename = useCallback(
    (id: string, label: string) => {
      const result = renameObject(doc, id, label);
      if (result.error) return { error: result.error };
      commitDoc(result.doc, 'Renamed an object');
      return {};
    },
    [commitDoc, doc],
  );

  const handleUpdate = useCallback(
    (id: string, changes: Partial<Pick<GeometryObject, 'visible' | 'locked' | 'style' | 'groupId'>>) => {
      commitDoc(updateObject(doc, id, changes), 'Changed appearance');
    },
    [commitDoc, doc],
  );

  const handleMovePoint = useCallback(
    (id: string, x: number, y: number) => {
      const target = { x, y };
      const moved = dragPoint(doc, scene, id, target);
      if (!moved) {
        commitDoc(updatePointDef(doc, id, { type: 'free', x, y }), 'Moved a point');
        return;
      }
      commitDoc(moved.doc, 'Moved a point');
      if (moved.message) setMessage(moved.message);
    },
    [commitDoc, doc, scene],
  );

  const handleSetRadius = useCallback(
    (id: string, radius: number) => {
      const next: GeometryDocument = {
        ...doc,
        objects: doc.objects.map((object) =>
          object.id === id && object.kind === 'circle' && object.def.type === 'centreRadius'
            ? { ...object, def: { ...object.def, radius } }
            : object,
        ),
      };
      commitDoc(next, 'Changed circle radius');
    },
    [commitDoc, doc],
  );

  const handleAddConstraint = useCallback(
    (draft: ConstraintDraft) => {
      const constraint = { ...draft, id: makeId('constraint') } as Constraint;
      const next = { ...doc, constraints: [...doc.constraints, constraint] };
      const solved = solveConstraints(next);
      commitDoc(solved.doc, 'Constraint added');
      if (!solved.ok) setMessage(solved.message ?? 'The constraint cannot be satisfied.');
      else setMessage('Constraint added and solved.');
    },
    [commitDoc, doc],
  );

  const handleRemoveConstraint = useCallback(
    (id: string) => {
      commitDoc({ ...doc, constraints: doc.constraints.filter((constraint) => constraint.id !== id) }, 'Constraint removed');
    },
    [commitDoc, doc],
  );

  const handleSettings = useCallback(
    (changes: Partial<BoardSettings>) => {
      setStack((current) => replacePresent(current, { ...current.present, doc: setSettings(current.present.doc, changes) }));
    },
    [],
  );

  const handleMeasure = useCallback(() => {
    const result = measureSelectionObjects(doc, scene, selection);
    if (result.error) {
      setMessage(result.error);
      return;
    }
    commitDoc(result.doc, result.event ?? 'Measurement added');
  }, [commitDoc, doc, scene, selection]);

  const handleGroup = useCallback(() => {
    if (selection.length < 2) {
      setMessage('Select at least two objects to group.');
      return;
    }
    commitDoc(groupObjects(doc, selection, makeId('group')), 'Grouped the selection');
  }, [commitDoc, doc, selection]);

  /* -------------------------------- instruments ----------------------------- */

  const addConstructedAngle = useCallback(
    (vertexId: string, throughId: string, degrees: number) => {
      const vertex = scene.points.get(vertexId);
      const through = scene.points.get(throughId);
      if (!vertex || !through) {
        setMessage('Select the vertex and a point on one arm first.');
        return;
      }
      const radians = (degrees * Math.PI) / 180;
      const ray = addLinear(doc, 'ray', { type: 'rotated', vertex: vertexId, through: throughId, angle: radians });
      const length = Math.max(1, distance(vertex, through));
      const direction = { x: through.x - vertex.x, y: through.y - vertex.y };
      const unit = { x: direction.x / length, y: direction.y / length };
      const target = {
        x: vertex.x + (unit.x * Math.cos(radians) - unit.y * Math.sin(radians)) * length,
        y: vertex.y + (unit.x * Math.sin(radians) + unit.y * Math.cos(radians)) * length,
      };
      const armPoint = addDependentPoint(ray.doc, { type: 'on', object: ray.id, param: length }, { color: 'slate' });
      void target;
      const angle = addAngle(armPoint.doc, throughId, vertexId, armPoint.id);
      commitDoc(angle.doc, `Constructed a ${degrees}° angle`, [ray.id, armPoint.id, angle.id]);
      setSelection([angle.id]);
    },
    [commitDoc, doc, scene],
  );

  const handleInstrumentAction = useCallback(
    (action: InstrumentAction) => {
      switch (action.kind) {
        case 'ruler-segment': {
          const created = addLinear(doc, 'segment', { type: 'twoPoints', a: action.a, b: action.b });
          commitDoc(created.doc, 'Ruler: segment drawn between two points', [created.id]);
          break;
        }
        case 'compass-circle': {
          const created = addCircle(doc, { type: 'compass', centre: action.centre, from: action.from, to: action.to });
          commitDoc(created.doc, 'Compass: distance transferred to a new circle', [created.id]);
          setSelection([created.id]);
          break;
        }
        case 'construct-angle':
          addConstructedAngle(action.vertex, action.through, action.degrees);
          break;
        case 'ray-angle': {
          const radians = (action.degrees * Math.PI) / 180;
          const created = addLinear(doc, 'ray', { type: 'rotated', vertex: action.vertex, through: action.through, angle: radians });
          commitDoc(created.doc, `Protractor: ${action.degrees}° ray constructed`, [created.id]);
          setSelection([created.id]);
          break;
        }
        case 'perpendicular': {
          const created = addLinear(doc, 'line', { type: 'perpendicular', through: action.point, line: action.line });
          commitDoc(created.doc, 'Set square: perpendicular constructed', [created.id]);
          setSelection([created.id]);
          break;
        }
        case 'parallel': {
          const created = addLinear(doc, 'line', { type: 'parallel', through: action.point, line: action.line });
          commitDoc(created.doc, 'Set square: parallel constructed', [created.id]);
          setSelection([created.id]);
          break;
        }
        default:
          break;
      }
    },
    [addConstructedAngle, commitDoc, doc],
  );

  /* ------------------------------ transformations --------------------------- */

  const handleTransform = useCallback(
    (request: TransformRequest) => {
      if (!selection.length) {
        setTransformMessage('Select at least one object to transform.');
        return;
      }
      const firstPoint = selection
        .map((id) => doc.objects.find((object) => object.id === id))
        .find((object) => object?.kind === 'point');
      const centre = firstPoint ? scene.points.get(firstPoint.id) ?? { x: 0, y: 0 } : { x: 0, y: 0 };
      let spec: import('../engine/transform').TransformationSpec;
      if (request.kind === 'translate') {
        spec = { kind: 'translate', dx: request.dx, dy: request.dy };
      } else if (request.kind === 'rotate') {
        spec = { kind: 'rotate', centre, angle: (request.angleDegrees * Math.PI) / 180 };
      } else if (request.kind === 'dilate') {
        spec = { kind: 'dilate', centre, factor: request.factor };
      } else {
        const lineId = selection.find((id) => doc.objects.find((object) => object.id === id)?.kind === 'line');
        if (request.reflect === 'selected' && lineId) {
          const line = scene.lines.get(lineId);
          if (!line) {
            setTransformMessage('That line cannot be constructed, so it cannot act as a mirror.');
            return;
          }
          spec = { kind: 'reflect', line, mode: 'line' };
        } else {
          spec = {
            kind: 'reflect',
            line: request.reflect === 'y' ? { point: { x: 0, y: 0 }, dir: { x: 0, y: 1 } } : { point: { x: 0, y: 0 }, dir: { x: 1, y: 0 } },
            mode: request.reflect === 'y' ? 'y-axis' : 'x-axis',
          };
        }
      }
      const result = transformObjects(doc, selection, spec, (kind) => `${kind} image created`);
      if (!result.newIds.length) {
        setTransformMessage('The selected objects cannot be transformed (points, lines, circles, arcs and polygons can).');
        return;
      }
      commitDoc(result.doc, `Transformation applied to ${result.newIds.length} object${result.newIds.length === 1 ? '' : 's'}`, result.newIds);
      setSelection(result.newIds);
      setTransformMessage(`${result.newIds.length} image${result.newIds.length === 1 ? '' : 's'} created. Move the original and the image follows.`);
    },
    [commitDoc, doc, scene, selection],
  );

  /* --------------------------------- explorers ------------------------------ */

  const buildTriangle = useCallback(() => {
    const base = doc;
    const a = addPoint(base, { x: -3, y: -2 });
    const b = addPoint(a.doc, { x: 2.5, y: -1.5 });
    const c = addPoint(b.doc, { x: -0.5, y: 2.5 });
    const polygon = addPolygon(c.doc, { type: 'vertices', points: [a.id, b.id, c.id] });
    commitDoc(polygon.doc, 'Triangle built for the explorer', [polygon.id]);
    setSelection([polygon.id]);
    setSidePanel('triangle');
  }, [commitDoc, doc]);

  const triangleVertices = useMemo(() => {
    const polygon = doc.objects.find(
      (object) => object.kind === 'polygon' && (selection.includes(object.id) || scene.polygons.get(object.id)?.length === 3),
    );
    if (!polygon || polygon.kind !== 'polygon') return null;
    const vertices = scene.polygons.get(polygon.id);
    if (!vertices || vertices.length !== 3) return null;
    const def = polygon.def;
    if (def.type === 'vertices') {
      return { ids: def.points, points: vertices };
    }
    return { ids: [] as string[], points: vertices };
  }, [doc.objects, scene, selection]);

  const handleTriangleCentre = useCallback(
    (centre: TriangleCentreKind) => {
      if (!triangleVertices) return;
      const ids = triangleVertices.ids;
      if (ids.length !== 3) {
        setMessage('This triangle was built from a preset, so its centres are shown in the panel but cannot be added as derived points.');
        return;
      }
      const created = addDependentPoint(doc, { type: 'triangleCentre', a: ids[0], b: ids[1], c: ids[2], centre });
      commitDoc(created.doc, `${centre} constructed`, [created.id]);
      setSelection([created.id]);
    },
    [commitDoc, doc, triangleVertices],
  );

  const handleTriangleLine = useCallback(
    (kind: TriangleLineKind) => {
      if (!triangleVertices) return;
      const ids = triangleVertices.ids;
      if (ids.length !== 3) {
        setMessage('This triangle has no editable vertices to derive from.');
        return;
      }
      const line =
        kind === 'perpendicularBisector'
          ? addLinear(doc, 'line', { type: 'perpendicularBisector', a: ids[1], b: ids[2] })
          : kind === 'altitude'
            ? addLinear(doc, 'line', { type: 'altitude', a: ids[0], b: ids[1], c: ids[2] })
            : kind === 'median'
              ? addLinear(doc, 'line', { type: 'median', a: ids[0], b: ids[1], c: ids[2] })
              : addLinear(doc, 'line', { type: 'triangleBisector', a: ids[0], b: ids[1], c: ids[2] });
      commitDoc(line.doc, `Triangle ${kind} constructed`, [line.id]);
      setSelection([line.id]);
    },
    [commitDoc, doc, triangleVertices],
  );

  const handleTriangleCircle = useCallback(
    (circle: 'circumcircle' | 'incircle') => {
      if (!triangleVertices || triangleVertices.ids.length !== 3) return;
      const ids = triangleVertices.ids;
      const created = addCircle(doc, { type: 'triangleCircle', a: ids[0], b: ids[1], c: ids[2], circle });
      commitDoc(created.doc, `${circle === 'circumcircle' ? 'Circumcircle' : 'Incircle'} constructed`, [created.id]);
      setSelection([created.id]);
    },
    [commitDoc, doc, triangleVertices],
  );

  const buildQuadrilateral = useCallback(
    (type: QuadrilateralType) => {
      if (type === 'quadrilateral' || type === 'self-intersecting') return;
      let next = doc;
      let polygonId = '';
      if (type === 'square' || type === 'rectangle') {
        const a = addPoint(next, { x: -2, y: -1.5 });
        const b = addPoint(a.doc, { x: 2, y: 1.5 });
        const polygon = addPolygon(b.doc, { type, a: a.id, b: b.id });
        next = polygon.doc;
        polygonId = polygon.id;
      } else {
        const coordinates: Vec[] =
          type === 'trapezium'
            ? [{ x: -2.5, y: -1.5 }, { x: 2.5, y: -1.5 }, { x: 1.5, y: 1.5 }, { x: -1.5, y: 1.5 }]
            : type === 'kite'
              ? [{ x: 0, y: 2.2 }, { x: 2, y: 0 }, { x: 0, y: -2.2 }, { x: -2, y: 0 }]
              : [{ x: -2, y: -1.5 }, { x: 2, y: -1.5 }, { x: 2, y: 1.5 }, { x: -2, y: 1.5 }];
        const [p0, p1, p2, p3] = coordinates;
        const first = addPoint(next, p0);
        const second = addPoint(first.doc, p1);
        const third = addPoint(second.doc, p2);
        const fourth = addPoint(third.doc, p3);
        next = fourth.doc;
        const polygon = addPolygon(next, { type: 'vertices', points: [first.id, second.id, third.id, fourth.id] });
        next = polygon.doc;
        polygonId = polygon.id;
        const sides = [
          addLinear(next, 'segment', { type: 'twoPoints', a: first.id, b: second.id }),
          addLinear(next, 'segment', { type: 'twoPoints', a: second.id, b: third.id }),
          addLinear(next, 'segment', { type: 'twoPoints', a: third.id, b: fourth.id }),
          addLinear(next, 'segment', { type: 'twoPoints', a: fourth.id, b: first.id }),
        ];
        next = sides[sides.length - 1].doc;
        const constraints: Constraint[] = [];
        if (type === 'parallelogram' || type === 'rhombus' || type === 'trapezium') {
          constraints.push({ id: makeId('constraint'), kind: 'parallel', first: sides[0].id, second: sides[2].id });
        }
        if (type === 'parallelogram' || type === 'rhombus') {
          constraints.push({ id: makeId('constraint'), kind: 'parallel', first: sides[1].id, second: sides[3].id });
        }
        if (type === 'rhombus') {
          constraints.push({ id: makeId('constraint'), kind: 'equalLength', first: sides[0].id, second: sides[1].id });
        }
        if (type === 'kite') {
          constraints.push({ id: makeId('constraint'), kind: 'equalLength', first: sides[0].id, second: sides[1].id });
          constraints.push({ id: makeId('constraint'), kind: 'equalLength', first: sides[2].id, second: sides[3].id });
        }
        next = { ...next, constraints: [...next.constraints, ...constraints] };
        const solved = solveConstraints(next);
        next = solved.doc;
        if (!solved.ok) setMessage(solved.message ?? 'The preset could not be solved.');
      }
      commitDoc(next, `${type[0].toUpperCase()}${type.slice(1)} preset constructed`, [polygonId]);
      setSelection([polygonId]);
    },
    [commitDoc, doc],
  );

  /* ----------------------------------- locus -------------------------------- */

  const runLocus = useCallback(() => {
    if (!locusState.dependent || !locusState.driver) {
      setLocusState((current) => ({ ...current, message: 'Choose both a dependent point and a driver point.' }));
      return;
    }
    const driver = scene.points.get(locusState.driver);
    if (!driver) {
      setLocusState((current) => ({ ...current, message: 'The driver point no longer exists.' }));
      return;
    }
    const centre = { x: 0, y: 0 };
    const radius = Math.max(0.5, distance(driver, centre));
    const result = computeLocus(
      doc,
      locusState.dependent,
      locusState.driver,
      { kind: 'circle', centre, radius, from: 0, to: Math.PI * 2 },
      240,
    );
    if (!result) {
      setLocusState((current) => ({ ...current, message: 'The locus could not be sampled from these two points.' }));
      return;
    }
    setLocusState((current) => ({
      ...current,
      result,
      message: `${result.points.length} computed positions along a circle centred at the origin, radius ${radius.toFixed(2)}.`,
    }));
  }, [doc, locusState.dependent, locusState.driver, scene]);

  const startAnimation = useCallback(() => {
    const driverId = locusState.driver || selection.find((id) => scene.movable.has(id));
    if (!driverId) {
      setLocusState((current) => ({ ...current, message: 'Choose a driver point (or select a free point) before playing.' }));
      return;
    }
    const driver = scene.points.get(driverId);
    if (!driver) return;
    const centre = { x: 0, y: 0 };
    const radius = Math.max(0.5, distance(driver, centre));
    animationSetup.current = { id: driverId, origin: driver, centre, radius };
    animationAngle.current = Math.atan2(driver.y - centre.y, driver.x - centre.x);
    animationBase.current = doc;
    setAnimation((current) => ({ ...current, playing: true }));
  }, [doc, locusState.driver, scene, selection]);

  const moveDriver = useCallback(
    (angle: number) => {
      const setup = animationSetup.current;
      if (!setup) return;
      const position = {
        x: setup.centre.x + setup.radius * Math.cos(angle),
        y: setup.centre.y + setup.radius * Math.sin(angle),
      };
      liveDoc({
        ...docRef.current,
        objects: docRef.current.objects.map((object) =>
          object.id === setup.id && object.kind === 'point' && object.def.type === 'free'
            ? { ...object, def: { type: 'free', x: position.x, y: position.y } }
            : object,
        ),
      });
    },
    [liveDoc],
  );

  useEffect(() => {
    if (!animation.playing) return;
    const timer = window.setInterval(() => {
      animationAngle.current += 0.06 * animation.speed;
      moveDriver(animationAngle.current);
    }, 40);
    return () => window.clearInterval(timer);
  }, [animation.playing, animation.speed, moveDriver]);

  const pauseAnimation = useCallback(() => {
    setAnimation((current) => ({ ...current, playing: false }));
    const base = animationBase.current;
    if (base) commitFrom(base, docRef.current, 'Animation');
    animationBase.current = null;
  }, [commitFrom]);

  const resetAnimation = useCallback(() => {
    const setup = animationSetup.current;
    setAnimation((current) => ({ ...current, playing: false }));
    if (setup) {
      const restored: GeometryDocument = {
        ...docRef.current,
        objects: docRef.current.objects.map((object) =>
          object.id === setup.id && object.kind === 'point' && object.def.type === 'free'
            ? { ...object, def: { type: 'free', x: setup.origin.x, y: setup.origin.y } }
            : object,
        ),
      };
      commitFrom(animationBase.current ?? docRef.current, restored, 'Animation reset');
      animationBase.current = null;
    }
  }, [commitFrom]);

  const stepAnimation = useCallback(
    (direction: 1 | -1) => {
      if (!animationSetup.current) {
        const driverId = locusState.driver || selection.find((id) => scene.movable.has(id));
        if (!driverId) return;
        const driver = scene.points.get(driverId);
        if (!driver) return;
        const centre = { x: 0, y: 0 };
        animationSetup.current = {
          id: driverId,
          origin: driver,
          centre,
          radius: Math.max(0.5, distance(driver, centre)),
        };
        animationAngle.current = Math.atan2(driver.y - centre.y, driver.x - centre.x);
        animationBase.current = doc;
      }
      const base = animationBase.current ?? doc;
      animationAngle.current += direction * 0.12;
      const setup = animationSetup.current;
      if (!setup) return;
      const position = {
        x: setup.centre.x + setup.radius * Math.cos(animationAngle.current),
        y: setup.centre.y + setup.radius * Math.sin(animationAngle.current),
      };
      const next: GeometryDocument = {
        ...docRef.current,
        objects: docRef.current.objects.map((object) =>
          object.id === setup.id && object.kind === 'point' && object.def.type === 'free'
            ? { ...object, def: { type: 'free', x: position.x, y: position.y } }
            : object,
        ),
      };
      liveDoc(next);
      void base;
    },
    [doc, liveDoc, locusState.driver, scene, selection],
  );

  /* ---------------------------------- library ------------------------------- */

  const saveBoard = useCallback(
    (name: string, folderId: string | null) => {
      const id = activeBoardId ?? makeId('board');
      const board: SavedBoard = {
        id,
        name,
        folderId,
        savedAt: new Date().toISOString(),
        doc: { ...doc, title: name },
      };
      const next = [board, ...library.filter((entry) => entry.id !== id)];
      setLibrary(next);
      saveLibrary(next);
      setActiveBoardId(id);
      commitDoc({ ...doc, title: name }, 'Construction saved');
      setDialog(null);
      setMessage(`Saved “${name}” in this browser.`);
    },
    [activeBoardId, commitDoc, doc, library],
  );

  const openBoard = useCallback((board: SavedBoard) => {
    setStack(createHistory<Snapshot>({ doc: board.doc, log: [] }));
    setActiveBoardId(board.id);
    setSelection([]);
    setSession(beginSession('select'));
    setDialog(null);
    setMessage(`Opened “${board.name}”.`);
  }, []);

  const deleteBoard = useCallback(
    (board: SavedBoard) => {
      const next = library.filter((entry) => entry.id !== board.id);
      setLibrary(next);
      saveLibrary(next);
      if (activeBoardId === board.id) setActiveBoardId(null);
    },
    [activeBoardId, library],
  );

  const duplicateBoard = useCallback(
    (board: SavedBoard) => {
      const copy: SavedBoard = {
        ...board,
        id: makeId('board'),
        name: duplicateName(board.name),
        savedAt: new Date().toISOString(),
      };
      const next = [copy, ...library];
      setLibrary(next);
      saveLibrary(next);
      setMessage(`Duplicated as “${copy.name}”.`);
    },
    [library],
  );

  const renameBoard = useCallback(
    (board: SavedBoard, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const next = library.map((entry) => (entry.id === board.id ? { ...entry, name: trimmed } : entry));
      setLibrary(next);
      saveLibrary(next);
    },
    [library],
  );

  const createFolder = useCallback(
    (name: string) => {
      const folder = { id: makeId('folder'), name };
      const next = [...folders, folder];
      setFolders(next);
      saveFolders(next);
    },
    [folders],
  );

  /* ---------------------------------- exports ------------------------------- */

  const svgMarkup = useCallback(() => {
    const model = buildSceneModel(doc, scene, projection, {
      theme,
      selection: [],
      hovered: null,
      trace: trace.points,
      locus: locusPaths,
      instrument,
    });
    return sceneToSvg(model, canvasSize, themeColors(theme));
  }, [canvasSize, doc, instrument, locusPaths, projection, scene, theme, trace.points]);

  const exportPng = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) {
      setMessage('The canvas is not ready yet.');
      return;
    }
    try {
      const dataUrl = stage.toDataURL({ pixelRatio: 2 });
      const ok = downloadDataUrl(safeFileName(doc.title, 'png'), dataUrl);
      setMessage(ok ? 'PNG exported.' : 'The PNG could not be written.');
    } catch {
      setMessage('The PNG could not be written by this browser.');
    }
  }, [doc.title]);

  const exportSvg = useCallback(() => {
    const ok = downloadText(safeFileName(doc.title, 'svg'), svgMarkup(), 'image/svg+xml');
    setMessage(ok ? 'SVG exported.' : 'The SVG could not be written.');
  }, [doc.title, svgMarkup]);

  const exportCsv = useCallback(() => {
    if (!measurementCsvRows.length) {
      setMessage('There are no measurements to export yet.');
      return;
    }
    const ok = downloadText(safeFileName(`${doc.title}-measurements`, 'csv'), measurementsCsv(measurementCsvRows), 'text/csv');
    setMessage(ok ? 'Measurements exported as CSV.' : 'The CSV could not be written.');
  }, [doc.title, measurementCsvRows]);

  const exportJson = useCallback(() => {
    const ok = downloadText(safeFileName(doc.title, 'json'), boardJson(doc), 'application/json');
    setMessage(ok ? 'Construction JSON exported.' : 'The JSON could not be written.');
  }, [doc.title, doc]);

  const printBoard = useCallback(() => {
    const ok = openPrintWindow(printSvgDocument(svgMarkup(), doc.title));
    setMessage(ok ? 'Print sheet opened.' : 'The print window was blocked by the browser.');
  }, [doc.title, svgMarkup]);

  const copyShareLink = useCallback(async () => {
    if (!shareUrl) {
      setMessage('This construction is too large to encode in a share link.');
      return;
    }
    const ok = await copyToClipboard(shareUrl);
    setMessage(ok ? 'Share link copied. It encodes the whole construction.' : 'The link could not be copied; select it from the dialog instead.');
  }, [shareUrl]);

  /* ----------------------------------- render ------------------------------- */

  const clearBoard = useCallback(() => {
    commitDoc(clearDocument(doc), 'Canvas cleared');
    setSelection([]);
    setTrace({ pointId: '', points: [] });
    setLocusState({ dependent: '', driver: '', result: null, message: 'Choose a dependent point and a free driver point.' });
    setDialog(null);
  }, [commitDoc, doc]);

  const sidePanels: Array<{ id: SidePanel; label: string }> = [
    { id: 'properties', label: 'Properties' },
    { id: 'instruments', label: 'Instruments' },
    { id: 'transform', label: 'Transform' },
    { id: 'guides', label: 'Guides' },
    { id: 'triangle', label: 'Triangle' },
    { id: 'quadrilateral', label: 'Quadrilateral' },
  ];

  return (
    <div className={`geometry-workspace ${maximized ? 'is-maximized' : ''}`.trim()}>
      <header className="geometry-topbar">
        <div className="geometry-topbar__title">
          <input
            className="geometry-title-input"
            value={doc.title}
            aria-label="Construction title"
            onChange={(event) => setStack((current) => replacePresent(current, { ...current.present, doc: { ...current.present.doc, title: event.target.value.slice(0, 120) } }))}
          />
          <span className="small muted">{doc.objects.length} objects · {doc.constraints.length} constraints</span>
        </div>
        <div className="geometry-topbar__actions">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setMaximized((value) => !value)}
            ariaLabel={maximized ? 'Minimize board (Esc)' : 'Maximize board (F11)'}
          >
            {maximized ? '⤡ Minimize' : '⤢ Maximize'}
          </Button>
          <Button size="sm" variant="ghost" onClick={undo} disabled={!canUndoNow} ariaLabel="Undo">↺ Undo</Button>
          <Button size="sm" variant="ghost" onClick={redo} disabled={!canRedoNow} ariaLabel="Redo">↻ Redo</Button>
          <Button size="sm" onClick={() => setDialog('save')}>Save</Button>
          <Button size="sm" onClick={() => setDialog('open')}>Open</Button>
          <Button size="sm" onClick={() => setDialog('export')}>Export</Button>
          <Button size="sm" variant="ghost" onClick={() => setDialog('shortcuts')}>Keys</Button>
          <Button size="sm" variant="ghost" onClick={() => setDialog('clear')}>Clear</Button>
        </div>
      </header>

      <div className="geometry-params" aria-label="Tool parameters">
        <ToolNumberField
          label="Polygon sides"
          value={params.sides}
          min={3}
          max={24}
          onChange={(sides) => setParams((current) => ({ ...current, sides }))}
          suffix="3–24 · [ ]"
        />
        <ToolNumberField
          label="Compass width"
          value={params.compassRadius}
          min={0}
          max={1000}
          step={0.5}
          decimals={2}
          onChange={(compassRadius) => setParams((current) => ({ ...current, compassRadius }))}
          suffix="0 = click a point"
        />
        <label className="small geometry-param">
          <span>Angle display</span>
          <select
            value={params.reflex ? 'reflex' : 'acute'}
            onChange={(event) => setParams((current) => ({ ...current, reflex: event.target.value === 'reflex' }))}
          >
            <option value="acute">Acute / obtuse</option>
            <option value="reflex">Reflex</option>
          </select>
        </label>
      </div>

      <div className="geometry-layout">
        <ToolPalette tool={session.tool} onPick={(tool) => { setSession(beginSession(tool)); setMessage(''); }} />

        <div className="geometry-centre">
          <div className="geometry-canvas-shell">
            <BoardStage
              doc={doc}
              scene={scene}
              theme={theme}
              selection={selection}
              hovered={hovered}
              session={session}
              regularSides={params.sides}
              trace={trace.points}
              locus={locusPaths}
              instrument={instrument}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerLeave}
              onWheel={handleWheel}
              onDoubleClick={finishPolygon}
              onSize={setCanvasSize}
              stageRef={stageRef}
            />
            <div className="geometry-canvas-controls" role="group" aria-label="View controls">
              <button
                type="button"
                className="geometry-canvas-button"
                title="Zoom in"
                onClick={() => {
                  const scale = Math.min(400, doc.viewport.scale * 1.2);
                  liveDoc(setViewport(doc, doc.viewport.centre, scale));
                }}
              >
                +
              </button>
              <button
                type="button"
                className="geometry-canvas-button"
                title="Zoom out"
                onClick={() => {
                  const scale = Math.max(6, doc.viewport.scale / 1.2);
                  liveDoc(setViewport(doc, doc.viewport.centre, scale));
                }}
              >
                −
              </button>
              <button
                type="button"
                className="geometry-canvas-button"
                title="Return the origin to the centre"
                onClick={() => liveDoc(setViewport(doc, { x: 0, y: 0 }, doc.viewport.scale))}
              >
                ⌂
              </button>
              <button
                type="button"
                className="geometry-canvas-button"
                title="Fit the construction"
                onClick={() => {
                  const points = [...scene.points.values()];
                  if (!points.length) return;
                  const xs = points.map((point) => point.x);
                  const ys = points.map((point) => point.y);
                  const minX = Math.min(...xs);
                  const maxX = Math.max(...xs);
                  const minY = Math.min(...ys);
                  const maxY = Math.max(...ys);
                  const spanX = Math.max(1, maxX - minX);
                  const spanY = Math.max(1, maxY - minY);
                  const scale = Math.min(400, Math.max(6, Math.min(canvasSize.width / (spanX * 1.35), canvasSize.height / (spanY * 1.35))));
                  liveDoc(setViewport(doc, { x: (minX + maxX) / 2, y: (minY + maxY) / 2 }, scale));
                }}
              >
                ⤢
              </button>
            </div>
          </div>

          <div className="geometry-status" role="status">
            <div className="geometry-status__hint">
              <Badge tone="outline">{session.tool}</Badge>
              <span>
                {sessionHint(session)}
                {session.tool === 'regular' ? ` · ${params.sides} sides` : ''}
                {session.tool === 'compass' ? ` · width ${params.compassRadius > 0 ? params.compassRadius : 'from points'}` : ''}
              </span>
            </div>
            {message ? (
              <div className="geometry-status__message">
                <span>{message}</span>
                <button type="button" className="icon-btn" aria-label="Dismiss message" onClick={() => setMessage('')}>×</button>
              </div>
            ) : (
              <span className="small muted">
                {selection.length ? `${selection.length} selected` : 'Nothing selected'} · drag a point to test its dependencies
              </span>
            )}
          </div>
        </div>

        <aside className="geometry-side" aria-label="Tools and properties">
          <nav className="geometry-side__tabs" role="tablist" aria-label="Panels">
            {sidePanels.map((panel) => (
              <button
                key={panel.id}
                type="button"
                role="tab"
                aria-selected={sidePanel === panel.id}
                className={`geometry-side__tab ${sidePanel === panel.id ? 'is-active' : ''}`.trim()}
                onClick={() => setSidePanel(panel.id)}
              >
                {panel.label}
              </button>
            ))}
          </nav>

          <div className="geometry-side__body">
            {sidePanel === 'properties' ? (
              <PropertiesPanel
                doc={doc}
                scene={scene}
                selection={selection}
                onRename={handleRename}
                onUpdate={handleUpdate}
                onMovePoint={handleMovePoint}
                onSetRadius={handleSetRadius}
                onSetFixed={(id, fixed) => commitDoc(setPointFixed(doc, id, fixed), fixed ? 'Point fixed' : 'Point released')}
                onAddConstraint={handleAddConstraint}
                onRemoveConstraint={handleRemoveConstraint}
                onSettings={handleSettings}
                onMeasure={handleMeasure}
                onDuplicate={duplicateSelection}
                onDelete={deleteSelection}
                onGroup={handleGroup}
                onClearSelection={() => setSelection([])}
              />
            ) : null}

            {sidePanel === 'instruments' ? (
              <InstrumentsPanel
                doc={doc}
                scene={scene}
                selection={selection}
                overlay={instrument?.kind ?? null}
                onOverlay={(kind) => {
                  if (!kind) {
                    setInstrument(null);
                    return;
                  }
                  const centre = doc.viewport.centre;
                  setInstrument(
                    kind === 'ruler'
                      ? { kind, a: { x: centre.x - 3, y: centre.y - 2 }, b: { x: centre.x + 3, y: centre.y - 2 } }
                      : { kind, a: { x: centre.x - 2, y: centre.y + 0.5 }, b: { x: centre.x + 2, y: centre.y + 0.5 } },
                  );
                }}
                onAction={handleInstrumentAction}
              />
            ) : null}

            {sidePanel === 'transform' ? (
              <TransformPanel
                selectionCount={selection.length}
                hasReflectionLine={selection.some((id) => doc.objects.find((object) => object.id === id)?.kind === 'line')}
                onApply={handleTransform}
                message={transformMessage}
              />
            ) : null}

            {sidePanel === 'guides' ? (
              <GuidesPanel
                activeGuideId={guideId}
                onOpen={(id) => {
                  setGuideId(id);
                  setGuideStep(0);
                  setGuideHint(0);
                  setBottomTab('instructions');
                  setBottomCollapsed(false);
                }}
              />
            ) : null}

            {sidePanel === 'triangle' ? (
              <TriangleExplorer
                doc={doc}
                scene={scene}
                selection={selection}
                onBuild={buildTriangle}
                onAddCentre={handleTriangleCentre}
                onAddLine={handleTriangleLine}
                onAddCircumcircle={() => handleTriangleCircle('circumcircle')}
                onAddIncircle={() => handleTriangleCircle('incircle')}
              />
            ) : null}

            {sidePanel === 'quadrilateral' ? (
              <QuadrilateralExplorer doc={doc} scene={scene} selection={selection} onBuild={buildQuadrilateral} />
            ) : null}
          </div>
        </aside>
      </div>

      <BottomPanel
        doc={doc}
        scene={scene}
        history={snapshot.log}
        selection={selection}
        tab={bottomTab}
        collapsed={bottomCollapsed}
        onTab={setBottomTab}
        onToggleCollapsed={() => setBottomCollapsed((value) => !value)}
        onSelect={(id, additive) => select(id, additive)}
        onToggleVisible={(id) => {
          const object = doc.objects.find((entry) => entry.id === id);
          if (object) handleUpdate(id, { visible: !object.visible });
        }}
        onDelete={(id) => {
          const result = deleteObjects(doc, [id]);
          commitDoc(result.doc, 'Deleted an object', result.removed);
        }}
        measurements={measurements}
        onExportMeasurements={exportCsv}
        guide={guide}
        guideStep={guideStep}
        guideHint={guideHint}
        guideCheck={guideCheck}
        onGuideHint={() => setGuideHint((value) => value + 1)}
        onGuideStep={setGuideStep}
        onCloseGuide={() => setGuideId(null)}
        locus={{
          result: locusState.result,
          dependent: locusState.dependent,
          driver: locusState.driver,
          candidates: doc.objects.filter((object) => object.kind === 'point'),
          onDependent: (id) => setLocusState((current) => ({ ...current, dependent: id })),
          onDriver: (id) => setLocusState((current) => ({ ...current, driver: id })),
          onCompute: runLocus,
          onClear: () => setLocusState((current) => ({ ...current, result: null, message: 'Locus cleared.' })),
          message: locusState.message,
          playing: animation.playing,
          speed: animation.speed,
          onPlay: startAnimation,
          onPause: pauseAnimation,
          onReset: resetAnimation,
          onSpeed: (speed) => setAnimation((current) => ({ ...current, speed })),
          onStep: stepAnimation,
          tracePoints: trace.points,
          onClearTrace: () => setTrace({ pointId: '', points: [] }),
        }}
      />

      <SaveBoardDialog
        open={dialog === 'save'}
        currentName={doc.title}
        folders={folders}
        onSave={saveBoard}
        onClose={() => setDialog(null)}
      />
      <OpenBoardDialog
        open={dialog === 'open'}
        boards={library}
        folders={folders}
        activeId={activeBoardId}
        onOpen={openBoard}
        onDelete={deleteBoard}
        onDuplicate={duplicateBoard}
        onRename={renameBoard}
        onCreateFolder={createFolder}
        onClose={() => setDialog(null)}
      />
      <ExportDialog
        open={dialog === 'export'}
        name={doc.title}
        shareUrl={shareUrl}
        onPng={exportPng}
        onSvg={exportSvg}
        onCsv={exportCsv}
        onJson={exportJson}
        onPrint={printBoard}
        onShare={copyShareLink}
        onClose={() => setDialog(null)}
        message={message}
      />
      <ShortcutsDialog open={dialog === 'shortcuts'} onClose={() => setDialog(null)} />
      <ConfirmDialog
        open={dialog === 'clear'}
        title="Clear the canvas?"
        message="Every object and constraint on this board will be removed. Saved constructions are not affected. You can still undo this with Ctrl/⌘ Z."
        confirmLabel="Clear canvas"
        onConfirm={clearBoard}
        onClose={() => setDialog(null)}
      />

      {session.pendingText ? (
        <div className="geometry-text-dialog" role="dialog" aria-label="Place a text label">
          <label htmlFor="geometry-text-input">Label text</label>
          <input
            id="geometry-text-input"
            className="input"
            value={textDraft}
            maxLength={240}
            onChange={(event) => setTextDraft(event.target.value)}
            autoFocus
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                const at = session.pendingText?.at;
                if (!at) return;
                const result = placeTextObject(doc, at, textDraft);
                if (result.error) setMessage(result.error);
                else {
                  commitDoc(result.doc, result.event ?? 'Text label placed');
                  setTextDraft('');
                  setSession(beginSession('text'));
                }
              }
              if (event.key === 'Escape') {
                setTextDraft('');
                setSession(beginSession('text'));
              }
            }}
          />
          <div className="row" style={{ gap: 6 }}>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                const at = session.pendingText?.at;
                if (!at) return;
                const result = placeTextObject(doc, at, textDraft);
                if (result.error) setMessage(result.error);
                else {
                  commitDoc(result.doc, result.event ?? 'Text label placed');
                  setTextDraft('');
                  setSession(beginSession('text'));
                }
              }}
            >
              Place label
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setTextDraft(''); setSession(beginSession('text')); }}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

    </div>
  );
}
