import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202612300001_config_appearance_assets',

  async up({ builder }) {
    // Which disk holds each uploaded brand image, so an image outlives a change of the default disk.
    await builder.createCollection('configAppearanceAssets', (collection) => {
      // The generated name in the image's URL, such as `<uuid>.png`; its object key is `appearance/<file>`.
      collection.string('file', { length: 50, nullable: false }).primary();
      collection.string('disk', { length: 100, nullable: false });
      collection.integer('size', { nullable: false });
      collection.datetimeTz('createdAt', { nullable: false });
      collection.index(['disk']);
    });
  },

  async down({ builder }) {
    await builder.dropCollection('configAppearanceAssets');
  },
});

export default migration;
