import { describe, expect, it } from 'vitest';
import {
  classSnapshot,
  continueLearning,
  dailyProgress,
  performanceSeries,
  recentActivity,
  recommendedPractice,
  testSessions,
} from '../src/dashboard/derive';
import { defaultAppData } from '../src/progress/storage';
import { computeTopicStats } from '../src/progress/statistics';
import { CLASSES } from '../src/classes/registry';
import { AppData, AttemptRecord, ModuleInfo, SessionSummary } from '../src/types';

const modules: ModuleInfo[] = [
  {
    id: 'rational',
    index: 1,
    name: 'Rational Numbers',
    subtitle: 'Number line laboratory',
    description: '',
    color: 'var(--vis-blue)',
    objectives: [],
    topics: [
      { id: 'equivalent', title: 'Equivalent rational numbers', summary: '', estimatedMinutes: 8 },
      { id: 'standard-form', title: 'Standard form', summary: '', estimatedMinutes: 9 },
    ],
  },
  {
    id: 'linear',
    index: 2,
    name: 'Linear Equations',
    subtitle: 'Balance laboratory',
    description: '',
    color: 'var(--vis-orange)',
    objectives: [],
    topics: [{ id: 'one-step', title: 'One-step equations', summary: '', estimatedMinutes: 10 }],
  },
];

function dataWith(overrides: Partial<AppData> = {}): AppData {
  return { ...defaultAppData('8'), ...overrides };
}

function attempt(topicId: string, correct: boolean, daysAgo = 0, moduleId: 'rational' | 'linear' = 'rational'): AttemptRecord {
  const at = new Date();
  at.setDate(at.getDate() - daysAgo);
  return {
    id: `${moduleId}-${topicId}-${daysAgo}-${correct}`,
    sessionId: 's1',
    questionId: 'q1',
    moduleId,
    topicId,
    topicTitle: topicId,
    difficulty: 'easy',
    type: 'integer',
    correct,
    marks: 1,
    timeMs: 1000,
    at: at.toISOString(),
  };
}

describe('dashboard data', () => {
  it('counts only today for the daily target and never exceeds the target percent', () => {
    const data = dataWith({ attempts: [attempt('equivalent', true, 0), attempt('equivalent', true, 1)] });
    const daily = dailyProgress(data);
    expect(daily.completed).toBe(1);
    expect(daily.target).toBe(10);
    expect(daily.remaining).toBe(9);
    expect(daily.percent).toBe(10);

    const over = dataWith({
      attempts: Array.from({ length: 12 }, () => attempt('equivalent', true, 0)),
      preferences: { ...defaultAppData().preferences, dailyTarget: 10 },
    });
    expect(dailyProgress(over).percent).toBe(100);
    expect(dailyProgress(over).remaining).toBe(0);
  });

  it('resumes the most recent incomplete topic before suggesting a new one', () => {
    const data = dataWith({ attempts: [attempt('equivalent', true, 0)] });
    const topics = computeTopicStats(data, modules);
    const target = continueLearning(data, modules, topics);
    expect(target?.moduleId).toBe('rational');
    expect(target?.topicId).toBe('equivalent');
    expect(target?.source).toBe('recent');
  });

  it('moves to the next incomplete topic when the recent one is complete', () => {
    const attempts = Array.from({ length: 6 }, () => attempt('equivalent', true));
    const data = dataWith({ attempts });
    const topics = computeTopicStats(data, modules);
    expect(topics[0].completed).toBe(true);
    const target = continueLearning(data, modules, topics);
    expect(target?.topicId).toBe('standard-form');
    expect(target?.source).toBe('next');
  });

  it('recommends the first topic when no activity exists', () => {
    const data = dataWith();
    const topics = computeTopicStats(data, modules);
    const target = continueLearning(data, modules, topics);
    expect(target?.topicId).toBe('equivalent');
    expect(target?.source).toBe('start');
    expect(target?.status).toBe('Recommended');
  });

  it('explains a recommendation with the real accuracy and difficulty', () => {
    const attempts = [
      attempt('equivalent', false),
      attempt('equivalent', false),
      attempt('equivalent', true),
    ];
    const data = dataWith({ attempts });
    const topics = computeTopicStats(data, modules);
    const picks = recommendedPractice(data, topics, modules, 1);
    expect(picks[0].title).toBe('Equivalent rational numbers');
    expect(picks[0].reason).toContain('33.3%');
    expect(picks[0].difficulty).toBe('easy');
  });

  it('falls back to syllabus order without performance evidence', () => {
    const data = dataWith();
    const topics = computeTopicStats(data, modules);
    const picks = recommendedPractice(data, topics, modules, 2);
    expect(picks).toHaveLength(2);
    expect(picks[0].reason).toContain('Not started');
    expect(picks[0].attempted).toBe(0);
  });

  it('builds 7 and 30 day series from recorded attempts', () => {
    const data = dataWith({ attempts: [attempt('equivalent', true, 0), attempt('equivalent', false, 3)] });
    const week = performanceSeries(data.attempts, '7d');
    const month = performanceSeries(data.attempts, '30d');
    expect(week).toHaveLength(7);
    expect(month).toHaveLength(30);
    expect(week.reduce((sum, point) => sum + point.attempted, 0)).toBe(2);
    expect(week[week.length - 1].attempted).toBe(1);
    expect(week[week.length - 1].accuracy).toBe(100);
  });

  it('groups all-time data into months', () => {
    const old = attempt('equivalent', true);
    old.at = new Date(2025, 0, 15).toISOString();
    const recent = attempt('equivalent', true);
    const data = dataWith({ attempts: [old, recent] });
    const series = performanceSeries(data.attempts, 'all');
    expect(series).toHaveLength(2);
    expect(series[0].attempted).toBe(1);
  });

  it('lists only completed sessions as recent activity', () => {
    const sessions: SessionSummary[] = [
      {
        id: 'a', startedAt: new Date().toISOString(), endedAt: new Date().toISOString(),
        mode: 'mixed', modules: ['rational'], topics: ['rational:equivalent'],
        questionCount: 5, answered: 5, correct: 4, totalMarks: 5, earnedMarks: 4,
        durationMs: 60000, timed: false,
      },
    ];
    const activity = recentActivity(dataWith({ sessions }), modules, 3);
    expect(activity).toHaveLength(1);
    expect(activity[0].accuracy).toBe(80);
    expect(activity[0].completed).toBe(true);
  });

  it('counts only test paper modes in test history', () => {
    const base: Omit<SessionSummary, 'id' | 'mode'> = {
      startedAt: new Date().toISOString(), endedAt: new Date().toISOString(), modules: ['rational'],
      topics: [], questionCount: 1, answered: 1, correct: 1, totalMarks: 1, earnedMarks: 1,
      durationMs: 1000, timed: false,
    };
    const sessions: SessionSummary[] = [
      { ...base, id: 'a', mode: 'mixed' },
      { ...base, id: 'b', mode: 'mock' },
      { ...base, id: 'c', mode: 'topic' },
    ];
    expect(testSessions(sessions).map((session) => session.id)).toEqual(['b', 'c']);
  });

  it('reports class completion from stored attempts', () => {
    const attempts = Array.from({ length: 6 }, () => attempt('equivalent', true));
    const snapshot = classSnapshot('8', dataWith({ attempts }), modules, true);
    expect(snapshot.active).toBe(true);
    expect(snapshot.completedTopics).toBe(1);
    expect(snapshot.topicCount).toBe(3);
    expect(snapshot.completion).toBe(33);
    expect(CLASSES['8'].modules.length).toBeGreaterThan(0);
  });
});
