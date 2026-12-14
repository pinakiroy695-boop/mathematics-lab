import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from 'react';
import {
  AppData,
  AttemptRecord,
  Bookmark,
  ModuleId,
  ModuleStat,
  OverallStats,
  Preferences,
  Question,
  SessionSummary,
  TopicStat,
} from '../types';
import {
  defaultAppData,
  exportFilename,
  loadAppData,
  parseImported,
  saveAppData,
  serialiseData,
} from './storage';
import { computeModuleStats, computeOverall, computeTopicStats } from './statistics';
import { applyTheme } from '../app/theme';
import { useClass } from '../classes/ClassProvider';
import { ClassId } from '../types';

interface ProgressContextValue {
  data: AppData;
  topics: TopicStat[];
  modules: ModuleStat[];
  overall: OverallStats;
  preferences: Preferences;
  saveError: string | null;
  recordAttempt: (question: Question, correct: boolean, timeMs: number, sessionId: string) => void;
  recordSession: (session: SessionSummary) => void;
  markStudied: (moduleId: ModuleId, topicId: string) => void;
  updatePreferences: (patch: Partial<Preferences>) => void;
  toggleBookmark: (bookmark: Bookmark) => void;
  isBookmarked: (id: string) => boolean;
  markLabOpened: (experimentId: string) => void;
  markLabCompleted: (experimentId: string) => void;
  resetModule: (moduleId: ModuleId) => void;
  resetAllProgress: () => void;
  resetPreferences: () => void;
  importData: (text: string) => { ok: boolean; error?: string };
  exportData: () => string;
  downloadExport: () => void;
  dismissSaveError: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { classId, modules: curriculumModules } = useClass();
  const [data, setData] = useState<AppData>(() => {
    if (typeof window === 'undefined') return defaultAppData(classId);
    return loadAppData(classId);
  });
  const [saveError, setSaveError] = useState<string | null>(null);
  const loadedClass = useRef<ClassId>(classId);

  // Switching class swaps the whole progress record; the previous class is
  // already saved under its own storage key, so nothing is lost or mixed.
  useEffect(() => {
    if (loadedClass.current === classId) return;
    loadedClass.current = classId;
    setData(loadAppData(classId));
  }, [classId]);

