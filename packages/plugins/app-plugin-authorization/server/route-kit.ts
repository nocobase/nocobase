import type {
  SubjectAdministration,
  SubjectOption,
  SubjectSelectionContext,
} from './subjects.js';
import { describeCollection } from './database/collections.js';
import { every } from 'hono/combine';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { databaseManagerToken } from '@nocobase/db';
import {
  apiErrorHandler,
  repositoryIdempotencyToken,
} from '@nocobase/app-server/router';
import {
  actionAccess,
  AuthorizationDeniedError,
  type AuthorizationEnv,
} from '@nocobase/authorization/core';
import type { ServiceContainer } from '@nocobase/service-provider';
import type { MiddlewareHandler, ErrorHandler } from 'hono';
import { PERMISSION_SETS } from '../shared.js';
import { authorizationToken } from './tokens.js';
import {
  requireSettings,
  toAuthorizationApiError,
  type AuthorizationErrorTranslator,
} from './extension/http.js';
import {
  submitSettingsMutation,
  withSettingsSubmission,
} from './extension/submission.js';
import { ApiError } from '@nocobase/app-server/router';
import {
  parseAuthorizationTitle,
  type AuthorizationTitle,
  dataScopeTarget,
  type CompositeResourceApi,
  type PermissionGrant,
  type RecordAccessRegistry,
  type AuthorizationContext,
  type AuthorizationDecision,
  type AuthorizationSubject,
  type ResourceRef,
} from '@nocobase/authorization/core';
import {
  type CreatePermissionSetInput,
  type PermissionSet,
  type PermissionSetProtectionInfo,
  type PermissionSetsApi,
} from '@nocobase/authorization/permission-sets';
import {
  AUTHORIZATION_ERROR_DOMAIN,
  AuthorizationInputError,
} from './extension/http.js';
import { assertDatabaseScope } from './database/scope.js';
import { databaseHost } from './database/api.js';
import { databaseGrantViolations } from './database/grant-validation.js';
import { type AuthorizationExtensionHost } from './host.js';
import type { InspectorIdentityResolver } from './inspector-identities.js';
import { createAuthorizationAdministration } from './administration.js';
import { type AppAuthorization } from './authorization.js';
import { ROLE_ACTIONS, type RoleAction } from '../shared.js';

export const protectedDescription =
  'Answers `400 FAILED_PRECONDITION` with reason `PROTECTED_PERMISSION_SET` when the set’s protection forbids the change.';

export interface PermissionSetSummary extends PermissionSet {
  /** Present when the set is protected; `allow` lists what the generic API may still do. */
  readonly protection?: PermissionSetProtectionInfo;
  /** True when holding this set grants unrestricted access. */
  readonly unrestricted?: boolean;
}

/**
 * @deprecated Role administration is the `authorization.roles` resource; use `ROLE_ACTIONS` with `roleGuard`. The id
 * stays an alias of it, so a route copied before the change keeps its meaning.
 */
export const PERMISSION_SETS_SETTINGS: typeof PERMISSION_SETS.id =
  PERMISSION_SETS.id;
export {
  ROLE_ACTIONS,
  ROLES_PAGE,
  ROLES_PAGE_ID,
  ROLES_RESOURCE_ID,
  type RoleAction,
} from '../shared.js';

type Api = PermissionSetsApi;

export const setsCollection = 'authorizationPermissionSets';

export const assignmentsCollection = 'authorizationPermissionSetAssignments';

export function summarize(
  api: Api,
  permissionSet: PermissionSet,
): PermissionSetSummary {
  const protection = api.protection(permissionSet.key);
  return {
    ...permissionSet,
    ...(protection === undefined ? {} : { protection }),
    ...(protection?.unrestricted ? { unrestricted: true } : {}),
  };
}

