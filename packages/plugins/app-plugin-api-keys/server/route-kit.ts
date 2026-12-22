import { actionAccess } from '@nocobase/authorization/core/access';
import { every } from 'hono/combine';
import { describeAudit } from '@nocobase/audit';
import { auditOperationName } from './audit-operation-name.js';
import {
  authenticationToken,
  isServiceAccount,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { apiErrorHandler, apiErrorResponse } from '@nocobase/app-server/router';
import { type Context, type MiddlewareHandler, type ErrorHandler } from 'hono';
import { isApiKeySession, requireSignInSession } from './key-sessions.js';
import {
  ApiKeyRequestError,
  type ScopedApiKeys,
  API_KEYS_SETTINGS,
  PERSONAL_API_KEYS_SETTINGS,
} from './scoped-keys.js';
import { toApiKeysApiError } from './route-support/errors.js';
import { KeyPermissionsSchema } from './route-support/schemas.js';
import type {
  ApiKeyRuleSetting,
  ApiKeyRulesChange,
  ApiKeyRulesView,
} from './rules-settings.js';
import { z } from 'zod';
import { type ServiceContainer } from '@nocobase/service-provider';

/** Schemas used by the API key endpoints. */
export * from './route-support/schemas.js';

export const tags: string[] = ['ApiKeys'];

export const signInOnly =
  'Takes a signed-in session: a request made with any API key is refused (`403`).';

/** What the personal key endpoints take. */
export const personalKeyAccess =
  'Takes a signed-in person, or a credential of theirs that was given `personalApiKeys/create`, which makes and renews only keys that can do no more than itself. A service account has no keys of its own to manage (`PERSON_REQUIRED`).';

/**
 * A signed-in person, an API key or an agent acting for a person. A route listing it checks what an agent was given:
 * `access()` for the administration endpoints, `personalKeyGuards()` for a person's own keys.
 */
export const keyManagementSecurity: Record<string, string[]>[] = [
  { cookieAuth: [] },
  { apiKeyAuth: [] },
  { runToken: [] },
];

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

export const readAccess: string =
  'Requires `resource:apiKeys` `read`, from a person or among the permissions of the key or agent asking.';

export const manageAccess: string =
  'Requires `resource:apiKeys` `manage`, from a person or given by name to the key or agent asking, which gives and renews no permissions beyond its own.';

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

const RULE_FIELDS = [
  'allowSameAsMe',
  'personalMaxDays',
  'personalDefaultDays',
  'idleDisableDays',
] as const;

const RuleSettingSchema: z.ZodType<ApiKeyRuleSetting> = z
  .object({
    source: z.enum(['default', 'config', 'environment', 'store', 'code']).meta({
      description:
        'Where the value comes from: a default, `config.yml`, an environment variable, this page or the code.',
    }),
    editable: z.boolean().meta({
      description:
        'Whether the caller can change it here and the change is the value in use.',
    }),
    readonlyReason: z.string().optional().meta({
      description:
        'Why the configuration keeps it, such as `storeDisabled`, `locked` or `shadowedByEnv`.',
    }),
    env: z
      .string()
      .optional()
      .meta({ description: 'The environment variable that sets it.' }),
    stored: z
      .boolean()
      .meta({ description: 'A value saved from the settings page is in use.' }),
    overridden: z.boolean().meta({
      description: 'The saved value hides one from `config.yml`.',
    }),
    restoreValue: z
      .union([z.boolean(), z.number().int()])
      .nullable()
      .optional()
      .meta({
        description:
          'For a saved value, what restoring returns to; `null` for no limit or off.',
      }),
  })
  .meta({ ref: 'ApiKeysRuleSetting' });

export const RulesSchema: z.ZodType<ApiKeyRulesView> = z
  .object({
    allowSameAsMe: z.boolean(),
    personalMaxDays: z
      .number()
      .int()
      .nullable()
      .meta({ description: 'Days; `null` for no limit.' }),
    personalDefaultDays: z.number().int(),
    idleDisableDays: z
      .number()
      .int()
      .nullable()
      .meta({ description: 'Days; `null` when idle disabling is off.' }),
    idleSince: z.null().meta({
      description:
        'Always `null`: each key keeps the idle rule it took when issued or rotated.',
    }),
    configuration: z
      .object({
        revision: z.string(),
        storeEnabled: z.boolean(),
        canConfigure: z.boolean(),
      })
      .optional()
      .meta({
        description:
          'How the rules can be saved; absent when the application cannot change its configuration at runtime.',
      }),
    fields: z.object({
      allowSameAsMe: RuleSettingSchema,
      personalMaxDays: RuleSettingSchema,
      personalDefaultDays: RuleSettingSchema,
      idleDisableDays: RuleSettingSchema,
    }),
  })
  .meta({ ref: 'ApiKeysRules' });

export const RulesInput: z.ZodObject<
  {
    revision: z.ZodString;
    allowSameAsMe: z.ZodOptional<z.ZodBoolean>;
    personalMaxDays: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    personalDefaultDays: z.ZodOptional<z.ZodNumber>;
    idleDisableDays: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    restore: z.ZodOptional<
      z.ZodUnion<
        readonly [
          z.ZodLiteral<true>,
          z.ZodArray<z.ZodEnum<{ [K in (typeof RULE_FIELDS)[number]]: K }>>,
        ]
      >
    >;
  },
  z.core.$strict
> = z.strictObject({
  revision: z
    .string()
    .meta({ description: '`configuration.revision` as it was read.' }),
  allowSameAsMe: z.boolean().optional(),
  personalMaxDays: z
    .number()
    .int()
    .nullable()
    .optional()
    .meta({ description: 'Days; `null` for no limit.' }),
  personalDefaultDays: z.number().int().optional(),
  idleDisableDays: z
    .number()
    .int()
    .nullable()
    .optional()
    .meta({ description: 'Days; `null` turns idle disabling off.' }),
  restore: z
    .union([z.literal(true), z.array(z.enum(RULE_FIELDS))])
    .optional()
    .meta({
      description:
        'Remove the values saved from the settings page for every rule (`true`) or the rules named, returning to `config.yml` or the defaults.',
    }),
});

export const RulesSavedSchema: z.ZodType<{
  rules: ApiKeyRulesView;
  change: ApiKeyRulesChange;
}> = z.object({
  rules: RulesSchema,
  change: z.object({
    takesEffect: z.enum(['now', 'restart', 'restartAll', 'shadowed']).meta({
      description:
        '`now`, or `shadowed` while an environment variable keeps a value in use.',
    }),
    hint: z.string().optional(),
    shadowed: z.array(
      z.object({ path: z.string(), variable: z.string().optional() }),
    ),
  }),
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

/** Requires an action from the caller and, for an issued credential such as an agent's, from what it was given. */
async function requireSettingsAction(
  context: Context<ApiKeysRouteEnv>,
  item: string,
  action: string,
): Promise<void> {
  await context.get('authz').require(actionAccess(item, action));
  const credential = context.get('auth')?.credential;
  if (credential && !(await credential.actions?.())?.has(`${item}/${action}`))
    throw new ApiKeyRequestError(
      403,
      'API_KEY_SESSION_FORBIDDEN',
      `The credential of this request was not given ${item} ${action}.`,
    );
}

/** Checks the API key settings grant before input validation. */
export function access(
  action: 'read' | 'manage',
): MiddlewareHandler<ApiKeysRouteEnv> {
  return async (context, next) => {
    await requireSettingsAction(context, API_KEYS_SETTINGS, action);
    await next();
  };
}

/** Whether the caller may change the key rules (`resource:apiKeys` `manage`); their identity is already resolved. */
export async function canManageApiKeys(context: {
  readonly var: object;
}): Promise<boolean> {
  const { authz } = context.var as {
    readonly authz?: {
      can(check: ReturnType<typeof actionAccess>): Promise<boolean>;
    };
  };
  return (await authz?.can(actionAccess(API_KEYS_SETTINGS, 'manage'))) ?? false;
}

/** Returns the signed-in user who is managing a key. */
export const userId = (context: Context<ApiKeysRouteEnv>): string =>
  context.get('auth')!.user.id;

/** Takes a signed-in session only: no API key or issued credential. */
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

/**
 * Takes a person or a credential, for an administration endpoint: `access()` after it checks the settings action, which
 * a credential holds only when it was given it.
 */
export function keyAdministrationGuards(
  container: ServiceContainer,
): MiddlewareHandler<ApiKeysRouteEnv> {
  return every(
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
  );
}

/**
 * Takes a person, whose own keys these are, or a credential of theirs given `personalApiKeys/create`. A service account
 * is refused with `PERSON_REQUIRED`: its key belongs to the settings page, which bounds and records what it may do.
 */
export function personalKeyGuards(
  container: ServiceContainer,
): MiddlewareHandler<ApiKeysRouteEnv> {
  if (!container.has(authorizationToken)) return keyRouteGuards(container);
  return every(
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    (async (context, next) => {
      const auth = context.get('auth')!;
      if (
        auth.credential ||
        context.get('authz').identity.keyScope ||
        isApiKeySession(auth, context.req.raw.headers)
      )
        await requireSettingsAction(
          context,
          PERSONAL_API_KEYS_SETTINGS,
          'create',
        );
      if (isServiceAccount(auth.user))
        throw new ApiKeyRequestError(
          400,
          'PERSON_REQUIRED',
          'A service account has no personal API keys: create a system key instead, or sign in as a person.',
        );
      await next();
    }) as MiddlewareHandler<ApiKeysRouteEnv>,
  );
}

/** Renders key-management errors with the standard API response. */
export const handleApiKeysRouteError: ErrorHandler = (error, context) =>
  apiErrorHandler(toApiKeysApiError(error), context);

/** The caller's identity, bounded by the credential the request was made with: what it may give a key. */
export async function identity(
  context: Context<ApiKeysRouteEnv>,
  keys: ScopedApiKeys,
): Promise<Awaited<ReturnType<ScopedApiKeys['identityOf']>>> {
  const own =
    context.get('authz')?.identity ?? (await keys.identityOf(userId(context)));
  const credential = context.get('auth')?.credential;
  return credential ? keys.issuedIdentity(own, credential) : own;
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
/** Reading and saving the key rules in the application's configuration. */
export {
  readRulesView,
  updateRules,
  type ApiKeyRulesUpdate,
  type ApiKeyRulesView,
} from './rules-settings.js';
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
