import {
  AppData,
  AttemptRecord,
  ClassId,
  Difficulty,
  ModuleId,
  ModuleInfo,
  PracticeMode,
  SessionSummary,
  TopicStat,
} from '../types';
import { accuracy, computeTopicStats, localDateKey } from '../progress/statistics';
import { TOPIC_COMPLETION_MIN_QUESTIONS } from '../content/curriculum';

export type RangeKey = '7d' | '30d' | 'all';

export const RANGE_OPTIONS: { id: RangeKey; label: string }[] = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'all', label: 'All time' },
];

export function greeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function headerDate(now = new Date()): string {
  return now.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function displayName(data: AppData): string {
  return data.preferences.displayName?.trim() || 'Student';
}

/** Questions submitted today, using the student's local calendar day. */
export function attemptsToday(data: AppData, now = new Date()): number {
  const today = localDateKey(now.toISOString());
  return data.attempts.filter((attempt) => localDateKey(attempt.at) === today).length;
}

export interface DailyProgress {
  target: number;
  completed: number;
  remaining: number;
  percent: number;
}

export function dailyProgress(data: AppData, now = new Date()): DailyProgress {
  const target = Math.max(1, data.preferences.dailyTarget || 10);
  const completed = attemptsToday(data, now);
  const remaining = Math.max(0, target - completed);
  return {
    target,
    completed,
    remaining,
    percent: Math.min(100, Math.round((completed / target) * 100)),
  };
}

export function lastSessionAt(data: AppData, now = new Date()): string | null {
  const last = [...data.sessions].sort(
    (a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt),
  )[0];
  if (!last) return null;
  const days = Math.floor(
    (now.getTime() - Date.parse(last.endedAt)) / (24 * 60 * 60 * 1000),
  );
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(last.endedAt).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}

export interface ContinueTarget {
  moduleId: ModuleId;
  moduleName: string;
  topicId: string;
  topicTitle: string;
  href: string;
  source: 'recent' | 'next' | 'start';
  status: 'In progress' | 'Up next' | 'Recommended';
  attempted: number;
  needed: number;
}

/**
 * Prioritise the most recently touched topic that is not yet complete, then the
 * next incomplete topic in that module, then the first incomplete topic of the
 * class. With no activity at all, recommend the class's first topic.
 */
export function continueLearning(
  data: AppData,
  modules: ModuleInfo[],
  topics: TopicStat[],
): ContinueTarget | null {
  if (modules.length === 0) return null;
  const topicFor = (moduleId: ModuleId, topicId: string) =>
    topics.find((topic) => topic.topicId === `${moduleId}:${topicId}`);
  const build = (
    module: ModuleInfo,
    topicId: string,
    source: ContinueTarget['source'],
  ): ContinueTarget => {
    const topic = module.topics.find((entry) => entry.id === topicId) ?? module.topics[0];
    const stat = topicFor(module.id, topic?.id ?? '');
    return {
      moduleId: module.id,
      moduleName: module.name,
      topicId: topic?.id ?? '',
      topicTitle: topic?.title ?? module.name,
      href: `#/module/${module.id}/${topic?.id ?? ''}`,
      source,
      status:
        source === 'start'
          ? 'Recommended'
          : source === 'recent' || (stat && stat.attempted > 0)
            ? 'In progress'
            : 'Up next',
      attempted: stat?.attempted ?? 0,
      needed: TOPIC_COMPLETION_MIN_QUESTIONS,
    };
  };

  const latest = [...data.attempts].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
  if (latest) {
    const module = modules.find((entry) => entry.id === latest.moduleId);
    if (module) {
      const topicStat = topicFor(module.id, latest.topicId);
      if (topicStat && !topicStat.completed) return build(module, latest.topicId, 'recent');
      const nextInModule = module.topics.find((topic) => {
        const stat = topicFor(module.id, topic.id);
        return stat ? !stat.completed : true;
      });
      if (nextInModule) return build(module, nextInModule.id, 'next');
    }
  }

  for (const module of modules) {
    const nextTopic = module.topics.find((topic) => {
      const stat = topicFor(module.id, topic.id);
      return stat ? !stat.completed : true;
    });
    if (nextTopic) return build(module, nextTopic.id, latest ? 'next' : 'start');
  }

  const first = modules[0];
  if (!first || first.topics.length === 0) return null;
  return build(first, first.topics[0].id, 'next');
}

const MODE_LABELS: Record<PracticeMode, string> = {
  mixed: 'Mixed practice',
  topic: 'Topic practice',
  weak: 'Weak-topic practice',
  incorrect: 'Mistake revision',
  revision: 'Revision session',
  quick: 'Quick practice',
  module: 'Module test',
  full: 'Full test',
  mock: 'Mock examination',
  adaptive: 'Adaptive practice',
  challenge: 'Challenge practice',
};

export function activityTypeLabel(mode: PracticeMode): string {
  return MODE_LABELS[mode] ?? 'Practice session';
}

export interface ActivityEntry {
  id: string;
  title: string;
  type: string;
  date: string;
  answered: number;
  correct: number;
  accuracy: number;
  completed: boolean;
  href: string;
}

function topicKeyTitle(modules: ModuleInfo[], key: string): string | null {
  const [moduleId, topicId] = key.split(':');
  const module = modules.find((entry) => entry.id === moduleId);
  return module?.topics.find((topic) => topic.id === topicId)?.title ?? null;
}

/** Recent completed sessions, newest first. */
export function recentActivity(
  data: AppData,
  modules: ModuleInfo[],
  limit = 5,
): ActivityEntry[] {
  return [...data.sessions]
    .sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt))
    .slice(0, limit)
    .map((session) => {
      const topicTitles = session.topics
        .map((key) => topicKeyTitle(modules, key))
        .filter((title): title is string => Boolean(title));
      const moduleNames = session.modules
        .map((id) => modules.find((module) => module.id === id)?.name)
        .filter((name): name is string => Boolean(name));
      return {
        id: session.id,
        title: topicTitles[0] ?? (moduleNames.join(', ') || 'Practice session'),
        type: activityTypeLabel(session.mode),
        date: new Date(session.endedAt).toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
        }),
        answered: session.answered,
        correct: session.correct,
        accuracy: accuracy(session.correct, session.answered),
        completed: session.answered > 0,
        href: '/progress',
      };
    });
}

