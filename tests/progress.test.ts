import { describe, expect, it } from 'vitest';
import {
  defaultAppData,
  loadAppData,
  parseImported,
  sanitiseAppData,
  saveAppData,
  serialiseData,
  SCHEMA_VERSION,
  STORAGE_KEY,
} from '../src/progress/storage';
import {
  accuracy,
  activitySeries,
  computeModuleStats,
  computeOverall,
  computeStreak,
  computeTopicStats,
  recommendations,
  weakTopics,
} from '../src/progress/statistics';
import { AppData, AttemptRecord, Question } from '../src/types';

function attempt(overrides: Partial<AttemptRecord> = {}): AttemptRecord {
  return {
    id: `a-${Math.random()}`,
    sessionId: 's1',
    questionId: 'q1',
    moduleId: 'rational',
    topicId: 'add-sub',
    topicTitle: 'Addition and subtraction',
    difficulty: 'easy',
    type: 'fraction',
    correct: true,
    marks: 1,
    timeMs: 4000,
    at: new Date().toISOString(),
    ...overrides,
  };
}

function withAttempts(attempts: AttemptRecord[]): AppData {
  return { ...defaultAppData(), attempts };
}

describe('storage', () => {
  it('recovers from corrupted localStorage', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    const data = loadAppData();
    expect(data.attempts).toEqual([]);
    expect(data.version).toBe(SCHEMA_VERSION);
  });

  it('sanitises garbage nested data', () => {
    const data = sanitiseAppData({
      version: 1,
      preferences: 'nope',
      attempts: [
        { id: 'good', questionId: 'q', moduleId: 'rational', correct: true, at: new Date().toISOString() },
        { nope: true },
        { id: 'bad-module', moduleId: 'unknown', correct: true, at: 'not-a-date' },
      ],
      sessions: 'x',
      bookmarks: [null, { id: 'b', kind: 'formula', label: 'Formula' }],
      mistakes: { m: { id: 'm', prompt: 'p', answer: { kind: 'numeric', value: 1 } } },
    });
    expect(data.attempts).toHaveLength(1);
    expect(data.sessions).toEqual([]);
    expect(data.bookmarks).toHaveLength(1);
    expect(Object.keys(data.mistakes)).toHaveLength(1);
    expect(data.preferences.defaultDifficulty).toBe('easy');
  });

  it('sanitises appearance and sound preferences', () => {
    const fallback = sanitiseAppData({}).preferences;
    expect(fallback.theme).toBe('system');
    expect(fallback.sound).toBe(true);

    const dark = sanitiseAppData({ preferences: { theme: 'dark', sound: false } }).preferences;
    expect(dark.theme).toBe('dark');
    expect(dark.sound).toBe(false);

    const invalid = sanitiseAppData({ preferences: { theme: 'sepia', sound: 'yes' } }).preferences;
    expect(invalid.theme).toBe('system');
    expect(invalid.sound).toBe(false);
  });

  it('round-trips an export', () => {
    const data = withAttempts([attempt({ id: 'x1' }), attempt({ id: 'x2', correct: false })]);
    const json = serialiseData(data);
    const imported = parseImported(json);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.data.attempts).toHaveLength(2);
      expect(imported.data.attempts[1].correct).toBe(false);
    }
  });

  it('rejects invalid imports', () => {
    expect(parseImported('').ok).toBe(false);
    expect(parseImported('not json').ok).toBe(false);
    expect(parseImported('{"hello":"world"}').ok).toBe(false);
    expect(parseImported('{"app":"other-app","data":{"attempts":[]}}').ok).toBe(false);
    expect(parseImported(JSON.stringify({ app: 'mathematics-lab', data: { version: 99, attempts: [] } })).ok).toBe(false);
  });

  it('saves and loads progress', () => {
    const data = withAttempts([attempt()]);
    expect(saveAppData(data).ok).toBe(true);
    const loaded = loadAppData();
    expect(loaded.attempts).toHaveLength(1);
  });
});

