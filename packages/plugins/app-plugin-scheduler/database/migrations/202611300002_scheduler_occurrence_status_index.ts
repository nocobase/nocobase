import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202611300002_scheduler_occurrence_status_index',
  async up({ builder }) {
    await builder.alterCollection('scheduleOccurrences', (collection) => {
      collection.index(['status'], {
        name: 'schedule_occurrences_status_idx',
      });
    });
  },
  async down({ builder }) {
    await builder.dropIndex(
      'scheduleOccurrences',
      'schedule_occurrences_status_idx',
    );
  },
});

export default migration;
