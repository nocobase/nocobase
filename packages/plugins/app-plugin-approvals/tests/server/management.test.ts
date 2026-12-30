// Community approval management in a running application: read-only flow listing/detail,
// version listing, copy, activate, rollback, enable switch, initiators, and deliveries.
import { cliToken, type CliManifest } from '@nocobase/app-server/router';
import { BUSINESS_KEYS } from '../../shared/access.js';
import { randomUUID } from 'node:crypto';

import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { createAppTest } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { expect, vi } from 'vitest';

import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { z } from 'zod';
import {
  approvalExtensionsToken,
  approvalDefinitionsServiceToken,
  approvalManagementToken,
} from '../../server/tokens.js';
import type { ApprovalDefinitionHooks } from '../../server/spi.js';
import { COLLECTIONS } from '../../shared/names.js';
import { createApprovalFlowsTestServer, testConfig } from '../fixtures/app.js';
import { account, request } from '../helpers/http.js';

// Oracle DDL and requests are slow; the scenario makes many of them.
if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle')
  vi.setConfig({ testTimeout: 300_000 });
else vi.setConfig({ testTimeout: 60_000 });

const test = createAppTest({
  createServer: createApprovalFlowsTestServer().create,
  config: testConfig,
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
async function failure(response: Response, status: number, reason: string) {
  const body = (await response.json()) as { error: Record<string, unknown> };
  expect({ status: response.status, reason: body.error?.['reason'] }).toEqual({
    status,
    reason,
  });
  return body.error;
}

const flows = (actions: string[]) => ({
  resource: { type: 'approvalFlows', id: 'approvalFlows.flows' },
  actions: actions.map((action) => ({ action })),
});

async function role(admin: Session, key: string, grants: unknown[] = []) {
  expect(
    (
      await admin.fetch(
        '/authorization/permissionSets',
        request({ key, title: key, grants }),
      )
    ).status,
  ).toBe(201);
}

async function person(
  admin: Session,
  testApp: Parameters<typeof signIn>[0],
  username: string,
  roleKey: string,
) {
  const user = account(username, roleKey);
  const created = await data<{ id: string }>(
    await admin.fetch('/users', request(user)),
    201,
  );
  return {
    id: String(created.id),
    session: await signIn(testApp, {
      username: user.username,
      password: user.password,
    }),
  };
}

const json = (value: unknown) => JSON.stringify(value, null, 2);

const requestModel = {
  fields: [
    { name: 'reason', type: 'string' },
    { name: 'amount', type: 'integer' },
  ],
};

const purchasePermissions = json({
  fields: {
    reason: { start: 'req', resubmit: 'edit', fin: 'read' },
    amount: { start: 'edit', resubmit: 'edit', fin: 'read' },
  },
});

function buildPackage(
  key: string,
  name: string,
  overrides: Record<string, string> = {},
) {
  return {
    key,
    files: new Map<string, string>(
      Object.entries({
        'approval.json': json({ name }),
        'model.json': json(requestModel),
        'flow.json': json({
          start: {
            initiators: [{ type: 'role', params: { roles: ['staff'] } }],
          },
          nodes: [
            {
              key: 'fin',
              type: 'approve',
              name: 'Finance',
              assignee: { type: 'role', params: { roles: ['finance'] } },
            },
          ],
        }),
        'permissions.json': purchasePermissions,
        ...overrides,
      }),
    ),
  };
}

async function setUp(app: AppPluginApplication, testApp: any) {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  await role(admin, 'staff');
  await role(admin, 'finance');
  await role(admin, 'configurers', [flows(['view', 'configure'])]);
  await role(admin, 'publishers', [flows(['view', 'publish'])]);
  const staff = await person(admin, testApp, 'mgmtstaff', 'staff');
  const finance = await person(admin, testApp, 'mgmtfinance', 'finance');
  const configurer = await person(
    admin,
    testApp,
    'mgmtconfigurer',
    'configurers',
  );
  const publisher = await person(admin, testApp, 'mgmtpublisher', 'publishers');
  const connection = app.container.resolve(databaseManagerToken).connection();
  for (const name of ['purchaseRequests', 'otherRequests'])
    await connection.builder.createCollection(name, (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('reason');
      table.integer('amount');
    });
  return { admin, staff, finance, configurer, publisher };
}

// api.md section 1: optional routes must never shadow an approval imported before installation.
test('approval key "documents" coexists with the list while fixed route segments stay reserved', async ({
  app,
  testApp,
}) => {
  const { admin } = await setUp(app, testApp);
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  expect(
    await definitions.importPackage(buildPackage('delegations', 'Travel')),
  ).toMatchObject({
    status: 'invalid',
    problems: expect.arrayContaining([
      expect.objectContaining({ code: 'KEY_INVALID' }),
    ]),
  });

  // Document routes only take numeric IDs.
  const imported = await definitions.importPackage(
    buildPackage('documents', 'Documents'),
    { activate: true },
  );
  expect(imported).toMatchObject({ status: 'created', activated: true });
  expect(
    await data(await get(admin, '/approvalFlows/documents/overview')),
  ).toMatchObject({ key: 'documents', name: 'Documents' });
  expect(
    await data(await get(admin, '/approvalFlows/documents/versions/1')),
  ).toMatchObject({ no: 1, current: true });
  const url = '/approvalFlows/documents/versions/1';
  const full = await data(await get(admin, url));
  expect(full.filePaths).toEqual(Object.keys(full.files).sort());
  expect(await data(await get(admin, url + '?namesOnly=true'))).toEqual({
    ...full,
    files: {},
  });
  expect(
    await data(await get(admin, url + '?paths=model.json,flow.json')),
  ).toEqual({
    ...full,
    files: {
      'model.json': full.files['model.json'],
      'flow.json': full.files['flow.json'],
    },
  });
  await failure(
    await get(admin, url + '?namesOnly=true&paths=model.json'),
    400,
    'INVALID_INPUT',
  );
  for (const query of [
    'paths=../model.json',
    'paths=missing.json',
    'paths=constructor',
  ])
    await failure(await get(admin, url + '?' + query), 400, 'INVALID_ARGUMENT');
  const versions = await get(admin, '/approvalFlows/documents/versions');
  expect(versions.status).toBe(200);
  expect(
    await data(await get(admin, '/approvalFlows/documents/settings')),
  ).toMatchObject({ enabled: false });
  const list = await get(admin, '/approvalFlows/documents?page=1&pageSize=20');
  expect(list.status).toBe(200);
  expect(await list.json()).toMatchObject({ data: [], meta: { total: 0 } });
});

test('re-enabling a used flow skips built-in validation but checks for missing plugin steps', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const reviewer = await app.container
    .resolve(databaseManagerToken)
    .connection()
    .repository('user')
    .findOne({ filter: { username: DEFAULT_ADMIN_CREDENTIALS.username } });
  const removeDepartment = app.container
    .resolve(userScopeServiceToken)
    .register({
      key: 'department',
      title: 'Department',
      params: z.strictObject({ name: z.string() }),
      resolve: async () => [String(reviewer!.id)],
    });
  const types = app.container.resolve(approvalExtensionsToken).nodeTypes;
  types.set('external', {
    type: 'external',
    schema: { type: 'string' },
    outcomes: ['ok'],
    compile: (value) => value,
    async enter() {
      return { kind: 'wait' };
    },
  });
  for (const key of ['builtin', 'extended']) {
    const nodes = [
      {
        key: 'fin',
        type: 'approve',
        assignee:
          key === 'builtin'
            ? { type: 'department', params: { name: 'Finance' } }
            : { type: 'applicant' },
      },
    ];
    const pkg = buildPackage(key, key, {
      'flow.json': json({
        start: { allUsers: true },
        nodes:
          key === 'builtin'
            ? nodes
            : [{ key: 'verify', type: 'external', config: 'test' }, ...nodes],
      }),
    });
    await app.container
      .resolve(approvalDefinitionsServiceToken)
      .importPackage(pkg, { activate: false });
    const url = '/approvalFlows/' + key;
    const version = await data(
      await admin.fetch(
        url + '/versions/1/enable',
        request({ revision: 0, enableFlow: true }),
      ),
    );
    await data(
      await admin.fetch(
        url + '/documents',
        request({
          versionId: version.id,
          revision: 0,
          values: { reason: 'Trip' },
          submit: true,
          requestId: randomUUID(),
        }),
      ),
      201,
    );
    const settings = (enabled: boolean, revision: number) =>
      admin.fetch(
        url + '/settings',
        request({ enabled, revision }, { method: 'PATCH' }),
      );
    const stopped = await data(await settings(false, 1));
    if (key === 'builtin') {
      removeDepartment();
      expect(await data(await settings(true, stopped.revision))).toMatchObject({
        enabled: true,
      });
    } else {
      types.delete('external');
      await failure(
        await settings(true, stopped.revision),
        400,
        'DEFINITION_INVALID',
      );
    }
  }
});

test('version.copy version.activate version.freeze settings: copy, activate, rollback, enable switch and permission checks', async ({
  app,
  testApp,
}) => {
  const { admin, configurer, publisher, staff, finance } = await setUp(
    app,
    testApp,
  );
  const url = '/approvalFlows/trip';
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  const imported = await definitions.importPackage(
    buildPackage('trip', 'Trip', {
      'flow.json': json({
        start: { allUsers: true },
        nodes: [
          {
            key: 'fin',
            type: 'approve',
            name: 'Finance',
            assignee: { type: 'role', params: { roles: ['finance'] } },
          },
        ],
      }),
    }),
    { activate: false },
  );
  expect(imported).toMatchObject({
    status: 'created',
    versionNo: 1,
    state: 'pendingActivation',
    activated: false,
  });

  const versionOf = async (no: number) =>
    data(await get(admin, `${url}/versions/${no}`));
  const activate = async (no: number, enableFlow?: boolean) =>
    publisher.session.fetch(
      `${url}/versions/${no}/enable`,
      request({
        revision: (await versionOf(no)).revision,
        enableFlow,
      }),
    );

  const initiators = await data<{ id: string }[]>(
    await get(admin, url + '/initiators?from=1'),
  );
  expect(initiators.map((user) => user.id)).toEqual(
    expect.arrayContaining([staff.id, finance.id]),
  );
  await failure(
    await admin.fetch(
      url + '/settings',
      request({ enabled: true, revision: 0 }, { method: 'PATCH' }),
    ),
    400,
    'NO_CURRENT_VERSION',
  );
  expect(await data(await get(admin, `${url}/overview`))).toMatchObject({
    settingsRevision: 0,
    currentVersion: { no: 1, state: 'pendingActivation' },
    enabled: false,
  });

  expect(
    (await configurer.session.fetch(url + '/versions/1/copy', request({})))
      .status,
  ).toBe(404);
  const importedV2 = await definitions.importPackage(
    buildPackage('trip', 'Trip v2', {
      'flow.json': json({
        start: { allUsers: true },
        nodes: [
          {
            key: 'fin',
            type: 'approve',
            name: 'Finance',
            assignee: { type: 'role', params: { roles: ['finance'] } },
          },
        ],
      }),
    }),
    { activate: false },
  );
  expect(importedV2).toMatchObject({
    status: 'created',
    versionNo: 2,
    state: 'pendingActivation',
    activated: false,
  });
  expect(
    (
      await configurer.session.fetch(
        url + '/versions/1/enable',
        request({ revision: 0 }),
      )
    ).status,
  ).toBe(403);
  expect(await data(await activate(2, false))).toMatchObject({
    no: 2,
    current: true,
  });
  expect(await data(await get(admin, url + '/settings'))).toMatchObject({
    enabled: false,
    revision: 0,
  });
  const original = await data(await activate(1));
  const overview = await data(await get(admin, url + '/overview'));
  expect(overview).toMatchObject({
    settingsRevision: 1,
    currentVersion: { revision: 0 },
  });
  await failure(
    await admin.fetch(
      url + '/settings',
      request(
        { enabled: false, revision: overview.currentVersion.revision },
        { method: 'PATCH' },
      ),
    ),
    409,
    'SETTINGS_CHANGED',
  );
  expect(
    (
      await configurer.session.fetch(
        url + '/settings',
        request({ enabled: false, revision: 1 }, { method: 'PATCH' }),
      )
    ).status,
  ).toBe(403);
  expect(await data(await get(admin, url + '/settings'))).toMatchObject({
    enabled: true,
    revision: 1,
  });

  const form = await data(await get(staff.session, url + '/startForm'));
  const submit = (versionId: string, revision: number) =>
    staff.session.fetch(
      url + '/documents',
      request({
        versionId,
        revision,
        values: { reason: 'Trip' },
        submit: true,
        requestId: randomUUID(),
      }),
    );
  expect(form).toMatchObject({ versionId: original.id, revision: 0 });
  const nextVersion = await data(await activate(2, false));
  await failure(
    await admin.fetch(
      url + '/settings',
      request(
        { enabled: false, revision: 1, currentVersionId: original.id },
        { method: 'PATCH' },
      ),
    ),
    409,
    'SETTINGS_CHANGED',
  );
  expect(
    await data(await get(staff.session, url + '/startForm')),
  ).toMatchObject({ versionId: nextVersion.id });
  await failure(
    await staff.session.fetch(
      url + '/previewPath',
      request({ versionId: original.id, revision: 0, values: {} }),
    ),
    409,
    'DOCUMENT_CHANGED',
  );
  await failure(await submit(original.id, 0), 409, 'DOCUMENT_CHANGED');
  await data(await activate(1));
  const preview = await data(
    await staff.session.fetch(
      url + '/previewPath',
      request({ versionId: original.id, revision: 0, values: {} }),
    ),
  );
  expect(preview.map((step: { nodeKey: string }) => step.nodeKey)).toEqual([
    'fin',
  ]);
  const doc = await data(await submit(original.id, 0), 201);
  expect(await data(await get(admin, url + '/versions/1'))).toMatchObject({
    frozen: true,
    firstUsedAt: expect.any(String),
  });
  await failure(
    await admin.fetch(
      url + '/versions/1/env',
      request({ revision: 0, nodes: {} }, { method: 'PATCH' }),
    ),
    409,
    'VERSION_FROZEN',
  );
  await data(await activate(2));
  const tasks = await data(
    await get(finance.session, '/approvalFlows/tasks?box=pending'),
  );
  await data(
    await finance.session.fetch(
      `/approvalFlows/tasks/${tasks[0].task.id}/approve`,
      request({ requestId: randomUUID(), revision: doc.run.revision }),
    ),
  );
  const db = app.container.resolve(databaseManagerToken).connection();
  if (db.dialect === 'postgres' || db.dialect === 'mysql') {
    // Another transaction holds the same read lock as a frozen start. Both operations must finish before it releases.
    const table = (await db.collections.getPhysical('approvalFlows'))!;
    const whileAnotherReader = async (work: () => Promise<Response>) =>
      db.transaction(async (tx) => {
        const client =
          await tx.client<
            ReturnType<
              import('@nocobase/db').DatabaseDriverRuntimeContext['getClient']
            >
          >();
        const row = client(table.tableName).where('key', 'trip').select('id');
        if (table.schema) row.withSchema(table.schema);
        await row.forShare();
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          const response = await Promise.race([
            work(),
            new Promise<never>((_, reject) => {
              timer = setTimeout(
                () => reject(new Error('Submission blocked by another reader')),
                8000,
              );
            }),
          ]);
          expect(response.status).toBe(201);
        } finally {
          clearTimeout(timer);
        }
      });
    const opened = await data(await get(staff.session, url + '/startForm'));
    await whileAnotherReader(() =>
      staff.session.fetch(
        url + '/documents',
        request({
          versionId: opened.versionId,
          revision: opened.revision,
          submit: false,
          values: {},
          requestId: randomUUID(),
        }),
      ),
    );
    await data(await activate(1));
    await whileAnotherReader(() => submit(original.id, 0));
    await data(await activate(2));
  }
  const importedV3 = await definitions.importPackage(
    buildPackage('trip', 'Trip v3', {
      'flow.json': json({
        start: { allUsers: true },
        nodes: [
          {
            key: 'fin',
            type: 'approve',
            name: 'Finance',
            assignee: { type: 'role', params: { roles: ['finance'] } },
          },
        ],
      }),
    }),
    { activate: false },
  );
  expect(importedV3).toMatchObject({ versionNo: 3, activated: false });
  // Turn off V2 after the user opens its start form but before their submission commits.
  const opened = await data(await get(staff.session, url + '/startForm'));
  const versionFor = definitions.versionFor.bind(definitions);
  vi.spyOn(definitions, 'versionFor').mockImplementationOnce(
    async (...args) => {
      const model = await versionFor(...args);
      const stopped = await data(
        await admin.fetch(
          url + '/settings',
          request(
            {
              enabled: false,
              revision: overview.settingsRevision,
              currentVersionId: nextVersion.id,
            },
            { method: 'PATCH' },
          ),
        ),
      );
      expect(stopped.enabled).toBe(false);
      return model;
    },
  );
  await failure(
    await submit(opened.versionId, opened.revision),
    400,
    'APPROVAL_DISABLED',
  );
  const stoppedOverview = {
    settingsRevision: 2,
    enabled: false,
    currentVersion: { no: 2, current: true },
    otherVersions: [
      { no: 3, current: false },
      { no: 1, current: false },
    ],
  };
  expect(await data(await get(admin, `${url}/overview`))).toMatchObject(
    stoppedOverview,
  );
  // Community allows deleting an unreferenced non-current version.
  expect(
    (
      await admin.fetch(
        url + '/versions/3',
        request(undefined, { method: 'DELETE' }),
      )
    ).status,
  ).toBe(204);
  expect(await data(await get(admin, '/approvalFlows'))).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        key: 'trip',
        enabled: false,
        currentVersion: expect.objectContaining({ no: 2 }),
      }),
    ]),
  );
  expect(
    await data(await get(staff.session, '/approvalFlows?startable=true')),
  ).not.toEqual(
    expect.arrayContaining([expect.objectContaining({ key: 'trip' })]),
  );
  await failure(
    await get(staff.session, url + '/startForm'),
    400,
    'APPROVAL_DISABLED',
  );
  await failure(
    await submit(opened.versionId, opened.revision),
    400,
    'APPROVAL_DISABLED',
  );
  await data(await activate(1));
  expect(
    await data(await get(staff.session, url + '/startForm')),
  ).toMatchObject({ versionId: original.id });
});

