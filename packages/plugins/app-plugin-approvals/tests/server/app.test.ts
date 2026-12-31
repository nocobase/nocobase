import { z } from 'zod';
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  createAppTest,
  createTestApp,
  createTestAppConfig,
} from '@nocobase/app-testing/server';
import { expect, it, vi } from 'vitest';

import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';
import { databaseManagerToken } from '@nocobase/db';

import {
  approvalDefinitionsServiceToken,
  approvalEngineToken,
  approvalLifecycleRuntimeToken,
  approvalManagementToken,
  approvalsConfigToken,
} from '../../server/tokens.js';
import {
  lifecycleDefinitionName,
  COLLECTIONS,
  USER_COLLECTION,
} from '../../shared/names.js';
import { createApprovalFlowsTestServer, testConfig } from '../fixtures/app.js';
import { request } from '../helpers/http.js';

// Oracle DDL and requests are slow; the scenario makes many of them.
if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle')
  vi.setConfig({ testTimeout: 300_000 });
else vi.setConfig({ testTimeout: 60_000 });

const fixture = {
  createServer: createApprovalFlowsTestServer().create,
  config: testConfig,
};

const test = createAppTest({ ...fixture, scope: 'test' });

test('the plugin starts in an application and offers its business actions to roles', async ({
  app,
  testApp,
}) => {
  expect(app.container.resolve(approvalsConfigToken)).toMatchObject({
    import: { only: 'all' },
  });
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const created = await admin.fetch(
    '/authorization/permissionSets',
    request({
      key: 'approval-designers',
      title: 'Approval designers',
      grants: [
        {
          resource: { type: 'approvalFlows', id: 'approvalFlows.flows' },
          actions: [{ action: 'view' }, { action: 'configure' }],
        },
      ],
    }),
  );
  expect(created.status).toBe(201);
  const authz = app.container.resolve(authorizationToken);
  expect(
    authz.resources.get('approvalFlows.flows')?.actions['delete'],
  ).toMatchObject({ risk: 'high' });
  for (const id of ['approvalFlows.flows', 'approvalFlows.documents']) {
    const view = authz.resources.get(id)?.actions['view'];
    expect(view).toBeDefined();
    expect(authz.humanOnly({ type: 'resource', id }, 'view')).toBeUndefined();
    expect(view?.agentDefault).toBeFalsy();
  }
  // Without Approvals Pro its actions allow nothing; they stay registered so roles granted them still load.
  expect(
    authz.resources.get('approvalFlows.documents')?.actions['handover'],
  ).toMatchObject({
    description: {
      key: 'access.retainedAction',
      ns: '@nocobase/app-plugin-approvals',
    },
    requires: ['view'],
  });
});

test('roles granted Approvals Pro actions keep them and the application starts again without it', async () => {
  const config = await createTestAppConfig({ config: testConfig });
  const boot = () =>
    fixture.createServer({
      configPath: config.path,
      viteDevUrl: false,
      env: { APP_STORAGE_DIR: path.join(config.directory, 'storage') },
    });
  const proGrants = [
    {
      resource: { type: 'resource', id: 'approvalFlows.flows' },
      actions: ['view', 'manage', 'delete'].map((action) => ({ action })),
    },
    {
      resource: { type: 'resource', id: 'approvalFlows.documents' },
      actions: ['view', 'manage', 'handover'].map((action) => ({ action })),
    },
  ];
  try {
    const first = await boot();
    try {
      await first.application.container
        .resolve(authorizationToken)
        .permissionSets.create({ key: 'approval-admins', grants: proGrants });
    } finally {
      await first.close();
    }
    for (let restart = 0; restart < 2; restart += 1) {
      const again = await boot();
      try {
        const authz = again.application.container.resolve(authorizationToken);
        const [role] = (await authz.permissionSets.list()).filter(
          ({ key }) => key === 'approval-admins',
        );
        expect(role?.grants).toEqual(
          proGrants.map((grant) =>
            expect.objectContaining({
              resource: grant.resource,
              actions: expect.arrayContaining(
                grant.actions.map((action) => expect.objectContaining(action)),
              ),
            }),
          ),
        );
        // Other checks still apply: the retained action requires what it did with Approvals Pro.
        expect(
          authz.resources.get('approvalFlows.documents')?.actions['handover']
            ?.requires,
        ).toEqual(['view']);
      } finally {
        await again.close();
      }
    }
  } finally {
    await config.dispose();
  }
});

