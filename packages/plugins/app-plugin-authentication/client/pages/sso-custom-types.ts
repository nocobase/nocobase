import type { SsoConfigComments } from './sso-config.js';

/** The platforms whose sign-in follows neither OIDC nor plain OAuth 2.0. */
export type CustomPlatform = 'feishu' | 'dingtalk' | 'wecom';

interface PlatformSource {
  readonly className: string;
  /** Fields of the entry besides the credentials and `signUp`. */
  readonly fields?: string;
  /** Statements before the result of `build()`. */
  readonly setup?: string;
  /** Better Auth plugins the type adds. */
  readonly plugins?: string;
  /** The provider's settings besides its id, credentials and sign-up. */
  readonly oauth: string;
}

/**
 * What each platform does differently:
 * - Feishu answers the token request as OAuth 2.0 asks, but wraps the user info in `data`.
 * - DingTalk returns `authCode`, takes JSON with names of its own, and reads the token from a header of its own.
 * - WeCom authorizes by `appid` and `agentid`, and resolves the code with an access token of the corporation, which must
 *   never reach the person signing in.
 */
const PLATFORMS: Readonly<
  Record<CustomPlatform, (comments: SsoConfigComments) => PlatformSource>
> = {
  feishu: (comments) => ({
    className: 'Feishu',
    oauth: `authorizationUrl:
  'https://accounts.feishu.cn/open-apis/authen/v1/authorize',
tokenUrl: 'https://accounts.feishu.cn/oauth/v3/token',
getUserInfo: async ({ accessToken }) => {
  const response = await fetch(
    'https://open.feishu.cn/open-apis/authen/v1/user_info',
    {
      headers: { Authorization: \`Bearer \${accessToken ?? ''}\` },
      signal: AbortSignal.timeout(10_000),
    },
  );
  const { data } = (await response.json()) as {
    data?: {
      union_id?: string;
      name?: string;
      email?: string;
      avatar_url?: string;
    };
  };
  if (!data?.union_id) return null;
  return {
    id: data.union_id,
    name: data.name,
    // ${comments.placeholderEmail}
    email: data.email || \`\${data.union_id}@\${name}.invalid\`,
    emailVerified: false,
    image: data.avatar_url,
  };
},`,
  }),
  dingtalk: (comments) => ({
    className: 'DingTalk',
    plugins: `{
  id: \`\${name}-callback\`,
  // ${comments.authCode}
  onRequest: (request) => {
    const url = new URL(request.url);
    const code = url.searchParams.get('authCode');
    if (
      !code ||
      url.searchParams.has('code') ||
      !url.pathname.endsWith(\`/callback/\${name}\`)
    )
      return Promise.resolve();
    url.searchParams.set('code', code);
    return Promise.resolve({
      request: new Request(url, request),
    });
  },
},`,
    oauth: `authorizationUrl: 'https://login.dingtalk.com/oauth2/auth',
scopes: ['openid'],
prompt: 'consent',
pkce: false,
getToken: async ({ code }) => {
  const response = await fetch(
    'https://api.dingtalk.com/v1.0/oauth2/userAccessToken',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        clientId: entry.clientId,
        clientSecret: entry.clientSecret,
        code,
        grantType: 'authorization_code',
      }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  const { accessToken } = (await response.json()) as {
    accessToken?: string;
  };
  if (!accessToken)
    throw new Error(
      \`DingTalk refused the code (\${response.status}).\`,
    );
  return { accessToken };
},
getUserInfo: async ({ accessToken }) => {
  const response = await fetch(
    'https://api.dingtalk.com/v1.0/contact/users/me',
    {
      headers: {
        'x-acs-dingtalk-access-token': accessToken ?? '',
      },
      signal: AbortSignal.timeout(10_000),
    },
  );
  const user = (await response.json()) as {
    unionId?: string;
    nick?: string;
    email?: string;
    avatarUrl?: string;
  };
  if (!user.unionId) return null;
  return {
    id: user.unionId,
    name: user.nick,
    // ${comments.placeholderEmail}
    email: user.email || \`\${user.unionId}@\${name}.invalid\`,
    emailVerified: false,
    image: user.avatarUrl,
  };
},`,
  }),
  wecom: (comments) => ({
    className: 'WeCom',
    fields: 'readonly agentId: string;',
    setup: `if (!entry.agentId) throw new Error('agentId must be set.');
const call = async (path: string, query: Record<string, string>) => {
  const response = await fetch(
    \`https://qyapi.weixin.qq.com/cgi-bin/\${path}?\${new URLSearchParams(query).toString()}\`,
    { signal: AbortSignal.timeout(10_000) },
  );
  const data = (await response.json()) as {
    errcode?: number;
    access_token?: string;
    userid?: string;
    name?: string;
  };
  if (data.errcode)
    throw new Error(\`WeCom \${path} failed (\${data.errcode}).\`);
  return data;
};`,
    oauth: `authorizationUrl:
  'https://login.work.weixin.qq.com/wwlogin/sso/login',
authorizationUrlParams: {
  login_type: 'CorpApp',
  appid: entry.clientId,
  agentid: entry.agentId,
},
pkce: false,
getToken: async ({ code }) => {
  const { access_token = '' } = await call('gettoken', {
    corpid: entry.clientId,
    corpsecret: entry.clientSecret,
  });
  const { userid } = await call('auth/getuserinfo', {
    access_token,
    code,
  });
  if (!userid)
    throw new Error(
      'Only members of the corporation can sign in.',
    );
  const user = await call('user/get', { access_token, userid });
  // ${comments.corpToken}
  return { raw: { userid, name: user.name ?? userid } };
},
getUserInfo: ({ raw }) => {
  const { userid, name: userName } = raw as {
    userid: string;
    name: string;
  };
  return Promise.resolve({
    id: userid,
    name: userName,
    // ${comments.placeholderEmail}
    email: \`\${userid}@\${name}.invalid\`,
    emailVerified: false,
  });
},`,
  }),
};

