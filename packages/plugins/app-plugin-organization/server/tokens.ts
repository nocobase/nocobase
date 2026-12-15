import type { DatabaseConnection } from '@nocobase/db';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { Context, Hono } from 'hono';
import type { z } from 'zod';
import type {
  Department,
  Position,
  OrganizationChange,
  OrganizationIndex,
  OrganizationModel,
  OrganizationProblem,
  OrganizationRecord,
} from '../shared/index.js';

export interface OrganizationOperation {
  actorId: string | null;
  locale?: string;
  summary: string;
  source?: 'manual' | 'import' | 'plan' | 'rollback';
  planId?: string;
}

export interface OrganizationMutationContext {
  connection: DatabaseConnection;
  /** Clock time of this write, including time spent waiting for the organization lock. */
  now: Date;
  source?: OrganizationOperation['source'];
}

export interface OrganizationCollection<T extends OrganizationRecord> {
  /** Top-level model property, also used as the collection name in change items. */
  name: string;
  id(record: T): string;
  /** Compared fields, excluding bookkeeping timestamps. */
  fields: readonly (keyof T & string)[];
  /** Rows referring to a department or position removed by the change are removed with it. */
  references?(record: T): {
    departmentIds?: readonly string[];
    positionIds?: readonly string[];
  };
  load(connection: DatabaseConnection): Promise<T[]>;
  /** Called by live storage once per phase with only this collection's changes. */
  write(
    connection: DatabaseConnection,
    changes: readonly OrganizationChange[],
    after: readonly T[],
    now: Date,
  ): Promise<void>;
}

export interface OrganizationStorageSession {
  connection: DatabaseConnection;
  load(this: void): Promise<OrganizationModel>;
}

export interface OrganizationStorageTransaction extends OrganizationStorageSession {
  /** Normalize the proposed model before validation and comparison. */
  normalize?(model: OrganizationModel): void;
  save(
    model: OrganizationModel,
    changes: readonly OrganizationChange[],
    now: Date,
  ): Promise<void>;
}

export interface OrganizationStorage {
  read<T>(run: (session: OrganizationStorageSession) => Promise<T>): Promise<T>;
  /** Serialize changes to the same model and keep load, save and hooks in one transaction. */
  transaction<T>(
    run: (transaction: OrganizationStorageTransaction) => Promise<T>,
  ): Promise<T>;
}

export interface OrganizationStorageRegistration {
  name: string;
  select(
    context: Context,
  ): OrganizationStorage | undefined | Promise<OrganizationStorage | undefined>;
}

export interface OrganizationValidationContext extends OrganizationMutationContext {
  /** Original model, including assignment history that a deletion would remove. */
  before: Readonly<OrganizationModel>;
  /** Empty when measuring pre-existing errors. */
  removed: {
    departments: readonly Department[];
    positions: readonly Position[];
  };
}

export type OrganizationValidator = (
  model: Readonly<OrganizationModel>,
  context: OrganizationValidationContext,
) => readonly OrganizationProblem[] | Promise<readonly OrganizationProblem[]>;

export interface OrganizationCommit
  extends OrganizationMutationContext, OrganizationOperation {
  before: Readonly<OrganizationModel>;
  after: Readonly<OrganizationModel>;
  changes: readonly OrganizationChange[];
}

/** Writes belong on commit.connection. Calling mutate again would reacquire the organization lock. */
export type OrganizationCommitHook = (
  commit: OrganizationCommit,
) => void | Promise<void>;

export type OrganizationJsonOperation =
  | 'CreateDepartment'
  | 'RenameDepartment'
  | 'MoveDepartment'
  | 'AddMembers'
  | 'UpdateMember'
  | 'UpdateUserDepartments'
  | 'TransferMembers';

type NoFields = Record<never, never>;

/**
 * Fields an extension adds to a community write endpoint. `fields` and `apply` extend its request body; `response` and
 * `respond` extend the object it returns, resolved in the same transaction after the commit hooks ran. An operation no
 * extension registers keeps its original request and response.
 */
