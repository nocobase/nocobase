import { z } from 'zod';
import {
  CANDIDATE_IDS_LIMIT,
  type DepartmentCandidate,
  type DepartmentCandidatesInput,
  type DepartmentName,
  type DepartmentOption,
  type MyDepartment,
} from '../../directory/pickers.js';

const label = {
  id: z.string().describe('Department identifier.'),
  name: z.string().describe('Department name.'),
  path: z
    .string()
    .describe('Names from the root to this department, separated by slashes.'),
};
export const MyDepartmentSchema: z.ZodType<MyDepartment> = z.object({
  ...label,
  isPrimary: z.boolean().describe('Whether this is your primary department.'),
  isLeader: z.boolean().describe('Whether you lead this department.'),
  jobTitleName: z
    .string()
    .nullable()
    .describe('Your job title in this department, if assigned.'),
});
export const DepartmentOptionSchema: z.ZodType<DepartmentOption> = z.object({
  ...label,
  parentId: z
    .string()
    .nullable()
    .describe('Parent department identifier, or null for roots.'),
  selectable: z
    .boolean()
    .describe('Whether the current source allows this selection.'),
});
export const DepartmentNameSchema: z.ZodType<DepartmentName> = z.object({
  ...label,
  deleted: z.boolean().describe('Whether this department has been deleted.'),
});
export const MyQuery: z.ZodObject<
  Record<never, never>,
  z.core.$strict
> = z.strictObject({});
export const OptionsQuery: z.ZodObject<
  { source: z.ZodDefault<z.ZodString>; search: z.ZodOptional<z.ZodString> },
  z.core.$strict
> = z.strictObject({
  source: z
    .string()
    .min(1)
    .default('any')
    .describe('Registered department source.'),
  search: z.string().max(200).optional().describe('Match a department name.'),
});
export const NamesQuery: z.ZodObject<{ ids: z.ZodString }, z.core.$strict> =
  z.strictObject({
    ids: z
      .string()
      .regex(/^[^,\s]{1,64}(,[^,\s]{1,64}){0,199}$/u)
      .describe('Up to 200 comma-separated department identifiers.'),
  });
export const OptionsMeta: z.ZodObject<{ total: z.ZodNumber }> = z.object({
  total: z
    .number()
    .describe('Number of returned departments including ancestors.'),
});
export const DepartmentCandidateSchema: z.ZodType<DepartmentCandidate> = z
  .object({
    id: z.string().describe('User identifier.'),
    name: z.string().describe('Display name.'),
    username: z
      .string()
      .optional()
      .describe('Username, if the person has one.'),
  })
  .meta({ ref: 'DepartmentCandidate' });
export const CandidatesMeta: z.ZodObject<{
  total: z.ZodNumber;
  page: z.ZodNumber;
  pageSize: z.ZodNumber;
}> = z.object({
  total: z.number().describe('Matching people you may view.'),
  page: z.number().describe('One-based page number.'),
  pageSize: z.number().describe('Rows per page.'),
});
export const CandidatesQuery: z.ZodType<
  DepartmentCandidatesInput,
  {
    departmentId?: string;
    includeDescendants?: 'true' | 'false';
    q?: string;
    ids?: string;
    page?: unknown;
    pageSize?: unknown;
  }
> = z
  .strictObject({
    departmentId: z
      .string()
      .min(1)
      .max(64)
      .optional()
      .describe(
        'Only people in this current department. Leave out for everyone you may view.',
      ),
    includeDescendants: z
      .enum(['true', 'false'])
      .default('true')
      .describe('Include the sub-departments of `departmentId`.'),
    q: z
      .string()
      .trim()
      .max(200)
      .optional()
      .describe('Match a name, username or email.'),
    ids: z
      .string()
      .regex(
        new RegExp(
          `^[^,\\s]{1,64}(,[^,\\s]{1,64}){0,${CANDIDATE_IDS_LIMIT - 1}}$`,
          'u',
        ),
      )
      .optional()
      .describe(
        `Up to ${CANDIDATE_IDS_LIMIT} comma-separated user identifiers, to name a saved selection; people you may not view are left out.`,
      ),
    page: z.coerce
      .number()
      .int()
      .min(1)
      .default(1)
      .describe('One-based page number.'),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(CANDIDATE_IDS_LIMIT)
      .default(20)
      .describe('Rows per page.'),
  })
  .transform(({ includeDescendants, q, ids, ...rest }) => ({
    ...rest,
    includeDescendants: includeDescendants === 'true',
    ...(q ? { q } : {}),
    ...(ids ? { ids: ids.split(',') } : {}),
  }));
