/** What a key's permission table shows and how its quick settings set a draft, apart from the table itself. */
import {
  ALL_RECORDS,
  applyQuickSetMany,
  higherRisk,
  requirementsOf,
  viewActionOf,
  type PermissionGrants,
} from '#components/permission-editor-model';
import type {
  PermissionAction,
  PermissionObject,
  PermissionScopeSlot,
  PermissionSettingsPage,
} from '#components/permission-editor';
import type {
  LocalizedText,
  PermissionGrant,
} from '../authorization-client.js';
import type {
  KeyHiddenObject,
  KeyPermissionCeiling,
  KeyPermissionCeilingAction,
} from './key-permission-editor.js';
import {
  NO_SCOPE,
  type PermissionBinding,
  type PermissionWorkspace,
} from './permissions-model.js';

export { ALL_RECORDS };
/** The choice of a system key's data scope limited to chosen records, stored as `{ type: 'records', ids }`. */
export const SELECTED_RECORDS = '__records__';

const resourceKey = (resource: { type: string; id: string }): string =>
  `${resource.type}:${resource.id}`;

/** A scope slot with the options wider than what is held disabled, and a default that is not one of them. */
function narrowSlot(
  slot: PermissionScopeSlot,
  held: readonly string[] | undefined,
  systemKey = false,
  selectedLabel = '',
): PermissionScopeSlot {
  if (!slot.options) return slot;
  const open = !held || held.includes(ALL_RECORDS);
  if (open && !systemKey) return slot;
  // A system key has no person to count records from: every record, when the giver holds every record, chosen records
  // the giver can see, or none.
  const allowed = (value: string): boolean =>
    value === NO_SCOPE ||
    (systemKey
      ? (value === ALL_RECORDS && open) || value === SELECTED_RECORDS
      : (held ?? []).includes(value));
  const options = [
    ...slot.options,
    ...(systemKey && !slot.followsView
      ? [{ value: SELECTED_RECORDS, label: selectedLabel }]
      : []),
  ].map((option) =>
    allowed(option.value) ? option : { ...option, disabled: true },
  );
  const fallback = options.find((option) => !option.disabled)?.value;
  return {
    ...slot,
    options,
    // Chosen records reach something; the actions following View may still reach none.
    ...(systemKey && slot.narrower
      ? { narrower: { ...slot.narrower, [SELECTED_RECORDS]: [NO_SCOPE] } }
      : {}),
    ...(slot.defaultValue !== undefined &&
    !allowed(slot.defaultValue) &&
    fallback !== undefined
      ? { defaultValue: fallback }
      : {}),
  };
}

/**
 * A scope slot of a system key's action. One following View keeps following it only when the giver holds every record
 * for the action itself: View may reach further than they may give this action, so it otherwise has a scope of its own.
 */
function systemSlot(
  slot: PermissionScopeSlot,
  held: readonly string[] | undefined,
): PermissionScopeSlot {
  if (!slot.followsView || !held || held.includes(ALL_RECORDS)) return slot;
  const { followsView: _follows, ...own } = slot;
  return { ...own, defaultValue: slot.defaultValue ?? NO_SCOPE };
}

/** An action on the records related to whoever takes it, which the server refuses a system key: it has no person. */
const personRelated = (action: string): boolean => action.endsWith('.related');

/**
 * The workspace's objects and settings pages limited to what may be shown, with the actions marked, and the actions only
 * a person may take, which no key holds, by object. `bindings` are the workspace's, with the defaults and
 * followed Views of a system key's scopes as its table shows them, so what is stored is what is shown.
 */