test('config.removed: an application still configured with draft: fs starts, with drafts in the database', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'approval-flows-'));
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const started = await createTestApp({
      ...fixture,
      config: {
        ...testConfig,
        approvals: {
          draft: 'fs',
          activateOnSave: true,
          dir: path.join(directory, 'missing'),
        },
      },
    });
    try {
      expect(
        started.application.container.resolve(approvalsConfigToken),
      ).not.toHaveProperty('draft');
    } finally {
      await started.close();
    }
  } finally {
    warn.mockRestore();
    await rm(directory, { recursive: true, force: true });
  }
});

function selectionPackage(
  initiators: unknown[],
  assignee: unknown,
  to: unknown[],
) {
  return {
    key: 'selection',
    files: new Map(
      Object.entries({
        'approval.json': { name: 'Selection' },
        'model.json': { fields: [{ name: 'title', type: 'string' }] },
        'permissions.json': {
          fields: {
            title: {
              start: 'edit',
              resubmit: 'edit',
              review: 'read',
              copy: 'read',
            },
          },
        },
        'flow.json': {
          start: { initiators },
          settings: { onEmpty: 'fail' },
          nodes: [
            { key: 'review', name: 'Review', type: 'approve', assignee },
            { key: 'copy', name: 'Copy', type: 'cc', to },
          ],
        },
      }).map(([file, value]) => [file, JSON.stringify(value)]),
    ),
  };
}

test('import and preview use registered people types for all three positions', async ({
  app,
}) => {
  const { container } = app;
  const db = container.resolve(databaseManagerToken).connection();
  const actor = await db.repository(USER_COLLECTION).findOne({
    filter: { username: DEFAULT_ADMIN_CREDENTIALS.username },
  });
  const id = String(actor!.id);
  const remove = container.resolve(userScopeServiceToken).register({
    key: 'teamLead',
    title: 'Team lead',
    params: z.strictObject({ team: z.string().min(1) }),
    resolve: async ({ team }) => (team === 'finance' ? [id] : []),
  });
  try {
    const definitions = container.resolve(approvalDefinitionsServiceToken);
    const users = { type: 'users', params: { userIds: [id] } };
    const load = (assignee: unknown) =>
      definitions.importPackage(
        selectionPackage([users], assignee, [users, { type: 'applicant' }]),
        { activate: true },
      );
    for (const [assignee, field] of [
      [{ type: 'role', params: { roles: [''] } }, 'roles/0'],
      [{ type: 'teamLead', params: { team: 0 } }, 'team'],
    ] as const) {
      const invalid = await load(assignee);
      expect(invalid.status).toBe('invalid');
      expect(invalid.problems).toContainEqual(
        expect.objectContaining({
          path: '/nodes/0/assignee/params/' + field,
        }),
      );
    }
    const result = await load({
      type: 'teamLead',
      params: { team: 'finance' },
    });
    expect(result.problems.filter((p) => p.level === 'error')).toEqual([]);
    const model = (await definitions.versionFor('selection'))!;
    const engine = container.resolve(approvalEngineToken);
    expect(await engine.isInitiator(model, id)).toBe(true);
    expect(await engine.previewPath(model, {}, id)).toMatchObject([
      { assignees: [id] },
      { assignees: [id] },
    ]);
  } finally {
    remove();
  }
});

