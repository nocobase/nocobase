import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { createAppTest } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { expect, vi } from 'vitest';

import { SetEnv } from '../../cli/inspect.ts';
import { approvalDefinitionsServiceToken } from '../../server/tokens.js';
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

test('env.edit env.readonly: copy a frozen version and reassign a candidate; only new submissions use the replacement', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  expect(
    (
      await admin.fetch(
        '/authorization/permissionSets',
        request({
          key: 'staff',
          title: 'staff',
          grants: [
            {
              resource: { type: 'approvalFlows', id: 'approvalFlows.flows' },
              actions: ['view', 'configure', 'manage'].map((action) => ({
                action,
              })),
            },
          ],
        }),
      )
    ).status,
  ).toBe(201);
  const people: Record<string, { id: string; session: Session }> = {};
  for (const username of ['envstaff', 'envfirst', 'envsecond']) {
    const user = account(username, 'staff');
    const created = await data<{ id: string }>(
      await admin.fetch('/users', request(user)),
      201,
    );
    people[username] = {
      id: String(created.id),
      session: await signIn(testApp, {
        username,
        password: user.password,
      }),
    };
  }
  const { envstaff, envfirst, envsecond } = people as Record<
    string,
    { id: string; session: Session }
  >;

  const connection = app.container.resolve(databaseManagerToken).connection();
  await connection.builder.createCollection('envRequests', (table) => {
    table.bigInt('id').primary().autoIncrement().notNull();
    table.string('reason');
  });
  const files = new Map(
    Object.entries({
      'approval.json': { name: 'Env' },
      'model.json': { fields: [{ name: 'reason', type: 'string' }] },
      'flow.json': {
        start: { initiators: [{ type: 'role', params: { roles: ['staff'] } }] },
        nodes: [
          {
            key: 'fin',
            type: 'approve',
            name: 'Finance',
            assignee: { type: 'env' },
          },
        ],
      },
      'permissions.json': {
        fields: { reason: { start: 'req', resubmit: 'edit', fin: 'read' } },
      },
      'env.json': { nodes: { fin: { users: ['envfirst'] } } },
    }).map(([file, value]) => [file, JSON.stringify(value)]),
  );
  await app.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage({ key: 'env', files }, { activate: true });
  await connection
    .repository(COLLECTIONS.settings)
    .updateMany({ filter: { key: 'env' }, values: { enabled: true } });

  const submit = async () =>
    data(
      await envstaff.session.fetch(
        '/approvalFlows/env/documents',
        request({
          values: { reason: 'Travel' },
          ...(await (async () => {
            const { versionId, revision } = await data(
              await get(envstaff.session, '/approvalFlows/env/startForm'),
            );
            return { versionId, revision };
          })()),
          submit: true,
          requestId: randomUUID(),
        }),
      ),
      201,
    );
  const pendingOf = async (session: Session) =>
    (
      await data<{ document: { id: string } }[]>(
        await get(session, '/approvalFlows/tasks?box=pending'),
      )
    ).map((item) => item.document.id);
  const before = await submit();

  expect(
    await data(await get(admin, '/approvalFlows/env/settings')),
  ).toMatchObject({ mode: 'mixed' });
  const list = (await (await get(admin, '/approvalFlows')).json()) as {
    meta: unknown;
  };
  expect(list.meta).not.toHaveProperty('editable');

  await failure(
    await admin.fetch(
      '/approvalFlows/env/versions/1/env',
      request({ revision: 0, nodes: {} }, { method: 'PATCH' }),
    ),
    409,
    'VERSION_FROZEN',
  );
  expect(
    (
      await envstaff.session.fetch(
        '/approvalFlows/env/versions/1/copy',
        request({}),
      )
    ).status,
  ).toBe(404);
  const importedV2 = await app.container
    .resolve(approvalDefinitionsServiceToken)
    .importPackage(
      {
        key: 'env',
        files: new Map([
          ...files,
          ['approval.json', JSON.stringify({ name: 'Env v2' })],
        ]),
      },
      { activate: false },
    );
  expect(importedV2).toMatchObject({ versionNo: 2, activated: false });
  // Run the local command against the same Community versions as the HTTP requests.
  const patchFile = path.join(testApp.config.directory, 'people.json');
  await writeFile(
    patchFile,
    JSON.stringify({
      revision: 0,
      nodes: { fin: { users: [envsecond.id] } },
    }),
  );
  const setEnv = async (no: number, nodeEnv = 'development') => {
    const command = bindAppCommand(SetEnv, {
      id: 'approvals:versions:env:set',
      rootDir: testApp.config.directory,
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
    const run = await runAppCommand(command, [
      'env',
      String(no),
      '--file',
      patchFile,
      '--json',
    ]);
    return run.json();
  };
  expect(await setEnv(2, 'production')).toMatchObject({
    error: { code: 'NOT_DEVELOPMENT' },
  });
  expect(await setEnv(1)).toMatchObject({ error: { code: 'VERSION_FROZEN' } });
  expect(await setEnv(2)).toMatchObject({ ok: true });
  const updated = await data(await get(admin, '/approvalFlows/env/versions/2'));
  expect(updated.env.nodes.fin.users).toMatchObject([{ id: envsecond.id }]);

  const malformed = await failure(
    await admin.fetch(
      '/approvalFlows/env/versions/2/env',
      request(
        { revision: updated.revision, scopes: { fin: null } },
        { method: 'PATCH' },
      ),
    ),
    400,
    'INVALID_INPUT',
  );
  expect(malformed['fieldViolations']).toEqual(
    expect.arrayContaining([expect.objectContaining({ field: 'scopes.fin' })]),
  );
  // The people are checked against the node types and the users.
  const invalid = await failure(
    await admin.fetch(
      '/approvalFlows/env/versions/2/env',
      request(
        {
          revision: updated.revision,
          nodes: { nowhere: { users: [envsecond.id] }, fin: { url: ['x'] } },
        },
        { method: 'PATCH' },
      ),
    ),
    400,
    'INVALID_ARGUMENT',
  );
  expect(
    (invalid['fieldViolations'] as { field: string }[]).map((v) => v.field),
  ).toEqual(['nodes.nowhere', 'nodes.fin.url']);
  await failure(
    await admin.fetch(
      '/approvalFlows/env/versions/2/env',
      request(
        { revision: updated.revision, nodes: { fin: { users: ['999999'] } } },
        { method: 'PATCH' },
      ),
    ),
    400,
    'INVALID_ARGUMENT',
  );
  // Clearing a required field is kept in the draft, and publishing it is refused.
  let draft = await data(
    await admin.fetch(
      '/approvalFlows/env/versions/2/env',
      request(
        { revision: updated.revision, nodes: { fin: { users: null } } },
        { method: 'PATCH' },
      ),
    ),
  );
  expect(
    draft.problems.filter((p: { code: string }) => p.code === 'ENV_MISSING'),
  ).toHaveLength(1);
  const missing = await failure(
    await admin.fetch(
      '/approvalFlows/env/versions/2/activate',
      request({ revision: draft.revision }),
    ),
    400,
    'ENV_MISSING',
  );
  expect(missing['metadata']).toMatchObject({
    missing: [{ nodeKey: 'fin', field: 'users' }],
  });

  // Replace the assignee in the copy and activate it.
  draft = await data(
    await envstaff.session.fetch(
      '/approvalFlows/env/versions/2/env',
      request(
        { revision: draft.revision, nodes: { fin: { users: [envsecond.id] } } },
        { method: 'PATCH' },
      ),
    ),
  );
  expect(draft).toMatchObject({
    envUpdatedBy: { id: envstaff.id },
  });
  const version = await data(
    await admin.fetch(
      '/approvalFlows/env/versions/2/activate',
      request({ revision: draft.revision }),
    ),
  );
  expect(version).toMatchObject({ no: 2, source: 'import', current: true });

  // A new document goes to the new person; the one submitted before stays with the first.
  const after = await submit();
  expect(await pendingOf(envfirst.session)).toEqual([before.id]);
  expect(await pendingOf(envsecond.session)).toEqual([after.id]);

  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  const delivery = {
    key: 'env',
    files: new Map(files).set('note.md', 'Another delivery'),
  };
  const candidate = await definitions.importPackage(delivery, {
    activate: false,
  });
  expect(candidate).toMatchObject({
    status: 'created',
    versionNo: 3,
    activated: false,
  });
  expect(
    await definitions.importPackage(delivery, { activate: false }),
  ).toMatchObject({ status: 'skipped', activated: false });
  expect(
    await data(await get(admin, '/approvalFlows/env/versions/3')),
  ).toMatchObject({
    current: false,
    env: { nodes: { fin: { users: [{ id: envsecond.id }] } } },
  });
  expect(
    await data(await get(admin, '/approvalFlows/env/versions/2')),
  ).toMatchObject({ current: true, inFlight: 1 });
  await data(
    await admin.fetch(
      '/approvalFlows/env/versions/3/activate',
      request({ revision: 0 }),
    ),
  );
  expect(
    (await data(await get(envstaff.session, '/approvalFlows/env/startForm')))
      .versionId,
  ).toBe(candidate.versionId);
  await submit();
  expect(
    await data(await get(admin, '/approvalFlows/env/versions/3')),
  ).toMatchObject({ current: true, inFlight: 1 });
  expect(
    await data(await get(admin, '/approvalFlows/env/versions/2')),
  ).toMatchObject({ current: false, inFlight: 1 });

  // Open audience (allUsers: true) allows every active person to submit and excludes disabled users.
  const allFiles = new Map(files);
  allFiles.set(
    'flow.json',
    JSON.stringify({
      start: { allUsers: true },
      nodes: [
        {
          key: 'fin',
          name: 'Finance',
          type: 'approve',
          assignee: { type: 'env' },
        },
      ],
    }),
  );
  const allKey = 'all-users';
  const imported = await definitions.importPackage(
    { key: allKey, files: allFiles },
    { activate: true },
  );
  expect(imported.status).not.toBe('invalid');
  await connection
    .repository(COLLECTIONS.settings)
    .updateMany({ filter: { key: allKey }, values: { enabled: true } });
  const allForm = await data(
    await get(envsecond.session, '/approvalFlows/all-users/startForm'),
  );
  await data(
    await envsecond.session.fetch(
      '/approvalFlows/all-users/documents',
      request({
        versionId: allForm.versionId,
        revision: allForm.revision,
        values: { reason: 'Open audience' },
        submit: true,
        requestId: randomUUID(),
      }),
    ),
    201,
  );
  await connection.repository('user').updateMany({
    filter: { id: envfirst.id },
    values: { disabledAt: new Date() },
  });
  const allPeople = await data<{ id: string }[]>(
    await get(admin, '/approvalFlows/all-users/initiators'),
  );
  expect(allPeople.map((user) => user.id)).toContain(envsecond.id);
  expect(allPeople.map((user) => user.id)).not.toContain(envfirst.id);
  // The read-only version page names roles by their titles, without Approvals Pro too.
  const roles = await data<{ key: string; title?: unknown }[]>(
    await get(envstaff.session, '/approvalFlows/roles'),
  );
  expect(roles).toContainEqual(
    expect.objectContaining({ key: 'staff', title: 'staff' }),
  );
  // It also shows the application's own templates, which notifications are sent with when a version sets none.
  await connection.repository(COLLECTIONS.noticeTemplates).createOne({
    values: {
      event: 'todo',
      channelType: 'in-app',
      locale: 'en-US',
      revision: 1,
      title: 'Custom task',
      body: null,
    },
  });
  expect(
    await data<Record<string, unknown>>(
      await get(envstaff.session, '/approvalFlows/noticeTemplates'),
    ),
  ).toEqual({ todo: { 'in-app': { 'en-US': { title: 'Custom task' } } } });
  const outsider = account('envoutsider');
  await data(await admin.fetch('/users', request(outsider)), 201);
  const outsiderSession = await signIn(testApp, {
    username: outsider.username,
    password: outsider.password,
  });
  expect(
    (await get(outsiderSession, '/approvalFlows/noticeTemplates')).status,
  ).toBe(403);
});
