import type { NormalizedConfigVariant } from '@nocobase/app-server/config';
import { bearer, deviceAuthorization, username } from 'better-auth/plugins';

import {
  defineAuthenticatorVariant,
  type AuthenticatorVariantDefinition,
} from './conflicts.js';
import type {
  AuthenticatorEntry,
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

type SignUpPolicy = 'create' | 'existing';

interface SocialEntry extends AuthenticatorEntry {
  readonly provider: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly tenantId?: string;
  readonly signUp?: SignUpPolicy;
}

interface OidcEntry extends AuthenticatorEntry {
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
        displayUsername: { type: 'boolean', default: false, writable: true },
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
    variant<SocialEntry>({
      ...socialRules,
      fields: {
        provider: {
          type: 'string',
          required: true,
          writable: true,
          enum: SOCIAL_PROVIDERS,
        },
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

/** Registers `username`, `device-authorization`, `bearer`, `social` and `oidc`. */
export function registerBuiltinAuthenticators(
  registry: AuthenticatorTypeRegistry,
): void {
  registry.register<UsernameEntry>({
    type: 'username',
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
    build: () => ({ plugins: [bearer()] }),
  });
  registry.register<SocialEntry>({
    ...socialRules,
    identityFields: ['provider', 'clientId'],
    build(entry) {
      requireText(entry, 'provider', 'clientId', 'clientSecret');
      checkTypes(entry, { tenantId: 'string' });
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
        publicSignIn: {},
      };
    },
  });
  registry.register<OidcEntry>({
    type: 'oidc',
    multiple: true,
    identityFields: ['discoveryUrl', 'authorizationUrl', 'clientId'],
    build(entry, { name }) {
      requireText(entry, 'clientId', 'clientSecret');
      checkTypes(entry, {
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
      return {
        oauth: {
          providerId: name,
          clientId: entry.clientId,
          clientSecret: entry.clientSecret,
          ...(discoveryUrl ? { discoveryUrl } : {}),
          ...(authorizationUrl ? { authorizationUrl } : {}),
          ...(tokenUrl ? { tokenUrl } : {}),
          ...(userInfoUrl ? { userInfoUrl } : {}),
          scopes: [...(entry.scopes ?? ['openid', 'profile', 'email'])],
          pkce: entry.pkce ?? true,
          disableSignUp: entry.signUp === 'existing',
        },
        publicSignIn: {},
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
