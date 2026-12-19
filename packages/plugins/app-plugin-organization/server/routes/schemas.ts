import { z } from 'zod';
import type {
  AddMembersResult,
  Department,
  TransferMembersResult,
} from '../../shared/index.js';
import type {
  AllMemberCounts,
  DepartmentMemberPageMeta,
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
      description:
        'Distinct members directly assigned to this department, excluding deleted accounts.',
    }),
    totalMemberCount: z.number().int().nonnegative().meta({
      description:
        'Distinct members of this department and its active sub-departments, each counted once and excluding deleted accounts.',
    }),
    hasAssignments: z.boolean().meta({
      description:
        'Whether the department still has active assignments, including those left by deleted accounts; it cannot be deleted while true.',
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
    departments: z.array(userDepartmentSchema).meta({
      description:
        'All departments the member belongs to, primary first, with their paths and whether the member heads them.',
    }),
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
export const includePeopleTotal: z.ZodType<boolean> = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => value === 'true')
  .meta({
    description:
      'Also return `meta.peopleTotal`, the number of all people. Defaults to false.',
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

const count = z.number().int().nonnegative();
const departmentMemberMetaShape = z.object({
  total: count.meta({ description: 'Total matching records.' }),
  page: z
    .number()
    .int()
    .meta({ description: 'The current page, starting at 1.' }),
  pageSize: z
    .number()
    .int()
    .meta({ description: 'The maximum number of records per page.' }),
  counts: z
    .object({
      withDescendants: count.meta({
        description: 'Members of the department and its sub-departments.',
      }),
      own: count.meta({ description: 'Members of the department itself.' }),
    })
    .meta({
      description:
        'Counts for both scopes, independent of `includeDescendants`.',
    }),
});
/** A department's members in a version or a plan draft: no number read from the current roster. */
export const departmentMemberMeta: z.ZodType<
  Omit<DepartmentMemberPageMeta, 'peopleTotal'>
> = departmentMemberMetaShape;
/** A live department's members, which can also report the number of all people. */
export const liveDepartmentMemberMeta: z.ZodType<DepartmentMemberPageMeta> =
  departmentMemberMetaShape.extend({
    peopleTotal: count.optional().meta({
      description:
        'Person accounts with or without a department, unaffected by `q`; only with `includePeopleTotal=true`.',
    }),
  });
export const allMemberMeta: z.ZodType<{
  total: number;
  page: number;
  pageSize: number;
  counts: AllMemberCounts;
}> = z.object({
  total: count.meta({ description: 'Total matching records.' }),
  page: z
    .number()
    .int()
    .meta({ description: 'The current page, starting at 1.' }),
  pageSize: z
    .number()
    .int()
    .meta({ description: 'The maximum number of records per page.' }),
  counts: z
    .object({
      all: count.meta({ description: 'All current person accounts.' }),
      unassigned: count.meta({
        description: 'Current person accounts without any department.',
      }),
    })
    .meta({
      description: 'Counts for both tabs, independent of `unassigned`.',
    }),
});

const sentences = (description: string) =>
  z.array(z.string()).meta({ description });

export interface UserDepartmentsChange {
  changes: string[];
  warnings: string[];
  departments: UserDepartment[];
}
export const userDepartmentsChangeSchema: z.ZodType<UserDepartmentsChange> =
  z.object({
    changes: sentences(
      'One sentence per change: joined, left, new primary department, became or stopped being head.',
    ),
    warnings: sentences(
      'One sentence per warning: a previous head becoming a regular member, a department left without a head, or the person left without departments.',
    ),
    departments: z.array(userDepartmentSchema).meta({
      description: 'The person’s departments after the change.',
    }),
  });

export interface TransferMembersChange extends TransferMembersResult {
  changes: string[];
  warnings: string[];
}
export const transferMembersSchema: z.ZodType<TransferMembersChange> = z.object(
  {
    done: z.array(userId).meta({
      description: 'Users whose primary department moved to the target.',
    }),
    skipped: z.array(userId).meta({
      description: 'Users whose primary department already was the target.',
    }),
    changes: sentences('One sentence per person, including skipped people.'),
    warnings: sentences('One sentence per department left without a head.'),
  },
);
