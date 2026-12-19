import { CronExpressionParser } from 'cron-parser';

import type { JobsLogger } from '../types.js';
import type { ScheduleJob, ScheduleJobOption } from './types.js';

/** BullMQ 6 treats an id shaped like `name:id:endDate:tz:pattern` as a legacy repeatable key. */
export function assertValidJobName(name: string): void {
  if (typeof name !== 'string' || name === '' || name.includes(':')) {
    throw new Error(
      `Invalid schedule job name ${JSON.stringify(name)}: it must be a non-empty string without ":".`,
    );
  }
}

/** The rule a job stores, without the creation-only `immediately` flag. */
export type ScheduleRule = Omit<ScheduleJobOption, 'immediately'>;

export interface NormalizedScheduleJob {
  readonly name: string;
  readonly options: ScheduleRule;
  /** Whether to fire on creation; only ever true for a cron rule. */
  readonly immediately: boolean;
}

export function normalizeScheduleJob(
  job: ScheduleJob,
  logger?: JobsLogger,
): NormalizedScheduleJob {
  assertValidJobName(job.name);
  if (typeof job.execute !== 'function') {
    throw new Error(`Schedule job "${job.name}": execute must be a function.`);
  }
  const options = job.options ?? {};
  validateFields(job, options);
  let frequent = options.every !== undefined && options.every < 60000;
  const hasCron = options.cron !== undefined;
  const hasEvery = options.every !== undefined;
  if (hasCron === hasEvery) {
    throw new Error(
      `Schedule job "${job.name}" needs exactly one of cron or every.`,
    );
  }
  if (hasEvery && !isPositiveInteger(options.every)) {
    throw new Error(
      `Schedule job "${job.name}": every must be a positive integer of milliseconds.`,
    );
  }
  if (options.limit !== undefined && !isPositiveInteger(options.limit)) {
    throw new Error(
      `Schedule job "${job.name}": limit must be a positive integer.`,
    );
  }
  for (const field of ['startDate', 'endDate'] as const) {
    const value = options[field];
    if (
      value !== undefined &&
      (!(value instanceof Date) || Number.isNaN(value.getTime()))
    ) {
      throw new Error(
        `Schedule job "${job.name}": ${field} must be a valid Date.`,
      );
    }
  }
  if (
    options.startDate &&
    options.endDate &&
    options.endDate.getTime() <= options.startDate.getTime()
  ) {
    throw new Error(
      `Schedule job "${job.name}": endDate must be later than startDate.`,
    );
  }
  if (hasCron && options.immediately === true && options.startDate) {
    throw new Error(
      `Schedule job "${job.name}": immediately cannot be combined with startDate.`,
    );
  }
  if (hasCron) {
    try {
      // The time zone is only applied when a date is computed, so compute one.
      const expression = CronExpressionParser.parse(options.cron, {
        tz: options.tz ?? 'UTC',
      });
      expression.next();
      frequent = expression.fields.second.values.length > 1;
    } catch (error) {
      throw new Error(
        `Schedule job "${job.name}": Invalid cron expression ${JSON.stringify(options.cron)}${options.tz ? ` in time zone ${options.tz}` : ''}.`,
        { cause: error },
      );
    }
  }
  if (job.meta?.visibility && job.meta.visibility !== 'internal') {
    if (!job.meta.title)
      logger?.warn(
        { jobName: job.name },
        'Set meta.title for a visible schedule job.',
      );
    if (frequent)
      logger?.warn(
        { jobName: job.name },
        'Visible schedule runs less than 60 seconds apart. Use internal visibility to avoid high-frequency history writes.',
      );
  }
  const rule: { -readonly [K in keyof ScheduleRule]: ScheduleRule[K] } = {};
  if (hasCron) rule.cron = options.cron!;
  if (hasEvery) rule.every = options.every!;
  if (options.limit !== undefined) rule.limit = options.limit;
  if (options.startDate) rule.startDate = options.startDate;
  if (options.endDate) rule.endDate = options.endDate;
  if (options.tz !== undefined) rule.tz = options.tz;
  return {
    name: job.name,
    options: rule,
    immediately: hasCron && options.immediately === true,
  };
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0;
}

function validateFields(job: ScheduleJob, options: ScheduleJobOption): void {
  const invalid = (field: string, hint: string): never => {
    throw new Error(`Schedule job "${job.name}": invalid ${field}. ${hint}`);
  };
  const hints = new Map([
    [
      'enabled',
      'Enable or disable the schedule in the management page (meta.pausable).',
    ],
    ...['retry', 'retries', 'attempts'].map((key): [string, string] => [
      key,
      'Set jobs.backends.<name>.attempts in config.yml.',
    ]),
    ['timeout', 'Implement a timeout inside execute() using AbortSignal.'],
    [
      'concurrency',
      'Set jobs.backends.<name>.concurrency in config.yml or use meta.overlap.',
    ],
  ]);
  for (const [field, hint] of hints) {
    if (Object.hasOwn(job, field)) invalid(field, hint);
    if (Object.hasOwn(options, field)) invalid('options.' + field, hint);
  }
  const meta = job.meta;
  if (meta === undefined) return;
  if (!meta || typeof meta !== 'object' || Array.isArray(meta))
    invalid('meta', 'Use a schedule metadata object.');
  const nonempty = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
  for (const [key, value] of Object.entries<unknown>({ ...meta })) {
    const field = 'meta.' + key;
    switch (key) {
      case 'title':
      case 'description':
        if (
          value !== undefined &&
          !nonempty(value) &&
          !(
            value &&
            typeof value === 'object' &&
            'key' in value &&
            'ns' in value &&
            nonempty(value.key) &&
            nonempty(value.ns)
          )
        )
          invalid(
            field,
            'Use a non-empty string or { key, ns } with non-empty strings.',
          );
        break;
      case 'visibility':
        if (
          value !== undefined &&
          (typeof value !== 'string' ||
            !['internal', 'system', 'business'].includes(value))
        )
          invalid(field, 'Use internal, system or business.');
        break;
      case 'overlap':
        if (value !== undefined && value !== 'skip' && value !== 'allow')
          invalid(field, 'Use skip or allow.');
        break;
      case 'pausable':
      case 'manualTrigger':
        if (value !== undefined && typeof value !== 'boolean')
          invalid(field, 'Use true or false.');
        break;
      default:
        invalid(
          field,
          hints.get(key) ??
            'Use title, description, visibility, overlap, pausable or manualTrigger.',
        );
    }
  }
}
