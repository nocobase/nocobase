import { defineMigration, type MigrationDefinition } from '@nocobase/db';

/**
 * The source of a document a plugin started. A draft with a source waits for its applicant, so counts and lists filter
 * on this column; the `ext` column also holds other data.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612240001_approval_document_plugin_source',
  async up({ builder, query }) {
    await builder.alterCollection('approvalFlowDocuments', (table) => {
      table.string('pluginSource', { length: 255 });
    });
    const rows = await query
      .selectFrom('approvalFlowDocuments')
      .select(['id', 'ext'])
      .where('ext', 'is not', null)
      .execute();
    for (const { id, ext } of rows) {
      const value = (typeof ext === 'string' ? JSON.parse(ext) : ext) as {
        pluginStart?: { source?: string };
      } | null;
      const pluginSource = value?.pluginStart?.source;
      if (pluginSource)
        await query
          .updateTable('approvalFlowDocuments')
          .set({ pluginSource })
          .where('id', '=', id)
          .execute();
    }
  },
  async down({ builder }) {
    await builder.alterCollection('approvalFlowDocuments', (table) => {
      table.dropField('pluginSource');
    });
  },
});
export default migration;