const definitionActor = {
  id: '1',
  canCode: false,
  canActivate: true,
  source: 'cli',
} as const;

const openPackage = (key: string, assignee: unknown = { type: 'applicant' }) =>
  buildPackage(key, key, {
    'flow.json': json({
      start: { allUsers: true },
      nodes: [{ key: 'fin', type: 'approve', name: 'Finance', assignee }],
    }),
  });

test('definitions without hooks stay read-only online, keep the plain file records and count as not tried', async ({
  app,
}) => {
  const management = app.container.resolve(approvalManagementToken);
  const db = app.container.resolve(databaseManagerToken).connection();
  await app.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage(openPackage('plain'), { activate: false });

  const version = await management.selectedVersion(db, 'plain', 1);
  expect(await management.editorView(version)).toMatchObject({
    editable: false,
  });
  const saved = await management.saveVersion(
    definitionActor,
    version,
    0,
    { ...version.files, 'approval.json': json({ name: 'Renamed' }) },
    version.env,
  );
  expect(saved.fileMeta).toEqual({
    ...version.fileMeta,
    'approval.json': {
      updatedById: '1',
      source: 'cli',
      viaAgent: false,
      at: expect.any(String),
    },
  });
  expect(await management.versionDetail('plain', 1)).toMatchObject({
    latestTest: { runId: null, status: 'notRun', revision: 1 },
  });
  expect(
    await management.activate(definitionActor, 'plain', 1, 1),
  ).toMatchObject({ current: true });
  await management.remove('plain');
  await expect(management.flowRow(db, 'plain')).rejects.toMatchObject({
    code: 'APPROVAL_FLOW_NOT_FOUND',
  });
});

