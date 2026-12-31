import { setImmediate } from 'node:timers/promises';

import { createTestApp } from '@nocobase/app-testing/server';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  userAccountEventsToken,
  userManagementServiceToken,
  type UserAccountEvent,
} from '@nocobase/app-plugin-users/server/tokens';
import { databaseManagerToken } from '@nocobase/db';
import { expect, it, vi } from 'vitest';
import { demoDataToken } from '../../server/tokens.js';
import { createStandaloneServer } from '../helpers/minimal-app.js';
import { createDemoDataset } from '../../skills/nocobase-app-plugin-demo-mode/assets/minimal-demo/server/demo/dataset.js';
import { createDemoBusiness } from '../../skills/nocobase-app-plugin-demo-mode/assets/minimal-demo/server/demo/business.js';

it('broadcasts a disabled account when reset retires a demo identity', async () => {
  const app = await createTestApp({
    createServer: createStandaloneServer,
    config: { demoMode: { enabled: true } },
  });
  try {
    const container = app.application.container;
    const demo = container.resolve(demoDataToken);
    const users = container.resolve(userManagementServiceToken);
    const listener = vi.fn<(event: UserAccountEvent) => void>();
    container.resolve(userAccountEventsToken).subscribe(listener);
    let userId: string | undefined;
    demo.register({
      id: 'project-demo',
      languages: ['en-US', 'zh-CN'],
      accounts: () => [],
      async clear() {},
      async generate(context) {
        if (context.language === 'en-US') {
          userId = await context.createAccount({
            username: 'demo_visitor',
            name: 'Demo Visitor',
            email: 'visitor@example.test',
            password: 'Visitor123!',
          });
        }
      },
    });
    await demo.importNow('admin', 'en-US');
    const accountId = userId!;
    expect(accountId).toBeTruthy();
    await expect(users.get(accountId)).resolves.toMatchObject({
      disabledAt: null,
    });

    await demo.reset(undefined, 'zh-CN', { wait: true });
    await setImmediate();
    await expect(users.get(accountId)).resolves.toMatchObject({
      disabledAt: expect.any(Date),
    });
    expect(listener).toHaveBeenCalledExactlyOnceWith({
      type: 'disabled',
      userId: accountId,
      actorId: null,
      occurredAt: expect.any(String),
    });
  } finally {
    await app.close();
  }
});

