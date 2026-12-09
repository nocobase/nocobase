import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The connections to external platforms, the runs recorded against them and the webhook inbox. Rows of the two child
// tables are removed with their connection by the service, so the tables carry no foreign keys.
const migration: MigrationDefinition = defineMigration({
  name: '202612010001_connections_create_tables',

  async up({ builder }) {
    await builder.createCollection('connections', (c) => {
      c.string('id', { length: 64, nullable: false }).primary();
      c.string('platform', { length: 64, nullable: false });
      c.string('name', { length: 255, nullable: false });
      c.boolean('enabled', { nullable: false, defaultValue: false });
      c.json('settings', { nullable: true });
      c.text('secrets', { nullable: true });
      c.json('identity', { nullable: true });
      c.string('state', { length: 16, nullable: false, defaultValue: 'off' });
      c.text('lastError', { nullable: true });
      c.datetimeTz('checkedAt', { nullable: true });
      c.integer('failures', { nullable: false, defaultValue: 0 });
      c.datetimeTz('pausedUntil', { nullable: true });
      c.datetimeTz('createdAt', { nullable: false });
      c.datetimeTz('updatedAt', { nullable: false });
      c.index('platform', { name: 'ix_connections_platform' });
    });

    await builder.createCollection('connectionRuns', (c) => {
      c.string('id', { length: 64, nullable: false }).primary();
      c.string('connectionId', { length: 64, nullable: false });
      c.string('kind', { length: 64, nullable: false });
      c.string('state', { length: 16, nullable: false });
      c.datetimeTz('startedAt', { nullable: false });
      c.datetimeTz('finishedAt', { nullable: true });
      c.text('error', { nullable: true });
      c.json('counts', { nullable: true });
      c.index(['connectionId', 'startedAt'], {
        name: 'ix_connection_runs_connection',
      });
      c.index('startedAt', { name: 'ix_connection_runs_started' });
    });

    await builder.createCollection('connectionWebhookEvents', (c) => {
      c.string('id', { length: 64, nullable: false }).primary();
      c.string('connectionId', { length: 64, nullable: false });
      c.string('externalId', { length: 255, nullable: true });
      c.json('headers', { nullable: false });
      c.text('body', { nullable: false });
      c.string('state', {
        length: 16,
        nullable: false,
        defaultValue: 'pending',
      });
      c.integer('attempts', { nullable: false, defaultValue: 0 });
      c.datetimeTz('nextAttemptAt', { nullable: true });
      c.datetimeTz('claimedUntil', { nullable: true });
      c.text('lastError', { nullable: true });
      c.datetimeTz('receivedAt', { nullable: false });
      c.datetimeTz('handledAt', { nullable: true });
      c.unique(['connectionId', 'externalId'], {
        name: 'uq_connection_webhook_events_external',
      });
      c.index(['state', 'nextAttemptAt'], {
        name: 'ix_connection_webhook_events_due',
      });
    });
  },

  async down({ builder }) {
    await builder.dropCollection('connectionWebhookEvents');
    await builder.dropCollection('connectionRuns');
    await builder.dropCollection('connections');
  },
});

export default migration;
