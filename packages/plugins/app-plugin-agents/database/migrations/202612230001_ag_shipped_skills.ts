import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612230001_ag_shipped_skills',

  async up({ builder }) {
    // The application release a version's content came with; null for a version people or other code saved.
    await builder.alterCollection('agSkillVersions', (collection) => {
      collection.string('appName', { length: 200 }).nullable();
      collection.string('appVersion', { length: 64 }).nullable();
    });
    // A skill an application ships, kept after the skill is deleted so that it does not come back.
    await builder.createCollection('agShippedSkills', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('appId', { length: 64 }).notNull();
      collection.string('appName', { length: 200 }).notNull();
      // The name it is declared under, whatever an administrator renamed the skill to.
      collection.string('name', { length: 64 }).notNull();
      // The skill in the library. Not a foreign key: a missing skill means an administrator deleted it.
      collection.string('skillId', { length: 64 }).notNull();
      // `agSkillVersions.contentHash` of the shipped content the library last took, and the release it came with.
      collection.string('appliedHash', { length: 64 }).nullable();
      collection.string('appliedVersion', { length: 64 }).nullable();
      // The content shipped now, for comparing and updating; the manifest is as in `agSkillVersions`.
      collection.string('latestHash', { length: 64 }).nullable();
      collection.string('latestVersion', { length: 64 }).nullable();
      collection.text('latestContent').nullable();
      collection.json('latestManifest').nullable();
      // The shipped content an administrator chose not to take.
      collection.string('dismissedHash', { length: 64 }).nullable();
      collection.datetimeTz('createdAt').notNull();
      collection.datetimeTz('updatedAt').notNull();
      collection.unique(['appId', 'name']);
      collection.unique(['skillId']);
    });
  },

  async down({ builder }) {
    await builder.dropCollection('agShippedSkills');
    await builder.alterCollection('agSkillVersions', (collection) => {
      collection.dropField('appVersion');
      collection.dropField('appName');
    });
  },
});

export default migration;
