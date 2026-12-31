import { resolveListState, type ListState } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { useLocation, useResolvedPath } from 'react-router';

import { useListLocation } from '../../hooks/use-list-location.js';
import {
  readTableUrlState,
  useTableUrlState,
  type TableUrlState,
} from '../../hooks/use-table-url-state.js';
import { safeReturnTo } from '../../lib/return-to.js';
import { USERS_NAMESPACE } from '../../namespace.js';
import type { ManagedUser, UsersOptions } from '../../user-client.js';
import type { UserOptionsRequest } from './use-user-form.js';
import { useSettingsData, useUserPermission } from './hooks.js';
import { roleKeys } from './role-keys.js';

const PAGE_SIZE_OPTIONS: readonly number[] = [20, 50, 100];
const SORT_COLUMNS: readonly string[] = ['name', 'email', 'createdAt'];
/** The query parameters the list's search and filters own; Clear filters removes them. */
const FILTER_KEYS = ['q', 'status', 'roleScope', 'role', 'page'] as const;

/** One choice of the role filter: a role of one role scope. */
export interface UserRoleFilterChoice {
  /** `JSON.stringify([scopeKey, roleKey])`, or `'all'`. */
  readonly value: string;
  readonly label: string;
}

/**
 * The User management list's state, from {@link useUsersList}. A page renders it with `UsersTable`, `UserSearch`,
 * `UserStatusFilter` and `UserRoleFilter`, and passes `reload` to the form routes through `<Outlet context>`.
 */
export interface UsersList<TUser extends ManagedUser = ManagedUser> {
  /** The users of the shown page, as the list endpoint returns them, extra fields included. */
  readonly rows: readonly TUser[];
  /**
   * Refreshes the list. With `updated` (a user a form or a row action just saved) the row with its id shows `updated`
   * at once, whatever fields it carries, before the refreshed page arrives.
   */
  readonly reload: (updated?: TUser) => void;
  /** A user's assigned roles as one translated, comma-separated text, or "No roles". */
  readonly assignedRoles: (user: TUser) => string;
  /** The translated names of a user's or an invitation's roles, one per role, for showing them as separate labels. */
  readonly roleNames: (
    subject: Pick<ManagedUser, 'roleScopes'>,
  ) => readonly string[];
  /** The role scopes, whether deletion is configured and the password rules, once `GET /users/options` answered. */
  readonly options: UsersOptions | undefined;
  /** The list's read of `GET /users/options`; pass it to the forms as `<Outlet context={{ reload, options }} />`. */
  readonly optionsRequest: UserOptionsRequest;
  /**
   * Whether the list has been read, so the page's own ways to add a user belong in its header: false during the first
   * load, after that load failed and when the viewer may not read the list.
   */
  readonly loaded: boolean;
  /** Whether the New user button belongs on the page: the viewer may create users and assign roles, and the list loaded. */
  readonly canCreate: boolean;
  /** The checked in-application page the viewer came from (`?returnTo=`), for a Back link. */
  readonly returnTo: string | undefined;
  /** The search box's text, which reaches the URL and the request 300 ms after typing stops (not while composing). */
  readonly search: UsersListSearch;
  /** The status filter: `'all'`, `'enabled'` or `'disabled'`. */
  readonly status: string;
  readonly setStatus: (status: string) => void;
  /** The role filter: the selected choice (`'all'` when none) and every choice the role scopes offer. */
  readonly role: {
    readonly selected: string;
    readonly choices: readonly UserRoleFilterChoice[];
    readonly select: (value: string) => void;
  };
  /** What `UsersTable` renders around the rows: loading, empty and failure states, pagination and sorting. */
  readonly table: UsersListTable;
}

/** The search box's state, which `UserSearch` binds to its input. */
export interface UsersListSearch {
  readonly value: string;
  readonly setValue: (value: string) => void;
  /** Composition (an input method editor) holds the search back until it ends. */
  readonly setComposing: (composing: boolean) => void;
  /** Focused when the viewer returns from a form, or after a row is saved. */
  readonly inputRef: RefObject<HTMLInputElement | null>;
}

/** The table's request state, which `UsersTable` hands to the data table. */
export interface UsersListTable extends TableUrlState {
  /** The total of the current query, once it arrived. */
  readonly total: number | undefined;
  readonly rowCount: number;
  readonly listState: ListState;
  /** Why the current query could not be read, when `listState` is a failure. */
  readonly loadError: unknown;
  readonly loading: boolean;
  /** Changes whenever the request does, so the table shows a new query's loading state. */
  readonly loadingIdentity: string;
  readonly filtered: boolean;
  readonly filterCount: number;
  readonly retry: () => void;
  readonly clearFilters: () => void;
  /** The role scopes could not be read; the role filter and role names are then incomplete. */
  readonly optionsError: unknown;
  readonly reloadOptions: () => void;
  /** Only one of `roleScope` and `role` is in the URL. */
  readonly roleFilterIncomplete: boolean;
}

