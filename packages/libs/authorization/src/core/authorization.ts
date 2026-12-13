import type { MiddlewareHandler } from 'hono';
import {
  COMPOSITE_RESOURCE_TYPE,
  CompositeResourceRegistry,
  composedGrants,
  type CompositeResourceApi,
  type CompositeResourceCheck,
  type CompositeResourceConditions,
  type InvalidGrant,
} from './composite.js';
import {
  AccessConstraintRegistry,
  type AccessConstraint,
  type AccessConstraintService,
} from './constraints.js';
import { CredentialCatalog } from './credentials.js';
import type {
  AuthorizationGrant,
  AuthorizationGrantService,
  AuthorizationGrantSource,
  AuthorizationGrantsChangedListener,
} from './grants.js';
import {
  createAuthorizationMiddlewareRequest,
  runAuthorizationMiddlewares,
  type AuthorizationMiddleware,
} from './middleware.js';
import {
  sortAuthorizationPlugins,
  type AuthorizationPlugin,
  type AuthorizationPluginApis,
} from './plugin.js';
import { RecordAccessRegistry } from './record-access.js';
import { ResourceTypeRegistry, resourceTypeHandler } from './resource-types.js';
import { AuthorizationRouteRegistry } from './routes.js';
import { parseRecordSelection, type RecordSelection } from './selection.js';
import { AuthorizationSubjectRegistry } from './subjects.js';
import type { AuthorizationTitle } from './titles.js';
import {
  AuthorizationDeniedError,
  type AuthorizationDecision,
  type AuthorizationIdentity,
  type AuthorizationRequest,
  type KeyScope,
  type ResourceRef,
} from './types.js';

/** A request made through an `AuthorizationContext`, which supplies the identity. */
export type AuthorizationCheckRequest<TParams = undefined> = Omit<
  AuthorizationRequest<TParams>,
  'principal' | 'subjects'
>;

export interface AuthorizationPermission {
  resource: ResourceRef;
  actions: readonly string[];
}

/** What the client may show. Never an executable data policy. */
export interface AuthorizationSnapshot {
  /** True when every action is permitted; `permissions` is then empty. */
  readonly unrestricted: boolean;
  readonly permissions: readonly AuthorizationPermission[];
}

/** Checks for one identity, sharing grant and rule reads between them. */
export interface AuthorizationContext {
  readonly identity: AuthorizationIdentity;
  authorize(
    request: Omit<AuthorizationCheckRequest, 'resource'> & {
      resource: { type: 'composite'; id: string };
    },
  ): Promise<AuthorizationDecision<CompositeResourceConditions>>;
  authorize<TParams = undefined>(
    request: AuthorizationCheckRequest<TParams>,
  ): Promise<AuthorizationDecision>;
  /** True only for `permit`; a conditional decision counts as false. */
  can<TParams = undefined>(
    request: AuthorizationCheckRequest<TParams>,
  ): Promise<boolean>;
  /** Throws `AuthorizationDeniedError` unless the decision is `permit`. */
  require<TParams = undefined>(
    request: AuthorizationCheckRequest<TParams>,
  ): Promise<void>;
  snapshot(): Promise<AuthorizationSnapshot>;
  /** The sources resolved while checking this context, without running another check. */
  resolvedGrantSources?(): readonly AuthorizationGrantSource[];
}

export interface AuthorizationEnv {
  Variables: { authz: AuthorizationContext };
}

export interface CreateAuthorizationOptions<
  TPlugins extends readonly AuthorizationPlugin[],
  TConnection = unknown,
> {
  /** Passed through to every plugin's setup; the library never inspects it. */
  connection?: TConnection;
  plugins: TPlugins;
  /**
   * Called once per distinct stored composite grant that no longer expands
   * against the current definitions. The grant is skipped, so it permits
   * nothing while the identity's other grants keep working.
   */
  onInvalidGrant?: (grant: InvalidGrant) => void;
}

interface AuthorizationOptions {
  connection?: unknown;
  plugins: readonly AuthorizationPlugin[];
  onInvalidGrant?: (grant: InvalidGrant) => void;
}