test('the record says how a relative condition found its people when the step was reached', async ({
  app,
  testApp,
}) => {
  const { container } = app;
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const id = admin.user.id;
  let found = [id];
  const remove = container.resolve(userScopeServiceToken).register({
    key: 'unitLeaders',
    title: 'Unit leaders',
    params: z.strictObject({}),
    needs: () => ({ subject: true }),
    resolve: async (_, { subjectId }) => ({
      userIds: found,
      trace: [{ label: { text: 'Sales' }, userIds: [subjectId!] }],
    }),
  });
  try {
    const users = { type: 'users', params: { userIds: [id] } };
    const definitions = container.resolve(approvalDefinitionsServiceToken);
    const imported = await definitions.importPackage(
      selectionPackage(
        [users],
        [users, { type: 'unitLeaders' }],
        [{ type: 'unitLeaders' }],
      ),
      { activate: false },
    );
    await definitions.activate('selection', imported.versionId!);
    const engine = container.resolve(approvalEngineToken);
    const { documentId, runId } = await engine.start({
      key: 'selection',
      actor: { id },
      requestId: randomUUID(),
      submit: true,
      values: {},
    });
    // The copy goes to whoever leads the unit once the review is done.
    found = [];
    const connection = container.resolve(databaseManagerToken).connection();
    const [task, run] = await Promise.all([
      connection
        .repository(COLLECTIONS.tasks)
        .findOne({ filter: { runId, assigneeId: id } }),
      connection
        .repository(COLLECTIONS.runs)
        .findOne({ filter: { id: runId } }),
    ]);
    await engine.act(
      String(task!.id),
      'approve',
      { id },
      { revision: Number(run!.revision), requestId: randomUUID() },
    );
    const response = await admin.fetch(
      `/approvalFlows/documents/${documentId}/events`,
    );
    const { data } = (await response.json()) as {
      data: { action: string; nodeKey: string; data: { traces: unknown } }[];
    };
    const me = { id, name: expect.any(String) };
    const steps = [{ label: { text: 'Sales' }, users: [me] }];
    expect(
      data
        .filter(({ action }) => action === 'resolve')
        .map((event) => [event.nodeKey, event.data.traces]),
    ).toEqual([
      ['review', [{ condition: 1, steps, users: [me], total: 1 }]],
      ['copy', [{ condition: 0, steps, users: [], total: 0 }]],
    ]);
  } finally {
    remove();
  }
});

test('missing roles preserve other matches and the empty assignee policy', async ({
  app,
}) => {
  const { container } = app;
  const db = container.resolve(databaseManagerToken).connection();
  const admin = await db.repository(USER_COLLECTION).findOne({
    filter: { username: DEFAULT_ADMIN_CREDENTIALS.username },
  });
  const id = String(admin!.id);
  const roles = container.resolve(authorizationToken).permissionSets;
  await roles.create({ key: 'reviewer', grants: [] });
  await roles.assign({
    id: randomUUID(),
    subject: { type: 'user', id },
    permissionSet: 'reviewer',
  });
  const missing = { type: 'role', params: { roles: ['missing'] } };
  const users = { type: 'users', params: { userIds: [id] } };
  const pkg = selectionPackage(
    [missing, users],
    { type: 'role', params: { roles: ['missing', 'reviewer'] } },
    [missing, users],
  );
  const { key } = pkg;
  const definitions = container.resolve(approvalDefinitionsServiceToken);
  const result = await definitions.importPackage(pkg, { activate: false });
  expect(result.problems.filter((p) => p.level === 'error')).toEqual([]);
  expect(result.problems).toContainEqual(
    expect.objectContaining({ code: 'ROLE_UNKNOWN', level: 'warning' }),
  );
  await definitions.activate(key, result.versionId!);
  const model = (await definitions.versionFor(key))!;
  const engine = container.resolve(approvalEngineToken);
  const submit = () =>
    engine.start({
      key,
      actor: { id },
      requestId: randomUUID(),
      submit: true,
      values: {},
    });
  expect(await engine.isInitiator(model, id)).toBe(true);
  expect(
    await container
      .resolve(approvalManagementToken)
      .initiators(key, 'current', 1, 10),
  ).toMatchObject({ data: [{ id }] });
  expect(await engine.previewPath(model, {}, id)).toMatchObject([
    { assignees: [id] },
    { assignees: [id] },
  ]);
  const { runId } = await submit();
  const task = await db
    .repository(COLLECTIONS.tasks)
    .findOne({ filter: { runId, assigneeId: id } });
  const run = await db
    .repository(COLLECTIONS.runs)
    .findOne({ filter: { id: runId } });
  expect(
    await engine.act(
      String(task!.id),
      'approve',
      { id },
      { revision: Number(run!.revision), requestId: randomUUID() },
    ),
  ).toMatchObject({ status: 'approved' });

  await roles.delete('reviewer');
  expect(await engine.isInitiator(model, id)).toBe(true);
  expect(await engine.previewPath(model, {}, id)).toMatchObject([
    { assignees: [], empty: 'fail' },
    { assignees: [id] },
  ]);
  await expect(submit()).rejects.toMatchObject({ code: 'NO_ASSIGNEE' });

  const unknownScope = {
    type: 'role',
    params: { scope: 'unknown', roles: ['reviewer'] },
  };
  await expect(
    engine.isInitiator(
      {
        ...model,
        start: { ...model.start, initiators: [users, unknownScope] },
      },
      id,
    ),
  ).rejects.toMatchObject({
    code: 'USER_SCOPE_REFERENCE_NOT_FOUND',
    field: 'params.scope',
  });
});

