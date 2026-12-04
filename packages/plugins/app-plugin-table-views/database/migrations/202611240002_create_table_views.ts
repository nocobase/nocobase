import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// Saved table views. A personal view belongs to `ownerId` and only that person reads it; a shared view was published
// by `ownerId` to `audience` (null for everyone, else `{ roles, departments }` as for announcements). `config` holds
// columns, sort, filters, density and page size. `isDefault` marks a person's default personal view on a table, or a
// shared view that is the default for its audience. The built-in system default view is never stored.
const migration: MigrationDefinition = defineMigration({
  name: '202611240002_create_table_views',
  async up({ builder }) {
    await builder.createCollection('tableViews', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('tableKey', { length: 128 }).notNull();
      collection.string('name', { length: 100 }).notNull();
      collection.string('scope', { length: 16 }).notNull();
      collection.string('ownerId', { length: 64 }).notNull();
      collection.json('audience').nullable();
      collection.json('config').notNull();
      collection.integer('sort').notNull().defaultTo(0);
      collection.boolean('isDefault').notNull().defaultTo(false);
      collection.datetimeTz('createdAt').notNull();
      collection.datetimeTz('updatedAt').notNull();
      collection.primary('id', { name: 'pk_table_views' });
      // Personal views are read by all three columns, shared views by the first two.
      collection.index(['tableKey', 'scope', 'ownerId'], {
        name: 'ix_table_views_table_scope_owner',
      });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('tableViews');
  },
});
export default migration;
