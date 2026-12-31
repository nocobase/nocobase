import type { NormalizedConfigVariant } from '@nocobase/app-server/config';
import { bearer, deviceAuthorization, username } from 'better-auth/plugins';

import { joinBasePath } from '@nocobase/app-server/support';
import type { SignInMethodText } from '../../shared/settings.js';
import { serverText } from '../request-text.js';
import { testOidcConnection } from './oidc-test.js';
import {
  DEFAULT_TWO_FACTOR_ISSUER,
  isTrustDeviceDays,
  TRUST_DEVICE_DAYS,
  twoFactorPlugin,
} from './two-factor.js';
import {
  defineAuthenticatorVariant,
  type AuthenticatorVariantDefinition,
} from './conflicts.js';
import type {
  AuthenticatorBuildContext,
  AuthenticatorCallbackHint,
  AuthenticatorEntry,
  AuthenticatorSettingField,
  AuthenticatorType,
  AuthenticatorTypeRegistry,
} from './types.js';

interface UsernameEntry extends AuthenticatorEntry {
  readonly displayUsername?: boolean;
}

interface DeviceEntry extends AuthenticatorEntry {
  readonly verificationUri?: string;
  readonly expiresIn?: string;
  readonly interval?: string;
  readonly clientIds?: readonly string[];
}

interface TwoFactorEntry extends AuthenticatorEntry {
  readonly issuer?: string;
  readonly trustDeviceDays?: number;
}

type SignUpPolicy = 'create' | 'existing';

interface SocialEntry extends AuthenticatorEntry {
  readonly provider: string;
  readonly label?: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly tenantId?: string;
  readonly signUp?: SignUpPolicy;
}

interface OidcEntry extends AuthenticatorEntry {
  readonly label?: string;
  readonly discoveryUrl?: string;
  readonly authorizationUrl?: string;
  readonly tokenUrl?: string;
  readonly userInfoUrl?: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly scopes?: readonly string[];
  readonly pkce?: boolean;
  readonly signUp?: SignUpPolicy;
}

const SOCIAL_PROVIDERS = [
  'github',
  'google',
  'microsoft',
  'apple',
  'gitlab',
  'discord',
  'slack',
  'wechat',
  'line',
] as const;

/** The names the providers use for themselves, which are not translated. */
const SOCIAL_PROVIDER_NAMES: Readonly<
  Record<(typeof SOCIAL_PROVIDERS)[number], string>
> = {
  github: 'GitHub',
  google: 'Google',
  microsoft: 'Microsoft',
  apple: 'Apple',
  gitlab: 'GitLab',
  discord: 'Discord',
  slack: 'Slack',
  wechat: 'WeChat',
  line: 'LINE',
};