test('definition hooks open the editor and complete the file records once a save is allowed', async ({
  app,
}) => {
  const management = app.container.resolve(approvalManagementToken);
  const db = app.container.resolve(databaseManagerToken).connection();
  const writtenFiles = vi.fn<
    NonNullable<ApprovalDefinitionHooks['writtenFiles']>
  >((change, meta) => ({
    ...meta,
    'approval.json': { ...meta['approval.json'], updatedById: 'hook' },
  }));
  app.container.resolve(approvalExtensionsToken).definitionHooks = {
    editable: true,
    writtenFiles,
  };
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  await definitions.importPackage(openPackage('edited'), { activate: false });
  const version = await management.selectedVersion(db, 'edited', 1);
  expect(await management.editorView(version)).toMatchObject({
    editable: true,
  });

  const files = {
    ...version.files,
    'approval.json': json({ name: 'Renamed' }),
  };
  await expect(
    management.saveVersion(
      definitionActor,
      version,
      0,
      { ...files, 'hooks/start.ts': 'export {};' },
      version.env,
    ),
  ).rejects.toMatchObject({ code: 'CODE_NOT_ALLOWED' });
  expect(writtenFiles).not.toHaveBeenCalled();

  // A failing hook leaves the version as it was.
  writtenFiles.mockImplementationOnce(() => {
    throw new Error('records unavailable');
  });
  await expect(
    management.saveVersion(definitionActor, version, 0, files, version.env),
  ).rejects.toThrow('records unavailable');
  expect(await management.selectedVersion(db, 'edited', 1)).toMatchObject({
    revision: 0,
    files: version.files,
  });

  const saved = await management.saveVersion(
    definitionActor,
    version,
    0,
    files,
    version.env,
  );
  expect(saved.fileMeta).toMatchObject({
    'approval.json': { updatedById: 'hook', source: 'cli' },
  });
  expect(writtenFiles.mock.lastCall).toEqual([
    {
      actor: definitionActor,
      before: version.files,
      files,
      previous: version.fileMeta ?? null,
      paths: ['approval.json'],
      now: expect.any(Date),
    },
    expect.objectContaining({
      'approval.json': expect.objectContaining({ updatedById: '1' }),
    }),
  ]);
  expect(
    management.fileMeta({
      actor: definitionActor,
      before: {},
      files,
      previous: null,
      paths: ['approval.json'],
      now: new Date(),
    }),
  ).toMatchObject({ 'approval.json': { updatedById: 'hook' } });

  // The version in use must stay executable: the check comes before the hook.
  await management.activate(definitionActor, 'edited', 1, 1);
  writtenFiles.mockClear();
  await expect(
    management.saveVersion(
      definitionActor,
      await management.selectedVersion(db, 'edited', 1),
      1,
      { ...files, 'flow.json': '{' },
      version.env,
    ),
  ).rejects.toMatchObject({ code: 'DEFINITION_INVALID' });
  expect(writtenFiles).not.toHaveBeenCalled();
});

