import {
  defineMigration,
  type MigrationContext,
  type MigrationDefinition,
} from '@nocobase/db';

// A firing retried by its backend runs again under the same job id, as attempt 2, 3 and so on, and may run on
// another instance than the attempt before it. Each run records the attempt it last started, so a later attempt can
// reopen the run whichever instance ran the one before, and an earlier attempt that comes back late cannot.
const migration: MigrationDefinition = defineMigration({
  name: '202612190003_scheduler_attempts',
  async up({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.integer('attempt');
    });
  },
  async down({ builder }: MigrationContext): Promise<void> {
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.dropField('attempt');
    });
  },
});

export default migration;
