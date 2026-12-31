import {
  createApiKeyScopes,
  ScopedApiKeys,
} from '@nocobase/app-plugin-api-keys/server';
import {
  authenticationToken,
  type Auth,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import {
  pagesPlugin,
  settingsPlugin,
  uiPlugin,
} from '@nocobase/app-plugin-authorization/server';
import { createAppPaths } from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { routeAcceptsScheme } from '@nocobase/app-server/router';
import {
  createAuthorization,
  permissionSetsPlugin,
  type PermissionGrant,
  type PermissionSet,
  type PermissionSetAssignment,
  type PermissionSetStore,
  type PermissionSetSubject,
} from '@nocobase/authorization';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';

import { MailAuthorizationProvider } from '../../server/providers/authorization.js';
import { mailApiRoutes } from '../helpers/api-routes.js';
import { mailServiceToken } from '../../server/tokens.js';
import type { MailService } from '../../server/types.js';

/** One role's grants, as the permission workspace would store them. */
class RoleStore implements PermissionSetStore {
  private readonly set: PermissionSet;
  private readonly assignment: PermissionSetAssignment = {
    id: 'role-member',
    subject: { type: 'user', id: 'member' },
    permissionSet: 'role',
  };
  public constructor(grants: readonly PermissionGrant[]) {
    this.set = { key: 'role', grants };
  }
  public async list(): Promise<readonly PermissionSet[]> {
    return [this.set];
  }
  public async get(key: string): Promise<PermissionSet | undefined> {
    return key === this.set.key ? this.set : undefined;
  }
  public async create(set: PermissionSet): Promise<PermissionSet> {
    return set;
  }
  public async update(
    _key: string,
    set: PermissionSet,
  ): Promise<PermissionSet> {
    return set;
  }
  public async delete(): Promise<void> {}
  public async assign(
    assignment: PermissionSetAssignment,
  ): Promise<PermissionSetAssignment> {
    return assignment;
  }
  public async revoke(): Promise<void> {}
  public async listAssignments(): Promise<readonly PermissionSetAssignment[]> {
    return [this.assignment];
  }
  public async findAssignments(
    subjects: readonly PermissionSetSubject[],
  ): Promise<readonly PermissionSetAssignment[]> {
    return subjects.some(
      (subject) => subject.type === 'user' && subject.id === 'member',
    )
      ? [this.assignment]
      : [];
  }
  public withTransaction(): PermissionSetStore {
    return this;
  }
}

async function mailAuthorization(grants: readonly PermissionGrant[]) {
  const authorization = createAuthorization({
    plugins: [
      permissionSetsPlugin({ store: new RoleStore(grants) }),
      pagesPlugin(),
      settingsPlugin(),
      uiPlugin(),
    ],
  }) as unknown as AppAuthorization;
  const registration = new ServiceContainer();
  registration.instance(authorizationToken, authorization);
  await new MailAuthorizationProvider({
    container: registration,
  } as AppPluginApplication).boot();
  return authorization;
}

async function roleRouter(
  grants: readonly PermissionGrant[],
  mail: Partial<MailService> = {},
  /** The scheme of the issued credential the caller holds, such as an Agent's run token, instead of a session. */
  credential?: string,
): Promise<Hono> {
  const authorization = await mailAuthorization(grants);
  const container = new ServiceContainer();
  container.instance(authenticationToken, {
    required: () => async (context, next) => {
      context.set('auth', {
        user: { id: 'member' },
        session: { token: 'test-session' },
      });
      // What the authentication does with an issued credential.
      if (credential && !routeAcceptsScheme(context, credential))
        return context.json(
          { error: { reason: 'CREDENTIAL_NOT_ACCEPTED' } },
          403,
        );
      await next();
    },
  } as Auth);
  container.instance(authorizationToken, {
    ...authorization,
    middleware: () => async (context, next) => {
      context.set(
        'authz',
        authorization.for({ principal: { type: 'user', id: 'member' } }),
      );
      await next();
    },
  } as unknown as AppAuthorization);
  container.instance(mailServiceToken, service(mail));
  const contribution = await mailApiRoutes.createRouter({
    appName: 'test',
    publicBasePath: '',
    config: {
      get: (key: string) =>
        key === 'mail'
          ? { providers: {}, logRetentionDays: 90 }
          : { name: 'test', publicOrigin: 'https://mail.example.com' },
    },
    paths: createAppPaths({ rootDir: '/missing' }),
    router: new Hono(),
    container,
  });
  const router = new Hono();
  router.route('/api', contribution);
  return router;
}

const post = { method: 'POST' };
const batch = {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    action: 'markRead',
    items: [{ accountId: 'account-2', messageId: 'message-2' }],
  }),
};

