import { z } from 'zod';
import type { AssignmentInput } from '../tokens.js';
interface Page {
  page: number;
  pageSize: number;
  departmentId?: string;
  includeDescendants?: 'true' | 'false';
}
export const MEMBER_ORDERS = ['name', 'name desc'] as const;
export const JOB_TITLE_ORDERS = [
  'name',
  'name desc',
  'activeCount',
  'activeCount desc',
  'departmentCount',
  'departmentCount desc',
] as const;
type Target = 'leave' | { departmentId: string };
interface Requests {
  GetTree: object;
  GetMember: object;
  GetDepartment: object;
  DeleteJobTitle: object;
  SearchDirectory: { q: string; limit: number };
  ListMembers: Page & {
    userId?: string;
    search?: string;
    assignment?: 'assigned' | 'unassigned' | 'all';
    orderBy?: (typeof MEMBER_ORDERS)[number];
  };
  ListPeople: Page & {
    search?: string;
    scope?: 'all' | 'department' | 'unassigned';
  };
  ListJobTitles: Pick<Page, 'page' | 'pageSize'> & {
    search?: string;
    status?: 'enabled' | 'disabled';
    orderBy?: (typeof JOB_TITLE_ORDERS)[number];
  };
  CreateDepartment: { name: string; parentId: string | null };
  UpdateDepartment: {
    name?: string;
    parentId?: string | null;
    leaderIds?: string[];
  };
  RemoveDepartment: {
    members: {
      default?: Target;
      groups: { to: Target; assignmentIds: string[] }[];
      expected: { version: string; count: number };
    };
    records: { mode: 'archive' } | { mode: 'transfer'; departmentId: string };
  };
  AddMembers: {
    members: { userId: string; jobTitleId: string | null; isLeader: boolean }[];
  };
  ReplaceAssignments: {
    assignments: AssignmentInput[];
    extensions?: Record<string, unknown>;
  };
  CreateJobTitle: { name: string };
  UpdateJobTitle: { enabled?: boolean; name?: string };
  SyncPrimaryDepartments: { dryRun?: boolean };
}
export type Operation = keyof Requests;
export type Input<K extends Operation> = Requests[K];
const id = z.string().min(1).max(64).meta({ description: 'Stable record ID.' });
const name = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .meta({ description: 'Department name.' });
const jobTitleName = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .meta({ description: 'Job title name.' });
const departmentId = id.meta({ description: 'Department ID.' });
const userId = id.meta({ description: 'User ID.' });
const jobTitleId = id.meta({ description: 'Job title ID.' });
const target = z.union([z.literal('leave'), z.strictObject({ departmentId })]);
const assignment = z.strictObject({
  departmentId,
  jobTitleId: jobTitleId.nullable(),
  isLeader: z.boolean(),
  isPrimary: z.boolean(),
});
const person = z.object({
  id,
  name: z.string(),
  username: z.string(),
  disabled: z.boolean(),
});
const candidate = person.extend({
  primaryDepartmentPath: z.string().nullable(),
  jobTitleName: z.string().nullable(),
  inDepartment: z.boolean().optional(),
});
const member = z.object({
  user: person,
  assignments: z.array(
    assignment.extend({
      id,
      departmentPath: z.string(),
      jobTitleName: z.string().nullable(),
      jobTitleEnabled: z.boolean().nullable(),
    }),
  ),
});
const department = z.object({
  id,
  name,
  parentId: id.nullable(),
  path: z.string(),
  leaders: z.array(person),
  memberCount: z.number(),
  membersVersion: z.string(),
});
const jobTitle = z.object({ id, name: jobTitleName, enabled: z.boolean() });
const paging = {
  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1)
    .meta({ description: 'One-based page number.' }),
  pageSize: z.coerce
    .number()
    .int()
    .refine((n) => [10, 20, 50].includes(n))
    .default(20)
    .meta({ description: 'Rows per page (10, 20 or 50).' }),
};
const filter = {
  departmentId: departmentId.optional(),
  includeDescendants: z
    .enum(['true', 'false'])
    .optional()
    .meta({ description: 'Include nested departments.' }),
};
const search = z
  .string()
  .max(100)
  .optional()
  .meta({ description: 'Text to match.' });
