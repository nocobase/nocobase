import { actionAccess } from '@nocobase/authorization/core/access';
import { every } from 'hono/combine';
import { describeAudit } from '@nocobase/audit';
import { auditOperationName } from './audit-operation-name.js';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { apiErrorHandler, apiErrorResponse } from '@nocobase/app-server/router';
import { type Context, type MiddlewareHandler, type ErrorHandler } from 'hono';
import { requireSignInSession } from './key-sessions.js';
import { type ScopedApiKeys, API_KEYS_SETTINGS } from './scoped-keys.js';
import { toApiKeysApiError } from './route-support/errors.js';
import { KeyPermissionsSchema } from './route-support/schemas.js';
import { z } from 'zod';
import { type ServiceContainer } from '@nocobase/service-provider';

/** Schemas used by the API key endpoints. */
export * from './route-support/schemas.js';

export const tags: string[] = ['ApiKeys'];

export const signInOnly =
  'Takes a signed-in session: a request made with any API key is refused (`403`).';

export const keyNotFound: ReturnType<typeof apiErrorResponse> =
  apiErrorResponse(
    404,
    'The caller has no key with this id (`KEY_NOT_FOUND`).',
  );

export const creationForbidden: ReturnType<typeof apiErrorResponse> =
  apiErrorResponse(
    403,
    'The caller may not use API keys or may not create keys of their own (`API_KEY_CREATION_FORBIDDEN`).',
  );

/** Sign-in and authorization variables used by API key routes. */
export type ApiKeysRouteEnv = {
  Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
};

export const readAccess: string = `${signInOnly} Requires \`resource:apiKeys\` \`read\`.`;

export const manageAccess: string = `${signInOnly} Requires \`resource:apiKeys\` \`manage\`.`;

export const systemKeyNotFound: ReturnType<typeof apiErrorResponse> =
  apiErrorResponse(404, 'No system key with this id (`SYSTEM_KEY_NOT_FOUND`).');

const PersonSchema: z.ZodObject<{ id: z.ZodString; name: z.ZodString }> =
  z.object({ id: z.string(), name: z.string() });

const ManagedBySchema: z.ZodObject<{
  kind: z.ZodString;
  id: z.ZodString;
  title: z.ZodString;
}> = z.object({
  kind: z.string(),
  id: z.string(),
  title: z.string(),
});

export const SystemKeyViewSchema: z.ZodObject<
  {
    identityId: z.ZodString;
    owner: z.ZodNullable<typeof PersonSchema>;
    managedBy: z.ZodNullable<typeof ManagedBySchema>;
    createdById: z.ZodNullable<z.ZodString>;
    permissions: typeof KeyPermissionsSchema;
  },
  z.core.$loose
> = z
  .looseObject({
    identityId: z.string().meta({
      description: 'The service account the key acts as.',
    }),
    owner: PersonSchema.nullable().meta({
      description: 'Who receives its reminders; the key never acts as them.',
    }),
    managedBy: ManagedBySchema.nullable().meta({
      description:
        'The feature that manages the key; its permissions and rotation change there.',
    }),
    createdById: z.string().nullable(),
    permissions: KeyPermissionsSchema,
  })
  .meta({ ref: 'ApiKeysSystemKey' });

export const CreatedSystemKeySchema: z.ZodObject<{
  key: typeof SystemKeyViewSchema;
  secret: z.ZodString;
}> = z.object({
  key: SystemKeyViewSchema,
  secret: z
    .string()
    .meta({ description: 'The key itself, shown only in this response.' }),
});

