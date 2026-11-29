import path from 'node:path';
import {
  createTestDatabase,
  type TestDatabase,
} from '@nocobase/app-testing/server';

export function createKnowledgeDatabase(): Promise<TestDatabase> {
  return createTestDatabase({
    template: true,
    migrations: [
      {
        directory: path.resolve(
          import.meta.dirname,
          '../../database/migrations',
        ),
        packageName: '@nocobase/app-plugin-knowledge',
      },
    ],
  });
}
