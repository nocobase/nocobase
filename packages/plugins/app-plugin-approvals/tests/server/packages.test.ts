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
import { afterAll, afterEach, expect, vi } from 'vitest';

import * as sandbox from '../../server/code/sandbox.js';
import { checkApprovalPackageFully } from '../../server/code/check.js';
import { compiledHooks } from '../../server/code/hooks.js';
import { packageHash } from '../../server/definitions/manifest.js';
import { writeZip } from '../../server/definitions/zip.js';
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
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root);
});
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

  writeApproval(KEY, {
    ...files,
    'model.json': {
      fields: [
        ...files['model.json'].fields,
        {
          name: 'supplier',
          type: 'belongsTo',
          target: 'suppliers',
          targetKey: 'id',
        },
      ],
    },
  });
  expect(
    await packages.importDirectory({ keys: [KEY], startup: true }),
  ).toMatchObject([{ status: 'invalid' }]);
  expect(await (await get(admin, '/approvalFlows')).json()).toMatchObject({
    meta: {
      importFailures: [
        { key: KEY, reason: expect.stringContaining('MODEL_INVALID') },
      ],
    },
    data: [{ key: KEY, enabled: true, currentVersion: { no: 1 } }],
  });
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  const retry = async () =>
    definitions.importPackage(
      await directory.readApprovalPackage(path.join(root, KEY)),
      { source: 'import', origin: { cli: 'import' } },
    );
  expect((await retry()).status).toBe('invalid');
  expect(await packages.importFailures()).toHaveLength(1);
  writeApproval(KEY, files);
  expect((await retry()).status).toBe('skipped');
  expect(await packages.importFailures()).toEqual([]);
  // import.skip: the same content again, the environment file included, makes nothing.
  expect(
    await packages.importDirectory({ keys: [KEY], startup: true }),
  ).toMatchObject([{ key: 'travel', status: 'skipped' }]);
  expect(await packages.importFailures()).toEqual([]);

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