it('runs the published non-AI example through authorized HTTP, visitor entry and repeatable cleanup', async () => {
  const app = await createTestApp({
    createServer: createStandaloneServer,
    config: { demoMode: { enabled: true } },
  });
  try {
    const container = app.application.container;
    const users = container.resolve(userManagementServiceToken);
    const authz = container.resolve(authorizationToken);
    await authz.permissionSets.create({
      key: 'demo.manager',
      grants: [
        {
          resource: { type: 'resource', id: 'demoMode.data' },
          actions: [{ action: 'read' }, { action: 'manage' }],
        },
        {
          resource: { type: 'resource', id: 'demoMode.configuration' },
          actions: [{ action: 'read' }, { action: 'manage' }],
        },
      ],
    });
    const admin = await users.create({
      username: 'demo_manager',
      name: 'Demo manager',
      email: 'manager@example.com',
      password: 'Manager123!',
      roleScopes: { app: ['demo.manager'] },
    });
    // Home entry and ordinary accounts are available before any dataset generation.
    const home = await app.request('/demoMode/accounts/signInDefault', {
      method: 'POST',
      headers: { origin: 'http://localhost' },
    });
    expect(home.status).toBe(200);
    expect(await home.json()).toEqual({ data: { signedIn: true } });
    const rootSession = await (
      await app.request('/auth/get-session', {
        headers: {
          cookie: home.headers
            .getSetCookie()
            .map((value) => value.split(';')[0])
            .join('; '),
        },
      })
    ).json();
    expect(
      (await authz.permissionSets.listAssignments()).some(
        (assignment) =>
          assignment.subject.id === rootSession.user.id &&
          authz.permissionSets.protection(assignment.permissionSet)
            ?.unrestricted,
      ),
    ).toBe(true);
    const entries = await (await app.request('/demoMode/accounts')).json();
    expect(entries.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          username: rootSession.user.username,
          role: 'root',
          roleTitles: [
            {
              key: 'permissionSets.builtIn.root',
              ns: '@nocobase/app-plugin-authorization',
              defaultValue: 'root',
            },
          ],
        }),
        expect.objectContaining({
          username: admin.username,
          role: 'demo.manager',
        }),
      ]),
    );
    const chineseEntries = await (
      await app.request('/demoMode/accounts', {
        headers: { 'accept-language': 'zh-CN' },
      })
    ).json();
    expect(chineseEntries.data).toContainEqual(
      expect.objectContaining({
        username: rootSession.user.username,
        role: 'root',
        roleTitles: [
          {
            key: 'permissionSets.builtIn.root',
            ns: '@nocobase/app-plugin-authorization',
            defaultValue: 'root',
          },
        ],
      }),
    );
    const documentation = await app.request('/swagger', {
      headers: {
        cookie: home.headers
          .getSetCookie()
          .map((value) => value.split(';')[0])
          .join('; '),
      },
    });
    expect(documentation.status).toBe(200);
    const document = await documentation.json();
    expect(findUndeclaredApiRoutes(app.application.apiRouter!)).toEqual([]);
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(
      document.components.schemas.DemoModeSignInAccount.properties.roleTitles,
    ).toMatchObject({ type: 'array' });
    expect(
      Object.entries(document.paths).find(([path]) =>
        path.endsWith('/api/demoMode/accounts/signInDefault'),
      )?.[1],
    ).toMatchObject({
      post: {
        operationId: 'demoModeSignInDefaultAccount',
        security: [],
      },
    });
    const signInAs = (email: string, password: string) =>
      app.request('/auth/sign-in/email', {
        method: 'POST',
        headers: {
          origin: 'http://localhost',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });
    const signIn = await signInAs('manager@example.com', 'Manager123!');
    expect(signIn.status).toBe(200);
    const cookie = signIn.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ');
    const headers = {
      cookie,
      origin: 'http://localhost',
      'content-type': 'application/json',
    };
    const demo = container.resolve(demoDataToken);
    const dataset = createDemoDataset(
      createDemoBusiness(container.resolve(databaseManagerToken)),
    );
    const keeper = {
      username: 'demo_keeper',
      name: 'Demo administrator',
      email: 'keeper@example.com',
      password: 'Keeper123!',
    };
    let keeperId: string | undefined;
    let fail: 'clear' | 'generate' | undefined;
    demo.register({
      ...dataset,
      languages: ['en-US', 'zh-CN'],
      async clear(context) {
        await dataset.clear(context);
        if (fail === 'clear') throw new Error('cleanup failed');
      },
      async generate(context) {
        await dataset.generate!(context);
        // The retained account remains available even in a language that does not generate it.
        if (context.language === 'en-US') {
          await context.createPermissionSet({
            key: 'demo.control',
            grants: (await authz.permissionSets.get('demo.manager'))!.grants,
          });
          keeperId = await context.createAccount({
            ...keeper,
            permissionSets: ['demo.control'],
            roleScopes: { app: ['demo.members'] },
          });
        }
        if (fail === 'generate') throw new Error('generation failed');
      },
    });
    expect(
      (
        await app.request('/demoMode/data/reset', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{}',
        })
      ).status,
    ).toBe(401);
    const generated = await app.request('/demoMode/data/import', {
      method: 'POST',
      headers,
      body: JSON.stringify({ language: 'en-US' }),
    });
    expect(generated.status).toBe(200);
    await demo.whenIdle();
    expect(await demo.status()).toMatchObject({
      present: true,
      model: { enabled: false },
    });
    const switched = await app.request(
      '/demoMode/accounts/demo_manager/signIn',
      {
        method: 'POST',
        headers: { origin: 'http://localhost' },
      },
    );
    expect(switched.status).toBe(200);
    const before = await demo.status();
    for (const entry of [home, switched]) {
      const quick = {
        ...headers,
        cookie: entry.headers
          .getSetCookie()
          .map((value) => value.split(';')[0])
          .join('; '),
      };
      const status = await (
        await app.request('/demoMode/data', { headers: quick })
      ).json();
      expect(status.data.canManage).toBe(false);
      expect(
        status.data.accounts.every(
          (account: { password: string }) => account.password === '',
        ),
      ).toBe(true);
      expect(
        (await app.request('/auth/list-sessions', { headers: quick })).status,
      ).toBe(403);
      const config = await (
        await app.request('/demoMode/configuration', { headers: quick })
      ).json();
      expect(config.data.canManage).toBe(false);
      const localized = Object.values(status.data.accountsByLanguage).flat();
      expect(localized.length).toBeGreaterThan(0);
      for (const account of localized)
        expect(account).toMatchObject({ password: '' });
      for (const action of [
        'data/clear',
        'data/reset',
        'data/import',
        'configuration/chat',
        'configuration/mocks',
        'configuration/collections',
      ]) {
        const response = await app.request('/demoMode/' + action, {
          method: action.startsWith('data/') ? 'POST' : 'PUT',
          headers: quick,
          body: '{}',
        });
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({
          error: {
            code: 403,
            status: 'PERMISSION_DENIED',
            reason: 'DEMO_PASSWORD_REQUIRED',
            domain: 'demoMode',
            message:
              'Sign in with a password to manage demo data or configuration.',
          },
        });
      }
      expect(await demo.status()).toEqual(before);
    }
    for (const path of ['/demoMode/data', '/demoMode/configuration']) {
      expect(await (await app.request(path, { headers })).json()).toMatchObject(
        { data: { canManage: true } },
      );
    }
    const policy = await (
      await app.request('/demoMode/configuration', { headers })
    ).json();
    expect(
      (
        await app.request('/demoMode/configuration/collections', {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            expectedRevision: policy.data.revision,
            value: [],
          }),
        })
      ).status,
    ).toBe(200);
    const visitor = await app.request('/demoMode/accounts/demo_alex/signIn', {
      method: 'POST',
      headers: { origin: 'http://localhost' },
    });
    expect(visitor.status).toBe(200);
    const visitorHeaders = {
      cookie: visitor.headers
        .getSetCookie()
        .map((value) => value.split(';')[0])
        .join('; '),
      origin: 'http://localhost',
      'content-type': 'application/json',
    };
    const keeperSignIn = await signInAs(keeper.email, keeper.password);
    expect(keeperSignIn.status).toBe(200);
    const keeperHeaders = {
      ...headers,
      cookie: keeperSignIn.headers
        .getSetCookie()
        .map((value) => value.split(';')[0])
        .join('; '),
    };
    const retainedId = keeperId;
    const keeperAssignments = () =>
      authz.permissionSets
        .listAssignments()
        .then((assignments) =>
          assignments.filter(
            (assignment) => assignment.subject.id === retainedId,
          ),
        );
    const assignments = await keeperAssignments();
    expect(assignments).toHaveLength(2);
    const tasks = await app.request('/demoProjects/tasks', {
      headers: visitorHeaders,
    });
    expect(tasks.status).toBe(200);
    expect(await tasks.json()).toMatchObject({
      data: [{ title: 'Review the first issue' }],
    });
    expect(
      (
        await app.request('/demoMode/data/reset', {
          method: 'POST',
          headers: visitorHeaders,
          body: '{}',
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await app.request('/demoMode/data/reset', {
          method: 'POST',
          headers,
          body: '{}',
        })
      ).status,
    ).toBe(200);
    await demo.whenIdle();
    expect(
      await app.connection.query.selectFrom('demotasks').selectAll().execute(),
    ).toHaveLength(2);
    expect(
      (await app.request('/demoProjects/tasks', { headers: visitorHeaders }))
        .status,
    ).toBe(200);
    // Clear twice through the retained administrator's real session, independent of the original importer.
    for (let count = 0; count < 2; count++) {
      expect(
        (
          await app.request('/demoMode/data/clear', {
            method: 'POST',
            headers: keeperHeaders,
          })
        ).status,
      ).toBe(200);
      expect(await keeperAssignments()).toEqual(assignments);
    }
    expect((await signInAs(keeper.email, keeper.password)).status).toBe(200);
    expect((await signInAs('alex@example.com', 'DemoAlex123!')).status).toBe(
      403,
    );
    expect(
      await (
        await app.request('/auth/get-session', { headers: visitorHeaders })
      ).json(),
    ).toBeNull();
    expect(
      (await authz.permissionSets.listAssignments('demo.members')).map(
        (assignment) => assignment.subject.id,
      ),
    ).toEqual([retainedId]);
    expect(
      await app.connection.query.selectFrom('demotasks').selectAll().execute(),
    ).toHaveLength(0);
    expect(
      (
        await app.request('/demoMode/data/import', {
          method: 'POST',
          headers: keeperHeaders,
          body: JSON.stringify({ language: 'zh-CN' }),
        })
      ).status,
    ).toBe(200);
    await demo.whenIdle();
    expect(await demo.status()).toMatchObject({
      state: 'ready',
      language: 'zh-CN',
    });
    expect(await keeperAssignments()).toEqual(assignments);
    await demo.reset(String(admin.id), 'en-US', { wait: true });
    expect(keeperId).toBe(retainedId);
    expect(await keeperAssignments()).toEqual(assignments);
    expect((await demo.status()).accounts).toHaveLength(2);
    expect(
      await app.connection.query
        .selectFrom('user')
        .select('id')
        .where('username', '=', keeper.username)
        .execute(),
    ).toEqual([{ id: retainedId }]);
    // A different administrator initiates reset; failure before generation must persist that actor for scheduled retries.
    fail = 'clear';
    await expect(
      demo.reset(retainedId, 'en-US', { wait: true }),
    ).rejects.toThrow('cleanup failed');
    fail = 'generate';
    await expect(
      demo.reset(undefined, 'en-US', { wait: true }),
    ).rejects.toThrow('generation failed');
    expect(
      await app.connection.query.selectFrom('demotasks').selectAll().execute(),
    ).toEqual([]);
    expect(await keeperAssignments()).toEqual(assignments);
    expect((await signInAs(keeper.email, keeper.password)).status).toBe(200);
    fail = undefined;
    expect(
      (
        await app.request('/demoMode/data/import', {
          method: 'POST',
          headers: keeperHeaders,
          body: '{}',
        })
      ).status,
    ).toBe(200);
    await demo.whenIdle();
    expect((await demo.status()).state).toBe('ready');
    expect(keeperId).toBe(retainedId);
  } finally {
    await app.close();
  }
});

