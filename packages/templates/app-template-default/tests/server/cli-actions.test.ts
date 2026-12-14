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

interface Manifest {
  readonly identity: { readonly actions: readonly string[] };
  readonly commands: readonly { readonly id: string }[];
  readonly withheld: readonly {
    readonly id: string;
    readonly reason: string;
  }[];
}

const scopeCommands = (manifest: Manifest) => ({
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

test('the command line offers the user scope commands to whoever may read users, from their signed-in identity', async ({
  testApp,
  app,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const manifestOf = async (session: typeof admin) => {
    const response = await session.fetch('/cli/manifest');
    expect(response.status).toBe(200);
    return ((await response.json()) as { data: Manifest }).data;
  };

  const administrator = await manifestOf(admin);
  expect(administrator.identity.actions).toContain('users/view');
  expect(administrator.identity.actions).toEqual(
    expect.arrayContaining([
      'mail.workspace/use',
      'mail.workspace/send',
      'mail.team/view',
      'mail.team/process',
      'mail.admin/read',
    ]),
  );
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

  const reader = await manifestOf(
    await create('scopereader', ['member', 'user-reader']),
  );
  expect(reader.identity.actions).toContain('users/view');
  expect(scopeCommands(reader)).toEqual({
    offered: USER_SCOPE_COMMANDS,
    withheld: [],
  });

  const member = await manifestOf(await create('scopemember', ['member']));
  expect(member.identity.actions).not.toContain('users/view');
  expect(member.identity.actions).not.toContain('mail.workspace/use');
  expect(scopeCommands(member)).toEqual({
    offered: [],
    withheld: USER_SCOPE_COMMANDS.map((id) => `${id}:action`),
  });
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
                  actions: ['mail.admin/read', 'mail.admin/manage'],
                },
              },
            }
          : undefined,
      ),
  );

  for (const headers of [{ 'x-api-key': key }, { [runHeader]: run.id }]) {
    const response = await testApp.request('/cli/manifest', { headers });
    expect(response.status).toBe(200);
    const { data } = (await response.json()) as { data: Manifest };
    expect(data.identity.actions).toContain('mail.admin/read');
    expect(data.identity.actions).not.toContain('mail.admin/manage');
    const retry = await testApp.request('/mail/settings/submissions/1/retry', {
      method: 'POST',
      headers,
    });
    expect(retry.status).toBe(403);
  }
});
