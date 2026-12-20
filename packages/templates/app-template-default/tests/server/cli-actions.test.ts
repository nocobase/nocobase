import { randomUUID } from 'node:crypto';
// @vitest-environment node
import { expect } from 'vitest';
import { createAppTest } from '@nocobase/app-testing/server';
import {
  signIn,
  DEFAULT_ADMIN_CREDENTIALS,
} from '@nocobase/app-plugin-authentication/testing';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  type CliManifest,
  findApiRoutesMissingAgentAccess,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { createStandaloneServer } from '../../server/standalone.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: { secret: 'test-auth-secret-at-least-32-characters' },
  },
});

const USER_SCOPE_COMMANDS = [
  'user:scope:candidates',
  'user:scope:resolve',
  'user:scope:types',
];

const MAIL_COMMANDS = [
  ['mail:messages:list', 'mail.workspace/use'],
  ['mail:messages:send:create', 'mail.workspace/send'],
  ['mail:management:accounts:list', 'mail.team/view'],
  ['mail:management:messages:batch-apply:create', 'mail.team/process'],
  ['mail:settings:overview:list', 'mail.admin/read'],
] as const;

async function manifestOf(response: Response) {
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: CliManifest }).data;
}

const scopeCommands = (manifest: CliManifest) => ({
  offered: manifest.commands
    .map((command) => command.id)
    .filter((id) => id.startsWith('user:scope:'))
    .sort(),
  withheld: manifest.withheld
    .filter((command) => command.id.startsWith('user:scope:'))
    .map((command) => `${command.id}:${command.reason}`)
    .sort(),
});

test('application-owned GET routes declare their agent access', ({ app }) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  expect(findApiRoutesMissingAgentAccess(app)).toEqual([]);
});

test('serves the new Default department directory to administrators', async ({
  testApp,
}) => {
  const anonymous = await testApp.request('/departments/tree');
  expect(anonymous.status).toBe(401);

  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const tree = await admin.fetch('/departments/tree');
  expect(tree.status).toBe(200);
  expect(await tree.json()).toMatchObject({ data: { departments: [] } });
});

test('mail and user scope commands follow the signed-in user’s resource permissions', async ({
  testApp,
  app,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const administrator = await manifestOf(await admin.fetch('/cli/manifest'));
  expect(administrator.identity.actions).toContain('users/view');
  for (const [id, action] of MAIL_COMMANDS) {
    expect(administrator.identity.actions).toContain(action);
    expect(administrator.commands).toContainEqual(
      expect.objectContaining({ id, action }),
    );
  }
  expect(scopeCommands(administrator)).toEqual({
    offered: USER_SCOPE_COMMANDS,
    withheld: [],
  });

  // A member holds no user grant by default; a reader is given exactly Users · View.
  await app.container.resolve(authorizationToken).permissionSets.create({
    key: 'user-reader',
    grants: [
      {
        resource: { type: 'resource', id: 'users' },
        actions: [
          {
            action: 'view',
            policy: { type: 'composite', scopes: { user: 'allRecords' } },
          },
        ],
      },
    ],
  });
  const create = async (name: string, roles: string[]) => {
    const response = await admin.fetch('/users', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost',
        'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
      },
      body: JSON.stringify({
        name,
        username: name,
        email: `${name}@example.test`,
        password: 'Member-test-123!',
        roleScopes: { app: roles },
      }),
    });
    expect(response.status).toBe(201);
    return signIn(testApp, { username: name, password: 'Member-test-123!' });
  };

  const member = await create('scopemember', ['member']);
  const before = await manifestOf(await member.fetch('/cli/manifest'));
  expect(before.identity.actions).not.toContain('users/view');
  expect(scopeCommands(before)).toEqual({
    offered: [],
    withheld: USER_SCOPE_COMMANDS.map((id) => `${id}:action`),
  });
  for (const [id, action] of MAIL_COMMANDS) {
    expect(before.identity.actions).not.toContain(action);
    expect(before.withheld).toContainEqual(
      expect.objectContaining({ id, action, reason: 'action' }),
    );
  }

  const reader = await create('scopereader', ['member', 'user-reader']);
  const after = await manifestOf(await reader.fetch('/cli/manifest'));
  expect(after.identity.actions).toContain('users/view');
  expect(scopeCommands(after)).toEqual({
    offered: USER_SCOPE_COMMANDS,
    withheld: [],
  });
  for (const [session, status] of [
    [member, 403],
    [reader, 200],
  ] as const) {
    expect((await session.fetch('/users/scopes/types')).status).toBe(status);
    expect((await session.fetch('/users/scopes/candidates')).status).toBe(
      status,
    );
    const resolved = await session.fetch('/users/scopes/resolve', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost',
      },
      body: JSON.stringify({
        conditions: [{ type: 'users', params: { userIds: [session.user.id] } }],
      }),
    });
    expect(resolved.status).toBe(status);
    if (resolved.ok)
      expect(await resolved.json()).toMatchObject({
        data: { userIds: [session.user.id] },
      });
  }
});

