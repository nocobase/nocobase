import { z } from 'zod';
import type {
  DepartmentLabelData,
  DepartmentNameData,
  DepartmentOption,
  DepartmentNamesResult,
  DepartmentOptionsResult,
} from '../../shared/business.js';

export const departmentSourceParams: z.ZodObject<{ source: z.ZodString }> =
  z.object({
    source: z
      .string()
      .regex(/^[a-zA-Z][a-zA-Z0-9._-]{0,99}$/)
      .meta({ description: 'Application-registered department source.' }),
  });
const recordId: z.ZodOptional<z.ZodString> = z
  .string()
  .min(1)
  .max(128)
  .optional()
  .meta({ description: 'Business record for a record-specific source.' });
const id = z.uuid().meta({ description: 'Department ID.' });
export const departmentOptionsQuery: z.ZodObject<
  {
    recordId: typeof recordId;
    q: z.ZodOptional<z.ZodString>;
    page: z.ZodOptional<z.ZodCoercedNumber>;
    pageSize: z.ZodOptional<z.ZodCoercedNumber>;
  },
  z.core.$strict
> = z.strictObject({
  recordId,
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .meta({ description: 'Department name substring.' }),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000000)
    .optional()
    .meta({ description: 'One-based page, default 1.' }),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .meta({ description: 'Page size, default 20.' }),
});
export const departmentNamesBody: z.ZodObject<
  {
    recordId: typeof recordId;
    ids: z.ZodArray<z.ZodUUID>;
  },
  z.core.$strict
> = z.strictObject({
  recordId,
  ids: z
    .array(id)
    .max(500)
    .meta({ description: 'Up to 500 department IDs in display order.' }),
});
const label = {
  id,
  name: z.string().meta({ description: 'Department name.' }),
  path: z.array(z.string()).meta({
    description:
      'Names from the root to this department, ending in its own name. Ancestors outside the source give only their names.',
  }),
};
export const departmentLabelSchema: z.ZodType<DepartmentLabelData> = z.object({
  ...label,
  status: z.enum(['active', 'revoked']).meta({
    description: 'Revoked departments are for historical display only.',
  }),
});
export const departmentNameSchema: z.ZodType<DepartmentNameData> = z.object({
  ...label,
  status: z.enum(['active', 'revoked']).meta({
    description: 'Revoked departments are for historical display only.',
  }),
  selectable: z.boolean().meta({
    description:
      'Whether this source offers the department as a choice; false for a name granted for display only.',
  }),
});
export const departmentOptionSchema: z.ZodType<DepartmentOption> = z.object({
  ...label,
  status: z
    .literal('active')
    .meta({ description: 'Only active departments are selectable.' }),
  parentId: id.nullable().meta({ description: 'Visible parent or null.' }),
  isMember: z
    .boolean()
    .meta({ description: 'The current user has an active assignment here.' }),
  isMain: z.boolean().meta({
    description: 'The current user has their primary assignment here.',
  }),
});
const meta = {
  revision: z
    .string()
    .meta({ description: 'Opaque organization revision for equality checks.' }),
  total: z.number().int().meta({ description: 'Number of visible matches.' }),
};
export const departmentNamesMeta: z.ZodType<DepartmentNamesResult['meta']> =
  z.object(meta);
export const departmentOptionsMeta: z.ZodType<DepartmentOptionsResult['meta']> =
  z.object({
    ...meta,
    page: z.number().int().meta({ description: 'One-based page.' }),
    pageSize: z.number().int().meta({ description: 'Maximum items per page.' }),
  });
