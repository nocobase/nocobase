import { describe, expect, it, vi } from 'vitest';

import { normalizeScheduleJob } from '../../../src/schedule/validation.js';
import type {
  ScheduleJob,
  ScheduleJobOption,
} from '../../../src/schedule/types.js';

function job(options: ScheduleJobOption, name = 'job-1'): ScheduleJob {
  return { name, options, payload: {}, execute: async () => undefined };
}

describe('normalizeScheduleJob', () => {
  it.each([
    ['title', ' '],
    ['description', { ns: 'ns', key: ' ' }],
    ['title', { key: 'title', ns: '' }],
    ['pausable', 1],
    ['manualTrigger', 'false'],
    ['overlap', 'run'],
    ['visibility', 'private'],
  ] as const)('validates meta.%s at registration', (field, value) => {
    expect(() =>
      normalizeScheduleJob({
        ...job({ every: 100 }),
        meta: { [field]: value },
      }),
    ).toThrow('meta.' + field);
  });
  it.each([
    ['retry', 'jobs.backends.<name>.attempts'],
    ['retries', 'config.yml'],
    ['enabled', 'management'],
    ['timeout', 'AbortSignal'],
    ['concurrency', 'jobs.backends.<name>.concurrency'],
  ])('gives a fix for misplaced %s', (field, hint) => {
    const base = job({ every: 100 });
    expect(() => normalizeScheduleJob({ ...base, [field]: true })).toThrow(
      hint,
    );
    expect(() =>
      normalizeScheduleJob({
        ...base,
        options: { ...base.options, [field]: true },
      }),
    ).toThrow(hint);
  });
  it('warns only for visible missing titles and sub-minute cron or interval rules', () => {
    const logger = {
      warn: vi.fn(),
      error: vi.fn(),
      debug: vi.fn(),
      info: vi.fn(),
    };
    const meta = { visibility: 'business' as const, title: 'Report' };
    normalizeScheduleJob(job({ every: 2000 }), logger);
    normalizeScheduleJob({ ...job({ every: 60000 }), meta }, logger);
    normalizeScheduleJob({ ...job({ cron: '0 * * * * *' }), meta }, logger);
    expect(logger.warn).not.toHaveBeenCalled();
    normalizeScheduleJob(
      { ...job({ every: 59999 }), meta: { visibility: 'system' } },
      logger,
    );
    normalizeScheduleJob({ ...job({ cron: '*/10 * * * * *' }), meta }, logger);
    expect(logger.warn).toHaveBeenCalledTimes(3);
    expect(logger.warn).toHaveBeenCalledWith(
      { jobName: 'job-1' },
      expect.stringContaining('meta.title'),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      { jobName: 'job-1' },
      expect.stringContaining('60 seconds'),
    );
  });

  it('accepts a cron rule with every optional field', () => {
    const startDate = new Date('2026-01-01T00:00:00Z');
    const endDate = new Date('2027-01-01T00:00:00Z');

    expect(
      normalizeScheduleJob(
        job({
          cron: '*/5 * * * *',
          tz: 'Asia/Shanghai',
          limit: 3,
          startDate,
          endDate,
        }),
      ),
    ).toEqual({
      name: 'job-1',
      options: {
        cron: '*/5 * * * *',
        tz: 'Asia/Shanghai',
        limit: 3,
        startDate,
        endDate,
      },
      immediately: false,
    });
    expect(
      normalizeScheduleJob(job({ cron: '0 * * * *', immediately: true })),
    ).toMatchObject({ immediately: true });
  });

  it('accepts an interval rule and ignores immediately for it', () => {
    expect(
      normalizeScheduleJob(job({ every: 1000, immediately: true })),
    ).toEqual({ name: 'job-1', options: { every: 1000 }, immediately: false });
  });

  it.each([
    ['', /Invalid schedule job name/u],
    ['a:b', /Invalid schedule job name/u],
  ])('rejects job name %j', (name, message) => {
    expect(() => normalizeScheduleJob(job({ every: 1000 }, name))).toThrow(
      message,
    );
  });

  it.each([
    [{}, /exactly one of cron or every/u],
    [{ cron: '* * * * *', every: 1000 }, /exactly one of cron or every/u],
    [{ every: 0 }, /every must be a positive integer/u],
    [{ every: 1.5 }, /every must be a positive integer/u],
    [{ cron: '* * * * *', limit: 0 }, /limit must be a positive integer/u],
    [{ cron: 'not a cron' }, /Invalid cron expression/u],
    [{ cron: '* * * * *', tz: 'Mars/Olympus' }, /Invalid cron expression/u],
    [
      { cron: '* * * * *', startDate: new Date('invalid') },
      /startDate must be a valid Date/u,
    ],
    [
      { every: 1000, endDate: 'tomorrow' as unknown as Date },
      /endDate must be a valid Date/u,
    ],
    [
      {
        every: 1000,
        startDate: new Date('2026-02-01T00:00:00Z'),
        endDate: new Date('2026-01-01T00:00:00Z'),
      },
      /endDate must be later than startDate/u,
    ],
    [
      {
        cron: '* * * * *',
        immediately: true,
        startDate: new Date('2026-01-01T00:00:00Z'),
      },
      /immediately cannot be combined with startDate/u,
    ],
  ] as const)('rejects options %o', (options, message) => {
    expect(() =>
      normalizeScheduleJob(job(options as ScheduleJobOption)),
    ).toThrow(message);
  });

  it('requires an execute function', () => {
    expect(() =>
      normalizeScheduleJob({
        name: 'job',
        options: { every: 10 },
        payload: undefined,
      } as unknown as ScheduleJob),
    ).toThrow(/execute must be a function/u);
  });
});
