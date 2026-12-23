import { z } from 'zod';

import {
  MAX_DEPARTMENT_LEVELS,
  type Leaders,
  type Members,
  type Superiors,
} from './people.js';

const departmentIds = z
  .array(z.string().trim().min(1).max(64))
  .min(1)
  .max(2000);
const from = z.literal('subject');
const up = z.number().int().min(0).max(MAX_DEPARTMENT_LEVELS).default(0);
// Conditions saved with `departmentIds` alone name fixed departments.
const fixed = z.undefined().optional();

export const membersParams: z.ZodType<Members> = z.discriminatedUnion('from', [
  z.strictObject({
    from: fixed,
    departmentIds,
    includeDescendants: z.boolean().optional(),
  }),
  z.strictObject({ from, up, includeDescendants: z.boolean().optional() }),
]);
export const leadersParams: z.ZodType<Leaders> = z.discriminatedUnion('from', [
  z.strictObject({ from: fixed, departmentIds }),
  z.strictObject({
    from,
    up,
    onVacant: z.enum(['ascend', 'stop']).default('ascend'),
  }),
]);

export const subjectLeadersParams: z.ZodType<Record<string, never>> =
  z.strictObject({});
export const superiorsParams: z.ZodType<Superiors> = z.strictObject({
  level: z.number().int().positive(),
  type: z.enum(['department', 'direct']).default('department'),
});
