/**
 * The department management API as the settings pages read it, through the application's API client. The shapes
 * follow the community routes under `/api/departments` (`departmentGetTree`, `departmentListMembers`, ...); the pages
 * only depend on these types, so a test or an example answers the same requests with doubles.
 */
import { useApiClient, type ApiClient } from '@nocobase/app-client';
import {
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from 'react';

import { WorkspaceContext } from './workspace.js';

export interface PersonRef {
  readonly id: string;
  readonly name: string;
  readonly disabled: boolean;
}

/** One department of `GET /departments/tree`. */
export interface TreeDepartment {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly sort: number;
  /** Distinct people with a current assignment in the department or below it. */
  readonly headcount: number;
  readonly leaders: readonly PersonRef[];
}

export interface DepartmentTree {
  readonly departments: readonly TreeDepartment[];
  readonly totals: {
    readonly all: number;
    readonly assigned: number;
    readonly unassigned: number;
  };
}

export interface Assignment {
  readonly id: string;
  readonly departmentId: string;
  readonly departmentPath: string;
  readonly jobTitleId: string | null;
  readonly jobTitleName: string | null;
  readonly jobTitleEnabled: boolean;
  readonly isPrimary: boolean;
  readonly isLeader: boolean;
}

export interface MemberUser {
  readonly id: string;
  readonly name: string;
  readonly username: string;
  readonly disabled: boolean;
}

/** One person of `GET /departments/members`, with their assignments in the shown scope. */
export interface MemberRow {
  readonly user: MemberUser;
  readonly assignments: readonly Assignment[];
}

export interface ListMeta {
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

export interface MemberPage {
  readonly data: readonly MemberRow[];
  readonly meta: ListMeta;
}

export type AssignmentFilter = 'all' | 'assigned' | 'unassigned';

/** How `GET /departments/members` sorts every match; without it, by primary department path and then name. */
export type MemberOrder = 'name' | 'name desc';

export interface MemberQuery {
  readonly departmentId?: string;
  readonly includeDescendants?: boolean;
  readonly assignment?: AssignmentFilter;
  readonly userId?: string;
  /** Part of a name or username. */
  readonly search?: string;
  readonly orderBy?: MemberOrder;
  readonly page: number;
  readonly pageSize: number;
}

export interface DirectorySearch {
  readonly departments: {
    readonly items: readonly {
      readonly id: string;
      readonly name: string;
      readonly path: string;
    }[];
    readonly total: number;
  };
  readonly people: {
    readonly items: readonly {
      readonly id: string;
      readonly name: string;
      readonly username: string;
      readonly disabled: boolean;
      readonly primaryDepartmentPath?: string | null;
    }[];
    readonly total: number;
  };
}

export interface DepartmentDetail {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly path: string;
  readonly leaders: readonly PersonRef[];
  /** Current assignments in this department only, not below it. */
  readonly memberCount: number;
  /** Identifies the current assignments; deleting the department sends it back as `expected.version`. */
  readonly membersVersion: string;
}

/** A candidate of `GET /departments/people`. */
export interface PersonOption {
  readonly id: string;
  readonly name: string;
  readonly username: string;
  readonly disabled: boolean;
  readonly primaryDepartmentPath?: string | null;
  readonly jobTitleName?: string | null;
  readonly inDepartment?: boolean;
}

export interface PeopleQuery {
  readonly search?: string;
  readonly scope?: 'all' | 'unassigned' | 'department';
  readonly departmentId?: string;
  readonly includeDescendants?: boolean;
  readonly page: number;
  readonly pageSize: number;
}

export interface JobTitle {
  readonly id: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly activeCount: number;
  readonly departmentCount: number;
  readonly everUsed: boolean;
}

export type JobTitleStatus = 'enabled' | 'disabled';

/** How `GET /departments/job-titles` sorts every match; without it, by name. */
export type JobTitleOrder =
  | 'name'
  | 'name desc'
  | 'activeCount'
  | 'activeCount desc'
  | 'departmentCount'
  | 'departmentCount desc';

export interface JobTitlePage {
  readonly data: readonly JobTitle[];
  readonly meta: ListMeta & {
    readonly counts: {
      readonly all: number;
      readonly enabled: number;
      readonly disabled: number;
    };
  };
}

export interface MemberDetail {
  readonly user: MemberUser;
  readonly assignments: readonly Assignment[];
  readonly extensions: Readonly<Record<string, unknown>>;
}

export interface AssignmentDraft {
  readonly departmentId: string;
  readonly jobTitleId: string | null;
  readonly isPrimary: boolean;
  readonly isLeader: boolean;
}

/** Where a member of a deleted department goes: out of the organization, or to another department. */
export type MemberTarget = 'leave' | { readonly departmentId: string };

export interface RemoveDepartmentInput {
  readonly members: {
    readonly default?: MemberTarget;
    readonly groups: readonly {
      readonly to: MemberTarget;
      readonly assignmentIds: readonly string[];
    }[];
    readonly expected: { readonly count: number; readonly version: string };
  };
  readonly records:
    | { readonly mode: 'transfer'; readonly departmentId: string }
    | { readonly mode: 'archive' };
}

export interface DepartmentApi {
  tree(): Promise<DepartmentTree>;
  search(q: string, limit?: number): Promise<DirectorySearch>;
  members(query: MemberQuery): Promise<MemberPage>;
  department(id: string): Promise<DepartmentDetail>;
  createDepartment(input: {
    name: string;
    parentId: string | null;
  }): Promise<{ id: string; name: string }>;
  updateDepartment(
    id: string,
    input: { name?: string; parentId?: string | null; leaderIds?: string[] },
  ): Promise<void>;
  removeDepartment(id: string, input: RemoveDepartmentInput): Promise<void>;
  people(query: PeopleQuery): Promise<{
    data: readonly PersonOption[];
    meta: ListMeta;
  }>;
  addMembers(
    departmentId: string,
    members: readonly {
      userId: string;
      jobTitleId: string | null;
      isLeader: boolean;
    }[],
  ): Promise<{ added: number }>;
  member(userId: string): Promise<MemberDetail>;
  replaceAssignments(
    userId: string,
    input: {
      assignments: readonly AssignmentDraft[];
      extensions?: Record<string, unknown>;
    },
  ): Promise<MemberDetail>;
  jobTitles(query: {
    page: number;
    pageSize: number;
    status?: JobTitleStatus;
    search?: string;
    orderBy?: JobTitleOrder;
  }): Promise<JobTitlePage>;
  createJobTitle(name: string): Promise<JobTitle>;
  updateJobTitle(
    id: string,
    input: { name?: string; enabled?: boolean },
  ): Promise<JobTitle>;
  deleteJobTitle(id: string): Promise<void>;
}

const enc = encodeURIComponent;
const str = (value: number | boolean): string => String(value);

/** Drops the entries a query leaves unset, so the server sees only what the page asked for. */
function query(
  entries: Record<string, string | undefined>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(entries).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
}

/**
 * The management calls of the pages over `api`. A workspace whose source answers the same requests under another path
 * passes a client that rewrites the path, and replaces the calls that work differently there.
 */
export function createDepartmentApi(
  api: Pick<ApiClient, 'request'>,
): DepartmentApi {
  const data = async <T>(
    request: Parameters<ApiClient['request']>[0],
  ): Promise<T> => (await api.request<{ data: T }>(request)).data;
  return {
    tree: () => data({ path: 'departments/tree' }),
    search: (q, limit = 5) =>
      data({ path: 'departments/search', query: { q, limit: str(limit) } }),
    members: (input) =>
      api.request<MemberPage>({
        path: 'departments/members',
        query: query({
          departmentId: input.departmentId,
          includeDescendants:
            input.includeDescendants === undefined
              ? undefined
              : str(input.includeDescendants),
          assignment: input.assignment,
          userId: input.userId,
          search: input.search || undefined,
          orderBy: input.orderBy,
          page: str(input.page),
          pageSize: str(input.pageSize),
        }),
      }),
    department: (id) => data({ path: `departments/${enc(id)}` }),
    createDepartment: (input) =>
      data({ path: 'departments', method: 'POST', json: input }),
    updateDepartment: async (id, input) => {
      await api.request({
        path: `departments/${enc(id)}`,
        method: 'PATCH',
        json: input,
      });
    },
    removeDepartment: async (id, input) => {
      await api.request({
        path: `departments/${enc(id)}/remove`,
        method: 'POST',
        json: input,
      });
    },
    people: (input) =>
      api.request({
        path: 'departments/people',
        query: query({
          search: input.search || undefined,
          scope: input.scope,
          departmentId: input.departmentId,
          includeDescendants:
            input.includeDescendants === undefined
              ? undefined
              : str(input.includeDescendants),
          page: str(input.page),
          pageSize: str(input.pageSize),
        }),
      }),
    addMembers: (departmentId, members) =>
      data({
        path: `departments/${enc(departmentId)}/addMembers`,
        method: 'POST',
        json: { members },
      }),
    member: (userId) => data({ path: `departments/users/${enc(userId)}` }),
    replaceAssignments: (userId, input) =>
      data({
        path: `departments/users/${enc(userId)}/replaceAssignments`,
        method: 'POST',
        json: input,
      }),
    jobTitles: (input) =>
      api.request<JobTitlePage>({
        path: 'departments/job-titles',
        query: query({
          page: str(input.page),
          pageSize: str(input.pageSize),
          status: input.status,
          search: input.search || undefined,
          orderBy: input.orderBy,
        }),
      }),
    createJobTitle: (name) =>
      data({ path: 'departments/job-titles', method: 'POST', json: { name } }),
    updateJobTitle: (id, input) =>
      data({
        path: `departments/job-titles/${enc(id)}`,
        method: 'PATCH',
        json: input,
      }),
    deleteJobTitle: async (id) => {
      await api.request({
        path: `departments/job-titles/${enc(id)}`,
        method: 'DELETE',
      });
    },
  };
}

/** The management calls of the pages: the nearest workspace's, or the application's HTTP API. */
export function useDepartmentApi(): DepartmentApi {
  const supplied = useContext(WorkspaceContext)?.api;
  const api = useApiClient();
  return useMemo(() => supplied ?? createDepartmentApi(api), [supplied, api]);
}

export interface Loaded<T> {
  readonly data?: T;
  readonly error?: unknown;
  /** Like `error`, but kept while the same request is tried again, for a list that shows it with its Retry. */
  readonly failure?: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
}

/**
 * Loads `load()` whenever `key` changes or `reload()` runs. An answer for an older key or an earlier reload is dropped,
 * so a fast click sequence never shows a stale list; while a reload runs the previous answer stays on screen. Another
 * `revision` reloads the same way.
 */
export function useLoad<T>(
  load: () => Promise<T>,
  key: string,
  {
    enabled = true,
    revision,
  }: { enabled?: boolean; revision?: string | number } = {},
): Loaded<T> {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{
    readonly token: string;
    readonly key: string;
    readonly data?: T;
    readonly error?: unknown;
  }>({ token: '', key: '' });
  const fetchLatest = useEffectEvent(() => load());
  const token = `${key}#${tick}#${revision ?? ''}`;
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchLatest().then(
      (value) => {
        if (active) setState({ token, key, data: value });
      },
      (reason: unknown) => {
        if (active)
          setState({
            token,
            key,
            error: reason ?? new Error('Request failed.'),
          });
      },
    );
    return () => {
      active = false;
    };
  }, [token, key, enabled]);
  const reload = useCallback(() => setTick((value) => value + 1), []);
  const sameKey = state.key === key;
  return {
    data: sameKey ? state.data : undefined,
    error: state.token === token ? state.error : undefined,
    failure: sameKey ? state.error : undefined,
    loading: enabled && state.token !== token,
    reload,
  };
}
