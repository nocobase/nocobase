import { z } from 'zod';

import type { UserScopeText } from '../../shared/user-scope.js';

import {
  MAX_USER_PREFERENCES,
  type UserPreferences,
} from '../preferences/service.js';
import type { UserInvitationResult } from '../tokens.js';

const nonEmpty = z.string().trim().min(1);

/** The path parameters of a route on one user, `/users/:userId`. */
export const UserParams: z.ZodObject<{ userId: z.ZodString }, z.core.$strip> =
  z.object({ userId: z.string().min(1).describe('The user identifier.') });

/** The path parameters of `/users/:userId/roleScopes/:scope`. */
export const UserRoleScopeParams: z.ZodObject<
  { userId: z.ZodString; scope: z.ZodString },
  z.core.$strip
> = z.object({
  userId: z.string().min(1).describe('The user identifier.'),
  scope: z.string().min(1).describe('The role scope identifier.'),
});

/** The query of the user list: paging, sorting by name, email or creation time, a search over name, username and email, status and role filters. */
export const ListUsersQuery: z.ZodObject<
  {
    page: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    sort: z.ZodOptional<
      z.ZodEnum<{ name: 'name'; email: 'email'; createdAt: 'createdAt' }>
    >;
    order: z.ZodOptional<z.ZodEnum<{ asc: 'asc'; desc: 'desc' }>>;
    q: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<
      z.ZodEnum<{ enabled: 'enabled'; disabled: 'disabled' }>
    >;
    roleScope: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  page: z.coerce
    .number()
    .int()
    .positive()
    .optional()
    .describe('The page number, starting at 1.'),
  pageSize: z.coerce
    .number()
    .int()
    .positive()
    .optional()
    .describe('The maximum number of records to return.'),
  sort: z
    .enum(['name', 'email', 'createdAt'])
    .optional()
    .describe('The field to sort by; newest first when omitted.'),
  order: z.enum(['asc', 'desc']).optional().describe('The sort direction.'),
  q: z.string().optional().describe('Text to search for.'),
  status: z
    .enum(['enabled', 'disabled'])
    .optional()
    .describe('The status to set or filter by.'),
  roleScope: z.string().min(1).optional().describe('Filter by role scope.'),
  role: z.string().min(1).optional().describe('Filter by role key.'),
});

/** One scope's roles: a single role, or a list that may be empty to clear an optional multi-role scope. */
export const UserRoleValueInput: z.ZodUnion<
  readonly [z.ZodString, z.ZodArray<z.ZodString>]
> = z.union([z.string().min(1), z.array(z.string().min(1))]);

/** The body of a user creation. A strict object: extend it with `.extend({ ... })` to accept a field of your own. */
export const CreateUserInput: z.ZodObject<
  {
    name: z.ZodString;
    username: z.ZodOptional<z.ZodString>;
    email: z.ZodString;
    password: z.ZodString;
    roleScopes: z.ZodOptional<
      z.ZodRecord<
        z.ZodString,
        z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>
      >
    >;
  },
  z.core.$strict
> = z.strictObject({
  name: nonEmpty.describe('The name to display.'),
  username: nonEmpty.optional().describe('The username used to sign in.'),
  email: nonEmpty.describe('The user’s email address.'),
  password: nonEmpty.describe('The password to set.'),
  roleScopes: z
    .record(z.string().min(1), UserRoleValueInput)
    .optional()
    .describe('Role assignments grouped by scope.'),
});

/**
 * The body of a user update; every field is optional. A strict object: extend it with `.extend({ ... })` to accept a
 * field of your own.
 */
export const UpdateUserInput: z.ZodObject<
  {
    roleScopes: z.ZodOptional<
      z.ZodRecord<
        z.ZodString,
        z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>
      >
    >;
    name: z.ZodOptional<z.ZodString>;
    username: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    email: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  roleScopes: z
    .record(z.string().min(1), UserRoleValueInput)
    .optional()
    .describe(
      'Role scopes to replace atomically with the profile. Omitted scopes remain unchanged.',
    ),
  name: nonEmpty.optional().describe('The name to display.'),
  username: nonEmpty
    .nullable()
    .optional()
    .describe('The username used to sign in.'),
  email: nonEmpty.optional().describe('The user’s email address.'),
});

/** The query of a user deletion, which must confirm it with `confirm=true`. */
export const DeleteUserQuery: z.ZodObject<
  { confirm: z.ZodLiteral<'true'> },
  z.core.$strip
