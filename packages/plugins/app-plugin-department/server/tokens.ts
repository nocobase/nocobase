import type { DatabaseConnection, FilterNode } from '@nocobase/db';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { ZodType } from 'zod';
import type {
  AssignmentInput,
  DepartmentSummary,
  Registration,
} from '../shared/contracts.js';
export type {
  AssignmentInput,
  DepartmentSummary,
} from '../shared/contracts.js';

export interface DepartmentPerson {
  id: string;
  name: string;
  username: string;
  disabled: boolean;
}
export interface UserDepartment extends DepartmentSummary, AssignmentInput {
  assignmentId: string;
  jobTitle: { id: string; name: string } | null;
}
export interface ReadOptions {
  connection?: DatabaseConnection;
}
export interface SuperiorResult {
  levels: DepartmentPerson[][];
  fallback: null | 'noDirectSuperior' | 'directSourceUnavailable';
}
export interface DepartmentQueryService {
  membersOf(
    departmentIds: readonly string[],
    opts?: ReadOptions & { includeDescendants?: boolean },
  ): Promise<DepartmentPerson[]>;
  leadersOf(
    departmentIds: readonly string[],
    opts?: ReadOptions,
  ): Promise<Record<string, DepartmentPerson[]>>;
  departmentsOf(
    userIds: readonly string[],
    opts?: ReadOptions,
  ): Promise<Record<string, UserDepartment[]>>;
  superiorsOf(
    userIds: readonly string[],
    opts: ReadOptions & {
      levels: number;
      type?: 'direct' | 'department';
      fromAssignmentId?: string;
    },
  ): Promise<Record<string, SuperiorResult>>;
  departmentsById(
    ids: readonly string[],
    opts?: ReadOptions,
  ): Promise<Record<string, DepartmentSummary>>;
}
export type DepartmentScope = 'mine' | 'mineAndBelow';
export interface DepartmentScopeService {
  visibleDepartmentIds(
    userId: string,
    scope: DepartmentScope,
    opts?: ReadOptions,
  ): Promise<readonly string[]>;
  departmentFilter(
    opts: ReadOptions & {
      userId: string;
      scope: DepartmentScope | 'departments';
      departmentIds?: string[];
      includeDescendants?: boolean;
    },
  ): Promise<FilterNode | false>;
}
export interface DepartmentSource {
  key: string;
  resolve(userId: string, ctx: ReadOptions): Promise<readonly string[] | 'all'>;
}
export interface DepartmentSourcesRegistry {
  register(source: DepartmentSource): () => void;
  options(key: string, userId: string): Promise<readonly DepartmentSummary[]>;
  assertSelectable(
    key: string,
    userId: string,
    departmentIds: readonly string[],
    connection?: DatabaseConnection,
  ): Promise<void>;
}
export interface SuperiorEdges {
  key: string;
  title: string;
  edges(
    userIds: readonly string[],
    connection: DatabaseConnection,
  ): Promise<Record<string, string[]>>;
  all(connection: DatabaseConnection): Promise<Record<string, string[]>>;
}
export interface DepartmentRemoval {
  /** One destination per current member, keyed by user ID. */
  members: ReadonlyMap<string, { departmentId: string } | 'leave'>;
  records: RemovedDepartment['records'];
}
export interface DirectoryDraft {
  removals?: ReadonlyMap<string, RemovedDepartment>;
  carriedAssignments?: {
    userId: string;
    departmentId: string;
    jobTitleId: string;
  }[];
  assignments: Map<string, readonly AssignmentInput[]>;
  departments: Map<string, DepartmentSummary>;
  jobTitles: Map<string, { name: string; enabled: boolean }>;
  superiorEdges: Map<string, Map<string, readonly string[]>>;
}
export interface MemberEditor {
  key: string;
  schema: ZodType;
  load(userId: string, connection: DatabaseConnection): Promise<unknown>;
  apply(
    userId: string,
    value: unknown,
    draft: DirectoryDraft,
    connection: DatabaseConnection,
  ): Promise<void>;
}
export type RemovalHook = (
  userId: string,
  connection: DatabaseConnection,
) => Promise<void>;
/** What one department removal did with its members and records, as `remove()` actually applied it. */
export interface RemovedDepartment {
  records: { mode: 'transfer'; departmentId: string } | { mode: 'archive' };
  members: readonly {
    userId: string;
    assignmentId: string;
    /** The receiving department's id, or `'leave'` when the assignment simply ended. */
    to: string;
    wasPrimary: boolean;
  }[];
}
/** One committed-to-be directory write, handed to change listeners inside its transaction. */
export interface DirectoryChange {
  /** The caller's label, such as `userRemoval`; `extension` when none was given. */
  operation: string;
  actorId: string;
  now: Date;
  before: Readonly<DirectoryDraft>;
  after: Readonly<DirectoryDraft>;
  removedDepartments: ReadonlyMap<string, RemovedDepartment>;
}
/** Runs inside the directory lock and transaction; throwing rolls the write back. */
export type DirectoryChangeListener = (
  change: DirectoryChange,
  connection: DatabaseConnection,
) => Promise<void>;
export interface MutateOptions {
  operation?: string;
}
export interface DepartmentExtensions {
  /** Apply in iteration order. A default covers members transferred in by an earlier removal. */
  removeDepartments(
    draft: DirectoryDraft,
    removals: ReadonlyMap<string, DepartmentRemoval>,
    defaultDisposition?: 'leave',
  ): void;
  removeDepartment(
    draft: DirectoryDraft,
    id: string,
    removal: DepartmentRemoval,
  ): void;
  superiorEdges: Registration<SuperiorEdges>;
  memberEditor: Registration<MemberEditor>;
  onUserRemoved: {
    add(hook: RemovalHook): () => void;
    list(): readonly RemovalHook[];
  };
  changeListeners: {
    add(listener: DirectoryChangeListener): () => void;
    list(): readonly DirectoryChangeListener[];
  };
  mutate<T>(
    actorId: string,
    fn: (draft: DirectoryDraft, connection: DatabaseConnection) => Promise<T>,
    options?: MutateOptions,
  ): Promise<T>;
}
export const departmentExtensionsToken: ServiceToken<DepartmentExtensions> =
  createServiceToken('@nocobase/app-plugin-department/extensions');
export const departmentQueryServiceToken: ServiceToken<DepartmentQueryService> =
  createServiceToken('@nocobase/app-plugin-department/queries');
export const departmentScopeServiceToken: ServiceToken<DepartmentScopeService> =
  createServiceToken('@nocobase/app-plugin-department/scope');
export const departmentSourcesToken: ServiceToken<DepartmentSourcesRegistry> =
  createServiceToken('@nocobase/app-plugin-department/sources');
