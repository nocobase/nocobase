import { randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { createAppTest } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { afterAll, expect, vi } from 'vitest';
import cli from '../../cli/index.ts';
import {
  approvalEngineToken,
  approvalExtensionsToken,
} from '../../server/tokens.js';
import { COLLECTIONS, USER_COLLECTION } from '../../shared/names.js';
import { createApprovalFlowsTestServer, testConfig } from '../fixtures/app.js';

const root = await mkdtemp(path.join(tmpdir(), 'approvals-cli-'));
afterAll(() => rm(root, { recursive: true, force: true }));
const test = createAppTest({
  createServer: createApprovalFlowsTestServer().create,
  config: { ...testConfig, approvals: { dir: root } },
});

test('review local candidates and reopen submissions on the same application', async ({
  app,
}) => {
  const db = app.container.resolve(databaseManagerToken).connection();
  const id = String(
    (await db
      .repository<{ id: string }>(USER_COLLECTION)
      .findOne({ sort: (s) => s.field('id').asc() }))!.id,
  );
  const extensions = app.container.resolve(approvalExtensionsToken);
  const store = vi.fn(async () => {});
  extensions.beforeImportDirectory = store;
  extensions.inspectImportWarnings = async () => ['binding changed'];
  extensions.referencesOf = async () => ['parent'];
  const write = async (key: string, name: string) => {
    const dir = path.join(root, key);
    await mkdir(dir, { recursive: true });
    const role = { type: 'role', params: { roles: ['root'] } };
    for (const [file, value] of Object.entries({
      'approval.json': { name },
      'model.json': { fields: [{ name: 'title', type: 'string' }] },
      'flow.json': {
        start: { initiators: [role] },
        nodes: [
          { key: 'review', type: 'approve', name: 'Review', assignee: role },
        ],
      },
      'permissions.json': {
        fields: { title: { start: 'req', resubmit: 'edit', review: 'read' } },
      },
    }))
      await writeFile(path.join(dir, file), JSON.stringify(value));
  };
  async function run(name: string, args: string[], nodeEnv = 'development') {
    const command = bindAppCommand(cli.devCommands[name]!, {
      id: 'approvals:' + name,
      rootDir: root,
      loadRuntime: async () =>
        ({ env: {}, scope: { destroy: async () => undefined } }) as never,
      createApp: () =>
        ({
          container: app.container,
          config: app.config,
          nodeEnv,
          registerProviders() {},
          async start() {},
          async shutdown() {},
        }) as never,
    });
    return (await runAppCommand(command, [...args, '--json'])).json();
  }
  await write('leave', 'Leave');
  for (const env of ['production', 'staging', 'test'])
    for (const name of ['import', 'enable', 'disable'])
      expect(
        await run(
          name,
          name === 'import' ? ['--force'] : ['leave', '--force'],
          env,
        ),
      ).toMatchObject({ error: { code: 'NOT_DEVELOPMENT' } });
  expect(await run('import', ['--actor', 'missing', '--force'])).toMatchObject({
    error: { code: 'INVALID_USAGE' },
  });
  expect(await run('enable', ['leave', '1', '--latest'])).toMatchObject({
    error: { code: 'INVALID_USAGE' },
  });
  expect(await run('versions:list', ['../leave'])).toMatchObject({
    error: { code: 'INVALID_USAGE' },
  });
  expect(await run('import', ['--dry-run'])).toMatchObject({
    status: 'success-noop',
  });
  expect(store).not.toHaveBeenCalled();
  expect(await run('import', ['--force'])).toMatchObject({
    result: {
      approvals: [
        { activated: false, warnings: ['binding changed'], versionNo: 1 },
      ],
    },
  });
  expect(store).toHaveBeenCalledWith(path.join(root, 'leave'), null);
  expect(await run('import', ['--force'])).toMatchObject({
    status: 'success-noop',
  });
  expect(await run('list', ['--q', 'leave'])).toMatchObject({
    result: { approvals: [{ key: 'leave', enabled: false }] },
  });
  expect(await run('versions:list', ['leave'])).toMatchObject({
    result: {
      settingsRevision: 0,
      versions: [{ no: 1 }],
      meta: { total: 1, page: 1, pageSize: 20 },
    },
  });
  expect(await run('enable', ['leave'])).toMatchObject({
    error: {
      code: 'FORCE_REQUIRED',
      details: { plan: { dataAccess: [], latestTest: { status: 'notRun' } } },
    },
  });
  expect(await run('enable', ['leave', '--dry-run'])).toMatchObject({
    status: 'success-noop',
    result: { plan: { targetVersion: 1 } },
  });
  expect(
    await run('enable', ['leave', '--revision', '99', '--force']),
  ).toMatchObject({ error: { code: 'DRAFT_CHANGED' } });
  expect(await run('enable', ['leave', '--force'])).toMatchObject({
    result: { version: { state: 'ready' } },
  });
  expect(
    await run('disable', ['leave', '--revision', '99', '--force']),
  ).toMatchObject({ error: { code: 'SETTINGS_CHANGED' } });
  expect(
    await run('disable', ['leave', '--force', '--actor', id]),
  ).toMatchObject({
    result: {
      plan: { referencedBy: ['parent'] },
      settings: { enabled: false, updatedBy: { id } },
    },
  });
  expect(await run('enable', ['leave', '--force'])).toMatchObject({
    result: { settings: { enabled: true, updatedBy: null } },
  });
  expect(
    await db
      .repository(COLLECTIONS.settings)
      .findOne({ filter: { key: 'leave' } }),
  ).toMatchObject({ updatedById: null });
  expect(
    await db
      .repository(COLLECTIONS.versions)
      .findOne({ filter: { key: 'leave' } }),
  ).toMatchObject({ authorId: null });
  await app.container.resolve(approvalEngineToken).start({
    key: 'leave',
    actor: { id },
    requestId: randomUUID(),
    submit: true,
    values: { title: 'Trip' },
  });
  expect(await run('disable', ['leave', '--dry-run'])).toMatchObject({
    result: { plan: { inFlight: 1 } },
  });
  await write('other', 'Other');
  await run('import', ['--force']);
  await write('other', 'Other updated');
  await write('leave', 'Leave updated');
  await run('import', ['--force', '--actor', id]);
  expect(await run('enable', ['leave'])).toMatchObject({
    status: 'success-noop',
    result: { next: expect.stringContaining('enable leave 2') },
  });
  expect(await run('enable', ['other', '--force'])).toMatchObject({
    error: { code: 'INVALID_USAGE', details: { versions: [2, 1] } },
  });
  expect(await run('enable', ['other', '--latest', '--force'])).toMatchObject({
    result: { version: { no: 2, author: { id } } },
  });
}, 60000);