> = z.object({
  confirm: z.literal('true', {
    error: 'Confirm user deletion with confirm=true.',
  }),
});

/** The body that replaces a user's roles in one role scope. */
export const ReplaceUserRoleScopeInput: z.ZodObject<
  { value: z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]> },
  z.core.$strict
> = z.strictObject({
  value: UserRoleValueInput.describe('The value to store.'),
});

/** The body of a password reset. */
export const ResetUserPasswordInput: z.ZodObject<
  { password: z.ZodString },
  z.core.$strict
> = z.strictObject({
  password: nonEmpty.describe('The password to set.'),
});

export type CreateUserInput = z.infer<typeof CreateUserInput>;
export type UpdateUserInput = z.infer<typeof UpdateUserInput>;

/**
 * The `Idempotency-Key` header of a user change, documented: with operation receipts, a retry reuses the key and the
 * input of the first attempt and is answered its result.
 */
export const IdempotencyKeyHeader: z.ZodObject<
  { 'idempotency-key': z.ZodOptional<z.ZodString> },
  z.core.$strip
> = z.object({
  'idempotency-key': z
    .string()
    .optional()
    .describe(
      'Required in strict operation receipt mode; reuse the original key and input for retry.',
    ),
});

/** The same `Idempotency-Key` header as `IdempotencyKeyHeader`, without a description in the API document. */
export const BareIdempotencyKeyHeader: z.ZodObject<
  { 'idempotency-key': z.ZodOptional<z.ZodString> },
  z.core.$strip
> = z.object({ 'idempotency-key': z.string().optional() });

export const InvitationParams: z.ZodObject<
  { invitationId: z.ZodString },
  z.core.$strip
> = z.object({
  invitationId: z.string().min(1).describe('The invitation identifier.'),
});

const InvitationLocaleInput = z.string().trim().min(1).max(35);

export const InviteUsersInput: z.ZodObject<
  {
    emails: z.ZodArray<z.ZodString>;
    roleScopes: z.ZodOptional<
      z.ZodRecord<
        z.ZodString,
        z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>
      >
    >;
    locale: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  emails: z.array(nonEmpty).min(1).describe('The email addresses to invite.'),
  roleScopes: z
    .record(z.string().min(1), UserRoleValueInput)
    .optional()
    .describe('Role assignments grouped by scope.'),
  locale: InvitationLocaleInput.optional().describe(
    "The language of the invitation email and accept page, one of the application's languages. Defaults to the caller's interface language, then the application's default language.",
  ),
});

/** The token travels in the body so request logs never record it. */
export const InvitationTokenInput: z.ZodObject<
  { token: z.ZodString },
  z.core.$strict
> = z.strictObject({ token: nonEmpty.describe('The personal access token.') });

export const AcceptInvitationInput: z.ZodObject<
  {
    token: z.ZodString;
    name: z.ZodString;
    username: z.ZodOptional<z.ZodString>;
    password: z.ZodString;
    locale: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  token: nonEmpty.describe('The personal access token.'),
  name: nonEmpty.describe('The name to display.'),
  username: nonEmpty
    .optional()
    .describe(
      'Optional username used to sign in. Ignored for existing accounts.',
    ),
  // Existing accounts authenticate through their session; account creation still validates password strength.
  password: z.string().describe('The password to set.'),
  locale: InvitationLocaleInput.optional().describe(
    "The language the page was showing, kept as a new account's language. Unsupported or missing values use the invitation's language. Ignored for existing accounts.",
  ),
});

export const PreferenceParams: z.ZodObject<
  { key: z.ZodString },
  z.core.$strip
> = z.object({ key: z.string().min(1).describe('The preference key.') });

/**
 * Several preferences by key. Keys and values are application-defined JSON, so they cannot be described here; the
 * preferences service checks each key and the encoded size of each value.
 */
export const PreferencesInput: z.ZodRecord<z.ZodString, z.ZodUnknown> = z
  .record(z.string(), z.unknown())
  .refine((values) => Object.keys(values).length <= MAX_USER_PREFERENCES, {
    message: `At most ${MAX_USER_PREFERENCES} preferences are allowed.`,
  });

/** One preference's value: application-defined JSON, checked by the preferences service. */
export const PreferenceInput: z.ZodObject<
  { value: z.ZodUnknown; expectedUserId: z.ZodOptional<z.ZodString> },
  z.core.$strict
