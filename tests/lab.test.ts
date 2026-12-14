import { describe, expect, it } from 'vitest';
import {
  categoriesForClass,
  experimentsForClass,
  experimentsInCategory,
  experimentForTopic,
  getExperiment,
  LAB_EXPERIMENTS,
  recentlyOpened,
  summariseLab,
} from '../src/lab/catalog';
import { EXPERIMENT_VIEWS } from '../src/lab/experiments';
import {
  factoriseTerms,
  formatNumber,
  frequencyTable,
  mean,
  median,
  mode,
  parseDataset,
  parseTwoTermExpression,
  placeValueDigits,
} from '../src/lab/math';
import { sanitiseAppData } from '../src/progress/storage';
import { parseRoute, routeHref } from '../src/app/router';

describe('laboratory catalogue', () => {
  it('has a unique, implemented view for every experiment', () => {
    const ids = LAB_EXPERIMENTS.map((experiment) => experiment.id);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => expect(EXPERIMENT_VIEWS[id], id).toBeTypeOf('function'));
    expect(Object.keys(EXPERIMENT_VIEWS)).toHaveLength(ids.length);
  });

  it('contains Class 7 and Class 8 experiments only', () => {
    expect(LAB_EXPERIMENTS.every((experiment) => experiment.classId === '7' || experiment.classId === '8')).toBe(true);
    expect(experimentsForClass('7').length).toBeGreaterThan(0);
    expect(experimentsForClass('8').length).toBeGreaterThan(0);
    expect(experimentsForClass('7').every((experiment) => experiment.classId === '7')).toBe(true);
  });

  it('never mixes the two classes in a category listing', () => {
    (['7', '8'] as const).forEach((classId) => {
      categoriesForClass(classId).forEach((category) => {
        const items = experimentsInCategory(classId, category.id);
        expect(items.length).toBeGreaterThan(0);
        expect(items.every((experiment) => experiment.classId === classId)).toBe(true);
      });
    });
  });

  it('lists categories in first-appearance order with no duplicates', () => {
    const categories = categoriesForClass('7').map((category) => category.id);
    expect(new Set(categories).size).toBe(categories.length);
    expect(categories[0]).toBe('number-systems');
  });

  it('maps curriculum topics to an experiment in the same module', () => {
    const experiment = experimentForTopic('alg7', 'equations');
    expect(experiment?.id).toBe('algebra-balance');
    expect(experimentForTopic('ns', 'missing-topic')?.moduleId).toBe('ns');
  });

  it('returns undefined for unknown experiment ids', () => {
    expect(getExperiment('does-not-exist')).toBeUndefined();
    expect(getExperiment(undefined)).toBeUndefined();
  });

  it('counts opened and completed activity separately', () => {
    const summary = summariseLab('7', {
      'number-line-explorer': { openedAt: '2026-01-01T10:00:00.000Z' },
      'fraction-laboratory': {
        openedAt: '2026-01-02T10:00:00.000Z',
        completedAt: '2026-01-02T10:20:00.000Z',
      },
    });
    expect(summary.total).toBe(experimentsForClass('7').length);
    expect(summary.opened).toBe(2);
    expect(summary.completed).toBe(1);
    expect(summary.percent).toBe(Math.round((1 / summary.total) * 100));
  });

  it('sorts recently opened experiments by the latest opening time', () => {
    const recent = recentlyOpened('8', {
      'rational-number-explorer': { openedAt: '2026-01-01T10:00:00.000Z' },
      'linear-equation-solver': { openedAt: '2026-01-03T10:00:00.000Z' },
      'exponents-explorer': { openedAt: '2026-01-02T10:00:00.000Z' },
    });
    expect(recent.map((experiment) => experiment.id)).toEqual([
      'linear-equation-solver',
      'exponents-explorer',
      'rational-number-explorer',
    ]);
  });
});