/** Every route a Team mail or Mail settings grant guards, and the level it needs. */
const RESTRICTED: readonly (readonly [
  string,
  RequestInit,
  'read' | 'write' | 'configure',
])[] = [
  ['/api/mail/management/accounts', {}, 'read'],
  ['/api/mail/management/messages', {}, 'read'],
  ['/api/mail/management/accounts/account-2/messages/message-2', {}, 'read'],
  ['/api/mail/management/messages/batchApply', batch, 'write'],
  ['/api/mail/settings/overview', {}, 'read'],
  ['/api/mail/settings/accounts', {}, 'read'],
  ['/api/mail/settings/syncRuns', {}, 'read'],
  ['/api/mail/settings/submissions', {}, 'read'],
  ['/api/mail/settings/syncRuns/run-2/retry', post, 'write'],
  ['/api/mail/settings/syncRuns/run-2/cancel', post, 'write'],
  ['/api/mail/settings/submissions/submission-2/retry', post, 'write'],
  ['/api/mail/settings/submissions/submission-2/cancel', post, 'write'],
  ['/api/mail/settings/providers', post, 'configure'],
  ['/api/mail/settings/providers/gmail', { method: 'PATCH' }, 'configure'],
  ['/api/mail/settings/providers/gmail', { method: 'DELETE' }, 'configure'],
  ['/api/mail/settings/runtime', { method: 'PATCH' }, 'configure'],
];

/** 403, or `allowed` for anything past the permission check, such as a 404 for a message the fake service lacks. */
const outcome = (status: number) =>
  status === 401 || status === 403 ? status : 'allowed';

const grant = (type: string, id: string, ...actions: string[]) => ({
  resource: { type, id },
  actions: actions.map((action) => ({ action })),
});

