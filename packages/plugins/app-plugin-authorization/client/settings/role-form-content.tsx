import { RoleTabContent } from './role-tab-content.js';
import type { Dispatch, ReactElement, SetStateAction } from 'react';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import {
  ApiClientError,
  useClientApplication,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import type { useTranslation } from '@nocobase/i18n/client';
import { useAuthorizationClient } from '../use-authorization-client.js';
import {
  type AuthorizationOptionsResponse,
  type LocalizedText,
  type PermissionGrant,
  type PermissionSet,
  type PermissionSetAssignment,
} from '../authorization-client.js';
import {
  Suspense,
  useCallback,
  useEffect,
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
  useSearchParams,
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
import { RoleMembers, type RoleMemberType } from './role-members.js';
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
  draftFromGrants,
  grantsFromDraft,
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
}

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
  creating: boolean;
  name: string;
  roleKey: string;
  readOnly: boolean;
  nameInvalid: boolean;
  setNameDraft: Dispatch<SetStateAction<string | undefined>>;
  keyInvalid: boolean;
  keyConflict: boolean;
  setKeyConflict: Dispatch<SetStateAction<boolean>>;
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
  save: (form: HTMLFormElement) => Promise<void>;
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
  tabBadges: Record<string, number>;
  reviewing: boolean;
  setReviewing: Dispatch<SetStateAction<boolean>>;
  persist: () => Promise<void>;
  leave: ReturnType<typeof useSettingsLeave>;
  reloadConfirm: boolean;
  reload: () => void;
  validationError: string | undefined;
  /** The role's members, managed apart from the draft; undefined for a role not saved yet. */
  members: ReactElement | undefined;
  /** How many members hold the role, once the members have loaded. */
  memberCount: number | undefined;
  /** Stored actions nothing declares any more, listed under Business operations. */
  lapsed: readonly PermissionLapsedGrant[];
  removeLapsed: (id: string) => void;
  /** The data rules in effect on each object's table. */
  objectHints: Readonly<Record<string, readonly PermissionObjectHint[]>>;
}

