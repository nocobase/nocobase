import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The capabilities a person switched on for a connection, and what its last test found of each. Both are null on a
// connection saved before: it has its platform's default capabilities, and nothing has been checked yet.
const migration: MigrationDefinition = defineMigration({
  name: '202612070001_connections_add_capabilities',
  // Dropping a column rebuilds the table on SQLite, which a transaction there does not allow.
  transaction: false,

  async up({ builder }) {
    await builder.alterCollection('connections', (c) => {
      c.json('capabilities', { nullable: true });
      c.json('capabilityChecks', { nullable: true });
    });
  },

  async down({ builder }) {
    await builder.alterCollection('connections', (c) => {
      c.dropField('capabilityChecks');
      c.dropField('capabilities');
    });
  },
});

export default migration;