export interface PracticeSuggestion {
  key: string;
  moduleId: ModuleId;
  topicId: string;
  title: string;
  moduleName: string;
  reason: string;
  difficulty: Difficulty;
  accuracy: number | null;
  attempted: number;
}

function suggestedDifficulty(value: number | null): Difficulty {
  if (value === null) return 'easy';
  if (value < 50) return 'easy';
  if (value < 75) return 'medium';
  return 'hard';
}

/**
 * Recommendations come from recorded attempts and stored mistakes. When there is
 * no performance evidence, the list falls back to the first unattempted topics
 * in syllabus order — clearly labelled as not started.
 */
export function recommendedPractice(
  data: AppData,
  topics: TopicStat[],
  modules: ModuleInfo[],
  limit = 3,
): PracticeSuggestion[] {
  const overall = accuracy(
    data.attempts.filter((attempt) => attempt.correct).length,
    data.attempts.length,
  );
  const lastByTopic = new Map<string, string>();
  data.attempts.forEach((attempt) => {
    const key = `${attempt.moduleId}:${attempt.topicId}`;
    const current = lastByTopic.get(key);
    if (!current || Date.parse(attempt.at) > Date.parse(current)) lastByTopic.set(key, attempt.at);
  });
  const mistakesByTopic = new Map<string, number>();
  Object.values(data.mistakes).forEach((question) => {
    const key = `${question.moduleId}:${question.topicId}`;
    mistakesByTopic.set(key, (mistakesByTopic.get(key) ?? 0) + 1);
  });

  const decorate = (topic: TopicStat) => {
    const module = modules.find((entry) => entry.id === topic.moduleId);
    return {
      moduleName: module?.name ?? '',
      title: topic.title,
      href: `/module/${topic.moduleId}/${topic.topicId.split(':')[1]}`,
    };
  };

  const weak = topics
    .filter((topic) => topic.attempted >= 3 && topic.accuracy < Math.max(70, overall))
    .sort((a, b) => a.accuracy - b.accuracy)
    .map<PracticeSuggestion>((topic) => ({
      key: topic.topicId,
      moduleId: topic.moduleId,
      topicId: topic.topicId.split(':')[1],
      ...decorate(topic),
      reason: `Your accuracy here is ${topic.accuracy}% across ${topic.attempted} questions, below your overall ${overall}%.`,
      difficulty: suggestedDifficulty(topic.accuracy),
      accuracy: topic.accuracy,
      attempted: topic.attempted,
    }));

  const fromMistakes = topics
    .filter((topic) => (mistakesByTopic.get(topic.topicId) ?? 0) >= 1 && !topic.completed)
    .sort(
      (a, b) =>
        (mistakesByTopic.get(b.topicId) ?? 0) - (mistakesByTopic.get(a.topicId) ?? 0),
    )
    .map<PracticeSuggestion>((topic) => {
      const count = mistakesByTopic.get(topic.topicId) ?? 0;
      return {
        key: topic.topicId,
        moduleId: topic.moduleId,
        topicId: topic.topicId.split(':')[1],
        ...decorate(topic),
        reason: `${count} saved ${count === 1 ? 'mistake' : 'mistakes'} waiting to be corrected.`,
        difficulty: suggestedDifficulty(topic.accuracy || null),
        accuracy: topic.attempted > 0 ? topic.accuracy : null,
        attempted: topic.attempted,
      };
    });

  const stale = topics
    .filter((topic) => {
      if (topic.attempted === 0) return false;
      const last = lastByTopic.get(topic.topicId);
      if (!last) return false;
      return Date.now() - Date.parse(last) > 14 * 24 * 60 * 60 * 1000;
    })
    .sort((a, b) => {
      const at = lastByTopic.get(a.topicId) ?? '';
      const bt = lastByTopic.get(b.topicId) ?? '';
      return Date.parse(at) - Date.parse(bt);
    })
    .map<PracticeSuggestion>((topic) => {
      const last = lastByTopic.get(topic.topicId);
      const days = last
        ? Math.max(1, Math.round((Date.now() - Date.parse(last)) / (24 * 60 * 60 * 1000)))
        : 0;
      return {
        key: topic.topicId,
        moduleId: topic.moduleId,
        topicId: topic.topicId.split(':')[1],
        ...decorate(topic),
        reason: `Last practised ${days} day${days === 1 ? '' : 's'} ago — a short session will keep it fresh.`,
        difficulty: suggestedDifficulty(topic.accuracy),
        accuracy: topic.accuracy,
        attempted: topic.attempted,
      };
    });

  const notStarted = topics
    .filter((topic) => topic.attempted === 0)
    .map<PracticeSuggestion>((topic) => ({
      key: topic.topicId,
      moduleId: topic.moduleId,
      topicId: topic.topicId.split(':')[1],
      ...decorate(topic),
      reason: topic.studied
        ? 'Opened but not practised yet.'
        : 'Not started yet — part of your syllabus.',
      difficulty: 'easy',
      accuracy: null,
      attempted: 0,
    }));

  const seen = new Set<string>();
  const merged = [...weak, ...fromMistakes, ...stale, ...notStarted].filter((entry) => {
    if (seen.has(entry.key)) return false;
    seen.add(entry.key);
    return true;
  });
  return merged.slice(0, limit);
}

