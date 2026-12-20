import { z } from 'zod';

const departmentIds = z
  .array(z.string().trim().min(1).max(64))
  .min(1)
  .max(2000);
export interface Members {
  departmentIds: string[];
  includeDescendants?: boolean;
}
export interface Leaders {
  departmentIds: string[];
}
export interface Superiors {
  level: number;
  type: 'department' | 'direct';
}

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

export function peopleTitle(
  name: 'members' | 'leaders' | 'subjectLeaders' | 'subjectSuperiors',
): { key: string; title: string; titleI18nKey: string; titleI18nNs: string } {
  const titles = {
    members: 'Department members',
    leaders: 'Department leaders',
    subjectLeaders: "Reference person's primary department leaders",
    subjectSuperiors: "Reference person's superiors",
  };
  return {
    key: 'department.' + name,
    title: titles[name],
    titleI18nKey: 'userScopes.' + name,
    titleI18nNs: '@nocobase/app-plugin-department',
  };
}
