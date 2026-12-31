import { loggingToken } from '@nocobase/app-server/logging';
import { createAppPaths } from '@nocobase/app-server/config';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  ServiceContainer,
  type ServiceToken,
} from '@nocobase/service-provider';
import { Hono } from 'hono';
import { I18nRuntime } from '@nocobase/i18n';
import { createI18nMiddleware } from '@nocobase/i18n/server';
import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_MAIL_OAUTH_CALLBACK_PATH } from '../../server/config.js';
import { mailOAuthCallbackRoutes } from '../../server/callbacks/oauth-callback.js';
import { mailOAuthBrowserBindingCookieName } from '../../server/oauth-browser-binding.js';
import { mailServiceToken } from '../../server/tokens.js';
import type { MailService } from '../../server/types.js';
import type { Auth } from '@nocobase/app-plugin-authentication';
import serverLocales from '../../server/locales/index.js';

const warn = vi.fn();
describe('Mail OAuth callback route', () => {
  it('is public but requires a valid state value', async () => {
    const completeAuthorization = vi.fn<MailService['completeAuthorization']>(
      async () => ({
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'user@example.com',
        scopes: [],
        status: 'active',
      }),
    );
    const router = await createRouter(service({ completeAuthorization }));

    const missing = await router.request('/mail/oauth/callback');
    expect(missing.status).toBe(400);
    expect(await missing.json()).toMatchObject({
      error: {
        code: 400,
        status: 'INVALID_ARGUMENT',
        reason: 'MAIL_AUTHORIZATION_STATE_REQUIRED',
        domain: 'mail',
        message: 'Mail authorization state is required.',
        localizedMessage: {
          locale: 'en-US',
          message: 'Mail authorization state is required.',
        },
      },
    });
    expect(completeAuthorization).not.toHaveBeenCalled();

    const completed = await router.request(
      '/mail/oauth/callback?state=state-1&code=code-1',
      bound(),
    );
    expect(completed.status).toBe(302);
    expect(completed.headers.get('location')).toBe(
      '/test/mailboxes/accounts?mailAuthorization=success&mailAccountId=account-1',
    );
    expect(completeAuthorization).toHaveBeenCalledWith({
      state: 'state-1',
      browserBinding: 'browser-token',
      code: 'code-1',
    });
  });

  it.each([
    ['without a binding cookie', {}],
    ['with the binding cookie of another state', bound('state-2')],
    ['with an empty binding cookie', bound('state-1', '')],
  ])(
    'refuses a callback %s without consuming the state or the code',
    async (_case, init) => {
      const completeAuthorization = vi.fn<MailService['completeAuthorization']>(
        async () => {
          throw new Error('Not expected.');
        },
      );
      const router = await createRouter(service({ completeAuthorization }));
      const response = await router.request(
        '/mail/oauth/callback?state=state-1&code=code-1',
        init,
      );

      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe(
        '/test/mailboxes/accounts?mailAuthorization=failure',
      );
      expect(completeAuthorization).not.toHaveBeenCalled();
    },
  );

  it('clears the binding cookie and passes the signed-in user for the service to match', async () => {
    const completeAuthorization = vi.fn<MailService['completeAuthorization']>(
      async () => ({
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'user@example.com',
        scopes: [],
        status: 'active',
      }),
    );
    const router = await createRouter(
      service({ completeAuthorization }),
      DEFAULT_MAIL_OAUTH_CALLBACK_PATH,
      undefined,
      '/test',
      'user-2',
    );
    const response = await router.request(
      'https://mail.example.com/mail/oauth/callback?state=state-1&code=code-1',
      bound(),
    );

    expect(response.status).toBe(302);
    expect(completeAuthorization).toHaveBeenCalledWith({
      state: 'state-1',
      browserBinding: 'browser-token',
      sessionUserId: 'user-2',
      code: 'code-1',
    });
    expect(response.headers.get('set-cookie')).toBe(
      `${mailOAuthBrowserBindingCookieName('state-1')}=; Max-Age=0; Path=/test/mail/oauth/callback; HttpOnly; Secure; SameSite=Lax`,
    );
  });

  it('redirects Provider callback errors without exposing their details', async () => {
    const router = await createRouter(
      service({
        completeAuthorization: async () => {
          throw new Error('secret token exchange response');
        },
      }),
    );
    const response = await router.request(
      '/mail/oauth/callback?state=state-1&error=access_denied',
      bound(),
    );

    expect(warn).toHaveBeenLastCalledWith(
      { stage: 'authorization', requestId: expect.any(String) },
      'Mail authorization callback failed.',
    );
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(
      '/test/mailboxes/accounts?mailAuthorization=failure',
    );
  });

  it('redirects to the configured return URL and preserves its query', async () => {
    const router = await createRouter(
      service({
        completeAuthorization: async () => ({
          id: 'account-1',
          userId: 'user-1',
          provider: { type: 'gmail', name: 'google' },
          address: 'user@example.com',
          scopes: [],
          status: 'active',
        }),
      }),
      DEFAULT_MAIL_OAUTH_CALLBACK_PATH,
      '/mailboxes/accounts?source=oauth',
    );
    const response = await router.request(
      '/mail/oauth/callback?state=state-1&code=code-1',
      bound(),
    );

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(
      '/test/mailboxes/accounts?source=oauth&mailAuthorization=success&mailAccountId=account-1',
    );
  });

  it('uses the built-in addresses while the application registers no mail section', async () => {
    const router = await createRouter(service(), null);

    // The default callback path answers, and a refused authorization returns to the default page.
    expect((await router.request('/mail/oauth/callback')).status).toBe(400);
    const response = await router.request(
      '/mail/oauth/callback?state=state-1&code=code-1',
      bound(),
    );
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(
      '/test/mailboxes/accounts?mailAuthorization=failure',
    );
  });

  it('uses the configured callback path', async () => {
    const completeAuthorization = vi.fn<MailService['completeAuthorization']>(
      async () => ({
        id: 'account-1',
        userId: 'user-1',
        provider: { type: 'gmail', name: 'google' },
        address: 'user@example.com',
        scopes: [],
        status: 'active',
      }),
    );
    const router = await createRouter(
      service({ completeAuthorization }),
      'https://mail.example.com/test/mail/oauth/complete',
    );

    const response = await router.request(
      '/mail/oauth/complete?state=state-1&code=code-1',
      bound(),
    );

    expect(response.status).toBe(302);
    expect(completeAuthorization).toHaveBeenCalledWith({
      state: 'state-1',
      browserBinding: 'browser-token',
      code: 'code-1',
    });
  });
  it.each([
    ['', 'success'],
    ['', 'failure'],
    ['/main', 'success'],
    ['/main', 'failure'],
  ] as const)(
    'returns to the configured application page under %s after %s without leaking provider errors',
    async (publicBasePath, result) => {
      const completeAuthorization = vi.fn<MailService['completeAuthorization']>(
        async () => {
          if (result === 'failure') throw new Error('private-provider-error');
          return {
            id: 'authorized-account',
            userId: 'user-1',
            provider: { type: 'gmail', name: 'google' },
            address: 'user@example.test',
            scopes: [],
            status: 'active',
          };
        },
      );
      const router = await createRouter(
        service({ completeAuthorization }),
        DEFAULT_MAIL_OAUTH_CALLBACK_PATH,
        '/mailboxes/accounts?source=connect&mailAuthorization=old',
        publicBasePath,
      );
      const response = await router.request(
        '/mail/oauth/callback?state=state-1&code=private-provider-code',
        bound(),
      );
      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe(
        `${publicBasePath}/mailboxes/accounts?source=connect&mailAuthorization=${result}${result === 'success' ? '&mailAccountId=authorized-account' : ''}`,
      );
      expect(response.headers.get('location')).not.toContain('private-');
      expect(completeAuthorization).toHaveBeenCalledOnce();
    },
  );
});

