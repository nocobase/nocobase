/** What the sync and history routes accept and answer. */
import { z } from 'zod';

import { RUN_RESULTS, type RunResult } from '../shared/contracts.js';
import {
  ITEM_KINDS,
  ITEM_RESULTS,
  NOTE_CODES,
  REVIEW_ACTIONS,
  type IgnoredItem,
  type ItemKind,
  type ItemResult,
  type ListMeta,
  type NoteCode,
  type PreviewSummary,
  type RunCounts,
  type RunItem,
  type RunItemListMeta,
  type RunReview,
  type RunSource,
  type RunSummary,
  type RunView,
  type UserChoice,
} from '../shared/runs.js';
import type { RunItemQuery, RunListQuery } from './sync/queries.js';

const count = z.number().int();
const time = z.string().describe('RFC 3339');
const kind = z.enum(ITEM_KINDS);
const planVersion = z.string().min(1).max(36);
const paging = {
  page: z.coerce.number<string>().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number<string>().int().min(1).max(100).default(20),
};
interface PagingInput {
  page?: string;
  pageSize?: string;
}

/** Several values of one query parameter, separated by commas. */
function listOf<const T extends string>(
  values: readonly [T, ...T[]],
): z.ZodType<readonly T[], string> {
  return z
    .string()
    .transform((value) => value.split(',').filter(Boolean))
    .pipe(z.array(z.enum(values)));
}

export const RunParamsSchema: z.ZodObject<{ runId: z.ZodString }> = z.object({
  runId: z.string().min(1).max(36),
});
export const PagingQuerySchema: z.ZodType<
  { page: number; pageSize: number },
  PagingInput
> = z.object(paging);
export const RunItemQuerySchema: z.ZodType<
  RunItemQuery,
  PagingInput & {
    planVersion?: string;
    kind?: ItemKind;
    result?: string;
    note?: NoteCode;
    q?: string;
  }
> = z.object({
  ...paging,
  planVersion: planVersion
    .optional()
    .describe('The preview to list. Required until the sync is confirmed.'),
  kind: kind.default('user'),
  result: listOf<ItemResult>(ITEM_RESULTS)
    .optional()
    .describe('Results separated by commas.'),
  note: z.enum(NOTE_CODES).optional(),
  q: z
    .string()
    .max(200)
    .optional()
    .describe('Part of a name, username or email.'),
});
export const RunListQuerySchema: z.ZodType<
  RunListQuery,
  PagingInput & {
    sourceId?: string;
    result?: string;
    orderBy?: RunListQuery['orderBy'];
  }
> = z.object({
  ...paging,
  sourceId: z.string().max(32).optional(),
  result: listOf<RunResult>(RUN_RESULTS)
    .optional()
    .describe('Results separated by commas.'),
  orderBy: z.enum(['startedAt', 'startedAt desc']).default('startedAt desc'),
});

export interface PreviewInput {
  readonly users: readonly UserChoice[];
}
export const PreviewInputSchema: z.ZodType<PreviewInput, PreviewInput> =
  z.strictObject({
    users: z
      .array(
        z.strictObject({
          item: count.min(0).describe('The `position` of the user.'),
          action: z.enum(REVIEW_ACTIONS),
          targetId: z
            .string()
            .max(64)
            .optional()
            .describe('Only needed when more than one account can be linked.'),
        }),
      )
      .max(20_000)
      .describe(
        'Every choice made so far. Users that are left out are ignored this time.',
      ),
  });
export interface ConfirmInput {
  readonly planVersion: string;
}
export const ConfirmInputSchema: z.ZodType<ConfirmInput, ConfirmInput> =
  z.strictObject({
    planVersion: planVersion.describe('The preview that was looked at.'),
  });
export interface RestoreIgnoredInput {
  readonly kind: ItemKind;
  readonly externalIds: readonly string[];
}
export const RestoreIgnoredSchema: z.ZodType<
  RestoreIgnoredInput,
  RestoreIgnoredInput
> = z.strictObject({
  kind,
  externalIds: z.array(z.string().min(1).max(320)).min(1).max(100),
});

