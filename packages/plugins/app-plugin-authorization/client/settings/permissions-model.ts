import type {
  AuthorizationCheck,
  AuthorizationOptionsResponse,
  PermissionGrant,
} from '../authorization-client.js';
import type {
  PermissionGrants,
  PermissionMenuNode,
  PermissionNotice,
  PermissionObject,
  PermissionSettingsPage,
  PermissionValue,
} from '../components/permission-editor.js';
import { capFollowers } from '../components/permission-editor-model.js';

export type CatalogResource =
  AuthorizationOptionsResponse['sections'][number]['subsections'][number]['resources'][number];

/** The editor's action id: the stored resource and action, so a draft maps back without a lookup table. */
export const permissionRowId = (
  resource: { type: string; id: string },
  action: string,
): string => JSON.stringify([resource.type, resource.id, action]);

/** "Use default rules": the role adds no records. Stored as an empty scope, which a select cannot hold. */
export const NO_SCOPE = '__none__';
/** A stored scope value the editor does not know, such as a plugin's own policy; saving keeps it unchanged. */
export const PRESERVED_SCOPE = '__preserved__';
export const CUSTOM_FILTER = 'customFilter';

export interface PermissionScopeBinding {
  readonly key: string;
  readonly collection: string;
  readonly fields: readonly string[];
  /** Hidden scopes keep their stored value. */
  readonly visible: boolean;
  /**
   * The editor id of the View action this scope follows: its own object's View, or another object's View for a scope
   * on that object's records. Unset in the draft means that View's stored value.
   */
  readonly follows?: string | undefined;
  readonly defaultValue: string;
}

export interface PermissionBinding {
  readonly aliases?: readonly AuthorizationCheck[];
  readonly resource: { readonly type: string; readonly id: string };
  readonly action: string;
  readonly view: boolean;
  readonly scopes: readonly PermissionScopeBinding[];
}

export interface PermissionWorkspace {
  /** What a role sees in the sidebar. */
  readonly menus: readonly PermissionMenuNode[];
  /** What a role may do, set once per object. */
  readonly objects: readonly PermissionObject[];
  /** System settings pages and their settings objects, set in their own tab; their entries are not menus. */
  readonly settings: readonly PermissionSettingsPage[];
  /** Every editable action by editor id. */
  readonly bindings: ReadonlyMap<string, PermissionBinding>;
  /** The pages each menu's checkbox opens: stored as page access, independently of every object's actions. */
  readonly menuPages: ReadonlyMap<string, readonly string[]>;
  /** The operations each menu turns on when it is checked, from the actions' `defaultFor`, by menu id. */
  readonly menuDefaults: Readonly<Record<string, readonly string[]>>;
}

/** Custom filters by `filterKey(action, scope)`, the part of a scope value a select cannot carry. */
export type PermissionFilters = Readonly<Record<string, unknown>>;

export const filterKey = (actionId: string, scope: string): string =>
  JSON.stringify([actionId, scope]);

function storedAction(
  grants: readonly PermissionGrant[],
  resource: { type: string; id: string },
  action: string,
) {
  return grants
    .find(
      (grant) =>
        grant.resource.type === resource.type &&
        grant.resource.id === resource.id,
    )
    ?.actions.find((entry) => entry.action === action);
}

/** Prefer the current policy for display, but keep each stored grant until the action changes. */
function boundAction(
  grants: readonly PermissionGrant[],
  binding: PermissionBinding,
) {
  const current = storedAction(grants, binding.resource, binding.action);
  if (current) return current;
  for (const alias of binding.aliases ?? []) {
    const entry = storedAction(grants, alias.resource, alias.action);
    if (entry) return entry;
  }
  return undefined;
}

function storedScopes(
  entry: ReturnType<typeof storedAction>,
): Readonly<Record<string, unknown>> {
  const scopes = entry?.policy?.scopes;
  return scopes && typeof scopes === 'object'
    ? (scopes as Record<string, unknown>)
    : {};
}

