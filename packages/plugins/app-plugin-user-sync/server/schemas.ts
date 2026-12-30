import { z } from 'zod';

import {
  RUN_RESULTS,
  SOURCE_ORDERS,
  SOURCE_PROBLEMS,
  type DefaultsPreview,
  type ParentDepartment,
  type SettingFieldView,
  type SettingValues,
  type SourceChange,
  type SourceDetail,
  type SourceInput,
  type SourceListMeta,
  type SourceOrder,
  type SourceSummary,
  type SourceTypeListMeta,
  type SourceTypeView,
} from '../shared/contracts.js';

const mode = z.enum(['authenticator', 'standalone']);
const problems = z
  .array(z.enum(SOURCE_PROBLEMS))
  .describe('Why the source cannot be synced now; empty when it can.');
const settings = z.record(z.string(), z.unknown());
const users = z.strictObject({
  enabled: z.boolean(),
  linkByUsername: z.boolean(),
  linkByEmail: z.boolean(),
  createAccounts: z
    .boolean()
    .describe(
      'Must be true while users are synced and both ways of linking are off.',
    ),
});
const departments = z.strictObject({
  enabled: z.boolean(),
  parentId: z
    .string()
    .max(64)
    .nullable()
    .describe(
      'The department the synced ones go below; null for the top level.',
    ),
  createDepartment: z
    .boolean()
    .describe('Create a department below the parent and sync into it.'),
  departmentName: z.string().max(255).nullable(),
});

const inputFields = {
  name: z.string().trim().min(1).max(100),
  connectionMode: mode,
  authenticator: z
    .string()
    .max(64)
    .nullable()
    .optional()
    .describe(
      'The authenticator to use, with `connectionMode: authenticator`.',
    ),
  connection: settings
    .optional()
    .describe('The `connectionFields` of the source type.'),
  options: settings
    .optional()
    .describe('The `optionFields` of the source type.'),
  users,
  departments,
};
const sourceType = z.string().min(1).max(64);

export const SourceCreateSchema: z.ZodType<SourceInput, SourceInput> =
  z.strictObject({
    ...inputFields,
    sourceType,
  });
export const SourceUpdateSchema: z.ZodType<SourceChange, SourceChange> = z
  .strictObject(inputFields)
  .partial()
  .extend({
    version: z
      .string()
      .max(64)
      .describe('The `version` the source was read with.'),
  });
export interface SourceTestInput {
  readonly sourceType: string;
  readonly connection: SettingValues;
  readonly sourceId?: string;
}
export const SourceTestSchema: z.ZodType<SourceTestInput, SourceTestInput> =
  z.strictObject({
    sourceType,
    connection: settings,
    sourceId: z
      .string()
      .max(32)
      .optional()
      .describe('The saved source whose secrets fill in the empty ones.'),
  });
export interface DefaultsPreviewInput {
  readonly authenticator?: string;
  readonly connection?: SettingValues;
  readonly sourceId?: string;
}
export const DefaultsPreviewInputSchema: z.ZodType<
  DefaultsPreviewInput,
  DefaultsPreviewInput
> = z.strictObject({
  authenticator: z.string().max(64).optional(),
  connection: settings.optional(),
  sourceId: z.string().max(32).optional(),
});

export const SourceParamsSchema: z.ZodObject<{ sourceId: z.ZodString }> =
  z.object({ sourceId: z.string().min(1).max(32) });
export const SourceTypeParamsSchema: z.ZodObject<{ type: z.ZodString }> =
  z.object({ type: sourceType });
export interface SourceListQuery {
  readonly page: number;
  readonly pageSize: number;
  readonly orderBy: SourceOrder;
}
export const SourceListQuerySchema: z.ZodType<
  SourceListQuery,
  { page?: string; pageSize?: string; orderBy?: SourceOrder }
