import {
  AppData,
  AttemptRecord,
  ModuleId,
  ModuleInfo,
  ModuleStat,
  OverallStats,
  TopicStat,
} from '../types';
import {
  MODULES,
  TOPIC_COMPLETION_ACCURACY,
  TOPIC_COMPLETION_MIN_QUESTIONS,
  topicKey,
} from '../content/curriculum';

export const accuracy = (correct: number, attempted: number): number =>
  attempted === 0 ? 0 : Math.round((correct / attempted) * 1000) / 10;

export function computeTopicStats(data: AppData, modules: ModuleInfo[] = MODULES): TopicStat[] {
  const out: TopicStat[] = [];
  const byTopic = new Map<string, { attempted: number; correct: number }>();
  data.attempts.forEach((a) => {
    const key = topicKey(a.moduleId, a.topicId);
    const current = byTopic.get(key) ?? { attempted: 0, correct: 0 };
    current.attempted += 1;
    if (a.correct) current.correct += 1;
    byTopic.set(key, current);
  });

  modules.forEach((module) => {
    module.topics.forEach((topic) => {
      const key = topicKey(module.id, topic.id);
      const stats = byTopic.get(key) ?? { attempted: 0, correct: 0 };
      out.push({
        topicId: key,
        moduleId: module.id,
        title: topic.title,
        attempted: stats.attempted,
        correct: stats.correct,
        accuracy: accuracy(stats.correct, stats.attempted),
        completed:
          stats.attempted >= TOPIC_COMPLETION_MIN_QUESTIONS &&
          accuracy(stats.correct, stats.attempted) >= TOPIC_COMPLETION_ACCURACY,
        studied: Boolean(data.studiedTopics[key]),
      });
    });
  });
  return out;
}

export function computeModuleStats(
  data: AppData,
  topics?: TopicStat[],
  modules: ModuleInfo[] = MODULES,
): ModuleStat[] {
  const topicStats = topics ?? computeTopicStats(data, modules);
  return modules.map((module) => {
    const moduleTopics = topicStats.filter((t) => t.moduleId === module.id);
    const attempted = moduleTopics.reduce((s, t) => s + t.attempted, 0);
    const correct = moduleTopics.reduce((s, t) => s + t.correct, 0);
    const completedTopics = moduleTopics.filter((t) => t.completed).length;
    const lastAttempt = data.attempts
      .filter((a) => a.moduleId === module.id)
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
    return {
      moduleId: module.id,
      attempted,
      correct,
      accuracy: accuracy(correct, attempted),
      completedTopics,
      totalTopics: moduleTopics.length,
      completion: moduleTopics.length === 0 ? 0 : Math.round((completedTopics / moduleTopics.length) * 100),
      studied: moduleTopics.some((t) => t.studied) || attempted > 0,
      lastActivity: lastAttempt?.at,
    };
  });
}

