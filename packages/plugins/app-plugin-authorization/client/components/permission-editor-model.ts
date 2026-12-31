/**
 * Rules of the permission editor, kept free of rendering so hosts and tests can apply them directly.
 *
 * Menus and data permissions are separate. A menu only decides whether its entry shows in the sidebar. What a role may
 * see and do is set once per business object, whichever menus use it: data scope is chosen on the object's View
 * action, and other actions follow it ("Same as view") or keep a scope of their own, never wider. Pages may declare
 * the objects they use; that only produces reference tags and a warning when a checked menu would open empty, and never
 * grants anything. Every function returns a new value and never mutates its input.
 */
import type { ReactNode } from 'react';

export type PermissionRisk = 'sensitive' | 'high';

/** The record access every other scope is inside, whatever a slot declares. */
export const ALL_RECORDS = 'allRecords';
/** The scope whose records are decided by conditions kept beside the draft, by {@link filterKey}. */
export const CUSTOM_FILTER = 'customFilter';

/** Conditions of custom filters by `filterKey(action, scope)`, the part of a scope a select cannot carry. */
export type PermissionFilters = Readonly<Record<string, unknown>>;

export const filterKey = (actionId: string, scope: string): string =>
  JSON.stringify([actionId, scope]);

export interface PermissionScopeOption {
  readonly value: string;
  readonly label: string;
  /** Listed but not selectable, such as a scope wider than what the person giving it holds. */
  readonly disabled?: boolean | undefined;
}

export interface PermissionScopeSlot {
  readonly warning?: string;
  readonly id: string;
  /** Shown before the select when an action has several scopes, such as the registered title of a related object. */
  readonly label?: string | undefined;
  /** Ordered from the widest to the narrowest. A follower slot may omit them and reuse the View options. */
  readonly options?: readonly PermissionScopeOption[] | undefined;
  /** The value an enabled action uses before anyone picks one. Defaults to the first option. */
  readonly defaultValue?: string | undefined;
  /**
   * Follows the View scope of the same object: unset means "Same as view", which changes with View. A value of its own,
   * equal to View's or narrower, stays as it is when View widens. An
   * action id follows the first scope of that action instead. It may name another object's View, such as a Contacts
   * action reading customers following Customers' View, so an object's data scope is set in one place. That View is
   * then a requirement of the action: turning the action on turns it on, and turning it off asks before turning the
   * action off too, so the slot never falls back to a wider scope of its own.
   */
  readonly followsView?: boolean | string | undefined;
  /**
   * On a slot others follow: for each value, the values provably narrower than it. When set, only these pairs count
   * as narrower; otherwise the option order does, widest first. Use it when options filter different things, such as
   * a region and a confidentiality flag, so neither contains the other.
   */
  readonly narrower?: Readonly<Record<string, readonly string[]>> | undefined;
  /** Extra controls for the selected value, such as a custom filter. */
  readonly configuration?: ReactNode;
  /**
   * For values whose records depend on more than the value, such as the conditions of a custom filter: a key of what this
   * slot holds for them, or null while that is not set yet. Two slots with the same value and different keys reach
   * different records. Values left out mean the same records everywhere.
   */
  readonly configured?: Readonly<Record<string, string | null>> | undefined;
}

export interface PermissionAction {
  /** Unique across the editor; used as the key of the draft. */
  readonly id: string;
  readonly label: string;
  readonly description?: string | undefined;
  /** The object's View action: listed first and owns the object's data scope. */
  readonly view?: boolean | undefined;
  /** A business operation such as a state transition, listed after the basic ones below a thin divider. */
  readonly business?: boolean | undefined;
  readonly scopes?: readonly PermissionScopeSlot[] | undefined;
  /** Actions that must be on for this one to work, in any object. Defaults to the object's View action. */
  readonly requires?: readonly string[] | undefined;
  /** Risky actions are never turned on by Enable all or as a requirement. They carry no tag. */
  readonly risk?: PermissionRisk | undefined;
  /** Managed by the application: shown but not editable. */
  readonly managed?: boolean | undefined;
  /**
   * Why only a person may take this action, for an editor of what a credential such as an API key may do. Set with
   * `managed`, which keeps it off: it shows greyed out, tagged as a person's only, with this reason.
   */
  readonly humanOnly?: string | undefined;
  /** No longer in effect, such as a key's action its owner has lost: shown struck through in a read-only editor. */
  readonly lapsed?: boolean | undefined;
  /** A short warning shown while the action is on, such as what a high-risk setting lets a person do. */
  readonly warning?: string | undefined;
}

/** A business object, such as Customers: the one place its actions and data scope are set. */
export interface PermissionObject {
  readonly id: string;
  readonly label: string;
  /** The internal id shown with "Show permission IDs", such as `resource:orders`. */
  readonly code?: string | undefined;
  readonly description?: string | undefined;
  /** The heading it is listed under, such as the plugin or module that registers it. */
  readonly group?: string | undefined;
  readonly actions: readonly PermissionAction[];
  /** A notice under the action list, such as a warning about granting access to others. */
  readonly notice?: ReactNode;
  /** A line always shown under the actions, such as the ones the person giving a key does not hold. */
  readonly footnote?: ReactNode;
  /** The titles of the pages its actions are used on; an empty list says it is used on none. Absent: not known. */
  readonly usedOn?: readonly string[] | undefined;
}

/** A settings page and the actions it uses. Bound actions can carry data scopes. */
export interface PermissionSettingsPage {
  readonly id: string;
  readonly label: string;
  /** The internal ids shown with "Show permission IDs", such as the page id it opens. */
  readonly code?: string | undefined;
  readonly description?: string | undefined;
  /**
   * A heading row to list it under. System settings lists its pages flat, in menu order, so only an editor that groups
   * its pages itself sets one.
   */
  readonly group?: string | undefined;
  /**
   * Where the page sits in the settings menu: the submenus above it, such as `AI`, and the module whose tab it is, such as
   * `Roles & permissions`, outermost first. A top-level page has none.
   */
  readonly parentPath?: readonly string[] | undefined;
  /** The settings objects the page uses; several are listed under their own labels. */
  readonly objects: readonly PermissionObject[];
  /**
   * Objects shown with the page only for reference (`usedOn: { page, linkPage: false }`), such as a policy of
   * personal settings: their actions work without opening the page, so no "page not open" warning is raised.
   */
  readonly unlinked?: readonly string[] | undefined;
  /** The actions opening the page turns on, as their resources declare with `defaultFor`. */
  readonly defaults?: readonly string[] | undefined;
  /** A capability with no settings page of its own: it has actions and no Open page entry. */
  readonly standalone?: boolean | undefined;
}

/** Objects a page uses, by object id. Only for reference tags and the empty-page warning; it grants nothing. */
export interface PermissionMenuUses {
  /** The objects the page lists; without View on any of them the page opens empty. */
  readonly primary?: readonly string[] | undefined;
  /** Objects the page also shows, such as the customer of a contract. */
  readonly related?: readonly string[] | undefined;
}