test('management clears only resolved failures after CLI and ZIP imports', async ({
  app,
  testApp,
}) => {
  const { admin } = await setUp(app, testApp, 'retryRequests');
  const packages = app.container.resolve(approvalPackagesToken);
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  const keys = ['purchase', 'travel'];
  const files = {
    'approval.json': { name: 'Request' },
    'model.json': { fields: [{ name: 'amount', type: 'integer' }] },
    'flow.json': {
      start: { allUsers: true },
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
  };
  const failures = async () =>
    (await (await get(admin, '/approvalFlows')).json()).meta.importFailures ??
    [];
  const read = (key: string) =>
    directory.readApprovalPackage(path.join(root, key));
  for (const key of keys)
    writeApproval(key, {
      ...files,
      'env.json': {
        nodes: {
          fin: { assignee: [{ type: 'role', params: { roles: ['missing'] } }] },
        },
      },
      'model.json': {
        fields: [
          ...files['model.json'].fields,
          {
            name: 'supplier',
            type: 'belongsTo',
            target: 'suppliers',
            targetKey: 'id',
          },
        ],
      },
    });
  const results = await packages.importDirectory({ keys, startup: true });
  expect(results[0]?.problems).toContainEqual(
    expect.objectContaining({ code: 'REFERENCE_NOT_FOUND' }),
  );
  expect(await failures()).toEqual(
    keys.map((key) => ({ key, reason: expect.stringContaining('suppliers') })),
  );
  const cli = async () =>
    definitions.importPackage(await read('purchase'), {
      source: 'import',
      origin: { cli: 'import' },
    });
  expect((await cli()).status).toBe('invalid');
  expect(await failures()).toHaveLength(2);
  for (const key of keys) writeApproval(key, files);
  expect((await cli()).status).toBe('created');
  expect(await failures()).toEqual([
    { key: 'travel', reason: expect.stringContaining('suppliers') },
  ]);
  const archive = writeZip(
    [...(await read('travel')).files].map(([file, text]) => ({
      name: 'travel/' + file,
      data: Buffer.from(text),
    })),
  );
  expect(await packages.importArchive(archive)).toMatchObject([
    { status: 'created' },
  ]);
  expect(await failures()).toEqual([]);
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

test('startup trusts only matching builds, retains environment checks and retries fresh sandboxes', async ({
  app,
  testApp,
}) => {
  const { admin } = await setUp(app, testApp, 'probeRequests');
  const key = 'probe-order';
  const packages = app.container.resolve(approvalPackagesToken);
  const run = () => packages.importDirectory({ keys: [key], startup: true });
  const manifest = path.join(root, 'manifest.json');
  const files = {
    'approval.json': { name: 'Purchase' },
    'flow.json': {
      start: { allUsers: true },
      nodes: [
        {
          key: 'fin',
          name: 'Finance',
          type: 'approve',
          assignee: { type: 'role', params: { roles: ['finance'] } },
        },
      ],
    },
    'model.json': { fields: [{ name: 'amount', type: 'integer' }] },
    'permissions.json': {
      fields: { amount: { start: 'req', resubmit: 'edit', fin: 'read' } },
    },
    'hooks/beforeStart.ts': `import {defineHook} from '@nocobase/app-plugin-approvals/hooks';
 import type {Values} from '../approval-env';
 export default defineHook<Values,'beforeStart'>({id:'probe',title:'Probe',description:'Check purchase',kind:'custom',run(){return {set:{}};}});`,
  };
  writeApproval(key, files);
  const pkg = await directory.readApprovalPackage(path.join(root, key));
  const load = vi.spyOn(sandbox, 'evaluateInSandbox');
  const probe = vi.spyOn(sandbox, 'executeHook');
  const timeout = new sandbox.SandboxError(
    'timeout',
    'Load CPU timeout after 51 ms',
  );
  try {
    rmSync(manifest, { force: true });
    load.mockRejectedValueOnce(timeout).mockRejectedValueOnce(timeout);
    expect(await run()).toMatchObject([
      {
        status: 'invalid',
        problems: expect.arrayContaining([
          expect.objectContaining({ code: 'HOOKS_LOAD_TIMEOUT' }),
        ]),
      },
    ]);
    expect(load).toHaveBeenCalledTimes(2);
    expect(await (await get(admin, '/approvalFlows')).json()).toMatchObject({
      meta: {
        importFailures: [{ key, reason: expect.stringContaining('51 ms') }],
      },
      data: [],
    });
    load.mockRejectedValueOnce(timeout);
    probe.mockRejectedValueOnce(
      new sandbox.SandboxError('timeout', 'Wall time timeout after 3200 ms'),
    );
    expect(await run()).toMatchObject([{ status: 'created' }]);
    expect(load).toHaveBeenCalledTimes(4);
    expect(probe.mock.calls.length).toBeGreaterThan(1);
    expect(await packages.importFailures()).toEqual([]);
    const build = async () => {
      const built = await directory.readApprovalPackage(path.join(root, key));
      expect(
        (await checkApprovalPackageFully(built)).filter(
          (p) => p.level === 'error',
        ),
      ).toEqual([]);
      return {
        key,
        hash: packageHash(built),
        compiledHooks: compiledHooks(built.files),
      };
    };
    const entry = await build();
    expect(entry.compiledHooks).toBeTruthy();
    const publish = (item: unknown) =>
      writeFileSync(manifest, json({ approvals: [item] }));
    publish(entry);
    probe
      .mockClear()
      .mockRejectedValue(
        new sandbox.SandboxError('timeout', 'Wall time timeout after 3200 ms'),
      );
    load.mockClear().mockRejectedValueOnce(timeout);
    expect(await run()).toMatchObject([{ status: 'skipped' }]);
    expect(load).toHaveBeenCalledTimes(2);
    expect(probe).not.toHaveBeenCalled();
    publish({ key, hash: packageHash(pkg) });
    expect(await run()).toMatchObject([
      {
        status: 'invalid',
        problems: expect.arrayContaining([
          expect.objectContaining({
            code: 'HOOKS_EMPTY_RUN_TIMEOUT',
            message: expect.stringContaining('3200 ms'),
          }),
        ]),
      },
    ]);
    // Same hook source, but a different generated Values type requires probing again.
    writeApproval(key, {
      ...files,
      'model.json': { fields: [{ name: 'amount', type: 'string' }] },
    });
    publish({
      ...entry,
      hash: packageHash(
        await directory.readApprovalPackage(path.join(root, key)),
      ),
    });
    probe.mockClear();
    expect(await run()).toMatchObject([{ status: 'invalid' }]);
    expect(probe).toHaveBeenCalled();
    probe.mockReset();
    // A changed definition can land despite a probe stall, but activation must still probe.
    writeApproval(key, {
      ...files,
      'approval.json': { name: 'Updated purchase' },
    });
    publish(await build());
    probe
      .mockClear()
      .mockRejectedValue(
        new sandbox.SandboxError('timeout', 'Wall time timeout after 3200 ms'),
      );
    const [candidate] = await run();
    expect(candidate).toMatchObject({ status: 'created', versionNo: 2 });
    expect(probe).not.toHaveBeenCalled();
    const definitions = app.container.resolve(approvalDefinitionsServiceToken);
    await expect(
      definitions.activate(key, candidate!.versionId!),
    ).rejects.toMatchObject({ code: 'DEFINITION_INVALID' });
    expect(probe).toHaveBeenCalled();
    // Simulate definitions that passed their build but fail when checked on this host.
    for (const body of [
      'throw new Error("broken");',
      'while(true){}',
      'await new Promise<void>(()=>{});',
    ]) {
      writeApproval(key, {
        ...files,
        'hooks/beforeStart.ts': files['hooks/beforeStart.ts'].replace(
          'run(){return {set:{}};}',
          `async run(){${body}}`,
        ),
      });
      probe.mockResolvedValue({ failures: [] });
      publish(await build());
      probe.mockReset();
      const [imported] = await run();
      expect(imported?.status).toBe('created');
      expect(probe).not.toHaveBeenCalled();
      await expect(
        definitions.activate(key, imported!.versionId!),
      ).rejects.toMatchObject({ code: 'DEFINITION_INVALID' });
      expect(probe).toHaveBeenCalled();
    }
    probe.mockReset();
    writeApproval(key, {
      ...files,
      'flow.json': {
        ...files['flow.json'],
        start: {
          initiators: [{ type: 'role', params: { roles: ['missing-role'] } }],
        },
      },

      'model.json': {
        fields: [
          { name: 'amount', type: 'integer' },
          {
            name: 'supplier',
            type: 'belongsTo',
            target: 'suppliers',
            targetKey: 'id',
          },
        ],
      },
    });
    publish(await build());
    probe.mockClear();
    expect(await run()).toMatchObject([
      {
        status: 'invalid',
        problems: expect.arrayContaining([
          expect.objectContaining({
            message: expect.stringContaining('suppliers'),
          }),
          expect.objectContaining({
            code: 'ROLE_UNKNOWN',
          }),
        ]),
      },
    ]);
    expect(probe).not.toHaveBeenCalled();
  } finally {
    load.mockRestore();
    probe.mockRestore();
    rmSync(manifest, { force: true });
    rmSync(path.join(root, key), { recursive: true, force: true });
  }
});
