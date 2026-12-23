import { z } from 'zod';

import type { Leaders, Members, Superiors } from './people.js';

const departmentIds = z
  .array(z.string().trim().min(1).max(64))
  .min(1)
  .max(2000);

export const membersParams: z.ZodType<Members> = z.strictObject({
  departmentIds,
  includeDescendants: z.boolean().optional(),
});
export const leadersParams: z.ZodType<Leaders> = z.strictObject({
  departmentIds,
});
export const subjectLeadersParams: z.ZodType<Record<string, never>> =
  z.strictObject({});
export const superiorsParams: z.ZodType<Superiors> = z.strictObject({
  level: z.number().int().positive(),
  type: z.enum(['department', 'direct']).default('department'),
});
