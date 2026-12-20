import type { DatabaseConnection } from '@nocobase/db';

// Only the isolated createDatabaseTest connection has these empty fixture tables.
export const directoryManifest = {
  bindings: { source: 'mine', ids: 'old,leaf' },
  declarations: [
    {
      on: [
        'GET /api/departments/me',
        'GET /api/departments/options',
        'GET /api/departments/names',
      ],
      access: 'signed-in',
      reason:
        'Picker labels, permitted choices and the authenticated person’s own assignments.',
    },
  ],
  records: [
    {
      marker: 'Engineer',
      id: 'job1',
      userId: 'a',
      departmentId: 'leaf',
      read: ['a'],
      write: [],
    },
    {
      marker: 'old',
      id: 'old',
      transferredTo: 'mid',
      read: ['a', 'b', 'd', 'other'],
      write: [],
    },
  ],
};
export async function fixture(db: DatabaseConnection): Promise<void> {
  const tables = {
    user: ['id', 'name', 'username', 'kind', 'disabledAt', 'deletedAt'],
    departments: ['id', 'parentId', 'name', 'deletedAt', 'sort'],
    departmentPositions: ['id', 'name'],
    departmentAssignments: [
      'id',
      'departmentId',
      'positionId',
      'userId',
      'endedAt',
    ],
    departmentScopeEntries: ['ancestorId', 'departmentId', 'mode'],
  };
  for (const [name, fields] of Object.entries(tables)) {
    await db.builder.createCollection(name, (t) => {
      for (const field of fields) t.string(field).nullable();
      if (name === 'departmentAssignments') {
        t.boolean('isPrimary');
        t.boolean('isLeader');
      }
    });
  }
  await db.query
    .insertInto('user')
    .values(
      ['a', 'b', 'c', 'd', 'gone', 'other'].map((id) => ({
        id,
        name: id,
        username: id,
        kind: 'person',
        disabledAt: id === 'c' ? 'yes' : null,
        deletedAt: id === 'gone' ? 'yes' : null,
      })),
    )
    .execute();
  await db.query
    .insertInto('departments')
    .values(
      ['top', 'mid', 'leaf', 'old', 'sealed'].map((id) => ({
        id,
        name: id,
        parentId: id === 'mid' ? 'top' : id === 'leaf' ? 'mid' : null,
        deletedAt: ['old', 'sealed'].includes(id) ? 'yes' : null,
      })),
    )
    .execute();
  await db.query
    .insertInto('departmentPositions')
    .values({ id: 'pos', name: 'Engineer' })
    .execute();
  await db.query
    .insertInto('departmentAssignments')
    .values(
      [
        ['a', 'mid'],
        ['a', 'leaf'],
        ['b', 'mid'],
        ['c', 'mid'],
        ['d', 'top'],
        ['gone', 'leaf'],
        ['other', 'leaf'],
      ].map(([userId, departmentId], i) => ({
        id: 'job' + i,
        userId,
        departmentId,
        isPrimary: i !== 0,
        isLeader: i > 1,
        positionId: i === 1 ? 'pos' : null,
        endedAt: i === 6 ? 'yes' : null,
      })),
    )
    .execute();
  await db.query
    .insertInto('departmentScopeEntries')
    .values(
      [
        ['mid', 'mid', 'self'],
        ['mid', 'old', 'self'],
        ['mid', 'leaf', 'below'],
        ['leaf', 'leaf', 'self'],
        ['top', 'top', 'self'],
      ].map(([ancestorId, departmentId, mode]) => ({
        ancestorId,
        departmentId,
        mode,
      })),
    )
    .execute();
}
