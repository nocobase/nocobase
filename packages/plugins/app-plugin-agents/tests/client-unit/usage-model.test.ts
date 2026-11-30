import { describe, expect, it } from 'vitest';

import {
  cacheHitRate,
  change,
  chartCurrency,
  defaultRange,
  formatCost,
  formatDayRange,
  formatDuration,
  presetOf,
  presetRange,
  previousRange,
  rangeDays,
  splitSourceLabel,
  toCsv,
  usagePresetRange,
  readGroup,
  rowLink,
  usageChart,
} from '../../client/pages/usage/model.js';
import { dailyCsv, rowsCsv } from '../../client/pages/usage/export.js';
import { settingsMount } from '../../client/mount.js';
import type {
  UsagePoint,
  UsageReport,
  UsageRow,
} from '../../shared/reports.js';
import type { SubjectVocabulary } from '../../shared/vocabulary.js';

const issue: SubjectVocabulary = {
  kind: 'issue',
  title: null,
  groupTitle: { key: 'project', ns: 'app' },
  path: '/issues/{id}',
  groupPath: '/projects/{id}',
  triggers: {},
  preview: null,
};

describe('the usage page model', () => {
  it('defaults to the last 30 days and reads the grouping', () => {
    expect(defaultRange(new Date(2026, 9, 3))).toEqual({
      from: '2026-09-04',
      to: '2026-10-03',
    });
    expect(readGroup('subject')).toBe('subject');
    expect(readGroup('project')).toBe('agent');
    expect(formatCost(null, 'en-US')).toBe('—');
    expect(formatCost({ USD: 1.5 }, 'en-US')).toBe('$1.50');
  });

  it('links agents to their page, and groups and subjects where the application shows them', () => {
    expect(rowLink('agent', 'a 1', [])).toBe('/agents/a%201');
    // Mounted as System settings pages: the agent's page under the agents list beside the usage page.
    expect(
      rowLink('agent', 'a 1', [], settingsMount('/settings/agents').agentLink),
    ).toBe('/settings/agents/a%201');
    expect(rowLink('group', 'p1', [issue])).toBe('/projects/p1');
    expect(rowLink('subject', 'issue:i1', [issue])).toBe('/issues/i1');
    expect(rowLink('subject', 'conversation:c1', [issue])).toBeNull();
    expect(rowLink('group', 'p1', [])).toBeNull();
    expect(rowLink('model', 'gpt', [issue])).toBeNull();
  });
});

const tokens = {
  inputTokens: 10,
  outputTokens: 5,
  cacheReadTokens: 3,
  cacheWriteTokens: 2,
};

function usageRow(key: string): UsageRow {
  return {
    key,
    name: null,
    runs: 1,
    durationMs: 0,
    ...tokens,
    reasoningTokens: 0,
    cost: { USD: 1 },
    pricedRuns: 1,
  };
}

function usageReport(
  keys: readonly string[],
  daily: readonly UsagePoint[],
): UsageReport {
  return {
    from: '2026-09-30',
    to: '2026-10-02',
    groupBy: 'model',
    rows: keys.map(usageRow),
    totals: { ...usageRow('total'), cost: { EUR: 0.5, USD: 2 } },
    daily,
    unpricedModels: [],
  };
}

describe('the usage page range and durations', () => {
  it('says a duration in its two largest units, and "—" when there is none', () => {
    expect(formatDuration(0, 'en-US')).toBe('—');
    expect(formatDuration(null, 'en-US')).toBe('—');
    expect(formatDuration(850, 'en-US')).toBe('850 ms');
    expect(formatDuration(200_000, 'en-US')).toBe('3 min 20 sec');
    expect(formatDuration(3_600_000, 'en-US')).toBe('1 hr');
    expect(formatDuration(200_000, 'zh-CN')).toBe('3分钟 20秒');
  });

  it('works out the presets from today', () => {
    const today = new Date(2026, 9, 5);
    expect(presetRange('last7', today)).toEqual({
      from: '2026-09-29',
      to: '2026-10-05',
    });
    expect(presetRange('thisMonth', today)).toEqual({
      from: '2026-10-01',
      to: '2026-10-05',
    });
    expect(presetRange('lastMonth', today)).toEqual({
      from: '2026-09-01',
      to: '2026-09-30',
    });
    expect(presetRange('last90', today).from).toBe('2026-07-08');
  });

  it('says a range in the locale, the year once when both ends share it', () => {
    expect(formatDayRange('2026-09-06', '2026-10-05', 'zh-CN')).toBe(
      '2026年9月6日 – 10月5日',
    );
    expect(formatDayRange('2026-09-06', '2026-10-05', 'en-US')).toBe(
      'Sep 6, 2026 – Oct 5',
    );
    expect(formatDayRange('2025-12-30', '2026-01-02', 'en-US')).toBe(
      'Dec 30, 2025 – Jan 2, 2026',
    );
    expect(formatDayRange('2026-10-05', '2026-10-05', 'en-US')).toBe(
      'Oct 5, 2026',
    );
  });
});