/** The select value of a stored scope. */
export function scopeSelection(value: unknown): string {
  if (value == null || value === '') return NO_SCOPE;
  if (typeof value === 'string') return value;
  if (
    typeof value === 'object' &&
    Reflect.get(value, 'type') === 'recordAccess' &&
    typeof Reflect.get(value, 'key') === 'string'
  )
    return String(Reflect.get(value, 'key'));
  return PRESERVED_SCOPE;
}

const filterOf = (value: unknown): unknown => {
  const params: unknown =
    value && typeof value === 'object'
      ? Reflect.get(value, 'params')
      : undefined;
  return params && typeof params === 'object'
    ? Reflect.get(params, 'filter')
    : undefined;
};

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
}

/** A value with object keys sorted at every level, so key order never makes two equal values differ. */
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonical(Reflect.get(value, key))]),
  );
}

/**
 * Whether two custom filters hold the same conditions. The filter form reads a single stored condition and applies it
 * as a group of one, and stored keys may come in any order; neither changes which records match.
 */
export function sameFilter(a: unknown, b: unknown): boolean {
  const group = (value: unknown): unknown =>
    value &&
    typeof value === 'object' &&
    Reflect.get(value, 'kind') === 'condition'
      ? { kind: 'group', logic: 'and', items: [value] }
      : value;
  return same(canonical(group(a)), canonical(group(b)));
}

/** The editor draft of stored grants, with the custom filters it cannot carry in a select. */
export function draftFromGrants(
  grants: readonly PermissionGrant[],
  workspace: PermissionWorkspace,
): { readonly draft: PermissionValue; readonly filters: PermissionFilters } {
  const draft: Record<string, { scopes?: Record<string, string> }> = {};
  const filters: Record<string, unknown> = {};
  for (const [id, binding] of workspace.bindings) {
    const entry = boundAction(grants, binding);
    if (!entry) continue;
    const stored = storedScopes(entry);
    const scopes: Record<string, string> = {};
    for (const scope of binding.scopes) {
      if (!scope.visible) continue;
      const value = stored[scope.key];
      // A follower stored with the value of the View it follows, while that View is granted, follows it.
      const view = scope.follows
        ? workspace.bindings.get(scope.follows)
        : undefined;
      const viewEntry = view ? boundAction(grants, view) : undefined;
      if (
        view &&
        viewEntry &&
        same(value, storedScopes(viewEntry)[view.scopes[0]?.key ?? ''])
      )
        continue;
      // The View it follows is not granted: the stored value is shown as it is, and saving keeps it unless changed.
      const selection = scopeSelection(value);
      scopes[scope.key] = selection;
      if (selection === CUSTOM_FILTER)
        filters[filterKey(id, scope.key)] = filterOf(value);
    }
    draft[id] = Object.keys(scopes).length ? { scopes } : {};
  }
  // A menu is checked when any of its pages opens; saving it unchanged keeps each page's grant as stored.
  const menus = [...workspace.menuPages]
    .filter(([, pages]) =>
      pages.some((page) =>
        storedAction(grants, { type: 'page', id: page }, 'access'),
      ),
    )
    .map(([menu]) => menu);
  return { draft: { menus, grants: draft }, filters };
}

function storedValue(
  selection: string,
  original: unknown,
  filter: unknown,
): unknown {
  if (selection === NO_SCOPE) return '';
  if (selection === PRESERVED_SCOPE) return original;
  if (selection === CUSTOM_FILTER)
    return { type: 'recordAccess', key: CUSTOM_FILTER, params: { filter } };
  // Keep a stored value's parameters when the choice is unchanged.
  return scopeSelection(original) === selection ? original : selection;
}

/**
 * Stored grants for a draft. Actions the editor does not show and unchanged scopes are kept exactly as stored. Followers
 * store a copy of the value of the View they follow, which may be another object's; while that View is off they keep
 * their stored value, and a new one reaches no records. A menu checked or unchecked in the editor opens or closes all its pages, whatever the
 * objects' actions are; an unchanged menu keeps its pages' grants as stored. Hidden scopes of a granted action are kept.
 */
