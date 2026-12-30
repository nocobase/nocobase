// Importing the approvals directory on startup in a running application.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { createAppTest } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { afterAll, expect, vi } from 'vitest';

import * as directory from '../../server/definitions/directory.js';
import { contentHash } from '../../server/definitions/env.js';
import {
  approvalDefinitionsServiceToken,
  approvalPackagesToken,
  approvalExtensionsToken,
} from '../../server/tokens.js';
import { createApprovalFlowsTestServer, testConfig } from '../fixtures/app.js';
import { account, request } from '../helpers/http.js';

if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle')
  vi.setConfig({ testTimeout: 300_000 });
else vi.setConfig({ testTimeout: 60_000 });

const root = mkdtempSync(path.join(tmpdir(), 'approval-packages-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const test = createAppTest({
  createServer: createApprovalFlowsTestServer().create,
  config: {
    ...testConfig,
    approvals: { dir: root },
  },
  scope: 'test',
});

type Session = Awaited<ReturnType<typeof signIn>>;

const get = (session: Session, path: string) =>
  session.fetch(path, { headers: { 'Accept-Language': 'en-US' } });
async function data<T = any>(response: Response, status = 200): Promise<T> {
  const body = (await response.json()) as { data: T; error?: unknown };
  expect({ status: response.status, body }).toMatchObject({ status });
  return body.data;
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Writes approval `key` into the approvals directory, replacing what was there. */
function writeApproval(key: string, files: Record<string, unknown>): void {
  const dir = path.join(root, key);
  rmSync(dir, { recursive: true, force: true });
  for (const [file, value] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(
      path.join(dir, file),
      typeof value === 'string' ? value : json(value),
    );
  }
}

async function setUp(app: AppPluginApplication, testApp: any, name: string) {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  for (const key of ['staff', 'finance'])
    expect(
      (
        await admin.fetch(
          '/authorization/permissionSets',
          request({ key, title: key, grants: [] }),
        )
      ).status,
    ).toBe(201);
  const people: Record<string, string> = {};
  for (const username of ['pkgfirst', 'pkgsecond']) {
    const created = await data<{ id: string }>(
      await admin.fetch('/users', request(account(username, 'finance'))),
      201,
    );
    people[username] = String(created.id);
  }
  await app.container
    .resolve(databaseManagerToken)
    .connection()
    .builder.createCollection(name, (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('reason');
      table.integer('amount');
    });
  return { admin, people };
}

test('import.skip import.auto env.import.file: the directory is imported once on startup and keeps environment people across updates', async ({
  app,
  testApp,
}) => {
  const KEY = 'travel';
  const { admin, people } = await setUp(app, testApp, 'travelRequests');
  writeFileSync(
    path.join(root, 'manifest.json'),
    json({ commit: 'abc1234', builtAt: '2026-11-28T08:00:00.000Z' }),
  );
  const flow = (name: string) => ({
    start: { initiators: [{ type: 'role', params: { roles: ['staff'] } }] },
    nodes: [{ key: 'fin', type: 'approve', name, assignee: { type: 'env' } }],
  });
  const files = {
    'approval.json': { name: 'Travel' },
    'model.json': {
      fields: [
        { name: 'reason', type: 'string' },
        { name: 'amount', type: 'integer' },
      ],
    },
    'flow.json': flow('Finance'),
    'permissions.json': {
      fields: { reason: { start: 'req', resubmit: 'edit', fin: 'read' } },
    },
    'locales/en-US.json': { 'node.fin': 'Finance' },
    'env.json': { nodes: { fin: { users: ['pkgfirst', 'nobody'] } } },
  };
  writeApproval('travel', files);

  const packages = app.container.resolve(approvalPackagesToken);
  const prepare = vi.fn(async () => {});
  app.container.resolve(approvalExtensionsToken).beforeImportDirectory =
    prepare;
  const [created] = await packages.importDirectory({
    keys: [KEY],
    startup: true,
  });
  expect(prepare).toHaveBeenCalledWith(path.join(root, KEY), null);
  await packages.importDirectory({
    keys: [KEY],
    authorId: people['pkgfirst']!,
  });
  expect(prepare).toHaveBeenLastCalledWith(
    path.join(root, KEY),
    people['pkgfirst'],
  );
  // import.auto: a new approval's first version is current, but waits for an administrator to open it.
  expect(created).toMatchObject({
    key: 'travel',
    status: 'created',
    versionNo: 1,
    state: 'pendingActivation',
    activated: false,
    unknownUsers: [{ node: 'fin', username: 'nobody' }],
    missingEnv: [],
  });
  const v1 = await data(await get(admin, '/approvalFlows/travel/versions/1'));
  expect(v1).toMatchObject({
    source: 'import',
    current: true,
    origin: { commit: 'abc1234', builtAt: '2026-11-28T08:00:00.000Z' },
    env: { nodes: { fin: { users: [{ id: people['pkgfirst'] }] } } },
  });
  expect(
    await data(await get(admin, '/approvalFlows/travel/overview')),
  ).toMatchObject({ enabled: false });
  const activate = async (no: number) =>
    data(
      await admin.fetch(
        `/approvalFlows/travel/versions/${no}/enable`,
        request({
          revision: (
            await data(await get(admin, `/approvalFlows/travel/versions/${no}`))
          ).revision,
        }),
      ),
    );
  await activate(1);
  expect(
    await data(await get(admin, '/approvalFlows/travel/overview')),
  ).toMatchObject({ enabled: true, currentVersion: { no: 1, state: 'ready' } });

  // import.skip: the same content again, the environment file included, makes nothing.
  expect(
    await packages.importDirectory({ keys: [KEY], startup: true }),
  ).toMatchObject([{ key: 'travel', status: 'skipped' }]);

  // env.import.file: a new deployment names someone else; the people set here are kept.
  writeApproval('travel', {
    ...files,
    'flow.json': flow('Finance desk'),
    'env.json': { nodes: { fin: { users: ['pkgsecond'] } } },
  });
  expect(
    await packages.importDirectory({ keys: [KEY], startup: true }),
  ).toMatchObject([
    {
      key: 'travel',
      status: 'created',
      versionNo: 2,
      state: 'pendingActivation',
      activated: false,
    },
  ]);
  expect(
    await packages.importDirectory({ keys: [KEY], startup: true }),
  ).toMatchObject([{ key: 'travel', status: 'skipped' }]);
  // The delivery waits as a candidate beside the current version until an administrator uses it.
  expect(
    await data(await get(admin, '/approvalFlows/travel/versions/2')),
  ).toMatchObject({
    current: false,
    env: { nodes: { fin: { users: [{ id: people['pkgfirst'] }] } } },
  });
  await activate(2);
  expect(
    await data(await get(admin, '/approvalFlows/travel/versions/2')),
  ).toMatchObject({ current: true });
});

test('startup continues after read and import failures, while explicit imports reject', async ({
  app,
  testApp,
}) => {
  await setUp(app, testApp, 'startupRequests');
  const keys = ['broken-read', 'failed-import', 'valid-package'];
  for (const key of keys)
    writeApproval(key, {
      'approval.json': { name: 'Request' },
      'model.json': { fields: [{ name: 'amount', type: 'integer' }] },
      'flow.json': {
        start: { initiators: [{ type: 'role', params: { roles: ['staff'] } }] },
        nodes: [
          {
            key: 'fin',
            name: 'Finance',
            type: 'approve',
            assignee: { type: 'role', params: { roles: ['finance'] } },
          },
        ],
      },
      'permissions.json': {
        fields: { amount: { start: 'req', resubmit: 'edit', fin: 'read' } },
      },
    });
  const packages = app.container.resolve(approvalPackagesToken);
  const good = await directory.readApprovalPackage(
    path.join(root, 'valid-package'),
  );
  const hash = contentHash(Object.fromEntries(good.files));
  writeFileSync(
    path.join(root, 'manifest.json'),
    json({
      approvals: [
        ...keys.map((key) => ({ key, hash })),
        { key: 'missing-package', hash },
      ],
    }),
  );
  const readError = new Error('Cannot read flow.json');
  const importError = new Error('Cannot import approval');
  // Inject an I/O failure even on CI workers that can read files with mode 000.
  const read = directory.readApprovalPackage;
  const reader = vi
    .spyOn(directory, 'readApprovalPackage')
    .mockImplementation(async (dir) => {
      if (path.basename(dir) === 'broken-read') throw readError;
      return read(dir);
    });
  const importer = vi
    .spyOn(
      app.container.resolve(approvalDefinitionsServiceToken),
      'importPackage',
    )
    .mockRejectedValueOnce(importError);
  try {
    const onError = vi.fn();
    await expect(
      packages.importDirectory({ keys, startup: true, onError }),
    ).resolves.toMatchObject([
      { key: 'valid-package', status: 'created', versionNo: 1 },
    ]);
    expect(onError.mock.calls).toEqual([
      ['broken-read', readError],
      ['failed-import', importError],
    ]);
    await expect(packages.importDirectory({ keys })).rejects.toBe(readError);
    reader.mockRestore();
    writeFileSync(path.join(root, 'failed-import', 'note.md'), 'unexpected');
    const issues = vi.fn();
    await expect(
      packages.importDirectory({
        keys: [...keys, 'missing-package'],
        startup: true,
        onError: issues,
      }),
    ).resolves.toMatchObject([
      { key: 'broken-read', status: 'created' },
      { key: 'valid-package', status: 'skipped', skipReason: 'sameAsCurrent' },
    ]);
    expect(issues.mock.calls).toMatchObject([
      ['failed-import', { message: expect.stringContaining('hash') }],
      ['missing-package', { message: expect.stringContaining('missing') }],
    ]);
  } finally {
    rmSync(path.join(root, 'manifest.json'), { force: true });
    reader.mockRestore();
    importer.mockRestore();
    for (const key of keys)
      rmSync(path.join(root, key), { recursive: true, force: true });
  }
});