export class Authorization {
  readonly resourceTypes: ResourceTypeRegistry = new ResourceTypeRegistry();
  /** Built in: composites and the reserved `composite` resource type. */
  readonly compositeResources: CompositeResourceApi;
  readonly recordAccess: RecordAccessRegistry = new RecordAccessRegistry();
  readonly constraints: AccessConstraintRegistry =
    new AccessConstraintRegistry();
  readonly subjects: AuthorizationSubjectRegistry =
    new AuthorizationSubjectRegistry();
  readonly routes: AuthorizationRouteRegistry =
    new AuthorizationRouteRegistry();
  /** Templates and record sources for credentials such as API keys. */
  readonly credentials: CredentialCatalog = new CredentialCatalog();
  private readonly plugins: readonly AuthorizationPlugin[];
  private readonly provider: AuthorizationGrantService;
  private readonly compositeResourceRegistry: CompositeResourceRegistry;
  private readonly middlewares: AuthorizationMiddleware[] = [];

  constructor(options: AuthorizationOptions) {
    this.plugins = sortAuthorizationPlugins(options.plugins);
    const grantProvider = this.plugins.find((plugin) => plugin.grants);
    this.provider = grantProvider?.grants ?? missingGrantService();
    this.compositeResourceRegistry = new CompositeResourceRegistry(
      this.resourceTypes,
      options.onInvalidGrant,
    );
    this.compositeResources = this.compositeResourceRegistry;
    this.installApis();
    const apis: Record<string, unknown> = {};
    for (const plugin of this.plugins)
      Object.assign(apis, plugin.authorizationApi);
    for (const plugin of this.plugins) {
      plugin.setup?.({
        ...apis,
        ...(options.connection === undefined
          ? {}
          : { connection: options.connection }),
        get grants(): AuthorizationGrantService {
          if (!grantProvider?.grants) {
            throw new Error(
              `Authorization plugin "${plugin.id}" accessed grants without a Grant Provider`,
            );
          }
          return grantProvider.grants;
        },
        resourceTypes: this.resourceTypes,
        compositeResources: this.compositeResources,
        recordAccess: this.recordAccess,
        constraints: this.constraints,
        subjects: this.subjects,
        routes: this.routes,
        use: (middleware): void => {
          this.use(middleware);
        },
        middleware: (): MiddlewareHandler<AuthorizationEnv> =>
          this.middleware(),
      });
    }
  }

  /** Adds a step that resolves the request's principal and subjects. */
  use(middleware: AuthorizationMiddleware): void {
    this.middlewares.push(middleware);
  }

  /** Runs every identity step, then sets `authz` to the request's context. */
  middleware(): MiddlewareHandler<AuthorizationEnv> {
    return async (http, next) => {
      const request = createAuthorizationMiddlewareRequest(http);
      await runAuthorizationMiddlewares(this.middlewares, request, async () => {
        if (!request.principal) {
          throw new Error('Authorization principal was not resolved');
        }
        http.set(
          'authz',
          this.for({
            principal: request.principal,
            subjects: request.subjects.values(),
            ...(request.keyScope ? { keyScope: request.keyScope } : {}),
          }),
        );
        await next();
      });
    };
  }

  /** Subscribes to the Grant Provider's change announcements. */
  onGrantsChanged(listener: AuthorizationGrantsChangedListener): () => void {
    return this.provider.onChange?.(listener) ?? ((): void => {});
  }

  /** Why no credential may hold `action` on `resource`; undefined when a credential may. */
  humanOnly(
    resource: ResourceRef,
    action: string,
  ): AuthorizationTitle | undefined {
    if (resource.type === 'page') return 'Page access requires a person';
    return this.resourceTypes.action(resource, action)?.humanOnly;
  }

  /**
   * Whether a credential's scope covers `action` on `resource`. A composite action whose record scopes the scope sets
   * in a policy that does not expand is not covered: a damaged policy never falls back to the identity's own scopes.
   */
  private keyScopeAllows(
    scope: KeyScope,
    resource: ResourceRef,
    action: string,
  ): boolean {
    if (!scope.allows(resource, action)) return false;
    if (resource.type !== COMPOSITE_RESOURCE_TYPE || !scope.policy) return true;
    const policy = scope.policy(resource, action);
    return (
      policy === undefined ||
      this.compositeResourceRegistry.validateGrant({
        resource,
        action,
        policy,
      }) === undefined
    );
  }

