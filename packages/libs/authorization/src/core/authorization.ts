import type { RepositoryPolicy } from '@nocobase/repository-input/internal/policy';
import type { AccessCheck } from './access.js';
import { ResourceRegistry, SurfaceRegistry } from './resources.js';
import {
  resourceDecision,
  denied,
  type ResourcePolicies,
} from './resource-policy.js';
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
import {
  ResourceTypeRegistry,
  resourceTypeHandler,
  type ResourceActionRisk,
} from './resource-types.js';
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
  /** Bypasses grant checks. Explicit surface exclusions still apply. */
  readonly unrestricted: boolean;
  readonly permissions: readonly AuthorizationPermission[];
  /** Explicit exclusions take precedence over unrestricted and wildcard grants. */
  readonly denied?: readonly AuthorizationPermission[];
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
  policy(action: AccessCheck): Promise<RepositoryPolicy>;
  policies(action: AccessCheck): Promise<ResourcePolicies>;
  /** Checks action availability without materializing row policies. */
  can<TParams = undefined>(
    request:
      | AuthorizationCheckRequest<TParams>
      | readonly AuthorizationCheckRequest<TParams>[],
  ): Promise<boolean>;
  /** Throws `AuthorizationDeniedError` unless the decision is `permit`. */
  require<TParams = undefined>(
    request:
      | AuthorizationCheckRequest<TParams>
      | readonly AuthorizationCheckRequest<TParams>[],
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
  readonly resources: ResourceRegistry;
  readonly surfaces: SurfaceRegistry = new SurfaceRegistry();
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
    this.resources = new ResourceRegistry(
      this.resourceTypes,
      this.surfaces,
      options.onInvalidGrant,
    );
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
        resources: this.resources,
        surfaces: this.surfaces,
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
        guard: this.guard.bind(this),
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

  /** Action availability only. Handlers for bound actions must apply policy() or policies(). */
  guard(
    check: AccessCheck | readonly AccessCheck[],
  ): MiddlewareHandler<AuthorizationEnv> {
    const identity = this.middleware();
    return async (http, next) => {
      const run = async () => {
        if (!(await http.var.authz.can(check)))
          throw new AuthorizationDeniedError(denied('AUTHORIZATION_DENIED'));
        await next();
      };
      if (http.var.authz) return run();
      return identity(http, run);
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
    const canonical = this.resources.normalize({ resource, action });
    return (
      this.resourceTypes.action(canonical.resource, canonical.action)
        ?.humanOnly ?? this.resourceTypes.action(resource, action)?.humanOnly
    );
  }

  /** How much harm `action` on `resource` can do, as it is declared; undefined for an ordinary action. */
  risk(resource: ResourceRef, action: string): ResourceActionRisk | undefined {
    const canonical = this.resources.normalize({ resource, action });
    return (
      this.resourceTypes.action(canonical.resource, canonical.action)?.risk ??
      this.resourceTypes.action(resource, action)?.risk
    );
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
    if (resource.type === 'resource') {
      const def = this.resources.get(resource.id);
      // A picked record cannot safely be assigned to an arbitrary table.
      if (
        def?.collections &&
        !def.objectSlot &&
        scope.objects(resource.id) !== 'all'
      )
        return false;
    }
    if (!scope.policy) return true;
    if (resource.type === 'resource')
      return !this.resources.validateGrant({
        resource,
        action,
        policy: scope.policy(resource, action),
      });
    if (resource.type !== COMPOSITE_RESOURCE_TYPE) return true;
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
    const scope = aliasScope(identity.keyScope, this.resources);
    const constraints = keyScopeConstraints(
      this.constraints.for(identity),
      scope,
      this.resources,
      this.recordAccess,
    );
    const provider = this.provider.for?.(identity) ?? this.provider;
    let normalized: Promise<readonly AuthorizationGrant[]> | undefined;
    const base = composedGrants(
      {
        resolve: provider.resolve.bind(provider),
        // A renamed composite must not also contribute its previous, ungated collection grants.
        resolveAll: () =>
          (normalized ??= provider.resolveAll(identity).then((all) =>
            all.map((grant) => {
              const check = this.resources.normalize(grant);
              return check === grant ? grant : { ...grant, ...check };
            }),
          )),
        ...(provider.unrestricted
          ? { unrestricted: provider.unrestricted.bind(provider) }
          : {}),
      },
      this.compositeResourceRegistry,
      constraints,
    );
    const grants: AuthorizationGrantService = {
      ...base,
      resolve: async (input) => {
        const direct = await base.resolve(input);
        if (input.resource.type !== 'resource') return direct;
        const aliases = this.resources.aliasesFor(input);
        const legacy = await Promise.all(
          aliases.map((alias) => provider.resolve({ ...input, ...alias })),
        );
        return [
          ...direct,
          ...legacy.flat().map((grant) => ({
            ...grant,
            resource: input.resource,
            action: input.action,
          })),
        ];
      },
    };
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
    const outOfScope = (input: AccessCheck) => {
      if (!scope && identity.principal.type !== 'agent') return undefined;
      const reason = this.humanOnly(input.resource, input.action);
      if (reason !== undefined)
        return humanOnlyDenial(
          scope?.keyId ?? identity.principal.id,
          input.resource,
          input.action,
          reason,
        );
      // A credential that follows its holder was never given a high-risk action by name.
      if (
        scope?.permissions === null &&
        this.risk(input.resource, input.action) === 'high'
      )
        return highRiskDenial(scope, input.resource, input.action);
      return !scope || this.keyScopeAllows(scope, input.resource, input.action)
        ? undefined
        : keyScopeDenial(scope, input.resource, input.action);
    };
    const gates = new Map<string, Promise<AuthorizationDecision | undefined>>();
    const gate = (
      surface: string,
    ): Promise<AuthorizationDecision | undefined> => {
      let result = gates.get(surface);
      if (!result) {
        const hook = this.surfaces.get(surface)?.beforeAuthorize;
        result = Promise.resolve().then(async () => {
          if (!hook) return undefined;
          const verdict = await hook({
            actor: identity,
            authz: {
              can: async (input, actor = identity) => {
                if (actor !== identity)
                  throw new TypeError(
                    'Surface checks require the current actor',
                  );
                return (
                  (await any<undefined>(input, false, surface)).effect ===
                  'permit'
                );
              },
            },
          });
          return verdict.allow === true
            ? undefined
            : denied(verdict.reason ?? 'SURFACE_DENIED');
        });
        gates.set(surface, result);
      }
      return result;
    };
    const decisions = new Map<string, Promise<AuthorizationDecision>>();
    const evaluate = async <TParams>(
      input: AuthorizationCheckRequest<TParams>,
      full: boolean,
      fromSurface?: string,
    ): Promise<AuthorizationDecision> => {
      const check = { ...input, ...this.resources.normalize(input) };
      const outside = outOfScope(check);
      if (outside) return outside;
      if (check.resource.type !== 'resource')
        return this.authorizeWithGrants(
          request(check),
          grants,
          constraints,
          full,
          scope,
        );
      const id = check.resource.id;
      const def = this.resources.get(id);
      if (!def || !Object.hasOwn(def.actions, check.action))
        return denied('UNKNOWN_RESOURCE_ACTION');
      const surface = def.surface ?? 'app';
      // A hook must never wait on its own in-flight promise, including via a legacy alias.
      if (surface === fromSurface)
        throw new Error(`Circular surface check: ${surface}`);
      const blocked = await gate(surface);
      if (blocked) return blocked;
      const key = JSON.stringify([id, check.action, full]);
      let result = decisions.get(key);
      if (!result) {
        result = Promise.resolve().then(async () => {
          for (const required of def.actions[check.action].requires ?? []) {
            const dependency = await evaluate(
              { ...check, action: required },
              false,
            );
            if (dependency.effect !== 'permit') return dependency;
          }
          const access = full
            ? await evaluate(check, false)
            : await this.authorizeWithGrants(
                request(check),
                grants,
                constraints,
                false,
                scope,
              );
          if (
            !full ||
            access.effect !== 'permit' ||
            !this.resources.getAction(id, check.action)?.grants.length
          )
            return access;
          return resourceDecision(
            check,
            identity,
            this.resources,
            this.recordAccess,
            grants,
            constraints,
            (target, scoped) =>
              this.authorizeWithGrants(target, scoped, constraints),
            (checks) =>
              this.plugins
                .map((plugin) => plugin.composeConditions?.(checks)?.database)
                .find(Boolean),
          );
        });
        decisions.set(key, result);
      }
      return result;
    };
    const any = async <TParams>(
      input:
        | AuthorizationCheckRequest<TParams>
        | readonly AuthorizationCheckRequest<TParams>[],
      full: boolean,
      fromSurface?: string,
    ) => {
      let result = denied('EMPTY_CHECK');
      for (const check of 'resource' in input ? [input] : input) {
        result = await evaluate(check, full, fromSurface);
        if (result.effect === 'permit') break;
      }
      return result;
    };
    const policies = async (check: AccessCheck): Promise<ResourcePolicies> => {
      const result = await evaluate<undefined>(check, true);
      if (
        result.effect !== 'conditional' ||
        result.conditions?.type !== 'resource' ||
        !result.conditions.policies
      )
        throw new AuthorizationDeniedError(
          result.effect === 'deny' ? result : denied('NO_RECORD_ACCESS'),
        );
      return result.conditions.policies as ResourcePolicies;
    };
    const context: AuthorizationContext = {
      identity,
      ...(provider.resolvedSources
        ? { resolvedGrantSources: () => provider.resolvedSources!() }
        : {}),
      authorize: ((input: AuthorizationCheckRequest<unknown>) =>
        evaluate(input, true)) as AuthorizationContext['authorize'],
      can: async (input) => (await any(input, false)).effect === 'permit',
      require: async (input) => {
        const result = await any(input, true);
        if (result.effect !== 'permit')
          throw new AuthorizationDeniedError(result);
      },
      policies,
      policy: async (input) => {
        const check = this.resources.normalize(input);
        const table =
          check.resource.type === 'resource' &&
          this.resources.get(check.resource.id)?.collection;
        if (!table)
          throw new AuthorizationDeniedError(
            denied('SINGLE_COLLECTION_REQUIRED'),
          );
        return (await policies(check))[table];
      },
      snapshot: async () => {
        const unrestricted = await grants.unrestricted?.(identity);
        const machine = scope || identity.principal.type === 'agent';
        if (unrestricted && !machine) {
          const exclusions: AuthorizationPermission[] = [];
          for (const def of this.resources.list()) {
            const resource = { type: 'resource', id: def.id };
            if (await gate(def.surface ?? 'app')) {
              exclusions.push({ resource, actions: Object.keys(def.actions) });
              for (const action of Object.keys(def.actions))
                for (const alias of this.resources.aliasesFor({
                  resource,
                  action,
                }))
                  exclusions.push({
                    resource: alias.resource,
                    actions: [alias.action],
                  });
            }
          }
          return {
            unrestricted: true,
            permissions: [],
            ...(exclusions.length ? { denied: exclusions } : {}),
          };
        }
        const candidates: AccessCheck[] = [];
        if (scope?.permissions) {
          for (const { resource, actions } of scope.permissions)
            for (const action of actions)
              candidates.push(this.resources.normalize({ resource, action }));
        } else if (unrestricted) {
          for (const type of this.resourceTypes.list()) {
            for (const item of type.items?.list() ?? [
              { id: '*', actions: type.actions },
            ]) {
              for (const action of item.actions)
                candidates.push({
                  resource: { type: type.type, id: item.id },
                  action: action.name,
                });
            }
          }
        } else candidates.push(...(await grants.resolveAll(identity)));
        const unique = new Map<string, AccessCheck>();
        for (const { resource, action } of candidates) {
          const targets =
            resource.type === 'resource' && resource.id === '*'
              ? this.resources
                  .list()
                  .map(({ id }) => ({ type: 'resource', id }))
              : [resource];
          for (const target of targets)
            unique.set(JSON.stringify([target.type, target.id, action]), {
              resource: target,
              action,
            });
        }
        const grouped = new Map<string, AuthorizationPermission>();
        await Promise.all(
          [...unique.values()].map(async (candidate) => {
            if (!(await context.can(candidate))) return;
            const { resource, action } = candidate;
            const k = JSON.stringify([resource.type, resource.id]);
            grouped.set(k, {
              resource,
              actions: [...(grouped.get(k)?.actions ?? []), action].sort(),
            });
          }),
        );
        return {
          unrestricted: false,
          permissions: [...grouped.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([, p]) => p),
        };
      },
    };
    return context;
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

/** The decision for a high-risk action asked by a credential that follows its holder. */
function highRiskDenial(
  scope: KeyScope,
  resource: ResourceRef,
  action: string,
): AuthorizationDecision {
  return deny(
    'KEY_HIGH_RISK',
    `${resource.type}:${resource.id}.${action} is high risk; the credential ${scope.keyId} follows its holder and must be given it explicitly`,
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
function aliasScope(
  scope: KeyScope | undefined,
  resources: ResourceRegistry,
): KeyScope | undefined {
  if (!scope) return undefined;
  const original = (resource: ResourceRef, action: string) =>
    [{ resource, action }, ...resources.aliasesFor({ resource, action })].find(
      (item) => scope.allows(item.resource, item.action),
    );
  return {
    ...scope,
    allows: (resource, action) => !!original(resource, action),
    objects: (business) => {
      const selections = [
        business,
        ...(resources.get(business)?.legacyAliases ?? []).map(
          (alias) => alias.id,
        ),
      ]
        .map((id) => scope.objects(id))
        .filter((value) => value !== 'all');
      return selections.length
        ? selections.reduce((ids, next) =>
            ids.filter((id) => next.includes(id)),
          )
        : 'all';
    },
    policy: (resource, action) => {
      const item = original(resource, action);
      const policy = item && scope.policy?.(item.resource, item.action);
      if (!policy || resource.type !== 'resource') return policy;
      return resources.normalizePolicy(resource.id, action, policy);
    },
  };
}

function keyScopeConstraints(
  base: AccessConstraintService,
  scope: KeyScope | undefined,
  resources: ResourceRegistry,
  recordAccess: Pick<RecordAccessRegistry, 'get'>,
): AccessConstraintService {
  const policyOf = scope?.policy?.bind(scope);
  if (!scope) return base;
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
      if (input.scopeKey === undefined) return own;
      const selection = keyScopeSelection(
        policyOf?.(input.resource, input.action),
        input.scopeKey,
      );
      const restrictions: AccessConstraint[] = [];
      const restrict = (value: RecordSelection) =>
        restrictions.push({
          source: { plugin: 'key-scope', id: scope.keyId },
          effect: 'restrict',
          selection: value,
        });
      if (selection) restrict(selection);
      // Legacy composites have no binding between a business record source and a slot.
      if (input.resource.type === 'resource') {
        const def = resources.get(input.resource.id);
        if ((def?.collection ?? def?.objectSlot) === input.scopeKey) {
          const objects = scope.objects(input.resource.id);
          if (objects !== 'all') restrict({ type: 'records', ids: objects });
        }
      }
      return [...own, ...restrictions];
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