export interface OrganizationApiFields<
  T extends z.ZodRawShape = NoFields,
  R extends z.ZodRawShape = NoFields,
> {
  operation: OrganizationJsonOperation;
  fields?: T;
  apply?(
    fields: z.output<z.ZodObject<T>>,
    model: OrganizationModel,
    context: OrganizationMutationContext & {
      actorId: string;
      params: Readonly<Record<string, string>>;
      result: unknown;
    },
  ): void | Promise<void>;
  response?: R;
  respond?(
    context: OrganizationMutationContext & {
      /** Whether the write changed the organization. */
      changed: boolean;
      /** The storage the route writes, such as `live` or a registered draft storage. */
      storage: string;
    },
  ): z.output<z.ZodObject<R>> | Promise<z.output<z.ZodObject<R>>>;
}

export interface OrganizationRouteTools {
  /** Mount the same API under a relative prefix such as /plans/:planId. */
  createRoutes(options: OrganizationRouteOptions): Hono;
}

export interface OrganizationRouteOptions {
  storage: string;
  /** The authorization resource whose `read` and `manage` (or `apply`) actions guard the routes. */
  settings: string;
  plan?: boolean;
  /** Mount only the shared read routes for a historical version. */
  version?: boolean;
  /** Keep ended assignments as history instead of deleting them, which also limits member deletion. */
  preserveAssignmentHistory?: boolean;
}

export interface OrganizationMutationResult<T> {
  result: T;
  changed: boolean;
  changes: readonly OrganizationChange[];
}

export interface OrganizationMutationOptions {
  storage?: OrganizationStorage;
  force?: boolean;
  recordUnchanged?: boolean;
  /**
   * Validate and return the result without saving or calling commit hooks; `finalize` then sees no change. Used by the
   * `dryRun` previews.
   */
  dryRun?: boolean;
  /** Keep related business state in the same transaction as storage and commit hooks. */
  finalize?(
    this: void,
    context: OrganizationMutationContext,
    changed: boolean,
  ): Promise<void>;
}

export type SnapshotViewFactory<T> = (
  model: Readonly<OrganizationModel>,
  index: OrganizationIndex,
) => T;

export interface SnapshotView<T> {
  get(connection?: DatabaseConnection): Promise<T>;
}

export type FormerDepartmentsFactory = SnapshotViewFactory<
  (departmentId: string) => readonly string[]
>;

export type ManagementLineFactory = (
  model: Readonly<OrganizationModel>,
  index: OrganizationIndex,
) => (positionId: string) => string | null;

export interface OrganizationService {
  /** Register once during boot. The returned function reads only its own snapshot. */
  registerManagementLine(create: ManagementLineFactory): void;
  /** For an extension that tracks renamed or merged departments. Register during boot, before the first query. */
  registerFormerDepartments(create: FormerDepartmentsFactory): void;
  registerSnapshotView<T>(create: SnapshotViewFactory<T>): SnapshotView<T>;
  registerCollection<T extends OrganizationRecord>(
    collection: OrganizationCollection<T>,
  ): void;
  registerValidator(validator: OrganizationValidator): void;
  registerCommitHook(hook: OrganizationCommitHook): void;
  registerStorage(storage: OrganizationStorageRegistration): void;
  registerApiFields<
    const T extends z.ZodRawShape = NoFields,
    const R extends z.ZodRawShape = NoFields,
  >(
    extension: OrganizationApiFields<T, R>,
  ): void;
  registerRoutes(
    prefix: string,
    factory: (tools: OrganizationRouteTools) => Hono,
  ): void;
  storageFor(context: Context, name?: string): Promise<OrganizationStorage>;
  /** Serialize organization configuration changes with live model writes. */
  withLiveTransaction<T>(
    run: (session: OrganizationStorageSession) => Promise<T>,
  ): Promise<T>;
  /** Immutable reports may use the default live storage, while draft callers pass their own. */
  read<T>(
    run: (
      model: OrganizationModel,
      connection: DatabaseConnection,
    ) => Promise<T>,
    storage?: OrganizationStorage,
  ): Promise<T>;
  /** Force is reserved for trusted rollback code. HTTP request fields never control it. */
  mutate<T>(
    operation: OrganizationOperation,
    change: (
      model: OrganizationModel,
      context: OrganizationMutationContext,
    ) => T | Promise<T>,
    options?: OrganizationMutationOptions,
  ): Promise<OrganizationMutationResult<T>>;
  /** Validate a proposed model, including the same reference cleanup as a mutation. */
  assess(
    before: Readonly<OrganizationModel>,
    after: OrganizationModel,
    context: OrganizationMutationContext,
  ): Promise<{
    problems: OrganizationProblem[];
    introduced: OrganizationProblem[];
  }>;
  compare(
    before: Readonly<OrganizationModel>,
    after: Readonly<OrganizationModel>,
  ): OrganizationChange[];
}