test('definition hooks review a version before it is activated and hear about it after the commit', async ({
  app,
}) => {
  const management = app.container.resolve(approvalManagementToken);
  const db = app.container.resolve(databaseManagerToken).connection();
  const current = async () =>
    (await management.flowRow(db, 'tried')).currentVersionId ?? null;
  const review = vi.fn<NonNullable<ApprovalDefinitionHooks['review']>>(
    async (_db, version) => ({
      runId: '7',
      status: 'finished',
      revision: version.revision,
      passed: 2,
      failed: 0,
      incomplete: false,
    }),
  );
  let committed: Promise<unknown> | undefined;
  const activated = vi.fn<NonNullable<ApprovalDefinitionHooks['activated']>>(
    () => {
      committed = current();
    },
  );
  app.container.resolve(approvalExtensionsToken).definitionHooks = {
    review,
    activated,
  };
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  await definitions.importPackage(openPackage('tried', { type: 'env' }), {
    activate: false,
  });

  expect(await management.versionDetail('tried', 1)).toMatchObject({
    latestTest: { runId: '7', status: 'finished', passed: 2 },
  });
  review.mockClear();

  // Nobody is assigned, so the executable check refuses the version before the review.
  await expect(
    management.activate(definitionActor, 'tried', 1, 0),
  ).rejects.toMatchObject({ code: 'ENV_MISSING' });
  expect(review).not.toHaveBeenCalled();

  await definitions.importPackage(openPackage('tried'), { activate: false });
  const before = await current();
  // The review the actor confirmed is no longer the latest one: nothing is written.
  await expect(
    management.activate(definitionActor, 'tried', 2, 0, true, 'outdated'),
  ).rejects.toMatchObject({ code: 'DRAFT_CHANGED' });
  expect(review).toHaveBeenCalledOnce();
  expect(activated).not.toHaveBeenCalled();
  expect(await current()).toEqual(before);

  const version = await management.selectedVersion(db, 'tried', 2);
  expect(String(before)).not.toBe(String(version.id));
  await management.activate(definitionActor, 'tried', 2, 0);
  expect(activated).toHaveBeenCalledExactlyOnceWith(
    'tried',
    version.files,
    version.id,
  );
  expect(String(await committed)).toBe(String(version.id));

  // Without a result the version counts as not tried.
  review.mockResolvedValueOnce(undefined);
  expect(await management.versionDetail('tried', 2)).toMatchObject({
    latestTest: { runId: null, status: 'notRun' },
  });
});