export function grantsFromDraft(
  value: PermissionValue,
  filters: PermissionFilters,
  original: readonly PermissionGrant[],
  workspace: PermissionWorkspace,
): readonly PermissionGrant[] {
  const draft = value.grants;
  const resolved = new Map<string, Readonly<Record<string, unknown>>>();
  // Two Views may follow each other through extra scopes; one being resolved is not followed again.
  const resolving = new Set<string>();
  const scopesOf = (id: string): Readonly<Record<string, unknown>> => {
    const cached = resolved.get(id);
    if (cached) return cached;
    resolving.add(id);
    const binding = workspace.bindings.get(id)!;
    const entry = boundAction(original, binding);
    const stored = storedScopes(entry);
    const chosen = draft[id]?.scopes ?? {};
    // Keys the catalog does not declare for this action, such as a plugin's own, are kept as stored.
    const scopes: Record<string, unknown> = { ...stored };
    for (const scope of binding.scopes) {
      const original = stored[scope.key];
      // A hidden scope of an action already granted is kept exactly, a missing key and null included; only an action
      // turned on now gets the declared initial value.
      if (!scope.visible) {
        if (!entry) scopes[scope.key] = scope.defaultValue;
        continue;
      }
      const selection = chosen[scope.key];
      // Unchanged since it was read: the stored value is kept exactly, parameters, unknown values and a missing key
      // included, so opening a role and saving it, or only renaming it, never rewrites a scope.
      const unchanged =
        entry !== undefined &&
        selection !== undefined &&
        selection === scopeSelection(original) &&
        (selection !== CUSTOM_FILTER ||
          sameFilter(filters[filterKey(id, scope.key)], filterOf(original)));
      if (unchanged) {
        if (!(scope.key in stored)) delete scopes[scope.key];
        continue;
      }
      // The View it follows is off. A value stored by a seed or the API is kept above until an administrator turns
      // that View on and picks another; a new action has none to keep and reaches no records until that View is on.
      if (
        scope.follows &&
        workspace.bindings.has(scope.follows) &&
        !draft[scope.follows]
      ) {
        scopes[scope.key] =
          entry && selection === undefined && scope.key in stored
            ? original
            : storedValue(NO_SCOPE, original, undefined);
        continue;
      }
      if (selection === undefined && scope.follows) {
        const view = workspace.bindings.get(scope.follows);
        const viewScope = view?.scopes[0]?.key;
        if (
          view &&
          viewScope &&
          draft[scope.follows] &&
          !resolving.has(scope.follows)
        ) {
          scopes[scope.key] = scopesOf(scope.follows)[viewScope];
          continue;
        }
      }
      scopes[scope.key] = storedValue(
        selection ?? scopeSelection(scope.defaultValue),
        original,
        filters[filterKey(id, scope.key)] ?? filterOf(original),
      );
    }
    resolving.delete(id);
    resolved.set(id, scopes);
    return scopes;
  };

  const next = new Map<string, PermissionGrant>();
  for (const grant of original)
    next.set(JSON.stringify([grant.resource.type, grant.resource.id]), {
      resource: grant.resource,
      actions: [...grant.actions],
    });
  const write = (
    resource: { type: string; id: string },
    action: string,
    entry: PermissionGrant['actions'][number] | undefined,
  ): void => {
    const key = JSON.stringify([resource.type, resource.id]);
    const grant = next.get(key) ?? {
      resource: { type: resource.type, id: resource.id },
      actions: [],
    };
    // An existing action keeps its place, so saving an unchanged role stores the same list.
    const index = grant.actions.findIndex((item) => item.action === action);
    const actions = grant.actions.filter((item) => item.action !== action);
    if (entry) actions.splice(index === -1 ? actions.length : index, 0, entry);
    next.set(key, { ...grant, actions });
  };

  for (const [id, binding] of workspace.bindings) {
    const existing = boundAction(original, binding);
    const enabled = Boolean(draft[id]);
    if (!enabled && !existing) continue;
    const scopes = enabled && binding.scopes.length ? scopesOf(id) : undefined;
    // Unrelated saves must neither promote a legacy grant nor collapse distinct stored policies.
    if (
      enabled &&
      existing &&
      (!scopes || same(storedScopes(existing), scopes))
    )
      continue;

    // The server unions all spellings. A revoked action or a narrowed scope must not survive through an alias.
    for (const alias of binding.aliases ?? [])
      write(alias.resource, alias.action, undefined);
    write(
      binding.resource,
      binding.action,
      enabled
        ? {
            action: binding.action,
            ...(scopes
              ? { policy: { ...existing?.policy, type: 'composite', scopes } }
              : {}),
          }
        : undefined,
    );
  }
  for (const [menu, pages] of workspace.menuPages) {
    const visible = value.menus.includes(menu);
    // A menu whose checkbox the administrator did not change keeps each of its pages' grants as stored, even when only
    // some of them open; checking or unchecking it opens or closes all of them.
    const wasVisible = pages.some((page) =>
      storedAction(original, { type: 'page', id: page }, 'access'),
    );
    if (visible === wasVisible) continue;
    for (const page of pages) {
      const resource = { type: 'page', id: page };
      const existing = storedAction(original, resource, 'access');
      write(
        resource,
        'access',
        visible ? (existing ?? { action: 'access' }) : undefined,
      );
    }
  }
  return [...next.values()].filter((grant) => grant.actions.length);
}

