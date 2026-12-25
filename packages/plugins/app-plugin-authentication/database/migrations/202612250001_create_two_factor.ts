import { createHash } from 'node:crypto';
import {
  defineMigration,
  type CollectionDefinitionBuilder,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

type Builder = MigrationContext['builder'];
type Collection = Awaited<ReturnType<Builder['getCollection']>>;

const hasField = (collection: Collection, field: string): boolean =>
  collection?.fields?.some(({ name }) => name === field) === true;

/**
 * Names of the `twoFactor` table this migration creates; the applications of one database differ in their table prefix.
 * The indexes also tell `down()` what `up()` created: every database reports them by name, which SQLite does not for a
 * foreign key. An application's own table has none of these names, whatever constraints it has.
 */
async function ownNames(builder: Builder) {
  const prefix =
    (await builder.getCollection('user'))?.naming?.tablePrefix ?? '';
  const suffix = prefix
    ? '_' + createHash('sha256').update(prefix).digest('hex').slice(0, 12)
    : '';
  const base = 'authentication_two_factor';
  return {
    primary: `pk_${base}${suffix}`,
    user: `fk_${base}_user${suffix}`,
    secretIndex: `idx_${base}_secret${suffix}`,
    userIndex: `idx_${base}_user${suffix}`,
    /** The same index where `user.twoFactorEnabled` was there before, so that it stays. */
    userIndexOnly: `idx_${base}_user_only${suffix}`,
  };
}

/** What Better Auth 1.7.21 reads besides the four columns its earlier versions had. */
const addedColumns: Readonly<
  Record<
    string,
    (
      collection: Pick<
        CollectionDefinitionBuilder,
        'boolean' | 'integer' | 'datetime'
      >,
    ) => void
  >
> = {
  verified: (collection) =>
    collection.boolean('verified').nullable().defaultTo(true),
  failedVerificationCount: (collection) =>
    collection.integer('failedVerificationCount').nullable().defaultTo(0),
  lockedUntil: (collection) => collection.datetime('lockedUntil').nullable(),
};

/**
 * What Better Auth's `twoFactor()` stores (1.7.21): who turned it on, and each person's encrypted secret and backup
 * codes. An application that enabled the plugin in its own code before has its own table and column. `up()` only adds
 * the columns they lack, and `down()` leaves them, those added columns included, with everybody enrolled.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612250001_create_two_factor',

  async up({ builder }: MigrationContext): Promise<void> {
    const names = await ownNames(builder);
    const user = await builder.getCollection('user');
    const enabledBefore = hasField(user, 'twoFactorEnabled');
    if (!enabledBefore)
      await builder.alterCollection('user', (collection) => {
        collection.boolean('twoFactorEnabled').nullable().defaultTo(false);
      });
    const existing = await builder.getCollection('twoFactor');
    if (existing) {
      const missing = Object.keys(addedColumns).filter(
        (name) => !hasField(existing, name),
      );
      if (missing.length)
        await builder.alterCollection('twoFactor', (collection) => {
          for (const name of missing) addedColumns[name](collection);
        });
      return;
    }
    await builder.createCollection('twoFactor', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('secret', { length: 255 }).notNull();
      collection.text('backupCodes').notNull();
      collection.string('userId', { length: 64 }).notNull();
      for (const add of Object.values(addedColumns)) add(collection);
      collection.primary('id', { name: names.primary });
      collection.index('secret', { name: names.secretIndex });
      collection.index('userId', {
        name: enabledBefore ? names.userIndexOnly : names.userIndex,
      });
      collection.foreignKey('userId', {
        name: names.user,
        references: { collection: 'user', fields: ['id'] },
        onDelete: 'cascade',
      });
    });
  },

  async down({ builder }: MigrationContext): Promise<void> {
    const names = await ownNames(builder);
    const twoFactor = await builder.getCollection('twoFactor');
    const indexes = new Set(twoFactor?.indexes?.map(({ name }) => name));
    if (!indexes.has(names.secretIndex)) return;
    await builder.dropCollection('twoFactor');
    if (!indexes.has(names.userIndex)) return;
    await builder.alterCollection('user', (collection) => {
      collection.dropField('twoFactorEnabled');
    });
  },
});

export default migration;
