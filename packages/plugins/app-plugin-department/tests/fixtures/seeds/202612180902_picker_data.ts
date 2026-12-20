import { defineSeed, type SeedDefinition } from '@nocobase/db';

const seed: SeedDefinition = defineSeed({
  name: '202612180902_picker_data',
  async run({ query, config }) {
    const username =
      config.get<string>('users.initialAdmin.username') ?? 'nocobase';
    const admin = await query
      .selectFrom('user')
      .select('id')
      .where('username', '=', username.toLowerCase())
      .executeTakeFirst();
    if (
      !admin ||
      (await query.selectFrom('departments').select('id').executeTakeFirst())
    )
      throw new Error('Use a fresh directory example database.');
    const now = new Date();
    // Display-only people have no sign-in credentials.
    await query
      .insertInto('user')
      .values(
        ['Maya Chen', 'Alex Rivera', 'Jamie Brooks', 'Robin Patel'].map(
          (name, i) => ({
            id: 'demo-' + i,
            name,
            username: 'sample' + i,
            email: 'sample' + i + '@example.test',
            emailVerified: false,
            createdAt: now,
            updatedAt: now,
            kind: 'person',
            disabledAt: i === 3 ? now : null,
          }),
        ),
      )
      .execute();
    await query
      .insertInto('departments')
      .values(
        ['Operations', 'Engineering', 'Quality', 'Design', 'Former team'].map(
          (name, i) => ({
            id: ['ops', 'eng', 'qa', 'design', 'former'][i],
            name,
            sort: i,
            parentId: [null, 'ops', 'eng', 'ops', null][i],
            deletedAt: i === 4 ? '2026-01-01' : null,
          }),
        ),
      )
      .execute();
    await query
      .insertInto('departmentPositions')
      .values({ id: 'engineer', name: 'Engineer' })
      .execute();
    await query
      .insertInto('departmentAssignments')
      .values(
        [
          [String(admin.id), 'qa'],
          [String(admin.id), 'design'],
          ['demo-0', 'eng'],
          ['demo-1', 'eng'],
          ['demo-2', 'ops'],
          ['demo-3', 'qa'],
          ['demo-0', 'design'],
        ].map(([userId, departmentId], i) => ({
          id: 'example-' + i,
          userId,
          departmentId,
          isPrimary: i !== 1 && i !== 6,
          isLeader: i >= 2 && i !== 5,
          positionId: i === 0 ? 'engineer' : null,
          endedAt: null,
        })),
      )
      .execute();
    await query
      .insertInto('departmentScopeEntries')
      .values(
        Object.entries({
          ops: ['ops', 'eng', 'qa', 'design', 'former'],
          eng: ['eng', 'qa', 'former'],
          qa: ['qa', 'former'],
          design: ['design'],
        }).flatMap(([ancestorId, ids]) =>
          ids.map((departmentId) => ({
            id: ancestorId + '-' + departmentId,
            ancestorId,
            departmentId,
            mode:
              ancestorId === departmentId ||
              (ancestorId === 'qa' && departmentId === 'former')
                ? 'self'
                : 'below',
          })),
        ),
      )
      .execute();
  },
});
export default seed;