export const organizationServiceToken: ServiceToken<OrganizationService> =
  createServiceToken<OrganizationService>(
    '@nocobase/app-plugin-organization/service',
  );

export interface OrganizationPerson {
  readonly userId: string;
  /** Disabled people remain in office. Deleted and service accounts are excluded. */
  readonly disabled: boolean;
}

export interface OrganizationManagerLevel {
  readonly departmentId: string;
  /** Nonempty, ordered by assignment start date, creation time and id. */
  readonly people: readonly OrganizationPerson[];
}

export interface OrganizationMembership {
  readonly departmentId: string;
  readonly isMain: boolean;
  readonly isHead: boolean;
  /** Root first, excluding this department. */
  readonly ancestorIds: readonly string[];
}

export interface OrganizationDepartmentInfo {
  readonly id: string;
  readonly name: string;
  readonly status: 'active' | 'revoked';
  readonly ancestorIds: readonly string[];
  /** All active descendants, excluding this department. */
  readonly descendantIds: readonly string[];
}

/**
 * Live organization lookups for server plugins after Organization starts.
 * No permission checks. Authorize callers before returning any results to a browser.
 * Every distinct input id gets an entry, even when the result is empty or null.
 */
export interface OrganizationQueryService {
  /** Required in transactions to see pending changes and avoid waiting on SQLite's only connection. */
  withConnection(connection: DatabaseConnection): OrganizationQueryService;
  /** Opaque live revision. Compare only for equality. */
  revision(): Promise<string>;
  /** Nearest occupied level, starting from the primary assignment unless a department is given. */
  managersOf(
    userIds: readonly string[],
    options?: { departmentId?: string },
  ): Promise<ReadonlyMap<string, readonly OrganizationPerson[]>>;
  /** Nearest first, following the same line through vacancies and secondary assignments. */
  managementChainsOf(
    userIds: readonly string[],
    options?: { departmentId?: string },
  ): Promise<ReadonlyMap<string, readonly OrganizationManagerLevel[]>>;
  /** The department's own head, or null. */
  headsOf(
    departmentIds: readonly string[],
  ): Promise<ReadonlyMap<string, OrganizationPerson | null>>;
  /** Primary department first. Does not check account status. */
  membershipsOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, readonly OrganizationMembership[]>>;
  /** Unique member ids, including heads. Does not check account status. */
  membersOf(
    departmentIds: readonly string[],
    options?: { includeDescendants?: boolean },
  ): Promise<ReadonlyMap<string, readonly string[]>>;
  /** Includes revoked departments for historical display. */
  departmentsById(
    departmentIds: readonly string[],
  ): Promise<ReadonlyMap<string, OrganizationDepartmentInfo | null>>;
}

export const organizationQueryServiceToken: ServiceToken<OrganizationQueryService> =
  createServiceToken<OrganizationQueryService>(
    '@nocobase/app-plugin-organization/queries',
  );