/**
 * Apply custom filter conditions to a scope. New conditions on a scope others follow cannot be shown to be wider or
 * narrower than before, so followers not provably narrower go back to following it, as when View narrows, and the
 * notices name them. Applying the same conditions again, even written as a group of one or with keys in another order,
 * changes nothing; saving keeps every untouched scope as stored.
 */
export function applyFilter(
  objects: readonly PermissionObject[],
  value: PermissionValue,
  filters: PermissionFilters,
  actionId: string,
  slotId: string,
  filter: unknown,
): {
  readonly value: PermissionValue;
  readonly filters: PermissionFilters;
  readonly notices: readonly PermissionNotice[];
} {
  const key = filterKey(actionId, slotId);
  // The same conditions, however the form wrote them, keep the filter as it was, so nothing is rewritten on save.
  if (sameFilter(filters[key], filter)) return { value, filters, notices: [] };
  const next = { ...filters, [key]: filter };
  const change = capFollowers(objects, value.grants, actionId, slotId);
  return change.notices.length
    ? {
        value: { menus: value.menus, grants: change.grants },
        filters: next,
        notices: change.notices,
      }
    : { value, filters: next, notices: [] };
}

/** The first enabled scope whose custom filter has no conditions yet; it must be configured before saving. */
export function unconfiguredFilter(
  draft: PermissionGrants,
  filters: PermissionFilters,
  workspace: PermissionWorkspace,
): { readonly action: string; readonly scope: string } | undefined {
  for (const [id, binding] of workspace.bindings) {
    if (!draft[id]) continue;
    for (const scope of binding.scopes) {
      if (draft[id]?.scopes?.[scope.key] !== CUSTOM_FILTER) continue;
      const filter = filters[filterKey(id, scope.key)];
      if (filter === null || !['object', 'boolean'].includes(typeof filter))
        return { action: id, scope: scope.key };
    }
  }
  return undefined;
}

/** Whether two drafts store the same thing, to tell a real change from an edit that was undone. */
export function sameGrants(
  a: readonly PermissionGrant[],
  b: readonly PermissionGrant[],
): boolean {
  const normalize = (grants: readonly PermissionGrant[]) =>
    grants
      .map((grant) => ({
        resource: grant.resource,
        actions: [...grant.actions].sort((x, y) =>
          x.action.localeCompare(y.action),
        ),
      }))
      .filter((grant) => grant.actions.length)
      .sort((x, y) =>
        JSON.stringify(x.resource).localeCompare(JSON.stringify(y.resource)),
      );
  return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
}
