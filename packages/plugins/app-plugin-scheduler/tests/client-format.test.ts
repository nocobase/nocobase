import cronstrue from 'cronstrue/i18n.js';
import { describe, expect, it } from 'vitest';

import type { ScheduleView } from '../client/lib/api.js';
import {
  cronstrueLocale,
  describeCron,
  describeRule,
  formatDuration,
  formatRelative,
  isCommonCron,
  ruleExpression,
  utcOffset,
} from '../client/lib/format.js';
import {
  canRetry,
  capabilitiesOf,
  matchesSearch,
  matchesState,
  needsAttention,
  nextToRun,
} from '../client/lib/schedule-state.js';
import {
  reasonText,
  summaryJson,
  summaryPreview,
} from '../client/pages/schedules/occurrence-text.js';

const t = (key: string, options?: Record<string, unknown>) =>
  options ? `${key} ${JSON.stringify(options)}` : key;

describe('describeCron', () => {
  it('words the common shapes and leaves the rest as they are', () => {
    expect(describeCron('*/5 * * * *', t, 'en-US')).toBe(
      'cron.everyMinutes {"count":5}',
    );
    expect(describeCron('* * * * *', t, 'en-US')).toBe('cron.everyMinute');
    expect(describeCron('0 2 * * *', t, 'en-US')).toBe(
      'cron.daily {"time":"02:00"}',
    );
    expect(describeCron('0 */6 * * *', t, 'en-US')).toBe(
      'cron.everyHours {"count":6}',
    );
    expect(describeCron('30 9 * * 1-5', t, 'en-US')).toBe(
      'cron.weekdays {"time":"09:30"}',
    );
    expect(describeCron('0 9 * * 1', t, 'en-US')).toBe(
      'cron.weekly {"day":"Monday","time":"09:00"}',
    );
    expect(describeCron('0 9 1 * *', t, 'en-US')).toBe(
      'cron.monthly {"day":1,"time":"09:00"}',
    );
    expect(describeCron('0 9 1 1,7 *', t, 'en-US')).toBe('0 9 1 1,7 *');
    expect(isCommonCron('*/5 * * * *')).toBe(true);
    expect(isCommonCron('0 9,17 * * 1-5')).toBe(false);
  });

  it("words any other rule through cronstrue in the reader's language", () => {
    expect(describeCron('0 9,17 * * 1-5', t, 'zh-CN', cronstrue)).toBe(
      '在 09:00 和 17:00, 星期一至星期五',
    );
    expect(describeCron('0 9,17 * * 1-5', t, 'en-US', cronstrue)).toBe(
      'At 09:00 and 17:00, Monday through Friday',
    );
    // The page's own wording still wins for a common shape.
    expect(describeCron('*/5 * * * *', t, 'zh-CN', cronstrue)).toBe(
      'cron.everyMinutes {"count":5}',
    );
    expect(describeCron('not a rule', t, 'zh-CN', cronstrue)).toBe(
      'not a rule',
    );
    expect(cronstrueLocale('zh-CN')).toBe('zh_CN');
    expect(cronstrueLocale('zh-TW')).toBe('zh_TW');
    expect(cronstrueLocale('pt-BR')).toBe('pt_BR');
    expect(cronstrueLocale('ja-JP')).toBe('ja');
    expect(cronstrueLocale('de-DE')).toBe('de');
  });
});

describe('formatting', () => {
  it('uses the largest whole unit of a duration', () => {
    expect(formatDuration(12, 'en-US')).toBe('12 ms');
    expect(formatDuration(4200, 'en-US')).toBe('4.2 sec');
    expect(formatDuration(-1, 'en-US')).toBeUndefined();
  });

  it('names a time zone by its offset', () => {
    expect(utcOffset('Asia/Singapore')).toBe('UTC+8');
    expect(utcOffset('Not/AZone')).toBe('');
  });

  it('words an interval in its largest whole unit and shows the rule as written', () => {
    expect(describeRule({ everyMs: 86_400_000 }, t, 'en-US')).toBe(
      'every.days {"count":1}',
    );
    expect(describeRule({ everyMs: 90_000 }, t, 'en-US')).toBe(
      'every.seconds {"count":90}',
    );
    expect(describeRule({ everyMs: 1500 }, t, 'en-US')).toBe(
      'every.milliseconds {"count":1500}',
    );
    expect(describeRule({ cron: '* * * * *' }, t, 'en-US')).toBe(
      'cron.everyMinute',
    );
    expect(ruleExpression({ everyMs: 60_000 })).toBe('every 60000ms');
    expect(ruleExpression({ cron: '0 2 * * *' })).toBe('0 2 * * *');
  });

  it('says how far a moment is from now', () => {
    const now = Date.parse('2026-12-19T12:00:00Z');
    expect(formatRelative('2026-12-19T12:14:00Z', 'en-US', now)).toBe(
      'in 14 minutes',
    );
    expect(formatRelative('2026-12-19T10:00:00Z', 'en-US', now)).toBe(
      '2 hours ago',
    );
    expect(formatRelative(undefined, 'en-US', now)).toBeUndefined();
  });

  it('translates a known reason and keeps its code', () => {
    const translate = (key: string) =>
      key === 'reason.overlap' ? 'Skipped' : '';
    expect(reasonText(translate, 'overlap')).toBe('Skipped (overlap)');
    expect(reasonText(translate, 'custom-code')).toBe('custom-code');
    expect(reasonText(translate, undefined)).toBeUndefined();
  });

  it('shows a result summary on one line in a table and indented in the drawer', () => {
    expect(summaryPreview({ deleted: 3 })).toBe('{"deleted":3}');
    expect(summaryJson({ deleted: 3 })).toBe('{\n  "deleted": 3\n}');
    expect(summaryPreview({})).toBeUndefined();
    expect(summaryJson(undefined)).toBeUndefined();
  });
});