/** `corp-okta` as "Corp Okta", for an entry that was given no name of its own. */
function titleOf(name: string): string {
  return name
    .split('-')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

function field(
  path: string,
  options: Omit<AuthenticatorSettingField, 'path' | 'type' | 'label'> & {
    readonly type?: AuthenticatorSettingField['type'];
    /** Whether the field has a `<path>Hint` text. */
    readonly hint?: boolean;
  } = {},
): AuthenticatorSettingField {
  const { hint, type = 'string', ...rest } = options;
  return {
    path,
    type,
    label: serverText(`authenticators.fields.${path}`),
    ...(hint
      ? { description: serverText(`authenticators.fields.${path}Hint`) }
      : {}),
    ...rest,
  };
}

/** A length of time as Better Auth reads it, such as `10m`, `1.5h` or `30 seconds`. */
const DURATION =
  /^(\d+(?:\.\d+)?) ?(?:s|secs?|seconds?|m|mins?|minutes?|h|hrs?|hours?|d|days?|w|weeks?|mo|months?|y|yrs?|years?)$/iu;

function durationProblem(value: unknown): SignInMethodText | null {
  const amount =
    typeof value === 'string' ? DURATION.exec(value)?.[1] : undefined;
  return Number(amount) > 0
    ? null
    : serverText('authenticators.problems.duration');
}

const TRUST_DEVICE_DAYS_MESSAGE = `must be a whole number of days from ${TRUST_DEVICE_DAYS.min} to ${TRUST_DEVICE_DAYS.max}.`;

const CREDENTIAL_FIELDS: readonly AuthenticatorSettingField[] = [
  field('clientId', { required: true }),
  field('clientSecret', { required: true, secret: true }),
];

const SIGN_UP_SETTING = field('signUp', {
  hint: true,
  options: (['create', 'existing'] as const).map((value) => ({
    value,
    label: serverText(`authenticators.signUp.${value}`),
  })),
});

/** Where the provider sends the browser back, below the application's public path. */
function callbackUrl(
  providerId: string,
  { app }: AuthenticatorBuildContext,
): string {
  const path = joinBasePath(
    app.publicBasePath,
    `/api/auth/callback/${providerId}`,
  );
  return app.publicOrigin
    ? `${app.publicOrigin.replace(/\/+$/u, '')}${path}`
    : path;
}

function callbackHint(
  providerId: string,
  context: AuthenticatorBuildContext,
): readonly AuthenticatorCallbackHint[] {
  return [
    {
      label: serverText('authenticators.hints.callbackUrl'),
      value: callbackUrl(providerId, context),
    },
  ];
}

const SIGN_UP_FIELD = {
  type: 'string',
  enum: ['create', 'existing'],
  default: 'create',
  writable: true,
  description:
    'Whether signing in with an unknown account creates a user, or only existing users may sign in.',
} as const;

const OIDC_ENDPOINTS_MESSAGE =
  'Set discoveryUrl, or both authorizationUrl and tokenUrl.';

function oidcEndpointsMissing(
  entry: Pick<OidcEntry, 'discoveryUrl' | 'authorizationUrl' | 'tokenUrl'>,
): boolean {
  return !entry.discoveryUrl && (!entry.authorizationUrl || !entry.tokenUrl);
}

const OIDC_URL_FIELDS = [
  'discoveryUrl',
  'authorizationUrl',
  'tokenUrl',
  'userInfoUrl',
] as const;

/** Why a value cannot be an endpoint of an identity provider, or `null`. The browser is sent to some of them. */
function endpointProblem(value: string): string | null {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  return url?.protocol === 'https:' || url?.protocol === 'http:'
    ? null
    : 'must be a complete http or https URL.';
}

function isTextList(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'string' && item.trim() !== '')
  );
}

const TEXT_LIST_MESSAGE = 'must be a list of non-empty texts.';

/** The rules a type shares with its configuration variant, so both report the same conflicts. */
const socialRules: Pick<
  AuthenticatorType<SocialEntry>,
  'type' | 'multiple' | 'validateAll'
> = {
  type: 'social',
  multiple: true,
  validateAll(entries) {
    const seen = new Set<string>();
    for (const { provider } of entries.values()) {
      if (seen.has(provider))
        return `Social provider "${provider}" can only be enabled once.`;
      seen.add(provider);
    }
    return null;
  },
};

function variant<T extends AuthenticatorEntry>(
  definition: AuthenticatorVariantDefinition<T>,
): NormalizedConfigVariant {
  return defineAuthenticatorVariant(definition);
}

