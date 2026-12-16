import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';

import type {
  DepartmentNameData,
  DepartmentOption,
  DepartmentSelection,
} from '../../shared/business.js';
import { useDepartmentStore } from './context.js';
import type { NameScope, Query, QuerySnapshot } from './store.js';
import { buildDepartmentTree } from './tree.js';
import type {
  DepartmentFilterValue,
  DepartmentQueryError,
  DepartmentQueryStatus,
  DepartmentSourceOptions,
  UseDepartmentFilterOptions,
  UseDepartmentFilterResult,
  UseDepartmentNamesResult,
  UseDepartmentOptionsResult,
  UseDepartmentTreeResult,
  UseMyDepartmentsResult,
} from './types.js';

const NO_OPTIONS: readonly DepartmentOption[] = [];
const noop = () => {};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

function useSnapshot<T>(
  query: Query<T> | undefined,
): QuerySnapshot<T> | undefined {
  const subscribe = useCallback(
    (listener: () => void) => (query ? query.subscribe(listener) : noop),
    [query],
  );
  const get = useCallback(() => query?.snapshot(), [query]);
  return useSyncExternalStore(subscribe, get, get);
}

function statusOf(
  snapshot: QuerySnapshot<unknown> | undefined,
): DepartmentQueryStatus {
  return snapshot?.status ?? 'idle';
}

/** Earlier data is on screen and a new answer is coming, or will be requested as soon as the result is watched. */
function isRefreshing(snapshot: QuerySnapshot<unknown> | undefined): boolean {
  return Boolean(snapshot?.data && (snapshot.fetching || snapshot.outdated));
}

function useReload(source: string, recordId: string | undefined): () => void {
  const store = useDepartmentStore();
  return useCallback(
    () => store.reload(source, recordId),
    [store, source, recordId],
  );
}

/**
 * Every department a source offers, assembled into a tree. All pages are loaded (100 per request) and must come from
 * one organization revision; otherwise loading restarts from page one. Components using the same source and record
 * share the request and the result.
 */
export function useDepartmentTree(
  source: string,
  { recordId, enabled = true }: DepartmentSourceOptions = {},
): UseDepartmentTreeResult {
  const store = useDepartmentStore();
  const query = enabled ? store.tree(source, recordId) : undefined;
  const snapshot = useSnapshot(query);
  const reload = useReload(source, recordId);
  const departments = snapshot?.data?.departments ?? NO_OPTIONS;
  const { roots, nodes } = useMemo(
    () => buildDepartmentTree(departments),
    [departments],
  );
  return {
    status: statusOf(snapshot),
    roots,
    nodes,
    departments,
    revision: snapshot?.data?.revision,
    error: snapshot?.error ?? null,
    isRefreshing: isRefreshing(snapshot),
    reload,
  };
}

export interface UseDepartmentOptionsOptions extends DepartmentSourceOptions {
  /** Name substring, trimmed; up to 100 characters. An empty string lists everything. */
  readonly q?: string;
  /** Up to 100; defaults to 20. */
  readonly pageSize?: number;
}

/**
 * One search of a source's options, one page at a time. Each search term has its own result, so a slow answer for an
 * earlier term never replaces the current one, and a term nobody shows any more is cancelled.
 */
export function useDepartmentOptions(
  source: string,
  {
    q = '',
    recordId,
    pageSize = 20,
    enabled = true,
  }: UseDepartmentOptionsOptions = {},
): UseDepartmentOptionsResult {
  const store = useDepartmentStore();
  const term = q.trim().slice(0, 100);
  const size = Math.min(100, Math.max(1, Math.trunc(pageSize)));
  const query = enabled
    ? store.options(source, recordId, term, size)
    : undefined;
  const snapshot = useSnapshot(query);
  const reload = useReload(source, recordId);
  const more = query?.loadingMore() ?? { loading: false, error: null };
  const loadMore = useCallback(() => query?.loadMore(), [query]);
  const data = snapshot?.data;
  return {
    status: more.error ? 'error' : statusOf(snapshot),
    options: data?.options ?? NO_OPTIONS,
    total: data?.total ?? 0,
    hasMore: data ? data.options.length < data.total : false,
    isLoadingMore: more.loading,
    loadMore,
    revision: data?.revision,
    error: snapshot?.error ?? more.error,
    isRefreshing: isRefreshing(snapshot),
    reload,
  };
}

/**
 * The current user's assignments among a source's options, primary first. Use it with a create source, which offers
 * only the user's active memberships, to default a new record to the primary department.
 */
export function useMyDepartments(
  source: string,
  options: DepartmentSourceOptions = {},
): UseMyDepartmentsResult {
  const tree = useDepartmentTree(source, options);
  const departments = useMemo(
    () =>
      tree.departments
        .filter((department) => department.isMember)
        .sort((a, b) => Number(b.isMain) - Number(a.isMain)),
    [tree.departments],
  );
  return {
    status: tree.status,
    departments,
    main: departments.find((department) => department.isMain),
    error: tree.error,
    reload: tree.reload,
  };
}