> = z
  .strictObject({
    value: z.unknown().describe('The value to store.'),
    expectedUserId: z
      .string()
      .min(1)
      .optional()
      .describe(
        'Refuse the write if the authenticated user changed before it reached the server.',
      ),
  })
  .refine((input) => 'value' in input, {
    message: 'A preference is { value }.',
    path: ['value'],
  });

// Response schemas. They describe what the routes send in the API document at `/api/swagger/docs`; nothing validates a
// response against them.

/** An RFC 3339 timestamp, documented by its format alone rather than by the long pattern `z.iso.datetime()` emits. */
const dateTime = (): z.ZodString => z.string().meta({ format: 'date-time' });
const invitationLocale = (): z.ZodNullable<z.ZodString> =>
  z.string().nullable().meta({
    description:
      'The language of the email and accept page; `null` for invitations created before it was kept.',
  });

const roleValue = z.union([z.string(), z.array(z.string())]).meta({
  description:
    'A single role for a `single` scope, or a list of roles for a `multiple` scope. An empty string or list means unassigned.',
});

/**
 * Object schemas keep their `z.ZodObject` type, so a replaced (ejected) route documents a field of its own with
 * `.extend({ ... })`, which is a new, unnamed schema.
 *
 * A user as the user-management routes return it, documented as `UsersUser`. An object schema: a route that returns a
 * field of its own documents it with `ManagedUserSchema.extend({ ... })`, which is a new, unnamed schema.
 */
export const ManagedUserSchema: z.ZodObject<
  {
    id: z.ZodString;
    name: z.ZodString;
    username: z.ZodOptional<z.ZodString>;
    email: z.ZodString;
    emailVerified: z.ZodBoolean;
    disabledAt: z.ZodNullable<z.ZodString>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    roleScopes: z.ZodRecord<
      z.ZodString,
      z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>
    >;
  },
  z.core.$strip
> = z
  .object({
    id: z.string(),
    name: z.string(),
    username: z.string().optional(),
    email: z.string(),
    emailVerified: z.boolean(),
    disabledAt: dateTime().nullable().meta({
      description: 'When the account was disabled; `null` while it is enabled.',
    }),
    createdAt: dateTime(),
    updatedAt: dateTime(),
    roleScopes: z.record(z.string(), roleValue).meta({
      description:
        'The roles the user holds in each registered role scope, keyed by scope key.',
    }),
  })
  .meta({ ref: 'UsersUser' });

/** The `meta` of a page of users. */
export const UsersPageMeta: z.ZodObject<
  { page: z.ZodNumber; pageSize: z.ZodNumber; total: z.ZodNumber },
  z.core.$strip
> = z
  .object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z
      .number()
      .int()
      .meta({ description: 'The number of users matching the filters.' }),
  })
  .meta({ ref: 'UsersPageMeta' });

const RoleOptionSchema: z.ZodObject<
  {
    value: z.ZodString;
    label: z.ZodString;
    labelI18nKey: z.ZodOptional<z.ZodString>;
    labelI18nNs: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    assignable: z.ZodOptional<z.ZodBoolean>;
    removable: z.ZodOptional<z.ZodBoolean>;
  },
  z.core.$strip
> = z.object({
  value: z.string(),
  label: z.string(),
  labelI18nKey: z.string().optional(),
  labelI18nNs: z.string().optional(),
  description: z.string().optional(),
  assignable: z.boolean().optional().meta({
    description:
      'Defaults to true; false for a role this scope shows but does not let an administrator add.',
  }),
  removable: z.boolean().optional().meta({
    description:
      'Defaults to true; false for a protected assignment this scope does not let an administrator revoke.',
  }),
});

/** The role scopes and roles a user can be assigned, as the user form offers them. */
export const UserManagementOptionsSchema: z.ZodObject<
  {
    roleScopes: z.ZodArray<
      z.ZodObject<
        {
          key: z.ZodString;
          label: z.ZodString;
          labelI18nKey: z.ZodOptional<z.ZodString>;
          labelI18nNs: z.ZodOptional<z.ZodString>;
          selection: z.ZodEnum<{ single: 'single'; multiple: 'multiple' }>;
          requiredOnCreate: z.ZodBoolean;
          defaultValue: z.ZodOptional<
            z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>
          >;
          hasAuthenticatedDefaultAccess: z.ZodBoolean;
          options: z.ZodArray<typeof RoleOptionSchema>;
        },
        z.core.$strip
      >
    >;
    deletionEnabled: z.ZodBoolean;
    passwordPolicy: z.ZodOptional<
      z.ZodObject<
        { minLength: z.ZodNumber; maxLength: z.ZodNumber },
        z.core.$strip
      >
    >;
  },
  z.core.$strip
