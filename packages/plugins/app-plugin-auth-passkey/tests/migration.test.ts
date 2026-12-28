// @vitest-environment node

import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { passkey } from '@better-auth/passkey';
import {
  createTestDatabase,
  describeMigration,
} from '@nocobase/app-testing/server';
import { createMigrator } from '@nocobase/db';
import { expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const NAME = '202612280002_create_passkey';
const authentication = {
  packageName: '@nocobase/app-plugin-authentication',
  directory: path.join(
    path.dirname(
      require.resolve('@nocobase/app-plugin-authentication/package.json'),
    ),
    'database/migrations',
  ),
};
const own = {
  packageName: '@nocobase/app-plugin-auth-passkey',
  directory: fileURLToPath(new URL('../database/migrations', import.meta.url)),
};

const person = {
  id: 'ada',
  name: 'Ada',
  email: 'ada@example.com',
  emailVerified: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};
const stored = {
  id: 'passkey-1',
  name: 'Laptop',
  publicKey: 'p'.repeat(400),
  userId: person.id,
  // The longest WebAuthn allows: 1023 bytes as base64url.
  credentialId: Buffer.alloc(1023, 0xfb).toString('base64url'),
  // The highest an unsigned 32-bit number goes.
  counter: 4_294_967_295,
  deviceType: 'multiDevice',
  backedUp: true,
  transports: 'internal,hybrid',
  aaguid: '08987058-cadc-4b81-b6e1-30de50dcbe96',
  createdAt: new Date('2026-12-28T08:00:00.000Z'),
};

describeMigration(NAME, {
  sources: [authentication, own],
  up: async ({ connection, expectCollection }) => {
    // A field for every one Better Auth declares, `credentialID` under the name the authenticator maps it to.
    const fields = Object.keys(passkey().schema.passkey.fields).map((name) =>
      name === 'credentialID' ? 'credentialId' : name,
    );
    expect(fields).toContain('credentialId');
    for (const field of ['id', ...fields])
      await expectCollection('passkey').toHaveField(field);
    const { foreignKeys } = await expectCollection('passkey').toExist();
    expect(foreignKeys).toEqual([
      expect.objectContaining({ onDelete: 'cascade' }),
    ]);
    const { indexes } = (await connection.collections.get('passkey'))!;
    expect(indexes?.map(({ fields: names }) => names)).toContainEqual([
      'userId',
    ]);

    await connection.query.insertInto('user').values(person).execute();
    await connection.query.insertInto('passkey').values(stored).execute();
    const found = await connection.query
      .selectFrom('passkey')
      .selectAll()
      .where('credentialId', '=', stored.credentialId)
      .executeTakeFirstOrThrow();
    expect({
      ...found,
      backedUp: Boolean(found.backedUp),
      createdAt: new Date(found.createdAt as string | Date),
    }).toEqual(stored);
    await expect(
      connection.query
        .insertInto('passkey')
        .values({ ...stored, id: 'passkey-2', userId: 'nobody' })
        .execute(),
    ).rejects.toThrow();
    // A person's passkeys go with the person.
    await connection.query
      .deleteFrom('user')
      .where('id', '=', person.id)
      .execute();
    expect(
      await connection.query.selectFrom('passkey').select('id').execute(),
    ).toEqual([]);
  },
  down: async ({ expectCollection }) => {
    await expectCollection('passkey').not.toExist();
    await expectCollection('user').toExist();
  },
});

it('keeps the table of an application that enabled passkeys in its own code, and never removes it', async () => {
  const testDatabase = await createTestDatabase({});
  try {
    const { database, connection } = testDatabase;
    await createMigrator({ database, sources: [authentication] }).latest();
    const { builder, query } = connection;
    // What the former guide had the application create.
    await builder.createCollection('passkey', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('name', { length: 255 }).nullable();
      collection.text('publicKey').notNull();
      collection.string('userId', { length: 64 }).notNull();
      collection.text('credentialId').notNull();
      collection.integer('counter').notNull();
      collection.string('deviceType', { length: 32 }).notNull();
      collection.boolean('backedUp').notNull();
      collection.string('transports', { length: 255 }).nullable();
      collection.datetime('createdAt').nullable();
      collection.string('aaguid', { length: 64 }).nullable();
      collection.primary('id', { name: 'pk_passkey' });
      collection.index('userId', { name: 'idx_passkey_user' });
    });
    await query
      .insertInto('passkey')
      .values({ ...stored, counter: 7 })
      .execute();
    const migrator = createMigrator({
      database,
      sources: [authentication, own],
    });
    const kept = () => query.selectFrom('passkey').select('id').execute();
    await migrator.latest();
    expect(await kept()).toEqual([{ id: stored.id }]);
    expect((await migrator.rollback()).rolledBack).toEqual([NAME]);
    expect(await kept()).toEqual([{ id: stored.id }]);
  } finally {
    await testDatabase.destroy();
  }
});
