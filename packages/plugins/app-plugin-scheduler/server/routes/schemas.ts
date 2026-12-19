import { z } from 'zod';

import {
  OCCURRENCE_STATUSES,
  SETTING_LIMITS,
  type OccurrencePageMeta as OccurrencePageMetaValue,
  type OccurrenceView,
  type ScheduleDetailView,
  type ScheduleListMeta,
  type ScheduleRunReceipt,
  type SchedulerConfigChange,
  type ScheduleView,
} from '../../shared/types.js';
import type { OccurrenceCursor, OccurrenceQuery } from '../store.js';

/** Rows a page holds unless the caller asks otherwise, and the most it may ask for. */
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
/** The furthest page of Schedules a caller may ask for. */
export const MAX_PAGE = 1000;

const PageSize = z.coerce
  .number()
  .int()
  .min(1)
  .max(MAX_PAGE_SIZE)
  .default(DEFAULT_PAGE_SIZE);

export const ScheduleParams: z.ZodObject<{ scheduleId: z.ZodString }> =
  z.object({ scheduleId: z.string().min(1) });

export const OccurrenceParams: z.ZodObject<{ occurrenceId: z.ZodString }> =
  z.object({ occurrenceId: z.string().min(1) });

const visibility = z.enum(['system', 'business']);

/** The query string as the request carries it, before validation. */
type QueryString = Record<string, unknown>;

export interface ScheduleListInput {
  page: number;
  pageSize: number;
  visibility?: 'system' | 'business' | undefined;
}

/** The administration table pages by number, so it can show a total. */
export const ScheduleListQuery: z.ZodType<ScheduleListInput, QueryString> =
  z.object({
    page: z.coerce.number().int().min(1).max(MAX_PAGE).default(1),
    pageSize: PageSize,
    visibility: visibility.optional().meta({
      description:
        'Only business tasks (`business`) or system maintenance (`system`).',
    }),
  });

const occurrenceStatus = z.enum(OCCURRENCE_STATUSES);
const triggerType = z.enum(['scheduled', 'manual']);

/** Where the next page starts: after the last row of this one. */
export function encodePageToken(cursor: OccurrenceCursor): string {
  return Buffer.from(
    JSON.stringify(['runs', cursor.scheduledAt, cursor.id]),
    'utf8',
  ).toString('base64url');
}

function decodePageToken(token: string): OccurrenceCursor | undefined {
  try {
    const value: unknown = JSON.parse(
      Buffer.from(token, 'base64url').toString('utf8'),
    );
    if (
      Array.isArray(value) &&
      value.length === 3 &&
      value[0] === 'runs' &&
      typeof value[1] === 'string' &&
      typeof value[2] === 'string' &&
      !Number.isNaN(Date.parse(value[1]))
    )
      return { scheduledAt: value[1], id: value[2] };
  } catch {
    // Falls through to the validation issue below.
  }
  return undefined;
}

/**
 * The runs of one Schedule or of all of them, filtered and paged by a `(scheduledAt, id)` cursor. A repeated `status`
 * keeps runs in any of them; `from` (inclusive) and `to` (exclusive) bound the planned time.
 */
export interface OccurrenceListInput {
  scheduleId?: string | undefined;
  status?: (typeof OCCURRENCE_STATUSES)[number][] | undefined;
  triggerType?: 'scheduled' | 'manual' | undefined;
  from?: string | undefined;
  to?: string | undefined;
  pageSize: number;
  pageToken?: OccurrenceCursor | undefined;
}

export const OccurrenceListQuery: z.ZodType<OccurrenceListInput, QueryString> =
  z
    .object({
      scheduleId: z.string().min(1).optional().meta({
        description:
          'Only the runs of this Schedule (application-wide history only).',
      }),
      status: z
        .preprocess(
          (value) =>
            value === undefined || Array.isArray(value) ? value : [value],
          z.array(occurrenceStatus).optional(),
        )
        .meta({
          description:
            'Only runs in one of these states; repeat the parameter for several.',
        }),
      triggerType: triggerType.optional().meta({
        description: 'Only scheduled or only manual runs.',
      }),
      from: z.iso.datetime({ offset: true }).optional().meta({
        description: 'Only runs planned for this time or later.',
      }),
      to: z.iso.datetime({ offset: true }).optional().meta({
        description: 'Only runs planned for before this time.',
      }),
      pageSize: PageSize,
      pageToken: z
        .string()
        .optional()
        .transform((token, context) => {
          if (token === undefined || token === '') return undefined;
          const cursor = decodePageToken(token);
          if (cursor) return cursor;
          context.addIssue({
            code: 'custom',
            message: 'The page token is not one this server issued.',
          });
          return z.NEVER;
        }),
    })
    .superRefine((value, context) => {
      if (
        value.from &&
        value.to &&
        Date.parse(value.from) > Date.parse(value.to)
      )
        context.addIssue({
          code: 'custom',
          path: ['from'],
          message: 'must not be after `to`.',
        });
    });

