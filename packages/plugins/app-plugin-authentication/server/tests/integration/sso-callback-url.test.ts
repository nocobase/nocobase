// @vitest-environment node
import { createServer, type Server } from 'node:http';
import { stripTypeScriptTypes } from 'node:module';
import type { AddressInfo } from 'node:net';

import * as serviceProvider from '@nocobase/service-provider';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  SOCIAL_PROVIDER_IDS,
  ssoCallbackUrl,
  ssoConfig,
  type SsoConfigInput,
} from '../../../client/pages/sso-config.js';
import {
  builtinAuthenticatorVariants,
  registerBuiltinAuthenticators,
} from '../../authenticators/builtin.js';
import { compileAuthenticators } from '../../authenticators/compile.js';
import { mergeAuthenticators } from '../../authenticators/merge.js';
import { createAuthenticatorTypeRegistry } from '../../authenticators/registry.js';
import * as authentication from '../../index.js';
import { createAuthFixture } from './support.js';

const AUTH_BASE = 'http://localhost/api/auth';

type Entries = Record<string, Record<string, unknown>>;

/** Runs a piece of the generated TypeScript and returns its default export. */
function run(source: string, modules: Record<string, unknown> = {}): unknown {
  const code = stripTypeScriptTypes(source)
    .replace(/^import (\{[^}]*\}) from ('[^']+');/gmu, 'const $1 = load($2);')
    .replace(/^export default/mu, 'return');
  // The code under test is what the guide writes.
  return new Function('load', 'envString', code)(
    (name: string) => {
      if (!(name in modules)) throw new Error(`Unexpected import ${name}`);
      return modules[name];
    },
    // The test needs the path a variable sets.
    (path: string) => path,
  );
}

/**
 * What an application that takes over the guide's code configures: the entry with its credentials read from the
 * environment variables, compiled by the application's authenticator types and the one the guide adds.
 */
async function applyGuide(
  input: SsoConfigInput,
  options: {
    /** Where the placeholders of the generated addresses point. */
    readonly origin?: string;
    /** Use the entry for an OAuth 2.0 provider without discovery. */
    readonly endpoints?: boolean;
  } = {},
) {
  const code = ssoConfig(input)
    .replaceAll('https://<issuer>', options.origin ?? 'https://issuer.example')
    .replaceAll(
      'https://<provider>',
      options.origin ?? 'https://provider.example',
    );
  const [configuration, provider] = code.split(
    /^\/\/ server\/providers\/.*$/mu,
  );
  const [importLine, body] = configuration.split(/;\n\n/u);
  expect(importLine).toContain(
    "import { envString } from '@nocobase/app-server/config'",
  );
  const [section, alternative] = body.split(/\n\n\/\/ B\..*\n/u);
  const { env, defaults } = run(`export default {\n${section}\n};`) as {
    env: Record<string, string>;
    defaults: { authenticators: Entries };
  };
  const authenticators: Entries = options.endpoints
    ? (run(`export default {\n${alternative}\n};`) as Entries)
    : defaults.authenticators;
  for (const [variable, path] of Object.entries(env)) {
    const [, name, field] = path.split('.');
    authenticators[name][field] = `value-of-${variable}`;
  }

  const types = createAuthenticatorTypeRegistry();
  registerBuiltinAuthenticators(types);
  if (provider) {
    const Provider = run(provider, {
      '@nocobase/app-plugin-authentication/server': authentication,
      '@nocobase/service-provider': serviceProvider,
    }) as new (app: unknown) => { boot(): Promise<void> };
    await new Provider({
      container: {
        resolve: (token: unknown) => {
          expect(token).toBe(authentication.authenticatorTypesToken);
          return types;
        },
      },
    }).boot();
  }
  const snapshot = compileAuthenticators({
    authenticators,
    types,
    context: {
      app: {
        name: 'main',
        publicOrigin: 'http://localhost',
        publicBasePath: '/',
      },
    },
  });
  expect(snapshot.entries.get(input.id)).toMatchObject({
    status: 'active',
    diagnostic: null,
  });
  const fixture = await createAuthFixture({
    ...mergeAuthenticators({}, snapshot),
    managedProviderIds: snapshot.managedProviderIds,
    emailAndPassword: { enabled: true, autoSignIn: true },
  });
  return { ...fixture, snapshot };
}

