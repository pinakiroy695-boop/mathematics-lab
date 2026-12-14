/**
 * Undo/redo history for the board.
 *
 * The history stores whole snapshots, because a geometry document is a value:
 * objects, constraints and history entries are replaced immutably by every
 * operation. Snapshots are cheap enough at classroom scale and make undo exact.
 */

export interface HistoryStack<T> {
  past: T[];
  present: T;
  future: T[];
}

const DEFAULT_LIMIT = 120;

export function createHistory<T>(present: T): HistoryStack<T> {
  return { past: [], present, future: [] };
}

/** Record a new present. A reference-equal present is ignored. */
export function commit<T>(stack: HistoryStack<T>, next: T, limit = DEFAULT_LIMIT): HistoryStack<T> {
  if (next === stack.present) return stack;
  const past = [...stack.past, stack.present];
  return {
    past: past.slice(Math.max(0, past.length - limit)),
    present: next,
    future: [],
  };
}

export function undo<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  return {
    past: stack.past.slice(0, -1),
    present: previous,
    future: [stack.present, ...stack.future].slice(0, DEFAULT_LIMIT),
  };
}

export function redo<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.future.length === 0) return stack;
  const [next, ...rest] = stack.future;
  return {
    past: [...stack.past, stack.present].slice(-DEFAULT_LIMIT),
    present: next,
    future: rest,
  };
}

/** Replace the present without touching the undo trail (live drag frames). */
export function replace<T>(stack: HistoryStack<T>, next: T): HistoryStack<T> {
  return { ...stack, present: next };
}

export function canUndo<T>(stack: HistoryStack<T>): boolean {
  return stack.past.length > 0;
}

export function canRedo<T>(stack: HistoryStack<T>): boolean {
  return stack.future.length > 0;
}

/** Keep the last N undo entries, used when a saved board is reopened. */
export function seedHistory<T>(present: T): HistoryStack<T> {
  return { past: [], present, future: [] };
}
