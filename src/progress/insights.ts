import { AppData, ModuleInfo, QuestionType, TopicStat } from '../types';
import { accuracy } from './statistics';

export interface Insight {
  tone: 'strength' | 'focus' | 'trend' | 'note';
  title: string;
  detail: string;
  href?: string;
}

const TYPE_NAMES: Partial<Record<QuestionType, string>> = {
  fraction: 'fraction answers',
  unit: 'unit answers',
  angle: 'angle answers',
  expression: 'algebraic expressions',
  reasoning: 'written reasoning',
  matching: 'matching questions',
  table: 'table completion',
  numberline: 'number lines',
  multiselect: 'select-all questions',
};

/**
 * Statements are derived only from recorded attempts. No generic advice is
 * produced when the evidence is too thin.
 */
export function learningInsights(
  data: AppData,
  topics: TopicStat[],
  modules: ModuleInfo[],
  limit = 5,
): Insight[] {
  const insights: Insight[] = [];
  const attempts = data.attempts;

  if (attempts.length === 0) {
    return [{
      tone: 'note',
      title: 'No evidence yet',
      detail: 'Submit practice answers and this panel will report real strengths, weak topics and trends.',
    }];
  }

  const strongest = topics
    .filter((t) => t.attempted >= 5)
    .sort((a, b) => b.accuracy - a.accuracy)[0];
  if (strongest && strongest.accuracy >= 80) {
    insights.push({
      tone: 'strength',
      title: `Strong in ${strongest.title}`,
      detail: `${strongest.accuracy}% accuracy across ${strongest.attempted} questions. Move to a harder difficulty to keep it challenging.`,
    });
  }

  const weakest = topics
    .filter((t) => t.attempted >= 3)
    .sort((a, b) => a.accuracy - b.accuracy)[0];
  if (weakest && weakest.accuracy < 70) {
    const module = modules.find((m) => m.id === weakest.moduleId);
    insights.push({
      tone: 'focus',
      title: `${weakest.title} needs practice`,
      detail: `${weakest.accuracy}% accuracy across ${weakest.attempted} questions${module ? ` in ${module.name}` : ''}. Start with the worked examples, then a weak-topic session.`,
      href: '/practice',
    });
  }

  if (attempts.length >= 10) {
    const ordered = [...attempts].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    const recent = ordered.slice(-10);
    const previous = ordered.slice(-20, -10);
    if (previous.length >= 5) {
      const recentAccuracy = accuracy(recent.filter((a) => a.correct).length, recent.length);
      const previousAccuracy = accuracy(previous.filter((a) => a.correct).length, previous.length);
      const change = Math.round((recentAccuracy - previousAccuracy) * 10) / 10;
      if (Math.abs(change) >= 5) {
        insights.push({
          tone: 'trend',
          title: change > 0 ? 'Accuracy is improving' : 'Accuracy has dipped recently',
          detail: `Your last 10 answers scored ${recentAccuracy}% compared with ${previousAccuracy}% before that (${change > 0 ? '+' : ''}${change} points).`,
        });
      }
    }
  }

  // Recurring mistakes, not one-off slips.
  const mistakeCounts = new Map<string, { title: string; count: number }>();
  Object.values(data.mistakes).forEach((question) => {
    const key = `${question.moduleId}:${question.topicId}`;
    const entry = mistakeCounts.get(key) ?? { title: question.topicTitle, count: 0 };
    entry.count += 1;
    mistakeCounts.set(key, entry);
  });
  const recurring = [...mistakeCounts.values()].filter((m) => m.count >= 2).sort((a, b) => b.count - a.count)[0];
  if (recurring) {
    insights.push({
      tone: 'focus',
      title: `Recurring errors in ${recurring.title}`,
      detail: `${recurring.count} different questions in this topic are still stored as incorrect. Use error revision so the same misconception is corrected rather than repeated.`,
      href: '/practice',
    });
  }

  const byType = new Map<QuestionType, { attempted: number; correct: number }>();
  attempts.forEach((attempt) => {
    const entry = byType.get(attempt.type) ?? { attempted: 0, correct: 0 };
    entry.attempted += 1;
    if (attempt.correct) entry.correct += 1;
    byType.set(attempt.type, entry);
  });
  const overall = accuracy(attempts.filter((a) => a.correct).length, attempts.length);
  const typeWeakness = [...byType.entries()]
    .filter(([, entry]) => entry.attempted >= 4 && accuracy(entry.correct, entry.attempted) < overall - 10)
    .sort((a, b) => accuracy(a[1].correct, a[1].attempted) - accuracy(b[1].correct, b[1].attempted))[0];
  if (typeWeakness) {
    const [type, entry] = typeWeakness;
    insights.push({
      tone: 'focus',
      title: `${TYPE_NAMES[type] ?? type} are weaker`,
      detail: `You score ${accuracy(entry.correct, entry.attempted)}% on ${TYPE_NAMES[type] ?? type}, compared with ${overall}% overall. Read the answer-format note under each question.`,
    });
  }

  const totalMarks = attempts.reduce((sum, a) => sum + a.marks, 0);
  const earned = attempts.reduce((sum, a) => sum + (a.earned ?? (a.correct ? a.marks : 0)), 0);
  if (totalMarks > 0 && earned / totalMarks < 0.6 && attempts.length >= 10) {
    insights.push({
      tone: 'note',
      title: 'Partial credit is being missed',
      detail: `You have earned ${Math.round((earned / totalMarks) * 100)}% of available marks. On multi-part questions, complete every blank and include units.`,
    });
  }

  if (insights.length === 0) {
    insights.push({
      tone: 'note',
      title: 'Keep building the evidence',
      detail: 'No persistent weakness stands out yet. Complete a few more questions in different topics so the analysis is meaningful.',
    });
  }
  return insights.slice(0, limit);
}

export interface ModeBreakdown {
  practiceSessions: number;
  mockSessions: number;
  practiceAccuracy: number;
  mockAccuracy: number;
}

export function modeBreakdown(data: AppData): ModeBreakdown {
  const practice = data.sessions.filter((s) => s.mode !== 'mock');
  const mock = data.sessions.filter((s) => s.mode === 'mock');
  const avg = (sessions: typeof data.sessions) => {
    const answered = sessions.reduce((sum, s) => sum + s.answered, 0);
    const correct = sessions.reduce((sum, s) => sum + s.correct, 0);
    return accuracy(correct, answered);
  };
  return {
    practiceSessions: practice.length,
    mockSessions: mock.length,
    practiceAccuracy: avg(practice),
    mockAccuracy: avg(mock),
  };
}
