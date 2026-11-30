import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202611300001_ag_session_subject_index',
  async up({ builder }) {
    await builder.alterCollection('agSessions', (collection) => {
      collection.index(['subjectKind', 'subjectId'], {
        name: 'ag_sessions_subject_idx',
      });
    });
  },
  async down({ builder }) {
    await builder.dropIndex('agSessions', 'ag_sessions_subject_idx');
  },
});

export default migration;