export function validateGrants(
  host: {
    resources?: AuthorizationExtensionHost['resources'];
    compositeResources: CompositeResourceApi;
    recordAccess: RecordAccessRegistry;
  },
  input: CreatePermissionSetInput,
): void {
  for (const grant of input.grants) {
    const registry =
      grant.resource.type === 'resource'
        ? host.resources
        : host.compositeResources;
    if (
      !registry ||
      (grant.resource.type !== 'composite' &&
        grant.resource.type !== 'resource')
    )
      continue;
    for (const entry of grant.actions) {
      const action = registry.getAction(grant.resource.id, entry.action);
      if (!action)
        throw new TypeError(
          `Unknown composite resource action: ${grant.resource.id}.${entry.action}`,
        );
      const scopes: unknown =
        grant.resource.type === 'resource' && host.resources && entry.policy
          ? host.resources.normalizePolicy(
              grant.resource.id,
              entry.action,
              entry.policy,
            ).scopes
          : entry.policy?.scopes;
      if (entry.policy === undefined) continue;
      if (
        entry.policy.type !== 'composite' ||
        !scopes ||
        typeof scopes !== 'object' ||
        Array.isArray(scopes)
      )
        throw new TypeError('Invalid composite resource grant policy');
      for (const [key, value] of Object.entries(scopes)) {
        const scope = action.dataScopes?.find((item) => item.key === key);
        if (!scope) throw new TypeError(`Unknown data scope: ${key}`);
        const recordAccess: unknown =
          typeof value === 'string'
            ? value
            : value &&
                typeof value === 'object' &&
                Reflect.get(value, 'type') === 'recordAccess'
              ? Reflect.get(value, 'key')
              : undefined;
        if (value === '' || recordAccess === undefined) continue;
        const target = dataScopeTarget(action, key).id;
        const definition =
          typeof recordAccess === 'string'
            ? host.recordAccess.get(recordAccess)
            : undefined;
        if (
          !definition ||
          !definition.collections.some(
            (name) => name === '*' || name === target,
          ) ||
          (scope.options && !scope.options.includes(definition.key))
        )
          throw new TypeError('Unknown or inapplicable record access');
      }
    }
  }
}

export async function validateWriteGrants(
  host: Pick<
    AuthorizationExtensionHost,
    'resources' | 'database' | 'compositeResources'
  >,
  grants: readonly PermissionGrant[],
): Promise<void> {
  const checker = databaseHost(host.database);
  if (!checker) return;
  for (const grant of grants) {
    const registry =
      grant.resource.type === 'resource'
        ? host.resources
        : host.compositeResources;
    if (
      !registry ||
      (grant.resource.type !== 'composite' &&
        grant.resource.type !== 'resource')
    )
      continue;
    for (const entry of grant.actions) {
      const action = registry.getAction(grant.resource.id, entry.action);
      for (const [key, selection] of Object.entries(
        (grant.resource.type === 'resource' && host.resources && entry.policy
          ? host.resources.normalizePolicy(
              grant.resource.id,
              entry.action,
              entry.policy,
            ).scopes
          : entry.policy?.scopes) ?? {},
      )) {
        const record =
          selection && typeof selection === 'object'
            ? (selection as Record<string, unknown>)
            : undefined;
        if (
          selection !== 'customFilter' &&
          !(record?.type === 'recordAccess' && record.key === 'customFilter')
        )
          continue;
        const scope = action?.dataScopes?.find((item) => item.key === key);
        if (!scope || !action) throw new TypeError('Unknown data scope');
        const target = dataScopeTarget(action, key).id;
        const collection = await checker.describe(target);
        const params: unknown = record?.params;
        const filter: unknown =
          params && typeof params === 'object'
            ? Reflect.get(params, 'filter')
            : undefined;
        if (collection && typeof filter === 'boolean') continue;
        if (!collection || !filter || typeof filter !== 'object')
          throw new TypeError('Custom Filter requires configured conditions');
        let count = 0;
        const validate = (node: unknown, depth = 0): void => {
          if (++count > 100 || depth > 8 || !node || typeof node !== 'object')
            throw new TypeError('Invalid Custom Filter conditions');
          if (Reflect.get(node, 'kind') === 'group') {
            const items: unknown = Reflect.get(node, 'items');
            if (!Array.isArray(items) || !items.length)
              throw new TypeError('Custom Filter groups require conditions');
            for (const item of items) validate(item, depth + 1);
          } else {
            const operator: unknown = Reflect.get(node, 'operator');
            const value: unknown = Reflect.get(node, 'value');
            if (
              !['$empty', '$notEmpty', '$isTruly', '$isFalsy'].includes(
                String(operator),
              ) &&
              value === undefined
            )
              throw new TypeError('Custom Filter conditions require a value');
            if (typeof value === 'number' && !Number.isFinite(value))
              throw new TypeError('Invalid Custom Filter value');
          }
        };
        validate(filter);
        try {
          assertDatabaseScope(filter, collection.fields);
        } catch (error) {
          throw new AuthorizationInputError(
            error instanceof Error ? error.message : 'Invalid Custom Filter',
            'grants',
          );
        }
      }
    }
  }
  const violations = await databaseGrantViolations(checker, grants);
  if (!violations.length) return;
  throw new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'INVALID_AUTHORIZATION_INPUT',
    domain: AUTHORIZATION_ERROR_DOMAIN,
    message: `A create or update grant names fields or relations a write cannot use: ${violations[0].description}`,
    fieldViolations: violations.map(({ field, description }) => ({
      field,
      description,
    })),
  });
}