/** A sidebar entry. A node with children is a group whose checkbox checks or clears all of them. */
export interface PermissionMenuNode {
  readonly id: string;
  readonly label: string;
  /** The internal id shown with "Show permission IDs", such as the page id it stores. */
  readonly code?: string | undefined;
  readonly description?: string | undefined;
  /** Every signed-in user sees it; the checkbox is fixed. The string explains why. */
  readonly public?: boolean | string | undefined;
  readonly children?: readonly PermissionMenuNode[] | undefined;
  readonly uses?: PermissionMenuUses | undefined;
  /**
   * The entry has no menu permission of its own and shows while this action is on, such as a settings page guarded
   * by reading its resource. Its checkbox is read-only: checking menus never changes an object's permissions, so the
   * editor points to the object instead.
   */
  readonly opensWith?: string | undefined;
}

export interface PermissionGrant {
  /** Chosen values by scope slot id. A follower slot without a value is "Same as view". */
  readonly scopes?: Readonly<Record<string, string>> | undefined;
}

/** Enabled actions: an action id is present exactly when the action is on. */
export type PermissionGrants = Readonly<Record<string, PermissionGrant>>;

/** The draft: checked menus and enabled actions, edited and stored independently. */
export interface PermissionValue {
  /** Ids of checked menus, leaves only. Public menus and menus that open with an action are not listed. */
  readonly menus: readonly string[];
  readonly grants: PermissionGrants;
}

export type PermissionObjectState = 'full' | 'partial' | 'off';

export interface PermissionObjectStatus {
  readonly state: PermissionObjectState;
  readonly enabled: number;
  readonly total: number;
}

export type PermissionCheckState = 'checked' | 'unchecked' | 'mixed';

export type PermissionNotice =
  | {
      /** Followers not provably inside the new View scope, now set to that scope as a value of their own. */
      readonly kind: 'scope-reset';
      readonly view: string;
      readonly actions: readonly string[];
    }
  | {
      /** Actions turned on because something that was turned on requires them. */
      readonly kind: 'auto-enabled';
      readonly actions: readonly string[];
    }
  | {
      /**
       * Actions that stayed off because they need others that are never turned on automatically: `actions` are risky
       * ones the user can turn on first, with their ids in `ids`, and `managed` are managed by the application (or
       * unknown) and cannot be turned on here.
       */
      readonly kind: 'missing-requirement';
      readonly blocked: readonly string[];
      readonly actions: readonly string[];
      readonly ids: readonly string[];
      readonly managed: readonly string[];
    }
  | {
      /** Nothing was turned off because actions managed by the application need these. */
      readonly kind: 'managed-dependent';
      readonly actions: readonly string[];
    };

export interface PermissionChange {
  readonly grants: PermissionGrants;
  readonly notices: readonly PermissionNotice[];
}

/** A checked menu whose page would open empty, with one of the objects it lists: View on any of them fills it. */
export interface PermissionMenuWarning {
  readonly menu: PermissionMenuNode;
  readonly object: PermissionObject;
  /** The action that makes the page show data, normally the object's View. */
  readonly action: PermissionAction;
}

/** The higher of two risk levels, such as the table's and the server's for one action; none when neither says. */
export function higherRisk(
  ...risks: readonly (PermissionRisk | null | undefined)[]
): PermissionRisk | undefined {
  if (risks.includes('high')) return 'high';
  if (risks.includes('sensitive')) return 'sensitive';
  return undefined;
}

// Business objects

export function viewActionOf(
  object: PermissionObject,
): PermissionAction | undefined {
  return object.actions.find((action) => action.view);
}

/** View first, then basic actions, then business actions, keeping the caller's order within each. */
export function orderedActions(object: PermissionObject): {
  readonly basic: readonly PermissionAction[];
  readonly business: readonly PermissionAction[];
} {
  const view = object.actions.filter((action) => action.view);
  return {
    basic: [
      ...view,
      ...object.actions.filter((action) => !action.view && !action.business),
    ],
    business: object.actions.filter(
      (action) => !action.view && action.business,
    ),
  };
}

export function findAction(
  objects: readonly PermissionObject[],
  id: string,
):
  | { readonly object: PermissionObject; readonly action: PermissionAction }
  | undefined {
  for (const object of objects) {
    const action = object.actions.find((item) => item.id === id);
    if (action) return { object, action };
  }
  return undefined;
}

export function requirementsOf(
  object: PermissionObject,
  action: PermissionAction,
): readonly string[] {
  const view = viewActionOf(object);
  const own =
    action.requires ?? (view && view.id !== action.id ? [view.id] : []);
  // A slot following another object's View reads that object's records within its scope: without that View it would
  // have no scope to follow, so it requires it. Turning the View off then asks before turning this action off too.
  const followed = (action.scopes ?? []).flatMap((slot) =>
    typeof slot.followsView === 'string' &&
    slot.followsView !== action.id &&
    !object.actions.some((item) => item.id === slot.followsView) &&
    !own.includes(slot.followsView)
      ? [slot.followsView]
      : [],
  );
  return followed.length ? [...own, ...followed] : own;
}

function viewSlotOf(object: PermissionObject): PermissionScopeSlot | undefined {
  return viewActionOf(object)?.scopes?.[0];
}

interface Leader {
  readonly object: PermissionObject;
  readonly action: PermissionAction;
  readonly slot: PermissionScopeSlot;
}

/**
 * The action and slot a follower follows: the object's View, or the action its `followsView` names, in this object or
 * among `objects`. With `grants`, a leader in another object counts only while it is on.
 */
function leaderOf(
  object: PermissionObject,
  slot: PermissionScopeSlot | undefined,
  objects: readonly PermissionObject[] = [],
  grants?: PermissionGrants,
): Leader | undefined {
  if (slot && !slot.followsView) return undefined;
  let owner = object;
  let action: PermissionAction | undefined;
  if (typeof slot?.followsView === 'string') {
    const id = slot.followsView;
    action = object.actions.find((item) => item.id === id);
    if (!action) {
      const found = findAction(objects, id);
      if (!found || (grants && !grants[id])) return undefined;
      ({ object: owner, action } = found);
    }
  } else action = viewActionOf(object);
  const leader = action?.scopes?.[0];
  return action && leader && leader !== slot
    ? { object: owner, action, slot: leader }
    : undefined;
}

/** The other object whose View a follower slot follows, while that View is on; undefined for its own object's. */
export function followedObject(
  object: PermissionObject,
  slot: PermissionScopeSlot,
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
): PermissionObject | undefined {
  const leader = leaderOf(object, slot, objects, grants);
  return leader && leader.object !== object ? leader.object : undefined;
}

/**
 * The object whose View a follower slot follows while that View is off: the slot then has no scope to follow, keeps the
 * value it has, stored or default, and cannot be changed until that View is on. Undefined for other slots.
 */
export function blockedLeaderObject(
  object: PermissionObject,
  slot: PermissionScopeSlot,
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
): PermissionObject | undefined {
  const leader = leaderOf(object, slot, objects);
  return leader && !grants[leader.action.id] ? leader.object : undefined;
}

