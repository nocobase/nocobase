import { createHash } from 'node:crypto';
import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

type Builder = MigrationContext['builder'];

/** Constraint names are shared by the applications of one database that differ in their table prefix. */
async function constraintNames(builder: Builder) {
  const prefix =
    (await builder.getCollection('user'))?.naming?.tablePrefix ?? '';
  const suffix = prefix
    ? '_' + createHash('sha256').update(prefix).digest('hex').slice(0, 12)
    : '';
  return {
    primary: 'pk_two_factor' + suffix,
    user: 'fk_two_factor_user' + suffix,
    secretIndex: 'idx_two_factor_secret' + suffix,
    userIndex: 'idx_two_factor_user' + suffix,
  };
}

/**
 * What Better Auth's `twoFactor()` stores (1.7.21): who turned it on, and each person's encrypted secret and backup
 * codes. An application that enabled the plugin in its own code before has both already, from a migration of its own
 * without the foreign key; its table, and the people enrolled in it, stay as they are, in both directions.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612250001_create_two_factor',

  async up({ builder }: MigrationContext): Promise<void> {
    const user = await builder.getCollection('user');
    if (!user?.fields?.some(({ name }) => name === 'twoFactorEnabled'))
      await builder.alterCollection('user', (collection) => {
        collection.boolean('twoFactorEnabled').nullable().defaultTo(false);
      });
    if (await builder.hasCollection('twoFactor')) return;
    const names = await constraintNames(builder);
    await builder.createCollection('twoFactor', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('secret', { length: 255 }).notNull();
      collection.text('backupCodes').notNull();
      collection.string('userId', { length: 64 }).notNull();
      collection.boolean('verified').nullable().defaultTo(true);
      collection.integer('failedVerificationCount').nullable().defaultTo(0);
      collection.datetime('lockedUntil').nullable();
      collection.primary('id', { name: names.primary });
      collection.index('secret', { name: names.secretIndex });
      collection.index('userId', { name: names.userIndex });
      collection.foreignKey('userId', {
        name: names.user,
        references: { collection: 'user', fields: ['id'] },
        onDelete: 'cascade',
      });
    });
  },

  async down({ builder }: MigrationContext): Promise<void> {
    const twoFactor = await builder.getCollection('twoFactor');
    // Without the foreign key it is the table of the application's own migration, which removes it itself.
    if (!twoFactor?.constraints?.some(({ type }) => type === 'foreignKey'))
      return;
    await builder.dropCollection('twoFactor');
    await builder.alterCollection('user', (collection) => {
      collection.dropField('twoFactorEnabled');
    });
  },
});

export default migration;
