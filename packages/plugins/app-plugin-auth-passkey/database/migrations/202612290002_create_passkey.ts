import { createHash } from 'node:crypto';
import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

/**
 * Names of the `passkey` table this migration creates; the applications of one database differ in their table prefix.
 * The index also tells `down()` what `up()` created: every database reports it by name.
 */
async function ownNames(builder: MigrationContext['builder']) {
  const prefix =
    (await builder.getCollection('user'))?.naming?.tablePrefix ?? '';
  const suffix = prefix
    ? '_' + createHash('sha256').update(prefix).digest('hex').slice(0, 12)
    : '';
  const base = 'auth_passkey';
  return {
    primary: `pk_${base}${suffix}`,
    user: `fk_${base}_user${suffix}`,
    userIndex: `idx_${base}_user${suffix}`,
  };
}

/**
 * What Better Auth's `passkey()` stores (1.7.21), with `credentialID` as `credentialId`: an all-caps suffix does not
 * survive snake_case column names. An application that enabled the plugin in its own code before already has the table;
 * `up()` keeps it with the passkeys in it, and `down()` leaves it.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612290002_create_passkey',

  async up({ builder }: MigrationContext): Promise<void> {
    if (await builder.getCollection('passkey')) return;
    const names = await ownNames(builder);
    await builder.createCollection('passkey', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('name', { length: 255 }).nullable();
      collection.text('publicKey').notNull();
      collection.string('userId', { length: 64 }).notNull();
      // A credential ID has up to 1023 bytes, 1364 characters of base64url. No index: MySQL and SQL Server allow none
      // on a key that long.
      collection.string('credentialId', { length: 1364 }).notNull();
      // An unsigned 32-bit number, which a signed integer column cannot hold.
      collection.double('counter').notNull();
      collection.string('deviceType', { length: 32 }).notNull();
      collection.boolean('backedUp').notNull();
      collection.string('transports', { length: 255 }).nullable();
      collection.string('aaguid', { length: 64 }).nullable();
      collection.datetime('createdAt').nullable();
      collection.primary('id', { name: names.primary });
      collection.index('userId', { name: names.userIndex });
      collection.foreignKey('userId', {
        name: names.user,
        references: { collection: 'user', fields: ['id'] },
        onDelete: 'cascade',
      });
    });
  },

  async down({ builder }: MigrationContext): Promise<void> {
    const { userIndex } = await ownNames(builder);
    const passkey = await builder.getCollection('passkey');
    if (passkey?.indexes?.some(({ name }) => name === userIndex))
      await builder.dropCollection('passkey');
  },
});

export default migration;