test('definition hooks remove extension data inside the deletion of an approval', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const management = app.container.resolve(approvalManagementToken);
  const db = app.container.resolve(databaseManagerToken).connection();
  const drafts = { filter: { approvalKey: 'gone', status: 'draft' } };
  const removing = vi.fn<NonNullable<ApprovalDefinitionHooks['removing']>>(
    async (tx, key) => {
      expect(key).toBe('gone');
      expect(await tx.repository(COLLECTIONS.documents).count(drafts)).toBe(0);
      expect(
        await tx.repository(COLLECTIONS.versions).count({ filter: { key } }),
      ).toBe(1);
    },
  );
  app.container.resolve(approvalExtensionsToken).definitionHooks = { removing };
  await app.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage(openPackage('gone'), { activate: true });
  const version = await management.activate(definitionActor, 'gone', 1, 0);
  const create = (submit: boolean) =>
    admin.fetch(
      '/approvalFlows/gone/documents',
      request({
        versionId: version.id,
        revision: 0,
        values: { reason: 'Trip' },
        submit,
        requestId: randomUUID(),
      }),
    );
  await data(await create(false), 201);

  removing.mockImplementationOnce(async (tx, key) => {
    await tx.repository(COLLECTIONS.versions).deleteMany({ filter: { key } });
    throw new Error('cleanup failed');
  });
  await expect(management.remove('gone')).rejects.toThrow('cleanup failed');
  expect(await db.repository(COLLECTIONS.documents).count(drafts)).toBe(1);
  expect(await management.version('gone', 1)).toMatchObject({ no: 1 });

  removing.mockClear();
  await management.remove('gone');
  expect(removing).toHaveBeenCalledOnce();
  await expect(management.flowRow(db, 'gone')).rejects.toMatchObject({
    code: 'APPROVAL_FLOW_NOT_FOUND',
  });

  // A submitted request refuses the deletion before any cleanup runs.
  removing.mockClear();
  await app.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage(openPackage('gone'), { activate: false });
  const again = await management.activate(definitionActor, 'gone', 1, 0);
  await data(
    await admin.fetch(
      '/approvalFlows/gone/documents',
      request({
        versionId: again.id,
        revision: 0,
        values: { reason: 'Trip' },
        submit: true,
        requestId: randomUUID(),
      }),
    ),
    201,
  );
  await expect(management.remove('gone')).rejects.toMatchObject({
    code: 'HAS_DOCUMENTS',
  });
  expect(removing).not.toHaveBeenCalled();
});