  for(identity: AuthorizationIdentity): AuthorizationContext {
    const constraints = keyScopeConstraints(
      this.constraints.for(identity),
      identity.keyScope,
      this.recordAccess,
    );
    const provider = this.provider.for?.(identity) ?? this.provider;
    const grants = composedGrants(
      provider,
      this.compositeResourceRegistry,
      constraints,
    );
    const request = <TParams>(
      input: AuthorizationCheckRequest<TParams>,
    ): AuthorizationRequest<TParams> =>
      ({
        ...input,
        principal: identity.principal,
        ...(identity.subjects === undefined
          ? {}
          : { subjects: identity.subjects }),
      }) as AuthorizationRequest<TParams>;
    // A scoped credential is checked on the action requested only: the grants a composite action expands into are
    // the composite's business, so its internal checks run unscoped.
    // An action a person's only is denied to any credential, whatever the scope and the holder's grants say.
    // The human-only check comes first, so such an action is always refused with the same reason.
    const outOfScope = (input: AuthorizationCheckRequest<unknown>) => {
      const scope = identity.keyScope;
      if (!scope && identity.principal.type !== 'agent') return undefined;
      const reason = this.humanOnly(input.resource, input.action);
      if (reason !== undefined)
        return humanOnlyDenial(scope?.keyId ?? identity.principal.id, input.resource, input.action, reason);
      return !scope || this.keyScopeAllows(scope, input.resource, input.action)
        ? undefined
        : keyScopeDenial(scope, input.resource, input.action);
    };
    const authorize = async <TParams>(
      input: AuthorizationCheckRequest<TParams>,
    ): Promise<AuthorizationDecision> =>
      outOfScope(input) ??
      (await this.authorizeWithGrants(
        request(input),
        grants,
        constraints,
        true,
        identity.keyScope,
      ));
    return {
      identity,
      ...(provider.resolvedSources
        ? { resolvedGrantSources: () => provider.resolvedSources!() }
        : {}),
      authorize: authorize as AuthorizationContext['authorize'],
      can: async (input) =>
        !outOfScope(input) &&
        (
          await this.authorizeWithGrants(
            request(input),
            grants,
            constraints,
            false,
          )
        ).effect === 'permit',
      require: async (input) => {
        const decision = await authorize(input);
        if (decision.effect !== 'permit') {
          throw new AuthorizationDeniedError(decision);
        }
      },
      snapshot: async () => {
        const unscoped = await this.snapshot(identity, grants, constraints);
        return identity.keyScope
          ? await this.scopedSnapshot(
              identity,
              identity.keyScope,
              unscoped,
              grants,
              constraints,
            )
          : unscoped;
      },
    };
  }

  /**
   * The snapshot of a scoped identity: what it could do without the scope, kept to what the scope covers. A scope
   * that lists its actions is checked action by action, so a holder of everything sees exactly the scope.
   */
  private async scopedSnapshot(
    identity: AuthorizationIdentity,
    scope: KeyScope,
    unscoped: AuthorizationSnapshot,
    grants: AuthorizationGrantService,
    constraints: AccessConstraintService,
  ): Promise<AuthorizationSnapshot> {
    if (scope.permissions === null) {
      if (unscoped.unrestricted) return unscoped;
      return {
        unrestricted: false,
        permissions: unscoped.permissions
          .map((permission) => ({
            resource: permission.resource,
            actions: permission.actions.filter(
              (action) =>
                this.keyScopeAllows(scope, permission.resource, action) &&
                this.humanOnly(permission.resource, action) === undefined,
            ),
          }))
          .filter((permission) => permission.actions.length > 0),
      };
    }
    const checked = await Promise.all(
      scope.permissions.map(async (permission) => ({
        resource: { ...permission.resource },
        actions: (
          await Promise.all(
            permission.actions.map(async (action) =>
              this.keyScopeAllows(scope, permission.resource, action) &&
              this.humanOnly(permission.resource, action) === undefined &&
              (
                await this.authorizeWithGrants<undefined>(
                  { ...identity, resource: permission.resource, action },
                  grants,
                  constraints,
                  false,
                )
              ).effect === 'permit'
                ? action
                : null,
            ),
          )
        )
          .filter((action): action is string => action !== null)
          .sort(),
      })),
    );
    const grouped = new Map<string, AuthorizationPermission>();
    for (const permission of checked) {
      if (permission.actions.length === 0) continue;
      const key = JSON.stringify([
        permission.resource.type,
        permission.resource.id,
      ]);
      const existing = grouped.get(key);
      grouped.set(key, {
        resource: permission.resource,
        actions: [
          ...new Set([...(existing?.actions ?? []), ...permission.actions]),
        ].sort(),
      });
    }
    return {
      unrestricted: false,
      permissions: [...grouped.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([, permission]) => permission),
    };
  }

