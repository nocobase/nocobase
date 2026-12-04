import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The fixture application's orders list, which the query helpers filter, sort and page.
const migration: MigrationDefinition = defineMigration({
  name: '202611020003_fixture_create_orders',
  async up({ builder }) {
    await builder.createCollection('fixtureOrders', (collection) => {
      collection.string('id', { length: 64 }).notNull();
      collection.string('title', { length: 100 }).notNull();
      collection.string('status', { length: 16 }).notNull();
      collection.integer('amount').nullable();
      collection.string('note', { length: 100 }).nullable();
      collection.primary('id', { name: 'pk_fixture_orders' });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('fixtureOrders');
  },
});
export default migration;