function indent(text: string, spaces: number): string {
  return text.replace(/^(?=.)/gmu, ' '.repeat(spaces));
}

/**
 * The application service provider that registers a platform's authenticator type. The integration tests run what this
 * returns against stand-ins for the platforms.
 */
export function customTypeSource(
  input: {
    readonly platform: CustomPlatform;
    readonly id: string;
    readonly type: string;
    /** The button's name, as a string literal. */
    readonly label: string;
  },
  comments: SsoConfigComments,
): string {
  const { className, fields, setup, plugins, oauth } =
    PLATFORMS[input.platform](comments);
  return `import {
  authenticatorTypesToken,
  type AuthenticatorEntry,
} from '@nocobase/app-plugin-authentication/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

interface ${className}Entry extends AuthenticatorEntry {
  readonly clientId: string;
  readonly clientSecret: string;
${fields ? `${indent(fields, 2)}\n` : ''}  readonly signUp: 'create' | 'existing';
}

export default class ${className}SignInProvider extends ServiceProvider<Application> {
  public readonly name = 'app/${input.id}-sign-in';
  private release?: () => void;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(authenticatorTypesToken)
      .register<${className}Entry>({
        type: '${input.type}',
        multiple: true,
        identityFields: ['clientId'],
        build: (entry, { name }) => {
          if (!entry.clientId || !entry.clientSecret)
            throw new Error('clientId and clientSecret must be set.');
${setup ? `${indent(setup, 10)}\n` : ''}          return {
${plugins ? `            plugins: [\n${indent(plugins, 14)}\n            ],\n` : ''}            oauth: {
              providerId: name,
              name: ${input.label},
              clientId: entry.clientId,
              clientSecret: entry.clientSecret,
              disableSignUp: entry.signUp !== 'create',
${indent(oauth, 14)}
            },
            publicSignIn: { label: ${input.label} },
          };
        },
      });
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}`;
}