test('deliveries route enforces authentication and flows/view permission', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  await role(admin, 'hook-staff');
  const staff = await person(admin, testApp, 'hookstaff', 'hook-staff');
  const deliveries = '/approvalFlows/hidden/deliveries';
  expect((await testApp.request(deliveries)).status).toBe(401);
  await failure(await get(staff.session, deliveries), 403, 'PERMISSION_DENIED');
});

test('an agent works with approvals by the actions it was given and its person holds', async ({
  app,
  testApp,
}) => {
  const { admin, publisher, staff } = await setUp(app, testApp);
  await role(admin, 'deleters', [flows(['view', 'delete'])]);
  const deleter = await person(admin, testApp, 'mgmtdeleter', 'deleters');
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  for (const key of ['purchase', 'travel'])
    await definitions.importPackage(buildPackage(key, key));

  // The credential the agents plugin issues: `actions()` answers what the agent was given that its person holds.
  const holdings = new Map([
    [publisher.id, ['approvalFlows.flows/view', 'approvalFlows.flows/publish']],
    [deleter.id, ['approvalFlows.flows/view', 'approvalFlows.flows/delete']],
    [staff.id, []],
  ]);
  const release = app.container
    .resolve(authenticationToken)
    .addCredentialResolver(async (headers) => {
      const userId = headers.get('x-test-agent-for');
      if (!userId) return undefined;
      const given = headers.get('x-test-agent-actions');
      return {
        type: headers.get('x-test-agent-type') ?? 'run',
        id: 'run-1',
        userId,
        scheme: 'runToken',
        ...(given === null
          ? {}
          : {
              actions: async () =>
                new Set(
                  given
                    .split(',')
                    .filter((key) => holdings.get(userId)?.includes(key)),
                ),
            }),
      };
    });
  const agent = (
    userId: string,
    given: readonly string[] | undefined,
    path: string,
    method = 'GET',
    body?: unknown,
    type = 'run',
  ) =>
    testApp.request(path, {
      ...request(body, { method }),
      headers: {
        ...request(body).headers,
        'x-test-agent-for': userId,
        'x-test-agent-type': type,
        ...(given ? { 'x-test-agent-actions': given.join(',') } : {}),
      },
    });
  const view = 'approvalFlows.flows/view';
  const remove = 'approvalFlows.flows/delete';
  const manage = 'approvalFlows.flows/manage';
  try {
    expect(
      (await agent(publisher.id, [view], '/approvalFlows/tasks?box=pending'))
        .status,
    ).toBe(403);
    const uncheck = app.container
      .resolve(authenticationToken)
      .addScopedCredentialCheck(() => true);
    try {
      await failure(
        await get(admin, '/approvalFlows/tasks?box=pending'),
        403,
        'SCOPED_KEY_FORBIDDEN',
      );
    } finally {
      uncheck();
    }
    // Reading alone, which is what an agent that follows its person keeps of these, never deletes.
    expect(
      (await agent(deleter.id, [view], '/approvalFlows/purchase/overview'))
        .status,
    ).toBe(200);
    await failure(
      await agent(deleter.id, [view], '/approvalFlows/purchase', 'DELETE'),
      403,
      'PERMISSION_DENIED',
    );
    // The agent was given the action and its person does not hold it.
    for (const person of [publisher.id, staff.id])
      await failure(
        await agent(
          person,
          [view, remove],
          '/approvalFlows/purchase',
          'DELETE',
        ),
        403,
        'PERMISSION_DENIED',
      );
    // A credential that does not say what it was given has nothing.
    await failure(
      await agent(deleter.id, undefined, '/approvalFlows/purchase/overview'),
      403,
      'PERMISSION_DENIED',
    );
    // Nobody gives an agent what a person does in their own name, nor lets it reach that through a listing.
    await failure(
      await agent(staff.id, [view], '/approvalFlows?startable=true'),
      403,
      'PERMISSION_DENIED',
    );
    expect(
      (await agent(deleter.id, [view, remove], '/approvalFlows/tasks')).status,
    ).toBe(403);

    // Both hold it.
    expect(
      (
        await agent(
          deleter.id,
          [view, remove],
          '/approvalFlows/purchase',
          'DELETE',
        )
      ).status,
    ).toBe(204);
    for (const [method, path] of [
      ['POST', '/approvalFlows/travel/versions/1/enable'],
      ['PATCH', '/approvalFlows/travel/settings'],
    ] as const) {
      for (const type of ['run', 'online-agent'])
        await failure(
          await agent(publisher.id, [view, manage], path, method, {}, type),
          403,
          'PERMISSION_DENIED',
        );
      const accepted = await agent(
        publisher.id,
        [view, 'approvalFlows.flows/publish'],
        path,
        method,
        {},
      );
      expect(accepted.status).toBe(400);
    }
  } finally {
    release();
  }
});

