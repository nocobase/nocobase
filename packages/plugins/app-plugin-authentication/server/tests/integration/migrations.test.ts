// @vitest-environment node

import {
  createTestDatabase,
  describeMigration,
} from '@nocobase/app-testing/server';
import { createMigrator, loadMigrations } from '@nocobase/db';
import { expect, it } from 'vitest';

import { authenticationMigrations } from './support.js';

describeMigration('202608200001_create_authentication_tables', {
  sources: authenticationMigrations,
  up: async ({ connection, expectCollection }) => {
    for (const table of ['session', 'account']) {
      const { foreignKeys } = await expectCollection(table).toExist();
      expect(foreignKeys).toEqual([]);
    }
    const collection = await connection.collections.get('account');
    expect(collection?.fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'providerId', nullable: false }),
        expect.objectContaining({ name: 'accountId', nullable: false }),
      ]),
    );
    const now = new Date();
    const account = {
      accountId: 'subject-1',
      providerId: 'company-a',
      userId: 'user-1',
      createdAt: now,
      updatedAt: now,
    };
    await connection.query
      .insertInto('account')
      .values({ ...account, id: 'account-1' })
      .execute();
    await connection.query
      .insertInto('account')
      .values({ ...account, id: 'account-2', providerId: 'company-b' })
      .execute();
    await expect(
      connection.query
        .insertInto('account')
        .values({ ...account, id: 'duplicate', userId: 'user-2' })
        .execute(),
    ).rejects.toThrow();
    expect(
      await connection.query
        .selectFrom('account')
        .select(['providerId', 'accountId'])
        .execute(),
    ).toHaveLength(2);
  },
  down: async ({ connection, expectCollection }) => {
    for (const table of ['user', 'session', 'account', 'verification']) {
      await expectCollection(table).not.toExist();
      expect(await connection.collections.get(table)).toBeUndefined();
    }
  },
});

describeMigration('202609080001_add_user_disabled_at', {
  sources: authenticationMigrations,
  up: async ({ connection, expectCollection }) => {
    await expectCollection('user').toHaveField('disabledAt');
    expect(
      (await connection.collections.get('user'))?.fields?.map(
        (field) => field.name,
      ),
    ).toContain('disabledAt');
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection('user').not.toHaveField('disabledAt');
    expect(
      (await connection.collections.get('user'))?.fields?.map(
        (field) => field.name,
      ),
    ).not.toContain('disabledAt');
  },
});