/**
 * Whether a slot's extra controls, such as a custom filter, are read-only because the slot follows a View, its own or
 * another object's, on or off. A follower's scope is set by picking from its options; a stored configuration on it is
 * shown as it is but cannot be edited into one wider than what it follows.
 */
export function configurationLocked(
  object: PermissionObject,
  slot: PermissionScopeSlot,
  objects?: readonly PermissionObject[],
): boolean {
  return Boolean(leaderOf(object, slot, objects));
}

export function slotOptions(
  object: PermissionObject,
  slot: PermissionScopeSlot,
  objects?: readonly PermissionObject[],
): readonly PermissionScopeOption[] {
  if (slot.followsView && !slot.options?.length)
    return leaderOf(object, slot, objects)?.slot.options ?? [];
  return slot.options ?? [];
}

/** The value a slot has, the default for one nobody picked yet. Undefined for a follower that follows View. */
export function ownScopeValue(
  object: PermissionObject,
  grants: PermissionGrants,
  action: PermissionAction,
  slot: PermissionScopeSlot,
  objects?: readonly PermissionObject[],
): string | undefined {
  const value = grants[action.id]?.scopes?.[slot.id];
  if (value !== undefined) return value;
  if (slot.followsView && leaderOf(object, slot, objects, grants))
    return undefined;
  return slot.defaultValue ?? slotOptions(object, slot, objects)[0]?.value;
}

/**
 * The current value of the scope a follower slot follows; the object's View scope without a slot. Undefined when
 * there is no scoped leader.
 */
export function viewScopeValue(
  object: PermissionObject,
  grants: PermissionGrants,
  slot?: PermissionScopeSlot,
  objects?: readonly PermissionObject[],
): string | undefined {
  const view = viewActionOf(object);
  const viewSlot = view?.scopes?.[0];
  const leader = slot
    ? leaderOf(object, slot, objects, grants)
    : view && viewSlot
      ? { object, action: view, slot: viewSlot }
      : undefined;
  return leader
    ? ownScopeValue(leader.object, grants, leader.action, leader.slot, objects)
    : undefined;
}

/** The scope that actually applies to an action slot, resolving "Same as view". */
export function effectiveScopeValue(
  object: PermissionObject,
  grants: PermissionGrants,
  action: PermissionAction,
  slot: PermissionScopeSlot,
  objects?: readonly PermissionObject[],
): string | undefined {
  return (
    ownScopeValue(object, grants, action, slot, objects) ??
    (slot.followsView
      ? viewScopeValue(object, grants, slot, objects)
      : undefined)
  );
}

/** Whether a leader slot lists a value among its options. */
function listed(leader: PermissionScopeSlot, value: string): boolean {
  return (leader.options ?? []).some((option) => option.value === value);
}

/** Whether `value` is provably narrower than `than` on a leader slot: its declared pairs, else its option order. */
function isNarrower(
  leader: PermissionScopeSlot,
  value: string,
  than: string,
): boolean {
  if (value === than) return false;
  // Every scope is inside All records, one the leader does not list included.
  if (than === ALL_RECORDS) return true;
  if (!listed(leader, value) || !listed(leader, than)) return false;
  if (leader.narrower) return leader.narrower[than]?.includes(value) ?? false;
  const options = leader.options ?? [];
  const rank = (key: string): number =>
    options.findIndex((option) => option.value === key);
  return rank(value) > rank(than);
}

/**
 * Whether a follower may take the current scope of the View it follows as a value of its own. Not while that scope still
 * waits for its configuration, such as a custom filter without conditions: there is nothing to take yet.
 */
export function viewScopeReady(
  object: PermissionObject,
  grants: PermissionGrants,
  slot: PermissionScopeSlot,
  objects?: readonly PermissionObject[],
): boolean {
  const leader = leaderOf(object, slot, objects, grants);
  const current = viewScopeValue(object, grants, slot, objects);
  return (
    leader !== undefined &&
    current !== undefined &&
    leader.slot.configured?.[current] !== null
  );
}

/** The label of the scope a follower follows; the object's View scope without a slot. For "Same as view (X)". */
export function viewScopeLabel(
  object: PermissionObject,
  grants: PermissionGrants,
  slot?: PermissionScopeSlot,
  objects?: readonly PermissionObject[],
): string | undefined {
  const value = viewScopeValue(object, grants, slot, objects);
  if (value === undefined) return undefined;
  const leader = slot
    ? leaderOf(object, slot, objects, grants)?.slot
    : viewSlotOf(object);
  return (
    leader?.options?.find((option) => option.value === value)?.label ?? value
  );
}

/** The View scope's options, widest first, for the note that explains the scope rule. */
export function viewScopeOptions(
  object: PermissionObject,
): readonly PermissionScopeOption[] {
  return viewSlotOf(object)?.options ?? [];
}

/**
 * Options of a follower that are provably narrower than the scope it follows, offered besides "Same as view". Both
 * sides are judged by the leader's options; an option the leader does not list is never offered.
 */
export function narrowerOptions(
  object: PermissionObject,
  grants: PermissionGrants,
  slot: PermissionScopeSlot,
  objects?: readonly PermissionObject[],
): readonly PermissionScopeOption[] {
  const leader = leaderOf(object, slot, objects, grants);
  const current = viewScopeValue(object, grants, slot, objects);
  if (!leader || current === undefined) return [];
  return slotOptions(object, slot, objects).filter((option) =>
    isNarrower(leader.slot, option.value, current),
  );
}

export function objectStatus(
  object: PermissionObject,
  grants: PermissionGrants,
): PermissionObjectStatus {
  const total = object.actions.length;
  const enabled = object.actions.filter((action) => grants[action.id]).length;
  const state: PermissionObjectState =
    enabled === 0 ? 'off' : enabled === total ? 'full' : 'partial';
  return { state, enabled, total };
}

/** Objects with at least one action on, of all objects. */
export function objectCount(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
): { readonly enabled: number; readonly total: number } {
  return {
    enabled: objects.filter((object) =>
      object.actions.some((action) => grants[action.id]),
    ).length,
    total: objects.length,
  };
}

/** Objects whose group, name, description, or action names or descriptions match. */
export function filterObjects(
  objects: readonly PermissionObject[],
  query: string,
): readonly PermissionObject[] {
  const search = query.trim().toLocaleLowerCase();
  if (!search) return objects;
  const matches = (value: string | undefined): boolean =>
    Boolean(value?.toLocaleLowerCase().includes(search));
  return objects.filter(
    (object) =>
      matches(object.label) ||
      matches(object.group) ||
      matches(object.description) ||
      object.actions.some(
        (action) => matches(action.label) || matches(action.description),
      ),
  );
}

function labelsOf(
  objects: readonly PermissionObject[],
  ids: Iterable<string>,
): string[] {
  return [...ids].map((id) => findAction(objects, id)?.action.label ?? id);
}

/**
 * Enabled actions that require these ones, directly or not. Those managed by the application cannot be turned off,
 * so their presence blocks turning these off.
 */