function schedule(overrides: Partial<ScheduleView> = {}): ScheduleView {
  return {
    id: 'id',
    scope: 'app',
    jobName: 'job',
    backendName: 'memory',
    visibility: 'business',
    title: 'Title',
    overlap: 'skip',
    pausable: false,
    manualTrigger: false,
    enabled: true,
    lifecycleState: 'active',
    scheduleStatus: 'active',
    running: false,
    runCount: 0,
    succeededCount: 0,
    ...overrides,
  };
}

describe('schedule state', () => {
  it('flags an enabled task whose latest run failed', () => {
    const failed = {
      id: 'o',
      status: 'failed',
      triggerType: 'scheduled',
    } as const;
    expect(needsAttention(schedule({ lastRun: failed }))).toBe(true);
    expect(
      needsAttention(schedule({ lastRun: { ...failed, status: 'succeeded' } })),
    ).toBe(false);
    expect(
      needsAttention(
        schedule({ lastRun: failed, enabled: false, scheduleStatus: 'paused' }),
      ),
    ).toBe(false);
    expect(matchesState(schedule({ lastRun: failed }), 'attention')).toBe(true);
    expect(
      matchesState(schedule({ scheduleStatus: 'inactive' }), 'enabled'),
    ).toBe(false);
  });

  it('searches the title, scope and job name', () => {
    const task = schedule({
      title: 'Nightly report',
      scope: '@acme/crm',
      jobName: 'sync',
    });
    expect(matchesSearch(task, 'nightly')).toBe(true);
    expect(matchesSearch(task, 'ACME')).toBe(true);
    expect(matchesSearch(task, 'sync')).toBe(true);
    expect(matchesSearch(task, 'other')).toBe(false);
    expect(matchesSearch(task, '  ')).toBe(true);
  });

  it('offers an action only when the code allows it and the reader can manage', () => {
    const open = schedule({ pausable: true, manualTrigger: true });
    expect(capabilitiesOf(schedule(), true)).toEqual({
      canToggle: false,
      canRun: false,
    });
    expect(capabilitiesOf(open, false)).toEqual({
      canToggle: false,
      canRun: false,
    });
    expect(capabilitiesOf(open, true)).toEqual({
      canToggle: true,
      canRun: true,
    });
    expect(
      capabilitiesOf({ ...open, lifecycleState: 'inactive' }, true),
    ).toEqual({ canToggle: false, canRun: false });
  });

  it('retries only a failed or interrupted run of a task that runs manually', () => {
    const manual = schedule({ manualTrigger: true });
    expect(canRetry({ status: 'failed' }, manual, true)).toBe(true);
    expect(canRetry({ status: 'interrupted' }, manual, true)).toBe(true);
    expect(canRetry({ status: 'succeeded' }, manual, true)).toBe(false);
    expect(canRetry({ status: 'failed' }, manual, false)).toBe(false);
    expect(canRetry({ status: 'failed' }, schedule(), true)).toBe(false);
    expect(canRetry({ status: 'failed' }, undefined, true)).toBe(false);
  });

  it('picks the earliest planned run among enabled tasks', () => {
    const later = schedule({ id: 'b', nextRunAt: '2026-12-19T13:00:00Z' });
    const sooner = schedule({ id: 'a', nextRunAt: '2026-12-19T12:30:00Z' });
    const paused = schedule({
      id: 'c',
      scheduleStatus: 'paused',
      nextRunAt: '2026-12-19T12:01:00Z',
    });
    expect(nextToRun([later, paused, sooner])?.id).toBe('a');
    expect(nextToRun([paused])).toBeUndefined();
  });
});