export interface ChartPoint {
  key: string;
  label: string;
  attempted: number;
  correct: number;
  accuracy: number;
}

/** Time series for the selected range. `all` groups by calendar month. */
export function performanceSeries(
  attempts: AttemptRecord[],
  range: RangeKey,
  now = new Date(),
): ChartPoint[] {
  const push = (key: string, label: string, bucket: AttemptRecord[]): ChartPoint => ({
    key,
    label,
    attempted: bucket.length,
    correct: bucket.filter((attempt) => attempt.correct).length,
    accuracy: accuracy(bucket.filter((attempt) => attempt.correct).length, bucket.length),
  });

  if (range === 'all') {
    if (attempts.length === 0) return [];
    const sorted = [...attempts].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    const buckets = new Map<string, AttemptRecord[]>();
    sorted.forEach((attempt) => {
      const date = new Date(attempt.at);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const bucket = buckets.get(key) ?? [];
      bucket.push(attempt);
      buckets.set(key, bucket);
    });
    return [...buckets.entries()].slice(-12).map(([key, bucket]) => {
      const [year, month] = key.split('-').map(Number);
      const date = new Date(year, month - 1, 1);
      return push(
        key,
        date.toLocaleDateString(undefined, { month: 'short', year: '2-digit' }),
        bucket,
      );
    });
  }

  const days = range === '7d' ? 7 : 30;
  const byDay = new Map<string, AttemptRecord[]>();
  attempts.forEach((attempt) => {
    const key = localDateKey(attempt.at);
    const bucket = byDay.get(key) ?? [];
    bucket.push(attempt);
    byDay.set(key, bucket);
  });
  const out: ChartPoint[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    date.setDate(date.getDate() - i);
    const key = localDateKey(date.toISOString());
    out.push(
      push(
        key,
        date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
        byDay.get(key) ?? [],
      ),
    );
  }
  return out;
}

