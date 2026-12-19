import {
  defineRecordAccess,
  type RecordAccessRegistry,
} from '@nocobase/authorization/core';
import type { DatabaseConnection, FilterNode } from '@nocobase/db';

import type { SetPrimaryDepartment } from './tokens.js';

export const setPrimaryDepartment: SetPrimaryDepartment = async (
  connection,
  userIds,
  departmentId,
) => {
  // Leave room for the other bindings on drivers with a 999 parameter limit.
  const batchSize = 900;
  for (let offset = 0; offset < userIds.length; offset += batchSize) {
    await connection.query
      .updateTable('user')
      .set({ departmentId })
      .where('kind', '=', 'person')
      .where('deletedAt', 'is', null)
      .where('id', 'in', userIds.slice(offset, offset + batchSize))
      .execute();
  }
};

const title = (name: string) => ({
  key: 'recordAccess.' + name,
  ns: '@nocobase/app-plugin-users',
});
const equal = (field: string, value: string): FilterNode => ({
  kind: 'condition',
  path: [field],
  operator: '$eq',
  value,
});

export function registerUserRecordAccess(
  registry: RecordAccessRegistry,
  connection: () => DatabaseConnection | undefined,
): void {
  // A freshly migrated account has neither a department nor evidence of a
  // protection policy. Check each capability independently when opening an editor.
  const people = () =>
    connection()
      ?.query.selectFrom<{
        id: string;
        kind: string;
        deletedAt: Date | null;
        departmentId: string | null;
        isProtected: boolean;
        level: string;
      }>('user')
      .select('id')
      .where('kind', '=', 'person')
      .where('deletedAt', 'is', null)
      .limit(1);
  registry.define(
    defineRecordAccess('users.self', (access) =>
      access
        .title(title('self'))
        .collections('user')
        .personal()
        .resolver(
          ({ principal }) =>
            principal.type === 'user' && equal('id', principal.id),
        ),
    ),
  );
  registry.define(
    defineRecordAccess('users.myDepartment', (access) =>
      access
        .title(title('myDepartment'))
        .collections('user')
        .personal()
        .resolver(async ({ principal }) => {
          if (principal.type !== 'user') return false;
          const actor = await connection()
            ?.query.selectFrom<{ id: string; departmentId: string | null }>(
              'user',
            )
            .select('departmentId')
            .where('id', '=', principal.id)
            .executeTakeFirst();
          return typeof actor?.departmentId === 'string' && actor.departmentId
            ? equal('departmentId', actor.departmentId)
            : false;
        }),
    ),
    {
      available: async () =>
        Boolean(
          await people()
            ?.where('departmentId', 'like', '_%')
            .executeTakeFirst(),
        ),
    },
  );
  registry.define(
    defineRecordAccess('users.nonProtected', (access) =>
      access
        .title(title('nonProtected'))
        .collections('user')
        .resolver((): FilterNode => ({
          kind: 'group',
          logic: 'and',
          items: [
            { kind: 'condition', path: ['isProtected'], operator: '$isFalsy' },
            {
              kind: 'condition',
              path: ['level'],
              operator: '$ne',
              value: 'executive',
            },
          ],
        })),
    ),
    {
      available: async () =>
        Boolean(
          await people()
            ?.where((eb) =>
              eb.or([
                eb('isProtected', '=', true),
                eb('level', '=', 'executive'),
              ]),
            )
            .executeTakeFirst(),
        ),
    },
  );
}
