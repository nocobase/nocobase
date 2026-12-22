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
      },
    }),
  ];

/** Registers `username`, `device-authorization`, `bearer`, `social` and `oidc`. */
export function registerBuiltinAuthenticators(
  registry: AuthenticatorTypeRegistry,
): void {
  registry.register<UsernameEntry>({
    type: 'username',
    build: (entry) => ({
      plugins: [
        username({
          displayUsername: entry.displayUsername ?? false,
        }),
      ],
    }),
  });
  registry.register<DeviceEntry>({
    type: 'device-authorization',
    build(entry) {
      const allowed = entry.clientIds ?? ['nocobase-cli'];
      if (!Array.isArray(allowed))
        throw new Error('clientIds must be a list of client ids.');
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
      checkSignUp(entry.signUp);
      if (oidcEndpointsMissing(entry)) throw new Error(OIDC_ENDPOINTS_MESSAGE);
      const { discoveryUrl, authorizationUrl, tokenUrl, userInfoUrl } = entry;
      for (const [field, url] of Object.entries({
        discoveryUrl,
        authorizationUrl,
        tokenUrl,
        userInfoUrl,
      }))
        if (url && !URL.canParse(url))
          throw new Error(`${field} must be a complete URL.`);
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

/** Read strictly: an unknown value must not fall back to creating users. */
function checkSignUp(value: unknown): void {
  if (value !== undefined && value !== 'create' && value !== 'existing')
    throw new Error('signUp must be create or existing.');
}