export function dependentsOf(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  ids: readonly string[],
): readonly PermissionAction[] {
  const off = new Set(ids);
  const result: PermissionAction[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const object of objects)
      for (const action of object.actions) {
        if (off.has(action.id) || !grants[action.id]) continue;
        if (requirementsOf(object, action).some((id) => off.has(id))) {
          off.add(action.id);
          result.push(action);
          changed = true;
        }
      }
  }
  return result;
}

interface RequirementClosureOptions {
  readonly excludeRisky?: boolean | undefined;
  readonly explicit?: ReadonlySet<string> | undefined;
}

/**
 * What turning one action on also turns on, following requirements transitively, even through ones already on; and
 * the requirements that are off and cannot be turned on automatically (high-risk ones outside an explicit selection,
 * any risky one when `excludeRisky` is set, or actions managed by the application).
 */
function requirementClosure(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  id: string,
  options?: RequirementClosureOptions,
): {
  readonly enable: readonly string[];
  readonly risky: readonly string[];
  readonly managed: readonly string[];
} {
  const enable: string[] = [];
  const risky: string[] = [];
  const managed: string[] = [];
  const queue = [id];
  const seen = new Set<string>();
  while (queue.length) {
    const current = queue.shift()!;
    if (seen.has(current)) continue;
    seen.add(current);
    const found = findAction(objects, current);
    if (!found) {
      managed.push(current);
      continue;
    }
    const on = current !== id && Boolean(grants[current]);
    if (!on && current !== id) {
      if (found.action.managed) {
        managed.push(current);
        continue;
      }
      if (
        options?.excludeRisky
          ? Boolean(found.action.risk)
          : found.action.risk === 'high' && !options?.explicit?.has(current)
      ) {
        risky.push(current);
        continue;
      }
    }
    if (!on) enable.push(current);
    // An action already on may still miss its own requirements, so keep walking through it.
    queue.push(...requirementsOf(found.object, found.action));
  }
  return { enable, risky, managed };
}

/** Turn each action on with its requirements, or leave it off when one of them cannot be turned on automatically. */
function enableWithRequirements(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  ids: readonly string[],
  options?: PermissionQuickSetOptions,
): PermissionChange {
  let next: PermissionGrants = grants;
  const explicit = new Set(ids);
  const auto: string[] = [];
  const notices: PermissionNotice[] = [];
  for (const id of ids) {
    const found = findAction(objects, id);
    if (!found || found.action.managed || next[id]) continue;
    const { enable, risky, managed } = requirementClosure(objects, next, id, {
      excludeRisky: options?.excludeRisky,
      explicit,
    });
    if (risky.length || managed.length) {
      notices.push({
        kind: 'missing-requirement',
        blocked: [found.action.label],
        actions: labelsOf(objects, risky),
        ids: risky,
        managed: labelsOf(objects, managed),
      });
      continue;
    }
    const added: Record<string, PermissionGrant> = { ...next };
    for (const item of enable) {
      added[item] = {};
      if (!explicit.has(item) && !auto.includes(item)) auto.push(item);
    }
    next = added;
  }
  if (auto.length)
    notices.unshift({ kind: 'auto-enabled', actions: labelsOf(objects, auto) });
  // A View turned on caps the followers that kept their stored value while it was off: any not inside its scope is set to
  // it, and the notice names them.
  const enabled = new Set(
    Object.keys(next).filter((key) => !grants[key] && next[key]),
  );
  const capped = enabled.size
    ? resetWiderFollowers(objects, next, (leader) =>
        enabled.has(leader.action.id),
      )
    : undefined;
  return capped
    ? { grants: capped.grants, notices: [...notices, ...capped.notices] }
    : { grants: next, notices };
}

/**
 * Notices of one change, with the actions kept off for the same requirements in one notice, so selecting a whole
 * module says once what it needs.
 */
export function mergeNotices(
  notices: readonly PermissionNotice[],
): readonly PermissionNotice[] {
  const merged: PermissionNotice[] = [];
  for (const notice of notices) {
    if (notice.kind !== 'missing-requirement') {
      merged.push(notice);
      continue;
    }
    const key = (item: PermissionNotice): string =>
      item.kind === 'missing-requirement'
        ? JSON.stringify([[...item.ids].sort(), [...item.managed].sort()])
        : '';
    const index = merged.findIndex(
      (item) =>
        item.kind === 'missing-requirement' && key(item) === key(notice),
    );
    const same = merged[index];
    if (same?.kind === 'missing-requirement')
      merged[index] = {
        ...same,
        blocked: [...new Set([...same.blocked, ...notice.blocked])],
      };
    else merged.push(notice);
  }
  return merged;
}

function managedBlock(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  ids: readonly string[],
): PermissionChange | undefined {
  const managed = dependentsOf(objects, grants, ids).filter(
    (action) => action.managed,
  );
  return managed.length
    ? {
        grants,
        notices: [
          {
            kind: 'managed-dependent',
            actions: managed.map((action) => action.label),
          },
        ],
      }
    : undefined;
}

function withoutActions(
  grants: PermissionGrants,
  ids: Iterable<string>,
): PermissionGrants {
  const next: Record<string, PermissionGrant> = { ...grants };
  for (const id of ids) delete next[id];
  return next;
}

/**
 * Turn an action on with what it requires, or leave it off when a requirement is risky or managed and still off.
 * Turn one off with everything that requires it, unless an action managed by the application needs it. Ask before
 * turning off: `dependentsOf` lists what goes with it.
 */
export function setActionEnabled(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  id: string,
  enabled: boolean,
): PermissionChange {
  if (findAction(objects, id)?.action.managed) return { grants, notices: [] };
  if (enabled) return enableWithRequirements(objects, grants, [id]);
  const blocked = managedBlock(objects, grants, [id]);
  if (blocked) return blocked;
  const dependents = dependentsOf(objects, grants, [id]);
  return {
    grants: withoutActions(grants, [id, ...dependents.map((item) => item.id)]),
    notices: [],
  };
}

export type PermissionQuickSet = 'all' | 'view' | 'none';

/** Options for quick-setting actions on objects or groups. */
export interface PermissionQuickSetOptions {
  /** Leave sensitive and high-risk actions off when selecting all (such as API key quick templates). */
  readonly excludeRisky?: boolean | undefined;
}

/** What a quick button would turn off, including actions of other objects that require them. */
export function quickSetRemovals(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  object: PermissionObject,
  mode: PermissionQuickSet,
): {
  readonly own: readonly string[];
  readonly others: readonly PermissionAction[];
} {
  if (mode === 'all') return { own: [], others: [] };
  const keep = mode === 'view' ? viewActionOf(object)?.id : undefined;
  const own = object.actions
    .filter(
      (action) => action.id !== keep && !action.managed && grants[action.id],
    )
    .map((action) => action.id);
  const inObject = new Set(object.actions.map((action) => action.id));
  return {
    own,
    others: dependentsOf(objects, grants, own).filter(
      (action) => !inObject.has(action.id) && !action.managed,
    ),
  };
}

/**
 * Which quick setting an object's actions match: none on, only View, every action Enable all turns on (managed ones
 * stay as they are, and risky ones too when `excludeRisky` is set), or a custom mix.
 */