describe('[SEC] Mail permissions registered with the authorization plugin', () => {
  it('registers workspace, team and admin actions on their respective surfaces', async () => {
    const authorization = await mailAuthorization([]);
    expect(authorization.resources.get('mail.workspace')).toMatchObject({
      surface: 'app',
      usedOn: ['mail.workspace'],
      actions: { use: { agentDefault: true }, send: { risk: 'sensitive' } },
    });
    expect(authorization.resources.get('mail.team')).toMatchObject({
      surface: 'app',
      usedOn: ['mail.team'],
      actions: {
        view: { agentDefault: true },
        process: {
          description: expect.objectContaining({
            key: 'access.team.actions.processDescription',
          }),
        },
      },
    });
    expect(authorization.resources.get('mail.admin')).toMatchObject({
      surface: 'settings',
      usedOn: ['settings.mail'],
      actions: {
        read: expect.anything(),
        manage: {
          risk: 'sensitive',
          description: expect.objectContaining({
            key: 'access.settings.actions.manageDescription',
          }),
        },
      },
    });
    expect(authorization.resources.get('mail.settings')).toMatchObject({
      surface: 'settings',
      usedOn: ['settings.mail'],
      actions: {
        manage: {
          risk: 'high',
          description: expect.objectContaining({
            key: 'access.configuration.actions.manageDescription',
          }),
        },
      },
    });
  });

  it('covers secrets and server addresses with their own permission, apart from retrying jobs', async () => {
    const router = await roleRouter([
      grant('resource', 'mail.settings', 'manage'),
    ]);
    for (const [path, init, level] of RESTRICTED) {
      const response = await router.request(path, init);
      expect({ path, status: outcome(response.status) }).toEqual({
        path,
        status: level === 'configure' ? 'allowed' : 403,
      });
    }
  });

  it("takes an Agent's run token on the settings its person holds, the changes included", async () => {
    const router = await roleRouter(
      [grant('resource', 'mail.admin', 'read', 'manage')],
      {},
      'runToken',
    );
    for (const [path, init, level] of RESTRICTED.filter(([path]) =>
      path.startsWith('/api/mail/settings/'),
    )) {
      const response = await router.request(path, init);
      expect({ path, status: outcome(response.status) }).toEqual({
        path,
        // The overview keeps the deployment's server addresses from an Agent.
        status:
          level === 'configure' || path.endsWith('/overview') ? 403 : 'allowed',
      });
    }
  });

  it('imports legacy team and settings grants for keys but lets a key hold management it was given', async () => {
    const team = grant('resource', 'mail.team', 'view', 'process');
    const read = grant('resource', 'mail.admin', 'read');
    const admin = grant('resource', 'mail.admin', 'read', 'manage');
    const authorization = await mailAuthorization([team, admin]);
    expect(
      authorization.settings.grant('mail.admin', ['read', 'manage']),
    ).toEqual(admin);
    const identity = { principal: { type: 'user', id: 'member' } };
    const keys = new ScopedApiKeys({
      auth: { pluginApi: vi.fn() },
      connection: vi.fn(),
      scopes: createApiKeyScopes(),
      authorization: () => authorization,
    });
    await expect(
      keys.checkPermissions(
        {
          grants: [
            grant('mail', 'mail.management', 'view', 'process'),
            grant('settings', 'mail.admin', 'read'),
          ],
        },
        identity,
      ),
    ).resolves.toEqual({ grants: [team, read] });

    const manage = grant('settings', 'mail.admin', 'manage');
    await expect(
      keys.checkPermissions({ grants: [manage] }, identity),
    ).resolves.toEqual({
      grants: [grant('resource', 'mail.admin', 'manage')],
    });
  });

  it('rejects every restricted route for a role that only holds page grants', async () => {
    const router = await roleRouter([
      grant('page', 'mail.workspace', 'access'),
      grant('page', 'mail.team', 'access'),
      grant('page', 'settings.mail', 'access'),
    ]);
    for (const [path, init] of RESTRICTED) {
      const response = await router.request(path, init);
      expect({ path, status: response.status }).toEqual({ path, status: 403 });
    }
    expect((await router.request('/api/mail/messages')).status).toBe(403);
    expect((await router.request('/api/mail/messages/count')).status).toBe(403);
    expect((await router.request('/api/me/mail/accounts')).status).toBe(403);
  });

  it('requires workspace use for every personal mailbox route, so a role without it cannot connect or sync', async () => {
    const json = (method: string, body: object = {}) => ({
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const personal: readonly (readonly [string, RequestInit])[] = [
      ['/api/me/mail/providers', {}],
      ['/api/me/mail/accounts', {}],
      ['/api/me/mail/accounts/connect', json('POST')],
      ['/api/me/mail/authorizations', json('POST')],
      ['/api/me/mail/accounts/account-1', json('PATCH')],
      ['/api/me/mail/accounts/account-1', { method: 'DELETE' }],
      ['/api/me/mail/accounts/account-1/sync', json('POST')],
      ['/api/me/mail/accounts/account-1/previewSyncFolders', json('POST')],
      ['/api/me/mail/accounts/account-1/folders', {}],
      ['/api/me/mail/accounts/account-1/identities', {}],
      ['/api/me/mail/accounts/account-1/signatures', {}],
      ['/api/me/mail/syncRuns/run-1', {}],
      ['/api/me/mail/templates', {}],
      ['/api/me/mail/templates', json('POST')],
      ['/api/me/mail/labels', {}],
      ['/api/me/mail/labels', json('POST')],
    ];
    const connectAccount = vi.fn();
    const startAuthorization = vi.fn();
    const startSync = vi.fn();
    const mail = { connectAccount, startAuthorization, startSync };
    for (const grants of [
      [],
      [grant('resource', 'mail.workspace', 'send')],
      [grant('resource', 'mail.team', 'view', 'process')],
    ]) {
      const router = await roleRouter(grants, mail);
      for (const [path, init] of personal) {
        const response = await router.request(path, init);
        expect({ path, method: init.method, status: response.status }).toEqual({
          path,
          method: init.method,
          status: 403,
        });
      }
    }
    expect(connectAccount).not.toHaveBeenCalled();
    expect(startAuthorization).not.toHaveBeenCalled();
    expect(startSync).not.toHaveBeenCalled();
    const use = await roleRouter([grant('resource', 'mail.workspace', 'use')]);
    expect((await use.request('/api/me/mail/providers')).status).toBe(200);
    expect((await use.request('/api/me/mail/accounts')).status).toBe(200);
  });

  it('blocks a personal API key before handling a mailbox’s credentials', async () => {
    const router = await roleRouter([
      grant('resource', 'mail.admin', 'manage'),
      grant('resource', 'mail.settings', 'manage'),
    ]);
    for (const path of [
      '/api/me/mail/accounts/connect',
      '/api/me/mail/authorizations',
    ]) {
      const response = await router.request(path, {
        method: 'POST',
        headers: { 'x-api-key': 'test-session' },
      });
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({
        error: { reason: 'API_KEY_SESSION_FORBIDDEN' },
      });
    }
  });

  it('lets a role re-granted read only view, while batch actions, retries and cancellations stay 403', async () => {
    const router = await roleRouter([
      grant('resource', 'mail.team', 'view'),
      grant('resource', 'mail.admin', 'read'),
    ]);
    for (const [path, init, level] of RESTRICTED) {
      const response = await router.request(path, init);
      expect({ path, status: outcome(response.status) }).toEqual({
        path,
        status: level === 'read' ? 'allowed' : 403,
      });
    }
    expect((await router.request('/api/mail/messages')).status).toBe(403);
  });

  it('lets process and manage act, but not see, without the read level', async () => {
    const manageManagedSubmission = vi.fn<
      MailService['retryManagedSubmission']
    >(async () => submission());
    const router = await roleRouter(
      [
        grant('resource', 'mail.team', 'process'),
        grant('resource', 'mail.admin', 'manage'),
      ],
      { retryManagedSubmission: manageManagedSubmission },
    );
    for (const [path, init, level] of RESTRICTED) {
      const response = await router.request(path, init);
      expect({ path, status: outcome(response.status) }).toEqual({
        path,
        status: level === 'write' ? 'allowed' : 403,
      });
    }
    expect(manageManagedSubmission).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: 'member' }),
      'submission-2',
    );
  });

  it("marks other members' logs manageable only with manage", async () => {
    const listManagedSyncRunsPage = vi.fn<
      MailService['listManagedSyncRunsPage']
    >(async () => ({ items: [], total: 0 }));
    for (const actions of [['read'], ['read', 'manage']]) {
      const router = await roleRouter(
        [grant('resource', 'mail.admin', ...actions)],
        { listManagedSyncRunsPage },
      );
      await router.request('/api/mail/settings/syncRuns');
      expect(listManagedSyncRunsPage).toHaveBeenLastCalledWith(
        expect.anything(),
        undefined,
        20,
        {},
        actions.includes('manage'),
      );
    }
  });

  it('separates workspace access and sending before input validation', async () => {
    const use = await roleRouter([grant('resource', 'mail.workspace', 'use')]);
    const send = await roleRouter([
      grant('resource', 'mail.workspace', 'send'),
    ]);
    expect((await use.request('/api/mail/messages')).status).toBe(200);
    expect((await send.request('/api/mail/messages')).status).toBe(403);
    for (const path of [
      '/api/mail/messages/send',
      '/api/mail/messages/sendBulk',
    ]) {
      const invalid = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      };
      expect((await use.request(path, invalid)).status).toBe(403);
      expect((await send.request(path, invalid)).status).toBe(400);
    }
    for (const action of ['retry', 'cancel']) {
      expect(
        (await use.request('/api/mail/submissions/id/' + action, post)).status,
      ).toBe(403);
    }
  });
});

