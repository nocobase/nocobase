/**
 * The organization API as the settings pages read it, through the application's API client: `/api/organization/...`
 * for departments and members, and the organization search that also finds people to add.
 */
import { useApiClient, type ApiClient } from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from 'react';

/** One row of `GET /api/organization/departments`. */
export interface DepartmentView {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly sort: number;
  readonly status: 'active' | 'revoked';
  readonly head: { readonly id: string; readonly nickname: string } | null;
  /** Distinct members assigned directly to the department, excluding deleted accounts. */
  readonly memberCount: number;
  /** Distinct members of the department and its sub-departments, each counted once. */
  readonly totalMemberCount: number;
  /** Active assignments remain, including those left by deleted accounts. */
  readonly hasAssignments: boolean;
}

export interface OrganizationUser {
  readonly id: string;
  readonly nickname: string;
  readonly username: string | null;
  readonly email: string;
}

/** One of a person's departments, with its path from the root and whether they head it. */
export interface UserDepartment {
  readonly id: string;
  readonly name: string;
  readonly path: readonly string[];
  readonly isMain: boolean;
  readonly isHead: boolean;
}

/** One row of `GET /api/organization/departments/{departmentId}/members` and `GET /api/organization/members`. */
export interface MemberView {
  readonly user: OrganizationUser;
  readonly isHead: boolean;
  readonly isMain: boolean;
  /** Every department of the person, primary first. */
  readonly departments: readonly UserDepartment[];
}

export interface MemberPage {
  readonly data: readonly MemberView[];
  readonly meta: {
    readonly total: number;
    readonly page: number;
    readonly pageSize: number;
    /** The tab counts: `withDescendants` and `own` for a department, `all` and `unassigned` for everyone. */
    readonly counts?: Readonly<Record<string, number>>;
    /** The number of all people, returned for a department asked with `includePeopleTotal`. */
    readonly peopleTotal?: number;
  };
}

export interface AllMembersQuery {
  readonly q?: string;
  readonly unassigned?: boolean;
  readonly page: number;
  readonly pageSize: number;
}

/** A row of the department editor. */
export interface DepartmentRow {
  readonly departmentId: string;
  readonly isMain: boolean;
  readonly isHead: boolean;
}

/** What saving or previewing one person's departments answers. */
export interface UserDepartmentsResult {
  readonly changes: readonly string[];
  readonly warnings: readonly string[];
  readonly departments: readonly UserDepartment[];
  readonly version?: number | null;
}

/** What saving or previewing a bulk primary department change answers. */
export interface TransferResult {
  readonly done: readonly string[];
  readonly skipped: readonly string[];
  readonly changes: readonly string[];
  readonly warnings: readonly string[];
  readonly version?: number | null;
}

export interface OrganizationSearch {
  readonly departments: readonly {
    readonly id: string;
    readonly name: string;
    readonly path: readonly string[];
  }[];
  readonly users: readonly (OrganizationUser & {
    readonly departments: readonly {
      readonly id: string;
      readonly name: string;
      readonly path: readonly string[];
      readonly isMain: boolean;
      readonly isHead: boolean;
    }[];
  })[];
}

export interface MemberQuery {
  readonly includeDescendants: boolean;
  readonly includePeopleTotal?: boolean;
  readonly q?: string;
  readonly page: number;
  readonly pageSize: number;
}

export interface OrganizationApi {
  departments(): Promise<readonly DepartmentView[]>;
  createDepartment(input: {
    name: string;
    parentId: string | null;
  }): Promise<{ id: string }>;
  renameDepartment(id: string, name: string): Promise<void>;
  moveDepartment(id: string, parentId: string): Promise<void>;
  deleteDepartment(id: string): Promise<void>;
  members(departmentId: string, query: MemberQuery): Promise<MemberPage>;
  /** Every person, including people without a department. */
  allMembers(query: AllMembersQuery): Promise<MemberPage>;
  /** A person's departments as saved, read by their ID. */
  userDepartments(userId: string): Promise<readonly UserDepartment[]>;
  /** Replaces a person's departments, or previews it with `dryRun`. */
  updateUserDepartments(
    userId: string,
    rows: readonly DepartmentRow[],
    dryRun: boolean,
  ): Promise<UserDepartmentsResult>;
  /** Moves people's primary department, or previews it with `dryRun`. */
  transferMembers(input: {
    readonly userIds: readonly string[];
    readonly departmentId: string;
    readonly previousMain: 'end' | 'keep';
    readonly dryRun: boolean;
  }): Promise<TransferResult>;
  addMembers(
    departmentId: string,
    userIds: readonly string[],
  ): Promise<{ added: readonly string[]; skipped: readonly string[] }>;
  updateMember(
    departmentId: string,
    userId: string,
    change: { isHead: boolean } | { isMain: true },
  ): Promise<void>;
  removeMember(departmentId: string, userId: string): Promise<void>;
  search(q: string): Promise<OrganizationSearch>;
}

