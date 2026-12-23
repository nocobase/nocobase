/**
 * The permission table of a credential such as an API key: the role editor's shell with its Business operations and
 * System settings tabs, and the extension tabs that apply to keys, limited to what the person giving it holds. It lists
 * only resources and actions they hold, says which actions of a listed object they do not hold, and offers only record
 * scopes no wider than theirs. Page access belongs to roles and actions only a person may take never reach a key: both
 * are left out and listed, folded, under the table. Read-only, it shows a key's permissions, the ones the key lost with
 * its holder struck through.
 */
import { useClientApplication, useToaster } from '@nocobase/app-client';
import { cn } from 'cn';
import { NamespaceScope, useTranslation } from '@nocobase/i18n/client';
import {
  createElement,
  Suspense,
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';

import {
  PermissionEditor,
  type PermissionEditorExtraTab,
  type PermissionObject,
  type PermissionValue,
} from '#components/permission-editor';
import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import type {
  AuthorizationOptionsResponse,
  LocalizedText,
  PermissionGrant,
} from '../authorization-client.js';
import type {
  AuthorizationContentTab,
  AuthorizationRoleTabProps,
} from './extensions.js';
import { useSettingsData } from './hooks.js';
import {
  ownedGrants,
  tabOwnership,
  tabsFor,
  withOwnedGrants,
  type TabOwnership,
} from './tab-grants.js';
import { tabOwnsSurface } from './extensions.js';
import { usePermissionEditorLabels } from './permission-editor-labels.js';
import { permissionWorkspace } from './permission-workspace.js';
import {
  copyFollowed,
  CUSTOM_FILTER,
  draftFromGrants,
  filterKey,
  grantsFromDraft,
  sameGrants,
  type PermissionFilters,
  type PermissionWorkspace,
} from './permissions-model.js';
import {
  capFollowers,
  filterSignature,
} from '#components/permission-editor-model';
import { SettingsError, SettingsLoading } from './shared.js';
import { KeyHiddenPermissions, KeyQuickBar } from './key-permission-parts.js';
import {
  ALL_RECORDS,
  keyReadGrants,
  keyWorkspace,
  quickKeyGrants,
  SELECTED_RECORDS,
} from './key-permission-model.js';
import { useAuthorizationSettings } from './use-authorization-settings.js';

/** One action the person giving a key holds, as `GET /api/apiKeys/grantable` lists it. */
export interface KeyPermissionCeilingAction {
  readonly action: string;
  /** Why no key may hold it; set, the action shows greyed out as a person's only. */
  readonly humanOnly: LocalizedText | null;
  /** How risky the server says the action is; a high-risk one is turned on only after a confirmation. */
  readonly risk?: 'high' | 'sensitive' | null;
  /** The record access keys each data scope is held at; absent when every scope is open. */
  readonly scopes?: Readonly<Record<string, readonly string[]>>;
}

/** What `KeyPermissionEditorProps.scopeRecords` gets for one data scope set to "Selected records". */
export interface KeyScopeRecordsProps {
  readonly resource: { readonly type: string; readonly id: string };
  readonly action: string;
  readonly scope: string;
  readonly value: readonly string[];
  readonly onChange: (ids: readonly string[]) => void;
  readonly readOnly: boolean;
}

/** What the person giving a key holds: every action when `unrestricted`, otherwise `grants`. */
export interface KeyPermissionCeiling {
  readonly unrestricted: boolean;
  readonly grants: readonly {
    readonly resource: { readonly type: string; readonly id: string };
    readonly actions: readonly KeyPermissionCeilingAction[];
  }[];
}

/**
 * The quick settings above a key's table. Each button shows when set: `true` uses the table's own setting, which never
 * turns on a high-risk or sensitive action, so those are turned on one by one. A function replaces it, such as a host
 * applying a template the server resolved, and decides itself what it leaves out: the personal key's Everything I can
 * do also covers the extension tabs, and leaves out sensitive and high-risk actions as the table does.
 */
export interface KeyQuickSettings {
  /** Templates offered in a menu, applied by `onTemplate`. */
  readonly templates?: readonly {
    readonly id: string;
    readonly title: string;
  }[];
  /** The template the draft was last set from, shown in the menu. */
  readonly template?: string;
  readonly onTemplate?: (id: string) => void;
  /** Every action the giver may give a key. */
  readonly everything?: boolean | (() => void);
  /** View of every object and settings module. */
  readonly readOnly?: boolean | (() => void);
  readonly clear?: boolean | (() => void);
}

/** An object whose actions a key may never hold, listed under the table. */
export interface KeyHiddenObject {
  readonly label: string;
  readonly actions: readonly string[];
}

export interface KeyPermissionEditorProps {
  /** The key's grants, as a Permission Set stores them. */
  readonly value: readonly PermissionGrant[];
  readonly onChange?: (grants: readonly PermissionGrant[]) => void;
  /** What the person giving the key holds; required unless `readOnly`. */
  readonly ceiling?: KeyPermissionCeiling;
  readonly readOnly?: boolean;
  /** The key's grants its holder no longer holds: shown struck through. */
  readonly lapsed?: readonly PermissionGrant[];
  /**
   * Where the catalogue comes from: the caller's own, limited to what they hold, unless the host serves one that also
   * names what it shows read-only, such as the actions a key kept after its holder lost them.
   */
  readonly catalogPath?: string;
  /** Shown above the tabs, before the quick settings. */
  readonly header?: ReactNode;
  /** The quick settings and templates shown above the tabs; none without it. */
  readonly quick?: KeyQuickSettings;
  /** A control under a business object's actions, such as the records a key is limited to, by its resource. */
  readonly objectExtra?: (resource: {
    readonly type: string;
    readonly id: string;
  }) => ReactNode;
  /**
   * Shows the first of these resources' rows, in the table's order, each time a new request is passed: opens Business
   * operations, clears the search and filter and unfolds its group, keeping the key's grants. The host moves the
   * focus, such as to its `objectExtra` control in that row.
   */
  readonly reveal?:
    | {
        readonly resources: readonly {
          readonly type: string;
          readonly id: string;
        }[];
      }
    | undefined;
  /**
   * Told once the table is built, and again when it changes, which of the actions it offers are high risk: a host's
   * quick settings leave those out, so turning one on always goes through the table's warning.
   */
  readonly onRisky?: (
    actions: readonly {
      readonly resource: { readonly type: string; readonly id: string };
      readonly action: string;
    }[],
  ) => void;
  /**
   * For a system key, which has no person behind it: a data scope is every record (when the giver holds every record),
   * records chosen from those the giver can see (`scopeRecords`), or none; never one counted from "me".
   */
  readonly systemKey?: boolean;
  /**
   * The control choosing the records of a data scope set to "Selected records", for a system key: the host lists the
   * records the giver can see. Without it, chosen records show as a count.
   */
  readonly scopeRecords?: (props: KeyScopeRecordsProps) => ReactNode;
  /**
   * Whether to show record-level data scope selectors beside enabled actions (default `true`).
   * Set `false` for action-only authorization targets (such as Agents) that inherit record scopes from the waking user.
   */
  readonly showScopes?: boolean;
  readonly className?: string;
}

const resourceKey = (resource: { type: string; id: string }): string =>
  `${resource.type}:${resource.id}`;

export { SELECTED_RECORDS };

/** The ids a stored data scope value chooses; undefined for any other value. */
function chosenIds(value: unknown): readonly string[] | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const type: unknown = Reflect.get(value, 'type');
  const ids: unknown = Reflect.get(value, 'ids');
  return type === 'records' && Array.isArray(ids)
    ? ids.filter((id): id is string => typeof id === 'string')
    : undefined;
}

