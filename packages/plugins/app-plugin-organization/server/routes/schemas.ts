import { z } from 'zod';
import type { AddMembersResult, Department } from '../../shared/index.js';
import type {
  DepartmentView,
  MemberView,
  OrganizationSearch,
  OrganizationUser,
  UserDepartment,
} from '../services/queries.js';

export const departmentId: z.ZodUUID = z
  .uuid()
  .meta({ description: 'Department ID.' });
export const userId: z.ZodString = z
  .string()
  .min(1)
  .max(64)
  .meta({ description: 'User ID.' });
export const departmentName: z.ZodString = z
  .string()
  .trim()
  .min(1)
  .refine(
    (name) => Array.from(name).length <= 100,
    'Use at most 100 characters.',
  )
  .meta({
    description: 'Department name, trimmed to between 1 and 100 characters.',
  });

const departmentShape = {
  id: departmentId,
  name: z.string().meta({ description: 'Department name.' }),
  parentId: departmentId
    .nullable()
    .meta({ description: 'Parent department ID, or null for the root.' }),
  sort: z.number().int().meta({ description: 'Sort order among siblings.' }),
  status: z
    .enum(['active', 'revoked'])
    .meta({ description: 'Department lifecycle state.' }),
};
export const departmentSchema: z.ZodType<Department> = z
  .object(departmentShape)
  .meta({ ref: 'OrganizationDepartment' });
const nickname = z.string().meta({ description: 'The account display name.' });
export const departmentViewSchema: z.ZodType<DepartmentView> = z
  .object({
    ...departmentShape,
    head: z
      .object({ id: userId, nickname })
      .nullable()
      .meta({ description: 'The department head, or null if vacant.' }),
    memberCount: z.number().int().nonnegative().meta({
      description: 'Distinct members directly assigned to this department.',
    }),
  })
  .meta({ ref: 'OrganizationDepartmentView' });

const userShape = {
  id: userId,
  nickname,
  username: z
    .string()
    .nullable()
    .meta({ description: 'Sign-in username, if set.' }),
  email: z.string().meta({ description: 'Account email address.' }),
};
const userSchema: z.ZodType<OrganizationUser> = z
  .object(userShape)
  .meta({ ref: 'OrganizationUser' });
const path = z.array(z.string()).meta({
  description: 'Department names from the root through this department.',
});
const isHead = z.boolean().meta({
  description:
    'Whether the user holds the head position in the selected scope.',
});
const isMain = z.boolean().meta({
  description: 'Whether the primary assignment is in the selected scope.',
});
const memberDepartment = z.object({
  id: departmentId,
  name: departmentShape.name,
  isMain,
});
export const userDepartmentSchema: z.ZodType<UserDepartment> = memberDepartment
  .extend({ path, isHead })
  .meta({ ref: 'OrganizationUserDepartment' });
export const memberSchema: z.ZodType<MemberView> = z
  .object({
    user: userSchema.meta({ description: 'The member account.' }),
    isHead,
    isMain,
    departments: z
      .array(memberDepartment)
      .meta({ description: 'All departments the member belongs to.' }),
  })
  .meta({ ref: 'OrganizationMember' });

export const searchSchema: z.ZodType<OrganizationSearch> = z.object({
  departments: z
    .array(z.object({ id: departmentId, name: departmentShape.name, path }))
    .meta({ description: 'Up to 20 matching departments.' }),
  users: z
    .array(
      z.object({
        ...userShape,
        departments: z
          .array(userDepartmentSchema)
          .meta({ description: 'The user’s departments.' }),
      }),
    )
    .meta({ description: 'Up to 20 matching users.' }),
});
export const addMembersSchema: z.ZodType<AddMembersResult> = z.object({
  added: z
    .array(userId)
    .meta({ description: 'Users added to the department.' }),
  skipped: z
    .array(userId)
    .meta({ description: 'Users already in the department.' }),
});
export const listMeta: z.ZodType<{ total: number }> = z.object({
  total: z
    .number()
    .int()
    .nonnegative()
    .meta({ description: 'Total matching records.' }),
});
export const pageMeta: z.ZodType<{
  total: number;
  page: number;
  pageSize: number;
}> = z.object({
  total: z
    .number()
    .int()
    .nonnegative()
    .meta({ description: 'Total matching records.' }),
  page: z
    .number()
    .int()
    .meta({ description: 'The current page, starting at 1.' }),
  pageSize: z
    .number()
    .int()
    .meta({ description: 'The maximum number of records per page.' }),
});
export const includeRevoked: z.ZodType<boolean> = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => value === 'true')
  .meta({ description: 'Include revoked departments. Defaults to false.' });
export const includeDescendants: z.ZodType<boolean> = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => value === 'true')
  .meta({
    description:
      'Include members from descendant departments. Defaults to false.',
  });
export const searchQuery: z.ZodString = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .meta({ description: 'Search text.' });
export const page: z.ZodType<number> = z.coerce
  .number()
  .int()
  .positive()
  .max(1000000)
  .default(1)
  .meta({ description: 'Page number, starting at 1.' });
export const pageSize: z.ZodType<number> = z.coerce
  .number()
  .int()
  .min(1)
  .max(100)
  .default(20)
  .meta({ description: 'Maximum number of records per page.' });
