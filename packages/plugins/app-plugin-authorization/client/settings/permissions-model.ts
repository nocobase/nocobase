import type {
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
import {
  capFollowers,
  CUSTOM_FILTER,
  filterKey,
  filterSignature,
  sameFilter,
  type PermissionFilters,
} from '../components/permission-editor-model.js';

export { CUSTOM_FILTER, filterKey, sameFilter, type PermissionFilters };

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

export interface PermissionScopeBinding {
  readonly key: string;
  readonly collection: string;
  readonly fields: readonly string[];
  /** Hidden scopes keep their stored value. */
  readonly visible: boolean;
  /**
   * The editor id of the View action this scope follows: its own object's View, or another object's View for a scope
   * on that object's records. Unset in the draft means "Same as view": that View's value when the draft is stored.
   */
  readonly follows?: string | undefined;
  readonly defaultValue: string;
}

export interface PermissionBinding {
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

/**
 * The editor draft of stored grants, with the custom filters it cannot carry in a select. Every visible scope reads as the
 * value it stores, even one equal to the View it could follow: what is stored does not say whether it followed View, and
 * guessing so would widen it when View widens.
 */
export function draftFromGrants(
  grants: readonly PermissionGrant[],
  workspace: PermissionWorkspace,
): { readonly draft: PermissionValue; readonly filters: PermissionFilters } {
  const draft: Record<string, { scopes?: Record<string, string> }> = {};
  const filters: Record<string, unknown> = {};
  for (const [id, binding] of workspace.bindings) {
    const entry = storedAction(grants, binding.resource, binding.action);
    if (!entry) continue;
    const stored = storedScopes(entry);
    const scopes: Record<string, string> = {};
    for (const scope of binding.scopes) {
      if (!scope.visible) continue;
      const value = stored[scope.key];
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
 * on "Same as view"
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
  // The scopes below name their own stored value `original`.
  const before = original;
  const resolved = new Map<string, Readonly<Record<string, unknown>>>();
  // Two Views may follow each other through extra scopes; one being resolved is not followed again.
  const resolving = new Set<string>();
  const scopesOf = (id: string): Readonly<Record<string, unknown>> => {
    const cached = resolved.get(id);
    if (cached) return cached;
    resolving.add(id);
    const binding = workspace.bindings.get(id)!;
    const entry = storedAction(original, binding.resource, binding.action);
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
      // Set to the scope its View stored: that value's parameters, or one the editor cannot read, come with it.
      const view = scope.follows
        ? workspace.bindings.get(scope.follows)
        : undefined;
      const viewStored = view
        ? storedScopes(storedAction(before, view.resource, view.action))[
            view.scopes[0]?.key ?? ''
          ]
        : undefined;
      const source =
        view &&
        selection !== undefined &&
        scopeSelection(original) !== selection &&
        scopeSelection(viewStored) === selection
          ? viewStored
          : original;
      scopes[scope.key] = storedValue(
        selection ?? scopeSelection(scope.defaultValue),
        source,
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
    const existing = storedAction(original, binding.resource, binding.action);
    if (!draft[id]) {
      write(binding.resource, binding.action, undefined);
      continue;
    }
    if (!binding.scopes.length) {
      write(
        binding.resource,
        binding.action,
        existing ?? { action: binding.action },
      );
      continue;
    }
    const scopes = scopesOf(id);
    write(
      binding.resource,
      binding.action,
      existing && same(storedScopes(existing), scopes)
        ? existing
        : {
            action: binding.action,
            policy: { ...existing?.policy, type: 'composite', scopes },
          },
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

/** The objects with a key of each scope's custom filter, so the editor tells two custom filters apart. */
export function withConfiguredFilters(
  objects: readonly PermissionObject[],
  filters: PermissionFilters,
): readonly PermissionObject[] {
  return objects.map((object) => ({
    ...object,
    actions: object.actions.map((action) =>
      action.scopes
        ? {
            ...action,
            scopes: action.scopes.map((slot) => ({
              ...slot,
              configured: {
                ...slot.configured,
                [CUSTOM_FILTER]: filterSignature(
                  filters[filterKey(action.id, slot.id)],
                ),
              },
            })),
          }
        : action,
    ),
  }));
}

/**
 * What `values` holds beside the draft for scopes set to `kind`, such as custom filter conditions, after the draft
 * changed: a follower that took its View's scope as its own takes a copy of what that View holds, so changing View later
 * does not reach it. `unset` stands for a View that holds nothing yet; without it nothing is copied from such a View.
 */
export function copyFollowed<T>(
  before: PermissionGrants,
  after: PermissionGrants,
  values: Readonly<Record<string, T>>,
  workspace: PermissionWorkspace,
  kind: string,
  unset?: T,
): Readonly<Record<string, T>> {
  let next = values;
  for (const [id, binding] of workspace.bindings)
    for (const scope of binding.scopes) {
      const view = scope.follows;
      const slot = view
        ? workspace.bindings.get(view)?.scopes[0]?.key
        : undefined;
      if (!view || !slot) continue;
      const is = (grants: PermissionGrants, action: string, key: string) =>
        grants[action]?.scopes?.[key] === kind;
      // Only one that just took it: set to it now, or capped because View just changed to it.
      if (
        !is(after, id, scope.key) ||
        !is(after, view, slot) ||
        (is(before, id, scope.key) && is(before, view, slot))
      )
        continue;
      const held = values[filterKey(view, slot)] ?? unset;
      if (held !== undefined && held !== null)
        next = { ...next, [filterKey(id, scope.key)]: held };
    }
  return next;
}

/**
 * Apply custom filter conditions to a scope. New conditions on a scope others follow cannot be shown to be wider or
 * narrower than before, so followers with a value of their own not provably inside them take a copy of the new
 * conditions, as when View narrows, and the notices name them. Applying the same conditions again, even written as a
 * group of one or with keys in another order, changes nothing; saving keeps every untouched scope as stored.
 */
export function applyFilter(
  objects: readonly PermissionObject[],
  value: PermissionValue,
  filters: PermissionFilters,
  actionId: string,
  slotId: string,
  filter: unknown,
  workspace: PermissionWorkspace,
): {
  readonly value: PermissionValue;
  readonly filters: PermissionFilters;
  readonly notices: readonly PermissionNotice[];
} {
  const key = filterKey(actionId, slotId);
  // The same conditions, however the form wrote them, keep the filter as it was, so nothing is rewritten on save.
  if (sameFilter(filters[key], filter)) return { value, filters, notices: [] };
  const next: Record<string, unknown> = { ...filters, [key]: filter };
  const change = capFollowers(
    withConfiguredFilters(objects, next),
    value.grants,
    actionId,
    slotId,
  );
  if (!change.notices.length) return { value, filters: next, notices: [] };
  for (const [id, binding] of workspace.bindings)
    for (const scope of binding.scopes)
      if (
        scope.follows === actionId &&
        change.grants[id]?.scopes?.[scope.key] === CUSTOM_FILTER
      )
        next[filterKey(id, scope.key)] = filter;
  return {
    value: { menus: value.menus, grants: change.grants },
    filters: next,
    notices: change.notices,
  };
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
