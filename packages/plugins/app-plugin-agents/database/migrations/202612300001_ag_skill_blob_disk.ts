import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612300001_ag_skill_blob_disk',

  async up({ builder }) {
    // The Drive disk that holds the contents, so they outlive a change of the disk new contents go to. Contents stored
    // before are given the disk in use when the application next starts; it stays null in one without Drive.
    await builder.alterCollection('agSkillBlobs', (collection) => {
      collection.string('disk', { length: 100 }).nullable();
      collection.index(['disk'], { name: 'ag_skill_blobs_disk_idx' });
    });
  },

  async down({ builder }) {
    await builder.dropIndex('agSkillBlobs', 'ag_skill_blobs_disk_idx');
    await builder.alterCollection('agSkillBlobs', (collection) => {
      collection.dropField('disk');
    });
  },
});

export default migration;