export function localDateKey(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Consecutive days of activity ending today or yesterday. */
export function computeStreak(attempts: AttemptRecord[], now = new Date()): number {
  if (attempts.length === 0) return 0;
  const days = new Set(attempts.map((a) => localDateKey(a.at)));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const key = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let cursor = new Date(today);
  if (!days.has(key(cursor))) {
    cursor = new Date(today);
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(key(cursor))) return 0;
  }
  let streak = 0;
  while (days.has(key(cursor))) {
    streak += 1;
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeOverall(data: AppData, topics?: TopicStat[]): OverallStats {
  const topicStats = topics ?? computeTopicStats(data);
  const attempted = data.attempts.length;
  const correct = data.attempts.filter((a) => a.correct).length;
  const completedTopics = topicStats.filter((t) => t.completed).length;
  const activeDays = new Set(data.attempts.map((a) => localDateKey(a.at))).size;
  const timeSpentMs =
    data.attempts.reduce((s, a) => s + a.timeMs, 0) +
    data.sessions.reduce((s, session) => s + Math.min(session.durationMs, 3 * 60 * 60 * 1000), 0);
  return {
    attempted,
    correct,
    accuracy: accuracy(correct, attempted),
    completedTopics,
    totalTopics: topicStats.length,
    completion: topicStats.length === 0 ? 0 : Math.round((completedTopics / topicStats.length) * 100),
    streak: computeStreak(data.attempts),
    activeDays,
    sessions: data.sessions.length,
    timeSpentMs,
  };
}

export function recentModules(data: AppData, limit = 3, modules: ModuleInfo[] = MODULES): ModuleStat[] {
  return computeModuleStats(data, undefined, modules)
    .filter((m) => m.lastActivity)
    .sort((a, b) => Date.parse(b.lastActivity ?? '') - Date.parse(a.lastActivity ?? ''))
    .slice(0, limit);
}

export interface Recommendation {
  moduleId: ModuleId;
  topicId: string;
  title: string;
  moduleName: string;
  reason: string;
}

/** Suggest topics that are started but unfinished, then untouched topics. */
export function recommendations(
  data: AppData,
  limit = 3,
  modules: ModuleInfo[] = MODULES,
): Recommendation[] {
  const topics = computeTopicStats(data, modules);
  const started = topics.filter((t) => t.attempted > 0 && !t.completed);
  const untouched = topics.filter((t) => t.attempted === 0 && t.studied);
  const fresh = topics.filter((t) => t.attempted === 0 && !t.studied);

  const decorate = (t: TopicStat, reason: string): Recommendation => {
    const module = modules.find((m) => m.id === t.moduleId);
    return {
      moduleId: t.moduleId,
      topicId: t.moduleId + ':' + t.topicId.split(':')[1],
      title: t.title,
      moduleName: module?.name ?? '',
      reason,
    };
  };

  return [
    ...started.map((t) => decorate(t, `You answered ${t.attempted} question${t.attempted === 1 ? '' : 's'} here — finish the topic.`)),
    ...untouched.map((t) => decorate(t, 'You opened this topic but have not practised it yet.')),
    ...fresh.map((t) => decorate(t, 'Not started yet.')),
  ].slice(0, limit);
}

export function weakTopics(data: AppData, limit = 5, modules: ModuleInfo[] = MODULES): TopicStat[] {
  return computeTopicStats(data, modules)
    .filter((t) => t.attempted >= 3 && t.accuracy < 70)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, limit);
}

export interface DailyActivity {
  key: string;
  label: string;
  attempted: number;
  correct: number;
}

/** Attempts per day for the last n days, oldest first. */
export function activitySeries(attempts: AttemptRecord[], days = 14, now = new Date()): DailyActivity[] {
  const out: DailyActivity[] = [];
  const map = new Map<string, { attempted: number; correct: number }>();
  attempts.forEach((a) => {
    const key = localDateKey(a.at);
    const current = map.get(key) ?? { attempted: 0, correct: 0 };
    current.attempted += 1;
    if (a.correct) current.correct += 1;
    map.set(key, current);
  });
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - i);
    const key = localDateKey(d.toISOString());
    const stats = map.get(key) ?? { attempted: 0, correct: 0 };
    out.push({
      key,
      label: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
      attempted: stats.attempted,
      correct: stats.correct,
    });
  }
  return out;
}

export function marksEarned(attempts: AttemptRecord[]): number {
  return attempts.filter((a) => a.correct).reduce((s, a) => s + a.marks, 0);
}

export function totalMarks(attempts: AttemptRecord[]): number {
  return attempts.reduce((s, a) => s + a.marks, 0);
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0m';
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return `${Math.max(1, Math.round(ms / 1000))}s`;
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

export function topicTitle(
  _data: AppData,
  moduleId: ModuleId,
  topicId: string,
  modules: ModuleInfo[] = MODULES,
): string {
  const module = modules.find((m) => m.id === moduleId);
  return module?.topics.find((t) => t.id === topicId)?.title ?? topicId;
}