export function quickSetLevel(
  object: PermissionObject,
  grants: PermissionGrants,
  options?: PermissionQuickSetOptions,
): PermissionQuickSet | 'custom' {
  const excludeRisky = Boolean(options?.excludeRisky);
  const on = object.actions.filter((action) => grants[action.id]);
  if (!on.length) return 'none';
  const view = viewActionOf(object);
  if (view && on.length === 1 && on[0] === view) return 'view';
  const all = object.actions.filter(
    (action) => !action.managed && (!excludeRisky || !action.risk),
  );
  if (all.length && all.every((action) => grants[action.id])) return 'all';
  return 'custom';
}

/**
 * The actions of the targets Enable all would turn on, or has: not managed, not risky when `excludeRisky` is set, and
 * with no unmanaged requirement outside the targets still blocking it.
 */
function quickSettable(
  objects: readonly PermissionObject[],
  targets: readonly PermissionObject[],
  grants: PermissionGrants,
  options?: PermissionQuickSetOptions,
): PermissionAction[] {
  const excludeRisky = Boolean(options?.excludeRisky);
  const candidates = targets.flatMap((object) =>
    object.actions.filter(
      (action) => !action.managed && (!excludeRisky || !action.risk),
    ),
  );
  const explicit = new Set(candidates.map((action) => action.id));
  return candidates.filter((action) => {
    if (grants[action.id]) return true;
    const { risky, managed } = requirementClosure(objects, grants, action.id, {
      excludeRisky,
      explicit,
    });
    return !risky.length && !managed.length;
  });
}

/**
 * The state of the checkbox that sets objects at once: `all` while Enable all has nothing left to turn on, `none` while
 * nothing is on, `some` otherwise. Pass every object when the targets' actions require actions of others.
 */
export function quickSelection(
  targets: readonly PermissionObject[],
  grants: PermissionGrants,
  objects: readonly PermissionObject[] = targets,
  options?: PermissionQuickSetOptions,
): 'none' | 'some' | 'all' {
  const actions = targets.flatMap((object) => object.actions);
  if (!actions.some((action) => grants[action.id])) return 'none';
  const settable = quickSettable(objects, targets, grants, options);
  const counted = settable.length
    ? settable
    : actions.filter((action) => !action.managed);
  return counted.every((action) => grants[action.id]) ? 'all' : 'some';
}

/**
 * What a click on the checkbox that sets objects at once does: Enable all while nothing is on or it would turn something
 * on, otherwise Disable all, so a second click always takes back what is on. With nothing on, Enable all still runs, to
 * say what has to be turned on first.
 */
export function quickToggle(
  targets: readonly PermissionObject[],
  grants: PermissionGrants,
  objects: readonly PermissionObject[] = targets,
  options?: PermissionQuickSetOptions,
): PermissionQuickSet {
  return quickSelection(targets, grants, objects, options) === 'none' ||
    quickSettable(objects, targets, grants, options).some(
      (action) => !grants[action.id],
    )
    ? 'all'
    : 'none';
}

/** One quick setting applied to several objects at once, such as a whole group or table. */
export function applyQuickSetMany(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  targets: readonly PermissionObject[],
  mode: PermissionQuickSet,
  options?: PermissionQuickSetOptions,
): PermissionChange {
  const excludeRisky = Boolean(options?.excludeRisky);
  if (mode === 'all') {
    const ids = [
      ...new Set(
        targets.flatMap((target) =>
          target.actions
            .filter(
              (action) => !action.managed && (!excludeRisky || !action.risk),
            )
            .map((action) => action.id),
        ),
      ),
    ];
    return enableWithRequirements(objects, grants, ids, options);
  }
  let current = grants;
  const notices: PermissionNotice[] = [];
  for (const target of targets) {
    const change = applyQuickSet(objects, current, target, mode, options);
    current = change.grants;
    for (const notice of change.notices)
      if (
        !notices.some((item) => JSON.stringify(item) === JSON.stringify(notice))
      )
        notices.push(notice);
  }
  return { grants: current, notices };
}

/** The actions outside the targets that a quick setting on them turns off, because they need what it removes. */
export function quickSetManyRemovals(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  targets: readonly PermissionObject[],
  mode: PermissionQuickSet,
): readonly PermissionAction[] {
  const inTargets = new Set(
    targets.flatMap((target) => target.actions.map((action) => action.id)),
  );
  const found = new Map<string, PermissionAction>();
  for (const target of targets)
    for (const action of quickSetRemovals(objects, grants, target, mode).others)
      if (!inTargets.has(action.id)) found.set(action.id, action);
  return [...found.values()];
}

/** Enable all (managed ones excepted, and risky ones when `excludeRisky` is set), View only, or Disable all for one object. */
export function applyQuickSet(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  object: PermissionObject,
  mode: PermissionQuickSet,
  options?: PermissionQuickSetOptions,
): PermissionChange {
  const excludeRisky = Boolean(options?.excludeRisky);
  if (mode === 'all') {
    const ids = object.actions
      .filter((action) => !action.managed && (!excludeRisky || !action.risk))
      .map((action) => action.id);
    return enableWithRequirements(objects, grants, ids, options);
  }
  const { own, others } = quickSetRemovals(objects, grants, object, mode);
  const blocked = managedBlock(objects, grants, own);
  if (blocked) return blocked;
  const removed = withoutActions(grants, [
    ...own,
    ...others.map((action) => action.id),
  ]);
  const view = viewActionOf(object);
  if (mode === 'view' && view && !view.managed && !removed[view.id])
    return enableWithRequirements(objects, removed, [view.id], options);
  return { grants: removed, notices: [] };
}

/**
 * Pick a scope value. Undefined on a follower means "Same as view"; a value of its own may equal View's scope or be
 * narrower, and a wider one is refused. Narrowing View sets followers that are not provably inside the new scope to that
 * scope, as a value of their own, and reports them; widening it keeps every value of their own.
 */
export function setScopeValue(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  actionId: string,
  slotId: string,
  value: string | undefined,
): PermissionChange {
  const unchanged = { grants, notices: [] };
  const found = findAction(objects, actionId);
  const grant = grants[actionId];
  if (!found || !grant || found.action.managed) return unchanged;
  const { object, action } = found;
  const slot = action.scopes?.find((item) => item.id === slotId);
  // A follower whose View is off keeps its value until that View is on; it cannot become wider meanwhile.
  if (slot && blockedLeaderObject(object, slot, objects, grants))
    return unchanged;
  // A follower is never set wider than what it follows. One stored wider keeps its value until another is picked.
  if (
    value !== undefined &&
    slot &&
    leaderOf(object, slot, objects, grants) &&
    !(
      value === viewScopeValue(object, grants, slot, objects) &&
      viewScopeReady(object, grants, slot, objects)
    ) &&
    !narrowerOptions(object, grants, slot, objects).some(
      (option) => option.value === value,
    )
  )
    return unchanged;
  const scopes: Record<string, string> = { ...grant.scopes };
  if (value === undefined) delete scopes[slotId];
  else scopes[slotId] = value;
  const next: Record<string, PermissionGrant> = {
    ...grants,
    [actionId]: { ...grant, scopes },
  };
  // Widening a scope, as its declared order or pairs prove, cannot push any follower past it: each keeps its own value,
  // one the scope does not list included. Only a change not provably wider caps the followers.
  if (slot) {
    const before = ownScopeValue(object, grants, action, slot, objects);
    const after = ownScopeValue(object, next, action, slot, objects);
    if (
      before !== undefined &&
      after !== undefined &&
      (before === after || isNarrower(slot, before, after))
    )
      return { grants: next, notices: [] };
  }
  return capFollowers(objects, next, actionId, slotId);
}