  private async authorizeWithGrants<TParams>(
    request: AuthorizationRequest<TParams>,
    grants: AuthorizationGrantService,
    constraints: AccessConstraintService,
    resolveConditions = true,
    keyScope?: KeyScope,
  ): Promise<AuthorizationDecision> {
    const handler = resourceTypeHandler(
      this.resourceTypes,
      request.resource.type,
    );
    if (!handler) {
      return deny(
        'UNKNOWN_RESOURCE_TYPE',
        `No resource type "${request.resource.type}" is registered`,
      );
    }
    const stored = request as AuthorizationRequest<unknown>;
    try {
      const unrestricted =
        (await grants.unrestricted?.({
          principal: request.principal,
          ...(request.subjects === undefined
            ? {}
            : { subjects: request.subjects }),
        })) === true;
      const decision = unrestricted
        ? await handler.authorizeUnrestricted(stored)
        : await handler.authorize(stored, { grants, constraints });
      if (
        decision.effect === 'conditional' &&
        decision.conditions === undefined
      ) {
        return deny(
          'INVALID_CONDITIONAL_DECISION',
          `Resource type "${handler.type}" returned a conditional decision without conditions`,
        );
      }
      if (
        !resolveConditions ||
        decision.effect === 'deny' ||
        request.resource.type !== COMPOSITE_RESOURCE_TYPE
      )
        return decision;
      return await this.composeComposite(
        stored,
        decision,
        grants,
        constraints,
        unrestricted ? keyScope : undefined,
      );
    } catch (error) {
      return deny(
        'AUTHORIZATION_HANDLER_FAILED',
        error instanceof Error ? error.message : 'Authorization handler failed',
      );
    }
  }