> = z.object({
  page: z.coerce.number<string>().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number<string>().int().min(1).max(100).default(20),
  orderBy: z
    .enum(SOURCE_ORDERS)
    .default('createdAt desc' satisfies SourceOrder)
    .describe('A source that was never synced is last by `lastRunAt`.'),
});
export const ParentDepartmentQuerySchema: z.ZodType<
  { sourceId?: string },
  { sourceId?: string }
> = z.object({
  sourceId: z.string().max(32).optional(),
});

const time = z.string().describe('RFC 3339');

export const SourceSummarySchema: z.ZodType<SourceSummary> = z.object({
  id: z.string(),
  name: z.string(),
  sourceType: z.string(),
  sourceTypeLabel: z.string(),
  connectionMode: mode,
  authenticatorLabel: z.string().nullable(),
  syncUsers: z.boolean(),
  syncDepartments: z.boolean(),
  problems,
  lastRun: z
    .object({
      id: z.string(),
      result: z.enum(RUN_RESULTS),
      startedAt: time,
    })
    .nullable(),
});

export const SourceListMetaSchema: z.ZodType<SourceListMeta> = z.object({
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  writing: z
    .object({
      runId: z.string(),
      sourceId: z.string(),
      sourceName: z.string(),
      overdue: z.boolean(),
    })
    .nullable()
    .describe('The sync that is being written now.'),
  storeWritable: z
    .boolean()
    .describe('Whether the application can save changed settings.'),
  hasSourceTypes: z
    .boolean()
    .describe('Whether an enabled plugin offers a kind of source.'),
});

export const SourceDetailSchema: z.ZodType<SourceDetail> = z.object({
  id: z.string(),
  name: z.string(),
  sourceType: z.string(),
  sourceTypeLabel: z.string(),
  connectionMode: mode,
  authenticator: z.string().nullable(),
  authenticatorLabel: z.string().nullable(),
  connection: settings.describe('A saved secret is `{ "set": true }`.'),
  options: settings.describe('A saved secret is `{ "set": true }`.'),
  users: z.object(users.shape),
  departments: z.object(departments.shape),
  createdAt: time,
  identityLocked: z
    .boolean()
    .describe('Data was written, so the source keeps its directory.'),
  version: z.string(),
  problems,
  ignoredCount: z.number().int(),
});

const field: z.ZodType<SettingFieldView> = z.object({
  path: z.string(),
  type: z.enum(['string', 'number', 'boolean', 'array']),
  label: z.string(),
  description: z.string().optional(),
  required: z.boolean(),
  secret: z.boolean(),
  options: z
    .array(z.object({ value: z.string(), label: z.string() }))
    .optional(),
  placeholder: z.string().optional(),
  onlyFor: z
    .enum(['users', 'departments'])
    .optional()
    .describe('Only asked for while this is synced.'),
});

export const SourceTypeSchema: z.ZodType<SourceTypeView> = z.object({
  type: z.string(),
  label: z.string(),
  connectionFields: z.array(field),
  optionFields: z.array(field),
  identityFields: z.array(z.string()),
  supportsStandalone: z.boolean(),
  supportsAuthenticator: z.boolean(),
  canTest: z.boolean(),
  authenticators: z.array(
    z.object({
      name: z.string(),
      label: z.string(),
      enabled: z.boolean(),
      usedBySourceId: z.string().nullable(),
    }),
  ),
});
export const SourceTypeListMetaSchema: z.ZodType<SourceTypeListMeta> = z.object(
  {
    total: z.number().int(),
    departmentsAvailable: z.boolean(),
  },
);
export const DefaultsPreviewSchema: z.ZodType<DefaultsPreview> = z.object({
  options: settings,
  secretFields: z.array(z.string()),
});
export const ParentDepartmentSchema: z.ZodType<ParentDepartment> = z.object({
  id: z.string(),
  name: z.string(),
  parentId: z.string().nullable(),
  disabledReason: z.literal('syncedBySource').nullable(),
});
export const TotalMetaSchema: z.ZodType<{ total: number }> = z.object({
  total: z.number().int(),
});
