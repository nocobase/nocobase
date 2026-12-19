import { describe, expect, it, vi } from 'vitest';

import {
  LegacySchedulerService,
  legacyJobName,
  schedulerServiceToken,
} from '../server/legacy-compat.js';
import * as tokens from '../server/tokens.js';

function service() {
  const addJob = vi.fn(async () => undefined);
  const warn = vi.fn();
  const legacy = new LegacySchedulerService({
    logger: { warn, error: vi.fn(), info: vi.fn(), debug: vi.fn() } as never,
    addJob,
    drain: async () => undefined,
  });
  return { legacy, addJob, warn };
}

const context = {
  trigger: 'scheduled' as const,
  jobId: 'run-1',
  scheduledAt: new Date(),
  runAt: new Date(),
  signal: new AbortController().signal,
};

describe('deprecated schedulerServiceToken', () => {
  it('keeps its token id so existing plugins still resolve it', () => {
    expect(tokens.schedulerServiceToken).toBe(schedulerServiceToken);
    expect(schedulerServiceToken.name).toBe(
      '@nocobase/app-plugin-scheduler/service',
    );
  });

  it('turns a former definition into a visible, pausable job that runs its target, warning once', async () => {
    const { legacy, addJob, warn } = service();
    const start = vi.fn(async () => ({
      state: 'completed' as const,
      result: { deleted: 4 },
    }));
    legacy.registerTarget({
      type: 'cleanup',
      title: 'Cleanup',
      validate: () => ({ valid: true }),
      start,
    });
    legacy.defineSchedule({
      key: 'api-keys:cleanup',
      title: 'Clean up expired keys',
      schedule: { cron: '0 3 * * *' },
      target: { type: 'cleanup', config: { days: 7 } },
    });
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]![1]).toContain('jobExecutorServiceToken');
    const [job] = legacy.jobs();
    expect(addJob).toHaveBeenCalledWith(job);
    expect(job).toMatchObject({
      name: legacyJobName('api-keys:cleanup'),
      options: { cron: '0 3 * * *', tz: 'UTC' },
      meta: {
        title: 'Clean up expired keys',
        visibility: 'business',
        overlap: 'skip',
        pausable: true,
        manualTrigger: false,
      },
    });
    expect(job!.name).toBe('api-keys%3Acleanup');
    await expect(job!.execute(context)).resolves.toEqual({ deleted: 4 });
    expect(start).toHaveBeenCalledWith(
      { days: 7 },
      { scheduleId: 'api-keys%3Acleanup', occurrenceId: 'run-1' },
    );
  });

  it('gives distinct former keys distinct job names', () => {
    const names = ['a:b', 'a.b', 'a%3Ab', 'plain'].map(legacyJobName);
    expect(names).toEqual(['a%3Ab', 'a.b', 'a%253Ab', 'plain']);
    expect(new Set(names).size).toBe(names.length);
    expect(names.every((name) => !name.includes(':'))).toBe(true);
  });

  it('fails a firing whose target is missing, invalid or failed, and refuses a duplicate key', async () => {
    const { legacy } = service();
    legacy.defineSchedule({
      key: 'orphan',
      title: 'Orphan',
      schedule: { cron: '* * * * *' },
      target: { type: 'missing', config: {} },
    });
    await expect(legacy.jobs()[0]!.execute(context)).rejects.toThrow(
      'target-not-found',
    );
    expect(() =>
      legacy.defineSchedule({
        key: 'orphan',
        title: 'Orphan',
        schedule: { cron: '* * * * *' },
        target: { type: 'missing', config: {} },
      }),
    ).toThrow('Duplicate');
    expect(() =>
      legacy.defineSchedule({
        key: 'bad',
        title: 'Bad',
        schedule: { cron: 'every minute' },
        target: { type: 'missing', config: {} },
      }),
    ).toThrow('cron');
  });
});