test('the remote manifest offers confirmed publishing commands with publish permission', async ({
  app,
  testApp,
}) => {
  const cli = app.container.resolve(cliToken);
  const releaseScheme = cli.addIdentityScheme('runToken', 'run');
  const releaseCaller = cli.addCaller((c) => ({
    kind: c.req.header('x-test-run') ? 'run' : 'person',
    userId: '1',
    displayName: 'Publisher',
    actions: new Set(BUSINESS_KEYS.map(({ key }) => key)),
  }));
  try {
    for (const run of [false, true]) {
      const manifest = await data<CliManifest>(
        await testApp.request('/cli/manifest', {
          headers: run ? { 'x-test-run': '1' } : {},
        }),
      );
      const ids = manifest.commands
        .map(({ id }) => id)
        .filter((id) => id.startsWith('approvals:'));
      expect(ids.includes('approvals:tasks:list')).toBe(!run);
      for (const id of [
        'functions:list',
        'roles:list',
        'list',
        'get',
        'versions:list',
        'versions:get',
        'versions:env:set',
        'versions:enable',
        'settings:update',
        'people:list',
        'documents:list',
        'documents:get',
      ]) {
        const cmd = manifest.commands.find(
          (command) => command.id === 'approvals:' + id,
        );
        expect(cmd?.examples?.[0]).toMatch(/^approvals /);
      }
      for (const id of [
        'approvals:versions:enable',
        'approvals:settings:update',
      ]) {
        expect(ids).toContain(id);
        expect(
          manifest.commands.find((command) => command.id === id)?.confirm,
        ).toBeTruthy();
      }
    }
  } finally {
    releaseCaller();
    releaseScheme();
  }
});