type Fixture = Awaited<ReturnType<typeof applyGuide>>;

async function startSignIn(fixture: Fixture, provider: string) {
  const response = await fixture.router.request('/api/auth/sign-in/social', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost',
    },
    body: JSON.stringify({ provider, callbackURL: '/' }),
  });
  expect(response.status).toBe(200);
  return {
    authorization: new URL(((await response.json()) as { url: string }).url),
    cookie: response.headers
      .getSetCookie()
      .map((cookie) => cookie.split(';')[0])
      .join('; '),
  };
}

/** A whole sign-in: the authorization request, the way back with a code, and the account it stored. */
async function signIn(fixture: Fixture, provider: string, code = 'code') {
  const { authorization, cookie } = await startSignIn(fixture, provider);
  const callback = new URL(authorization.searchParams.get('redirect_uri')!);
  expect(callback.href).toBe(ssoCallbackUrl(AUTH_BASE, provider));
  callback.searchParams.set(code, 'local-code');
  callback.searchParams.set('state', authorization.searchParams.get('state')!);
  const done = await fixture.router.request(
    callback.pathname + callback.search,
    { headers: { cookie } },
  );
  const account = await fixture.connection.query
    .selectFrom('account')
    .innerJoin('user', 'user.id', 'account.userId')
    .select(['accountId', 'accessToken', 'user.email', 'user.name'])
    .where('providerId', '=', provider)
    .executeTakeFirst();
  return { authorization, location: done.headers.get('location'), account };
}

/**
 * A minimal provider on a local port: discovery, a token endpoint that answers only for the `redirect_uri` the
 * authorization request carried, and user info.
 */
function startProvider(): Promise<{ server: Server; issuer: string }> {
  const server = createServer((request, response) => {
    const issuer = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const url = new URL(request.url ?? '/', issuer);
    const json = (status: number, body: unknown) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(body));
    };
    if (url.pathname === '/.well-known/openid-configuration')
      return json(200, {
        issuer,
        authorization_endpoint: `${issuer}/authorize`,
        token_endpoint: `${issuer}/oauth/token`,
        userinfo_endpoint: `${issuer}/userinfo`,
        response_types_supported: ['code'],
        subject_types_supported: ['public'],
        id_token_signing_alg_values_supported: ['RS256'],
      });
    if (url.pathname === '/oauth/token') {
      let body = '';
      request.on('data', (chunk: Buffer) => (body += chunk.toString()));
      request.on('end', () => {
        const form = new URLSearchParams(body);
        if (
          form.get('code') !== 'local-code' ||
          form.get('client_secret') !== 'value-of-AUTH_ACME_CLIENT_SECRET' ||
          form.get('redirect_uri') !== ssoCallbackUrl(AUTH_BASE, 'acme')
        )
          return json(400, { error: 'invalid_grant' });
        json(200, { access_token: 'local-access-token', token_type: 'Bearer' });
      });
      return;
    }
    if (url.pathname === '/oauth/userinfo')
      return json(200, { id: 77, email: 'oauth@example.com', name: 'OAuth' });
    if (url.pathname === '/userinfo')
      return json(200, {
        sub: 'subject-42',
        email: 'oidc@example.com',
        name: 'OIDC',
      });
    json(404, { error: 'not_found' });
  });
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () =>
      resolve({
        server,
        issuer: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      }),
    ),
  );
}

let fixture: Fixture | undefined;
afterEach(async () => {
  await fixture?.dispose();
  fixture = undefined;
});

describe('the configuration of the social sign-in guide', () => {
  it('connects exactly the providers type: social takes', () => {
    const social = builtinAuthenticatorVariants.find(
      ({ variant }) => variant === 'social',
    );
    expect(SOCIAL_PROVIDER_IDS).toEqual(social?.fields.provider?.enum);
  });

  it.each(['create', 'existing'] as const)(
    'starts a sign-in and follows signUp: %s',
    async (signUp) => {
      fixture = await applyGuide({
        type: 'social',
        id: 'github',
        name: 'GitHub',
        signUp,
      });
      const { authorization } = await startSignIn(fixture, 'github');
      expect(authorization.origin).toBe('https://github.com');
      expect(authorization.searchParams.get('client_id')).toBe(
        'value-of-AUTH_GITHUB_CLIENT_ID',
      );
      expect(authorization.searchParams.get('redirect_uri')).toBe(
        ssoCallbackUrl(AUTH_BASE, 'github'),
      );
      expect(fixture.snapshot.socialProviders.github).toMatchObject({
        clientSecret: 'value-of-AUTH_GITHUB_CLIENT_SECRET',
        disableSignUp: signUp === 'existing',
      });
      expect(fixture.snapshot.publicSignIn).toMatchObject([
        { name: 'github', label: 'GitHub', mode: 'button' },
      ]);
    },
  );
});