export function keyWorkspace(
  workspace: PermissionWorkspace,
  options: {
    readonly ceiling: KeyPermissionCeiling | undefined;
    readonly systemKey: boolean;
    readonly showScopes?: boolean;
    readonly selectedLabel: string;
    readonly shown: ReadonlySet<string> | undefined;
    readonly lapsed: ReadonlySet<string>;
    readonly text: (value: LocalizedText) => string;
    readonly missing: (actions: readonly string[]) => string;
  },
): {
  readonly objects: readonly PermissionObject[];
  readonly settings: readonly PermissionSettingsPage[];
  readonly hidden: readonly KeyHiddenObject[];
  readonly bindings: PermissionWorkspace['bindings'];
} {
  const held = new Map<string, KeyPermissionCeilingAction>();
  for (const grant of options.ceiling?.grants ?? [])
    for (const action of grant.actions)
      held.set(`${resourceKey(grant.resource)}/${action.action}`, action);
  const bindingOf = (action: PermissionAction): PermissionBinding | undefined =>
    workspace.bindings.get(action.id);
  const limit = (object: PermissionObject): PermissionObject | undefined => {
    const missing: string[] = [];
    // Views of other objects that actions no longer following them still need.
    const needed = new Map<string, readonly string[]>();
    const actions = object.actions.flatMap((action): PermissionAction[] => {
      const binding = bindingOf(action);
      if (!binding || binding.resource.type === 'page') return [];
      const key = `${resourceKey(binding.resource)}/${binding.action}`;
      const stripScopes = (item: PermissionAction): PermissionAction => {
        if (options.showScopes !== false || !item.scopes) return item;
        const { scopes: _scopes, ...rest } = item;
        return rest;
      };
      // Read-only, a key shows the actions it has.
      if (options.shown) {
        if (!options.shown.has(key)) return [];
        const base = stripScopes(action);
        return [options.lapsed.has(key) ? { ...base, lapsed: true } : base];
      }
      if (options.systemKey && personRelated(binding.action)) return [];
      const entry = held.get(key);
      if (!entry && !options.ceiling?.unrestricted) {
        missing.push(action.label);
        return [];
      }
      // No key holds an action only a person may take: keep it visible in place, greyed out with its reason.
      if (entry?.humanOnly || action.humanOnly) {
        const reason = entry?.humanOnly
          ? options.text(entry.humanOnly)
          : action.humanOnly;
        const { risk: _risk, view: _view, ...base } = stripScopes(action);
        return [
          {
            ...base,
            managed: true,
            ...(reason ? { humanOnly: reason } : {}),
          },
        ];
      }
      // Whichever says higher, the table or the server, so a high-risk action always asks first.
      const risk = higherRisk(action.risk, entry?.risk);
      const base = stripScopes(action);
      const slots = action.scopes?.map((slot) =>
        options.systemKey ? systemSlot(slot, entry?.scopes?.[slot.id]) : slot,
      );
      const views = (action.scopes ?? []).flatMap((slot, index) =>
        typeof slot.followsView === 'string' && !slots?.[index]?.followsView
          ? [slot.followsView]
          : [],
      );
      if (views.length) needed.set(action.id, views);
      return [
        {
          ...base,
          ...(risk ? { risk } : {}),
          ...(options.showScopes !== false && slots
            ? {
                scopes: slots.map((slot) =>
                  narrowSlot(
                    slot,
                    entry?.scopes?.[slot.id],
                    options.systemKey,
                    options.selectedLabel,
                  ),
                ),
              }
            : {}),
        },
      ];
    });
    if (!actions.length) return undefined;
    const kept = { ...object, actions };
    return {
      ...kept,
      actions: actions.map((action) => {
        const views = needed.get(action.id);
        return views
          ? { ...action, requires: [...requirementsOf(kept, action), ...views] }
          : action;
      }),
      ...(missing.length ? { footnote: options.missing(missing) } : {}),
    };
  };
  const objects = partitionConfigurable(
    workspace.objects.flatMap((object) => {
      const kept = limit(object);
      return kept ? [kept] : [];
    }),
    (object) => object.actions.some((action) => !action.managed),
  );
  const settings = partitionConfigurable(
    workspace.settings.flatMap((page) => {
      const kept = page.objects.flatMap((object) => {
        const limited = limit(object);
        return limited ? [limited] : [];
      });
      return kept.length ? [{ ...page, objects: kept }] : [];
    }),
    (page) =>
      page.objects.some((object) =>
        object.actions.some((action) => !action.managed),
      ),
  );
  return {
    objects,
    settings,
    hidden: [],
    bindings:
      options.systemKey && !options.shown
        ? withSlots(workspace.bindings, [
            ...objects,
            ...settings.flatMap((page) => page.objects),
          ])
        : workspace.bindings,
  };
}

/** The bindings with each scope's default and followed View replaced by those of its slot among `objects`. */
function withSlots(
  bindings: PermissionWorkspace['bindings'],
  objects: readonly PermissionObject[],
): PermissionWorkspace['bindings'] {
  const next = new Map(bindings);
  for (const action of objects.flatMap((object) => object.actions)) {
    const binding = bindings.get(action.id);
    if (!binding || !action.scopes) continue;
    const slots = new Map(action.scopes.map((slot) => [slot.id, slot]));
    next.set(action.id, {
      ...binding,
      scopes: binding.scopes.map((scope) => {
        const slot = slots.get(scope.key);
        return slot
          ? {
              ...scope,
              defaultValue: slot.defaultValue ?? scope.defaultValue,
              follows: slot.followsView ? scope.follows : undefined,
            }
          : scope;
      }),
    });
  }
  return next;
}

function partitionConfigurable<T>(
  items: readonly T[],
  configurable: (item: T) => boolean,
): T[] {
  const active: T[] = [];
  const locked: T[] = [];
  for (const item of items) {
    if (configurable(item)) active.push(item);
    else locked.push(item);
  }
  return [...active, ...locked];
}

/**
 * A quick setting applied to a key's draft: View of every object whose View is not risky, every action that is not
 * risky, or nothing. Actions a person may not give stay as they are.
 */
export function quickKeyGrants(
  objects: readonly PermissionObject[],
  grants: PermissionGrants,
  mode: 'everything' | 'readOnly' | 'clear',
): PermissionGrants {
  if (mode === 'clear')
    return applyQuickSetMany(objects, grants, objects, 'none').grants;
  if (mode === 'everything')
    return applyQuickSetMany(objects, grants, objects, 'all', {
      excludeRisky: true,
    }).grants;
  const cleared = applyQuickSetMany(objects, grants, objects, 'none').grants;
  return applyQuickSetMany(
    objects,
    cleared,
    objects.filter((object) => {
      const view = viewActionOf(object);
      return view && !view.risk && !view.managed;
    }),
    'view',
    { excludeRisky: true },
  ).grants;
}

const READ_ACTIONS = new Set(['access', 'read', 'view']);

/**
 * The reading actions the giver holds on resources `owned` picks, such as those of the extension tabs: what Read only
 * turns on there. People-only, high-risk and sensitive actions are left out.
 */
export function keyReadGrants(
  ceiling: KeyPermissionCeiling | undefined,
  owned: (resource: PermissionGrant['resource']) => boolean,
): readonly PermissionGrant[] {
  return (ceiling?.grants ?? []).flatMap((grant) => {
    if (!owned(grant.resource)) return [];
    const actions = grant.actions
      .filter(
        (entry) =>
          READ_ACTIONS.has(entry.action) && !entry.humanOnly && !entry.risk,
      )
      .map((entry) => ({ action: entry.action }));
    return actions.length ? [{ resource: grant.resource, actions }] : [];
  });
}