/** Loads the routed role and manages the draft, review and save. An application validator can block the review with a message. */
export function useRoleForm(
  t: Translate,
  { validate }: RoleFormOptions = {},
): RoleFormModel {
  const { key } = useParams();
  const [search] = useSearchParams();
  const copyFrom = key ? undefined : (search.get('copy') ?? undefined);
  const creating = !key;
  const app = useClientApplication();
  const authz = useAuthorizationClient();
  const toaster = useToaster();
  const navigate = useNavigate();
  const location = useLocation();
  const parent = useOutletContext<RolesOutletContext>();
  const sourceKey = key ?? copyFrom;
  const request = useSettingsData<{ data: PermissionSet }>(
    sourceKey
      ? `authorization/permissionSets/${encodeURIComponent(sourceKey)}`
      : 'authorization/permissionSets/options',
    {
      keepPreviousData: true,
      // A new role reads nothing of its own: the catalog below is all it needs, read once, with one error.
      active: Boolean(sourceKey),
      scopes: sourceKey
        ? [`authorization/permissionSets/${encodeURIComponent(sourceKey)}`]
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
  const canCreate = useRolePermission('create');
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
  const source = sourceKey ? request.data?.data : undefined;
  const initial = creating ? undefined : source;
  const originalGrants = useMemo(
    () => (sourceKey ? (request.data?.data.grants ?? []) : []),
    [sourceKey, request.data],
  );
  const [nameDraft, setNameDraft] = useState<string>();
  const [keyDraft, setKeyDraft] = useState<string>();
  const [draft, setDraft] = useState<PermissionValue>();
  const [filters, setFilters] = useState<PermissionFilters>();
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
  const [submitted, setSubmitted] = useState(false);
  const [keyConflict, setKeyConflict] = useState(false);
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
            },
            settings.workspace,
            'role',
            ownedSurface,
          )
        : undefined,
    [options.data, app, settings, t, ownedSurface],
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
  const sourceName = source ? text(source.title ?? source.key) : '';
  const defaultName = copyFrom
    ? sourceName
      ? t('settings.copyOfRole', { name: sourceName })
      : ''
    : sourceName;
  const name = nameDraft ?? defaultName;
  const roleKey =
    keyDraft ?? (copyFrom ? `${copyFrom}-copy` : (initial?.key ?? ''));
  const dirty =
    nameDraft !== undefined ||
    keyDraft !== undefined ||
    tabDrafts.size > 0 ||
    removedLapsed.size > 0 ||
    (creating
      ? Boolean(copyFrom) ||
        value.menus.length > 0 ||
        Object.keys(value.grants).length > 0
      : Boolean(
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
        ));
  const leave = useSettingsLeave(dirty, busy);
  const { setEditorLocked } = parent;
  useEffect(() => {
    setEditorLocked(dirty || busy);
    return () => setEditorLocked(false);
  }, [dirty, busy, setEditorLocked]);
  const unrestricted = Boolean(source?.unrestricted) && !creating;
  const allowed = creating
    ? canCreate
    : canUpdate &&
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
            creating ? EMPTY_VALUE : (loaded?.draft ?? EMPTY_VALUE),
            value,
            workspace.menus,
            workspace.objects,
            workspace.settings,
          )
        : [],
    [workspace, creating, loaded, value],
  );
  const notes = useMemo(() => {
    const list: string[] = [];
    if (!creating && nameDraft !== undefined && name.trim() !== defaultName)
      list.push(t('settings.review.renamed', { name: name.trim() }));
    for (const label of removedLapsedLabels)
      list.push(t('settings.review.lapsedRemoved', { name: label }));
    // Record filters are edited inside a scope and are not listed one by one.
    if (
      !creating &&
      dirty &&
      !changes.length &&
      !list.length &&
      !tabDrafts.size
    )
      list.push(t('settings.review.other'));
    return list;
  }, [
    creating,
    nameDraft,
    name,
    defaultName,
    dirty,
    changes,
    tabDrafts,
    removedLapsedLabels,
    t,
  ]);
  const tabBadges = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const change of changes)
      counts[change.tab] = (counts[change.tab] ?? 0) + 1;
    for (const [key, draft] of tabDrafts)
      counts['extension:' + key] = draft.review.length;
    if (removedLapsed.size)
      counts.objects = (counts.objects ?? 0) + removedLapsed.size;
    return counts;
  }, [changes, tabDrafts, removedLapsed]);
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
  // One list of the role's members, for the Members section's count and for the list's first load each time it opens:
  // the list reports what it reads after every addition or removal, so leaving Members and coming back shows the same
  // members as the count.
  const [assignments, setAssignments] =
    useState<readonly PermissionSetAssignment[]>();
  const memberCount = assignments?.length;
  useEffect(() => {
    if (creating || !key) return;
    let active = true;
    void authz.listAssignments(key).then(
      (list) => {
        if (!active) return;
        // A list the Members section has already read since stays.
        setAssignments((current) => current ?? list);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [authz, creating, key]);
  const members =
    creating || !key || !initial ? undefined : (
      <RoleMembers
        permissionSet={key}
        types={memberTypes}
        editable={canAssign}
        checkHref={inspector ? checkHref : undefined}
        onAssignments={setAssignments}
        initialAssignments={assignments}
      />
    );
  // A new role keeps every permission tab, extension tabs included; only Members waits until the role exists. An
  // unrestricted role shows them too, read-only like the built-in tabs, each showing what such a role reaches.
  const extraTabs = useMemo<readonly PermissionEditorExtraTab[]>(() => {
    return [
      ...roleTabs.map((tab) => ({
        value: `extension:${tab.key}`,
        ...(tab.icon
          ? { icon: <tab.icon aria-hidden className='size-4' /> }
          : {}),
        ...(tabSummaries.get(tab.key)
          ? { count: String(tabSummaries.get(tab.key)!.enabled) }
          : {}),
        label:
          typeof tab.title === 'string'
            ? tab.title
            : t(tab.title.key, {
                ns: tab.title.ns,
                defaultValue: tab.title.defaultValue ?? tab.title.key,
              }),
        content: (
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
    setNameDraft(undefined);
    setKeyDraft(undefined);
    setDraft(undefined);
    setFilters(undefined);
    setTabDrafts(new Map());
    setRemovedLapsed(new Set());
    setEditingFilter(undefined);
    setSubmitted(false);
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

  const save = async (form: HTMLFormElement): Promise<void> => {
    if (options.error || !workspace || (!creating && request.error)) return;
    setSubmitted(true);
    if (!name.trim() || !roleKey.trim()) {
      form.querySelector<HTMLInputElement>('input:invalid')?.focus();
      return;
    }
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
    // Every save is reviewed first; the review's confirmation saves.
    setReviewing(true);
  };

  const persist = async (): Promise<void> => {
    if (!workspace) return;
    setRequestBusy(true);
    setError(undefined);
    setKeyConflict(false);
    try {
      originalRevisionRef.current ??= initial?.revision;
      const input = {
        key: roleKey.trim(),
        title:
          !creating && initial && nameDraft === undefined
            ? initial.title
            : name.trim(),
        grants,
        ...(!creating && initial?.revision
          ? { expectedRevision: originalRevisionRef.current }
          : {}),
      };
      const saved = await submission.run(
        { key, creating, input },
        (idempotencyKey) =>
          creating
            ? authz.createPermissionSet(input, idempotencyKey)
            : authz.updatePermissionSet(key, input, idempotencyKey),
      );
      if (!saved) return;
      setReviewing(false);
      parent.reload();
      toaster.show({ type: 'success', title: t('settings.saved', { name }) });
      if (creating) {
        // Only the navigation to the new role is allowed through; an edited role stays open and keeps its guard.
        leave.allow();
        void navigate(
          {
            pathname: `${parent.base}/${encodeURIComponent(input.key)}/edit`,
            search: '',
          },
          { replace: true },
        );
      } else {
        originalRevisionRef.current = undefined;
        setSavedFrom(request.data);
        request.reload();
      }
    } catch (next) {
      if (
        creating &&
        next instanceof Error &&
        'status' in next &&
        next.status === 409
      ) {
        setReviewing(false);
        setKeyConflict(true);
        document.getElementById('role-key')?.focus();
      } else {
        setReviewing(false);
        setError(next);
      }
    } finally {
      setRequestBusy(false);
    }
  };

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
              items,
              value,
              currentFilters,
              actionId,
              slotId,
              filter,
            );
            setFilters(applied.filters);
            setEditingFilter(undefined);
            if (applied.value !== value) setDraft(applied.value);
            for (const notice of applied.notices)
              toaster.show({ type: 'info', title: labels.notice(notice) });
          },
          readOnly,
          settings.workspace,
        )
      : [];

  const keyInvalid = keyConflict || (submitted && !roleKey.trim());
  const nameInvalid = submitted && !name.trim();

  const discard = () => {
    if (creating) void navigate({ pathname: parent.base, search: '' });
    else reset();
  };
  const reload = () => {
    reset();
    setReloadConfirm(false);
    request.reload();
  };
  return {
    creating,
    name,
    roleKey,
    readOnly,
    nameInvalid,
    setNameDraft,
    keyInvalid,
    keyConflict,
    setKeyConflict,
    setKeyDraft,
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
    setDraft,
    labels,
    highRisk,
    changes,
    notes,
    extensionChanges,
    extraTabs,
    tabBadges,
    reviewing,
    setReviewing,
    persist,
    leave,
    reloadConfirm,
    reload,
    validationError,
    members,
    memberCount,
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
const none: TabOwnership = () => false;
