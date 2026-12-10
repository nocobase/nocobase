import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612100001_config_nodes',

  async up({ builder }) {
    await builder.createCollection('configNodes', (collection) => {
      collection.string('nodeId', { length: 100, nullable: false }).primary();
      collection.string('storeRevision', { length: 40, nullable: false });
      collection.string('deploymentRevision', { length: 40, nullable: false });
      collection.string('envRevision', { length: 40, nullable: false });
      collection.json('pendingRestart').nullable();
      collection.json('pendingRestartAll').nullable();
      collection.json('shadowed').nullable();
      collection.json('errors').nullable();
      collection.datetimeTz('startedAt', { nullable: false });
      collection.datetimeTz('reconciledAt', { nullable: false });
      collection.datetimeTz('heartbeatAt', { nullable: false });
    });
  },

  async down({ builder }) {
    await builder.dropCollection('configNodes');
  },
});

export default migration;
