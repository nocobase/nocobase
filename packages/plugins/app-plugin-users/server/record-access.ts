import {
  defineRecordAccess,
  type RecordAccessRegistry,
} from '@nocobase/authorization/core';
import type { DatabaseConnection, FilterNode } from '@nocobase/db';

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
  connection: () => DatabaseConnection,
): void {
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
            .query.selectFrom<{ id: string; departmentId: string | null }>(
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
  );
}
