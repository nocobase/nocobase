import { customTypeSource, type CustomPlatform } from './sso-custom-types.js';

/** The comments the configuration explains itself with, in the reader's language; code stays as it is. */
export interface SsoConfigComments {
  readonly merge: string;
  readonly discovery: string;
  readonly endpoints: string;
  readonly placeholderEmail: string;
  readonly authCode: string;
  readonly corpToken: string;
}

/** The English comments, under `prompt.config` in the locales. */
export const SSO_CONFIG_COMMENTS: SsoConfigComments = {
  merge:
    'merge into the existing defineAuthConfig() and keep the entries already there',
  discovery: 'A. The provider publishes OIDC discovery.',
  endpoints:
    'B. Plain OAuth 2.0: use this entry instead. The user info has to return sub or id, and email.',
  placeholderEmail:
    'Better Auth requires an email address; one ending in .invalid never receives mail.',
  authCode: 'DingTalk sends the code back as authCode; Better Auth reads code.',
  corpToken:
    'Never return the corporation’s access token: Better Auth would store it as this person’s own.',
};

/** The providers `type: social` takes, in the order of the server's `builtinAuthenticatorVariants`. */
export const SOCIAL_PROVIDER_IDS: readonly string[] = [
  'github',
  'google',
  'microsoft',
  'apple',
  'gitlab',
  'discord',
  'slack',
  'wechat',
  'line',
];

/**
 * How the guide connects a provider under `auth.authenticators`. `social`: one `type: social` takes; `sso`: `type: oidc`
 * with discovery; `oauth`: `type: oidc` with discovery or the endpoints of an OAuth 2.0 provider. Feishu, DingTalk and
 * WeCom follow neither standard and get an authenticator type the application registers itself.
 */
export type SsoConfigType = 'sso' | 'social' | 'oauth' | CustomPlatform;

export interface SsoConfigInput {
  readonly type: SsoConfigType;
  /** The authenticator's name, which is also its provider id, such as `okta` or `github`. */
  readonly id: string;
  /** What the sign-in page calls the provider. */
  readonly name: string;
  readonly discoveryUrl?: string;
  /** `existing`: only people who already have an account, linked in Account and security, sign in with it. */
  readonly signUp: 'create' | 'existing';
}

/**
 * The callback URL to register with the identity provider. Better Auth registers every OAuth provider as a social
 * provider, so all of them return to `<auth base>/callback/<id>`, the `redirect_uri` its authorization request sends.
 */
export function ssoCallbackUrl(authBase: string, id: string): string {
  return `${authBase.replace(/\/+$/u, '')}/callback/${id}`;
}

/** `feishu` → `AUTH_FEISHU`, the prefix of the environment variables that hold its client id and secret. */
export function variablePrefix(id: string): string {
  return `AUTH_${id.toUpperCase().replace(/[^A-Z0-9]+/gu, '_')}`;
}

/** What somebody types as an authenticator's name, held to what the server accepts (`AUTHENTICATOR_NAME_PATTERN`). */
export function toAuthenticatorName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]/gu, '')
    .replace(/^[^a-z]+/u, '')
    .slice(0, 32);
}

/** A text as a single-quoted literal of the generated code. */
export function quoted(text: string): string {
  return `'${text.replace(/['\\]/gu, '\\$&').replace(/\r/gu, '\\r').replace(/\n/gu, '\\n')}'`;
}

const DISCOVERY_PLACEHOLDER =
  'https://<issuer>/.well-known/openid-configuration';

/** The lines of one entry, without the closing of the objects around it. */
function entry(
  input: SsoConfigInput,
  fields: readonly (readonly [name: string, value: string])[],
): string[] {
  const key = /^[a-z][a-z0-9]*$/u.test(input.id) ? input.id : `'${input.id}'`;
  return [
    `${key}: {`,
    ...[...fields, ['signUp', input.signUp] as const].map(
      ([name, value]) => `  ${name}: ${quoted(value)},`,
    ),
    '},',
  ];
}

function fieldsOf(
  input: SsoConfigInput,
): readonly (readonly [string, string])[] {
  switch (input.type) {
    case 'social':
      return [
        ['type', 'social'],
        ['provider', input.id],
      ];
    case 'sso':
    case 'oauth':
      return [
        ['type', 'oidc'],
        ['label', input.name],
        ['discoveryUrl', input.discoveryUrl ?? DISCOVERY_PLACEHOLDER],
      ];
    case 'wecom':
      return [
        ['type', customTypeName(input.type)],
        ['agentId', '<AgentId>'],
      ];
    default:
      return [['type', customTypeName(input.type)]];
  }
}

/** The authenticator type the application registers. Its own name, so a plugin can still provide `feishu`. */
export function customTypeName(platform: CustomPlatform): string {
  return `${platform}-oauth`;
}

/**
 * The code the single sign-on guide hands over: an entry of `auth.authenticators`, its credentials from environment
 * variables, and for Feishu, DingTalk and WeCom the authenticator type behind it. Authenticators match accounts by the
 * provider's identity and show their own button, so neither account linking nor the sign-in page is configured.
 */
export function ssoConfig(
  input: SsoConfigInput,
  comments: SsoConfigComments = SSO_CONFIG_COMMENTS,
): string {
  const prefix = variablePrefix(input.id);
  const indent = (lines: readonly string[]) =>
    lines.map((line) => `    ${line}`);
  const lines = [
    `// server/config/auth.ts: ${comments.merge}`,
    "import { envString } from '@nocobase/app-server/config';",
    '',
    'env: {',
    `  ${prefix}_CLIENT_ID: envString('authenticators.${input.id}.clientId'),`,
    `  ${prefix}_CLIENT_SECRET: envString('authenticators.${input.id}.clientSecret'),`,
    '},',
    'defaults: {',
    '  authenticators: {',
    ...(input.type === 'oauth' ? [`    // ${comments.discovery}`] : []),
    ...indent(entry(input, fieldsOf(input))),
    '  },',
    '},',
  ];
  if (input.type === 'oauth')
    lines.push(
      '',
      `// ${comments.endpoints}`,
      ...entry(input, [
        ['type', 'oidc'],
        ['label', input.name],
        ['authorizationUrl', 'https://<provider>/oauth/authorize'],
        ['tokenUrl', 'https://<provider>/oauth/token'],
        ['userInfoUrl', 'https://<provider>/oauth/userinfo'],
      ]),
    );
  if (
    input.type === 'feishu' ||
    input.type === 'dingtalk' ||
    input.type === 'wecom'
  )
    lines.push(
      '',
      `// server/providers/${input.id}-sign-in.ts`,
      customTypeSource(
        {
          platform: input.type,
          id: input.id,
          type: customTypeName(input.type),
          label: quoted(input.name),
        },
        comments,
      ),
    );
  return lines.join('\n');
}