export const SystemKeyEventSchema: z.ZodObject<{
  id: z.ZodString;
  action: z.ZodEnum<{
    create: 'create';
    update: 'update';
    permissions: 'permissions';
    rotate: 'rotate';
    disable: 'disable';
    enable: 'enable';
    delete: 'delete';
    adopt: 'adopt';
  }>;
  actor: z.ZodNullable<typeof PersonSchema>;
  details: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
  createdAt: z.ZodString;
}> = z
  .object({
    id: z.string(),
    action: z.enum([
      'create',
      'update',
      'permissions',
      'rotate',
      'disable',
      'enable',
      'delete',
      'adopt',
    ]),
    actor: PersonSchema.nullable().meta({
      description: 'Who did it; null for the system itself.',
    }),
    details: z.record(z.string(), z.unknown()).nullable().meta({
      description:
        'What changed, such as the permissions `before` and `after`.',
    }),
    createdAt: z.string(),
  })
  .meta({ ref: 'ApiKeysSystemKeyEvent' });

export const MemberKeySchema: z.ZodObject<
  {
    member: z.ZodObject<{
      id: z.ZodString;
      name: z.ZodString;
      disabled: z.ZodBoolean;
    }>;
  },
  z.core.$loose
> = z
  .looseObject({
    member: z.object({
      id: z.string(),
      name: z.string(),
      disabled: z.boolean(),
    }),
  })
  .meta({ ref: 'ApiKeysMemberKey' });

export const RulesSchema: z.ZodObject<{
  allowSameAsMe: z.ZodBoolean;
  personalMaxDays: z.ZodNullable<z.ZodNumber>;
  personalDefaultDays: z.ZodNumber;
  idleDisableDays: z.ZodNullable<z.ZodNumber>;
  idleSince: z.ZodNullable<z.ZodString>;
  saved: z.ZodBoolean;
}> = z
  .object({
    allowSameAsMe: z.boolean(),
    personalMaxDays: z.number().int().nullable(),
    personalDefaultDays: z.number().int(),
    idleDisableDays: z.number().int().nullable(),
    idleSince: z.string().nullable(),
    saved: z.boolean(),
  })
  .meta({ ref: 'ApiKeysRules' });

export const RulesInput: z.ZodObject<
  {
    allowSameAsMe: z.ZodBoolean;
    personalMaxDays: z.ZodNullable<z.ZodNumber>;
    personalDefaultDays: z.ZodNumber;
    idleDisableDays: z.ZodNullable<z.ZodNumber>;
  },
  z.core.$strict
> = z.strictObject({
  allowSameAsMe: z.boolean(),
  personalMaxDays: z.number().int().nullable(),
  personalDefaultDays: z.number().int(),
  idleDisableDays: z.number().int().nullable(),
});

export const IdentityParams: z.ZodObject<{ identityId: z.ZodString }> =
  z.object({ identityId: z.string().min(1) });

export const MemberKeyParams: z.ZodObject<{ keyId: z.ZodString }> = z.object({
  keyId: z.string().min(1),
});

export const CreateSystemKeyBody: z.ZodObject<
  {
    name: z.ZodString;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    ownerId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    expiresInDays: z.ZodNullable<z.ZodNumber>;
    permissions: typeof KeyPermissionsSchema;
  },
  z.core.$strict
> = z.strictObject({
  name: z.string(),
  description: z.string().nullable().optional(),
  ownerId: z.string().nullable().optional(),
  expiresInDays: z.number().int().nullable(),
  permissions: KeyPermissionsSchema,
});

export const UpdateSystemKeyBody: z.ZodObject<
  {
    name: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    ownerId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
  },
  z.core.$strict
> = z.strictObject({
  name: z.string().optional(),
  description: z.string().nullable().optional(),
  ownerId: z.string().nullable().optional(),
});

export const SetPermissionsBody: z.ZodObject<
  { permissions: typeof KeyPermissionsSchema },
  z.core.$strict
> = z.strictObject({
  permissions: KeyPermissionsSchema,
});