/**
 * The User management list: reads `GET /users` for the page, search, filters and sorting in the URL, keeps the list
 * readable while a form covers it, and returns focus to the search box when the viewer comes back.
 *
 * `TUser` types the rows an application's own list route returns, such as `ManagedUser & { phone: string | null }`;
 * the hook passes every field through untouched.
 */
export function useUsersList<
  TUser extends ManagedUser = ManagedUser,
>(): UsersList<TUser> {
  const { t } = useTranslation(USERS_NAMESPACE);
  const { params, setParams, active } = useListLocation();
  const location = useLocation();
  const listPath = useResolvedPath('.').pathname;
  const searchRef = useRef<HTMLInputElement>(null);
  const previousPathRef = useRef(location.pathname);
  useEffect(() => {
    const returned =
      previousPathRef.current !== location.pathname &&
      location.pathname === listPath;
    previousPathRef.current = location.pathname;
    if (!returned) return;
    const frame = requestAnimationFrame(() => {
      if (
        document.activeElement === document.body ||
        !document.activeElement?.isConnected
      )
        searchRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [listPath, location.pathname]);
  // What is being typed, kept against the search it started from: changing a filter or the sort before the search is
  // applied keeps it, while a search changed elsewhere (going back, clearing the filters) replaces it.
  const urlQuery = params.get('q') ?? '';
  const [queryDraft, setQueryDraft] = useState<{
    base: string;
    value: string;
  }>();
  const query = queryDraft?.base === urlQuery ? queryDraft.value : urlQuery;
  const setQuery = useCallback(
    (value: string) => setQueryDraft({ base: urlQuery, value }),
    [urlQuery],
  );
  const [composing, setComposing] = useState(false);
  const options = useSettingsData<{ data: UsersOptions }>('users/options');
  const optionsRequest = useMemo<UserOptionsRequest>(
    () => ({
      data: options.data?.data,
      loading: options.loading,
      error: options.error,
      reload: options.reload,
    }),
    [options.data, options.loading, options.error, options.reload],
  );
  const roleScopes = useMemo(
    () => options.data?.data.roleScopes ?? [],
    [options.data],
  );
  const returnTo = safeReturnTo(params.get('returnTo'));
  const roleScope = params.get('roleScope') ?? '';
  const role = params.get('role') ?? '';
  const roleText = useCallback(
    (option: { label: string; labelI18nKey?: string; labelI18nNs?: string }) =>
      option.labelI18nKey
        ? t(option.labelI18nKey, {
            ns: option.labelI18nNs,
            defaultValue: option.label,
          })
        : option.label,
    [t],
  );
  const roleNames = useCallback(
    (subject: Pick<ManagedUser, 'roleScopes'>) =>
      Object.entries(subject.roleScopes).flatMap(([scopeKey, value]) => {
        const scope = roleScopes.find((entry) => entry.key === scopeKey);
        return roleKeys(value).map((key) => {
          const option = scope?.options.find((entry) => entry.value === key);
          return option ? roleText(option) : key;
        });
      }),
    [roleScopes, roleText],
  );
  const assignedRoles = useCallback(
    (user: TUser) =>
      roleNames(user).join(', ') || t('management.noAssignedRoles'),
    [roleNames, t],
  );
  const roleChoices = roleScopes.flatMap((scope) =>
    scope.options.map((option) => ({
      value: JSON.stringify([scope.key, option.value]),
      label: `${roleText(scope)} · ${roleText(option)}`,
    })),
  );
  const selectedRole =
    roleScope && role ? JSON.stringify([roleScope, role]) : 'all';
  if (
    selectedRole !== 'all' &&
    !roleChoices.some((option) => option.value === selectedRole)
  )
    roleChoices.push({ value: selectedRole, label: `${roleScope} · ${role}` });
  const { paginationState, sortingState } = readTableUrlState(params, {
    defaultPageSize: 20,
    pageSizeOptions: PAGE_SIZE_OPTIONS,
    sortColumns: SORT_COLUMNS,
  });
  const page = paginationState.pageIndex + 1;
  const status = params.get('status') ?? 'all';
  const pageSize = paginationState.pageSize;
  const setStatus = (value: string) => {
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (value && value !== 'all') next.set('status', value);
        else next.delete('status');
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  };
  const selectRole = (value: string) => {
    if (!value) return;
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        next.delete('page');
        if (value === 'all') {
          next.delete('roleScope');
          next.delete('role');
        } else {
          const [scope, key] = JSON.parse(value) as [string, string];
          next.set('roleScope', scope);
          next.set('role', key);
        }
        return next;
      },
      { replace: true },
    );
  };
  useEffect(() => {
    if (composing || query === (params.get('q') ?? '')) return;
    const timer = setTimeout(() => {
      setParams(
        (old) => {
          const next = new URLSearchParams(old);
          if (query) next.set('q', query);
          else next.delete('q');
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [query, composing, params, setParams]);
  const remote = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    ...(params.get('q') ? { q: params.get('q')! } : {}),
    ...(status !== 'all' ? { status } : {}),
    ...(roleScope ? { roleScope } : {}),
    ...(role ? { role } : {}),
    ...(sortingState[0]
      ? {
          sort: sortingState[0].id,
          order: sortingState[0].desc ? 'desc' : 'asc',
        }
      : {}),
  });
  const requestPath = `users?${remote}`;
  const request = useSettingsData<{
    data: readonly TUser[];
    meta: { total: number };
  }>(requestPath, { keepPreviousData: true, active });
  const hasCurrentResponse = request.path === requestPath;
  const tableState = useTableUrlState({
    active,
    revision: request.revision,
    defaultPageSize: 20,
    pageSizeOptions: PAGE_SIZE_OPTIONS,
    sortColumns: SORT_COLUMNS,
    rowCount:
      hasCurrentResponse && !request.loading && !request.error
        ? request.data?.meta.total
        : undefined,
  });
  const clearFilters = () => {
    setQuery('');
    // The button that cleared the filters leaves with them.
    requestAnimationFrame(() => searchRef.current?.focus());
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        for (const key of FILTER_KEYS) next.delete(key);
        return next;
      },
      { replace: true },
    );
  };
  const { data: pageData, replaceData, reload: refreshUsers } = request;
  const reload = useCallback(
    (updated?: TUser) => {
      if (updated && pageData)
        replaceData({
          ...pageData,
          data: pageData.data.map((row) =>
            row.id === updated.id ? updated : row,
          ),
        });
      refreshUsers();
      if (updated && location.pathname === listPath)
        requestAnimationFrame(() => searchRef.current?.focus());
    },
    [pageData, replaceData, refreshUsers, location.pathname, listPath],
  );
  const canCreate = useUserPermission('create');
  const canAssign = useUserPermission('assignRole');
  const rows = request.data?.data ?? [];
  const filtered =
    Boolean(params.get('q') || roleScope || role) || status !== 'all';
  const listState = resolveListState(
    {
      data: hasCurrentResponse ? request.data : undefined,
      error: tableState.error ?? request.error,
      isPending: request.loading && !hasCurrentResponse,
    },
    hasCurrentResponse ? (request.data?.meta.total ?? rows.length) : 0,
    filtered,
  );
  return {
    rows,
    reload,
    assignedRoles,
    roleNames,
    options: options.data?.data,
    optionsRequest,
    loaded:
      request.data !== undefined &&
      listState !== 'failed' &&
      listState !== 'forbidden' &&
      listState !== 'unauthenticated',
    canCreate:
      canCreate &&
      canAssign &&
      (listState === 'empty' ||
        listState === 'ready' ||
        listState === 'no-results' ||
        listState === 'refresh-failed'),
    returnTo,
    search: {
      value: query,
      setValue: setQuery,
      setComposing,
      inputRef: searchRef,
    },
    status,
    setStatus,
    role: { selected: selectedRole, choices: roleChoices, select: selectRole },
    table: {
      ...tableState,
      total:
        hasCurrentResponse && request.data
          ? request.data.meta.total
          : undefined,
      rowCount: request.data?.meta.total ?? 0,
      listState,
      loadError: tableState.error ?? request.error,
      loading: active && request.loading,
      loadingIdentity: requestPath,
      filtered,
      filterCount: (status !== 'all' ? 1 : 0) + (roleScope || role ? 1 : 0),
      retry: request.reload,
      clearFilters,
      // A form over the list shows the same failure itself.
      optionsError: active ? options.error : undefined,
      reloadOptions: options.reload,
      roleFilterIncomplete: Boolean(roleScope) !== Boolean(role),
    },
  };
}