> = z
  .object({
    roleScopes: z.array(
      z.object({
        key: z.string().meta({
          description:
            'The scope key used in `roleScopes` and in `/api/users/{userId}/roleScopes/{scope}`.',
        }),
        label: z.string(),
        labelI18nKey: z.string().optional(),
        labelI18nNs: z.string().optional(),
        selection: z.enum(['single', 'multiple']),
        requiredOnCreate: z.boolean(),
        defaultValue: z.union([z.string(), z.array(z.string())]).optional(),
        hasAuthenticatedDefaultAccess: z.boolean().meta({
          description:
            'Whether permissions granted to every signed-in user apply alongside the roles this scope shows.',
        }),
        options: z.array(RoleOptionSchema),
      }),
    ),
    deletionEnabled: z.boolean().meta({
      description:
        'Whether the application configured user deletion; without it `DELETE /api/users/{userId}` answers `USER_DELETION_NOT_CONFIGURED`.',
    }),
    passwordPolicy: z
      .object({ minLength: z.number().int(), maxLength: z.number().int() })
      .optional()
      .meta({
        description:
          'The password lengths the application accepts, for a password field to state them.',
      }),
  })
  .meta({ ref: 'UsersManagementOptions' });

export const UserInvitationSchema: z.ZodObject<
  {
    id: z.ZodString;
    email: z.ZodString;
    status: z.ZodEnum<{
      pending: 'pending';
      accepted: 'accepted';
      revoked: 'revoked';
      expired: 'expired';
    }>;
    invitedBy: z.ZodObject<
      { id: z.ZodString; name: z.ZodString },
      z.core.$strip
    >;
    roleScopes: z.ZodRecord<
      z.ZodString,
      z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>
    >;
    data: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    summary: z.ZodArray<z.ZodString>;
    expiresAt: z.ZodString;
    sentAt: z.ZodNullable<z.ZodString>;
    locale: z.ZodNullable<z.ZodString>;
    createdAt: z.ZodString;
  },
  z.core.$strip
> = z
  .object({
    id: z.string(),
    email: z.string(),
    status: z.enum(['pending', 'accepted', 'revoked', 'expired']).meta({
      description: '`expired` is derived from `expiresAt`.',
    }),
    invitedBy: z.object({ id: z.string(), name: z.string() }),
    roleScopes: z.record(z.string(), roleValue).meta({
      description:
        'The roles the account gets when it is created on acceptance.',
    }),
    data: z.record(z.string(), z.unknown()).meta({
      description:
        'Empty or `{ redacted: true }` when the invitation carries private plugin data.',
    }),
    summary: z.array(z.string()).meta({
      description:
        'Shown to the invitee, for example the names of the projects they join.',
    }),
    expiresAt: dateTime(),
    sentAt: dateTime().nullable().meta({
      description: 'The last successful send; `null` when sending failed.',
    }),
    locale: invitationLocale(),
    createdAt: dateTime(),
  })
  .meta({ ref: 'UsersInvitation' });

export const ResendInvitationQuery: z.ZodObject<
  {
    sendEmail: z.ZodOptional<z.ZodEnum<{ true: 'true'; false: 'false' }>>;
  },
  z.core.$strip
> = z.object({
  sendEmail: z.enum(['true', 'false']).optional().meta({
    description:
      'Defaults to true. Set false to generate a new link without sending email. The previous link stops working.',
  }),
});

export const UserInvitationResultSchema: z.ZodType<UserInvitationResult> = z
  .discriminatedUnion('outcome', [
    z.object({
      email: z.string(),
      outcome: z.literal('invited'),
      invitationId: z.string(),
      emailSent: z.boolean(),
      inviteUrl: z.string().optional().meta({
        description:
          'Shareable invitation link, returned regardless of email delivery. Resends require the original inviter and empty plugin data.',
      }),
    }),
    z.object({
      email: z.string(),
      outcome: z.literal('existingUser').meta({
        description: 'The address already has an account; nothing was sent.',
      }),
      userId: z.string(),
    }),
  ])
  .meta({ ref: 'UsersInvitationResult' });