  useEffect(() => {
    // Never write one class's record into the other class's key.
    if (data.classId && data.classId !== classId) return;
    const result = saveAppData(data, classId);
    setSaveError(result.ok ? null : result.error ?? 'Progress could not be saved.');
  }, [data, classId]);

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = data.preferences.reduceMotion ? 'true' : 'false';
    document.documentElement.dataset.fontScale = data.preferences.fontScale;
  }, [data.preferences.reduceMotion, data.preferences.fontScale]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      applyTheme(data.preferences.theme, false);
      return;
    }
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => applyTheme(data.preferences.theme, query.matches);
    apply();
    if (data.preferences.theme !== 'system') return;
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, [data.preferences.theme]);

  const recordAttempt = useCallback(
    (question: Question, correct: boolean, timeMs: number, sessionId: string) => {
      setData((previous) => {
        const attemptId = `${sessionId}:${question.id}`;
        if (previous.attempts.some((a) => a.id === attemptId)) return previous;
        if (previous.attempts.some((a) => a.sessionId === sessionId && a.questionId === question.id)) {
          return previous;
        }
        const attempt: AttemptRecord = {
          id: attemptId,
          sessionId,
          questionId: question.id,
          moduleId: question.moduleId,
          topicId: question.topicId,
          topicTitle: question.topicTitle,
          difficulty: question.difficulty,
          type: question.type,
          correct,
          marks: question.marks,
          timeMs: Math.max(0, Math.min(timeMs, 30 * 60 * 1000)),
          at: new Date().toISOString(),
        };
        const mistakeKey = `${question.moduleId}:${question.topicId}:${question.prompt}`;
        const mistakes = { ...previous.mistakes };
        if (correct) delete mistakes[mistakeKey];
        else mistakes[mistakeKey] = { ...question, topicTitle: question.topicTitle };
        return {
          ...previous,
          attempts: [...previous.attempts, attempt],
          mistakes,
        };
      });
    },
    [],
  );

  const recordSession = useCallback((session: SessionSummary) => {
    setData((previous) => {
      if (previous.sessions.some((s) => s.id === session.id)) return previous;
      return { ...previous, sessions: [...previous.sessions, session].slice(-400) };
    });
  }, []);

  const markLabOpened = useCallback((experimentId: string) => {
    setData((previous) => {
      const existing = previous.lab[experimentId];
      return {
        ...previous,
        lab: {
          ...previous.lab,
          [experimentId]: {
            openedAt: new Date().toISOString(),
            completedAt: existing?.completedAt,
          },
        },
      };
    });
  }, []);

  const markLabCompleted = useCallback((experimentId: string) => {
    setData((previous) => {
      const existing = previous.lab[experimentId];
      if (existing?.completedAt) return previous;
      const now = new Date().toISOString();
      return {
        ...previous,
        lab: {
          ...previous.lab,
          [experimentId]: { openedAt: existing?.openedAt ?? now, completedAt: now },
        },
      };
    });
  }, []);

  const markStudied = useCallback((moduleId: ModuleId, topicId: string) => {
    setData((previous) => {
      const key = `${moduleId}:${topicId}`;
      if (previous.studiedTopics[key]) return previous;
      return {
        ...previous,
        studiedTopics: { ...previous.studiedTopics, [key]: new Date().toISOString() },
      };
    });
  }, []);

  const updatePreferences = useCallback((patch: Partial<Preferences>) => {
    setData((previous) => ({
      ...previous,
      preferences: { ...previous.preferences, ...patch },
    }));
  }, []);

  const toggleBookmark = useCallback((bookmark: Bookmark) => {
    setData((previous) => {
      const exists = previous.bookmarks.some((b) => b.id === bookmark.id);
      return {
        ...previous,
        bookmarks: exists
          ? previous.bookmarks.filter((b) => b.id !== bookmark.id)
          : [...previous.bookmarks, bookmark].slice(-200),
      };
    });
  }, []);

  const isBookmarked = useCallback(
    (id: string) => data.bookmarks.some((b) => b.id === id),
    [data.bookmarks],
  );

  const resetModule = useCallback((moduleId: ModuleId) => {
    setData((previous) => {
      const studiedTopics = { ...previous.studiedTopics };
      Object.keys(studiedTopics).forEach((key) => {
        if (key.startsWith(`${moduleId}:`)) delete studiedTopics[key];
      });
      const mistakes = { ...previous.mistakes };
      Object.entries(mistakes).forEach(([key, question]) => {
        if (question.moduleId === moduleId) delete mistakes[key];
      });
      return {
        ...previous,
        attempts: previous.attempts.filter((a) => a.moduleId !== moduleId),
        sessions: previous.sessions.filter((s) => !s.modules.includes(moduleId)),
        studiedTopics,
        mistakes,
      };
    });
  }, []);

  const resetAllProgress = useCallback(() => {
    setData((previous) => ({
      ...previous,
      attempts: [],
      sessions: [],
      studiedTopics: {},
      mistakes: {},
      lab: {},
    }));
  }, []);

  const resetPreferences = useCallback(() => {
    setData((previous) => ({ ...previous, preferences: defaultAppData().preferences }));
  }, []);

  const importData = useCallback(
    (text: string) => {
      const result = parseImported(text);
      if (!result.ok) return { ok: false, error: result.error };
      if (result.data.classId !== classId) {
        return {
          ok: false,
          error: `That backup belongs to Class ${result.data.classId ?? '8'}. Switch class before importing it.`,
        };
      }
      setData(result.data);
      return { ok: true };
    },
    [classId],
  );

  const exportData = useCallback(() => serialiseData(data, classId), [data, classId]);

  const downloadExport = useCallback(() => {
    const blob = new Blob([serialiseData(data, classId)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = exportFilename(classId);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }, [data, classId]);

  const topics = useMemo(() => computeTopicStats(data, curriculumModules), [data, curriculumModules]);
  const modules = useMemo(
    () => computeModuleStats(data, topics, curriculumModules),
    [data, topics, curriculumModules],
  );
  const overall = useMemo(() => computeOverall(data, topics), [data, topics]);

  const value = useMemo<ProgressContextValue>(
    () => ({
      data,
      topics,
      modules,
      overall,
      preferences: data.preferences,
      saveError,
      recordAttempt,
      recordSession,
      markStudied,
      updatePreferences,
      toggleBookmark,
      isBookmarked,
      markLabOpened,
      markLabCompleted,
      resetModule,
      resetAllProgress,
      resetPreferences,
      importData,
      exportData,
      downloadExport,
      dismissSaveError: () => setSaveError(null),
    }),
    [
      data, topics, modules, overall, saveError, recordAttempt, recordSession, markStudied,
      updatePreferences, toggleBookmark, isBookmarked, markLabOpened, markLabCompleted,
      resetModule, resetAllProgress, resetPreferences, importData, exportData, downloadExport,
    ],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside a ProgressProvider.');
  return ctx;
}