export interface TopicPerformance {
  topicId: string;
  title: string;
  moduleName: string;
  attempted: number;
  accuracy: number;
}

export function topicPerformance(
  topics: TopicStat[],
  modules: ModuleInfo[],
  limit = 6,
): TopicPerformance[] {
  return topics
    .filter((topic) => topic.attempted > 0)
    .sort((a, b) => b.attempted - a.attempted || a.accuracy - b.accuracy)
    .slice(0, limit)
    .map((topic) => ({
      topicId: topic.topicId,
      title: topic.title,
      moduleName: modules.find((module) => module.id === topic.moduleId)?.name ?? '',
      attempted: topic.attempted,
      accuracy: topic.accuracy,
    }));
}

export function testSessions(sessions: SessionSummary[]): SessionSummary[] {
  return sessions.filter((session) =>
    session.mode === 'mock' ||
    session.mode === 'full' ||
    session.mode === 'module' ||
    session.mode === 'topic'
  );
}

export interface ClassSnapshot {
  classId: ClassId;
  moduleCount: number;
  topicCount: number;
  completedTopics: number;
  attempted: number;
  accuracy: number;
  completion: number;
  active: boolean;
  firstModuleId: ModuleId;
}

export function classSnapshot(
  classId: ClassId,
  data: AppData,
  modules: ModuleInfo[],
  active: boolean,
): ClassSnapshot {
  const topicStats = computeTopicStats(data, modules);
  const attempted = data.attempts.length;
  const correct = data.attempts.filter((attempt) => attempt.correct).length;
  const completedTopics = topicStats.filter((topic) => topic.completed).length;
  return {
    classId,
    moduleCount: modules.length,
    topicCount: topicStats.length,
    completedTopics,
    attempted,
    accuracy: accuracy(correct, attempted),
    completion:
      topicStats.length === 0
        ? 0
        : Math.round((completedTopics / topicStats.length) * 100),
    active,
    firstModuleId: modules[0]?.id ?? 'rational',
  };
}