describe('statistics', () => {
  it('computes topic completion only after enough accurate attempts', () => {
    const six = Array.from({ length: 6 }, (_, i) => attempt({ id: `a${i}`, correct: i < 5 }));
    const topics = computeTopicStats(withAttempts(six));
    const stat = topics.find((t) => t.topicId === 'rational:add-sub')!;
    expect(stat.attempted).toBe(6);
    expect(stat.completed).toBe(true);
    expect(stat.accuracy).toBeCloseTo(83.3, 1);
  });

  it('does not complete a topic below the accuracy threshold', () => {
    const attempts = Array.from({ length: 6 }, (_, i) => attempt({ id: `b${i}`, correct: i < 3 }));
    const topics = computeTopicStats(withAttempts(attempts));
    expect(topics.find((t) => t.topicId === 'rational:add-sub')?.completed).toBe(false);
  });

  it('computes module and overall accuracy', () => {
    const attempts = [attempt({ id: '1' }), attempt({ id: '2', correct: false }), attempt({ id: '3' })];
    const data = withAttempts(attempts);
    const modules = computeModuleStats(data);
    const rational = modules.find((m) => m.moduleId === 'rational')!;
    expect(rational.attempted).toBe(3);
    expect(rational.correct).toBe(2);
    expect(rational.accuracy).toBeCloseTo(66.7, 1);
    const overall = computeOverall(data);
    expect(overall.accuracy).toBeCloseTo(66.7, 1);
    expect(overall.attempted).toBe(3);
  });

  it('counts a consecutive streak from real dates', () => {
    const today = new Date();
    const iso = (offset: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() - offset);
      return d.toISOString();
    };
    const attempts = [attempt({ at: iso(0) }), attempt({ at: iso(1) }), attempt({ at: iso(2) })];
    expect(computeStreak(attempts)).toBe(3);
    expect(computeStreak([attempt({ at: iso(5) })])).toBe(0);
    expect(computeStreak([])).toBe(0);
  });

  it('produces recommendations and weak topics from activity', () => {
    const attempts = [
      ...Array.from({ length: 4 }, (_, i) => attempt({ id: `w${i}`, correct: i === 0, topicId: 'mul-div' })),
    ];
    const data = withAttempts(attempts);
    expect(weakTopics(data).length).toBeGreaterThan(0);
    expect(weakTopics(data)[0].topicId).toBe('rational:mul-div');
    const picks = recommendations(data, 3);
    expect(picks.length).toBe(3);
    expect(picks[0].topicId).toContain(':');
  });

  it('builds a 14-day activity series with zero days included', () => {
    const series = activitySeries([attempt()], 14);
    expect(series).toHaveLength(14);
    expect(series.reduce((s, d) => s + d.attempted, 0)).toBe(1);
    expect(series[series.length - 1].attempted).toBe(1);
  });

  it('handles zero attempts without dividing by zero', () => {
    expect(accuracy(0, 0)).toBe(0);
    expect(computeOverall(defaultAppData()).accuracy).toBe(0);
    expect(computeOverall(defaultAppData()).completion).toBe(0);
  });
});

describe('question snapshots', () => {
  it('can be sanitised from stored mistakes', () => {
    const question: Question = {
      id: 'q', moduleId: 'rational', topicId: 'add-sub', topicTitle: 'Addition',
      difficulty: 'easy', type: 'fraction', prompt: '1/2 + 1/4',
      answer: { kind: 'rational', value: { n: 3, d: 4 } },
      hints: [], solution: [], marks: 1,
    };
    const data = sanitiseAppData(defaultAppData());
    expect(data.mistakes).toEqual({});
    const restored = sanitiseAppData({ ...defaultAppData(), mistakes: { key: question } });
    expect(restored.mistakes.key.prompt).toBe('1/2 + 1/4');
  });
});
