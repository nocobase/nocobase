import { createHash } from 'node:crypto';
import { withDatabaseTaskLock, type DatabaseConnection } from '@nocobase/db';
import {
  groupBy,
  type Assignment,
  type Department,
  type OrganizationChange,
  type OrganizationModel,
  type OrganizationRecord,
  type Position,
} from '../../shared/index.js';
import type { OrganizationCollection, OrganizationStorage } from '../tokens.js';

type CoreRow = Department | Position | Assignment;
type StoredRow<T> = Omit<T, 'createdAt'> & {
  createdAt: Date | string;
  updatedAt: Date;
};

function coreCollection<T extends CoreRow>(
  name: string,
  table: string,
  fields: readonly (keyof T & string)[],
  decode: (row: StoredRow<T>) => T,
): OrganizationCollection<OrganizationRecord> {
  return {
    name,
    id: (row) => (row as T).id,
    fields: fields as never[],
    async load(connection) {
      const rows = await connection.repository<StoredRow<T>>(table).findMany();
      return rows.map(decode);
    },
    async write(connection, changes, _after, now) {
      const repository = connection.repository<{ id: string }>(table);
      const updates = new Map<string, Record<string, unknown>>();
      for (const change of changes) {
        if (change.op === 'create') {
          const record = change.record as T;
          const timestamp =
            'createdAt' in record ? record.createdAt : undefined;
          await repository.createOne({
            values: {
              ...change.record,
              id: change.id,
              createdAt: timestamp ? new Date(timestamp) : now,
              updatedAt: now,
            } as { id: string },
          });
        } else if (change.op === 'remove') {
          await repository.deleteOne({ filter: { id: change.id } });
        } else if (change.op === 'update') {
          const values = updates.get(change.id) ?? {};
          values[change.field] = change.to;
          updates.set(change.id, values);
        }
      }
      for (const [id, values] of updates) {
        await repository.updateOne({
          filter: { id },
          values: { ...values, updatedAt: now } as Partial<{ id: string }>,
        });
      }
    },
  };
}

function dateString(value: string | Date): string {
  return typeof value === 'string'
    ? value.slice(0, 10)
    : value.toISOString().slice(0, 10);
}

export const coreCollections: readonly OrganizationCollection<OrganizationRecord>[] =
  [
    coreCollection<Department>(
      'departments',
      'organizationDepartments',
      ['name', 'parentId', 'sort', 'status'],
      ({ id, name, parentId, sort, status }) => ({
        id,
        name,
        parentId,
        sort,
        status,
      }),
    ),
    coreCollection<Position>(
      'positions',
      'organizationPositions',
      ['departmentId', 'name', 'isHead', 'isDefault', 'sort', 'status'],
      ({ id, departmentId, name, isHead, isDefault, sort, status }) => ({
        id,
        departmentId,
        name,
        isHead,
        isDefault,
        sort,
        status,
      }),
    ),
    coreCollection<Assignment>(
      'assignments',
      'organizationAssignments',
      ['userId', 'positionId', 'isPrimary', 'startDate', 'endDate', 'status'],
      ({
        id,
        userId,
        positionId,
        isPrimary,
        startDate,
        endDate,
        status,
        createdAt,
      }) => ({
        id,
        userId,
        positionId,
        isPrimary,
        startDate: dateString(startDate),
        endDate: endDate === null ? null : dateString(endDate),
        status,
        createdAt: new Date(createdAt).toISOString(),
      }),
    ),
  ];

function parentOrder(
  changes: readonly OrganizationChange[],
  model: OrganizationModel,
  direction: 'create' | 'remove',
): OrganizationChange[] {
  if (changes.length < 2) return [...changes];
  const departments = new Map(model.departments.map((row) => [row.id, row]));
  if (direction === 'remove') {
    for (const change of changes) {
      if (change.op === 'remove')
        departments.set(change.id, change.record as Department);
    }
  }
  const pending = new Map(changes.map((change) => [change.id, change]));
  const ordered: OrganizationChange[] = [];
  function visit(id: string): void {
    const change = pending.get(id);
    if (!change) return;
    pending.delete(id);
    const parent = departments.get(id)?.parentId;
    if (parent) visit(parent);
    ordered.push(change);
  }
  for (const id of pending.keys()) visit(id);
  return direction === 'create' ? ordered : ordered.reverse();
}

export function createLiveStorage(
  connection: DatabaseConnection,
  collections: readonly OrganizationCollection<OrganizationRecord>[],
): OrganizationStorage {
  let pending: Promise<unknown> = Promise.resolve();

  async function load(session: DatabaseConnection): Promise<OrganizationModel> {
    const model: OrganizationModel = {
      departments: [],
      positions: [],
      assignments: [],
    };
    for (const collection of collections)
      model[collection.name] = await collection.load(session);
    return model;
  }

  async function save(
    session: DatabaseConnection,
    model: OrganizationModel,
    changes: readonly OrganizationChange[],
    now: Date,
  ): Promise<void> {
    const groups = groupBy(changes, (row) => row.collection);
    // Referenced base rows are created first and removed last. Existing rows can be moved away before removal.
    for (const phase of ['create', 'update', 'remove'] as const) {
      const ordered =
        phase === 'remove' ? [...collections].reverse() : collections;
      for (const collection of ordered) {
        let items = (groups.get(collection.name) ?? []).filter(
          (row) => row.op === phase,
        );
        if (collection.name === 'departments' && phase !== 'update')
          items = parentOrder(items, model, phase);
        if (items.length)
          await collection.write(
            session,
            items,
            model[collection.name] ?? [],
            now,
          );
      }
    }
  }

  return {
    read(run) {
      return connection.transaction((session) =>
        run({ connection: session, load: () => load(session) }),
      );
    },
    transaction(run) {
      // The framework lock coordinates processes; the local queue lets concurrent requests wait in-process.
      const result = pending.then(async () => {
        const departmentTable = await connection.collections.getPhysical(
          'organizationDepartments',
        );
        if (!departmentTable)
          throw new Error('The organization migration has not run.');
        const key = createHash('sha256')
          .update(
            JSON.stringify([departmentTable.schema, departmentTable.tableName]),
          )
          .digest('hex')
          .slice(0, 16);
        return withDatabaseTaskLock(
          connection,
          { label: 'Organization', tableName: `nb_org_lock_${key}` },
          () =>
            connection.transaction((session) =>
              run({
                connection: session,
                load: () => load(session),
                save: (model, changes, now) =>
                  save(session, model, changes, now),
              }),
            ),
        );
      });
      pending = result.catch(() => {});
      return result;
    },
  };
}