/** The configuration of the authenticator types this plugin provides. */
export const builtinAuthenticatorVariants: readonly NormalizedConfigVariant[] =
  [
    variant({
      type: 'username',
      fields: {
        // Not changed at runtime: Better Auth reads a column that only the application's own migration adds.
        displayUsername: { type: 'boolean', default: false },
      },
    }),
    variant({
      type: 'device-authorization',
      fields: {
        verificationUri: { type: 'string', default: '/device', writable: true },
        expiresIn: { type: 'string', default: '10m', writable: true },
        interval: { type: 'string', default: '5s', writable: true },
        clientIds: {
          type: 'array',
          writable: true,
          description:
            'The command-line clients that may ask for a sign-in; nocobase-cli unless set.',
        },
      },
      validate(entry, context) {
        if (Array.isArray(entry.clientIds) && !isTextList(entry.clientIds))
          context.error('clientIds', TEXT_LIST_MESSAGE);
      },
    }),
    variant({ type: 'bearer' }),
    variant({
      type: 'two-factor',
      fields: {
        issuer: {
          type: 'string',
          default: DEFAULT_TWO_FACTOR_ISSUER,
          writable: true,
          description: 'The name authenticator apps show next to the code.',
        },
        trustDeviceDays: {
          type: 'number',
          default: TRUST_DEVICE_DAYS.default,
          writable: true,
          description:
            'For how many days a trusted device is not asked for a code; 0 asks at every sign-in.',
        },
      },
      validate(entry, context) {
        // A value of another type is reported by the field itself.
        if (
          typeof entry.trustDeviceDays === 'number' &&
          !isTrustDeviceDays(entry.trustDeviceDays)
        )
          context.error('trustDeviceDays', TRUST_DEVICE_DAYS_MESSAGE);
      },
    }),
    variant<SocialEntry>({
      ...socialRules,
      fields: {
        provider: {
          type: 'string',
          required: true,
          writable: true,
          enum: SOCIAL_PROVIDERS,
        },
        label: { type: 'string', writable: true },
        clientId: { type: 'string', required: true, writable: true },
        clientSecret: {
          type: 'string',
          required: true,
          secret: true,
          writable: true,
        },
        tenantId: {
          type: 'string',
          writable: true,
          description: 'The Microsoft Entra ID tenant; only for microsoft.',
        },
        signUp: SIGN_UP_FIELD,
      },
    }),
    variant<OidcEntry>({
      type: 'oidc',
      multiple: true,
      fields: {
        label: { type: 'string', writable: true },
        discoveryUrl: { type: 'string', writable: true },
        authorizationUrl: { type: 'string', writable: true },
        tokenUrl: { type: 'string', secret: false, writable: true },
        userInfoUrl: { type: 'string', writable: true },
        clientId: { type: 'string', required: true, writable: true },
        clientSecret: {
          type: 'string',
          required: true,
          secret: true,
          writable: true,
        },
        scopes: { type: 'array', writable: true },
        pkce: { type: 'boolean', default: true, writable: true },
        signUp: SIGN_UP_FIELD,
      },
      validate(entry, context) {
        if (oidcEndpointsMissing(entry))
          context.error('discoveryUrl', OIDC_ENDPOINTS_MESSAGE);
        for (const field of OIDC_URL_FIELDS) {
          const value: unknown = entry[field];
          // A value of another type is reported by the field itself.
          const problem =
            typeof value === 'string' && value ? endpointProblem(value) : null;
          if (problem) context.error(field, problem);
        }
        if (Array.isArray(entry.scopes) && !isTextList(entry.scopes))
          context.error('scopes', TEXT_LIST_MESSAGE);
      },
    }),
  ];