describe('the configuration of a provider type: oidc connects', () => {
  let provider: Awaited<ReturnType<typeof startProvider>>;
  beforeAll(async () => {
    provider = await startProvider();
  });
  afterAll(async () => {
    await new Promise((resolve) => provider?.server.close(resolve));
  });
  const acme = { id: 'acme', name: 'Acme ID', signUp: 'create' } as const;

  it.each(['sso', 'oauth'] as const)(
    'signs in with OIDC discovery (%s)',
    async (type) => {
      fixture = await applyGuide(
        { ...acme, type },
        { origin: provider.issuer },
      );
      expect(await signIn(fixture, 'acme')).toMatchObject({
        location: '/',
        account: { accountId: 'subject-42', email: 'oidc@example.com' },
      });
      expect(fixture.snapshot.publicSignIn).toMatchObject([
        { name: 'acme', label: 'Acme ID', mode: 'button' },
      ]);
    },
  );

  it('signs in with the endpoints of an OAuth 2.0 provider', async () => {
    fixture = await applyGuide(
      { ...acme, type: 'oauth' },
      { origin: provider.issuer, endpoints: true },
    );
    expect(await signIn(fixture, 'acme')).toMatchObject({
      location: '/',
      account: { accountId: '77', email: 'oauth@example.com' },
    });
  });

  it('creates no user when only existing accounts may sign in', async () => {
    fixture = await applyGuide(
      { ...acme, type: 'sso', signUp: 'existing' },
      { origin: provider.issuer },
    );
    const { location, account } = await signIn(fixture, 'acme');
    expect(location).toContain('error=signup_disabled');
    expect(account).toBeUndefined();
  });
});