/** The stored data scope value choosing these records. */
const recordsOf = (ids: readonly string[] | undefined) => ({
  type: 'records',
  ids: [...(ids ?? [])],
});

type ChosenRecords = Readonly<Record<string, readonly string[]>>;

// The records and conditions each draft was left with, so Undo in the table, which returns an earlier draft, brings them
// back too.
const earlier = new WeakMap<
  PermissionValue,
  { readonly chosen: ChosenRecords; readonly filters: PermissionFilters }
>();

/** The scopes a draft leaves on "Same as view", by `filterKey`: the stored grants hold only their values. */
function followingScopes(
  draft: PermissionValue,
  workspace: PermissionWorkspace,
): ReadonlySet<string> {
  const following = new Set<string>();
  for (const [id, binding] of workspace.bindings)
    for (const scope of binding.scopes)
      if (
        scope.visible &&
        scope.follows &&
        draft.grants[id] &&
        draft.grants[scope.follows] &&
        draft.grants[id].scopes?.[scope.key] === undefined
      )
        following.add(filterKey(id, scope.key));
  return following;
}

/** Where the records chosen for the View an action's scope follows are kept. */
function viewKey(
  workspace: PermissionWorkspace,
  id: string,
  scope: string,
): string {
  const view = workspace.bindings
    .get(id)
    ?.scopes.find((item) => item.key === scope)?.follows;
  const leader = view
    ? workspace.bindings.get(view)?.scopes[0]?.key
    : undefined;
  return view && leader ? filterKey(view, leader) : filterKey(id, scope);
}

