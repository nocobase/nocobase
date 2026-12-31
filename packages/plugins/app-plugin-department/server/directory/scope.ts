import type { DatabaseConnection } from '@nocobase/db';
import type { DepartmentScopeService } from '../tokens.js';
import { batches, people } from './read.js';

export class DepartmentScopeUnavailableError extends Error {
  constructor() {
    super('Department data scope is unavailable.');
  }
}
export class DepartmentScopeTooLargeError extends Error {
  readonly code = 'DEPARTMENT_SCOPE_TOO_LARGE';
  constructor() {
    super(
      'Too many departments are visible to apply the department data scope (limit 20,000). Ask an administrator to check the department structure.',
    );
  }
}

export async function checkField(
  db: DatabaseConnection,
  collection: string,
): Promise<void> {
  try {
    const definition = collection.includes('.')
      ? undefined
      : await db.collections.get(collection);
    const field = definition?.fields?.find((f) => f.name === 'departmentId');
    if (
      !field ||
      ['belongsTo', 'belongsToMany', 'hasOne', 'hasMany'].includes(field.type)
    )
      throw new Error('Missing scalar departmentId on main connection.');
  } catch (error) {
    console.error('Department field check failed', collection, error);
    throw new DepartmentScopeUnavailableError();
  }
}

function checked(userId: string, mode: string, ids: string[]) {
  if (ids.length > 20000) {
    const error = new DepartmentScopeTooLargeError();
    console.warn(error.code, { userId, mode, count: ids.length });
    throw error;
  }
  return ids;
}
export function createScopes(
  main: () => DatabaseConnection,
): DepartmentScopeService {
  const visibleDepartmentIds: DepartmentScopeService['visibleDepartmentIds'] =
    async (userId, scope, opts) => {
      try {
        const db = opts?.connection ?? main();
        const query = db.query
          .selectFrom('departmentScopeEntries as e')
          .innerJoin(
            'departmentAssignments as a',
            'a.departmentId',
            'e.ancestorId',
          )
          .select('e.departmentId')
          .distinct()
          .where('a.userId', '=', userId)
          .where('a.endedAt', 'is', null);
        const rows = await (
          scope === 'mineAndBelow' ? query : query.where('e.mode', '=', 'self')
        ).execute<{ departmentId: string }>();
        return checked(
          userId,
          scope,
          rows.map((r) => r.departmentId),
        );
      } catch (error) {
        if (error instanceof DepartmentScopeTooLargeError) throw error;
        console.error('Department scope lookup failed', error);
        throw new DepartmentScopeUnavailableError();
      }
    };
  return {
    visibleDepartmentIds,
    async departmentFilter(opts) {
      const { scope, userId, departmentIds = [], includeDescendants } = opts;
      let ids: readonly string[];
      if (scope === 'departments') {
        const db = opts.connection ?? main();
        if (!(await people(db, [userId])).has(userId)) return false;
        const rows = await batches(departmentIds, (part) => {
          const query = db.query
            .selectFrom('departmentScopeEntries')
            .select('departmentId')
            .distinct()
            .where('ancestorId', 'in', part);
          return (
            includeDescendants ? query : query.where('mode', '=', 'self')
          ).execute<{ departmentId: string }>();
        });
        ids = checked(userId, scope, [
          ...new Set(rows.map((r) => r.departmentId)),
        ]);
      } else ids = await visibleDepartmentIds(userId, scope, opts);
      return ids.length
        ? {
            kind: 'condition',
            path: ['departmentId'],
            operator: '$in',
            value: [...ids],
          }
        : false;
    },
  };
}
