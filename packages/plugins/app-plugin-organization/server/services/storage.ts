import { randomUUID } from 'node:crypto';
import type { DatabaseConnection } from '@nocobase/db';
import {
  groupBy,
  type Assignment,
  type Department,
  type OrganizationChange,
  type OrganizationModel,
  type OrganizationRecord,
  type Position,
} from '../../shared/index.js';
import type {
  OrganizationCollection,
  OrganizationStorage,
  OrganizationStorageTransaction,
} from '../tokens.js';
import { lockOrganization } from './write-lock.js';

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
      // Storage supplies one ordered phase at a time. Stay below 999 bind parameters per statement.
      if (changes[0]?.op === 'create') {
        for (let offset = 0; offset < changes.length; offset += 90) {
          const rows = changes.slice(offset, offset + 90).map((change) => {
            if (change.op !== 'create')
              throw new Error('Expected a creation phase.');
            const record = change.record as T;
            return {
              ...change.record,
              createdAt:
                'createdAt' in record ? new Date(record.createdAt) : now,
              updatedAt: now,
            };
          });
          await connection.query.insertInto(table).values(rows).execute();
        }
        return;
      }
      for (const change of changes) {
        if (change.op === 'remove') {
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

function decodeAssignment({
  id,
  userId,
  positionId,
  isPrimary,
  startDate,
  endDate,
  status,
  createdAt,
}: StoredRow<Assignment>): Assignment {
  return {
    id,
    userId,
    positionId,
    isPrimary,
    startDate: dateString(startDate),
    endDate: endDate === null ? null : dateString(endDate),
    status,
    createdAt: new Date(createdAt).toISOString(),
  };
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
      decodeAssignment,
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

export async function loadOrganization(
  session: DatabaseConnection,
  collections: readonly OrganizationCollection<OrganizationRecord>[],
  activeAssignmentsOnly = false,
): Promise<OrganizationModel> {
  const model: OrganizationModel = {
    departments: [],
    positions: [],
    assignments: [],
  };
  for (const collection of collections) {
    if (activeAssignmentsOnly && collection.name === 'assignments') {
      const rows = await session.query
        .selectFrom('organizationAssignments')
        .select([
          'id',
          'userId',
          'positionId',
          'isPrimary',
          'startDate',
          'endDate',
          'status',
          'createdAt',
        ])
        .where('status', '=', 'active')
        .execute<StoredRow<Assignment>>();
      model.assignments = rows.map(decodeAssignment);
    } else {
      model[collection.name] = await collection.load(session);
    }
  }
  return model;
}

export function createLiveStorage(
  connection: DatabaseConnection,
  collections: readonly OrganizationCollection<OrganizationRecord>[],
  inTransaction = false,
): OrganizationStorage {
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
    // Only live saves with a diff reach here, including account removal.
    const result = await session.query
      .updateTable('organizationRevision')
      .set({ revision: randomUUID() })
      .where('id', '=', 1)
      .execute();
    if (result.updatedCount !== 1)
      throw new Error('Organization revision row is missing.');
  }

  return {
    read(run) {
      return connection.transaction((session) =>
        run({
          connection: session,
          load: () => loadOrganization(session, collections),
        }),
      );
    },
    transaction<T>(
      run: (transaction: OrganizationStorageTransaction) => Promise<T>,
    ): Promise<T> {
      const write = async (session: DatabaseConnection): Promise<T> => {
        await lockOrganization(session);
        return run({
          connection: session,
          load: () => loadOrganization(session, collections),
          save: (model, changes, now) => save(session, model, changes, now),
        });
      };
      return inTransaction ? write(connection) : connection.transaction(write);
    },
  };
}
