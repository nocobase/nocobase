/** The comments the configuration explains itself with, in the reader's language; code stays as it is. */
export interface SsoConfigComments {
  readonly noImplicitLinking: string;
  readonly chooseOne: string;
  readonly discovery: string;
  readonly plainOauth: string;
  readonly accountSubject: string;
  readonly profileOnly: string;
  readonly noClientPlugin: string;
}

/** The English comments, under `prompt.config` in the locales. */
export const SSO_CONFIG_COMMENTS: SsoConfigComments = {
  noImplicitLinking: 'never link a sign-in to an existing user by email',
  chooseOne: 'Use one of the two.',
  discovery:
    'A. The provider publishes OIDC discovery: Better Auth takes the account id from the sub claim; set no accountSubject.',
  plainOauth:
    "B. Plain OAuth 2.0: Better Auth reads the account id from the user info's id field.",
  accountSubject:
    'Only when the provider names its stable account id differently, such as user_id:',
  profileOnly: 'Profile data only: the account id never comes from here.',
  noClientPlugin:
    'The browser needs no client plugin: sign-in and linking go through signIn.social and linkSocial.',
};

export interface SsoConfigInput {
  /**
   * `sso`: an OIDC provider through `genericOAuth()`; `social`: one of Better Auth's built-in social providers;
   * `oauth`: any other OAuth 2.0 provider, also through `genericOAuth()`, because `socialProviders` accepts only the
   * built-in ids and refuses to start with another key.
   */
  readonly type: 'sso' | 'social' | 'oauth';
  /** The provider id, such as `feishu` or `github`. */
  readonly id: string;
  readonly discoveryUrl?: string;
  /** `existing`: only people who already have an account, linked in Account and security, sign in with it. */
  readonly signUp: 'create' | 'existing';
}

/**
 * The callback URL to register with the identity provider. Better Auth 1.7 registers a `genericOAuth()` provider as
 * one more social provider, so both kinds return to `<auth base>/callback/<id>`, the `redirect_uri` its authorization
 * request sends.
 */
export function ssoCallbackUrl(authBase: string, id: string): string {
  return `${authBase.replace(/\/+$/u, '')}/callback/${id}`;
}

/** `feishu` → `AUTH_FEISHU`, the prefix of the environment variables that hold its client id and secret. */
export function variablePrefix(id: string): string {
  return `AUTH_${id.toUpperCase().replace(/[^A-Z0-9]+/gu, '_')}`;
}

/**
 * The configuration the single sign-on guide hands over. It keeps the guide's promises:
 * - accounts are matched by the provider's own identity, never merged into an existing user by email
 *   (`account.accountLinking.disableImplicitLinking`), while a person can still link the provider explicitly from
 *   Account and security;
 * - "existing accounts only" turns off every sign-up through the provider (`disableSignUp`), including one the browser
 *   asks for explicitly, which the social providers' `disableImplicitSignUp` would still allow.
 */
export function ssoConfig(
  input: SsoConfigInput,
  comments: SsoConfigComments = SSO_CONFIG_COMMENTS,
): string {
  const prefix = variablePrefix(input.id);
  const existingOnly = input.signUp === 'existing';
  const accountLinking = [
    `// server/config/auth.ts → defaults: ${comments.noImplicitLinking}`,
    'account: {',
    '  accountLinking: { disableImplicitLinking: true },',
    '},',
  ];
  if (input.type === 'social')
    return [
      ...accountLinking,
      '',
      '// server/config/auth.ts → defaults',
      'socialProviders: {',
      `  '${input.id}': {`,
      `    clientId: process.env.${prefix}_CLIENT_ID!,`,
      `    clientSecret: process.env.${prefix}_CLIENT_SECRET!,`,
      `    disableSignUp: ${existingOnly},`,
      '  },',
      '},',
    ].join('\n');
  if (input.type === 'oauth') {
    const credentials = [
      `  clientId: process.env.${prefix}_CLIENT_ID!,`,
      `  clientSecret: process.env.${prefix}_CLIENT_SECRET!,`,
      `  disableSignUp: ${existingOnly},`,
    ];
    return [
      ...accountLinking,
      '',
      `// server/config/auth.ts → plugins (import { genericOAuth } from 'better-auth/plugins'). ${comments.chooseOne}`,
      '',
      `// ${comments.discovery}`,
      'genericOAuth({ config: [{',
      `  providerId: '${input.id}',`,
      "  discoveryUrl: 'https://<issuer>/.well-known/openid-configuration',",
      ...credentials,
      '}] })',
      '',
      `// ${comments.plainOauth}`,
      'genericOAuth({ config: [{',
      `  providerId: '${input.id}',`,
      "  authorizationUrl: 'https://<provider>/oauth/authorize',",
      "  tokenUrl: 'https://<provider>/oauth/token',",
      "  userInfoUrl: 'https://<provider>/oauth/userinfo',",
      `  // ${comments.accountSubject}`,
      '  accountSubject: ({ profile }) => String(profile.user_id),',
      `  // ${comments.profileOnly}`,
      '  mapProfileToUser: (profile) => ({ email: profile.email, name: profile.name }),',
      ...credentials,
      '}] })',
      '',
      `// ${comments.noClientPlugin}`,
    ].join('\n');
  }
  return [
    ...accountLinking,
    '',
    "// server/config/auth.ts → plugins (import { genericOAuth } from 'better-auth/plugins')",
    'genericOAuth({ config: [{',
    `  providerId: '${input.id}',`,
    `  discoveryUrl: '${input.discoveryUrl ?? 'https://<issuer>/.well-known/openid-configuration'}',`,
    `  clientId: process.env.${prefix}_CLIENT_ID!,`,
    `  clientSecret: process.env.${prefix}_CLIENT_SECRET!,`,
    `  disableSignUp: ${existingOnly},`,
    '}] })',
    '',
    `// ${comments.noClientPlugin}`,
  ].join('\n');
}