/**
 * Cap the followers of one scope to it: after it changed to a value not provably wider, or after the host changed what
 * its value means, such as the conditions of a custom filter, with the value itself unchanged. Every follower with a
 * value of its own not provably inside the scope is set to it; the notices name them. Call it only when the scope
 * actually changed: opening a role, saving it, or applying the same conditions again changes nothing.
 */
export function capFollowers(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  actionId: string,
  slotId: string,
): PermissionChange {
  const found = findAction(objects, actionId);
  if (!found || !grants[actionId] || found.action.managed)
    return { grants, notices: [] };
  return resetWiderFollowers(
    objects,
    grants,
    (leader) => leader.action.id === actionId && leader.slot.id === slotId,
    actionId,
  );
}

/**
 * Set followers of the matching leaders that are not provably inside them to the leader's scope, and name them in a
 * notice. The scope is stored as their own value rather than "Same as view", so widening View afterwards never widens
 * them again. Only an active change of a leader calls this; opening or saving a role keeps every stored value.
 */
function resetWiderFollowers(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  matches: (leader: Leader) => boolean,
  skip?: string,
): PermissionChange {
  const next: Record<string, PermissionGrant> = { ...grants };
  const reset: string[] = [];
  let leaderLabel = '';
  // Followers may sit in other objects, such as a Contacts action reading customers that follows Customers' View.
  for (const owner of objects)
    for (const other of owner.actions) {
      const otherGrant = next[other.id];
      if (other.id === skip || !otherGrant?.scopes) continue;
      const otherScopes: Record<string, string> = { ...otherGrant.scopes };
      let changed = false;
      for (const follower of other.scopes ?? []) {
        const own = otherScopes[follower.id];
        const leader = leaderOf(owner, follower, objects, next);
        if (own === undefined || !leader || !matches(leader)) continue;
        const current = viewScopeValue(owner, next, follower, objects);
        // A scope still waiting for its configuration caps nothing yet: the host caps once it is set.
        if (
          current === undefined ||
          !viewScopeReady(owner, next, follower, objects)
        )
          continue;
        if (
          own === current
            ? follower.configured?.[own] === leader.slot.configured?.[current]
            : isNarrower(leader.slot, own, current)
        )
          continue;
        otherScopes[follower.id] = current;
        changed = true;
        leaderLabel = viewScopeLabel(owner, next, follower, objects) ?? current;
      }
      if (changed) {
        next[other.id] = { ...otherGrant, scopes: otherScopes };
        reset.push(other.label);
      }
    }
  return {
    grants: next,
    notices: reset.length
      ? [{ kind: 'scope-reset', view: leaderLabel, actions: reset }]
      : [],
  };
}

// Menus

/** Every menu that is not a group, in tree order. */
export function menuLeaves(
  nodes: readonly PermissionMenuNode[],
): readonly PermissionMenuNode[] {
  return nodes.flatMap((node) =>
    node.children?.length ? menuLeaves(node.children) : [node],
  );
}

export function isMenuChecked(
  node: PermissionMenuNode,
  value: PermissionValue,
): boolean {
  if (node.public) return true;
  if (node.opensWith) return Boolean(value.grants[node.opensWith]);
  return value.menus.includes(node.id);
}

/** Whether a menu's checkbox can change: it has its own menu permission, or a group holds one that does. */
export function isMenuToggleable(node: PermissionMenuNode): boolean {
  return menuLeaves([node]).some((leaf) => !leaf.public && !leaf.opensWith);
}

/**
 * A leaf's checkbox, or a group's from the menus under it that it can check: those with a menu permission of their
 * own, or, when it has none, every menu that needs a permission.
 */
export function menuCheckState(
  node: PermissionMenuNode,
  value: PermissionValue,
): PermissionCheckState {
  if (!node.children?.length)
    return isMenuChecked(node, value) ? 'checked' : 'unchecked';
  const needed = menuLeaves(node.children).filter((leaf) => !leaf.public);
  const own = needed.filter((leaf) => !leaf.opensWith);
  const leaves = own.length ? own : needed;
  const checked = leaves.filter((leaf) => isMenuChecked(leaf, value)).length;
  if (!leaves.length) return 'checked';
  return checked === 0
    ? 'unchecked'
    : checked === leaves.length
      ? 'checked'
      : 'mixed';
}

/**
 * Checked menus of the menus a role decides, for the tab's and a group's count. Public menus open for everyone and are
 * left out, so the count reads only what this role changes.
 */
export function menuCount(
  nodes: readonly PermissionMenuNode[],
  value: PermissionValue,
): { readonly checked: number; readonly total: number } {
  const leaves = menuLeaves(nodes).filter((leaf) => !leaf.public);
  return {
    checked: leaves.filter((leaf) => isMenuChecked(leaf, value)).length,
    total: leaves.length,
  };
}

function findMenu(
  nodes: readonly PermissionMenuNode[],
  id: string,
): PermissionMenuNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = node.children ? findMenu(node.children, id) : undefined;
    if (found) return found;
  }
  return undefined;
}

/**
 * Check or clear a menu, or every menu of a group. Only menu permissions change: public menus and menus that open
 * with an action stay as they are, and no object permission is ever turned on or off.
 */
export function setMenuChecked(
  nodes: readonly PermissionMenuNode[],
  value: PermissionValue,
  id: string,
  checked: boolean,
): PermissionValue {
  const node = findMenu(nodes, id);
  if (!node) return value;
  const menus = new Set(value.menus);
  for (const leaf of menuLeaves([node])) {
    if (leaf.public || leaf.opensWith) continue;
    if (checked) menus.add(leaf.id);
    else menus.delete(leaf.id);
  }
  // Keep the caller's order and append newly checked menus in tree order.
  const ordered = [
    ...value.menus.filter((menu) => menus.has(menu)),
    ...menuLeaves(nodes)
      .map((leaf) => leaf.id)
      .filter((menu) => menus.has(menu) && !value.menus.includes(menu)),
  ];
  return { menus: ordered, grants: value.grants };
}

/** Menus that need a permission, and how many of them this draft shows. */
export function visibleMenuCount(
  nodes: readonly PermissionMenuNode[],
  value: PermissionValue,
): { readonly visible: number; readonly total: number } {
  const leaves = menuLeaves(nodes).filter((leaf) => !leaf.public);
  return {
    visible: leaves.filter((leaf) => isMenuChecked(leaf, value)).length,
    total: leaves.length,
  };
}

