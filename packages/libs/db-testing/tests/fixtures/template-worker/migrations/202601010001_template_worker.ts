import { appendFile } from 'node:fs/promises';
import path from 'node:path';
import { threadId } from 'node:worker_threads';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202601010001_template_worker',
  async up({ builder }) {
    const directory = process.env.NOCOBASE_TEST_DB_SQLITE_DIRECTORY!;
    await appendFile(
      path.join(directory, 'builds'),
      `${process.pid}:${threadId}\n`,
    );
    await builder.createCollection('templateRows', (collection) => {
      collection.string('id', { primaryKey: true, nullable: false });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('templateRows');
  },
});

export default migration;