  /**
   * Checks each grant target a composite action composes, with its grants only. `unrestrictedKey` is the credential of
   * an unrestricted identity: a target whose data scope the credential's policy sets is then checked as if the
   * identity held exactly that policy, so the credential's record scopes restrict it as they restrict anyone else's.
   */
  private async composeComposite(
    request: AuthorizationRequest<unknown>,
    decision: AuthorizationDecision,
    grants: AuthorizationGrantService,
    constraints: AccessConstraintService,
    unrestrictedKey?: KeyScope,
  ): Promise<AuthorizationDecision> {
    const action = this.compositeResourceRegistry.getAction(
      request.resource.id,
      request.action,
    );
    if (!action) return decision;
    const fromThisAction = (
      grant: Awaited<ReturnType<AuthorizationGrantService['resolve']>>[number],
    ): boolean =>
      grant.origin?.resource.type === COMPOSITE_RESOURCE_TYPE &&
      grant.origin.resource.id === request.resource.id &&
      grant.origin.action === request.action;
    const scoped: AuthorizationGrantService = {
      ...grants,
      resolveAll: async (input) =>
        (await grants.resolveAll(input)).filter(fromThisAction),
      resolve: async (input) =>
        (await grants.resolve(input)).filter(fromThisAction),
    };
    const policy = unrestrictedKey?.policy?.(request.resource, request.action);
    const policyScopes: unknown = policy?.scopes;
    const setByKey = (scopeKey: string | undefined) =>
      scopeKey !== undefined &&
      typeof policyScopes === 'object' &&
      policyScopes !== null &&
      Reflect.get(policyScopes, scopeKey) !== undefined;
    let keyed: AuthorizationGrantService | undefined;
    if (unrestrictedKey && policy) {
      const synthetic: AuthorizationGrant = {
        source: { plugin: 'key-scope', id: unrestrictedKey.keyId },
        resource: request.resource,
        action: request.action,
        policy,
      };
      const composed = composedGrants(
        {
          resolve: () => Promise.resolve([synthetic]),
          resolveAll: () => Promise.resolve([synthetic]),
        },
        this.compositeResourceRegistry,
        constraints,
      );
      keyed = {
        resolveAll: async (input) =>
          (await composed.resolveAll(input)).filter(fromThisAction),
        resolve: async (input) =>
          (await composed.resolve(input)).filter(fromThisAction),
      };
    }
    const targets = new Map<
      string,
      { resource: ResourceRef; action: string; keyed: boolean }
    >();
    for (const grant of action.grants)
      for (const entry of grant.actions) {
        const key = JSON.stringify([grant.resource, entry.action]);
        targets.set(key, {
          resource: grant.resource,
          action: entry.action,
          keyed:
            (targets.get(key)?.keyed ?? false) ||
            (keyed !== undefined && setByKey(entry.scopeKey)),
        });
      }
    const checks: CompositeResourceCheck[] = await Promise.all(
      [...targets.values()].map(async ({ keyed: byKey, ...target }) => ({
        ...target,
        decision: await this.authorizeWithGrants(
          {
            principal: request.principal,
            ...(request.subjects === undefined
              ? {}
              : { subjects: request.subjects }),
            ...target,
            params: {
              operation: {
                resource: request.resource.id,
                action: request.action,
              },
            },
          },
          byKey && keyed ? keyed : scoped,
          constraints,
        ),
      })),
    );
    const conditions: CompositeResourceConditions = {
      type: 'composite',
      checks,
    };
    for (const plugin of this.plugins)
      Object.assign(conditions, plugin.composeConditions?.(checks));
    // A denied underlying check becomes a policy that reaches no records.
    return {
      effect: checks.every((check) => check.decision.effect === 'permit')
        ? 'permit'
        : 'conditional',
      conditions,
      reasons: [
        ...decision.reasons,
        ...checks.flatMap((check) => check.decision.reasons),
      ],
    };
  }

  /**
   * Lists exactly the (type, id, action) triples `can()` permits among the
   * identity's expanded grants, so the client never shows what the server
   * refuses.
   */
  private async snapshot(
    identity: AuthorizationIdentity,
    grants: AuthorizationGrantService,
    constraints: AccessConstraintService,
  ): Promise<AuthorizationSnapshot> {
    if ((await grants.unrestricted?.(identity)) === true)
      return { unrestricted: true, permissions: [] };
    const candidates = new Map<
      string,
      { resource: ResourceRef; action: string }
    >();
    for (const grant of await grants.resolveAll(identity))
      candidates.set(
        JSON.stringify([grant.resource.type, grant.resource.id, grant.action]),
        {
          resource: { type: grant.resource.type, id: grant.resource.id },
          action: grant.action,
        },
      );
    const permitted = await Promise.all(
      [...candidates.values()].map(async (candidate) => ({
        candidate,
        permitted:
          (
            await this.authorizeWithGrants<undefined>(
              { ...identity, ...candidate },
              grants,
              constraints,
              false,
            )
          ).effect === 'permit',
      })),
    );
    const grouped = new Map<
      string,
      { resource: ResourceRef; actions: Set<string> }
    >();
    for (const { candidate, permitted: allowed } of permitted) {
      if (!allowed) continue;
      const key = JSON.stringify([
        candidate.resource.type,
        candidate.resource.id,
      ]);
      const permission = grouped.get(key) ?? {
        resource: candidate.resource,
        actions: new Set<string>(),
      };
      permission.actions.add(candidate.action);
      grouped.set(key, permission);
    }
    return {
      unrestricted: false,
      permissions: [...grouped.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([, permission]) => ({
          resource: permission.resource,
          actions: [...permission.actions].sort(),
        })),
    };
  }