/** The store query a validated history request asks for. */
export function occurrenceQueryOf(
  input: OccurrenceListInput,
  scheduleId: string | undefined = input.scheduleId,
): OccurrenceQuery {
  return {
    ...(scheduleId !== undefined ? { scheduleId } : {}),
    ...(input.status?.length ? { statuses: input.status } : {}),
    ...(input.triggerType ? { triggerType: input.triggerType } : {}),
    ...(input.from ? { from: new Date(input.from) } : {}),
    ...(input.to ? { to: new Date(input.to) } : {}),
    ...(input.pageToken ? { after: input.pageToken } : {}),
    limit: input.pageSize,
  };
}

const days = SETTING_LIMITS.retentionDays;
const occurrences = SETTING_LIMITS.maxOccurrencesPerSchedule;

export interface ConfigUpdateValue {
  revision: string;
  retentionDays?: number | undefined;
  maxOccurrencesPerSchedule?: number | undefined;
  restore?:
    true | ('retentionDays' | 'maxOccurrencesPerSchedule')[] | undefined;
}

export const ConfigUpdateInput: z.ZodType<
  ConfigUpdateValue,
  ConfigUpdateValue
> = z.strictObject({
  revision: z.string().min(1).meta({
    description:
      'The configuration revision the settings were read at (`meta.jobs.settings.revision`).',
  }),
  retentionDays: z.number().int().min(days.min).max(days.max).optional(),
  maxOccurrencesPerSchedule: z
    .number()
    .int()
    .min(occurrences.min)
    .max(occurrences.max)
    .optional(),
  restore: z
    .union([
      z.literal(true),
      z.array(z.enum(['retentionDays', 'maxOccurrencesPerSchedule'])),
    ])
    .optional()
    .meta({
      description:
        'Remove the values saved here, for every setting (`true`) or the ones named, returning to config.yml or the defaults.',
    }),
});

// Response schemas. They describe what the routes send in the API document; nothing validates a response against them.

const lastRun = z
  .object({
    id: z.string(),
    status: occurrenceStatus,
    triggerType,
    reason: z.string().optional(),
    scheduledAt: z.iso.datetime().optional(),
    finishedAt: z.iso.datetime().optional(),
    durationMs: z.number().int().min(0).optional(),
  })
  .meta({
    ref: 'SchedulerLastRun',
    description: "The Schedule's latest run.",
  });

const scheduleFields = {
  id: z.string(),
  sourceType: z.enum(['code', 'managed']).meta({
    description:
      '`code` for a job a plugin registers; `managed` is reserved for Schedules administrators create later.',
  }),
  scope: z.string().meta({
    description:
      'The package that registered the job, by convention its package name.',
  }),
  jobName: z.string(),
  backendName: z.string().meta({
    description:
      'The `jobs` configuration it runs on; `memory` for the built-in one.',
  }),
  visibility,
  title: z.string().meta({
    description: 'In the language of the request.',
  }),
  description: z.string().optional(),
  cron: z.string().optional(),
  everyMs: z.number().int().min(1).optional().meta({
    description: 'The interval in milliseconds, for a Schedule without `cron`.',
  }),
  timezone: z.string(),
  overlap: z.enum(['skip', 'allow']),
  pausable: z.boolean().meta({
    description:
      'Whether its code lets an administrator switch it on and off (`meta.pausable`).',
  }),
  manualTrigger: z.boolean().meta({
    description:
      'Whether its code lets an administrator run it now and retry a failed run (`meta.manualTrigger`).',
  }),
  enabled: z.boolean(),
  lifecycleState: z.enum(['active', 'inactive']),
  inactiveReason: z.string().optional().meta({
    description: '`definition_removed` or `plugin_removed`.',
  }),
  scheduleStatus: z.enum(['active', 'paused', 'inactive']),
  running: z.boolean().meta({
    description: 'Whether a run holds the Schedule now.',
  }),
  runCount: z.number().int().min(0),
  succeededCount: z.number().int().min(0),
  nextRunAt: z.iso.datetime().optional(),
  lastRunAt: z.iso.datetime().optional(),
  lastRun: lastRun.optional(),
};