describe('the usage chart', () => {
  it('fills every day of the range, charts the largest currency and finds the highest day', () => {
    expect(rangeDays('2026-09-30', '2026-10-02')).toEqual([
      '2026-09-30',
      '2026-10-01',
      '2026-10-02',
    ]);
    expect(chartCurrency({ EUR: 0.5, USD: 2 })).toBe('USD');
    expect(chartCurrency(null)).toBeNull();
    const report = usageReport(
      ['m1'],
      [{ day: '2026-10-03', ...tokens, cost: { USD: 1.5, EUR: 9 }, runs: 3 }],
    );
    const range = { ...report, from: '2026-10-02', to: '2026-10-04' };
    const cost = usageChart(range, 'cost');
    expect(cost.points).toEqual([
      { day: '2026-10-02', value: 0, cost: 0, runs: 0, weekend: false },
      { day: '2026-10-03', value: 1.5, cost: 1.5, runs: 3, weekend: true },
      { day: '2026-10-04', value: 0, cost: 0, runs: 0, weekend: true },
    ]);
    expect(cost.peak?.day).toBe('2026-10-03');
    expect(usageChart(range, 'runs').points[1]?.value).toBe(3);
    expect(usageChart(range, 'tokens').points[1]?.value).toBe(20);
    expect(usageChart({ ...range, daily: [] }, 'tokens').peak).toBeNull();
  });
});

describe('the usage page ranges and figures', () => {
  const today = new Date('2026-10-15T12:00:00Z');

  it('names the quick range a range is, and the period before it', () => {
    expect(usagePresetRange('today', today)).toEqual({
      from: '2026-10-15',
      to: '2026-10-15',
    });
    expect(presetOf('2026-10-15', '2026-10-15', today)).toBe('today');
    const week = usagePresetRange('last7', today);
    expect(presetOf(week.from, week.to, today)).toBe('last7');
    expect(presetOf('2026-01-01', '2026-01-03', today)).toBe('custom');
    expect(previousRange('2026-10-08', '2026-10-14')).toEqual({
      from: '2026-10-01',
      to: '2026-10-07',
    });
  });

  it('works out changes, cache hits and unpriced labels', () => {
    expect(change(12, 10)).toBeCloseTo(0.2);
    expect(change(5, 0)).toBeNull();
    expect(
      cacheHitRate({
        inputTokens: 30,
        cacheReadTokens: 60,
        cacheWriteTokens: 10,
      }),
    ).toBeCloseTo(0.6);
    expect(
      cacheHitRate({ inputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 }),
    ).toBeNull();
    expect(splitSourceLabel('gpt-6 (Codex)')).toEqual({
      model: 'gpt-6',
      source: 'Codex',
    });
    expect(splitSourceLabel('claude-sonnet')).toEqual({
      model: 'claude-sonnet',
      source: null,
    });
  });

  it('writes CSV a spreadsheet reads as UTF-8 text', () => {
    expect(
      toCsv([
        ['a,b', 'say "hi"', 1, null],
        ['=SUM(A1)', -2],
      ]),
    ).toBe(`﻿"a,b","say ""hi""",1,\r\n'=SUM(A1),-2\r\n`);
    const report = usageReport(
      ['m1'],
      [{ day: '2026-10-01', ...tokens, cost: { USD: 1.5 }, runs: 2 }],
    );
    const words = {
      name: 'Name',
      day: 'Day',
      runs: 'Runs',
      failedRuns: 'Failed',
      hours: 'Hours',
      input: 'In',
      output: 'Out',
      cacheRead: 'CR',
      cacheWrite: 'CW',
      cost: 'Cost',
      currency: 'Cur',
    };
    expect(
      rowsCsv(report, words, (row) => row.key, 'Total').split('\r\n')[0],
    ).toBe('﻿Name,Runs,Failed,Hours,In,Out,CR,CW,Cost,Cur');
    expect(dailyCsv(report, words).split('\r\n')[1]).toBe(
      '2026-10-01,2,10,5,3,2,1.5,USD',
    );
  });
});
