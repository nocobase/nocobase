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
  OrganizationModel,
  OrganizationProblem,
  OrganizationRecord,
} from '../shared/index.js';

export interface OrganizationOperation {
  actorId: string;
  summary: string;
}

export interface OrganizationMutationContext {
  connection: DatabaseConnection;
  /** Clock time of this write, including time spent waiting for the organization lock. */
  now: Date;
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
  load(): Promise<OrganizationModel>;
}

export interface OrganizationStorageTransaction extends OrganizationStorageSession {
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
  | 'UpdateMember';

export interface OrganizationApiFields<T extends z.ZodRawShape> {
  operation: OrganizationJsonOperation;
  fields: T;
  apply(
    fields: z.output<z.ZodObject<T>>,
    model: OrganizationModel,
    context: OrganizationMutationContext & {
      actorId: string;
      params: Readonly<Record<string, string>>;
      result: unknown;
    },
  ): void | Promise<void>;
}

export interface OrganizationRouteTools {
  /** Mount the same API under a relative prefix such as /plans/:planId. */
  createRoutes(options: OrganizationRouteOptions): Hono;
}

export interface OrganizationRouteOptions {
  storage: string;
  settings: string;
  plan?: boolean;
  /** R4 limits the deletion operation when the enterprise rules apply. */
  preserveAssignmentHistory?: boolean;
}

export interface OrganizationMutationResult<T> {
  result: T;
  changed: boolean;
  changes: readonly OrganizationChange[];
}

export interface OrganizationService {
  registerCollection<T extends OrganizationRecord>(
    collection: OrganizationCollection<T>,
  ): void;
  registerValidator(validator: OrganizationValidator): void;
  registerCommitHook(hook: OrganizationCommitHook): void;
  registerStorage(storage: OrganizationStorageRegistration): void;
  registerApiFields<const T extends z.ZodRawShape>(
    extension: OrganizationApiFields<T>,
  ): void;
  registerRoutes(
    prefix: string,
    factory: (tools: OrganizationRouteTools) => Hono,
  ): void;
  storageFor(context: Context, name?: string): Promise<OrganizationStorage>;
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
    options?: { storage?: OrganizationStorage; force?: boolean },
  ): Promise<OrganizationMutationResult<T>>;
  compare(
    before: Readonly<OrganizationModel>,
    after: Readonly<OrganizationModel>,
  ): OrganizationChange[];
}

export const organizationServiceToken: ServiceToken<OrganizationService> =
  createServiceToken<OrganizationService>(
    '@nocobase/app-plugin-organization/service',
  );