const counts: z.ZodType<RunCounts> = z.object({
  created: count,
  linked: count,
  updated: count,
  errors: count,
  ignored: count,
  reminders: count,
});
export const RunStartedSchema: z.ZodType<{ runId: string }> = z.object({
  runId: z.string(),
});
export const RunConfirmedSchema: z.ZodType<{
  status: 'writing' | 'finished';
}> = z.object({ status: z.enum(['writing', 'finished']) });
export const RunSchema: z.ZodType<RunView> = z.object({
  id: z.string(),
  sourceId: z.string(),
  sourceName: z.string(),
  sourceTypeLabel: z.string(),
  connectionMode: z.enum(['authenticator', 'standalone']),
  actorName: z.string(),
  status: z.enum(['draft', 'writing', 'finished']),
  phase: z.enum(['reading', 'ready', 'readFailed']).nullable(),
  error: z.object({ code: z.string(), message: z.string() }).nullable(),
  invalidReason: z.enum(['sourceChanged', 'sourceDeleted']).nullable(),
  result: z.enum(RUN_RESULTS).nullable(),
  counts,
  planVersion: z.string().nullable(),
  hasWrites: z.boolean(),
  reviewCount: count,
  usersRead: count.nullable(),
  departmentsRead: count.nullable(),
  complete: z.boolean(),
  issues: z.array(
    z.object({ item: z.string(), code: z.enum(['MISSING_ID', 'UNREADABLE']) }),
  ),
  overdue: z
    .boolean()
    .describe('Past the time it should have finished by: it was interrupted.'),
  syncUsers: z.boolean(),
  syncDepartments: z.boolean(),
  startedAt: time,
  finishedAt: time.nullable(),
});
const account = {
  id: z.string(),
  name: z.string(),
  username: z.string().nullable(),
  email: z.string().nullable(),
  disabled: z.boolean(),
};
export const RunReviewSchema: z.ZodType<RunReview> = z.object({
  users: z.array(
    z.object({
      position: count,
      externalId: z.string(),
      name: z.string().nullable(),
      username: z.string().nullable(),
      email: z.string().nullable(),
      candidates: z.array(
        z.object({
          ...account,
          match: z.enum(['username', 'email', 'both']),
          blocked: z
            .enum(['deleted', 'service', 'unrestricted', 'linkedOther'])
            .nullable()
            .describe('Why the account cannot be linked.'),
          owner: z
            .object({ name: z.string(), after: z.enum(['kept', 'taken']) })
            .nullable()
            .describe('The source that updates the name and email.'),
        }),
      ),
      nameDiffers: z.boolean(),
      shared: z.boolean(),
      actions: z.array(z.enum(REVIEW_ACTIONS)),
      bulkLinkable: z.boolean(),
      preset: z
        .object({
          action: z.enum(REVIEW_ACTIONS),
          targetId: z.string().nullable(),
        })
        .nullable()
        .describe('Chosen in an earlier sync that could not write it.'),
    }),
  ),
});
export const PreviewSchema: z.ZodType<PreviewSummary> = z.object({
  planVersion: z.string(),
  counts,
  hasWrites: z.boolean(),
});
export const RunItemSchema: z.ZodType<RunItem> = z.object({
  externalId: z.string(),
  kind,
  name: z.string().nullable(),
  username: z.string().nullable(),
  email: z.string().nullable(),
  result: z.enum(ITEM_RESULTS),
  notes: z.array(
    z.object({
      code: z.enum(NOTE_CODES),
      params: z.record(z.string(), z.string()).optional(),
    }),
  ),
  changes: z.array(
    z.object({
      field: z.enum(['account', 'name', 'email']),
      from: z.string().nullable(),
      to: z.string().nullable(),
    }),
  ),
});
export const ListMetaSchema: z.ZodType<ListMeta> = z.object({
  total: count,
  page: count,
  pageSize: count,
});
export const RunItemListMetaSchema: z.ZodType<RunItemListMeta> = z.object({
  total: count,
  page: count,
  pageSize: count,
  results: z.partialRecord(z.enum(ITEM_RESULTS), count),
  planVersion: z.string().nullable(),
});
export const RunSummarySchema: z.ZodType<RunSummary> = z.object({
  id: z.string(),
  sourceId: z.string(),
  sourceName: z.string(),
  sourceDeleted: z.boolean(),
  result: z.enum(RUN_RESULTS),
  counts,
  actorName: z.string(),
  startedAt: time,
  finishedAt: time.nullable(),
});
export const RunSourceSchema: z.ZodType<RunSource> = z.object({
  sourceId: z.string(),
  sourceName: z.string(),
  deleted: z.boolean(),
});
export const IgnoredItemSchema: z.ZodType<IgnoredItem> = z.object({
  kind,
  externalId: z.string(),
  name: z.string().nullable(),
  actorName: z.string(),
  createdAt: time,
});
