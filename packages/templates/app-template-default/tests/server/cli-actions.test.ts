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
    // The key below follows its administrator, which the key rules refuse by default.
    apiKeys: { allowSameAsMe: true },
    agents: { cli: { enabled: true } },
  },
});

const it = createAppTest({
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

const AGENT_SETTINGS_COMMANDS = [
  ['service:list', 'agents.services/read'],
  ['runtime:list', 'agents.runners/read'],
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

test('agent settings and user scope commands follow the signed-in user’s resource permissions', async ({
  testApp,
  app,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const administrator = await manifestOf(await admin.fetch('/cli/manifest'));
  expect(administrator.identity.actions).toContain('users/view');
  for (const [id, action] of AGENT_SETTINGS_COMMANDS) {
    expect(administrator.identity.actions).toContain(action);
    expect(administrator.commands).toContainEqual(
      expect.objectContaining({ id, action }),
    );
  }
  expect(scopeCommands(administrator)).toEqual({
    offered: USER_SCOPE_COMMANDS,
    withheld: [],
  });

  // A member holds no user grant by default; grant CLI use separately from Users · View.
  const sets = app.container.resolve(authorizationToken).permissionSets;
  await sets.create({
    key: 'cli-user',
    grants: [
      {
        resource: { type: 'resource', id: 'agents.cli' },
        actions: [{ action: 'use' }],
      },
    ],
  });
  await sets.create({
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

  const memberNoCli = await create('noclisession', ['member']);
  expect((await memberNoCli.fetch('/cli/manifest')).status).toBe(403);

  const member = await create('scopemember', ['member', 'cli-user']);
  const before = await manifestOf(await member.fetch('/cli/manifest'));
  expect(before.identity.actions).not.toContain('users/view');
  expect(scopeCommands(before)).toEqual({
    offered: [],
    withheld: USER_SCOPE_COMMANDS.map((id) => `${id}:action`),
  });
  for (const [id, action] of AGENT_SETTINGS_COMMANDS) {
    expect(before.identity.actions).not.toContain(action);
    expect(before.withheld).toContainEqual(
      expect.objectContaining({ id, action, reason: 'action' }),
    );
  }

  const reader = await create('scopereader', [
    'member',
    'cli-user',
    'user-reader',
  ]);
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

test('an administrator’s API key and agent can manage the agent settings they hold', async ({
  testApp,
  app,
  onTestFinished,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const created = await admin.fetch('/auth/api-key/create', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify({ name: 'settings-cli' }),
  });
  expect(created.status).toBe(200);
  const { key } = (await created.json()) as { key: string };

  // The agent was given both management actions by name; the key follows its administrator.
  const actions = new Set([
    'agents.services/manage',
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
                  name: 'Settings assistant',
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
  expect(before.commands.map(({ id }) => id)).not.toContain('service:list');
  expect(
    (await testApp.request('/agents/services', { headers: runHeaders })).status,
  ).toBe(403);

  // A registered action outside the old template list must reach the same manifest.
  expect(before.commands.map(({ id }) => id)).toContain('runtime:list');
  expect(
    (await testApp.request('/settings/agents/runners', { headers: runHeaders }))
      .status,
  ).toBe(200);

  actions.add('agents.services/read');
  for (const headers of [{ 'x-api-key': key }, runHeaders]) {
    const data = await manifestOf(
      await testApp.request('/cli/manifest', { headers }),
    );
    expect(data.identity.actions).toContain('agents.services/read');
    expect(data.commands.map(({ id }) => id)).toContain('service:list');
    expect(
      (await testApp.request('/agents/services', { headers })).status,
    ).toBe(200);
    // Managing model services is high risk, managing runtimes sensitive: a key following its person holds both.
    expect(data.identity.actions).toContain('agents.services/manage');
    expect(data.identity.actions).toContain('agents.runners/manage');
    const commands = data.commands.map(({ id }) => id);
    expect(commands).toContain('service:create');
    expect(commands).toContain('runtime:token:create');
    const denied = async (path: string) =>
      (await testApp.request(path, { method: 'POST', headers })).status === 403;
    expect(await denied('/agents/services')).toBe(false);
    expect(await denied('/settings/agents/runners/registrationTokens')).toBe(
      false,
    );
  }

  actions.delete('agents.services/read');
  const revoked = await manifestOf(
    await testApp.request('/cli/manifest', { headers: runHeaders }),
  );
  expect(revoked.identity.actions).not.toContain('agents.services/read');
  expect(
    (await testApp.request('/agents/services', { headers: runHeaders })).status,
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
});

it('limits a CLI sign-in whatever headers come with it, and nobody else', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const signedIn = await testApp.request('/auth/sign-in/username', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify({
      username: DEFAULT_ADMIN_CREDENTIALS.username,
      password: DEFAULT_ADMIN_CREDENTIALS.password,
    }),
  });
  const { token } = (await signedIn.json()) as { token: string };
  const bearer = { authorization: `Bearer ${token}` };
  // CLI access is off by default; the token itself is good.
  expect(
    (await testApp.request('/auth/get-session', { headers: bearer })).status,
  ).toBe(200);
  for (const extra of [
    {},
    { cookie: 'a=1', origin: 'http://localhost' },
    { 'x-nocobase-run-token': 'junk' },
    { 'x-nocobase-runner-key': 'junk' },
    { 'x-nocobase-registration-token': 'junk' },
    { 'x-nocobase-download-token': 'junk' },
    { 'x-api-key': 'junk' },
  ])
    for (const method of ['GET', 'HEAD']) {
      const response = await testApp.request('/agents/services', {
        method,
        headers: { ...bearer, ...extra },
      });
      expect(response.status, `${method} ${JSON.stringify(extra)}`).toBe(403);
      if (method === 'GET')
        expect(await response.json()).toMatchObject({
          error: { reason: 'CLI_DISABLED' },
        });
    }
  expect((await admin.fetch('/agents/services')).status).toBe(200);
});

it('refuses external CLI manifest requests by default while keeping agent run tokens working', async ({
  testApp,
  app,
  onTestFinished,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const denied = await admin.fetch('/cli/manifest');
  expect(denied.status).toBe(403);
  expect(await denied.json()).toMatchObject({
    error: { reason: 'CLI_DISABLED' },
  });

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
                agent: { name: 'Runner agent', actions: ['users/view'] },
              },
            }
          : undefined,
      ),
  );
  const runManifest = await manifestOf(
    await testApp.request('/cli/manifest', {
      headers: { [runHeader]: run.id },
    }),
  );
  expect(runManifest.identity.kind).toBe('run');
});
