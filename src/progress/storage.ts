import {
  AppData,
  AttemptRecord,
  Bookmark,
  ClassId,
  LabActivity,
  ModuleId,
  Preferences,
  Question,
  SessionSummary,
} from '../types';
import { ALL_MODULES, MODULE_BY_ID } from '../content/curriculum';
import { LAB_EXPERIMENT_BY_ID } from '../lab/catalog';

export const STORAGE_KEY = 'mathematics-lab:data';
export const CLASS7_STORAGE_KEY = 'mathematics-lab:data:class7';
export const PREFERENCES_KEY = 'mathematics-lab:preferences';
export const SCHEMA_VERSION = 2;

/** Class 8 keeps its original key so existing progress is never lost. */
export function storageKeyFor(classId: ClassId = '8'): string {
  return classId === '7' ? CLASS7_STORAGE_KEY : STORAGE_KEY;
}

export const DEFAULT_DAILY_TARGET = 10;

export const DEFAULT_PREFERENCES: Preferences = {
  theme: 'system',
  reduceMotion: false,
  fontScale: 'normal',
  showHintsByDefault: false,
  defaultDifficulty: 'easy',
  sound: true,
  displayName: '',
  dailyTarget: DEFAULT_DAILY_TARGET,
};

export function defaultAppData(classId: ClassId = '8'): AppData {
  return {
    version: SCHEMA_VERSION,
    classId,
    preferences: { ...DEFAULT_PREFERENCES },
    attempts: [],
    sessions: [],
    studiedTopics: {},
    bookmarks: [],
    mistakes: {},
    lab: {},
  };
}

const MODULE_IDS = new Set<string>(ALL_MODULES.map((m) => m.id));
const MAX_ATTEMPTS = 6000;
const MAX_SESSIONS = 400;
const MAX_MISTAKES = 300;
const MAX_LAB_ENTRIES = 100;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function sanitiseAttempts(raw: unknown): AttemptRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: AttemptRecord[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    if (typeof item.id !== 'string' || typeof item.questionId !== 'string') continue;
    if (typeof item.moduleId !== 'string' || !MODULE_IDS.has(item.moduleId)) continue;
    if (typeof item.correct !== 'boolean') continue;
    if (typeof item.at !== 'string' || Number.isNaN(Date.parse(item.at))) continue;
    out.push({
      id: item.id,
      sessionId: typeof item.sessionId === 'string' ? item.sessionId : 'legacy',
      questionId: item.questionId,
      moduleId: item.moduleId as ModuleId,
      topicId: typeof item.topicId === 'string' ? item.topicId : 'unknown',
      topicTitle: typeof item.topicTitle === 'string' ? item.topicTitle : 'Topic',
      difficulty: item.difficulty === 'easy' || item.difficulty === 'medium' || item.difficulty === 'hard' ? item.difficulty : 'medium',
      type: (typeof item.type === 'string' ? item.type : 'integer') as AttemptRecord['type'],
      correct: item.correct,
      marks: typeof item.marks === 'number' && item.marks >= 0 ? item.marks : 1,
      timeMs: typeof item.timeMs === 'number' && item.timeMs >= 0 ? item.timeMs : 0,
      at: item.at,
    });
  }
  return out.slice(-MAX_ATTEMPTS);
}

function sanitiseSessions(raw: unknown): SessionSummary[] {
  if (!Array.isArray(raw)) return [];
  const out: SessionSummary[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    if (typeof item.id !== 'string') continue;
    if (typeof item.startedAt !== 'string' || Number.isNaN(Date.parse(item.startedAt))) continue;
    out.push({
      id: item.id,
      startedAt: item.startedAt,
      endedAt: typeof item.endedAt === 'string' ? item.endedAt : item.startedAt,
      mode: (typeof item.mode === 'string' ? item.mode : 'mixed') as SessionSummary['mode'],
      modules: Array.isArray(item.modules)
        ? (item.modules.filter((m) => typeof m === 'string' && MODULE_IDS.has(m)) as ModuleId[])
        : [],
      topics: Array.isArray(item.topics) ? item.topics.filter((t): t is string => typeof t === 'string') : [],
      questionCount: typeof item.questionCount === 'number' ? item.questionCount : 0,
      answered: typeof item.answered === 'number' ? item.answered : 0,
      correct: typeof item.correct === 'number' ? item.correct : 0,
      totalMarks: typeof item.totalMarks === 'number' ? item.totalMarks : 0,
      earnedMarks: typeof item.earnedMarks === 'number' ? item.earnedMarks : 0,
      durationMs: typeof item.durationMs === 'number' ? item.durationMs : 0,
      timed: item.timed === true,
      timeLimitSec: typeof item.timeLimitSec === 'number' ? item.timeLimitSec : undefined,
    });
  }
  return out.slice(-MAX_SESSIONS);
}

