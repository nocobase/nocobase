/**
 * The production route contribution with scoped API keys: the command manifest accepts them and carries the key's
 * scope into the caller the gate is asked about, the admin API accepts them only where a settings check decides everything, and refuses them on
 * what a person does for themselves.
 */
import {
  adminRoutes,
  agentsGuards,
  domainRouter,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { Auth, authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { createAppPaths } from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { KeyScope } from '@nocobase/authorization/core';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono, type MiddlewareHandler } from 'hono';
import { every } from 'hono/combine';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  BUSINESS_ACTIONS,
  KEY_SCOPE_GROUPS,
  SETTINGS_ACTIONS,
} from '../shared/access.js';
import {
  AGENTS_VIEW_ACTION,
  type CallerIdentity,
} from '../server/core/callers/index.js';
import { apiRoutes } from './helpers/api-routes.js';
import { agentsAccessToken, agentsToken } from '../server/tokens.js';
import { createCliApp } from './cli-app.js';
import { createHarness, skillMd, type Harness } from './harness.js';

const keyScope: KeyScope = {
  keyId: 'key-1',
  // What the key scope group of agents reads: agents and skills.
  allows: (resource, action) =>
    resource.type === 'resource' &&
    (resource.id === 'agents.agents' || resource.id === 'agents.skills') &&
    action === 'read',
  objects: () => 'all',
  permissions: [
    { resource: { type: 'resource', id: 'agents.agents' }, actions: ['read'] },
    { resource: { type: 'resource', id: 'agents.skills' }, actions: ['read'] },
  ],
};

/** Authorization identifies both scoped keys and keys that follow their owner. */
function fakeAuthorization(): { middleware(): MiddlewareHandler } {
  return {
    middleware: () => async (context, next) => {
      const scoped = context.req.header('x-test-scoped') === 'yes';
      const scope = scoped
        ? keyScope
        : context.req.header('x-app-key')
          ? { ...keyScope, allows: () => true }
          : undefined;
      context.set('authz', {
        identity: {
          principal: { type: 'user', id: 'alice' },
          ...(scope ? { keyScope: scope } : {}),
        },
        can: ({
          resource,
          action,
        }: {
          resource: { type: string; id: string };
          action: string;
        }) =>
          Promise.resolve(
            context.req.header('x-test-member') !== 'yes' &&
              (!scope || scope.allows(resource, action)),
          ),
      } as never);
      await next();
    },
  };
}

let h: Harness;
let container: ServiceContainer;
let router: Hono;
let api: Hono;
let authentication: Auth;
let seen: CallerIdentity[];

beforeEach(async () => {
  h = await createHarness();
  seen = [];
  h.services.gate.set({
    allowed: (identity) => {
      seen.push(identity);
      return Promise.resolve(new Set<string>());
    },
  });
  authentication = new Auth({
    connection: h.database.connection(),
    secret: 'agents-routes-test-secret-at-least-32-characters',
    baseURL: 'http://example.test',
  });
  vi.spyOn(authentication, 'getSession').mockImplementation((headers) => {
    const now = new Date();
    return Promise.resolve({
      user: {
        id: 'alice',
        name: 'Alice',
        email: 'alice@example.test',
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      },
      session: {
        id: 's',
        token: headers.get('x-api-key') ?? headers.get('x-app-key') ?? 't',
        userId: 'alice',
        expiresAt: new Date(Date.now() + 60_000),
        createdAt: now,
        updatedAt: now,
      },
    });
  });
  authentication.addScopedCredentialCheck(
    (_session, request) => request.headers.get('x-test-scoped') === 'yes',
  );
  container = new ServiceContainer();
  container.instance(authenticationToken, authentication);
  container.instance(authorizationToken, fakeAuthorization() as never);
  container.instance(agentsToken, h.services);
  router = new Hono();
  const app: AppPluginApplication = {
    appName: 'main',
    publicBasePath: '',
    config: { app: { name: 'main', publicBasePath: '' } },
    paths: createAppPaths({ rootDir: '/tmp/agents-routes' }),
    router,
    container,
  };
  api = await apiRoutes.createRouter(app);
  router.route('/api', api);
});
afterEach(() => h.close());

const scoped = { 'x-test-scoped': 'yes', 'x-api-key': 'k' };