export function permissionSetInput(body: {
  readonly key: string;
  readonly title?: AuthorizationTitle | null | undefined;
  readonly grants: readonly PermissionGrant[];
}): CreatePermissionSetInput {
  const title = parseAuthorizationTitle(body.title);
  return {
    key: body.key,
    ...(title === undefined ? {} : { title }),
    grants: body.grants.map((grant) => ({
      resource: { type: grant.resource.type, id: grant.resource.id },
      actions: grant.actions.map(({ action, policy }) =>
        policy === undefined ? { action } : { action, policy },
      ),
    })),
  };
}

/** The error returned when a Permission Set key has no match. */
export const notFound = (key: string): ApiError =>
  new ApiError({
    status: 'NOT_FOUND',
    reason: 'PERMISSION_SET_NOT_FOUND',
    domain: AUTHORIZATION_ERROR_DOMAIN,
    message: `Permission Set ${key} was not found.`,
  });
export type InspectedDecision = AuthorizationDecision & {
  readonly checks?: readonly unknown[];
};

export async function decide(
  context: AuthorizationContext,
  resource: ResourceRef,
  action: string,
): Promise<InspectedDecision> {
  const decision = await context.authorize({ resource, action });
  if (resource.type !== 'composite' && resource.type !== 'resource')
    return decision;
  const checks: unknown = decision.conditions?.checks;
  return { ...decision, checks: Array.isArray(checks) ? checks : [] };
}

export async function reachedRecords(
  host: Pick<
    AuthorizationExtensionHost,
    'resources' | 'compositeResources' | 'database'
  >,
  context: AuthorizationContext,
  input: {
    readonly resource: { readonly type: string; readonly id: string };
    readonly action: string;
    readonly scope: string;
    readonly ids: readonly string[];
  },
): Promise<string[]> {
  const unified = input.resource.type === 'resource';
  const declared = (
    unified ? host.resources : host.compositeResources
  )?.getAction(input.resource.id, input.action);
  const connection = databaseHost(host.database)?.connection;
  if (!declared || !input.ids.length || !connection) return [];
  let target: { type: string; id: string };
  try {
    target = dataScopeTarget(declared, input.scope);
  } catch {
    return [];
  }
  if (target.type !== 'database.collection') return [];
  const decision = await context.authorize({
    resource: input.resource,
    action: input.action,
  });
  const policies: unknown =
    decision.conditions && typeof decision.conditions === 'object'
      ? Reflect.get(decision.conditions, unified ? 'policies' : 'database')
      : undefined;
  const policy: unknown =
    policies && typeof policies === 'object'
      ? Reflect.get(policies, unified ? input.scope : target.id)
      : undefined;
  if (decision.effect === 'deny' || !policy || typeof policy !== 'object')
    return [];
  try {
    const primaryKey =
      (await describeCollection(connection, target.id))?.primaryKey ?? 'id';
    const rows = await (
      connection as unknown as {
        repository(name: string): {
          withPolicy(policy: unknown): {
            findMany(
              input: unknown,
            ): Promise<readonly Record<string, unknown>[]>;
          };
        };
      }
    )
      .repository(target.id)
      .withPolicy(policy)
      .findMany({
        select: (select: { fields(...names: string[]): unknown }) =>
          select.fields(primaryKey),
        filter: (f: {
          or(nodes: readonly unknown[]): unknown;
          string(field: string): { eq(value: string): unknown };
        }) => f.or(input.ids.map((id) => f.string(primaryKey).eq(id))),
        limit: input.ids.length,
      });
    return rows.map((row) => String(row[primaryKey]));
  } catch (error) {
    // A policy that lets no record or not even its id be read reaches none; any other failure is an error to show.
    const code: unknown =
      error && typeof error === 'object'
        ? Reflect.get(error, 'code')
        : undefined;
    if (code === 'READ_FORBIDDEN' || code === 'FIELD_READ_FORBIDDEN') return [];
    throw error;
  }
}
/** Resolves a subject or credential for an inspector request. */
export function inspectorQueries(host: AppAuthorization): {
  subjectsOf: (
    subject: AuthorizationSubject,
  ) => Promise<AuthorizationSubject[]>;
  resolved: (
    subject: AuthorizationSubject,
  ) => ReturnType<InspectorIdentityResolver>;
  contextFor: (subject: AuthorizationSubject) => Promise<AuthorizationContext>;
} {
  const subjectsOf = async (
    subject: AuthorizationSubject,
  ): Promise<AuthorizationSubject[]> => [
    ...(subject.type === 'user' ? [{ type: 'authenticated', id: '*' }] : []),
    ...(await host.subjects.resolveFor(subject)),
  ];
  const inspector = host.inspector;
  const resolved = async (subject: AuthorizationSubject) => {
    const resolve = inspector?.identities.get(subject.type);
    if (!resolve) return undefined;
    const found = await resolve(subject.id);
    if (!found)
      throw new ApiError({
        status: 'NOT_FOUND',
        reason: 'INSPECTOR_SUBJECT_NOT_FOUND',
        domain: AUTHORIZATION_ERROR_DOMAIN,
        message: `No ${subject.type} ${subject.id} to inspect.`,
      });
    return found;
  };
  const blocked = (
    found: Awaited<ReturnType<typeof resolved>>,
  ): AuthorizationDecision | undefined => {
    const state = found?.credential?.state;
    if (!state || state === 'active') return undefined;
    return {
      effect: 'deny',
      reasons: [
        state === 'disabled'
          ? { code: 'KEY_DISABLED', message: 'The key is disabled.' }
          : { code: 'KEY_EXPIRED', message: 'The key has expired.' },
      ],
    };
  };
  const contextFor = async (
    subject: AuthorizationSubject,
  ): Promise<AuthorizationContext> => {
    const found = await resolved(subject);
    if (found) {
      const denial = blocked(found);
      const inspected = host.for(found.identity);
      if (!denial) return inspected;
      return {
        ...inspected,
        authorize: () => Promise.resolve(denial),
      } as unknown as AuthorizationContext;
    }
    return host.for({
      principal: subject,
      subjects: await subjectsOf(subject),
    });
  };
  return { subjectsOf, resolved, contextFor };
}

