import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const UNIQUE_KEY = 'approval_flow_documents_no_key_uq';

/**
 * Document numbers (`numbering` in approval.json): the number of a document, kept on its runs as well because lists and
 * searches read those, and the last sequence taken in each period of each approval.
 *
 * A number is unique within its approval. One nullable column holds both, because Oracle treats two rows with the
 * same approval and no number as duplicates in a unique index over two columns, and documents without a number are
 * the usual case.
 */
const migration: MigrationDefinition = defineMigration({
  name: '202612300001_approval_document_numbering',
  async up({ builder }) {
    await builder.createCollection('approvalFlowNumberCounters', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('approvalKey', { length: 64 }).notNull();
      table.string('period', { length: 8 }).notNull();
      table.integer('value').notNull();
      table.unique(['approvalKey', 'period']);
    });
    await builder.alterCollection('approvalFlowDocuments', (table) => {
      table.string('documentNo', { length: 128 });
      table.string('documentNoKey', { length: 200 });
      table.unique('documentNoKey', { name: UNIQUE_KEY });
    });
    await builder.alterCollection('approvalFlowRuns', (table) => {
      table.string('documentNo', { length: 128 });
    });
  },
  async down({ builder }) {
    await builder.alterCollection('approvalFlowRuns', (table) => {
      table.dropField('documentNo');
    });
    // SQL Server refuses to drop a column its unique index still uses.
    await builder.dropConstraint('approvalFlowDocuments', UNIQUE_KEY);
    await builder.alterCollection('approvalFlowDocuments', (table) => {
      table.dropField('documentNoKey');
      table.dropField('documentNo');
    });
    await builder.dropCollection('approvalFlowNumberCounters');
  },
});
export default migration;