/** Registers `username`, `device-authorization`, `bearer`, `two-factor`, `social` and `oidc`. */
export function registerBuiltinAuthenticators(
  registry: AuthenticatorTypeRegistry,
): void {
  registry.register<UsernameEntry>({
    type: 'username',
    label: serverText('authenticators.types.username'),
    build(entry) {
      checkTypes(entry, { displayUsername: 'boolean' });
      return {
        plugins: [
          username({ displayUsername: entry.displayUsername ?? false }),
        ],
      };
    },
  });
  registry.register<DeviceEntry>({
    type: 'device-authorization',
    label: serverText('authenticators.types.deviceAuthorization'),
    fields: [
      field('verificationUri', { hint: true }),
      field('expiresIn', { hint: true, validate: durationProblem }),
      field('interval', { hint: true, validate: durationProblem }),
      field('clientIds', { type: 'array', hint: true }),
    ],
    build(entry) {
      checkTypes(entry, {
        verificationUri: 'string',
        expiresIn: 'string',
        interval: 'string',
        clientIds: 'texts',
      });
      const allowed = entry.clientIds ?? ['nocobase-cli'];
      return {
        plugins: [
          deviceAuthorization({
            verificationUri: entry.verificationUri ?? '/device',
            expiresIn: (entry.expiresIn ?? '10m') as '10m',
            interval: (entry.interval ?? '5s') as '5s',
            validateClient: (clientId) => allowed.includes(clientId),
          }),
        ],
      };
    },
  });
  registry.register({
    type: 'bearer',
    label: serverText('authenticators.types.bearer'),
    build: () => ({ plugins: [bearer()] }),
  });
  // Without `publicSignIn`: it adds a step to password sign-in and lets nobody in by itself, so it has no entry on the
  // sign-in page and never counts as the last way to sign in.
  registry.register<TwoFactorEntry>({
    type: 'two-factor',
    label: serverText('authenticators.types.twoFactor'),
    fields: [
      field('issuer', { hint: true, placeholder: DEFAULT_TWO_FACTOR_ISSUER }),
      field('trustDeviceDays', {
        type: 'number',
        hint: true,
        validate: (value) =>
          isTrustDeviceDays(value)
            ? null
            : serverText('authenticators.problems.trustDeviceDays'),
      }),
    ],
    build(entry) {
      checkTypes(entry, { issuer: 'string' });
      const { trustDeviceDays } = entry;
      if (
        trustDeviceDays !== undefined &&
        trustDeviceDays !== null &&
        !isTrustDeviceDays(trustDeviceDays)
      )
        throw new Error(`trustDeviceDays ${TRUST_DEVICE_DAYS_MESSAGE}`);
      return { plugins: [twoFactorPlugin(entry)] };
    },
  });
  registry.register<SocialEntry>({
    ...socialRules,
    label: serverText('authenticators.types.social'),
    fields: [
      field('provider', {
        required: true,
        options: SOCIAL_PROVIDERS.map((value) => ({
          value,
          label: SOCIAL_PROVIDER_NAMES[value],
        })),
      }),
      field('label', {
        description: serverText('authenticators.fields.socialLabelHint'),
      }),
      ...CREDENTIAL_FIELDS,
      field('tenantId', { hint: true }),
      SIGN_UP_SETTING,
    ],
    identityFields: ['provider', 'clientId'],
    providerId: ({ provider }) => provider,
    callbackHints: ({ provider }, context) =>
      provider ? callbackHint(provider, context) : [],
    build(entry) {
      requireText(entry, 'provider', 'clientId', 'clientSecret');
      checkTypes(entry, { label: 'string', tenantId: 'string' });
      checkSignUp(entry.signUp);
      if (!SOCIAL_PROVIDERS.some((provider) => provider === entry.provider))
        throw new Error(
          `provider must be one of ${SOCIAL_PROVIDERS.join(', ')}.`,
        );
      return {
        social: {
          id: entry.provider,
          options: {
            clientId: entry.clientId,
            clientSecret: entry.clientSecret,
            ...(entry.tenantId ? { tenantId: entry.tenantId } : {}),
            disableSignUp: entry.signUp === 'existing',
          },
        },
        publicSignIn: {
          provider: entry.provider,
          label:
            entry.label?.trim() ||
            SOCIAL_PROVIDER_NAMES[
              entry.provider as keyof typeof SOCIAL_PROVIDER_NAMES
            ],
        },
      };
    },
  });
  registry.register<OidcEntry>({
    type: 'oidc',
    multiple: true,
    label: serverText('authenticators.types.oidc'),
    fields: [
      field('label', { hint: true }),
      field('discoveryUrl', {
        hint: true,
        placeholder: 'https://sso.example.com/.well-known/openid-configuration',
      }),
      ...CREDENTIAL_FIELDS,
      SIGN_UP_SETTING,
      field('authorizationUrl', { hint: true, advanced: true }),
      field('tokenUrl', { advanced: true }),
      field('userInfoUrl', { advanced: true }),
      field('scopes', { type: 'array', hint: true, advanced: true }),
      field('pkce', { type: 'boolean', hint: true, advanced: true }),
    ],
    identityFields: ['discoveryUrl', 'authorizationUrl', 'clientId'],
    callbackHints: (_entry, context) => callbackHint(context.name, context),
    test: (entry, context) =>
      testOidcConnection(
        entry,
        callbackUrl(context.name, context),
        context.restrictDiscovery,
      ),
    build(entry, { name }) {
      requireText(entry, 'clientId', 'clientSecret');
      checkTypes(entry, {
        label: 'string',
        discoveryUrl: 'string',
        authorizationUrl: 'string',
        tokenUrl: 'string',
        userInfoUrl: 'string',
        scopes: 'texts',
        pkce: 'boolean',
      });
      checkSignUp(entry.signUp);
      if (oidcEndpointsMissing(entry)) throw new Error(OIDC_ENDPOINTS_MESSAGE);
      const { discoveryUrl, authorizationUrl, tokenUrl, userInfoUrl } = entry;
      for (const field of OIDC_URL_FIELDS) {
        const value = entry[field];
        const problem = value ? endpointProblem(value) : null;
        if (problem) throw new Error(`${field} ${problem}`);
      }
      const label = entry.label?.trim() || titleOf(name);
      return {
        oauth: {
          providerId: name,
          name: label,
          clientId: entry.clientId,
          clientSecret: entry.clientSecret,
          ...(discoveryUrl ? { discoveryUrl } : {}),
          ...(authorizationUrl ? { authorizationUrl } : {}),
          ...(tokenUrl ? { tokenUrl } : {}),
          ...(userInfoUrl ? { userInfoUrl } : {}),
          scopes: [...(entry.scopes ?? ['openid', 'profile', 'email'])],
          pkce: entry.pkce ?? true,
          // The standard names a person by `sub`. Better Auth looks for `id` when it has no discovery document.
          accountSubject: ({ profile }) =>
            String(profile.sub ?? profile.id ?? ''),
          disableSignUp: entry.signUp === 'existing',
        },
        publicSignIn: {
          provider: name,
          label,
        },
      };
    },
  });
}