describe('Mail OAuth callback session', () => {
  it('fails without completing the authorization when the session cannot be read', async () => {
    const completeAuthorization = vi.fn<MailService['completeAuthorization']>();
    const router = await createRouter(
      service({ completeAuthorization }),
      DEFAULT_MAIL_OAUTH_CALLBACK_PATH,
      undefined,
      '/test',
      new Error('session store unavailable'),
    );
    const response = await router.request(
      '/mail/oauth/callback?state=state-1&code=code-1',
      bound(),
    );
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(
      '/test/mailboxes/accounts?mailAuthorization=failure',
    );
    // The state is neither consumed nor its code exchanged: both happen only in completeAuthorization.
    expect(completeAuthorization).not.toHaveBeenCalled();
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0');
  });
});

function bound(
  state = 'state-1',
  token = 'browser-token',
): { headers: Record<string, string> } {
  return {
    headers: { cookie: `${mailOAuthBrowserBindingCookieName(state)}=${token}` },
  };
}

async function createRouter(
  mail: MailService,
  /** `null` leaves the `mail` section unregistered. */
  oauthCallbackUrl: string | null = DEFAULT_MAIL_OAUTH_CALLBACK_PATH,
  oauthReturnUrl?: string,
  publicBasePath: string = '/test',
  signedInUserId?: string | Error,
): Promise<Hono> {
  const container = new ServiceContainer();
  container.instance(mailServiceToken, mail);
  container.instance(loggingToken, {
    getLogger: () => ({ warn }),
  } as unknown as typeof loggingToken extends ServiceToken<infer T>
    ? T
    : never);
  if (signedInUserId)
    container.instance(authenticationToken, {
      getSession: async () => {
        if (signedInUserId instanceof Error) throw signedInUserId;
        return { user: { id: signedInUserId } };
      },
    } as unknown as Auth);
  const contribution = await mailOAuthCallbackRoutes.createRouter({
    appName: 'test',
    publicBasePath,
    config: {
      get: () =>
        oauthCallbackUrl === null
          ? undefined
          : { oauthCallbackUrl, oauthReturnUrl },
    },
    paths: createAppPaths({ rootDir: '/missing' }),
    router: new Hono(),
    container,
  });
  const runtime = new I18nRuntime({
    defaultLocale: 'en-US',
    locales: ['en-US', 'zh-CN'],
  });
  runtime.registerNamespace('@nocobase/app-plugin-mail', serverLocales);
  await runtime.init();
  const router = new Hono();
  router.use('*', createI18nMiddleware(runtime));
  router.route('/', contribution);
  return router;
}