export const PublicUserInvitationSchema: z.ZodObject<
  {
    email: z.ZodString;
    inviterName: z.ZodString;
    summary: z.ZodArray<z.ZodString>;
    expiresAt: z.ZodString;
    locale: z.ZodNullable<z.ZodString>;
    passwordPolicy: z.ZodOptional<
      z.ZodObject<
        { minLength: z.ZodNumber; maxLength: z.ZodNumber },
        z.core.$strip
      >
    >;
  },
  z.core.$strip
> = z.object({
  email: z.string(),
  inviterName: z.string(),
  summary: z.array(z.string()),
  expiresAt: dateTime(),
  locale: invitationLocale(),
  passwordPolicy: z
    .object({ minLength: z.number().int(), maxLength: z.number().int() })
    .optional()
    .meta({
      description:
        'The password lengths a new account accepts, for the sign-up form to check and state them.',
    }),
});

export const AcceptedInvitationSchema: z.ZodObject<
  { email: z.ZodString; existingAccount: z.ZodBoolean },
  z.core.$strip
> = z.object({
  email: z.string(),
  existingAccount: z.boolean().meta({
    description:
      'The address had an account already: the signed-in invited account accepted it; no password was changed.',
  }),
});

export const UserPreferencesSchema: z.ZodType<UserPreferences> = z
  .record(z.string(), z.json())
  .meta({
    ref: 'UsersPreferences',
    description:
      "The signed-in person's preferences by key; each value is application-defined JSON.",
  });

export const UserPreferenceSchema: z.ZodObject<
  { value: z.ZodJSONSchema },
  z.core.$strip
> = z.object({
  value: z.json().meta({ description: 'Application-defined JSON.' }),
});

/** Pending and expired invitations are a bounded list, so it is not paged. */
export const InvitationsMeta: z.ZodObject<
  { total: z.ZodNumber },
  z.core.$strip
> = z.object({
  total: z.number().int(),
});

export interface UserScopeUserView {
  readonly id: string;
  readonly name: string;
  readonly username?: string;
  readonly email: string;
}

export const UserScopeUserSchema: z.ZodObject<
  {
    id: z.ZodString;
    name: z.ZodString;
    username: z.ZodOptional<z.ZodString>;
    email: z.ZodString;
  },
  z.core.$strip
> = z
  .object({
    id: z.string(),
    name: z.string(),
    username: z.string().optional(),
    email: z.string(),
  })
  .meta({ ref: 'UsersScopeUser' });

export interface ResolveUserScopeBody {
  readonly conditions: readonly { type: string; params?: unknown }[];
  readonly previewSize?: number;
  readonly subjectId?: string;
}

export const ResolveUserScopeInput: z.ZodObject<
  {
    conditions: z.ZodArray<
      z.ZodObject<
        { type: z.ZodString; params: z.ZodOptional<z.ZodUnknown> },
        z.core.$strict
      >
    >;
    previewSize: z.ZodOptional<z.ZodNumber>;
    subjectId: z.ZodOptional<z.ZodString>;
  },
  z.core.$strict
> = z.strictObject({
  conditions: z
    .array(
      z.strictObject({
        type: z.string().min(1).meta({
          description:
            'A registered condition type, such as `users`, `role` or one another plugin registers.',
        }),
        params: z.unknown().optional().meta({
          description:
            "The type's parameters, such as `{ userIds }` for `users` and `{ scope, roles, multiple? }` for `role`, where `roles` holds one role unless `multiple` is true.",
        }),
      }),
    )
    .max(50)
    .meta({
      description: 'The conditions, in the order the result follows.',
    }),
  previewSize: z.number().int().min(0).max(100).optional().meta({
    description:
      'How many of the resolved people to return with their names, from the start; 20 by default.',
  }),
  subjectId: z.string().min(1).optional().meta({
    description:
      'The person to resolve for, such as whoever would start the approval, for conditions relative to a person; the signed-in user by default.',
  }),
});

export interface UserScopeTraceView {
  /** The position of the condition the trace belongs to. */
  readonly condition: number;
  readonly steps: readonly {
    readonly label: UserScopeText;
    readonly note?: UserScopeText;
    readonly users?: readonly { readonly id: string; readonly name: string }[];
  }[];
  readonly total: number;
  readonly users: readonly { readonly id: string; readonly name: string }[];
  readonly withheld?: boolean;
}

