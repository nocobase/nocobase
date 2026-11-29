import path from 'node:path';
import {
  createDatabaseTest,
  describeMigration,
} from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const sources = [
  {
    packageName: '@nocobase/app-plugin-agents',
    directory: path.resolve(import.meta.dirname, '../database/migrations'),
  },
];
const name = '202611300001_ag_model_service_last_check';

describeMigration(name, {
  sources,
  up: async ({ connection }) => {
    const collection =
      await connection.builder.getCollection('agModelServices');
    expect(
      collection?.fields?.find((field) => field.name === 'lastCheckedAt'),
    ).toMatchObject({ nullable: true });
    expect(
      collection?.fields?.find((field) => field.name === 'lastCheckError'),
    ).toMatchObject({ type: 'string', length: 500, nullable: true });
  },
});

const test = createDatabaseTest();

test('keeps existing services and reads them as never checked', async ({
  database,
  connection,
}) => {
  const migrator = database.createMigrator({ sources });
  await migrator.upTo('202611290001_ag_usage_report_fields');
  const now = new Date().toISOString();
  await connection.repository('agModelServices').createOne({
    values: {
      name: 'openai',
      title: 'OpenAI',
      provider: 'openai',
      baseUrl: null,
      apiKeyEncrypted: null,
      enabled: true,
      models: [{ value: 'gpt-5.2', kind: 'chat' }],
      sort: 1,
      createdAt: now,
      updatedAt: now,
    },
  });
  await migrator.latest();
  const rows = await connection
    .repository<Record<string, unknown>>('agModelServices')
    .findMany({ filter: { name: 'openai' } });
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ title: 'OpenAI', provider: 'openai' });
  expect(rows[0]?.lastCheckedAt ?? null).toBeNull();
  expect(rows[0]?.lastCheckError ?? null).toBeNull();
});