function service(overrides: Partial<MailService> = {}): MailService {
  return {
    listProviders: async () => [],
    startAuthorization: async () => ({
      authorizationUrl: 'https://example.com/authorize',
      state: 'state-1',
    }),
    connectAccount: async () => {
      throw new Error('Not implemented.');
    },
    completeAuthorization: async () => {
      throw new Error('Not implemented.');
    },
    listAccounts: async () => [],
    updateAccount: async () => {
      throw new Error('Not implemented.');
    },
    removeAccount: async () => {},
    listManagedAccounts: async () => [],
    listManagedSyncRunsPage: async () => ({ items: [], total: 0 }),
    listManagedSubmissionsPage: async () => ({ items: [], total: 0 }),
    listFolders: async () => [],
    listLabels: async () => [],
    listIdentities: async () => [],
    listSignatures: async () => [],
    saveSignature: async () => {
      throw new Error('Not implemented.');
    },
    deleteSignature: async () => {},
    createLabel: async () => {
      throw new Error('Not implemented.');
    },
    updateLabel: async () => {
      throw new Error('Not implemented.');
    },
    deleteLabel: async () => {},
    startSync: async () => {
      throw new Error('Not implemented.');
    },
    getSyncRun: async () => undefined,
    listSyncRuns: async () => [],
    listSyncRunsPage: async () => ({ items: [], total: 0 }),
    listSubmissionsPage: async () => ({ items: [], total: 0 }),
    listSubmissions: async () => [],
    listMessages: async () => ({ items: [] }),
    getMessage: async () => undefined,
    getAttachment: async () => ({
      fileName: 'attachment.bin',
      contentType: 'application/octet-stream',
      stream: new ReadableStream({
        start(controller) {
          controller.close();
        },
      }),
    }),
    listConversationMessages: async () => ({ items: [] }),
    sendMessage: async () => {
      throw new Error('Not implemented.');
    },
    saveDraft: async () => {
      throw new Error('Not implemented.');
    },
    updateMessage: async () => {
      throw new Error('Not implemented.');
    },
    moveMessage: async () => {
      throw new Error('Not implemented.');
    },
    deleteMessage: async () => {},
    ...overrides,
  };
}
