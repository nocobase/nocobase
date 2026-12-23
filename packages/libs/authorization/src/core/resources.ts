import type { AccessCheck } from './access.js';
import {
  CompositeResourceRegistry,
  type CompositeResourceAction,
  type CompositeResourceGrantInput,
  type InvalidGrant,
  type CompositeResource,
} from './composite.js';
import type {
  ResourceTypeRegistry,
  ResourceActionMetadata,
} from './resource-types.js';
import type { AuthorizationTitle } from './titles.js';
import type { AuthorizationIdentity, ResourceRef } from './types.js';

export interface AuthorizationSurface {
  readonly id: string;
  readonly agentDefaultVisible?: boolean;
  readonly beforeAuthorize?: (input: {
    actor: AuthorizationIdentity;
    /** Check prerequisites outside this surface for the current actor only. */
    authz: {
      can(
        check: AccessCheck | readonly AccessCheck[],
        actor?: AuthorizationIdentity,
      ): Promise<boolean>;
    };
  }) =>
    | { allow: boolean; reason?: string }
    | Promise<{ allow: boolean; reason?: string }>;
}

export class SurfaceRegistry {
  private readonly entries = new Map<string, AuthorizationSurface>();
  constructor() {
    this.register({ id: 'app', agentDefaultVisible: true });
    this.register({ id: 'settings', agentDefaultVisible: false });
  }
  register(surface: AuthorizationSurface): void {
    if (!surface.id.trim() || this.entries.has(surface.id))
      throw new TypeError(`Invalid or duplicate surface: ${surface.id}`);
    this.entries.set(surface.id, Object.freeze({ ...surface }));
  }
  get(id: string): AuthorizationSurface | undefined {
    return this.entries.get(id);
  }
  list(): readonly AuthorizationSurface[] {
    return [...this.entries.values()];
  }
}

export interface ResourceScope {
  readonly slot: string;
  readonly on: 'read' | 'update' | 'delete' | 'create';
  readonly fields?: '*' | readonly string[];
  /** Nested permission trees are compiled and validated by the host database authorizer. */
  readonly relations?: false | Readonly<Record<string, object>>;
}
export interface ResourceAction extends ResourceActionMetadata {
  readonly requires?: readonly string[];
  readonly defaultFor?: readonly string[];
  readonly on?: ResourceScope['on'];
  readonly scopes?: readonly ResourceScope[];
}
export interface LegacyAlias {
  readonly type: string;
  readonly id: string;
  /** Old action names mapped to their current names. Omit to preserve all names. */
  readonly actions?: Readonly<Record<string, string>>;
}
export interface ResourceDefinition {
  readonly id: string;
  readonly surface?: string;
  readonly title: AuthorizationTitle;
  readonly description?: AuthorizationTitle;
  readonly collection?: string;
  readonly collections?: Readonly<Record<string, string>>;
  /** Slot whose records are picked by KeyScope.objects(id). Defaults to a unique collection named id. */
  readonly objectSlot?: string;
  readonly recordAccess?: readonly string[];
  readonly humanOnly?: AuthorizationTitle;
  /**
   * The pages the actions are shown with in a role editor; it changes no decision. `linkPage: false` lists them there
   * for reference only, since they work without the page. `autoOpen: true` makes the editor open a settings page along
   * with any action of this resource it turns on, instead of offering to open it.
   */
  readonly usedOn?: readonly (
    string | { page: string; linkPage?: boolean; autoOpen?: boolean }
  )[];
  readonly legacyAliases?: readonly LegacyAlias[];
  readonly actions: Readonly<Record<string, ResourceAction>>;
}
export interface ResourceReference {
  readonly type: 'resource';
  readonly id: string;
}

function defaultOperation(name: string): ResourceScope['on'] {
  if (name === 'create' || name === 'delete') return name;
  if (name === 'view' || name === 'read') return 'read';
  return 'update';
}

function bindings(
  def: ResourceDefinition,
  name: string,
  action: ResourceAction,
): readonly ResourceScope[] {
  if (def.collection) {
    if (action.scopes)
      throw new TypeError('Explicit scopes require collections');
    return [{ slot: def.collection, on: action.on ?? defaultOperation(name) }];
  }
  if (action.on || (action.scopes && !def.collections))
    throw new TypeError('An action needs a matching collection binding');
  return action.scopes ?? [];
}

const key = (resource: ResourceRef, action: string) =>
  JSON.stringify([resource.type, resource.id, action]);

/** Compile the public declaration into the same scope and grant format used by the database plugin. */
export class ResourceRegistry {
  private readonly entries = new Map<string, ResourceDefinition>();
  private readonly projections = new Map<string, CompositeResource>();
  private readonly aliases = new Map<string, AccessCheck<'resource'>>();
  private readonly legacy = new Map<string, AccessCheck[]>();
  private readonly registry: CompositeResourceRegistry;
  private readonly listeners: ((def: ResourceDefinition) => void)[] = [];