  private installApis(): void {
    for (const plugin of this.plugins) {
      for (const [name, api] of Object.entries(plugin.authorizationApi ?? {})) {
        if (name in this) {
          throw new Error(
            `Authorization API already registered: ${name} (plugin: ${plugin.id})`,
          );
        }
        Object.defineProperty(this, name, {
          configurable: false,
          enumerable: true,
          writable: false,
          value: api,
        });
      }
    }
  }
}

/** The decision for a check outside the credential's scope: denied before any grant is read. */
function keyScopeDenial(
  scope: KeyScope,
  resource: ResourceRef,
  action: string,
): AuthorizationDecision {
  return deny(
    'KEY_SCOPE',
    `The credential ${scope.keyId} is not scoped to ${resource.type}:${resource.id}.${action}`,
  );
}

/** The decision for an action no credential may hold. */
function humanOnlyDenial(
  keyId: string,
  resource: ResourceRef,
  action: string,
  reason: AuthorizationTitle,
): AuthorizationDecision {
  return {
    effect: 'deny',
    reasons: [
      {
        code: 'KEY_HUMAN_ONLY',
        message: `${resource.type}:${resource.id}.${action} is a person's only; the credential ${keyId} may not take it`,
        details: { keyId, reason },
      },
    ],
  };
}

/**
 * The identity's rule constraints, plus the record scopes a credential's scope sets on a composite action: each one
 * restricts that branch the way a restriction rule does, so the credential reaches at most what both allow.
 */
function keyScopeConstraints(
  base: AccessConstraintService,
  scope: KeyScope | undefined,
  recordAccess: Pick<RecordAccessRegistry, 'get'>,
): AccessConstraintService {
  const policyOf = scope?.policy?.bind(scope);
  if (!scope || (!policyOf && !scope.personless)) return base;
  // A credential that acts as no person gets no records a rule adds by counting from the principal.
  const counted = (constraint: AccessConstraint): boolean =>
    constraint.effect === 'expand' &&
    constraint.selection.type === 'recordAccess' &&
    recordAccess.get(constraint.selection.key)?.personal === true;
  return {
    resolve: async (input) => {
      const resolved = await base.resolve(input);
      const own = scope.personless
        ? resolved.filter((constraint) => !counted(constraint))
        : resolved;
      if (input.scopeKey === undefined || !policyOf) return own;
      const selection = keyScopeSelection(
        policyOf(input.resource, input.action),
        input.scopeKey,
      );
      if (!selection) return own;
      const restriction: AccessConstraint = {
        source: { plugin: 'key-scope', id: scope.keyId },
        effect: 'restrict',
        selection,
      };
      return [...own, restriction];
    },
  };
}

/** The records a credential's policy keeps for one data scope; undefined when it keeps the identity's own. */
function keyScopeSelection(
  policy:
    { readonly type: string; readonly [key: string]: unknown } | undefined,
  scopeKey: string,
): RecordSelection | undefined {
  if (policy?.type !== COMPOSITE_RESOURCE_TYPE) return undefined;
  const scopes: unknown = policy.scopes;
  if (typeof scopes !== 'object' || scopes === null) return undefined;
  const value: unknown = Reflect.get(scopes, scopeKey);
  if (value === undefined) return undefined;
  // A value that does not parse reaches nothing, so a damaged scope only narrows.
  if (value === '') return { type: 'records', ids: [] };
  if (typeof value === 'string') return { type: 'recordAccess', key: value };
  try {
    return parseRecordSelection(value);
  } catch {
    return { type: 'records', ids: [] };
  }
}

function deny(code: string, message: string): AuthorizationDecision {
  return { effect: 'deny', reasons: [{ code, message }] };
}

function missingGrantService(): AuthorizationGrantService {
  return {
    resolve(): Promise<never> {
      return Promise.reject(new Error('Authorization has no Grant Provider'));
    },
    resolveAll(): Promise<never> {
      return Promise.reject(new Error('Authorization has no Grant Provider'));
    },
  };
}

export function createAuthorization<
  const TPlugins extends readonly AuthorizationPlugin[],
  TConnection = unknown,
>(
  options: CreateAuthorizationOptions<TPlugins, TConnection>,
): Authorization & AuthorizationPluginApis<TPlugins> {
  return new Authorization(options) as Authorization &
    AuthorizationPluginApis<TPlugins>;
}