/** The stored data scope value of an action's scope among grants. */
function storedScope(
  grants: readonly PermissionGrant[],
  resource: { readonly type: string; readonly id: string },
  action: string,
  scope: string,
): unknown {
  const entry = grants
    .find(
      (grant) =>
        grant.resource.type === resource.type &&
        grant.resource.id === resource.id,
    )
    ?.actions.find((item) => item.action === action);
  const scopes: unknown = entry?.policy?.scopes;
  return scopes && typeof scopes === 'object'
    ? Reflect.get(scopes, scope)
    : undefined;
}

function grantKeys(
  grants: readonly PermissionGrant[] | undefined,
): ReadonlySet<string> {
  return new Set(
    (grants ?? []).flatMap((grant) =>
      grant.actions.map(
        (entry) => `${resourceKey(grant.resource)}/${entry.action}`,
      ),
    ),
  );
}

/**
 * Renders in this plugin's translations wherever it is placed, such as on a page of the API keys plugin; what a host
 * passes in (`header`, `objectExtra`) names its own namespace.
 */
export function KeyPermissionEditor(
  props: KeyPermissionEditorProps,
): ReactElement {
  return (
    <NamespaceScope ns={AUTHORIZATION_NAMESPACE}>
      <KeyPermissionTable {...props} />
    </NamespaceScope>
  );
}