export const params: Record<string, z.ZodString> = {
  departmentId,
  userId,
  jobTitleId,
};
export const input: { [K in Operation]: z.ZodType<Requests[K]> } = {
  GetTree: z.object({}),
  GetMember: z.object({}),
  GetDepartment: z.object({}),
  SearchDirectory: z.object({
    q: z
      .string()
      .min(1)
      .max(100)
      .meta({ description: 'Search departments, names and usernames.' }),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(50)
      .default(5)
      .meta({ description: 'Maximum items per category.' }),
  }),
  ListMembers: z.object({
    ...paging,
    ...filter,
    userId: userId.optional(),
    search,
    assignment: z
      .enum(['all', 'assigned', 'unassigned'])
      .optional()
      .meta({ description: 'Assignment status.' }),
    orderBy: z.enum(MEMBER_ORDERS).optional().meta({
      description:
        'Sort every match by name, ascending or descending. Omitted, people are listed by primary department path and then name.',
    }),
  }),
  ListPeople: z.object({
    ...paging,
    ...filter,
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(50)
      .default(20)
      .meta({ description: 'Number of candidates.' }),
    search,
    scope: z
      .enum(['all', 'department', 'unassigned'])
      .optional()
      .meta({ description: 'Candidate group.' }),
  }),
  ListJobTitles: z.object({
    ...paging,
    search,
    status: z
      .enum(['enabled', 'disabled'])
      .optional()
      .meta({ description: 'Job title availability.' }),
    orderBy: z.enum(JOB_TITLE_ORDERS).optional().meta({
      description:
        'Sort every match by name, current holders or departments covered, ascending or with ` desc` descending. Omitted, job titles are listed by name.',
    }),
  }),
  CreateDepartment: z.strictObject({ name, parentId: id.nullable() }),
  UpdateDepartment: z.strictObject({
    name: name.optional(),
    parentId: id.nullable().optional(),
    leaderIds: z.array(id).max(50).optional(),
  }),
  RemoveDepartment: z.strictObject({
    members: z.strictObject({
      default: target.optional(),
      groups: z
        .array(
          z.strictObject({ to: target, assignmentIds: z.array(id).min(1) }),
        )
        .max(5000)
        .refine(
          (groups) =>
            groups.reduce((n, g) => n + g.assignmentIds.length, 0) <= 50000,
        ),
      expected: z.strictObject({
        count: z.number().int().min(0),
        version: z.string(),
      }),
    }),
    records: z.discriminatedUnion('mode', [
      z.strictObject({ mode: z.literal('transfer'), departmentId }),
      z.strictObject({ mode: z.literal('archive') }),
    ]),
  }),
  AddMembers: z.strictObject({
    members: z
      .array(
        z.strictObject({
          userId,
          jobTitleId: id.nullable(),
          isLeader: z.boolean(),
        }),
      )
      .min(1)
      .max(500),
  }),
  ReplaceAssignments: z.strictObject({
    assignments: z.array(assignment).max(100),
    extensions: z.record(z.string(), z.unknown()).optional(),
  }),
  CreateJobTitle: z.strictObject({ name: jobTitleName }),
  UpdateJobTitle: z.strictObject({
    name: jobTitleName.optional(),
    enabled: z.boolean().optional(),
  }),
  DeleteJobTitle: z.object({}),
  SyncPrimaryDepartments: z.strictObject({ dryRun: z.boolean().optional() }),
};
export const pageMeta: z.ZodObject = z.object({
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});
export const jobTitleMeta: z.ZodObject = pageMeta.extend({
  counts: z.object({
    all: z.number(),
    enabled: z.number(),
    disabled: z.number(),
  }),
});
const editor = member.extend({ extensions: z.record(z.string(), z.unknown()) });
export const output: Record<Operation, z.ZodType | null> = {
  GetTree: z.object({
    departments: z.array(
      department
        .pick({ id: true, name: true, parentId: true, leaders: true })
        .extend({ sort: z.number(), headcount: z.number() }),
    ),
    totals: z.object({
      all: z.number(),
      assigned: z.number(),
      unassigned: z.number(),
    }),
  }),
  SearchDirectory: z.object({
    departments: z.object({
      items: z.array(department.pick({ id: true, name: true, path: true })),
      total: z.number(),
    }),
    people: z.object({ items: z.array(candidate), total: z.number() }),
  }),
  GetMember: editor,
  GetDepartment: department,
  ListMembers: member,
  ListPeople: candidate,
  ListJobTitles: jobTitle.extend({
    activeCount: z.number(),
    departmentCount: z.number(),
    everUsed: z.boolean(),
  }),
  CreateDepartment: department,
  UpdateDepartment: department,
  RemoveDepartment: null,
  AddMembers: z.object({ added: z.number() }),
  ReplaceAssignments: editor,
  CreateJobTitle: jobTitle,
  UpdateJobTitle: jobTitle,
  DeleteJobTitle: null,
  SyncPrimaryDepartments: z.object({
    updated: z.number(),
    samples: z.array(
      z.object({ userId, from: id.nullable(), to: id.nullable() }),
    ),
  }),
};