function sanitiseBookmarks(raw: unknown): Bookmark[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((b): b is Bookmark => {
      if (!isRecord(b)) return false;
      return typeof b.id === 'string' && typeof b.label === 'string' && (b.kind === 'question' || b.kind === 'formula');
    })
    .map((b) => ({
      id: b.id,
      kind: b.kind,
      label: b.label,
      detail: typeof b.detail === 'string' ? b.detail : '',
      moduleId: typeof b.moduleId === 'string' && MODULE_IDS.has(b.moduleId) ? (b.moduleId as ModuleId) : undefined,
      createdAt: typeof b.createdAt === 'string' ? b.createdAt : new Date().toISOString(),
    }))
    .slice(-200);
}

function sanitiseMistakes(raw: unknown): Record<string, Question> {
  if (!isRecord(raw)) return {};
  const out: Record<string, Question> = {};
  Object.entries(raw).slice(-MAX_MISTAKES).forEach(([key, value]) => {
    if (!isRecord(value)) return;
    if (typeof value.id !== 'string' || typeof value.prompt !== 'string' || !value.answer) return;
    out[key] = value as unknown as Question;
  });
  return out;
}

function sanitiseStudied(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) return {};
  const out: Record<string, string> = {};
  Object.entries(raw).forEach(([key, value]) => {
    if (typeof value === 'string' && key.includes(':')) {
      const [moduleId] = key.split(':');
      if (MODULE_IDS.has(moduleId)) out[key] = value;
    }
  });
  return out;
}

function sanitiseLab(raw: unknown): Record<string, LabActivity> {
  if (!isRecord(raw)) return {};
  const out: Record<string, LabActivity> = {};
  Object.entries(raw)
    .slice(0, MAX_LAB_ENTRIES)
    .forEach(([id, value]) => {
      if (!LAB_EXPERIMENT_BY_ID[id] || !isRecord(value)) return;
      if (typeof value.openedAt !== 'string' || Number.isNaN(Date.parse(value.openedAt))) return;
      const entry: LabActivity = { openedAt: value.openedAt };
      if (typeof value.completedAt === 'string' && !Number.isNaN(Date.parse(value.completedAt))) {
        entry.completedAt = value.completedAt;
      }
      out[id] = entry;
    });
  return out;
}

function sanitisePreferences(raw: unknown): Preferences {
  if (!isRecord(raw)) return { ...DEFAULT_PREFERENCES };
  return {
    theme: raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : 'system',
    reduceMotion: raw.reduceMotion === true,
    fontScale: raw.fontScale === 'large' ? 'large' : 'normal',
    showHintsByDefault: raw.showHintsByDefault === true,
    defaultDifficulty:
      raw.defaultDifficulty === 'medium' || raw.defaultDifficulty === 'hard' ? raw.defaultDifficulty : 'easy',
    sound: raw.sound === true,
    displayName: typeof raw.displayName === 'string' ? raw.displayName.trim().slice(0, 40) : '',
    dailyTarget:
      typeof raw.dailyTarget === 'number' && Number.isFinite(raw.dailyTarget)
        ? Math.min(50, Math.max(5, Math.round(raw.dailyTarget)))
        : DEFAULT_DAILY_TARGET,
  };
}