export interface ResolvedUserScopeView {
  readonly userIds: readonly string[];
  readonly total: number;
  readonly users: readonly UserScopeUserView[];
  readonly subject: { readonly id: string; readonly name: string } | null;
  readonly traces: readonly UserScopeTraceView[];
}

const UserScopeTextSchema: z.ZodType<UserScopeText> = z
  .object({
    text: z.string().meta({ description: 'The readable English text.' }),
    i18nKey: z.string().optional(),
    i18nNs: z.string().optional(),
    values: z
      .record(z.string(), z.union([z.string(), z.number()]))
      .optional()
      .meta({ description: 'What fills the placeholders of the text.' }),
  })
  .meta({ ref: 'UsersScopeText' });

const UserScopeTracePerson = z.object({ id: z.string(), name: z.string() });

export const UserScopeTraceSchema: z.ZodType<UserScopeTraceView> = z
  .object({
    condition: z.number().int().meta({
      description: 'The position of the condition the trace belongs to.',
    }),
    steps: z
      .array(
        z.object({
          label: UserScopeTextSchema,
          note: UserScopeTextSchema.optional(),
          users: z.array(UserScopeTracePerson).optional(),
        }),
      )
      .meta({
        description:
          'How the condition got from the person it was resolved for to its people, in order.',
      }),
    total: z.number().int(),
    users: z.array(UserScopeTracePerson).meta({
      description: 'The first `previewSize` people of the condition.',
    }),
    withheld: z.boolean().optional().meta({
      description:
        'The signed-in user may not view everyone and can view nobody this condition names, so its steps are left out: they could tell that someone hidden exists.',
    }),
  })
  .meta({ ref: 'UsersScopeTrace' });

export const ResolvedUserScopeSchema: z.ZodObject<
  {
    userIds: z.ZodArray<z.ZodString>;
    total: z.ZodNumber;
    users: z.ZodArray<typeof UserScopeUserSchema>;
    subject: z.ZodNullable<
      z.ZodObject<{ id: z.ZodString; name: z.ZodString }, z.core.$strip>
    >;
    traces: z.ZodArray<z.ZodType<UserScopeTraceView>>;
  },
  z.core.$strip
> = z
  .object({
    userIds: z.array(z.string()).meta({
      description:
        'Every enabled person the conditions name, without duplicates, in the order each first appears.',
    }),
    total: z.number().int(),
    users: z.array(UserScopeUserSchema).meta({
      description: 'The first `previewSize` people of `userIds`, with names.',
    }),
    subject: UserScopeTracePerson.nullable().meta({
      description:
        'The person the scope was resolved for, when the signed-in user may view them.',
    }),
    traces: z.array(UserScopeTraceSchema).meta({
      description:
        'How the conditions that work their people out in steps, such as a department leader, found them.',
    }),
  })
  .meta({ ref: 'UsersResolvedScope' });

export interface UserScopeTypeView {
  readonly key: string;
  readonly title: string;
  readonly titleI18nKey?: string;
  readonly titleI18nNs?: string;
}

export const UserScopeTypeSchema: z.ZodObject<
  {
    key: z.ZodString;
    title: z.ZodString;
    titleI18nKey: z.ZodOptional<z.ZodString>;
    titleI18nNs: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z
  .object({
    key: z.string(),
    title: z.string(),
    titleI18nKey: z.string().optional(),
    titleI18nNs: z.string().optional(),
  })
  .meta({ ref: 'UsersScopeType' });

export const UserScopeTypesMeta: z.ZodObject<
  { total: z.ZodNumber },
  z.core.$strip
> = z.object({
  total: z.number().int(),
});

export interface ListUserScopeCandidatesParams {
  readonly page?: number;
  readonly pageSize?: number;
  readonly q?: string;
  readonly ids?: string;
}

export const ListUserScopeCandidatesQuery: z.ZodObject<
  {
    page: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    q: z.ZodOptional<z.ZodString>;
    ids: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
> = z.object({
  page: z.coerce
    .number()
    .int()
    .positive()
    .optional()
    .describe('The page number, starting at 1.'),
  pageSize: z.coerce
    .number()
    .int()
    .positive()
    .max(100)
    .optional()
    .describe('Users per page, 20 by default and at most 100.'),
  q: z
    .string()
    .trim()
    .max(200)
    .optional()
    .describe('Matches name, username and email.'),
  ids: z
    .string()
    .max(4000)
    .optional()
    .describe(
      'Comma-separated user ids to look up instead of searching, such as the ones a saved condition names.',
    ),
});
