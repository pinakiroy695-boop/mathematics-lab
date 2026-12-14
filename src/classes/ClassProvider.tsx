import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ClassId, ModuleInfo } from '../types';
import {
  allOptionalTopicKeys,
  CLASSES,
  classInfoFor,
  ClassInfo,
  DEFAULT_CLASS,
  filterTopics,
} from './registry';

const CURRENT_CLASS_KEY = 'mathematics-lab:class';
const CURRICULUM_KEY = 'mathematics-lab:curriculum:7';
const positionKey = (id: ClassId) => `mathematics-lab:position:${id}`;

interface ClassContextValue {
  classId: ClassId;
  info: ClassInfo;
  /** Curriculum modules with disabled optional topics removed. */
  modules: ModuleInfo[];
  enabledOptional: string[];
  setClass: (id: ClassId) => void;
  switchClass: (id: ClassId) => void;
  toggleOptionalTopic: (key: string) => void;
  resetOptionalTopics: () => void;
  rememberPosition: (hash: string) => void;
  savedPosition: (id: ClassId) => string | null;
}

const ClassContext = createContext<ClassContextValue | null>(null);

function readClass(): ClassId {
  try {
    return window.localStorage.getItem(CURRENT_CLASS_KEY) === '7' ? '7' : DEFAULT_CLASS;
  } catch {
    return DEFAULT_CLASS;
  }
}

function readEnabledOptional(): string[] {
  const all = allOptionalTopicKeys('7');
  try {
    const raw = window.localStorage.getItem(CURRICULUM_KEY);
    if (!raw) return all;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return all;
    return parsed.filter((k): k is string => typeof k === 'string' && all.includes(k));
  } catch {
    return all;
  }
}

function positionFor(id: ClassId): string | null {
  try {
    return window.localStorage.getItem(positionKey(id));
  } catch {
    return null;
  }
}

export function ClassProvider({ children }: { children: ReactNode }) {
  const [classId, setClassIdState] = useState<ClassId>(() =>
    typeof window === 'undefined' ? DEFAULT_CLASS : readClass(),
  );
  const [enabledOptional, setEnabledOptional] = useState<string[]>(() =>
    typeof window === 'undefined' ? allOptionalTopicKeys('7') : readEnabledOptional(),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(CURRENT_CLASS_KEY, classId);
    } catch {
      /* storage unavailable; the in-memory switch still works */
    }
  }, [classId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CURRICULUM_KEY, JSON.stringify(enabledOptional));
    } catch {
      /* ignore */
    }
  }, [enabledOptional]);

  const info = classInfoFor(classId);
  const modules = useMemo(() => filterTopics(info.modules, enabledOptional), [info, enabledOptional]);

  const setClass = useCallback((id: ClassId) => {
    setClassIdState(id === '7' ? '7' : '8');
  }, []);

  const savedPosition = useCallback((id: ClassId) => positionFor(id), []);

  const rememberPosition = useCallback(
    (hash: string) => {
      if (!hash || hash === '#' || hash === '#/') return;
      try {
        window.localStorage.setItem(positionKey(classId), hash);
      } catch {
        /* ignore */
      }
    },
    [classId],
  );

  const switchClass = useCallback(
    (id: ClassId) => {
      if (id === classId) return;
      rememberPosition(window.location.hash);
      setClass(id);
      const target = positionFor(id) ?? '#/overview';
      window.location.hash = target;
    },
    [classId, rememberPosition, setClass],
  );

  const toggleOptionalTopic = useCallback((key: string) => {
    setEnabledOptional((previous) =>
      previous.includes(key) ? previous.filter((k) => k !== key) : [...previous, key],
    );
  }, []);

  const resetOptionalTopics = useCallback(() => {
    setEnabledOptional(allOptionalTopicKeys('7'));
  }, []);

  const value = useMemo<ClassContextValue>(
    () => ({
      classId,
      info,
      modules,
      enabledOptional,
      setClass,
      switchClass,
      toggleOptionalTopic,
      resetOptionalTopics,
      rememberPosition,
      savedPosition,
    }),
    [
      classId,
      info,
      modules,
      enabledOptional,
      setClass,
      switchClass,
      toggleOptionalTopic,
      resetOptionalTopics,
      rememberPosition,
      savedPosition,
    ],
  );

  return <ClassContext.Provider value={value}>{children}</ClassContext.Provider>;
}

/** Safe default used by tests and by code rendered outside the provider. */
export function useClass(): ClassContextValue {
  const ctx = useContext(ClassContext);
  if (ctx) return ctx;
  const info = CLASSES[DEFAULT_CLASS];
  return {
    classId: DEFAULT_CLASS,
    info,
    modules: info.modules,
    enabledOptional: [],
    setClass: () => {},
    switchClass: () => {},
    toggleOptionalTopic: () => {},
    resetOptionalTopics: () => {},
    rememberPosition: () => {},
    savedPosition: () => null,
  };
}

export function useOptionalClass(): ClassContextValue | null {
  return useContext(ClassContext);
}
