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
const name = '202611300002_ag_online_agents';

describeMigration(name, {
  sources,
  up: async ({ connection }) => {
    const collection = await connection.builder.getCollection('agAgents');
    expect(
      collection?.fields?.find((field) => field.name === 'onlineSettings'),
    ).toMatchObject({ nullable: true });
  },
});

const test = createDatabaseTest();

test('makes the one online agent of earlier versions the built-in assistant and leaves the other agents alone', async ({
  database,
  connection,
}) => {
  const migrator = database.createMigrator({ sources });
  await migrator.upTo('202611300001_ag_model_service_last_check');
  const before = await connection
    .repository<Record<string, unknown>>('agAgents')
    .findMany({});
  await migrator.latest();
  const rows = await connection
    .repository<Record<string, unknown>>('agAgents')
    .findMany({});
  expect(rows).toHaveLength(before.length + 1);
  const builtin = rows.find((row) => row.id === 'online');
  expect(builtin).toMatchObject({
    source: 'online',
    type: 'online',
    status: 'enabled',
    access: 'everyone',
    deletedAt: null,
  });
  const settings = builtin?.onlineSettings;
  expect(
    typeof settings === 'string' ? JSON.parse(settings) : settings,
  ).toMatchObject({
    builtin: true,
    modelService: null,
    model: null,
    allowModelSwitch: true,
    webSearch: true,
    attachments: true,
    appData: 'write',
  });
  for (const row of rows.filter((item) => item.id !== 'online'))
    expect(row.onlineSettings ?? null).toBeNull();
});