/** Answers in the shapes the platforms document, only to the requests they accept. */
const PLATFORMS = {
  feishu: {
    name: 'Feishu',
    code: 'code',
    authorize: 'https://accounts.feishu.cn/open-apis/authen/v1/authorize',
    parameters: { client_id: 'value-of-AUTH_FEISHU_CLIENT_ID' },
    accountId: 'on_1',
    email: 'on_1@feishu.invalid',
    storesToken: true,
    answer: (url: URL, request: { headers: Headers; body: string }) => {
      if (url.href === 'https://accounts.feishu.cn/oauth/v3/token') {
        const form = new URLSearchParams(request.body);
        return form.get('code') === 'local-code' &&
          form.get('grant_type') === 'authorization_code' &&
          form.get('client_secret') === 'value-of-AUTH_FEISHU_CLIENT_SECRET' &&
          form.get('code_verifier')
          ? { code: 0, access_token: 'user-token', token_type: 'Bearer' }
          : { code: 20003, error: 'invalid_grant' };
      }
      if (url.href === 'https://open.feishu.cn/open-apis/authen/v1/user_info')
        return request.headers.get('authorization') === 'Bearer user-token'
          ? { code: 0, data: { union_id: 'on_1', name: 'Ada', email: '' } }
          : { code: 20005 };
      return undefined;
    },
  },
  dingtalk: {
    name: 'DingTalk',
    code: 'authCode',
    authorize: 'https://login.dingtalk.com/oauth2/auth',
    parameters: {
      client_id: 'value-of-AUTH_DINGTALK_CLIENT_ID',
      scope: 'openid',
      prompt: 'consent',
    },
    accountId: 'union1',
    email: 'union1@dingtalk.invalid',
    storesToken: true,
    answer: (url: URL, request: { headers: Headers; body: string }) => {
      if (url.href === 'https://api.dingtalk.com/v1.0/oauth2/userAccessToken') {
        const body = JSON.parse(request.body) as Record<string, string>;
        return body.code === 'local-code' &&
          body.clientId === 'value-of-AUTH_DINGTALK_CLIENT_ID' &&
          body.clientSecret === 'value-of-AUTH_DINGTALK_CLIENT_SECRET' &&
          body.grantType === 'authorization_code'
          ? { accessToken: 'user-token', expireIn: 7200 }
          : { code: 'invalidParameter' };
      }
      if (url.href === 'https://api.dingtalk.com/v1.0/contact/users/me')
        return request.headers.get('x-acs-dingtalk-access-token') ===
          'user-token'
          ? { unionId: 'union1', nick: 'Ada' }
          : { code: 'InvalidAuthentication' };
      return undefined;
    },
  },
  wecom: {
    name: 'WeCom',
    code: 'code',
    authorize: 'https://login.work.weixin.qq.com/wwlogin/sso/login',
    parameters: {
      login_type: 'CorpApp',
      appid: 'value-of-AUTH_WECOM_CLIENT_ID',
      agentid: '<AgentId>',
    },
    accountId: 'ada',
    email: 'ada@wecom.invalid',
    // The corporation's own token must not reach the account.
    storesToken: false,
    answer: (url: URL) => {
      if (url.origin !== 'https://qyapi.weixin.qq.com') return undefined;
      const query = Object.fromEntries(url.searchParams);
      if (url.pathname === '/cgi-bin/gettoken')
        return query.corpid === 'value-of-AUTH_WECOM_CLIENT_ID' &&
          query.corpsecret === 'value-of-AUTH_WECOM_CLIENT_SECRET'
          ? { errcode: 0, access_token: 'corp-token' }
          : { errcode: 40013 };
      if (query.access_token !== 'corp-token') return { errcode: 40014 };
      if (url.pathname === '/cgi-bin/auth/getuserinfo')
        return query.code === 'local-code'
          ? { errcode: 0, userid: 'ada' }
          : { errcode: 40029 };
      if (url.pathname === '/cgi-bin/user/get')
        return { errcode: 0, userid: query.userid, name: 'Ada' };
      return undefined;
    },
  },
} as const;

describe.each(['feishu', 'dingtalk', 'wecom'] as const)(
  'the authenticator type the guide adds for %s',
  (id) => {
    const platform = PLATFORMS[id];
    beforeAll(() => {
      vi.stubGlobal(
        'fetch',
        async (input: RequestInfo | URL, init?: RequestInit) => {
          const request = new Request(input, init);
          const answer = platform.answer(new URL(request.url), {
            headers: request.headers,
            body: await request.text(),
          });
          if (!answer) throw new Error(`Unexpected request to ${request.url}`);
          return Response.json(answer);
        },
      );
    });
    afterAll(() => {
      vi.unstubAllGlobals();
    });
    const guide = { type: id, id, name: platform.name } as const;

    it('signs in and stores the platform’s own account id', async () => {
      fixture = await applyGuide({ ...guide, signUp: 'create' });
      const first = await signIn(fixture, id, platform.code);
      expect(first.authorization.href).toContain(`${platform.authorize}?`);
      expect(
        Object.fromEntries(first.authorization.searchParams),
      ).toMatchObject(platform.parameters);
      const result = {
        location: '/',
        account: {
          accountId: platform.accountId,
          accessToken: platform.storesToken ? expect.any(String) : null,
          email: platform.email,
          name: 'Ada',
        },
      };
      expect(first).toMatchObject(result);
      expect(await signIn(fixture, id, platform.code)).toMatchObject(result);
      expect(fixture.snapshot.publicSignIn).toMatchObject([
        { name: id, label: platform.name, mode: 'button' },
      ]);
    });

    it('never merges an account by email, and creates none for existing accounts only', async () => {
      fixture = await applyGuide({ ...guide, signUp: 'create' });
      await fixture.signUp({ email: platform.email, username: 'ada' });
      const taken = await signIn(fixture, id, platform.code);
      expect(taken.location).toContain('error=account_not_linked');
      expect(taken.account).toBeUndefined();
      await fixture.dispose();

      fixture = await applyGuide({ ...guide, signUp: 'existing' });
      const unknown = await signIn(fixture, id, platform.code);
      expect(unknown.location).toContain('error=signup_disabled');
      expect(unknown.account).toBeUndefined();
    });
  },
);
