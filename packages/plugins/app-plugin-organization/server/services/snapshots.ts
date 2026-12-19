import { ApiError } from '@nocobase/app-server/router';
import type {
  DatabaseConnection,
  DatabaseDriverRuntimeContext,
} from '@nocobase/db';
import {
  OrganizationIndex,
  type OrganizationModel,
  type OrganizationRecord,
} from '../../shared/index.js';
import type {
  FormerDepartmentsFactory,
  SnapshotView,
  SnapshotViewFactory,
  ManagementLineFactory,
  OrganizationCollection,
} from '../tokens.js';
import { departmentScope, type DepartmentScope } from './data-scope.js';
import { defaultManagementLine, type QuerySnapshot } from './query-rules.js';
import { loadOrganization } from './storage.js';
import { isLockTimeout } from './write-lock.js';

function busy(): ApiError {
  return new ApiError({
    status: 'ABORTED',
    domain: 'organization',
    reason: 'ORGANIZATION_BUSY',
    message: 'The organization is busy. Retry the query.',
  });
}

async function readRevision(
  connection: DatabaseConnection,
  probe = false,
): Promise<string> {
  const query = connection.query
    .selectFrom('organizationRevision')
    .select('revision')
    .where('id', '=', 1);
  type Row = { revision: string };
  let rows: Row[];
  // Only a standalone revision probe has a short deadline. Snapshot readers
  // (including authorization) must wait for a committed revision during writes.
  if (probe && connection.dialect === 'mssql') {
    // READ COMMITTED can block behind an uncommitted writer. Bound this batch only,
    // without allowing dirty reads of a revision that may never commit.
    const client =
      await connection.client<
        ReturnType<DatabaseDriverRuntimeContext['getClient']>
      >();
    const { sql, parameters } = query.compile();
    try {
      rows = await client.raw<Row[]>(
        `set lock_timeout 500; ${sql}`,
        parameters as readonly number[],
      );
    } catch (error) {
      if (isLockTimeout(connection.dialect, error)) throw busy();
      throw error;
    }
  } else {
    rows = await query.execute<Row>();
  }
  if (!rows[0]) throw new Error('Organization revision row is missing.');
  return rows[0].revision;
}

interface Snapshot extends QuerySnapshot {
  revision: string;
  model: Readonly<OrganizationModel>;
}

export class OrganizationSnapshots {
  private former?: FormerDepartmentsFactory;
  private factory?: ManagementLineFactory;
  private started = false;
  private readonly recent = new Map<string, Snapshot>();
  private readonly pending = new Map<string, Promise<Snapshot | undefined>>();

  readonly scopes: SnapshotView<DepartmentScope> = this.registerSnapshotView(
    (model, index) => departmentScope(index, this.former?.(model, index)),
  );

  constructor(
    readonly connection: DatabaseConnection,
    private readonly collections: readonly OrganizationCollection<OrganizationRecord>[],
  ) {}

  registerManagementLine(create: ManagementLineFactory): void {
    if (this.started)
      throw new Error(
        'Register the management line before Organization starts.',
      );
    if (this.factory)
      throw new Error('A management line is already registered.');
    this.factory = create;
  }

  registerFormerDepartments(create: FormerDepartmentsFactory): void {
    if (this.started)
      throw new Error(
        'Register former departments before Organization starts.',
      );
    if (this.former)
      throw new Error('Former departments are already registered.');
    this.former = create;
  }

  registerSnapshotView<T>(create: SnapshotViewFactory<T>): SnapshotView<T> {
    if (this.started)
      throw new Error('Register snapshot views before Organization starts.');
    const values = new WeakMap<Snapshot, T>();
    return {
      get: async (connection = this.connection) => {
        const snapshot = await this.get(connection);
        if (!values.has(snapshot))
          values.set(snapshot, create(snapshot.model, snapshot.index));
        return values.get(snapshot)!;
      },
    };
  }

  start(): void {
    this.started = true;
  }

  private assertStarted(): void {
    if (!this.started)
      throw new Error(
        'Query the organization only after all plugins have started.',
      );
  }

  async revision(connection: DatabaseConnection): Promise<string> {
    this.assertStarted();
    return readRevision(connection, true);
  }

  async get(connection: DatabaseConnection): Promise<Snapshot> {
    this.assertStarted();
    for (let attempt = 0; attempt < 3; attempt++) {
      const revision = await readRevision(connection);
      const hit = this.recent.get(revision);
      if (hit) return hit;

      // A transaction may hold SQLite's only connection. Never wait on an outer load from it.
      let result: Snapshot | undefined;
      if (connection !== this.connection) {
        result = await this.load(connection, revision);
      } else {
        let pending = this.pending.get(revision);
        if (!pending) {
          pending = this.load(connection, revision).finally(() =>
            this.pending.delete(revision),
          );
          this.pending.set(revision, pending);
        }
        result = await pending;
      }
      if (result) return result;
    }
    throw busy();
  }

  private async load(
    connection: DatabaseConnection,
    revision: string,
  ): Promise<Snapshot | undefined> {
    const model = await loadOrganization(connection, this.collections, true);
    if ((await readRevision(connection)) !== revision) return undefined;
    const index = new OrganizationIndex(model);
    const snapshot = {
      revision,
      model,
      index,
      next: (this.factory ?? defaultManagementLine)(model, index),
    };
    // A rolled-back UUID can never match a later change. Keep at most two revisions.
    this.recent.set(revision, snapshot);
    if (this.recent.size > 2)
      this.recent.delete(this.recent.keys().next().value!);
    return snapshot;
  }
}