/** Menus whose page declares this object, in tree order: they all apply the object's one setting. */
export function menusUsing(
  nodes: readonly PermissionMenuNode[],
  objectId: string,
): readonly PermissionMenuNode[] {
  return menuLeaves(nodes).filter(
    (leaf) =>
      leaf.uses?.primary?.includes(objectId) ||
      leaf.uses?.related?.includes(objectId),
  );
}

/** Whether a role can see records of an object: its View is on, or any action when it has no View. */
export function canViewObject(
  object: PermissionObject,
  grants: PermissionGrants,
): boolean {
  const view = viewActionOf(object);
  return view
    ? Boolean(grants[view.id])
    : object.actions.some((action) => grants[action.id]);
}

/**
 * Checked menus whose page lists only objects the role cannot view: they would open empty. Any object the role can view
 * fills the page, so a menu warns about all of its objects, in the order it declares them, or about none. Advice, never
 * enforced.
 */
export function menuWarnings(
  nodes: readonly PermissionMenuNode[],
  objects: readonly PermissionObject[],
  value: PermissionValue,
): readonly PermissionMenuWarning[] {
  const warnings: PermissionMenuWarning[] = [];
  for (const menu of menuLeaves(nodes)) {
    if (menu.public || !isMenuChecked(menu, value)) continue;
    const listed = (menu.uses?.primary ?? []).flatMap((id) => {
      const object = objects.find((item) => item.id === id);
      return object ? [object] : [];
    });
    if (listed.some((object) => canViewObject(object, value.grants))) continue;
    for (const object of listed) {
      const action = viewActionOf(object) ?? object.actions[0];
      if (action) warnings.push({ menu, object, action });
    }
  }
  return warnings;
}

// System settings

/** A settings page as one object, so Enable all and Disable all apply to every action it holds. */
export function settingsPageObject(
  page: PermissionSettingsPage,
): PermissionObject {
  return {
    id: page.id,
    label: page.label,
    actions: page.objects.flatMap((object) => object.actions),
  };
}

/** The View of each object a settings page links; its own entry, other pages and reference-only objects have none. */
function linkedViews(page: PermissionSettingsPage): readonly string[] {
  return page.objects.slice(1).flatMap((object) => {
    if (object.id.startsWith('page:') || page.unlinked?.includes(object.id))
      return [];
    const view = viewActionOf(object);
    return view ? [view.id] : [];
  });
}

/**
 * Whether any one View fills a settings page: it links several objects, such as flows and documents in tabs of their
 * own, and declares `defaults`. A page that links one object or declares no defaults needs each View it lists.
 */
export function settingsPageNeedsAny(page: PermissionSettingsPage): boolean {
  return Boolean(page.defaults?.length) && linkedViews(page).length > 1;
}

/**
 * The actions to offer on an open settings page that shows nothing yet, its `defaults` first; empty when it has
 * something to show.
 */
export function settingsPageMissing(
  page: PermissionSettingsPage,
  grants: PermissionGrants,
): readonly string[] {
  const defaults = page.defaults ?? [];
  if (!settingsPageNeedsAny(page)) return defaults.filter((id) => !grants[id]);
  const actions = [...new Set([...defaults, ...linkedViews(page)])];
  return actions.some((id) => grants[id]) ? [] : actions;
}

// Pages and the actions used on them

/** The actions of the objects a menu lists, primary ones or else related ones, for its "x / y operations". */
export function menuActionCount(
  menu: PermissionMenuNode,
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
):
  | {
      readonly enabled: number;
      readonly total: number;
      readonly object: PermissionObject;
    }
  | undefined {
  const ids = menu.uses?.primary?.length
    ? menu.uses.primary
    : (menu.uses?.related ?? []);
  const listed = ids.flatMap((id) => {
    const object = objects.find((item) => item.id === id);
    return object ? [object] : [];
  });
  const first = listed[0];
  if (!first) return undefined;
  const actions = listed.flatMap((object) => object.actions);
  return {
    enabled: actions.filter((action) => grants[action.id]).length,
    total: actions.length,
    object: first,
  };
}

/** An object the role may act on although it can open none of the pages that use it. */
export interface PermissionPageGap {
  readonly object: PermissionObject;
  readonly menus: readonly PermissionMenuNode[];
}

/** Objects with an action on whose every page is closed to the role: advice, as the API still allows the actions. */
export function pageAccessGaps(
  nodes: readonly PermissionMenuNode[],
  objects: readonly PermissionObject[],
  value: PermissionValue,
): readonly PermissionPageGap[] {
  return objects.flatMap((object) => {
    if (!object.actions.some((action) => value.grants[action.id])) return [];
    const menus = menusUsing(nodes, object.id).filter((menu) => !menu.public);
    if (!menus.length || menus.some((menu) => isMenuChecked(menu, value)))
      return [];
    return [{ object, menus }];
  });
}

/**
 * Turn on the actions a page opens with by default, with their requirements and default scopes. Actions already on,
 * high-risk ones and managed ones stay as they are; `added` lists the ones turned on, requirements included.
 */
export function enableDefaults(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  ids: readonly string[],
): PermissionChange & { readonly added: readonly string[] } {
  let next = grants;
  const notices: PermissionNotice[] = [];
  for (const id of ids) {
    const action = findAction(objects, id)?.action;
    if (!action || action.risk === 'high' || action.managed || next[id])
      continue;
    const change = setActionEnabled(objects, next, id, true);
    next = change.grants;
    notices.push(
      ...change.notices.filter((notice) => notice.kind !== 'auto-enabled'),
    );
  }
  const added = Object.keys(next).filter((id) => !grants[id]);
  return { grants: next, notices, added };
}

export type PermissionSettingsLevel = 'none' | 'view' | 'manage' | 'partial';

/** None, only what opens the page (View), every action (Manage), or another mix. */
export function settingsLevel(
  page: PermissionSettingsPage,
  grants: PermissionGrants,
): PermissionSettingsLevel {
  const actions = page.objects.flatMap((object) => object.actions);
  const on = actions.filter((action) => grants[action.id]);
  if (!on.length) return 'none';
  if (on.length === actions.length)
    return actions.length > 1 ? 'manage' : 'view';
  const views = page.objects.flatMap((object) => {
    const view = viewActionOf(object);
    return view ? [view] : [];
  });
  return on.length === views.length && views.every((view) => grants[view.id])
    ? 'view'
    : 'partial';
}

/** Set a settings page to None, View or Manage; Manage turns on every action the page holds, risky ones included. */
export function setSettingsLevel(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  page: PermissionSettingsPage,
  level: 'none' | 'view' | 'manage',
): PermissionChange {
  const actions = page.objects.flatMap((object) => object.actions);
  const views = new Set(
    page.objects.flatMap((object) => {
      const view = viewActionOf(object) ?? object.actions[0];
      return view ? [view.id] : [];
    }),
  );
  const wanted = (action: PermissionAction): boolean =>
    level === 'manage' || (level === 'view' && views.has(action.id));
  let next = grants;
  const notices: PermissionNotice[] = [];
  // Turn off first, so nothing left on still requires what goes; then turn on what the level holds.
  for (const action of actions)
    if (!wanted(action) && next[action.id] && !action.managed) {
      const change = setActionEnabled(objects, next, action.id, false);
      next = change.grants;
      notices.push(...change.notices);
    }
  for (const action of actions)
    if (wanted(action) && !next[action.id] && !action.managed) {
      const change = enableWithRequirements(objects, next, [action.id]);
      next = change.grants;
    }
  return { grants: next, notices };
}

