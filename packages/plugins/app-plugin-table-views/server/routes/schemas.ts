import { z } from 'zod';

import {
  MAX_COLUMN_WIDTH,
  MAX_FROZEN_COLUMNS,
  MAX_VIEW_CONFIG_LENGTH,
  MAX_VIEW_FILTERS,
  MAX_VIEW_SORTS,
  MIN_COLUMN_WIDTH,
  TABLE_VIEW_DENSITIES,
  TABLE_VIEW_PAGE_SIZES,
  type TableView,
  type TableViewConfig,
  type TableViewSettings,
} from '../../shared/table-views.js';
import { ViewFilterSchema } from '../query.js';

export const ConfigSchema: z.ZodType<TableViewConfig> = z
  .strictObject({
    version: z.literal(1),
    columns: z
      .array(
        z.strictObject({
          id: z.string().min(1).max(100),
          visible: z.boolean(),
          label: z.string().trim().min(1).max(100).optional(),
          width: z
            .number()
            .int()
            .min(MIN_COLUMN_WIDTH)
            .max(MAX_COLUMN_WIDTH)
            .optional(),
        }),
      )
      .max(100),
    freezeFirst: z.boolean(),
    freezeCount: z.number().int().min(0).max(MAX_FROZEN_COLUMNS).optional(),
    sort: z
      .array(
        z.strictObject({ id: z.string().min(1).max(100), desc: z.boolean() }),
      )
      .max(MAX_VIEW_SORTS),
    filters: z.array(ViewFilterSchema).max(MAX_VIEW_FILTERS),
    density: z.enum(TABLE_VIEW_DENSITIES),
    pageSize: z
      .number()
      .int()
      .refine((size) =>
        (TABLE_VIEW_PAGE_SIZES as readonly number[]).includes(size),
      ),
  })
  .refine((config) => JSON.stringify(config).length <= MAX_VIEW_CONFIG_LENGTH, {
    message: 'The view configuration is too large.',
  })
  .meta({ ref: 'TableViewConfig' });

export const ViewSchema: z.ZodType<TableView> = z
  .object({
    id: z.string(),
    tableKey: z.string(),
    scope: z.enum(['personal', 'default']),
    ownerId: z.string().meta({
      description:
        'The person whose settings these are; `*` for the everyone default.',
    }),
    config: ConfigSchema,
    updatedAt: z.string(),
  })
  .meta({ ref: 'TableView' });

export const SettingsSchema: z.ZodType<TableViewSettings> = z
  .object({
    personal: ViewSchema.nullable().meta({
      description:
        "The requester's own table settings, or null when the table's default applies.",
    }),
    tableDefault: ViewSchema.nullable().meta({
      description:
        "The setting made everyone's default, or null when the table's own default applies.",
    }),
    canCustomize: z.boolean(),
    canPublish: z.boolean(),
  })
  .meta({ ref: 'TableViewSettings' });

export const TableKey: z.ZodString = z.string().min(1).max(128);
export const TableQuery: z.ZodObject<{ table: z.ZodString }> = z.object({
  table: TableKey,
});
export const Header: z.ZodObject<{ 'idempotency-key': z.ZodString }> = z.object(
  { 'idempotency-key': z.string() },
);
export const SettingsInput: z.ZodObject<{
  table: z.ZodString;
  config: typeof ConfigSchema;
}> = z.strictObject({
  table: TableKey,
  config: ConfigSchema,
});