  constructor(
    types: ResourceTypeRegistry,
    private readonly surfaces: SurfaceRegistry,
    onInvalidGrant?: (grant: InvalidGrant) => void,
  ) {
    this.registry = new CompositeResourceRegistry(
      types,
      onInvalidGrant,
      'resource',
    );
  }
  onDefine(listener: (def: ResourceDefinition) => void): void {
    this.entries.forEach(listener);
    this.listeners.push(listener);
  }
  define(input: ResourceDefinition): ResourceReference {
    const def = structuredClone({ ...input, surface: input.surface ?? 'app' });
    const { id, surface, collection, collections, actions } = def;
    if (!id.trim() || id === '*' || this.entries.has(id))
      throw new TypeError(`Invalid or duplicate resource: ${id}`);
    if (!this.surfaces.get(surface))
      throw new TypeError(`Unknown authorization surface: ${surface}`);
    if (
      (collection !== undefined && (!collection.trim() || collections)) ||
      (collections && !Object.keys(collections).length)
    )
      throw new TypeError('Declare either collection or collections');
    if (def.objectSlot !== undefined) {
      if (
        !def.objectSlot.trim() ||
        !collections ||
        !Object.hasOwn(collections, def.objectSlot)
      )
        throw new TypeError(`Unknown object slot: ${id}.${def.objectSlot}`);
    } else if (collections) {
      const matches = Object.keys(collections).filter(
        (slot) => collections[slot] === id,
      );
      if (matches.length === 1) def.objectSlot = matches[0];
    }
    const validating = new Set<string>();
    const complete = new Set<string>();
    const validate = (name: string): void => {
      if (complete.has(name)) return;
      if (!Object.hasOwn(actions, name) || validating.has(name))
        throw new TypeError(
          `Unknown or circular action requirement: ${id}.${name}`,
        );
      validating.add(name);
      for (const dependency of actions[name].requires ?? [])
        validate(dependency);
      validating.delete(name);
      complete.add(name);
    };
    const projection: CompositeResource = {
      name: id,
      title: def.title,
      description: def.description,
      usedOn: def.usedOn?.map((page) =>
        typeof page === 'string' ? page : page.page,
      ),
      actions: Object.entries(actions).map(([name, action]) => {
        validate(name);
        const scopes = bindings(def, name, action);
        const humanOnly = def.humanOnly ?? action.humanOnly;
        const { on: _on, scopes: _scopes, ...metadata } = action;
        return {
          ...metadata,
          name,
          title: action.title ?? name,
          ...(humanOnly !== undefined ? { humanOnly } : {}),
          dataScopes: scopes
            .filter((s) => s.on !== 'create')
            .map(({ slot }) => ({
              key: slot,
              title: slot,
              options: def.recordAccess,
            })),
          grants: scopes.map(({ slot, on, fields, relations }) => {
            const table =
              collection ??
              (collections && Object.hasOwn(collections, slot)
                ? collections[slot]
                : undefined);
            if (!table || !slot)
              throw new TypeError(`Unknown collection slot: ${id}.${slot}`);
            return {
              resource: { type: 'database.collection', id: table },
              actions: [
                {
                  action: on,
                  ...(on === 'create' ? {} : { scopeKey: slot }),
                  policy: {
                    type: 'database',
                    fields: fields ?? '*',
                    relations: relations ?? false,
                  },
                },
              ],
            };
          }),
        };
      }),
    };
    const aliases = new Map<string, AccessCheck<'resource'>>();
    for (const alias of def.legacyAliases ?? []) {
      if (
        !alias.id ||
        !alias.type ||
        alias.type === 'resource' ||
        alias.type === 'page'
      )
        throw new TypeError('Invalid resource alias');
      for (const [old, action] of Object.entries(
        alias.actions ??
          Object.fromEntries(Object.keys(actions).map((name) => [name, name])),
      )) {
        const k = key(alias, old);
        if (
          this.aliases.has(k) ||
          aliases.has(k) ||
          !Object.hasOwn(actions, action)
        )
          throw new TypeError(`Invalid or ambiguous legacy action: ${old}`);
        aliases.set(k, { resource: { type: 'resource', id }, action });
      }
    }
    this.registry.define(projection);
    this.projections.set(id, projection);
    this.entries.set(id, def);
    for (const [k, check] of aliases) {
      this.aliases.set(k, check);
      const [type, oldId, action] = JSON.parse(k) as string[];
      const target = key(check.resource, check.action);
      this.legacy.set(target, [
        ...(this.legacy.get(target) ?? []),
        { resource: { type, id: oldId }, action },
      ]);
    }
    for (const listener of this.listeners) listener(def);
    return { type: 'resource', id };
  }
  get(id: string): ResourceDefinition | undefined {
    return this.entries.get(id);
  }
  list(): readonly ResourceDefinition[] {
    return [...this.entries.values()];
  }
  projection(id: string): CompositeResource | undefined {
    return this.projections.get(id);
  }
  getAction(id: string, action: string): CompositeResourceAction | undefined {
    return this.registry.getAction(id, action);
  }
  /** Resolve the one-slot grant builder shorthand before comparing or enforcing a credential scope. */
  normalizePolicy(
    id: string,
    action: string,
    policy: import('./grants.js').AuthorizationPolicy,
  ): import('./grants.js').AuthorizationPolicy {
    const bindings = this.getAction(id, action)?.dataScopes;
    const scopes = policy.scopes;
    if (
      bindings?.length !== 1 ||
      bindings[0].key === id ||
      !scopes ||
      typeof scopes !== 'object' ||
      Array.isArray(scopes) ||
      Object.keys(scopes).length !== 1 ||
      !Object.hasOwn(scopes, id)
    )
      return policy;
    return {
      ...policy,
      scopes: { [bindings[0].key]: Reflect.get(scopes, id) as unknown },
    };
  }
  validateGrant(grant: CompositeResourceGrantInput): string | undefined {
    return this.registry.validateGrant(grant);
  }
  normalize<T extends AccessCheck>(check: T): T | AccessCheck<'resource'> {
    return this.aliases.get(key(check.resource, check.action)) ?? check;
  }
  aliasesFor(check: AccessCheck): readonly AccessCheck[] {
    return this.legacy.get(key(check.resource, check.action)) ?? [];
  }
  expand(
    grant: import('./grants.js').AuthorizationGrant,
  ): readonly import('./grants.js').AuthorizationGrant[] {
    return this.registry.expandOrSkip(grant).slice(1);
  }
}