function requireText(
  entry: AuthenticatorEntry,
  ...fields: readonly string[]
): void {
  const missing = fields.filter((field) => {
    const value = entry[field];
    return typeof value !== 'string' || !value.trim();
  });
  if (missing.length) throw new Error(`${missing.join(', ')} must be set.`);
}

/**
 * Refuses an optional setting of the wrong type. The configuration only warns about one, so that a broken entry does not
 * stop the application, and a value such as `pkce: "false"` would otherwise take effect as its opposite.
 */
function checkTypes(
  entry: AuthenticatorEntry,
  fields: Readonly<Record<string, 'string' | 'boolean' | 'texts'>>,
): void {
  for (const [field, type] of Object.entries(fields)) {
    const value = entry[field];
    if (value === undefined || value === null) continue;
    if (type === 'texts') {
      if (!isTextList(value)) throw new Error(`${field} ${TEXT_LIST_MESSAGE}`);
    } else if (typeof value !== type)
      throw new Error(
        `${field} must be ${type === 'boolean' ? 'true or false' : 'a text'}.`,
      );
  }
}

/** Read strictly: an unknown value must not fall back to creating users. */
function checkSignUp(value: unknown): void {
  if (value !== undefined && value !== 'create' && value !== 'existing')
    throw new Error('signUp must be create or existing.');
}
