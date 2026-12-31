import { z } from 'zod';
import type {
  DemoConfigurationView,
  DemoDailySchedule,
  DemoChatConfiguration,
} from '../../shared/configuration.js';

const tableName = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-z][a-z0-9_]*$/iu);
export const DailySchedule: z.ZodType<DemoDailySchedule> = z.strictObject({
  enabled: z.boolean(),
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
  timezone: z.string().min(1).max(128),
  language: z.string().min(1).max(16),
});
export const ChatConfiguration: z.ZodType<DemoChatConfiguration> =
  z.strictObject({
    enabled: z.boolean(),
    tools: z.record(
      z.string().min(1).max(128),
      z.enum(['read', 'mock', 'deny']),
    ),
  });
type RevisionedInput<Value extends z.ZodType> = z.ZodObject<{
  expectedRevision: z.ZodNumber;
  value: Value;
}>;

export const ConfigurationInput: {
  readonly collections: RevisionedInput<z.ZodArray<z.ZodString>>;
  readonly chat: RevisionedInput<typeof ChatConfiguration>;
  readonly mocks: RevisionedInput<z.ZodRecord<z.ZodString, z.ZodBoolean>>;
} = {
  collections: z.strictObject({
    expectedRevision: z.number().int().nonnegative(),
    value: z.array(tableName).max(100),
  }),
  chat: z.strictObject({
    expectedRevision: z.number().int().nonnegative(),
    value: ChatConfiguration,
  }),
  mocks: z.strictObject({
    expectedRevision: z.number().int().nonnegative(),
    value: z.record(z.string().max(128), z.boolean()),
  }),
};
export const ConfigurationView: z.ZodType<DemoConfigurationView> = z
  .object({
    canManage: z.boolean().optional(),
    busy: z.boolean(),
    revision: z.number(),
    collections: z.array(tableName),
    mocks: z.record(z.string(), z.boolean()),
    schedule: DailySchedule.nullable(),
    chat: ChatConfiguration,
    enabled: z.boolean(),
    fixedCollections: z.array(z.string()),
    adapters: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        kind: z.enum(['model', 'tool', 'runner']),
        scope: z.string(),
        defaultEnabled: z.boolean().optional(),
      }),
    ),
    nextRun: z.string().nullable(),
  })
  .meta({ ref: 'DemoModeConfiguration' });