/** Turn untrusted stored data into a valid AppData object. */
export function sanitiseAppData(raw: unknown, classId: ClassId = '8'): AppData {
  if (!isRecord(raw)) return defaultAppData(classId);
  return {
    version: SCHEMA_VERSION,
    classId,
    preferences: sanitisePreferences(raw.preferences),
    attempts: sanitiseAttempts(raw.attempts),
    sessions: sanitiseSessions(raw.sessions),
    studiedTopics: sanitiseStudied(raw.studiedTopics),
    bookmarks: sanitiseBookmarks(raw.bookmarks),
    mistakes: sanitiseMistakes(raw.mistakes),
    lab: sanitiseLab(raw.lab),
  };
}

/** Preferences are shared by both classes so theme and sound do not jump. */
function readSharedPreferences(): Preferences | null {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? sanitisePreferences(parsed) : null;
  } catch {
    return null;
  }
}

export function loadAppData(classId: ClassId = '8'): AppData {
  try {
    const raw = window.localStorage.getItem(storageKeyFor(classId));
    if (!raw) {
      const shared = readSharedPreferences();
      const fresh = defaultAppData(classId);
      return shared ? { ...fresh, preferences: shared } : fresh;
    }
    const parsed: unknown = JSON.parse(raw);
    const data = sanitiseAppData(parsed, classId);
    const shared = readSharedPreferences();
    return shared ? { ...data, preferences: shared } : data;
  } catch {
    // Corrupted JSON must never wipe the app: start fresh in memory only.
    return defaultAppData(classId);
  }
}

export function saveAppData(data: AppData, classId: ClassId = '8'): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(storageKeyFor(classId), JSON.stringify({ ...data, classId }));
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(data.preferences));
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof DOMException && (error.name === 'QuotaExceededError' || error.code === 22)
        ? 'Browser storage is full. Export your progress, then reset a module to free space.'
        : 'Progress could not be saved in this browser.';
    return { ok: false, error: message };
  }
}

export function clearAppData(classId: ClassId = '8'): void {
  try {
    window.localStorage.removeItem(storageKeyFor(classId));
  } catch {
    /* storage might be unavailable; nothing else to do */
  }
}

export interface ExportEnvelope {
  app: 'mathematics-lab';
  schemaVersion: number;
  exportedAt: string;
  classId: ClassId;
  data: AppData;
}

export function serialiseData(data: AppData, classId: ClassId = data.classId ?? '8'): string {
  const envelope: ExportEnvelope = {
    app: 'mathematics-lab',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    classId,
    data: { ...data, classId },
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseImported(text: string): { ok: true; data: AppData } | { ok: false; error: string } {
  if (!text.trim()) return { ok: false, error: 'The file is empty.' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  if (!isRecord(parsed)) return { ok: false, error: 'The file does not contain a progress object.' };

  // Accept both the exported envelope and a bare data object.
  const candidate = isRecord(parsed.data) ? parsed.data : parsed;
  if (isRecord(parsed) && 'app' in parsed && parsed.app !== 'mathematics-lab') {
    return { ok: false, error: 'This file was not exported from Mathematics Lab.' };
  }
  if (!('attempts' in candidate) && !('preferences' in candidate) && !('sessions' in candidate)) {
    return { ok: false, error: 'The file does not look like a Mathematics Lab progress backup.' };
  }
  const version = typeof candidate.version === 'number' ? candidate.version : 0;
  if (version > SCHEMA_VERSION) {
    return { ok: false, error: 'This backup was created by a newer version of the app and cannot be imported.' };
  }
  const classId: ClassId = parsed.classId === '7' || candidate.classId === '7' ? '7' : '8';
  const data = sanitiseAppData(candidate, classId);
  return { ok: true, data };
}

export function exportFilename(classId: ClassId = '8'): string {
  const stamp = new Date().toISOString().slice(0, 10);
  return `mathematics-lab-class-${classId}-progress-${stamp}.json`;
}

export function moduleTopicKeys(moduleId: ModuleId): string[] {
  return (MODULE_BY_ID[moduleId]?.topics ?? []).map((t) => `${moduleId}:${t.id}`);
}