const department = (id: string) =>
  `organization/departments/${encodeURIComponent(id)}`;
const member = (departmentId: string, userId: string) =>
  `${department(departmentId)}/members/${encodeURIComponent(userId)}`;

export function createOrganizationApi(api: ApiClient): OrganizationApi {
  const data = async <T>(
    request: Parameters<ApiClient['request']>[0],
  ): Promise<T> => (await api.request<{ data: T }>(request)).data;
  return {
    departments: () => data({ path: 'organization/departments' }),
    createDepartment: (input) =>
      data({ path: 'organization/departments', method: 'POST', json: input }),
    renameDepartment: async (id, name) => {
      await api.request({
        path: department(id),
        method: 'PATCH',
        json: { name },
      });
    },
    moveDepartment: async (id, parentId) => {
      await api.request({
        path: `${department(id)}/move`,
        method: 'POST',
        json: { parentId },
      });
    },
    deleteDepartment: async (id) => {
      await api.request({ path: department(id), method: 'DELETE' });
    },
    members: (
      departmentId,
      { includeDescendants, includePeopleTotal, q, page, pageSize },
    ) =>
      api.request<MemberPage>({
        path: `${department(departmentId)}/members`,
        query: {
          includeDescendants: String(includeDescendants),
          ...(includePeopleTotal ? { includePeopleTotal: 'true' } : {}),
          page: String(page),
          pageSize: String(pageSize),
          ...(q ? { q } : {}),
        },
      }),
    allMembers: ({ q, unassigned, page, pageSize }) =>
      api.request<MemberPage>({
        path: 'organization/members',
        query: {
          page: String(page),
          pageSize: String(pageSize),
          ...(unassigned ? { unassigned: 'true' } : {}),
          ...(q ? { q } : {}),
        },
      }),
    userDepartments: (userId) =>
      data({
        path: `organization/users/${encodeURIComponent(userId)}/departments`,
      }),
    updateUserDepartments: (userId, rows, dryRun) =>
      data({
        path: `organization/users/${encodeURIComponent(userId)}/departments`,
        method: 'PUT',
        json: { rows, ...(dryRun ? { dryRun } : {}) },
      }),
    transferMembers: ({ dryRun, ...input }) =>
      data({
        path: 'organization/members/transfer',
        method: 'POST',
        json: { ...input, ...(dryRun ? { dryRun } : {}) },
      }),
    addMembers: (departmentId, userIds) =>
      data({
        path: `${department(departmentId)}/members`,
        method: 'POST',
        json: { userIds },
      }),
    updateMember: async (departmentId, userId, change) => {
      await api.request({
        path: member(departmentId, userId),
        method: 'PATCH',
        json: change,
      });
    },
    removeMember: async (departmentId, userId) => {
      await api.request({
        path: member(departmentId, userId),
        method: 'DELETE',
      });
    },
    search: (q) => data({ path: 'organization/search', query: { q } }),
  };
}

export function useOrganizationApi(): OrganizationApi {
  const api = useApiClient();
  return useMemo(() => createOrganizationApi(api), [api]);
}

export interface Loaded<T> {
  readonly data?: T;
  readonly error?: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
}

/**
 * Loads `load()` whenever `key` changes or `reload()` runs; an answer for an older key is dropped. While a reload runs
 * the previous answer stays, so a list does not flash empty after each change.
 */
export function useLoad<T>(
  load: () => Promise<T>,
  key: string,
  { enabled = true }: { enabled?: boolean } = {},
): Loaded<T> {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{
    readonly token: string;
    readonly key: string;
    readonly data?: T;
    readonly error?: unknown;
  }>({ token: '', key: '' });
  const fetchLatest = useEffectEvent(() => load());
  const token = `${key}#${tick}`;
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchLatest().then(
      (data) => {
        if (active) setState({ token, key, data });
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
    loading: enabled && state.token !== token,
    reload,
  };
}
