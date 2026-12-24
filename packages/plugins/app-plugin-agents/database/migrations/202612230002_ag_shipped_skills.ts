import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612230002_ag_shipped_skills',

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
      // The skill in the library; null once the application stopped shipping it. Not a foreign key: a missing skill
      // means an administrator deleted it.
      collection.string('skillId', { length: 64 }).nullable();
      // `agSkillVersions.contentHash` of the shipped content the library last took, and the release it came with.
      collection.string('appliedHash', { length: 64 }).nullable();
      collection.string('appliedVersion', { length: 64 }).nullable();
      // The newest release that declared it, which an older one starting later does not undo.
      collection.string('latestVersion', { length: 64 }).notNull();
      // The content that release ships, for comparing and updating; the manifest is as in `agSkillVersions`. The content
      // is null once the skill is gone.
      collection.string('latestHash', { length: 64 }).nullable();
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