describe('scoped API keys', () => {
  it('restricts all-run usage in ejected routes that accept a person or a scoped key', async () => {
    const { usageOfAll } = adminRoutes.adminRequestHelpers(
      h.services,
      container,
    );
    const legacy = domainRouter().get(
      '/agents/usage',
      agentsGuards(container).personOrScopedKey,
      async (c) => c.json({ allRuns: await usageOfAll(adminRoutes.caller(c)) }),
    );
    for (const [headers, allRuns] of [
      [{ 'x-test-member': 'yes' }, false],
      [scoped, false],
      [{}, true],
    ] as const) {
      const result = await legacy.request('/agents/usage', { headers });
      expect(result.status).toBe(200);
      expect(await result.json()).toEqual({ allRuns });
    }
  });

  it('requires a sign-in for personal runtimes, and takes a key for the application’s', async () => {
    const post = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    };
    for (const [surface, status] of [
      ['me', 403],
      ['settings', 201],
    ] as const) {
      const path = `/api/${surface}/agents/runners/registrationTokens`;
      expect((await router.request(path, post)).status).toBe(201);
      expect(
        (
          await router.request(path, {
            ...post,
            headers: { ...post.headers, 'x-app-key': 'k' },
          })
        ).status,
      ).toBe(status);
    }
    // A scoped key needs the action itself.
    for (const [path, method] of [
      ['/api/settings/agents/runners/registrationTokens', 'POST'],
      ['/api/agents/prices', 'PUT'],
      ['/api/agents/dist/downloadTokens', 'POST'],
    ]) {
      const refused = await router.request(path, {
        ...post,
        method,
        headers: { ...post.headers, ...scoped },
      });
      expect(refused.status).toBe(403);
      expect(await refused.json()).not.toMatchObject({
        error: { reason: 'SCOPED_KEY_FORBIDDEN' },
      });
    }
    const minted = await router.request('/api/agents/dist/downloadTokens', {
      ...post,
      headers: { ...post.headers, 'x-app-key': 'k' },
    });
    expect(minted.status).toBe(201);
  });

  it('reach the command manifest, and the caller carries the key scope', async () => {
    h.services.gate.set({
      allowed: (identity) => {
        seen.push(identity);
        return Promise.resolve(new Set([AGENTS_VIEW_ACTION]));
      },
    });
    const { app } = createCliApp(h.services, api, {
      authenticatePerson: every(
        authentication.required({ scopedKeys: true }),
        fakeAuthorization().middleware(),
      ),
    });
    const response = await app.request('/api/cli/manifest', {
      headers: scoped,
    });
    expect(response.status).toBe(200);
    const manifest = (await response.json()) as {
      data: { commands: { id: string }[] };
    };
    expect(manifest.data.commands.map((command) => command.id)).toContain(
      'agent:list',
    );
    expect(seen.at(-1)).toMatchObject({ kind: 'user', userId: 'alice' });
    expect(seen.at(-1)?.keyScope).toBe(keyScope);
    // The command itself takes the key.
    expect(
      (await router.request('/api/agents/available', { headers: scoped }))
        .status,
    ).toBe(200);

    expect((await app.request('/api/cli/manifest')).status).toBe(200);
    expect(seen.at(-1)?.keyScope).toBeUndefined();
  });

  it('reach agents within their scope, and nothing a person does for themselves', async () => {
    expect(
      (await router.request('/api/agents/skills', { headers: scoped })).status,
    ).toBe(200);
    expect(
      (await router.request('/api/agents/prices', { headers: scoped })).status,
    ).toBe(403);
    for (const path of ['', '/conversations', '/vocabulary']) {
      const response = await router.request(`/api/agents${path}`, {
        headers: scoped,
      });
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({
        error: { reason: 'SCOPED_KEY_FORBIDDEN', domain: 'authentication' },
      });
    }
    expect((await router.request('/api/me/agents/runs')).status).toBe(200);
    for (const path of [
      '/api/me/agents/runs',
      '/api/me/agents/runners',
      '/api/settings/agents/runners',
    ]) {
      expect((await router.request(path, { headers: scoped })).status).toBe(
        403,
      );
    }
    expect(
      (await router.request('/api/settings/agents', { headers: scoped }))
        .status,
    ).toBe(200);
    expect(
      (
        await router.request('/api/agents/demo', {
          method: 'PATCH',
          headers: scoped,
        })
      ).status,
    ).toBe(403);
  });
});

describe('an agent editing skills', () => {
  // The person, alice, may do everything; only what the agent was given bounds it.
  it.each([
    [[], undefined, 403, 403],
    [['agents.workspace/edit.related'], undefined, 200, 403],
    [['agents.workspace/edit.all'], undefined, 200, 200],
    [['agents.skills/manage'], undefined, 200, 200],
    // The same when the application resolves the person's level.
    [[], 'all', 403, 403],
    [['agents.workspace/edit.related'], 'all', 200, 403],
    [['agents.workspace/edit.all'], 'none', 403, 403],
  ] as const)(
    'given %j beside reading them, with the application answering %s, answers %i for its person’s skill and %i for another’s',
    async (given, level, own, another) => {
      h.services.gate.set({
        allowed: () =>
          Promise.resolve(new Set<string>(['agents.skills/read', ...given])),
      });
      if (level)
        container.instance(agentsAccessToken, {
          scopeOf: () => Promise.resolve(level),
        });
      const getSession = vi.mocked(authentication.getSession);
      const session = await getSession(new Headers());
      getSession.mockResolvedValue({
        ...session!,
        credential: {
          type: 'run',
          id: 'run-1',
          userId: 'alice',
          scheme: 'runToken',
          data: {
            run: { run: { id: 'run-1', actorUserId: 'alice' } },
            agent: { name: 'Editor' },
          },
        },
      });
      for (const [creator, status] of [
        ['alice', own],
        ['bob', another],
      ] as const) {
        const skill = await h.services.skills.create(creator, {
          content: skillMd(`review-${creator}`, 'How we review.'),
        });
        const send = (method: string, path: string, body: unknown) =>
          router.request(`/api/agents/skills/${skill.id}${path}`, {
            method,
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          });
        const saved = await send('PATCH', '', {
          content: skillMd(`review-${creator}`, 'How we review code.'),
          files: [],
          expectedRevision: 1,
        });
        const restored = await send('POST', '/versions/1/restore', {
          expectedRevision: 2,
        });
        expect([saved.status, restored.status]).toEqual(
          status === 200 ? [200, 200] : [403, 403],
        );
      }
    },
  );
});

describe('the permission groups for scoped keys', () => {
  it('name only pages, settings actions and business actions the plugin declares', () => {
    for (const group of KEY_SCOPE_GROUPS)
      for (const refs of Object.values(group.levels))
        for (const ref of refs ?? [])
          if (ref.kind === 'business')
            expect(BUSINESS_ACTIONS[ref.id] as readonly string[]).toContain(
              ref.action,
            );
          else
            expect(SETTINGS_ACTIONS[ref.id] as readonly string[]).toContain(
              ref.action,
            );
    expect(KEY_SCOPE_GROUPS.map((group) => group.id)).toEqual([
      'agents.agents',
      'agents.prices',
      'agents.runners',
      'agents.services',
    ]);
  });
});