it.each([true, false])(
  'limits passphrase resets across browser sessions (configured: %s)',
  async (configured) => {
    const password = 'test reset only';
    const app = await createTestApp({
      createServer: createStandaloneServer,
      config: {
        demoMode: {
          enabled: true,
          ...(configured && { resetPassphrase: password }),
        },
      },
    });
    try {
      const container = app.application.container;
      const demo = container.resolve(demoDataToken);
      demo.register(
        createDemoDataset(
          createDemoBusiness(container.resolve(databaseManagerToken)),
        ),
      );
      async function enter() {
        const response = await app.request('/demoMode/accounts/signInDefault', {
          method: 'POST',
          headers: { origin: 'http://localhost' },
        });
        return {
          origin: 'http://localhost',
          'content-type': 'application/json',
          cookie: response.headers
            .getSetCookie()
            .map((value) => value.split(';')[0])
            .join('; '),
        };
      }
      const headers = await enter();
      const reset = async (input: string, session = headers) =>
        (
          await app.request('/demoMode/data/resetWithPassphrase', {
            method: 'POST',
            headers: session,
            body: JSON.stringify({ password: input }),
          })
        ).json();
      const status = await (
        await app.request('/demoMode/data', { headers })
      ).json();
      expect(status.data.canResetWithPassphrase).toBe(configured);
      expect(JSON.stringify(status)).not.toContain(password);
      if (!configured) {
        expect((await reset(password)).error.reason).toBe(
          'DEMO_RESET_DISABLED',
        );
        return;
      }
      expect((await reset('wrong')).error.reason).toBe('DEMO_RESET_INVALID');
      const response = await reset(password);
      expect(response.data).toMatchObject({
        canManage: false,
        canResetWithPassphrase: true,
      });
      expect(JSON.stringify(response)).not.toContain(password);
      await demo.whenIdle();
      expect((await demo.status()).present).toBe(true);
      for (let i = 0; i < 4; i++)
        expect((await reset('wrong')).error.reason).toBe('DEMO_RESET_INVALID');
      expect((await reset('wrong')).error.reason).toBe('DEMO_RESET_LOCKED');
      expect((await reset(password, await enter())).error.reason).toBe(
        'DEMO_RESET_LOCKED',
      );
    } finally {
      await app.close();
    }
  },
);