test('management and designer queries stay constant as flows and roles grow', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const db = app.container.resolve(databaseManagerToken).connection();
  const client = await db.client<{
    on(event: string, cb: () => void): void;
    off(event: string, cb: () => void): void;
  }>();
  const management = app.container.resolve(approvalManagementToken);
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  const totals: number[][] = [];
  for (let i = 1; i <= 8; i++) {
    await role(admin, 'role' + i);
    await definitions.importPackage(openPackage('sample' + i), {
      activate: false,
    });
    if (i !== 1 && i !== 8) continue;
    const options = await management.designerOptions();
    const compact = await management.designerOptions(false, undefined, false);
    for (const key of [
      'noticeTemplates',
      'noticeExtensions',
      'noticeChannelDisplays',
      'noticeDocumentUrl',
    ]) {
      expect(options).toHaveProperty(key);
      expect(compact).not.toHaveProperty(key);
    }
    await management.list('en-US');
    let n = 0;
    const count = () => {
      n++;
    };
    client.on('query', count);
    try {
      const { roles } = await management.designerOptions();
      expect(roles.some((r) => r.key === 'role' + i)).toBe(true);
      const designer = n;
      n = 0;
      const list = await management.list('en-US');
      expect(list).toHaveLength(i);
      totals.push([designer, n]);
    } finally {
      client.off('query', count);
    }
  }
  expect(totals[1]).toEqual(totals[0]);
});