test('data.document: an approval imported in a running application leaves its collection as it was', async ({
  app,
}) => {
  const connection = app.container.resolve(databaseManagerToken).connection();
  await connection.builder.createCollection('leaveRequests', (table) => {
    table.bigInt('id').primary().autoIncrement().notNull();
    table.string('reason').notNull();
    table.integer('days');
  });
  await connection
    .repository('leaveRequests')
    .createOne({ values: { reason: 'Moving house', days: 1 } });
  const before = await connection.collections.get('leaveRequests');
  const [role] = await app.container
    .resolve(authorizationToken)
    .permissionSets.list();
  const files = new Map(
    Object.entries({
      'approval.json': { name: 'Leave' },
      'model.json': {
        fields: [
          { name: 'reason', type: 'string' },
          { name: 'days', type: 'integer' },
        ],
      },
      'flow.json': {
        nodes: [
          {
            key: 'lead',
            type: 'approve',
            name: 'Team lead',
            assignee: { type: 'role', params: { roles: [role!.key] } },
          },
        ],
      },
      'permissions.json': {
        fields: {
          reason: { start: 'req', resubmit: 'edit', lead: 'read' },
          days: { start: 'edit', resubmit: 'edit', lead: 'read' },
        },
      },
    }).map(([file, value]) => [file, JSON.stringify(value)]),
  );
  const definitions = app.container.resolve(approvalDefinitionsServiceToken);
  const result = await definitions.importPackage(
    { key: 'leave', files },
    { activate: true },
  );
  expect(result).toMatchObject({ status: 'created', activated: true });
  expect(
    app.container.resolve(approvalLifecycleRuntimeToken).runtime.names(),
  ).toEqual([lifecycleDefinitionName()]);
  expect(await connection.collections.get('leaveRequests')).toEqual(before);
  // A record made by an ordinary page has no document (data-model.md section 4.1).
  expect(await connection.repository('approvalFlowDocuments').count({})).toBe(
    0,
  );
  expect((await definitions.versionFor('leave'))?.nodes).toHaveLength(1);
});

test('D23: registers approval attachments for authenticated downloads', ({
  app,
}) => {
  const manager = app.container.resolve(serverFileRepositoryManagerToken);
  expect(manager.describeUsages()).toContainEqual(
    expect.objectContaining({
      id: 'approvalFlows.attachments',
      collection: 'approvalFlowAttachments',
      download: 'authenticated',
    }),
  );
});