function KeyPermissionTable({
  value,
  onChange,
  ceiling,
  readOnly = false,
  lapsed,
  header,
  quick,
  objectExtra,
  reveal,
  onRisky,
  catalogPath = 'authorization/permissionSets/grantableOptions',
  systemKey = false,
  scopeRecords,
  showScopes = true,
  className,
}: KeyPermissionEditorProps): ReactElement {
  const { t, i18n } = useTranslation(AUTHORIZATION_NAMESPACE);
  const app = useClientApplication();
  const settings = useAuthorizationSettings();
  const labels = usePermissionEditorLabels();
  const toaster = useToaster();
  const options = useSettingsData<{ data: AuthorizationOptionsResponse }>(
    catalogPath,
  );
  const text = useMemo(
    () =>
      (item: LocalizedText): string =>
        typeof item === 'string'
          ? item
          : t(item.key, {
              ns: item.ns,
              defaultValue: item.defaultValue ?? item.key,
            }),
    [t],
  );
  const keyTabs = useKeyTabs();
  // A resource on a surface an extension tab owns, such as a portal's, is set in that tab, not in the built-in ones.
  const ownedSurface = useCallback(
    (surface: string) =>
      keyTabs.some((tab) => tabOwnsSurface(tab.surfaces, surface)),
    [keyTabs],
  );
  // Each extension tab's ownership, as the role editor decides it: the one rule for its grants, saves and lapsed ones.
  const owners = useMemo(() => {
    const surfaces = new Map<string, string>();
    for (const section of options.data?.data.sections ?? [])
      for (const sub of section.subsections)
        for (const resource of sub.resources)
          if (resource.type === 'resource' && resource.surface)
            surfaces.set(resource.id, resource.surface);
    return new Map<string, TabOwnership>(
      keyTabs.map((tab) => [
        tab.key,
        tabOwnership(tab, (id) => surfaces.get(id)),
      ]),
    );
  }, [options.data, keyTabs]);
  const ownedByTab = useCallback(
    (resource: PermissionGrant['resource']) =>
      [...owners.values()].some((owns) => owns(resource)),
    [owners],
  );
  const catalog = useMemo(
    () =>
      options.data
        ? permissionWorkspace(
            options.data.data,
            settings.pageCatalog(app.runtime.routes),
            settings.pageTitles,
            {
              text,
              t: (key, values) => t(key, values),
              language: i18n.language,
            },
            settings.workspace,
            'apiKey',
            ownedSurface,
          )
        : undefined,
    [options.data, app, settings, t, text, i18n.language, ownedSurface],
  );
  const shownKeys = useMemo(
    () => (readOnly ? grantKeys([...value, ...(lapsed ?? [])]) : undefined),
    [readOnly, value, lapsed],
  );
  const lapsedKeys = useMemo(() => grantKeys(lapsed), [lapsed]);
  const limited = useMemo(
    () =>
      catalog
        ? keyWorkspace(catalog, {
            ceiling,
            systemKey,
            showScopes,
            selectedLabel: t('settings.keyPermissions.selectedRecords'),
            shown: shownKeys,
            lapsed: lapsedKeys,
            text,
            missing: (actions) =>
              t('settings.keyPermissions.missing', {
                actions: new Intl.ListFormat(i18n.language, {
                  type: 'conjunction',
                }).format(actions),
              }),
          })
        : undefined,
    [
      catalog,
      ceiling,
      systemKey,
      showScopes,
      shownKeys,
      lapsedKeys,
      text,
      t,
      i18n.language,
    ],
  );
  // Read and saved with the scopes the table shows.
  const workspace = useMemo(
    () =>
      catalog && limited
        ? { ...catalog, bindings: limited.bindings }
        : undefined,
    [catalog, limited],
  );
  const shownGrants = useMemo(
    () => (readOnly ? [...value, ...(lapsed ?? [])] : value),
    [readOnly, value, lapsed],
  );
  // The host keeps only grants, which do not say what follows View. While they are the ones this table gave it last,
  // what was left on "Same as view" keeps following; grants from anywhere else, such as a saved key, read as stored.
  const [session, setSession] = useState<{
    readonly grants: readonly PermissionGrant[];
    readonly following: ReadonlySet<string>;
  }>();
  const following = useMemo(
    () =>
      session &&
      !readOnly &&
      (session.grants === value || sameGrants(session.grants, value))
        ? session.following
        : undefined,
    [session, value, readOnly],
  );
  const draft = useMemo(() => {
    if (!workspace) return undefined;
    const stored = draftFromGrants(shownGrants, workspace);
    const read = {
      ...stored,
      draft: {
        ...stored.draft,
        grants: Object.fromEntries(
          Object.entries(stored.draft.grants).map(([id, entry]) => [
            id,
            following && entry.scopes
              ? {
                  scopes: Object.fromEntries(
                    Object.entries(entry.scopes).filter(
                      ([scope]) => !following.has(filterKey(id, scope)),
                    ),
                  ),
                }
              : entry,
          ]),
        ),
      },
    };
    // A data scope stored as chosen records shows as "Selected records", its ids kept beside the draft.
    const chosen: Record<string, readonly string[]> = {};
    const grants = { ...read.draft.grants };
    for (const [id, binding] of workspace.bindings) {
      const entry = grants[id];
      if (!entry) continue;
      for (const scope of binding.scopes) {
        const ids = chosenIds(
          storedScope(shownGrants, binding.resource, binding.action, scope.key),
        );
        if (!ids) continue;
        // It follows View: choosing others there reaches it too.
        if (following?.has(filterKey(id, scope.key))) continue;
        chosen[filterKey(id, scope.key)] = ids;
        grants[id] = {
          ...grants[id],
          scopes: { ...grants[id]?.scopes, [scope.key]: SELECTED_RECORDS },
        };
      }
    }
    return { ...read, draft: { ...read.draft, grants }, chosen };
  }, [workspace, shownGrants, following]);
  // The message offering to undo what choosing records did; it no longer applies after the next change.
  const undoToast = useId();
  const emit = useCallback(
    (
      grants: readonly PermissionGrant[],
      nextFollowing: ReadonlySet<string> | undefined,
    ): void => {
      toaster.close(undoToast);
      setSession({ grants, following: nextFollowing ?? new Set() });
      onChange?.(grants);
    },
    [onChange, toaster, undoToast],
  );
  /**
   * Grants for a draft, with every scope set to "Selected records", or following a View set to it, stored as the
   * records chosen.
   */
  const grantsOf = useCallback(
    (
      next: PermissionValue,
      chosen: ChosenRecords,
      base: readonly PermissionGrant[] = value,
      filters: PermissionFilters | undefined = draft?.filters,
    ): readonly PermissionGrant[] => {
      if (!workspace || !draft) return value;
      const grants = grantsFromDraft(
        next,
        filters ?? draft.filters,
        base,
        workspace,
      );
      return grants.map((grant) => ({
        ...grant,
        actions: grant.actions.map((entry) => {
          const id = [...workspace.bindings].find(
            ([, binding]) =>
              binding.resource.type === grant.resource.type &&
              binding.resource.id === grant.resource.id &&
              binding.action === entry.action,
          )?.[0];
          const picked = id ? next.grants[id]?.scopes : undefined;
          // A manual directory selection starts at the issuer's unrestricted
          // scope. Never replace an existing grant or a narrower selection.
          if (
            id &&
            !draft.draft.grants[id] &&
            !picked &&
            grant.resource.type === 'resource' &&
            grant.resource.id === 'users' &&
            entry.action === 'view'
          ) {
            const held = ceiling?.grants
              .find(
                (g) =>
                  g.resource.type === 'resource' && g.resource.id === 'users',
              )
              ?.actions.find((a) => a.action === 'view');
            const slot = workspace.bindings.get(id)?.scopes[0]?.key;
            if (
              slot &&
              (ceiling?.unrestricted ||
                held?.scopes?.[slot]?.includes(ALL_RECORDS))
            )
              return {
                ...entry,
                policy: { type: 'composite', scopes: { [slot]: ALL_RECORDS } },
              };
          }
          const scopes: unknown = entry.policy?.scopes;
          if (
            !id ||
            (!picked && !systemKey) ||
            !scopes ||
            typeof scopes !== 'object'
          )
            return entry;
          const replaced = Object.fromEntries(
            Object.entries(scopes as Record<string, unknown>).map(
              ([key, stored]) => {
                if (picked?.[key] === SELECTED_RECORDS)
                  return [key, recordsOf(chosen[filterKey(id, key)])];
                // Copied from the View it follows, whose chosen records are kept under that View.
                if (systemKey && stored === SELECTED_RECORDS)
                  return [key, recordsOf(chosen[viewKey(workspace, id, key)])];
                return [key, stored];
              },
            ),
          );
          return {
            ...entry,
            policy: { ...entry.policy!, scopes: replaced },
          };
        }),
      }));
    },
    [workspace, draft, value, ceiling, systemKey],
  );
  /** The objects with a key of the conditions or records each scope holds, so two scopes of one name are told apart. */
  const withConfigured = useCallback(
    (
      objects: readonly PermissionObject[],
      chosen: ChosenRecords,
    ): readonly PermissionObject[] =>
      !showScopes || !workspace || !draft
        ? objects
        : objects.map((object) => ({
            ...object,
            actions: object.actions.map((action) =>
              action.scopes
                ? {
                    ...action,
                    scopes: action.scopes.map((slot) => {
                      const key = filterKey(action.id, slot.id);
                      const view = viewKey(workspace, action.id, slot.id);
                      const own = chosen[key] ?? [];
                      const viewed = chosen[view] ?? [];
                      // Records all among View's are inside it, so they read as the same and are left alone.
                      const records = own.every((id) => viewed.includes(id))
                        ? viewed
                        : own;
                      return {
                        ...slot,
                        configured: {
                          [CUSTOM_FILTER]:
                            filterSignature(draft.filters[key]) ?? '',
                          [SELECTED_RECORDS]: JSON.stringify(
                            [...records].sort(),
                          ),
                        },
                      };
                    }),
                  }
                : action,
            ),
          })),
    [showScopes, workspace, draft],
  );
  /** Choose the records of a scope. Actions holding other records of their own than a View now has are limited to it. */
  const chooseRecords = useCallback(
    (actionId: string, slotId: string, ids: readonly string[]): void => {
      if (!workspace || !limited || !draft) return;
      const key = filterKey(actionId, slotId);
      const chosen: Record<string, readonly string[]> = {
        ...draft.chosen,
        [key]: ids,
      };
      const widened = (draft.chosen[key] ?? []).every((id) => ids.includes(id));
      const change = widened
        ? { grants: draft.draft.grants, notices: [] }
        : capFollowers(
            withConfigured(
              [
                ...limited.objects,
                ...limited.settings.flatMap((page) => page.objects),
              ],
              chosen,
            ),
            draft.draft.grants,
            actionId,
            slotId,
          );
      if (!widened)
        for (const [id, binding] of workspace.bindings)
          for (const scope of binding.scopes) {
            const own = filterKey(id, scope.key);
            if (
              scope.follows === actionId &&
              change.grants[id]?.scopes?.[scope.key] === SELECTED_RECORDS &&
              slotId === workspace.bindings.get(actionId)?.scopes[0]?.key
            )
              // Records of its own only lose the ones View lost; only a wider scope takes View's.
              chosen[own] =
                draft.chosen[own]?.filter((record) => ids.includes(record)) ??
                ids;
          }
      const next = { ...draft.draft, grants: change.grants };
      emit(grantsOf(next, chosen), followingScopes(next, workspace));
      for (const notice of change.notices)
        toaster.show({
          id: undoToast,
          type: 'info',
          title: labels.notice(notice),
          action: {
            label: labels.undo,
            onClick: () => emit(value, following),
          },
        });
    },
    [
      workspace,
      limited,
      draft,
      withConfigured,
      emit,
      grantsOf,
      toaster,
      undoToast,
      labels,
      value,
      following,
    ],
  );
  const withRecords = useCallback(
    (items: readonly PermissionObject[]): readonly PermissionObject[] => {
      const objects = draft ? withConfigured(items, draft.chosen) : items;
      return !showScopes || !systemKey || !workspace || !draft
        ? objects
        : objects.map((object) => ({
            ...object,
            actions: object.actions.map((action) => {
              const binding = workspace.bindings.get(action.id);
              if (!binding || !action.scopes) return action;
              return {
                ...action,
                scopes: action.scopes.map((slot) => {
                  if (
                    draft.draft.grants[action.id]?.scopes?.[slot.id] !==
                    SELECTED_RECORDS
                  )
                    return slot;
                  const key = filterKey(action.id, slot.id);
                  const ids = draft.chosen[key] ?? [];
                  return {
                    ...slot,
                    // An action following View is not offered this choice, but still names it once it holds records of its
                    // own.
                    ...(slot.options?.length &&
                    !slot.options.some(
                      (option) => option.value === SELECTED_RECORDS,
                    )
                      ? {
                          options: [
                            ...slot.options,
                            {
                              value: SELECTED_RECORDS,
                              label: t(
                                'settings.keyPermissions.selectedRecords',
                              ),
                            },
                          ],
                        }
                      : {}),
                    configuration: scopeRecords ? (
                      scopeRecords({
                        resource: binding.resource,
                        action: binding.action,
                        scope: slot.id,
                        value: ids,
                        readOnly: readOnly || !onChange,
                        onChange: (next) =>
                          chooseRecords(action.id, slot.id, next),
                      })
                    ) : (
                      <span className='text-xs text-muted-foreground'>
                        {t('settings.keyPermissions.recordsChosen', {
                          count: ids.length,
                        })}
                      </span>
                    ),
                  };
                }),
              };
            }),
          }));
    },
    [
      showScopes,
      systemKey,
      workspace,
      draft,
      scopeRecords,
      readOnly,
      onChange,
      withConfigured,
      chooseRecords,
      t,
    ],
  );
  const objects = useMemo(
    () =>
      limited && objectExtra
        ? withRecords(limited.objects).map((object) => {
            const binding = object.actions
              .map((action) => workspace?.bindings.get(action.id))
              .find(Boolean);
            const extra = binding ? objectExtra(binding.resource) : undefined;
            return extra
              ? {
                  ...object,
                  footnote: (
                    <>
                      {extra}
                      {object.footnote ? (
                        <span className='block'>{object.footnote}</span>
                      ) : null}
                    </>
                  ),
                }
              : object;
          })
        : limited
          ? withRecords(limited.objects)
          : undefined,
    [limited, objectExtra, workspace, withRecords],
  );

  // The rows a host asked to show, as the table's object ids; a new request only when the host makes one.
  const revealObjects = useMemo(() => {
    if (!reveal || !limited || !workspace) return undefined;
    const wanted = new Set(reveal.resources.map(resourceKey));
    return {
      ids: limited.objects
        .filter((object) =>
          object.actions.some((action) => {
            const binding = workspace.bindings.get(action.id);
            return binding ? wanted.has(resourceKey(binding.resource)) : false;
          }),
        )
        .map((object) => object.id),
    };
  }, [reveal, limited, workspace]);

  const risky = useMemo(() => {
    if (!limited || !workspace) return [];
    return [
      ...limited.objects,
      ...limited.settings.flatMap((page) => page.objects),
    ]
      .flatMap((object) => object.actions)
      .filter((action) => action.risk === 'high' && !action.humanOnly)
      .flatMap((action) => {
        const binding = workspace.bindings.get(action.id);
        return binding
          ? [{ resource: binding.resource, action: binding.action }]
          : [];
      });
  }, [limited, workspace]);
  const riskyKey = JSON.stringify(risky);
  const reportRef = useRef(onRisky);
  useEffect(() => {
    reportRef.current = onRisky;
  });
  // Told again only when what is risky changes, not on every new callback.
  useEffect(() => {
    if (workspace) reportRef.current?.(JSON.parse(riskyKey) as typeof risky);
  }, [riskyKey, workspace]);

  // The giver's holdings as grants, for a tab to list no more than they hold.
  const ceilingGrants = useMemo<readonly PermissionGrant[]>(
    () =>
      (ceiling?.grants ?? []).flatMap((grant) => {
        const actions = grant.actions
          .filter((entry) => !entry.humanOnly)
          .map((entry) => ({ action: entry.action }));
        return actions.length ? [{ resource: grant.resource, actions }] : [];
      }),
    [ceiling],
  );
  const extraTabs = useMemo<readonly PermissionEditorExtraTab[]>(
    () =>
      keyTabs.map((tab) => ({
        value: `extension:${tab.key}`,
        label: text(tab.title),
        ...(tab.icon
          ? { icon: <tab.icon aria-hidden className='size-4' /> }
          : {}),
        content: (
          <Suspense fallback={<SettingsLoading />}>
            <KeyTabContent
              tab={tab}
              props={{
                target: 'apiKey',
                editable: !readOnly && Boolean(onChange),
                value: ownedGrants(value, owners.get(tab.key) ?? none),
                lapsed: ownedGrants(lapsed ?? [], owners.get(tab.key) ?? none),
                onChange: (next) =>
                  emit(
                    withOwnedGrants(value, owners.get(tab.key) ?? none, next),
                    following,
                  ),
                ceiling: ceiling?.unrestricted
                  ? null
                  : ownedGrants(ceilingGrants, owners.get(tab.key) ?? none),
              }}
            />
          </Suspense>
        ),
      })),
    [
      keyTabs,
      text,
      readOnly,
      onChange,
      value,
      lapsed,
      ceiling,
      ceilingGrants,
      owners,
      emit,
      following,
    ],
  );

  if (options.error) return <SettingsError error={options.error} />;
  if (!workspace || !limited || !draft || !objects) return <SettingsLoading />;

  const change = (next: PermissionValue): void => {
    if (readOnly || !onChange) return;
    const held = earlier.get(next) ?? {
      // A View just set to "Selected records" holds none yet, so neither do the actions limited to it.
      chosen: copyFollowed<readonly string[]>(
        draft.draft.grants,
        next.grants,
        draft.chosen,
        workspace,
        SELECTED_RECORDS,
        [],
      ),
      filters: copyFollowed(
        draft.draft.grants,
        next.grants,
        draft.filters,
        workspace,
        CUSTOM_FILTER,
      ),
    };
    earlier.set(draft.draft, { chosen: draft.chosen, filters: draft.filters });
    emit(
      grantsOf(next, held.chosen, value, held.filters),
      followingScopes(next, workspace),
    );
  };
  const settingsObjects = limited.settings.flatMap((page) => page.objects);
  // A quick setting sets the key's whole permissions, not only the built-in tables: Clear leaves nothing, Read only
  // keeps only reading, in the tables and in the extension tabs, and Everything keeps what extension tabs set.
  // Grants shown nowhere are dropped, so nothing the person cannot see survives.
  const quickSet = (mode: 'everything' | 'readOnly' | 'clear') => (): void => {
    if (readOnly || !onChange) return;
    if (mode === 'clear') {
      emit([], undefined);
      return;
    }
    const table: PermissionValue = {
      ...draft.draft,
      grants: quickKeyGrants(
        [...limited.objects, ...settingsObjects],
        draft.draft.grants,
        mode,
      ),
    };
    const extensions =
      mode === 'everything'
        ? ownedGrants(value, ownedByTab)
        : keyReadGrants(ceiling, ownedByTab);
    emit(
      grantsOf(table, draft.chosen, extensions),
      followingScopes(table, workspace),
    );
  };
  const quickBar =
    quick && !readOnly && onChange ? (
      <KeyQuickBar
        templates={quick.templates}
        template={quick.template}
        onTemplate={quick.onTemplate}
        everything={
          typeof quick.everything === 'function'
            ? quick.everything
            : quick.everything
              ? quickSet('everything')
              : undefined
        }
        readOnly={
          typeof quick.readOnly === 'function'
            ? quick.readOnly
            : quick.readOnly
              ? quickSet('readOnly')
              : undefined
        }
        clear={
          typeof quick.clear === 'function'
            ? quick.clear
            : quick.clear
              ? quickSet('clear')
              : undefined
        }
      />
    ) : null;

  return (
    <div className={cn('grid min-w-0 gap-3', className)}>
      <PermissionEditor
        menus={[]}
        objects={objects}
        settings={limited.settings.map((page) => ({
          ...page,
          objects: withRecords(page.objects),
        }))}
        value={draft.draft}
        onChange={change}
        readOnly={readOnly}
        framed={false}
        credential
        builtInTabs={['objects', 'settings']}
        tabs={extraTabs}
        // An application without business objects opens on what it has.
        defaultTab={
          !objects.length && limited.settings.length ? 'settings' : 'objects'
        }
        revealObjects={revealObjects}
        header={
          header || quickBar ? (
            <div className='grid min-w-0 gap-2'>
              {header}
              {quickBar}
            </div>
          ) : undefined
        }
        labels={labels}
      />
      {readOnly ? null : <KeyHiddenPermissions hidden={limited.hidden} />}
    </div>
  );
}

type KeyTab = AuthorizationContentTab<AuthorizationRoleTabProps>;

const none: TabOwnership = () => false;

const keyTabModules = new WeakMap<
  KeyTab['component'],
  Promise<{ readonly default: ComponentType<AuthorizationRoleTabProps> }>
>();

function KeyTabContent({
  tab,
  props,
}: {
  readonly tab: KeyTab;
  readonly props: AuthorizationRoleTabProps;
}): ReactElement {
  let module = keyTabModules.get(tab.component);
  if (!module) {
    module = tab.component();
    keyTabModules.set(tab.component, module);
  }
  return createElement(use(module).default, props);
}

/** The registered permission tabs that declare they apply to API keys too. */
function useKeyTabs(): readonly KeyTab[] {
  const settings = useAuthorizationSettings();
  const tabs = useSyncExternalStore(
    settings.roleTabs.subscribe,
    settings.roleTabs.list,
  );
  return useMemo(() => tabsFor(tabs, 'apiKey'), [tabs]);
}

export default KeyPermissionEditor;
