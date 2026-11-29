import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { threadId } from 'node:worker_threads';
import { expect, it } from 'vitest';
import { createTestDatabase } from '../../../src/index.js';

export function checkCopy(id: string): void {
  it('opens a private copy of the shared template', async () => {
    const testDatabase = await createTestDatabase({
      template: true,
      migrations: [
        {
          packageName: 'template-worker',
          directory: path.join(import.meta.dirname, 'migrations'),
        },
      ],
    });
    try {
      const repository = testDatabase.connection.repository('templateRows');
      expect(await repository.findMany()).toEqual([]);
      await repository.createOne({ values: { id } });
      expect(await repository.findMany()).toEqual([{ id }]);
      await writeFile(
        path.join(process.env.NOCOBASE_TEST_DB_SQLITE_DIRECTORY!, id),
        `${process.pid}:${threadId}`,
      );
    } finally {
      await testDatabase.destroy();
    }
  });
}