describe('laboratory mathematics', () => {
  it('parses a data set and reports junk tokens', () => {
    expect(parseDataset('4, 5; 9  4 x')).toEqual({ values: [4, 5, 9, 4], invalidTokens: ['x'] });
    expect(parseDataset('   ')).toEqual({ values: [], invalidTokens: [] });
  });

  it('computes mean, median and mode, including an even count and ties', () => {
    expect(mean([2, 4, 6, 8])).toBe(5);
    expect(median([2, 4, 6, 8])).toBe(5);
    expect(median([7, 1, 3])).toBe(3);
    expect(mode([4, 4, 5, 5, 6])).toEqual({ values: [4, 5], unique: false });
    expect(mode([2, 2, 3])).toEqual({ values: [2], unique: true });
    expect(mode([])).toEqual({ values: [], unique: false });
    expect(mean([])).toBeNull();
  });

  it('builds a sorted frequency table', () => {
    expect(frequencyTable([3, 1, 3, 2, 3])).toEqual([
      { value: 1, count: 1 },
      { value: 2, count: 1 },
      { value: 3, count: 3 },
    ]);
  });

  it('extracts decimal place digits without binary drift', () => {
    const digits = placeValueDigits(12.345);
    const byKey = Object.fromEntries(digits.map((digit) => [digit.key, digit.digit]));
    expect(byKey).toMatchObject({
      tens: 1,
      ones: 2,
      tenths: 3,
      hundredths: 4,
      thousandths: 5,
    });
    expect(placeValueDigits(-7.5).find((digit) => digit.key === 'tenths')?.digit).toBe(5);
  });

  it('factorises a two-term expression and expands back exactly', () => {
    const result = factoriseTerms(12, 2, 18, 1);
    expect(result).not.toBeNull();
    expect(result?.commonCoefficient).toBe(6);
    expect(result?.commonPower).toBe(1);
    expect(result?.factored).toBe('6x(2x + 3)');
    // 6x * 2x = 12x^2 and 6x * 3 = 18x
    expect(6 * 2).toBe(result?.coefficientA);
    expect(6 * 3).toBe(result?.coefficientB);
  });

  it('accepts supported expressions and rejects unsupported ones', () => {
    expect(parseTwoTermExpression('12x^2 + 18x')).toEqual({
      coefficientA: 12,
      powerA: 2,
      coefficientB: 18,
      powerB: 1,
    });
    expect(parseTwoTermExpression('x - 4')).toEqual({
      coefficientA: 1,
      powerA: 1,
      coefficientB: -4,
      powerB: 0,
    });
    expect(parseTwoTermExpression('12x^2 + 18x + 3')).toBeNull();
    expect(parseTwoTermExpression('hello')).toBeNull();
    expect(factoriseTerms(5, 1, 7, 0)).toBeNull();
  });

  it('formats numbers with fixed precision and no negative zero', () => {
    expect(formatNumber(2.006, 2)).toBe('2.01');
    expect(formatNumber(-0.001, 2)).toBe('0');
    expect(formatNumber(1 / 3, 3)).toBe('0.333');
  });
});

describe('laboratory progress storage', () => {
  it('keeps valid activity and discards unknown, malformed or non-date entries', () => {
    const data = sanitiseAppData({
      lab: {
        'number-line-explorer': {
          openedAt: '2026-02-01T09:00:00.000Z',
          completedAt: '2026-02-01T09:10:00.000Z',
        },
        'not-an-experiment': { openedAt: '2026-02-01T09:00:00.000Z' },
        'fraction-laboratory': { openedAt: 'not a date' },
        'decimal-place-value': { openedAt: '2026-02-01T09:00:00.000Z', completedAt: 'nope' },
      },
    }, '7');
    expect(Object.keys(data.lab).sort()).toEqual(['decimal-place-value', 'number-line-explorer']);
    expect(data.lab['number-line-explorer'].completedAt).toBe('2026-02-01T09:10:00.000Z');
    expect(data.lab['decimal-place-value'].completedAt).toBeUndefined();
  });

  it('starts with no laboratory activity', () => {
    expect(sanitiseAppData(null).lab).toEqual({});
  });
});

describe('laboratory routing', () => {
  it('parses an experiment address with a lesson return context', () => {
    expect(parseRoute('#/lab/algebra-balance?from=module/alg7/equations')).toEqual({
      name: 'experiment',
      experimentId: 'algebra-balance',
      from: 'module/alg7/equations',
    });
  });

  it('drops a return context that is not a lesson address', () => {
    expect(parseRoute('#/lab/algebra-balance?from=https://example.com')).toEqual({
      name: 'experiment',
      experimentId: 'algebra-balance',
      from: undefined,
    });
  });

  it('round-trips the laboratory and experiment addresses', () => {
    expect(routeHref({ name: 'lab' })).toBe('#/lab');
    expect(routeHref({ name: 'experiment', experimentId: 'data-handling' })).toBe('#/lab/data-handling');
    expect(routeHref({
      name: 'experiment',
      experimentId: 'data-handling',
      from: 'module/data7/statistics',
    })).toBe('#/lab/data-handling?from=module%2Fdata7%2Fstatistics');
  });
});