function submission(): import('../../shared/mail.js').MailManagedSubmissionView {
  return {
    id: 'submission-2',
    accountId: 'account-2',
    status: 'pending',
    recipientCount: 1,
    createdAt: '2026-09-06T08:00:00.000Z',
    updatedAt: '2026-09-06T08:00:00.000Z',
  };
}

function syncRun(): import('../../shared/mail.js').MailSyncRunView {
  return {
    id: 'run-2',
    accountId: 'account-2',
    mode: 'incremental',
    phase: 'completed',
    status: 'cancelled',
    policy: { batchSize: 100 },
    processedMessages: 0,
    processedPages: 0,
    createdAt: '2026-09-06T08:00:00.000Z',
    updatedAt: '2026-09-06T08:00:00.000Z',
  };
}

function service(overrides: Partial<MailService>): MailService {
  return new Proxy(
    {
      listAccounts: async () => [],
      listMessages: async () => ({ items: [], total: 0 }),
      listProviders: async () => [],
      countAccountsByProvider: async () => [],
      listAdminAccounts: async () => [],
      listTeamAccounts: async () => [],
      listManagedSyncRunsPage: async () => ({ items: [], total: 0 }),
      listManagedSubmissionsPage: async () => ({ items: [], total: 0 }),
      listManagedMessages: async () => ({ items: [], total: 0 }),
      getManagedMessage: async () => undefined,
      manageMessages: async () => ({ items: [], succeeded: 0, failed: 0 }),
      retryManagedSyncRun: async () => syncRun(),
      cancelManagedSyncRun: async () => syncRun(),
      retryManagedSubmission: async () => submission(),
      cancelManagedSubmission: async () => submission(),
      ...overrides,
    } as Record<string, unknown>,
    {
      get(target, property: string) {
        if (property in target) return target[property];
        throw new Error(`Unexpected Mail service call: ${property}`);
      },
    },
  ) as unknown as MailService;
}