export const ListSystemKeysQuery: z.ZodObject<{
  q: z.ZodOptional<z.ZodString>;
  managed: z.ZodOptional<z.ZodEnum<{ true: 'true'; false: 'false' }>>;
  keyId: z.ZodOptional<z.ZodString>;
  page: z.ZodOptional<z.ZodCoercedNumber>;
  pageSize: z.ZodOptional<z.ZodCoercedNumber>;
}> = z.object({
  q: z.string().max(200).optional().describe('Text the key name contains.'),
  managed: z
    .enum(['true', 'false'])
    .optional()
    .describe('Only managed keys (`true`) or only the others (`false`).'),
  keyId: z.string().max(64).optional().describe('Only the key with this id.'),
  page: z.coerce.number().int().min(1).optional().describe('The page, from 1.'),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .describe('Keys per page; 50 by default.'),
});

export const ListMemberKeysQuery: z.ZodObject<{
  q: z.ZodOptional<z.ZodString>;
  sameAsMember: z.ZodPipe<
    z.ZodOptional<z.ZodEnum<{ true: 'true'; false: 'false' }>>,
    z.ZodTransform<boolean, 'true' | 'false' | undefined>
  >;
  idleDays: z.ZodOptional<z.ZodCoercedNumber>;
  keyId: z.ZodOptional<z.ZodString>;
  page: z.ZodOptional<z.ZodCoercedNumber>;
  pageSize: z.ZodOptional<z.ZodCoercedNumber>;
}> = z.object({
  q: z.string().max(200).optional(),
  sameAsMember: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
  idleDays: z.coerce.number().int().min(1).max(3650).optional(),
  keyId: z.string().max(64).optional().describe('Only the key with this id.'),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export const TotalMeta: z.ZodObject<{ total: z.ZodNumber }> = z.object({
  total: z.number().int(),
});

/** Checks the API key settings grant before input validation. */
export function access(
  action: 'read' | 'manage',
): MiddlewareHandler<ApiKeysRouteEnv> {
  return async (context, next) => {
    await context.get('authz').require(actionAccess(API_KEYS_SETTINGS, action));
    await next();
  };
}

/** Returns the signed-in user who is managing a key. */
export const userId = (context: Context<ApiKeysRouteEnv>): string =>
  context.get('auth')!.user.id;

/** Initializes the sign-in boundary for a key-management endpoint. */
export function keyRouteGuards(
  container: ServiceContainer,
): MiddlewareHandler<ApiKeysRouteEnv> {
  return every(
    container.resolve(authenticationToken).required(),
    requireSignInSession(),
    ...(container.has(authorizationToken)
      ? [container.resolve(authorizationToken).middleware()]
      : []),
  );
}

/** Renders key-management errors with the standard API response. */
export const handleApiKeysRouteError: ErrorHandler = (error, context) =>
  apiErrorHandler(toApiKeysApiError(error), context);

/** The caller's identity from authorization middleware or the key service. */
export async function identity(
  context: Context<ApiKeysRouteEnv>,
  keys: ScopedApiKeys,
): Promise<Awaited<ReturnType<ScopedApiKeys['identityOf']>>> {
  return context.get('authz')?.identity ?? keys.identityOf(userId(context));
}

/** Requires the caller to be allowed to create a personal key before reading the request. */
export function mayCreate(
  keys: ScopedApiKeys,
): MiddlewareHandler<ApiKeysRouteEnv> {
  return async (context, next) => {
    await keys.requireOwnCreation(userId(context));
    await next();
  };
}

/** The authenticated API key management services a copied route calls. */
export {
  memberApiKeysToken,
  scopedApiKeysToken,
  systemApiKeysToken,
} from './tokens.js';
/** Configuration controlling the optional administration routes. */
export { ApiKeyRequestError, type ApiKeysConfig } from './scoped-keys.js';
/** Translated operation names for key audit events. */
export { auditOperationName };

/** Declares the system key changed by this request as the audit target. */
export function systemKeyAudit(
  operation: Parameters<typeof auditOperationName>[0],
): MiddlewareHandler {
  return describeAudit({
    operationName: auditOperationName(operation),
    resource: 'apikey',
    target: (context) => ({
      collection: 'apiKeySystemKeys',
      key: context.req.param('identityId'),
    }),
  });
}