export const ScheduleSchema: z.ZodType<ScheduleView> = z
  .object(scheduleFields)
  .meta({ ref: 'SchedulerSchedule' });

export const ScheduleDetailSchema: z.ZodType<ScheduleDetailView> = z
  .object({
    ...scheduleFields,
    upcomingRuns: z.array(z.iso.datetime()).meta({
      description:
        'The next planned runs, at most three; empty unless the Schedule is active.',
    }),
  })
  .meta({ ref: 'SchedulerScheduleDetail' });

const setting = z
  .object({
    value: z.union([z.number(), z.boolean()]),
    source: z.enum(['default', 'config', 'environment', 'store', 'code']),
    editable: z.boolean(),
    readonlyReason: z.string().optional(),
    env: z.string().optional(),
    stored: z.boolean(),
  })
  .meta({ ref: 'SchedulerSetting' });

const settings = z
  .object({
    revision: z.string().optional(),
    retentionDays: setting,
    maxOccurrencesPerSchedule: setting,
    autoPrune: setting,
  })
  .meta({ ref: 'SchedulerSettings' });

const jobs = z
  .object({
    configuration: z.string().nullable(),
    selectedBy: z.enum(['scheduler.jobs', 'jobs.default', 'built-in']),
    adapter: z.string(),
    multiInstance: z.boolean().meta({
      description:
        'Whether the configured backend is shared by instances. It does not check that every instance uses it.',
    }),
    persistencePath: z.string().optional(),
    concurrency: z.number().int().min(1),
    attempts: z.number().int().min(1),
    namespace: z.string().optional(),
    connection: z.string().optional().meta({
      description: 'The backend address; credentials are never included.',
    }),
    queueStatus: z.enum(['reachable', 'unreachable']).meta({
      description: 'Whether this instance read its job queues just now.',
    }),
    backendStatus: z.enum(['reachable', 'unreachable', 'unverified']).meta({
      description:
        "Whether the backend the Scheduler's schedules run on answered just now: unverified when this instance had nothing on it to ask.",
    }),
    queues: z.array(
      z.object({
        scope: z.string(),
        backend: z.string(),
        counts: z.record(z.string(), z.number()).optional(),
      }),
    ),
    settings,
  })
  .meta({ ref: 'SchedulerJobs' });

export const SchedulePageMeta: z.ZodType<ScheduleListMeta> = z
  .object({
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1),
    total: z.number().int().min(0),
    counts: z.object({
      all: z.number().int().min(0),
      business: z.number().int().min(0),
      system: z.number().int().min(0),
      enabled: z.number().int().min(0),
      paused: z.number().int().min(0),
      attention: z.number().int().min(0),
    }),
    canManage: z.boolean(),
    jobs,
  })
  .meta({ ref: 'SchedulerPageMeta' });

export const OccurrenceSchema: z.ZodType<OccurrenceView> = z
  .object({
    id: z.string(),
    scheduleId: z.string(),
    scheduleTitle: z.string().optional(),
    status: occurrenceStatus,
    triggerType,
    triggeredByUserId: z.string().optional(),
    reason: z.string().optional().meta({
      description: 'Redacted, at most 255 characters.',
    }),
    executionCount: z.number().int().min(0),
    scheduledAt: z.iso.datetime(),
    startedAt: z.iso.datetime(),
    finishedAt: z.iso.datetime().optional(),
    durationMs: z.number().int().min(0).optional(),
    resultSummary: z.record(z.string(), z.unknown()).optional().meta({
      description: 'What the job returned, with secrets redacted.',
    }),
  })
  .meta({ ref: 'SchedulerOccurrence' });

export const OccurrencePageMeta: z.ZodType<OccurrencePageMetaValue> = z
  .object({
    nextPageToken: z.string().optional().meta({
      description:
        'Pass back unchanged as `pageToken` for the next page; absent on the last page.',
    }),
  })
  .meta({ ref: 'SchedulerOccurrencePageMeta' });

export const RunReceiptSchema: z.ZodType<ScheduleRunReceipt> = z
  .object({
    occurrenceId: z.string(),
    scheduleId: z.string(),
    enqueuedAt: z.iso.datetime(),
  })
  .meta({ ref: 'SchedulerRunReceipt' });

export const ConfigChangeSchema: z.ZodType<SchedulerConfigChange> = z
  .object({
    settings,
    takesEffect: z.enum(['now', 'restart', 'restartAll', 'shadowed']),
  })
  .meta({ ref: 'SchedulerConfigChange' });