test('an administrator’s API key and agent can read mail settings but cannot manage them', async ({
  testApp,
  app,
  onTestFinished,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const created = await admin.fetch('/auth/api-key/create', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify({ name: 'mail-cli' }),
  });
  expect(created.status).toBe(200);
  const { key } = (await created.json()) as { key: string };

  // Even a stale agent configuration naming the human-only action cannot grant it.
  const actions = new Set([
    'mail.admin/manage',
    'mail.settings/manage',
    'agents.runners/manage',
    'users/view',
    'agents.runners/read',
  ]);
  const run = { id: randomUUID(), actorUserId: admin.user.id };
  const runHeader = 'x-nocobase-run-token';
  onTestFinished(
    app.container
      .resolve(authenticationToken)
      .addCredentialResolver(async (headers) =>
        headers.get(runHeader) === run.id
          ? {
              type: 'run',
              scheme: 'runToken',
              id: run.id,
              userId: admin.user.id,
              data: {
                run: { run },
                agent: {
                  name: 'Mail assistant',
                  actions: [...actions],
                },
              },
            }
          : undefined,
      ),
  );

  const runHeaders = { [runHeader]: run.id };
  const before = await manifestOf(
    await testApp.request('/cli/manifest', { headers: runHeaders }),
  );
  expect(before.commands.some(({ id }) => id.startsWith('mail:'))).toBe(false);
  expect(
    (await testApp.request('/mail/settings/overview', { headers: runHeaders }))
      .status,
  ).toBe(403);

  // A registered action outside the old template list must reach the same manifest.
  expect(before.commands.map(({ id }) => id)).toContain('runtime:list');
  expect(
    (await testApp.request('/settings/agents/runners', { headers: runHeaders }))
      .status,
  ).toBe(200);

  actions.add('mail.admin/read');
  for (const headers of [{ 'x-api-key': key }, runHeaders]) {
    const data = await manifestOf(
      await testApp.request('/cli/manifest', { headers }),
    );
    expect(data.identity.actions).toContain('mail.admin/read');
    const commands = data.commands.map(({ id }) => id);
    expect(commands).toContain('mail:settings:sync-runs:list');
    expect(
      (await testApp.request('/mail/settings/syncRuns', { headers })).status,
    ).toBe(200);
    // The overview describes the deployment, such as server addresses, so the Agent is refused it.
    const overview = await testApp.request('/mail/settings/overview', {
      headers,
    });
    if (headers === runHeaders) {
      expect(commands).not.toContain('mail:settings:overview:list');
      expect(overview.status).toBe(403);
    } else {
      expect(commands).toContain('mail:settings:overview:list');
      expect(overview.status).toBe(200);
    }
    for (const [method, path] of [
      ['POST', '/mail/settings/providers'],
      ['PATCH', '/mail/settings/providers/gmail'],
      ['DELETE', '/mail/settings/providers/gmail'],
      ['PATCH', '/mail/settings/runtime'],
    ] as const)
      expect((await testApp.request(path, { method, headers })).status).toBe(
        403,
      );
    expect(data.identity.actions).not.toContain('mail.admin/manage');
    expect(data.identity.actions).not.toContain('agents.runners/manage');
    expect(data.commands.map(({ id }) => id)).not.toContain(
      'runtime:token:create',
    );
    for (const path of [
      '/mail/settings/submissions/1/retry',
      '/settings/agents/runners/registrationTokens',
    ]) {
      expect(
        (await testApp.request(path, { method: 'POST', headers })).status,
      ).toBe(403);
    }
  }

  actions.delete('mail.admin/read');
  const revoked = await manifestOf(
    await testApp.request('/cli/manifest', { headers: runHeaders }),
  );
  expect(revoked.identity.actions).not.toContain('mail.admin/read');
  expect(
    (await testApp.request('/mail/settings/syncRuns', { headers: runHeaders }))
      .status,
  ).toBe(403);

  // User scopes do not accept run credentials, even if the agent has Users · View.
  expect(before.identity.actions).toContain('users/view');
  expect(scopeCommands(before)).toEqual({
    offered: [],
    withheld: USER_SCOPE_COMMANDS.map((id) => `${id}:identity`),
  });
  expect(
    (await testApp.request('/users/scopes/types', { headers: runHeaders }))
      .status,
  ).toBe(403);
  expect(
    (await testApp.request('/mail/messages', { headers: runHeaders })).status,
  ).toBe(403);
});