// Review

export type PermissionChangeTab = 'menus' | 'objects' | 'settings';

/** The records an action reaches through one of its scopes, before and after a change, by the scopes' names. */
export interface PermissionScopeChange {
  /** The scope's own name, for an action with several. */
  readonly label?: string | undefined;
  /** Absent for an action that was off. */
  readonly before?: string | undefined;
  readonly after: string;
  /** The scope is a custom filter before and after, with other conditions. */
  readonly filterChanged?: boolean | undefined;
}

/** One difference between two drafts, as the review before saving lists it. */
export interface PermissionDraftChange {
  readonly tab: PermissionChangeTab;
  readonly kind: 'added' | 'removed' | 'scope';
  /** The page or the action's label. */
  readonly label: string;
  /** The object or settings page an action belongs to. */
  readonly owner?: string | undefined;
  readonly risk?: PermissionRisk | undefined;
  /** The scopes that changed, or every scope of an action turned on. */
  readonly scopes?: readonly PermissionScopeChange[] | undefined;
}

/**
 * Every difference from `before` to `after`: pages opened or closed, actions turned on or off, and scopes changed. Scopes
 * are compared by the records they actually reach, so an action that follows a View is listed when that View changes, and
 * one that only stops or starts following it is not. `scopeLabels` names values no option lists.
 */
export function permissionChanges(
  before: PermissionValue,
  after: PermissionValue,
  menus: readonly PermissionMenuNode[],
  objects: readonly PermissionObject[],
  settings: readonly PermissionSettingsPage[],
  beforeFilters: PermissionFilters = {},
  afterFilters: PermissionFilters = {},
  scopeLabels: Readonly<Record<string, string>> = {},
): readonly PermissionDraftChange[] {
  const changes: PermissionDraftChange[] = [];
  const was = new Set(before.menus);
  const is = new Set(after.menus);
  for (const leaf of menuLeaves(menus)) {
    if (is.has(leaf.id) && !was.has(leaf.id))
      changes.push({ tab: 'menus', kind: 'added', label: leaf.label });
    else if (was.has(leaf.id) && !is.has(leaf.id))
      changes.push({ tab: 'menus', kind: 'removed', label: leaf.label });
  }
  const owners: {
    tab: PermissionChangeTab;
    owner: string;
    object: PermissionObject;
  }[] = [
    ...objects.map((object) => ({
      tab: 'objects' as const,
      owner: object.label,
      object,
    })),
    ...settings.flatMap((page) =>
      page.objects.map((object) => ({
        tab: 'settings' as const,
        owner: page.label,
        object,
      })),
    ),
  ];
  const all = owners.map((owner) => owner.object);
  // An action listed in two places is still one grant, so it is one change, counted where it is listed first.
  const seenActionIds = new Set<string>();
  for (const { tab, owner, object } of owners)
    for (const action of object.actions) {
      if (seenActionIds.has(action.id)) continue;
      seenActionIds.add(action.id);
      const old = before.grants[action.id];
      const next = after.grants[action.id];
      const scopes = next
        ? scopeChanges(
            all,
            object,
            action,
            old ? { grants: before.grants, filters: beforeFilters } : undefined,
            { grants: after.grants, filters: afterFilters },
            scopeLabels,
          )
        : [];
      const kind = next
        ? old
          ? scopes.length
            ? 'scope'
            : undefined
          : 'added'
        : old
          ? 'removed'
          : undefined;
      if (kind)
        changes.push({
          tab,
          kind,
          label: action.label,
          owner,
          // Taking a risky action away is never itself a risk.
          ...(action.risk && kind !== 'removed' ? { risk: action.risk } : {}),
          ...(scopes.length ? { scopes } : {}),
        });
    }
  return changes;
}

interface ScopeDraft {
  readonly grants: PermissionGrants;
  readonly filters: PermissionFilters;
}

/** The scopes of an action that reach other records in `after` than in `before`; all of them without a `before`. */
function scopeChanges(
  objects: readonly PermissionObject[],
  object: PermissionObject,
  action: PermissionAction,
  before: ScopeDraft | undefined,
  after: ScopeDraft,
  labels: Readonly<Record<string, string>>,
): readonly PermissionScopeChange[] {
  return (action.scopes ?? []).flatMap((slot): PermissionScopeChange[] => {
    const valueIn = (draft: ScopeDraft): string | undefined =>
      effectiveScopeValue(object, draft.grants, action, slot, objects);
    const filterIn = (draft: ScopeDraft): unknown => {
      const leader =
        ownScopeValue(object, draft.grants, action, slot, objects) === undefined
          ? leaderOf(object, slot, objects, draft.grants)
          : undefined;
      return draft.filters[
        filterKey(leader?.action.id ?? action.id, leader?.slot.id ?? slot.id)
      ];
    };
    const nameOf = (value: string): string =>
      [
        slotOptions(object, slot, objects),
        leaderOf(object, slot, objects)?.slot.options ?? [],
        ...objects.flatMap((item) =>
          item.actions.flatMap((other) =>
            (other.scopes ?? []).map((scope) => scope.options ?? []),
          ),
        ),
      ]
        .flat()
        .find((option) => option.value === value)?.label ??
      labels[value] ??
      value;
    const next = valueIn(after);
    if (next === undefined) return [];
    const label = slot.label ? { label: slot.label } : {};
    if (!before) return [{ ...label, after: nameOf(next) }];
    const old = valueIn(before);
    if (old !== next)
      return [
        {
          ...label,
          ...(old === undefined ? {} : { before: nameOf(old) }),
          after: nameOf(next),
        },
      ];
    return next === CUSTOM_FILTER &&
      !sameFilter(filterIn(before), filterIn(after))
      ? [
          {
            ...label,
            before: nameOf(next),
            after: nameOf(next),
            filterChanged: true,
          },
        ]
      : [];
  });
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
 * A key of a custom filter's conditions, or null for one without any yet. The filter form reads a single stored condition
 * and applies it as a group of one, and stored keys may come in any order; neither changes which records match, so
 * neither changes the key.
 */
export function filterSignature(filter: unknown): string | null {
  if (filter === undefined || filter === null) return null;
  const group =
    typeof filter === 'object' && Reflect.get(filter, 'kind') === 'condition'
      ? { kind: 'group', logic: 'and', items: [filter] }
      : filter;
  return JSON.stringify(canonical(group));
}

/** Whether two custom filters hold the same conditions. */
export function sameFilter(a: unknown, b: unknown): boolean {
  return filterSignature(a) === filterSignature(b);
}