function useNameVersion(
  scope: NameScope | undefined,
  ids: readonly string[],
  key: string,
): number {
  const subscribe = useCallback(
    (listener: () => void) => (scope ? scope.subscribe(ids, listener) : noop),
    // `key` stands for the contents of `ids`.
    [scope, key],
  );
  const get = useCallback(() => scope?.version() ?? 0, [scope]);
  return useSyncExternalStore(subscribe, get, get);
}

/**
 * Names and visible paths for department IDs, such as those on a page of records. IDs are deduplicated and every
 * component asking in the same render shares one request per 500 IDs. A missing, hidden or unreadable department
 * resolves to `null`; a revoked one appears only when the source grants it for history.
 */
export function useDepartmentNames(
  source: string,
  ids: readonly (string | null | undefined)[],
  { recordId, enabled = true }: DepartmentSourceOptions = {},
): UseDepartmentNamesResult {
  const store = useDepartmentStore();
  const scope = enabled ? store.names(source, recordId) : undefined;
  const key = [...new Set(ids.filter((id): id is string => !!id))].join(',');
  const unique = useMemo(() => (key ? key.split(',') : []), [key]);
  // The server rejects a whole batch for one malformed ID; such an ID can never name a department.
  const valid = useMemo(() => unique.filter((id) => UUID.test(id)), [unique]);
  const version = useNameVersion(scope, valid, valid.join(','));
  const reload = useReload(source, recordId);

  return useMemo(() => {
    const labels = new Map<string, DepartmentNameData>();
    let loading = false;
    let error: DepartmentQueryError | null = null;
    for (const id of valid) {
      const state = scope?.get(id);
      if (!state) loading = true;
      else if (state.label) labels.set(id, state.label);
      else if (state.error && !error) error = state.error;
    }
    const get = (id: string): DepartmentNameData | null | undefined => {
      if (!scope) return undefined;
      if (!UUID.test(id)) return null;
      const state = scope.get(id);
      return state ? state.label : undefined;
    };
    return {
      status: !scope
        ? 'idle'
        : loading
          ? 'loading'
          : error
            ? 'error'
            : 'success',
      labels,
      get,
      error,
      // A refused or signed-out lookup is lifted only by reloading the scope; other failures retry just their IDs.
      reload:
        error && error.kind !== 'forbidden' && error.kind !== 'unauthenticated'
          ? () => scope?.retry()
          : reload,
    };
    // `version` changes whenever the scope's names do.
  }, [scope, version, valid, reload]);
}

const EMPTY_FILTER: DepartmentFilterValue = {
  departmentIds: [],
  includeDescendants: false,
};

export function toDepartmentSelection(
  value: DepartmentFilterValue,
): DepartmentSelection | undefined {
  return value.departmentIds.length
    ? {
        departmentIds: [...value.departmentIds],
        includeDescendants: value.includeDescendants,
      }
    : undefined;
}

/**
 * List filter state. `selection` is what a business list route takes: `undefined` when cleared, so the original list
 * comes back. The hook never produces an explicit empty list, which would match no rows. Controlled with `value` and
 * `onChange`, or uncontrolled with `defaultValue`.
 */
export function useDepartmentFilter({
  value: controlled,
  defaultValue,
  onChange,
}: UseDepartmentFilterOptions = {}): UseDepartmentFilterResult {
  const [own, setOwn] = useState<DepartmentFilterValue>(() => ({
    ...EMPTY_FILTER,
    ...defaultValue,
  }));
  const value = controlled ?? own;
  const setValue = useCallback(
    (next: DepartmentFilterValue) => {
      const normalized = {
        departmentIds: [...new Set(next.departmentIds)],
        includeDescendants: next.includeDescendants,
      };
      if (!controlled) setOwn(normalized);
      onChange?.(normalized, toDepartmentSelection(normalized));
    },
    [controlled, onChange],
  );
  const selection = useMemo(() => toDepartmentSelection(value), [value]);
  return {
    value,
    selection,
    departmentIds: value.departmentIds,
    includeDescendants: value.includeDescendants,
    isActive: value.departmentIds.length > 0,
    setValue,
    setDepartmentIds: (departmentIds) => setValue({ ...value, departmentIds }),
    setIncludeDescendants: (includeDescendants) =>
      setValue({ ...value, includeDescendants }),
    toggle: (id, multiple = false) =>
      setValue({
        ...value,
        departmentIds: multiple
          ? value.departmentIds.includes(id)
            ? value.departmentIds.filter((current) => current !== id)
            : [...value.departmentIds, id]
          : [id],
      }),
    clear: () => setValue({ ...value, departmentIds: [] }),
  };
}
