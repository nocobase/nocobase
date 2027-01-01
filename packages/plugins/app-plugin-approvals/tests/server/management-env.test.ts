import { notificationServiceToken } from '@nocobase/notification';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { randomUUID } from 'node:crypto';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { createAppTest } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { expect, vi } from 'vitest';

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

test('env.edit env.readonly: reassign an imported candidate; only new submissions use the replacement', async ({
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
              actions: ['view', 'configure', 'publish'].map((action) => ({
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
  await data(
    await admin.fetch(
      '/approvalFlows/env/versions/2/env',
      request(
        { revision: 0, nodes: { fin: { users: [envsecond.id] } } },
        { method: 'PATCH' },
      ),
    ),
  );
  const updated = await data(await get(admin, '/approvalFlows/env/versions/2'));
  expect(updated.env.nodes.fin.users).toMatchObject([{ id: envsecond.id }]);

  const malformed = await failure(
    await admin.fetch(
      '/approvalFlows/env/versions/2/env',
      request(
        { revision: updated.revision, nodes: { fin: { assignee: [{}] } } },
        { method: 'PATCH' },
      ),
    ),
    400,
    'INVALID_INPUT',
  );
  expect(malformed['fieldViolations']).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ field: 'nodes.fin.assignee.0.type' }),
    ]),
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
      '/approvalFlows/env/versions/2/env?namesOnly=true',
      request(
        { revision: updated.revision, nodes: { fin: { users: null } } },
        { method: 'PATCH' },
      ),
    ),
  );
  expect(draft.files).toEqual({});
  expect(
    draft.fileList.map(({ path }: { path: string }) => path).sort(),
  ).toEqual(updated.filePaths);
  expect(draft).toMatchObject({
    hash: expect.any(String),
    revision: updated.revision + 1,
    env: expect.any(Object),
    hookManifest: expect.any(Array),
  });
  expect(
    draft.problems.filter((p: { code: string }) => p.code === 'ENV_MISSING'),
  ).toHaveLength(1);
  const missing = await failure(
    await admin.fetch(
      '/approvalFlows/env/versions/2/enable',
      request({ revision: draft.revision }),
    ),
    400,
    'ENV_MISSING',
  );
  expect(missing['metadata']).toMatchObject({
    suggestions: [{ message: expect.stringContaining('fin') }],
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
      '/approvalFlows/env/versions/2/enable',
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
      '/approvalFlows/env/versions/3/enable',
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
  const sets = app.container.resolve(authorizationToken).permissionSets;
  await sets.create({ key: 'internal', grants: [] });
  sets.protect({ owner: 'test', keys: ['internal'], hidden: true, allow: [] });
  const roles = await data<{ key: string; title?: unknown }[]>(
    await get(envstaff.session, '/approvalFlows/roles'),
  );
  expect(roles.map((role) => role.key)).not.toContain('internal');
  expect(roles).toContainEqual(
    expect.objectContaining({ key: 'staff', title: 'staff' }),
  );
  // It also shows the application's own templates, which notifications are sent with when a version sets none.
  const templates = app.container.resolve(notificationServiceToken).templates;
  for (const channelType of [undefined, 'in-app'])
    await templates.save({
      template: 'approvalFlows.todo',
      locale: 'en-US',
      expectedRevision: 0,
      title: 'Custom task',
      ...(channelType && { channelType }),
    });
  expect(
    await data<Record<string, unknown>>(
      await get(envstaff.session, '/approvalFlows/noticeTemplates'),
    ),
  ).toEqual({
    todo: {
      default: { 'en-US': { title: 'Custom task' } },
      'in-app': { 'en-US': { title: 'Custom task' } },
    },
  });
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

test('env.override version.copy: copy a frozen version, replace the people of every step here, and restore them', async ({
  app,
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const base = '/approvalFlows/override';
  // One permission set for each combination a person can hold.
  const people: Record<string, { id: string; session: Session }> = {};
  for (const [username, actions] of Object.entries({
    viewer: ['view'],
    configurer: ['view', 'configure'],
    manager: ['view', 'manage'],
    nobody: [],
    applicant: [],
    first: [],
    second: [],
  })) {
    await data(
      await admin.fetch(
        '/authorization/permissionSets',
        request({
          key: username,
          title: username,
          grants: actions.length
            ? [
                {
                  resource: {
                    type: 'approvalFlows',
                    id: 'approvalFlows.flows',
                  },
                  actions: actions.map((action) => ({ action })),
                },
              ]
            : [],
        }),
      ),
      201,
    );
    const user = account('env' + username, username);
    const { id } = await data<{ id: string }>(
      await admin.fetch('/users', request(user)),
      201,
    );
    people[username] = {
      id: String(id),
      session: await signIn(testApp, {
        username: user.username,
        password: user.password,
      }),
    };
  }
  const { viewer, configurer, manager, nobody, applicant, first, second } =
    people as Record<string, { id: string; session: Session }>;
  const role = (key: string) => ({
    type: 'role',
    params: { scope: 'app', roles: [key] },
  });
  const named = (...userIds: string[]) => ({
    type: 'users',
    params: { userIds },
  });
  const flow = {
    start: { allUsers: true },
    nodes: [
      { key: 'fin', type: 'approve', name: 'Finance', assignee: role('first') },
      { key: 'pay', type: 'handle', name: 'Pay', assignee: { type: 'env' } },
      { key: 'copy', type: 'cc', name: 'Copy', to: [role('first')] },
    ],
  };
  const packageWith = (definition: object) => ({
    key: 'override',
    files: new Map(
      Object.entries({
        'approval.json': { name: 'Override' },
        'model.json': { fields: [{ name: 'reason', type: 'string' }] },
        'flow.json': definition,
        'permissions.json': {
          fields: {
            reason: {
              start: 'req',
              resubmit: 'edit',
              fin: 'read',
              pay: 'read',
              copy: 'read',
            },
          },
        },
        'env.json': { nodes: { pay: { users: ['envfirst'] } } },
      }).map(([file, value]) => [file, JSON.stringify(value)]),
    ),
  });
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  await definitions.importPackage(packageWith(flow), { activate: true });
  await app.container
    .resolve(databaseManagerToken)
    .connection()
    .repository(COLLECTIONS.settings)
    .updateMany({ filter: { key: 'override' }, values: { enabled: true } });
  const start = async (session: Session) => {
    const form = await get(session, base + '/startForm');
    if (!form.ok) return form;
    const { versionId, revision } = await data(form);
    return session.fetch(
      base + '/documents',
      request({
        versionId,
        revision,
        values: { reason: 'Trip' },
        submit: true,
        requestId: randomUUID(),
      }),
    );
  };
  await data(await start(applicant.session), 201);

  // Copying needs flows/view with flows/configure or flows/manage.
  const copy = (session: Session, no = 1) =>
    session.fetch(`${base}/versions/${no}/copy`, request({}));
  for (const person of [viewer, nobody])
    expect((await copy(person.session)).status).toBe(403);
  await failure(await copy(admin, 99), 404, 'VERSION_NOT_FOUND');
  expect(await data(await copy(manager.session), 201)).toMatchObject({
    no: 2,
  });
  const copied = await data(await copy(configurer.session), 201);
  expect(copied).toMatchObject({
    no: 3,
    source: 'copy',
    state: 'pendingActivation',
    frozen: false,
    current: false,
    sameDefinitionAs: 1,
  });
  const url = base + '/versions/3';
  const detail = async (path = url) => data(await get(admin, path));
  expect((await detail()).env.nodes.pay.users).toMatchObject([
    { id: first.id },
  ]);

  let revision = 0;
  const patch = async (body: object, session = configurer.session) =>
    session.fetch(
      url + '/env',
      request({ revision, ...body }, { method: 'PATCH' }),
    );
  const refused = async (body: object) =>
    (
      (await failure(await patch(body), 400, 'INVALID_ARGUMENT'))[
        'fieldViolations'
      ] as { field: string }[]
    ).map(({ field }) => field);
  // Placeholders, fields of another kind of step and unknown people are refused.
  expect(
    await refused({ nodes: { fin: { assignee: [{ type: 'env' }] } } }),
  ).toEqual(['nodes.fin.assignee.0.type']);
  expect(await refused({ nodes: { fin: { to: [role('first')] } } })).toEqual([
    'nodes.fin.to',
  ]);
  expect(await refused({ start: { initiators: [named('999999')] } })).toEqual([
    'start.initiators.0',
  ]);
  for (const body of [
    { start: { allUsers: true } },
    { scopes: { fin: [role('first')] } },
  ])
    await failure(await patch(body), 400, 'INVALID_INPUT');

  // A role that is gone is saved, and keeps the version from being used.
  const gone = await data(
    await patch({ nodes: { fin: { assignee: [role('gone')] } } }),
  );
  revision = gone.revision;
  expect(gone.problems).toContainEqual(
    expect.objectContaining({ level: 'error', code: 'REFERENCE_NOT_FOUND' }),
  );
  expect((await detail()).unavailablePeople).toEqual(['fin']);
  await failure(
    await admin.fetch(url + '/enable', request({ revision })),
    400,
    'DEFINITION_INVALID',
  );

  // Who configures people finds them, and names the saved ones, without managing users.
  const lookup = `/approvalFlows/people?ids=${second.id},999999`;
  expect(await data(await get(configurer.session, lookup))).toMatchObject([
    { id: second.id },
  ]);
  await failure(await get(viewer.session, lookup), 403, 'PERMISSION_DENIED');

  const replaced = await data(
    await patch({
      start: { initiators: [named(applicant.id)] },
      nodes: {
        fin: { assignee: [named(second.id)] },
        // Roles belong to the application unless they say otherwise.
        pay: { assignee: [{ type: 'role', params: { roles: ['second'] } }] },
        copy: { to: [{ type: 'applicant' }] },
      },
    }),
  );
  revision = replaced.revision;
  expect(replaced.env).toMatchObject({
    start: { initiators: [named(applicant.id)] },
    nodes: { copy: { to: [{ type: 'applicant' }] } },
    scopePeople: expect.arrayContaining([
      expect.objectContaining({ id: second.id }),
    ]),
  });
  expect(replaced.problems.filter((p: any) => p.level === 'error')).toEqual([]);
  await data(await admin.fetch(url + '/enable', request({ revision })));
  expect(
    (await data<{ id: string }[]>(await get(admin, base + '/initiators'))).map(
      ({ id }) => id,
    ),
  ).toEqual([applicant.id]);
  const [listed] = await data(await get(admin, '/approvalFlows?q=override'));
  expect(listed.initiators).toMatchObject({ users: [{ id: applicant.id }] });
  expect(listed.initiators).not.toHaveProperty('allUsers');

  // Everyone could start by default; here only the applicant can, and the steps go to the people set here.
  expect((await start(nobody.session)).status).toBe(403);
  const document = await data(await start(applicant.session), 201);
  const pending = async (session: Session) =>
    data<{ id: string; document: { id: string }; revision?: number }[]>(
      await get(session, '/approvalFlows/tasks?box=pending'),
    );
  expect((await pending(second.session)).map((t) => t.document.id)).toEqual([
    document.id,
  ]);
  expect(
    (await pending(first.session)).map((t) => t.document.id),
  ).not.toContain(document.id);

  // The next package changes a default behind the people set here, who stay.
  const next = await definitions.importPackage(
    packageWith({
      ...flow,
      nodes: [
        { ...flow.nodes[0], assignee: role('viewer') },
        { ...flow.nodes[1], assignee: role('viewer') },
        flow.nodes[2]!,
      ],
    }),
  );
  const nextUrl = `${base}/versions/${next.versionNo}`;
  const imported = await detail(nextUrl);
  expect(imported.defaultsUpdated).toEqual(['fin', 'pay']);
  expect(imported.env.nodes.fin.assignee).toEqual([named(second.id)]);
  expect(imported).not.toHaveProperty('sameDefinitionAs');
  expect((await detail()).defaultsUpdated).toEqual([]);
  const patchNext = async (body: object) => {
    const { revision } = await detail(nextUrl);
    return admin.fetch(
      nextUrl + '/env',
      request({ revision, ...body }, { method: 'PATCH' }),
    );
  };
  const updated = async (path = nextUrl) =>
    (await detail(path)).defaultsUpdated;
  // Sending unchanged people along, in whichever way they are written, settles nothing.
  await data(
    await patchNext({
      start: { initiators: [named(applicant.id), named(second.id)] },
      nodes: {
        fin: { assignee: [named(second.id)] },
        pay: { assignee: [role('second')] },
      },
    }),
  );
  expect(await updated()).toEqual(['fin', 'pay']);
  // Changing them does, even when the change is taken back.
  for (const id of [first.id, second.id]) {
    await data(await patchNext({ nodes: { fin: { assignee: [named(id)] } } }));
    expect(await updated()).toEqual(['pay']);
  }
  // So does saying that they stay, in copies of the version too.
  await failure(await patchNext({ keep: ['gone'] }), 400, 'INVALID_ARGUMENT');
  const kept = await data(await patchNext({ keep: ['pay'] }));
  expect(await updated()).toEqual([]);
  expect((await detail(nextUrl)).env.nodes.pay.assignee).toEqual([
    role('second'),
  ]);
  const { no: keptNo } = await data(await copy(admin, next.versionNo), 201);
  expect(await updated(`${base}/versions/${keptNo}`)).toEqual([]);
  // Clearing goes back to the defaults of the new flow.
  const restored = await data(
    await admin.fetch(
      nextUrl + '/env',
      request(
        {
          revision: kept.revision,
          start: { initiators: null },
          nodes: { fin: { assignee: [] }, pay: { assignee: null } },
        },
        { method: 'PATCH' },
      ),
    ),
  );
  expect(restored.env.start).toBeUndefined();
  expect(restored.env.nodes).toEqual({
    copy: { to: [{ type: 'applicant' }] },
  });
  expect((await detail(nextUrl)).defaultsUpdated).toEqual([]);

  // A missing role of flow.json only warns; the same role named here keeps the version from being used.
  const { versionNo } = await definitions.importPackage(
    packageWith({
      ...flow,
      nodes: [
        { ...flow.nodes[0], assignee: role('gone') },
        ...flow.nodes.slice(1),
      ],
    }),
  );
  const lastUrl = `${base}/versions/${versionNo}`;
  const patchLast = async (nodes: object) => {
    const { revision } = await detail(lastUrl);
    await data(
      await admin.fetch(
        lastUrl + '/env',
        request({ revision, nodes }, { method: 'PATCH' }),
      ),
    );
    return detail(lastUrl);
  };
  expect(
    (
      await patchLast({
        fin: { assignee: null },
        pay: { assignee: [role('gone')] },
      })
    ).unavailablePeople,
  ).toEqual(['pay']);
  // Without the replacement, a step left to the environment has its users again.
  expect((await patchLast({ pay: { assignee: null } })).env.nodes.pay).toEqual({
    users: [expect.objectContaining({ id: first.id })],
  });
  // The applicant can handle a step here, as in flow.json.
  const usable = await patchLast({
    pay: { assignee: [{ type: 'applicant' }] },
  });
  expect(usable.unavailablePeople).toEqual([]);
  await data(
    await admin.fetch(
      lastUrl + '/enable',
      request({ revision: usable.revision }),
    ),
  );
  await patchLast({ fin: { assignee: [{ type: 'applicant' }] } });
  const own = await data(await start(applicant.session), 201);
  expect(
    (await pending(applicant.session)).map((t) => t.document.id),
  ).toContain(own.id);
});

const it = createAppTest({
  createServer: createApprovalFlowsTestServer(undefined, undefined, true)
    .create,
  config: testConfig,
});
it('starts without the notification host and reads empty application overrides', async ({
  app,
  testApp,
}) => {
  expect(app.container.has(notificationServiceToken)).toBe(false);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  expect(
    await data(await get(admin, '/approvalFlows/noticeTemplates')),
  ).toEqual({});
});