type DirectoryHost = Pick<AuthorizationExtensionHost, 'subjects'>;
type Directory = Extract<
  SubjectAdministration['selection'],
  { type: 'collection' }
>;
interface SubjectQueries {
  list(query: {
    q?: string | undefined;
    page: number;
    pageSize: number;
  }): Promise<{
    data: readonly SubjectOption[];
    meta: { page: number; pageSize: number; total: number };
  }>;
  resolve(ids: readonly string[]): Promise<{ data: readonly SubjectOption[] }>;
}

/** Bind the caller to the directory and translate between HTTP and selection options. */
export function subjectDirectory(
  host: DirectoryHost,
  type: string,
  context: SubjectSelectionContext,
): SubjectQueries;
/** A selected subject directory, or the API’s unknown-type error. */
export function subjectDirectory(host: DirectoryHost, type: string): Directory;
export function subjectDirectory(
  host: DirectoryHost,
  type: string,
  context?: SubjectSelectionContext,
): Directory | SubjectQueries {
  const selection = host.subjects.get(type)?.administration?.selection;
  if (selection?.type !== 'collection')
    throw new ApiError({
      status: 'NOT_FOUND',
      reason: 'UNKNOWN_SUBJECT_TYPE',
      domain: AUTHORIZATION_ERROR_DOMAIN,
      message: `No subject directory is registered for subject type ${type}.`,
    });
  if (!context) return selection;
  return {
    async list({ q, page, pageSize }) {
      const result = await selection.list(
        { ...(q === undefined ? {} : { search: q }), page, pageSize },
        context,
      );
      return {
        data: result.items,
        meta: { page, pageSize, total: result.total },
      };
    },
    async resolve(ids) {
      return { data: await selection.resolve(ids, context) };
    },
  } satisfies SubjectQueries;
}

/** Lists the records shown by a rule editor's record picker. */
export async function ruleRecords(
  host: AuthorizationExtensionHost,
  context: AuthorizationContext,
  collection: string,
  options: { page: number; pageSize: number },
): Promise<{ items: readonly { id: string; label: string }[]; total: number }> {
  const database = databaseHost(host.database);
  const administration = createAuthorizationAdministration({
    database: host.database,
    context,
    ...(database?.connection ? { connection: database.connection } : {}),
    resolveCollection: async (name) => database?.describe(name),
  });
  const result = await administration.listRecords(collection, options);
  if (!result)
    throw new ApiError({
      status: 'NOT_FOUND',
      reason: 'COLLECTION_NOT_FOUND',
      domain: AUTHORIZATION_ERROR_DOMAIN,
      message: `Collection ${collection} was not found.`,
    });
  return result;
}

