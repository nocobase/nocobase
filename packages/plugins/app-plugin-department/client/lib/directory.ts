import type { ApiClient } from '@nocobase/app-client';

/** One department a business source offers, with its ancestors so the tree keeps its shape (`GET /departments/options`). */
export interface DepartmentOption {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
  /** Names from the top-level department down, joined with `/`. */
  readonly path: string;
  /** False for an ancestor shown only to keep the hierarchy. */
  readonly selectable: boolean;
}

/** A department as `GET /departments/names` returns it; a deleted one keeps its last name and path. */
export interface DepartmentNameView {
  readonly id: string;
  readonly name: string;
  readonly path: string;
  readonly deleted: boolean;
}

/** One of the signed-in person's own current departments (`GET /departments/me`), the primary one first. */
export interface MyDepartment {
  readonly id: string;
  readonly name: string;
  readonly path: string;
  readonly isPrimary: boolean;
  readonly isLeader: boolean;
  readonly positionName?: string | null;
}

/** A department of the directory tree (`GET /departments/tree`). */
export interface DepartmentTreeEntry {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly sort?: number;
  /** Distinct people in the department and its sub-departments. */
  readonly headcount: number;
}

export interface DepartmentTreeView {
  readonly departments: readonly DepartmentTreeEntry[];
  readonly totals: {
    readonly all: number;
    readonly assigned: number;
    readonly unassigned: number;
  };
}

/** A person the people picker offers (`GET /departments/people`). */
export interface DepartmentPerson {
  readonly id: string;
  readonly name: string;
  readonly username: string;
  readonly disabled: boolean;
  readonly primaryDepartmentPath?: string | null;
  readonly positionName?: string | null;
  /** Whether the person already works in the `departmentId` the query named. */
  readonly inDepartment?: boolean;
}

export interface ListPeopleInput {
  readonly scope: 'all' | 'unassigned' | 'department';
  readonly departmentId?: string;
  readonly includeDescendants?: boolean;
  readonly search?: string;
  readonly page: number;
  readonly pageSize: number;
}

export interface PeoplePage {
  readonly items: readonly DepartmentPerson[];
  readonly total: number;
}

/** A person a business people picker offers (`GET /departments/candidates`): nothing beyond what identifies them. */
export interface DepartmentCandidate {
  readonly id: string;
  readonly name: string;
  readonly username?: string;
}

/**
 * What `GET /departments/candidates` filters by. Everyone the caller's `users.view` policy shows when `departmentId`
 * is left out; `ids` names a saved selection instead of listing a page.
 */
export interface ListCandidatesInput {
  readonly departmentId?: string;
  readonly includeDescendants?: boolean;
  readonly search?: string;
  readonly ids?: readonly string[];
  readonly page: number;
  readonly pageSize: number;
}

export interface CandidatesPage {
  readonly items: readonly DepartmentCandidate[];
  readonly total: number;
}

/** The most people one `candidates` call names by `ids`, and the largest page it answers. */
export const CANDIDATES_BATCH_LIMIT = 50;

/**
 * What the department components read. The default reads the plugin's HTTP API through the application's API client;
 * a host can supply another one through `DepartmentDirectoryProvider`, for example fixed data in a demonstration.
 */
export interface DepartmentDirectoryClient {
  myDepartments(): Promise<readonly MyDepartment[]>;
  options(source: string): Promise<readonly DepartmentOption[]>;
  names(ids: readonly string[]): Promise<readonly DepartmentNameView[]>;
  /** The management directory tree, with head counts; requires department read access. */
  tree(): Promise<DepartmentTreeView>;
  /** The management people list; requires department read access. */
  people(input: ListPeopleInput): Promise<PeoplePage>;
  /**
   * The people a business picker offers, read with the caller's `users.view`. A client that leaves it out cannot back
   * the business people picker, which then shows that it could not load rather than reading `people`.
   */
  candidates?(input: ListCandidatesInput): Promise<CandidatesPage>;
}

/** The largest number of ids `GET /departments/names` accepts in one request. */
export const NAMES_BATCH_LIMIT = 200;

export function createHttpDirectoryClient(
  api: ApiClient,
): DepartmentDirectoryClient {
  const get = async <T>(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> => {
    const defined = Object.fromEntries(
      Object.entries(query ?? {}).filter(([, value]) => value !== undefined),
    ) as Record<string, string | number | boolean>;
    return api.request<T>({ path, query: defined });
  };
  return {
    myDepartments: async () =>
      (await get<{ data: MyDepartment[] }>('departments/me')).data,
    options: async (source) =>
      (
        await get<{ data: DepartmentOption[] }>('departments/options', {
          source,
        })
      ).data,
    names: async (ids) =>
      (
        await get<{ data: DepartmentNameView[] }>('departments/names', {
          ids: ids.join(','),
        })
      ).data,
    tree: async () =>
      (await get<{ data: DepartmentTreeView }>('departments/tree')).data,
    people: async (input) => {
      const result = await get<{
        data: DepartmentPerson[];
        meta: { total: number };
      }>('departments/people', {
        scope: input.scope,
        departmentId: input.departmentId,
        includeDescendants: input.includeDescendants,
        search: input.search || undefined,
        page: input.page,
        pageSize: input.pageSize,
      });
      return { items: result.data, total: result.meta.total };
    },
    candidates: async (input) => {
      const result = await get<{
        data: DepartmentCandidate[];
        meta: { total: number };
      }>('departments/candidates', {
        departmentId: input.departmentId,
        includeDescendants: input.includeDescendants,
        q: input.search || undefined,
        ids: input.ids?.join(','),
        page: input.page,
        pageSize: input.pageSize,
      });
      return { items: result.data, total: result.meta.total };
    },
  };
}