test('hook access follows a renamed default connection without application grants', async () => {
  const config = await createTestAppConfig({
    connections: ['business'],
    config: {
      ...testConfig,
      database: { default: 'business' },
      approvals: {},
    },
  });
  const server = createApprovalFlowsTestServer(undefined, 'business');
  const boot = () =>
    server.create({
      configPath: config.path,
      viteDevUrl: false,
      env: { APP_STORAGE_DIR: path.join(config.directory, 'storage') },
    });

  const submit = async ({
    application: { container },
  }: Awaited<ReturnType<typeof boot>>) => {
    const db = container.resolve(databaseManagerToken).connection();
    const actor = await db.repository(USER_COLLECTION).findOne({
      filter: { username: DEFAULT_ADMIN_CREDENTIALS.username },
    });
    return container.resolve(approvalEngineToken).start({
      key: 'budget',
      submit: true,
      actor: { id: String(actor!.id) },
      values: {},
      requestId: randomUUID(),
    });
  };
  try {
    const original = await boot();
    try {
      const { container } = original.application;
      const db = container.resolve(databaseManagerToken).connection();
      expect(db.name).toBe('business');
      await db.builder.createCollection('accessLedger', (table) => {
        table.string('id').primary().notNull();
        table.integer('used').notNull();
      });
      const files = new Map(
        Object.entries({
          'approval.json': { name: 'Budget' },
          'flow.json': {
            start: { allUsers: true },
            nodes: [
              {
                type: 'approve',
                key: 'review',
                name: 'Review',
                assignee: { type: 'role', params: { roles: ['root'] } },
              },
            ],
          },
          'model.json': { fields: [{ name: 'title', type: 'string' }] },
          'permissions.json': {
            fields: { title: { start: 'edit', review: 'read' } },
          },
        }).map(([name, value]) => [name, JSON.stringify(value)]),
      );
      files.set(
        'hooks/afterStart.ts',
        `import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';
export default defineHook<Values, 'afterStart'>({
  id: 'event', title: 'Test event', description: 'Check the request', kind: 'custom',
  async run(ctx) {
            await ctx.db.repository('accessLedger').updateMany({ filter:{id:'balance'},values: { used: { increment: 1 } } });
          }
});`,
      );
      const imported = await container
        .resolve(approvalDefinitionsServiceToken)
        .importPackage({ key: 'budget', files }, { activate: true });
      expect(imported).toMatchObject({
        activated: true,
        problems: [],
      });
      await db.repository(COLLECTIONS.settings).updateMany({
        filter: { key: 'budget' },
        values: { enabled: true },
      });
      const ledger = db.repository('accessLedger');
      await ledger.createOne({ values: { id: 'balance', used: 0 } });
      await submit(original);
      expect(await ledger.findOne({ filter: { id: 'balance' } })).toMatchObject(
        { used: 1 },
      );
      expect(
        await container
          .resolve(approvalManagementToken)
          .versionDetail('budget', 1),
      ).toMatchObject({
        dataAccess: [
          {
            connection: 'main',
            collection: 'accessLedger',
            operations: ['update'],
          },
        ],
        hookManifest: [
          {
            title: 'Test event',
            blocking: false,
            detectedEffects: { writes: ['accessLedger'] },
          },
        ],
      });
    } finally {
      await original.close();
    }
  } finally {
    await config.dispose();
  }
});

it.each([
  {
    selection: 'explicit',
    createServer: fixture.createServer,
    database: { default: 'business' },
  },
  {
    selection: 'implicit',
    createServer: createApprovalFlowsTestServer(undefined, 'business').create,
    database: {},
  },
])(
  'rejects main on a nondefault connection with $selection selection',
  async ({ createServer, database }) => {
    await expect(
      createTestApp({
        createServer,
        connections: ['business', 'main'],
        config: { ...testConfig, database },
      }).then((app) => app.close()),
    ).rejects.toThrow(/"main" is reserved for the default connection/);
  },
);