describeMigration('202609170002_add_user_deletion_record', {
  sources: authenticationMigrations,
  before: async ({ connection }) => {
    await connection.query
      .insertInto('user')
      .values({
        id: 'existing',
        name: 'Existing',
        email: 'existing@example.com',
        emailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .execute();
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('user').toHaveField('deletedAt');
    await expectCollection('user').toHaveField('deletedBy');
    expect(
      (await connection.collections.get('user'))?.fields?.map(
        (field) => field.name,
      ),
    ).toEqual(expect.arrayContaining(['deletedAt', 'deletedBy']));
    expect(
      await connection.query
        .selectFrom('user')
        .select(['id', 'deletedAt', 'deletedBy'])
        .execute(),
    ).toEqual([{ id: 'existing', deletedAt: null, deletedBy: null }]);
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection('user').not.toHaveField('deletedAt');
    await expectCollection('user').not.toHaveField('deletedBy');
    expect(
      (await connection.collections.get('user'))?.fields?.map(
        (field) => field.name,
      ),
    ).not.toContain('deletedAt');
    expect(
      await connection.query.selectFrom('user').select('id').execute(),
    ).toEqual([{ id: 'existing' }]);
  },
});

describeMigration('202610020101_add_user_kind', {
  sources: authenticationMigrations,
  before: async ({ connection }) => {
    await connection.query
      .insertInto('user')
      .values({
        id: 'existing',
        name: 'Existing',
        email: 'existing@example.com',
        emailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .execute();
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('user').toHaveField('kind');
    await expectCollection('user').toHaveField('description');
    expect(
      (await connection.collections.get('user'))?.fields?.map(
        (field) => field.name,
      ),
    ).toEqual(expect.arrayContaining(['kind', 'description']));
    expect(
      await connection.query
        .selectFrom('user')
        .select(['id', 'kind', 'description'])
        .execute(),
    ).toEqual([{ id: 'existing', kind: 'person', description: null }]);
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection('user').not.toHaveField('kind');
    await expectCollection('user').not.toHaveField('description');
    expect(
      (await connection.collections.get('user'))?.fields?.map(
        (field) => field.name,
      ),
    ).not.toContain('kind');
  },
});

const disabledBeforeUpgrade = new Date('2026-12-01T08:30:00.000Z');
const timeOf = (value: unknown) => new Date(value as string | Date).getTime();

describeMigration('202612180003_add_user_last_disabled_at', {
  sources: authenticationMigrations,
  before: async ({ connection }) => {
    const now = new Date();
    await connection.query
      .insertInto('user')
      .values([
        {
          id: 'active',
          name: 'Active',
          email: 'active@example.com',
          emailVerified: false,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'disabled',
          name: 'Disabled',
          email: 'disabled@example.com',
          emailVerified: false,
          disabledAt: disabledBeforeUpgrade,
          createdAt: now,
          updatedAt: now,
        },
      ])
      .execute();
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('user').toHaveField('lastDisabledAt');
    // An account still disabled keeps its disabling time once enabled again.
    const rows = await connection.query
      .selectFrom('user')
      .select(['id', 'disabledAt', 'lastDisabledAt'])
      .orderBy('id')
      .execute();
    expect(
      rows.map((row) => ({
        id: row.id,
        disabledAt: row.disabledAt == null ? null : timeOf(row.disabledAt),
        lastDisabledAt:
          row.lastDisabledAt == null ? null : timeOf(row.lastDisabledAt),
      })),
    ).toEqual([
      { id: 'active', disabledAt: null, lastDisabledAt: null },
      {
        id: 'disabled',
        disabledAt: disabledBeforeUpgrade.getTime(),
        lastDisabledAt: disabledBeforeUpgrade.getTime(),
      },
    ]);
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection('user').not.toHaveField('lastDisabledAt');
    // Earlier fields and their data stay.
    await expectCollection('user').toHaveField('disabledAt');
    await expectCollection('user').toHaveField('kind');
    expect(
      (await connection.collections.get('user'))?.fields?.map(
        (field) => field.name,
      ),
    ).not.toContain('lastDisabledAt');
    const rows = await connection.query
      .selectFrom('user')
      .select(['id', 'email', 'disabledAt'])
      .orderBy('id')
      .execute();
    expect(
      rows.map((row) => ({
        id: row.id,
        email: row.email,
        disabledAt: row.disabledAt == null ? null : timeOf(row.disabledAt),
      })),
    ).toEqual([
      { id: 'active', email: 'active@example.com', disabledAt: null },
      {
        id: 'disabled',
        email: 'disabled@example.com',
        disabledAt: disabledBeforeUpgrade.getTime(),
      },
    ]);
  },
});

const person = {
  id: 'existing',
  name: 'Existing',
  email: 'existing@example.com',
  emailVerified: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};
const enrollment = {
  id: 'factor-1',
  secret: 'encrypted-secret',
  backupCodes: 'encrypted-codes',
  userId: person.id,
};

describeMigration('202612250001_create_two_factor', {
  sources: authenticationMigrations,
  before: async ({ connection }) => {
    await connection.query.insertInto('user').values(person).execute();
  },
  up: async ({ connection, expectCollection }) => {
    await expectCollection('user').toHaveField('twoFactorEnabled');
    const { foreignKeys } = await expectCollection('twoFactor').toExist();
    expect(foreignKeys).toEqual([
      expect.objectContaining({ onDelete: 'cascade' }),
    ]);
    const { indexes } = (await connection.collections.get('twoFactor'))!;
    expect(indexes?.map(({ fields }) => fields)).toEqual(
      expect.arrayContaining([['secret'], ['userId']]),
    );
    // Nobody is enrolled by the upgrade.
    const user = await connection.query
      .selectFrom('user')
      .select('twoFactorEnabled')
      .executeTakeFirstOrThrow();
    expect(Boolean(user.twoFactorEnabled)).toBe(false);

    await connection.query.insertInto('twoFactor').values(enrollment).execute();
    expect(
      await connection.query
        .selectFrom('twoFactor')
        .select(['failedVerificationCount', 'lockedUntil'])
        .execute(),
    ).toEqual([{ failedVerificationCount: 0, lockedUntil: null }]);
    await expect(
      connection.query
        .insertInto('twoFactor')
        .values({ ...enrollment, id: 'factor-2', userId: 'nobody' })
        .execute(),
    ).rejects.toThrow();
  },
  down: async ({ connection, expectCollection }) => {
    await expectCollection('twoFactor').not.toExist();
    await expectCollection('user').not.toHaveField('twoFactorEnabled');
    // The people stay, and so does everything added before.
    await expectCollection('user').toHaveField('lastDisabledAt');
    expect(
      await connection.query.selectFrom('user').select('id').execute(),
    ).toEqual([{ id: person.id }]);
  },
});

/** Runs `test` on a database migrated up to, but not including, the two-factor migration. */
async function beforeTwoFactor(
  test: (
    context: Pick<
      Awaited<ReturnType<typeof createTestDatabase>>,
      'connection'
    > & {
      readonly up: () => Promise<unknown>;
      readonly down: () => Promise<void>;
    },
  ) => Promise<void>,
): Promise<void> {
  const name = '202612250001_create_two_factor';
  const testDatabase = await createTestDatabase({});
  try {
    const { database, connection } = testDatabase;
    const migrator = createMigrator({
      database,
      sources: authenticationMigrations,
    });
    const names = (await loadMigrations({ sources: authenticationMigrations }))
      .map((migration) => migration.name)
      .filter((other) => other < name);
    await migrator.upTo(names.at(-1)!);
    await test({
      connection,
      up: () => migrator.upTo(name),
      down: async () => {
        expect((await migrator.rollback()).rolledBack).toEqual([name]);
      },
    });
  } finally {
    await testDatabase.destroy();
  }
}

// What the former guide had the application create, four columns, and one that added a foreign key to it.
it.each([
  ['without a foreign key', false],
  ['with a foreign key', true],
])(
  'adds what the two-factor table of an application lacks, %s, and never removes it',
  (_, foreignKey) =>
    beforeTwoFactor(async ({ connection, up, down }) => {
      const { builder, query, collections } = connection;
      await builder.alterCollection('user', (collection) => {
        collection.boolean('twoFactorEnabled').nullable().defaultTo(false);
      });
      await builder.createCollection('twoFactor', (collection) => {
        collection.string('id', { length: 64 }).notNull();
        collection.string('secret', { length: 255 }).notNull();
        collection.text('backupCodes').notNull();
        collection.string('userId', { length: 64 }).notNull();
        collection.primary('id', { name: 'pk_two_factor' });
        collection.index('secret', { name: 'idx_two_factor_secret' });
        collection.index('userId', { name: 'idx_two_factor_user' });
        if (foreignKey)
          collection.foreignKey('userId', {
            name: 'fk_two_factor_user',
            references: { collection: 'user', fields: ['id'] },
            onDelete: 'cascade',
          });
      });
      await query
        .insertInto('user')
        .values({ ...person, twoFactorEnabled: true })
        .execute();
      await query.insertInto('twoFactor').values(enrollment).execute();
      const enrolled = () =>
        query
          .selectFrom('user')
          .innerJoin('twoFactor', 'twoFactor.userId', 'user.id')
          .select([
            'user.id',
            'user.twoFactorEnabled',
            'twoFactor.secret',
            'twoFactor.backupCodes',
          ])
          .execute();
      const before = await enrolled();
      expect(before).toHaveLength(1);

      // The second time finds the columns the first one added.
      for (let time = 0; time < 2; time++) {
        await up();
        expect(await enrolled()).toEqual(before);
        const [added] = await query
          .selectFrom('twoFactor')
          .select(['verified', 'failedVerificationCount', 'lockedUntil'])
          .execute();
        expect({ ...added, verified: Boolean(added.verified) }).toEqual({
          verified: true,
          failedVerificationCount: 0,
          lockedUntil: null,
        });
        await down();
        expect(await enrolled()).toEqual(before);
        expect(
          (await collections.get('twoFactor'))?.constraints?.some(
            ({ type }) => type === 'foreignKey',
          ),
        ).toBe(foreignKey);
      }
    }),
);

it('keeps who turned two-factor on in an application that stores it in a table of another name', () =>
  beforeTwoFactor(async ({ connection, up, down }) => {
    const { builder, query, collections } = connection;
    await builder.alterCollection('user', (collection) => {
      collection.boolean('twoFactorEnabled').nullable().defaultTo(false);
    });
    await query
      .insertInto('user')
      .values({ ...person, twoFactorEnabled: true })
      .execute();
    await up();
    expect(await collections.get('twoFactor')).toBeDefined();
    await down();
    expect(await collections.get('twoFactor')).toBeUndefined();
    const user = await query
      .selectFrom('user')
      .select('twoFactorEnabled')
      .executeTakeFirstOrThrow();
    expect(Boolean(user.twoFactorEnabled)).toBe(true);
  }));
