import { RoleTabBoundary, RoleTabContent } from './role-tab-content.js';
import type { Dispatch, ReactElement, SetStateAction } from 'react';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import {
  ApiClientError,
  useClientApplication,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useAuthorizationClient } from '../use-authorization-client.js';
import {
  type AuthorizationOptionsResponse,
  type LocalizedText,
  type PermissionGrant,
  type PermissionSet,
} from '../authorization-client.js';
import {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router';
import {
  type PermissionEditorExtraTab,
  type PermissionLapsedGrant,
  type PermissionObjectHint,
  type PermissionValue,
} from '#components/permission-editor';
import { permissionChanges } from '#components/permission-editor-model';
import { Skeleton } from '#components/ui/skeleton';
import {
  tabOwnsSurface,
  type AuthorizationContentTab,
  type AuthorizationRoleTabProps,
  type AuthorizationRoleTabSummary,
} from './extensions.js';
import { useCan } from '../use-can.js';
import { lapsedGrants, withoutLapsed } from './lapsed-grants.js';
import { useRuleHints } from './role-rule-hints.js';
import { useAuthorizationRevision } from '../use-authorization-revision.js';
import { RoleMembers } from './role-members.js';
import { useRoleMembers, type RoleMemberType } from './use-role-members.js';
import {
  useSettingsData,
  useSettingsLeave,
  useRolePermission,
} from './hooks.js';
import { useAuthorizationSettings } from './use-authorization-settings.js';
import { permissionWorkspace } from './permission-workspace.js';
import { withPermissionFilters } from './permission-filters.js';
import {
  applyFilter,
  copyFollowed,
  CUSTOM_FILTER,
  draftFromGrants,
  grantsFromDraft,
  PRESERVED_SCOPE,
  sameGrants,
  unconfiguredFilter,
  filterKey,
  type PermissionFilters,
} from './permissions-model.js';
import { usePermissionEditorLabels } from './permission-editor-labels.js';
import {
  ownedGrants,
  tabOwnership,
  tabsFor,
  withOwnedGrants,
  type TabOwnership,
} from './tab-grants.js';

const EMPTY_VALUE: PermissionValue = { menus: [], grants: {} };

/** The list services shared with the role editor through its route outlet. */
export interface RolesOutletContext {
  readonly reload: () => void;
  readonly setEditorLocked: (locked: boolean) => void;
  /** The roles list path, for links between roles. */
  readonly base: string;
  /** Opens the New role dialog over the list, for the New role address. */
  readonly openCreate?: () => void;
}

// The filters each draft was left with, so Undo in the editor, which returns an earlier draft, brings them back too.
const earlierFilters = new WeakMap<PermissionValue, PermissionFilters>();

const NO_TAB_BADGES: Readonly<Record<string, number>> = Object.freeze({});

type Translate = ReturnType<typeof useTranslation>['t'];
/** Application validation for a role draft before it reaches review. */
export interface RoleFormOptions {
  readonly validate?: (draft: {
    readonly key: string;
    readonly name: string;
    readonly grants: readonly PermissionGrant[];
  }) => string | undefined;
}
interface RoleFormModel {
  /** @deprecated A role is created from the New role dialog; the form only edits a saved role. Always false. */
  creating: boolean;
  name: string;
  roleKey: string;
  readOnly: boolean;
  /** @deprecated The name is edited in the Rename dialog. Always false. */
  nameInvalid: boolean;
  /** @deprecated The name is edited in the Rename dialog; does nothing. */
  setNameDraft: Dispatch<SetStateAction<string | undefined>>;
  /** @deprecated A saved role's key does not change. Always false. */
  keyInvalid: boolean;
  /** @deprecated A saved role's key does not change. Always false. */
  keyConflict: boolean;
  /** @deprecated A saved role's key does not change; does nothing. */
  setKeyConflict: Dispatch<SetStateAction<boolean>>;
  /** @deprecated A saved role's key does not change; does nothing. */
  setKeyDraft: Dispatch<SetStateAction<string | undefined>>;
  unrestricted: boolean;
  initial: PermissionSet | undefined;
  dirty: boolean;
  allowed: boolean;
  busy: boolean;
  discard: () => void;
  request: Pick<
    ReturnType<typeof useSettingsData<{ data: PermissionSet }>>,
    'data' | 'loading' | 'error' | 'reload'
  >;
  options: Pick<
    ReturnType<typeof useSettingsData<{ data: AuthorizationOptionsResponse }>>,
    'data' | 'loading' | 'error' | 'reload'
  >;
  error: unknown;
  setReloadConfirm: Dispatch<SetStateAction<boolean>>;
  sourceKey: string | undefined;
  location: ReturnType<typeof useLocation>;
  /** Checks the draft and opens the review; the form is no longer read. */
  save: (form?: HTMLFormElement) => Promise<void>;
  workspace: ReturnType<typeof permissionWorkspace> | undefined;
  objects: ReturnType<typeof withPermissionFilters>;
  value: PermissionValue;
  setDraft: Dispatch<SetStateAction<PermissionValue | undefined>>;
  labels: ReturnType<typeof usePermissionEditorLabels>;
  highRisk: boolean;
  changes: ReturnType<typeof permissionChanges>;
  notes: string[];
  /** What each extension tab changed and its high-risk actions, for the review. */
  extensionChanges: readonly {
    readonly title: string;
    readonly items: readonly string[];
    readonly risky: number;
  }[];
  extraTabs: readonly PermissionEditorExtraTab[];
  /** @deprecated The editor's tabs show no change counts; always empty, kept for pages that still pass it on. */
  tabBadges: Readonly<Record<string, number>>;
  reviewing: boolean;
  setReviewing: Dispatch<SetStateAction<boolean>>;
  persist: () => Promise<void>;
  leave: ReturnType<typeof useSettingsLeave>;
  reloadConfirm: boolean;
  reload: () => void;
  validationError: string | undefined;
  /** The role's members, managed apart from the draft; undefined until the role has loaded. */
  members: ReactElement | undefined;
  /** Stored actions nothing declares any more, listed under Business operations. */
  lapsed: readonly PermissionLapsedGrant[];
  removeLapsed: (id: string) => void;
  /** The data rules in effect on each object's table. */
  objectHints: Readonly<Record<string, readonly PermissionObjectHint[]>>;
}

/**
 * Loads the routed role and manages the draft, review and save. A role is created, renamed and duplicated from the
 * list's dialog, so the form edits the permissions of a saved role. An application validator can block the review
 * with a message.
 */
export function useRoleForm(
  t: Translate,
  { validate }: RoleFormOptions = {},
): RoleFormModel {
  const { key } = useParams();
  const { i18n } = useTranslation();
  const app = useClientApplication();
  const authz = useAuthorizationClient();
  const toaster = useToaster();
  const location = useLocation();
  const parent = useOutletContext<RolesOutletContext>();
  const navigate = useNavigate();
  const { base, openCreate } = parent;
  // A role page ejected before the New role dialog returned still renders this form at the New role address. Such a
  // copy has no key to edit, so the address does what the current page does: back to the list, with the dialog open.
  useEffect(() => {
    if (key) return;
    openCreate?.();
    void navigate({ pathname: base, search: '' }, { replace: true });
  }, [key, base, openCreate, navigate]);
  const sourceKey = key;
  const request = useSettingsData<{ data: PermissionSet }>(
    `authorization/permissionSets/${encodeURIComponent(key ?? '')}`,
    {
      keepPreviousData: true,
      active: Boolean(key),
      scopes: key
        ? [`authorization/permissionSets/${encodeURIComponent(key)}`]
        : [],
    },
  );
  const missingRef = useRef<unknown>(undefined);
  useEffect(() => {
    if (
      request.error instanceof ApiClientError &&
      request.error.status === 404 &&
      missingRef.current !== request.error
    ) {
      missingRef.current = request.error;
      parent.reload();
    }
  }, [request.error, parent]);
  const options = useSettingsData<{ data: AuthorizationOptionsResponse }>(
    'authorization/permissionSets/options',
  );
  const canUpdate = useRolePermission('edit');
  const text = useCallback(
    (value: LocalizedText): string =>
      typeof value === 'string'
        ? value
        : t(value.key, {
            ns: value.ns,
            defaultValue: value.defaultValue ?? value.key,
          }),
    [t],
  );
  const initial = key ? request.data?.data : undefined;
  const originalGrants = useMemo(
    () => (key ? (request.data?.data.grants ?? []) : []),
    [key, request.data],
  );
  const [draft, setDraft] = useState<PermissionValue>();
  const [filters, setFilters] = useState<PermissionFilters>();
  // The message offering to undo what new filter conditions did; it no longer applies after the next change.
  const undoToast = useId();
  const [editingFilter, setEditingFilter] = useState<string>();
  const { session } = useAuthentication();
  const submission = useSubmission({
    scope: `${session?.user.id}:settings:role:${key}`,
  });
  const [requestBusy, setRequestBusy] = useState(false);
  // The role as it was before a save: the draft stays on screen, read-only, until the saved role has loaded.
  const [savedFrom, setSavedFrom] = useState<unknown>();
  const busy = requestBusy || submission.submitting || savedFrom !== undefined;
  const [error, setError] = useState<unknown>();
  const [reloadConfirm, setReloadConfirm] = useState(false);
  const [validationError, setValidationError] = useState<string>();
  const labels = usePermissionEditorLabels();
  const settings = useAuthorizationSettings();
  const objectHints = useRuleHints(
    useCallback(
      (key: string, values?: Record<string, unknown>) => t(key, values),
      [t],
    ),
  );
  const roleTabs = useAllowedRoleTabs();
  const ownedSurface = useCallback(
    (surface: string) =>
      roleTabs.some((tab) => tabOwnsSurface(tab.surfaces, surface)),
    [roleTabs],
  );
  // Each extension tab's ownership, the one rule for its grants, its saves and its lapsed grants.
  const owners = useMemo(() => {
    const surfaces = new Map<string, string>();
    for (const section of options.data?.data.sections ?? [])
      for (const sub of section.subsections)
        for (const resource of sub.resources)
          if (resource.type === 'resource' && resource.surface)
            surfaces.set(resource.id, resource.surface);
    return new Map(
      roleTabs.map((tab) => [
        tab.key,
        tabOwnership(tab, (id) => surfaces.get(id)),
      ]),
    );
  }, [options.data, roleTabs]);

  const workspace = useMemo(
    () =>
      options.data
        ? permissionWorkspace(
            options.data.data,
            settings.pageCatalog(app.runtime.routes),
            settings.pageTitles,
            {
              text: (value) =>
                typeof value === 'string'
                  ? value
                  : t(value.key, {
                      ns: value.ns,
                      defaultValue: value.defaultValue ?? value.key,
                    }),
              t: (key, values) => t(key, values),
              language: i18n.language,
            },
            settings.workspace,
            'role',
            ownedSurface,
          )
        : undefined,
    [options.data, app, settings, t, i18n.language, ownedSurface],
  );
  const loaded = useMemo(
    () => (workspace ? draftFromGrants(originalGrants, workspace) : undefined),
    [workspace, originalGrants],
  );
  const value = useMemo(
    () => draft ?? loaded?.draft ?? EMPTY_VALUE,
    [draft, loaded],
  );
  const currentFilters = useMemo(
    () => filters ?? loaded?.filters ?? {},
    [filters, loaded],
  );
  const closeUndo = (): void => toaster.close(undoToast);
  const changeDraft: Dispatch<SetStateAction<PermissionValue | undefined>> = (
    action,
  ) => {
    const next = typeof action === 'function' ? action(draft) : action;
    closeUndo();
    if (next && workspace) {
      const nextFilters =
        earlierFilters.get(next) ??
        copyFollowed(
          value.grants,
          next.grants,
          currentFilters,
          workspace,
          CUSTOM_FILTER,
        );
      earlierFilters.set(value, currentFilters);
      if (nextFilters !== currentFilters) setFilters(nextFilters);
    }
    setDraft(next);
  };
  // What role tabs declaring resource types changed, by tab key: saved with the rest of the draft.
  const [tabDrafts, setTabDrafts] = useState<
    ReadonlyMap<
      string,
      {
        owns: TabOwnership;
        review: readonly string[];
        grants: readonly PermissionGrant[];
      }
    >
  >(() => new Map());
  const [removedLapsed, setRemovedLapsed] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const grants = useMemo(() => {
    let next = workspace
      ? grantsFromDraft(value, currentFilters, originalGrants, workspace)
      : originalGrants;
    for (const tab of tabDrafts.values())
      next = withOwnedGrants(next, tab.owns, tab.grants);
    return removedLapsed.size ? withoutLapsed(next, removedLapsed) : next;
  }, [
    workspace,
    value,
    currentFilters,
    originalGrants,
    tabDrafts,
    removedLapsed,
  ]);
  // Stored actions the catalog no longer declares, read from the draft so a removal shows at once in every tab.
  const lapsed = useMemo(
    () =>
      options.data
        ? lapsedGrants(grants, options.data.data, (resource) =>
            [...owners.values()].some((owns) => owns(resource)),
          )
        : [],
    [options.data, grants, owners],
  );
  // The ones removed, for the review: those no longer in the draft.
  const removedLapsedLabels = useMemo(() => {
    if (!removedLapsed.size || !options.data) return [];
    return lapsedGrants(originalGrants, options.data.data, () => false)
      .filter((grant) => removedLapsed.has(grant.id))
      .map((grant) => `${text(grant.object)} · ${grant.label}`);
  }, [removedLapsed, options.data, originalGrants, text]);
  const name = initial ? text(initial.title ?? initial.key) : '';
  const roleKey = initial?.key ?? key ?? '';
  const dirty =
    tabDrafts.size > 0 ||
    removedLapsed.size > 0 ||
    Boolean(
      workspace &&
      loaded &&
      (draft || filters) &&
      !sameGrants(
        grants,
        grantsFromDraft(
          loaded.draft,
          loaded.filters,
          originalGrants,
          workspace,
        ),
      ),
    );
  const leave = useSettingsLeave(dirty, busy);
  const { setEditorLocked } = parent;
  useEffect(() => {
    setEditorLocked(dirty || busy);
    return () => setEditorLocked(false);
  }, [dirty, busy, setEditorLocked]);
  const unrestricted = Boolean(initial?.unrestricted);
  const allowed =
    canUpdate &&
    !unrestricted &&
    (!initial?.protection || initial.protection.allow.includes('update'));
  const readOnly = !allowed || busy;
  const originalRevisionRef = useRef<string | undefined>(undefined);
  const canAssign = useRolePermission('assign');
  const [reviewing, setReviewing] = useState(false);

  const changes = useMemo(
    () =>
      workspace
        ? permissionChanges(
            loaded?.draft ?? EMPTY_VALUE,
            value,
            workspace.menus,
            workspace.objects,
            workspace.settings,
            loaded?.filters,
            currentFilters,
            {
              [PRESERVED_SCOPE]: t('settings.permissionEditor.savedScope'),
            },
          )
        : [],
    [workspace, loaded, value, currentFilters, t],
  );
  const notes = useMemo(() => {
    const list: string[] = [];
    for (const label of removedLapsedLabels)
      list.push(t('settings.review.lapsedRemoved', { name: label }));
    // A stored difference the review cannot name, such as a parameter of a saved scope.
    if (dirty && !changes.length && !list.length && !tabDrafts.size)
      list.push(t('settings.review.other'));
    return list;
  }, [dirty, changes, tabDrafts, removedLapsedLabels, t]);
  // What each extension tab reports of itself: its count pill, and its high-risk actions for the review.
  const [tabSummaries, setTabSummaries] = useState<
    ReadonlyMap<string, AuthorizationRoleTabSummary>
  >(() => new Map());
  const summarize = useCallback(
    (key: string, summary: AuthorizationRoleTabSummary) =>
      setTabSummaries((current) => {
        const previous = current.get(key);
        if (
          previous &&
          previous.enabled === summary.enabled &&
          previous.total === summary.total &&
          previous.risky === summary.risky
        )
          return current;
        return new Map(current).set(key, summary);
      }),
    [],
  );
  // What the extension tabs changed, for the review: each tab's lines and the high-risk actions it has on.
  const extensionChanges = useMemo(
    () =>
      roleTabs.flatMap((tab) => {
        const draft = tabDrafts.get(tab.key);
        if (!draft) return [];
        return [
          {
            title: text(tab.title),
            items: draft.review,
            risky: tabSummaries.get(tab.key)?.risky ?? 0,
          },
        ];
      }),
    [roleTabs, tabDrafts, tabSummaries, text],
  );
  const highRisk =
    changes.some((change) => change.risk === 'high') ||
    extensionChanges.some((change) => change.risky > 0);
  const memberTypes = useMemo<readonly RoleMemberType[]>(
    () =>
      (options.data?.data.subjectTypes ?? []).map((type) => ({
        type: type.type,
        title: type.title,
        directory: type.selection.type === 'collection',
      })),
    [options.data],
  );
  // Permission check sits beside Roles, with the member's user picked. Only an unrestricted role may open it, so the
  // link is offered to nobody else.
  const inspector = useCan('unrestricted').can;
  const checkHref = useCallback(
    (userId: string) =>
      `${parent.base.slice(0, parent.base.lastIndexOf('/'))}/permission-check?${new URLSearchParams({ user: userId })}`,
    [parent.base],
  );
  // The role's members live here, in the page that stays mounted, so a change made in Members keeps updating the list
  // and its count after the person switches to Permissions, and coming back shows them without reading again.
  const memberState = useRoleMembers({
    permissionSet: key,
    types: memberTypes,
    text: useCallback(
      (value: LocalizedText | undefined) =>
        value === undefined ? '' : text(value),
      [text],
    ),
  });
  const members =
    !key || !initial ? undefined : (
      <RoleMembers
        permissionSet={key}
        types={memberTypes}
        assignableTo={initial.protection?.assignableTo}
        editable={canAssign}
        checkHref={inspector ? checkHref : undefined}
        state={memberState}
      />
    );
  // An unrestricted role shows the extension tabs too, read-only like the built-in tabs, each showing what such a role
  // reaches.
  const extraTabs = useMemo<readonly PermissionEditorExtraTab[]>(() => {
    return [
      ...roleTabs.map((tab) => ({
        value: `extension:${tab.key}`,
        ...(tab.icon
          ? { icon: <tab.icon aria-hidden className='size-4' /> }
          : {}),
        label:
          typeof tab.title === 'string'
            ? tab.title
            : t(tab.title.key, {
                ns: tab.title.ns,
                defaultValue: tab.title.defaultValue ?? tab.title.key,
              }),
        content: (
          <RoleTabBoundary>
            <Suspense fallback={<Skeleton className='h-48 w-full' />}>
              <RoleTabContent
                tab={tab}
                props={{
                  target: 'role',
                  ...(initial ? { permissionSet: initial } : {}),
                  editable: allowed && !unrestricted,
                  unrestricted,
                  ceiling: null,
                  lapsed: lapsed.flatMap((grant) =>
                    owners.get(tab.key)?.(grant.grant.resource)
                      ? [grant.grant]
                      : [],
                  ),
                  onSummary: (summary) => summarize(tab.key, summary),
                  // The former callback: a count of high-risk actions only.
                  onRisky: (risky) =>
                    summarize(tab.key, {
                      ...(tabSummaries.get(tab.key) ?? { enabled: 0 }),
                      risky,
                    }),
                  value: ownedGrants(grants, owners.get(tab.key) ?? none),
                  onChange: (next, label) => {
                    const owns = owners.get(tab.key);
                    if (!owns) return;
                    const before = ownedGrants(originalGrants, owns);
                    const after = ownedGrants(next, owns);
                    const keyOf = (grant: PermissionGrant) =>
                      JSON.stringify([grant.resource.type, grant.resource.id]);
                    const previous = new Map(
                      before.map((grant) => [keyOf(grant), grant]),
                    );
                    const updated = new Map(
                      after.map((grant) => [keyOf(grant), grant]),
                    );
                    const review: string[] = [];
                    for (const id of new Set([
                      ...previous.keys(),
                      ...updated.keys(),
                    ])) {
                      const old = previous.get(id);
                      const grant = updated.get(id);
                      if (sameGrants(old ? [old] : [], grant ? [grant] : []))
                        continue;
                      const resource = (grant ?? old)!.resource;
                      const kind = !grant ? 'removed' : old ? 'scope' : 'added';
                      review.push(
                        [
                          text(tab.title),
                          t('settings.review.' + kind),
                          label?.(resource) ?? resource.id,
                        ].join(' · '),
                      );
                    }
                    setTabDrafts((current) => {
                      const drafts = new Map(current);
                      if (review.length)
                        drafts.set(tab.key, { owns, grants: after, review });
                      else drafts.delete(tab.key);
                      return drafts;
                    });
                  },
                }}
              />
            </Suspense>
          </RoleTabBoundary>
        ),
      })),
    ];
  }, [
    unrestricted,
    initial,
    lapsed,
    owners,
    summarize,
    tabSummaries,
    roleTabs,
    originalGrants,
    text,
    allowed,
    grants,
    t,
  ]);

  const reset = (): void => {
    setDraft(undefined);
    setFilters(undefined);
    setTabDrafts(new Map());
    setRemovedLapsed(new Set());
    setEditingFilter(undefined);
    setValidationError(undefined);
    setError(undefined);
    setReviewing(false);
  };
  if (
    savedFrom !== undefined &&
    (request.data !== savedFrom || request.error)
  ) {
    setSavedFrom(undefined);
    if (!request.error) reset();
  }

  const save = async (): Promise<void> => {
    if (options.error || !workspace || !initial || request.error) return;
    const incomplete = unconfiguredFilter(
      value.grants,
      currentFilters,
      workspace,
    );
    if (incomplete) {
      setEditingFilter(filterKey(incomplete.action, incomplete.scope));
      return;
    }
    setEditingFilter(undefined);
    const validationError = validate?.({
      key: roleKey.trim(),
      name: name.trim(),
      grants,
    });
    setValidationError(validationError);
    if (validationError) return;
    closeUndo();
    // Every save is reviewed first; the review's confirmation saves.
    setReviewing(true);
  };

  const persist = async (): Promise<void> => {
    if (!workspace || !key || !initial) return;
    setRequestBusy(true);
    setError(undefined);
    try {
      originalRevisionRef.current ??= initial.revision;
      const input = {
        key: initial.key,
        title: initial.title,
        grants,
        ...(initial.revision
          ? { expectedRevision: originalRevisionRef.current }
          : {}),
      };
      const saved = await submission.run({ key, input }, (idempotencyKey) =>
        authz.updatePermissionSet(key, input, idempotencyKey),
      );
      if (!saved) return;
      setReviewing(false);
      parent.reload();
      toaster.show({ type: 'success', title: t('settings.saved', { name }) });
      originalRevisionRef.current = undefined;
      setSavedFrom(request.data);
      request.reload();
    } catch (next) {
      setReviewing(false);
      setError(next);
    } finally {
      setRequestBusy(false);
    }
  };

  // A scope may follow a View listed in another tab.
  const allObjects = workspace
    ? [
        ...workspace.objects,
        ...workspace.settings.flatMap((page) => page.objects),
      ]
    : [];
  const attachFilters = (items: Parameters<typeof withPermissionFilters>[0]) =>
    workspace
      ? withPermissionFilters(
          items,
          workspace,
          value.grants,
          currentFilters,
          (key, fallback) => t(key, { defaultValue: fallback ?? key }),
          editingFilter,
          setEditingFilter,
          (actionId, slotId, filter) => {
            const applied = applyFilter(
              allObjects,
              value,
              currentFilters,
              actionId,
              slotId,
              filter,
              workspace,
            );
            closeUndo();
            setFilters(applied.filters);
            setEditingFilter(undefined);
            if (applied.value !== value) setDraft(applied.value);
            for (const notice of applied.notices)
              toaster.show({
                id: undoToast,
                type: 'info',
                title: labels.notice(notice),
                action: {
                  label: labels.undo,
                  onClick: () => {
                    closeUndo();
                    setFilters(currentFilters);
                    setDraft(value);
                  },
                },
              });
          },
          readOnly,
          settings.workspace,
          allObjects,
        )
      : [];

  const discard = () => {
    closeUndo();
    reset();
  };
  const reload = () => {
    discard();
    setReloadConfirm(false);
    request.reload();
  };
  return {
    creating: false,
    name,
    roleKey,
    readOnly,
    nameInvalid: false,
    setNameDraft: noop,
    keyInvalid: false,
    keyConflict: false,
    setKeyConflict: noop,
    setKeyDraft: noop,
    unrestricted,
    initial,
    dirty,
    allowed,
    busy,
    discard,
    request,
    options,
    error,
    setReloadConfirm,
    sourceKey,
    location,
    save,
    workspace: workspace && {
      ...workspace,
      settings: workspace.settings.map((page) => ({
        ...page,
        objects: attachFilters(page.objects),
      })),
    },
    objects: workspace ? attachFilters(workspace.objects) : [],
    value,
    setDraft: changeDraft,
    labels,
    highRisk,
    changes,
    notes,
    extensionChanges,
    extraTabs,
    tabBadges: NO_TAB_BADGES,
    reviewing,
    setReviewing,
    persist,
    leave,
    reloadConfirm,
    reload,
    validationError,
    members,
    lapsed: lapsed
      .filter((grant) => !grant.tabOwned)
      .map((grant) => ({
        id: grant.id,
        label: grant.label,
        object: text(grant.object),
      })),
    removeLapsed: (id) =>
      setRemovedLapsed((current) => new Set([...current, id])),
    objectHints,
  };
}

type RoleTab = AuthorizationContentTab<AuthorizationRoleTabProps>;

/** The registered role tabs the person may open. A tab without `authz` shows wherever the role does. */
function useAllowedRoleTabs(): readonly RoleTab[] {
  const settings = useAuthorizationSettings();
  const client = useAuthorizationClient();
  const revision = useAuthorizationRevision();
  const tabs = useSyncExternalStore(
    settings.roleTabs.subscribe,
    settings.roleTabs.list,
  );
  const roleOnly = useMemo(() => tabsFor(tabs, 'role'), [tabs]);
  const [allowed, setAllowed] = useState<{
    readonly tabs: readonly RoleTab[];
    readonly revision: number;
    readonly list: readonly RoleTab[];
  }>();
  useEffect(() => {
    let active = true;
    void Promise.all(
      roleOnly.map((tab) =>
        tab.authz === undefined
          ? Promise.resolve(true)
          : client.can(tab.authz).then(
              (can) => can,
              () => false,
            ),
      ),
    ).then((answers) => {
      if (active)
        setAllowed({
          tabs: roleOnly,
          revision,
          list: roleOnly.filter((_, index) => answers[index]),
        });
    });
    return () => {
      active = false;
    };
  }, [client, revision, roleOnly]);
  return allowed?.tabs === roleOnly && allowed.revision === revision
    ? allowed.list
    : NO_ROLE_TABS;
}

const NO_ROLE_TABS: readonly RoleTab[] = [];
const noop = (): void => undefined;
const none: TabOwnership = () => false;