/** The authorization service and context used by the individual routes. */
export { authorizationToken } from './tokens.js';
export type { AuthorizationEnv } from '@nocobase/authorization/core';
/** Schemas for permission snapshots, permission sets, and the inspector. */
export * from './extension/administration-schemas.js';
export { storedGrantIssues, type StoredGrantIssue } from './stored-grants.js';
/** Shared schemas for the rule and subject pickers. */
export * from './extension/schemas.js';
/** The OpenAPI tag shared by authorization endpoints. */
export {
  AUTHORIZATION_API_TAGS,
  AUTHORIZATION_API_TAGS as tags,
} from './extension/options.js';
/** Catalogue operations used by authorization settings and API keys. */
export {
  authorizationOptions,
  displayedPlacement,
  grantableAuthorizationOptions,
} from './options.js';
/** Reads the authorization database host for the route's catalogue operations. */
export { databaseHost } from './database/api.js';
/** Declares translated audit operations. */
export { auditOperationName } from './audit-operation-name.js';
/** Permission checks and transaction support used by rule and permission-set writes. */
export { requireSettings, submitSettingsMutation };
/** The error domain of authorization administration endpoints. */
export { AUTHORIZATION_ERROR_DOMAIN };

/** Requires a signed-in identity, including a scoped key checked against its scope. */
export function requireAuthorization(
  container: ServiceContainer,
): MiddlewareHandler<AuthorizationEnv> {
  return every(
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
  );
}

/**
 * The first middleware of a role administration route: a person, or a credential, which `roleGuard()` then lets through
 * only with the role action it was given. Then the caller's authorization context.
 */
export function requireRoleAuthorization(
  container: ServiceContainer,
): MiddlewareHandler<AuthorizationEnv> {
  return every(
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
  );
}

/** Requires a role administration action before validating the endpoint's input. */
export function roleGuard(
  action: RoleAction,
): MiddlewareHandler<AuthorizationEnv> {
  return async (context, next) => {
    await context.var.authz.require(ROLE_ACTIONS[action]);
    await next();
  };
}

/** A person, or a credential given the rule action: changing rules is high-risk, so one following its person has none. */
export function requireRuleAccess(
  container: ServiceContainer,
  id: string,
  action: 'view' | 'create' | 'edit' | 'delete',
): MiddlewareHandler<AuthorizationEnv> {
  const guard: MiddlewareHandler<AuthorizationEnv> = async (context, next) => {
    await context.var.authz.require(actionAccess(id, action));
    await next();
  };
  return every(
    container.resolve(authenticationToken).required({ scopedKeys: true }),
    container.resolve(authorizationToken).middleware(),
    guard,
  );
}

/** Requires a settings grant before validating the endpoint's input. */
export function settingsGuard(
  id: string,
  action: string,
): MiddlewareHandler<AuthorizationEnv> {
  return async (context, next) => {
    await requireSettings(context.var.authz, id, action);
    await next();
  };
}

/** Allows only unrestricted callers to use the permission inspector. */
export const inspectorGuard: MiddlewareHandler<AuthorizationEnv> = async (
  context,
  next,
) => {
  const { unrestricted } = await context.var.authz.snapshot();
  if (!unrestricted)
    throw new AuthorizationDeniedError({
      effect: 'deny',
      reasons: [
        {
          code: 'UNRESTRICTED_REQUIRED',
          message:
            'Only an unrestricted role can use the permission inspector.',
        },
      ],
    });
  await next();
};

/** Translates settings errors using the shared API error shape. */
export function settingsRouteError(
  translate?: AuthorizationErrorTranslator,
): ErrorHandler {
  return (error, context) =>
    apiErrorHandler(
      translate?.(error) ?? toAuthorizationApiError(error) ?? error,
      context,
    );
}

/** Makes the request's transaction and receipt configuration available to a settings mutation. */
export function settingsSubmission(
  container: ServiceContainer,
): MiddlewareHandler<AuthorizationEnv> {
  return async (context, next) => {
    if (!container.has(databaseManagerToken)) return next();
    await withSettingsSubmission(
      {
        context,
        connection: container.resolve(databaseManagerToken).connection(),
        protection: container.has(repositoryIdempotencyToken)
          ? container.resolve(repositoryIdempotencyToken)
          : undefined,
      },
      async () => {
        await next();
        return context.res;
      },
    );
  };
}
export { checkDelegation } from './grant-ceiling.js';
