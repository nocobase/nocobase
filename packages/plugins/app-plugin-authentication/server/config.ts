import {
  assertMailerReference,
  type MailersConfig,
} from '@nocobase/app-server/mailers/config';
import {
  AUTHENTICATOR_NAME_PATTERN,
  RESERVED_AUTHENTICATOR_NAMES,
} from './authenticators/compile.js';
import type { AuthenticatorEntry } from './authenticators/types.js';
import { authEmailIssues, type AuthEmailConfig } from './email-config.js';
import { configuredResetOrigin } from './public-origin.js';
export type { AuthEmailConfig } from './email-config.js';
import {
  ApplicationNotConfiguredError,
  assertSecretIsNotPlaceholder,
  defineAppConfig,
  envString,
  envBoolean,
  envInteger,
  type AppConfigDefinition,
  type AppConfigFactory,
  type ConfigValidator,
} from '@nocobase/app-server/config';

export type AuthConfig = import('better-auth').BetterAuthOptions & {
  readonly email?: AuthEmailConfig;
  readonly passwordReset?: import('./password-reset.js').PasswordResetConfig;
  /**
   * The sign-in methods the configuration turns on, by name: plain data that `config.yml`, the configuration store and
   * environment variables can change while the application runs. Each entry's `type` is one a plugin registered with
   * `authenticatorTypesToken`. They are turned into Better Auth options and never passed to it as they are; `plugins`
   * and `socialProviders` set in code win over an authenticator of the same id.
   */
  readonly authenticators?: Readonly<Record<string, AuthenticatorEntry>>;
};

/**
 * The `auth` fields the browser may read, through `config.public`. `useSignUpAvailable()` on the client combines them;
 * keep the two in step.
 */
export const AUTH_PUBLIC_PATHS: readonly string[] = [
  'emailAndPassword.enabled',
  'emailAndPassword.disableSignUp',
];

/** The environment variables that set `auth` fields, which this plugin reads. */
const AUTH_ENVIRONMENT = {
  AUTH_PASSWORD_RESET_MAILER: envString('passwordReset.mailer', {
    required: false,
    description: 'Named application mailer for password reset.',
  }),
  AUTH_EMAIL_PROVIDER: envString('email.provider', {
    required: false,
    description: 'Authentication email provider: smtp or resend.',
  }),
  AUTH_EMAIL_HOST: envString('email.host', {
    required: false,
    description: 'Authentication SMTP host.',
  }),
  AUTH_EMAIL_PORT: envInteger('email.port', {
    required: false,
    description: 'Authentication SMTP port.',
  }),
  AUTH_EMAIL_SECURE: envBoolean('email.secure', {
    required: false,
    description: 'Use TLS for authentication SMTP.',
  }),
  AUTH_EMAIL_USER: envString('email.auth.user', {
    required: false,
    description: 'Authentication SMTP username.',
  }),
  AUTH_EMAIL_PASSWORD: envString('email.auth.pass', {
    required: false,
    description: 'Authentication SMTP password.',
    secret: true,
  }),
  AUTH_EMAIL_FROM: envString('email.from', {
    required: false,
    description: 'Authentication email sender.',
  }),
  AUTH_EMAIL_REPLY_TO: envString('email.replyTo', {
    required: false,
    description: 'Authentication email reply address.',
  }),
  AUTH_EMAIL_API_KEY: envString('email.apiKey', {
    required: false,
    description: 'Authentication Resend API key.',
    secret: true,
  }),
  AUTH_SECRET: envString('secret', {
    description:
      'The legacy sign-in secret; keys are derived from SECRETS_KEYS when it is set.',
    secret: true,
    generate: 'secret',
  }),
};

const BOOLEAN_FIELDS = [
  'enabled',
  'disableSignUp',
  'autoSignIn',
  'requireEmailVerification',
] as const;

/** The limits the settings page and the configuration hold each editable number to. */
export const AUTH_NUMBER_LIMITS = {
  passwordLength: { min: 1, max: 256 },
  /** Seconds: five minutes to a year. */
  sessionExpiresIn: { min: 300, max: 31_536_000 },
  /** Seconds; no more than the session lasts. */
  sessionUpdateAge: { min: 0, max: 31_536_000 },
  /** Seconds. */
  rateLimitWindow: { min: 1, max: 86_400 },
  rateLimitMax: { min: 1, max: 100_000 },
} as const;

/** Better Auth's own password lengths, which apply while the configuration sets none. */
export const DEFAULT_PASSWORD_LENGTH = { min: 8, max: 128 } as const;

/**
 * The settings the settings page edits. Each is applied to new requests as soon as it is saved: the provider builds
 * Better Auth again with the new values (`Auth.reconfigure`) and selects the password reset mailer again.
 */
export const AUTH_EDITABLE_PATHS: readonly string[] = [
  'emailAndPassword.enabled',
  'emailAndPassword.disableSignUp',
  'emailAndPassword.autoSignIn',
  'emailAndPassword.requireEmailVerification',
  'emailAndPassword.minPasswordLength',
  'emailAndPassword.maxPasswordLength',
  'passwordReset.enabled',
  'passwordReset.mailer',
  'session.expiresIn',
  'session.updateAge',
  'session.storeSessionInDatabase',
  'session.cookieCache.enabled',
  'rateLimit.enabled',
  'rateLimit.window',
  'rateLimit.max',
];

/**
 * Whether verification emails can be sent: the application's own `emailVerification.sendVerificationEmail`, the email
 * one-time code plugin, which sends its own, or, when `mailSender` says so, the application mailer password reset
 * selects (see `selectsMailSender`).
 */
export function hasVerificationEmailSender(
  auth: Pick<AuthConfig, 'emailVerification' | 'plugins'>,
  mailSender = false,
): boolean {
  return (
    typeof auth.emailVerification?.sendVerificationEmail === 'function' ||
    (auth.plugins?.some((plugin) => plugin.id === 'email-otp') ?? false) ||
    mailSender
  );
}

/**
 * Whether this plugin can send its own emails, from the configuration alone: the sender password reset selects can
 * send (see `hasMailSender`), and the application has a fixed public origin to build links from.
 */
export function selectsMailSender(
  auth: Pick<AuthConfig, 'email' | 'passwordReset'>,
  sources: {
    readonly mailers?: MailersConfig;
    readonly channels?: Readonly<Record<string, unknown>>;
    readonly publicOrigin?: string;
  },
): boolean {
  return (
    !!sources.publicOrigin &&
    configuredResetOrigin(sources.publicOrigin) &&
    hasMailSender(auth, sources)
  );
}

/**
 * Whether the sender password reset selects can send, in its precedence: `auth.passwordReset.mailer`, `auth.passwordReset.emailChannel`,
 * `auth.email`, `mailers.default`, then the `system-email` channel.
 */
export function hasMailSender(
  auth: Pick<AuthConfig, 'email' | 'passwordReset'>,
  sources: {
    readonly mailers?: MailersConfig;
    readonly channels?: Readonly<Record<string, unknown>>;
  },
): boolean {
  const mailers = sources.mailers ?? {};
  const mailer = (name: unknown): boolean => {
    try {
      assertMailerReference(mailers, name, 'mailer');
      return true;
    } catch {
      return false;
    }
  };
  const channel = (name: string): boolean => {
    const value = sources.channels?.[name];
    return (
      typeof value === 'object' &&
      value !== null &&
      Reflect.get(value, 'enabled') !== false
    );
  };
  const reset = auth.passwordReset;
  if (reset?.mailer !== undefined) return mailer(reset.mailer);
  if (reset?.emailChannel !== undefined) return channel(reset.emailChannel);
  if (auth.email) return true;
  if (mailers.default !== undefined) return mailer(mailers.default);
  return channel('system-email');
}

function checkInteger(
  context: Parameters<ConfigValidator<AuthConfig>>[1],
  path: string,
  value: unknown,
  { min, max }: { readonly min: number; readonly max: number },
): value is number | undefined {
  if (value === undefined) return true;
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  ) {
    context.error(path, `must be a whole number from ${min} to ${max}.`);
    return false;
  }
  return true;
}

/** The rules this plugin holds the `auth` section to, whichever application declares it. */
export const validateAuthConfig: ConfigValidator<AuthConfig> = (
  auth,
  context,
) => {
  if (
    auth.passwordReset?.mailer !== undefined &&
    auth.passwordReset.emailChannel !== undefined
  )
    context.error(
      'passwordReset.mailer',
      'mailer and emailChannel are mutually exclusive.',
    );
  if (auth.passwordReset?.mailer !== undefined) {
    try {
      assertMailerReference(
        (context.get?.('mailers') ?? {}) as MailersConfig,
        auth.passwordReset.mailer,
        'auth.passwordReset.mailer',
      );
    } catch (error) {
      context.error(
        'passwordReset.mailer',
        error instanceof Error ? error.message : 'Invalid mailer reference.',
      );
    }
  }
  for (const issue of authEmailIssues(auth.email))
    context.error(issue.path, issue.message);
  if (
    auth.passwordReset?.enabled !== undefined &&
    typeof auth.passwordReset.enabled !== 'boolean'
  )
    context.error('passwordReset.enabled', 'must be true or false.');
  if (
    auth.passwordReset?.emailChannel !== undefined &&
    (typeof auth.passwordReset.emailChannel !== 'string' ||
      !auth.passwordReset.emailChannel.trim())
  )
    context.error('passwordReset.emailChannel', 'must be a non-empty string.');
  const emailAndPassword: Record<string, unknown> =
    (auth.emailAndPassword as Record<string, unknown> | undefined) ?? {};
  for (const field of BOOLEAN_FIELDS) {
    const value = emailAndPassword[field];
    if (value !== undefined && typeof value !== 'boolean') {
      context.error(`emailAndPassword.${field}`, 'must be true or false.');
    }
  }
  const limits = AUTH_NUMBER_LIMITS;
  const minLength = emailAndPassword.minPasswordLength;
  const maxLength = emailAndPassword.maxPasswordLength;
  if (
    checkInteger(
      context,
      'emailAndPassword.minPasswordLength',
      minLength,
      limits.passwordLength,
    ) &&
    checkInteger(
      context,
      'emailAndPassword.maxPasswordLength',
      maxLength,
      limits.passwordLength,
    ) &&
    (minLength ?? DEFAULT_PASSWORD_LENGTH.min) >
      (maxLength ?? DEFAULT_PASSWORD_LENGTH.max)
  )
    context.error(
      'emailAndPassword.minPasswordLength',
      'must not be greater than emailAndPassword.maxPasswordLength.',
    );
  if (
    emailAndPassword.requireEmailVerification === true &&
    !hasVerificationEmailSender(
      auth,
      context.get !== undefined &&
        selectsMailSender(auth, {
          mailers: context.get('mailers') as MailersConfig | undefined,
          channels: (
            context.get('notification') as
              { channels?: Readonly<Record<string, unknown>> } | undefined
          )?.channels,
          publicOrigin: (
            context.get('app') as { publicOrigin?: string } | undefined
          )?.publicOrigin,
        }),
    )
  ) {
    const message =
      'needs a mail sender: add an email channel on System settings › Notifications, or set emailVerification.sendVerificationEmail in code.';
    // A value saved from the settings page is refused; one an existing deployment sets keeps starting, with a warning.
    if (context.isStored?.('emailAndPassword.requireEmailVerification'))
      context.error('emailAndPassword.requireEmailVerification', message);
    else context.warning('emailAndPassword.requireEmailVerification', message);
  }
  const session: Record<string, unknown> =
    (auth.session as Record<string, unknown> | undefined) ?? {};
  const expiresIn = session.expiresIn;
  if (
    checkInteger(
      context,
      'session.expiresIn',
      expiresIn,
      limits.sessionExpiresIn,
    ) &&
    checkInteger(
      context,
      'session.updateAge',
      session.updateAge,
      limits.sessionUpdateAge,
    ) &&
    session.updateAge !== undefined &&
    session.updateAge > (expiresIn ?? 604_800)
  )
    context.error(
      'session.updateAge',
      'must not be greater than session.expiresIn.',
    );
  for (const field of ['storeSessionInDatabase'] as const)
    if (session[field] !== undefined && typeof session[field] !== 'boolean')
      context.error(`session.${field}`, 'must be true or false.');
  const cookieCache: unknown = session.cookieCache;
  if (
    cookieCache &&
    typeof cookieCache === 'object' &&
    Reflect.get(cookieCache, 'enabled') !== undefined &&
    typeof Reflect.get(cookieCache, 'enabled') !== 'boolean'
  )
    context.error('session.cookieCache.enabled', 'must be true or false.');
  const rateLimit: Record<string, unknown> =
    (auth.rateLimit as Record<string, unknown> | undefined) ?? {};
  if (rateLimit.enabled !== undefined && typeof rateLimit.enabled !== 'boolean')
    context.error('rateLimit.enabled', 'must be true or false.');
  checkInteger(
    context,
    'rateLimit.window',
    rateLimit.window,
    limits.rateLimitWindow,
  );
  checkInteger(context, 'rateLimit.max', rateLimit.max, limits.rateLimitMax);
  const registrationWarning = registrationFeedbackWarning(auth);
  if (registrationWarning) {
    context.warning(
      'emailAndPassword.autoSignIn',
      registrationWarning.message,
      { fix: registrationWarning.fix },
    );
  }
  if (
    emailAndPassword.enabled === false &&
    emailAndPassword.disableSignUp === false &&
    context.isUserProvided('emailAndPassword.disableSignUp')
  ) {
    context.warning(
      'emailAndPassword.disableSignUp',
      'has no effect while emailAndPassword.enabled is false.',
    );
  }
};

/** Shared by configuration checks and startup logging, which does not emit configuration warnings. */
export function registrationFeedbackWarning(
  auth: AuthConfig,
): { readonly message: string; readonly fix: string } | undefined {
  const options = auth.emailAndPassword;
  if (
    options?.enabled === false ||
    options?.disableSignUp === true ||
    options?.autoSignIn !== false ||
    options.requireEmailVerification ||
    options.onExistingUserSignUp
  )
    return undefined;
  return {
    message:
      'Sign-up can return an accepted response for an existing email without creating an account or signing in. Without email verification or an existing-user notification, users receive no account-specific guidance.',
    fix: 'In server/config/auth.ts or config.yml, set auth.emailAndPassword.autoSignIn to true, enable requireEmailVerification with a verification email sender, or configure onExistingUserSignUp to notify the email owner. Keep unsigned-in responses neutral.',
  };
}

/**
 * Declares the `auth` section with this plugin's validation and public fields, in place of `defineAppConfig`.
 *
 * An application that keeps a plain `defineAppConfig` still starts, but its `auth` settings go unchecked and the
 * browser cannot tell whether sign-up is open, so the plugin warns about it at startup. A `validate` given here runs
 * after the plugin's own.
 */
export function defineAuthConfig(
  definition: AppConfigDefinition<AuthConfig>,
): AppConfigFactory<AuthConfig> {
  if (
    definition.public?.some(
      (path) =>
        path === 'email' ||
        path.startsWith('email.') ||
        path === 'authenticators' ||
        path.startsWith('authenticators.') ||
        path === 'passwordReset' ||
        path === 'passwordReset.mailer' ||
        path.startsWith('passwordReset.mailer.'),
    )
  )
    throw new Error(
      'Authentication email configuration and authenticators must remain private. Remove email, password-reset mailer and authenticator fields from public configuration.',
    );
  const extra =
    definition.validate === undefined
      ? []
      : Array.isArray(definition.validate)
        ? (definition.validate as readonly ConfigValidator<AuthConfig>[])
        : [definition.validate as ConfigValidator<AuthConfig>];
  return defineAppConfig<AuthConfig>({
    writable: [...AUTH_EDITABLE_PATHS, 'authenticators.*.type'],
    // Better Auth is built once at startup; the provider builds it again when one of the settings the page edits
    // changes, so those apply at once and everything else waits for a restart.
    apply: {
      '*': 'restart',
      ...Object.fromEntries(AUTH_EDITABLE_PATHS.map((path) => [path, 'live'])),
      'authenticators.**': 'live',
    },
    liveMode: 'subscribe',
    ...definition,
    dynamicEntries: {
      'authenticators.*': {
        keyPattern: AUTHENTICATOR_NAME_PATTERN,
        reserved: RESERVED_AUTHENTICATOR_NAMES,
        // An authenticator that cannot be used is left out; the application still starts and people still sign in.
        isolated: true,
      },
      ...definition.dynamicEntries,
    },
    variants: {
      // Every type adds its own fields through its plugin's `configVariants`.
      'authenticators.*': { by: 'type', fields: {} },
      ...definition.variants,
    },
    fields: {
      'emailAndPassword.enabled': { type: 'boolean', secret: false },
      'emailAndPassword.disableSignUp': { type: 'boolean' },
      'emailAndPassword.autoSignIn': { type: 'boolean', secret: false },
      'emailAndPassword.requireEmailVerification': {
        type: 'boolean',
        secret: false,
      },
      'emailAndPassword.minPasswordLength': {
        type: 'number',
        secret: false,
        description: 'Fewest characters a password may have.',
      },
      'emailAndPassword.maxPasswordLength': {
        type: 'number',
        secret: false,
        description: 'Most characters a password may have.',
      },
      'passwordReset.enabled': { type: 'boolean' },
      'passwordReset.mailer': {
        type: 'string',
        description: 'Name of an application mailer.',
      },
      'session.expiresIn': {
        type: 'number',
        secret: false,
        description: 'Seconds a sign-in lasts.',
      },
      'session.updateAge': {
        type: 'number',
        secret: false,
        description: 'Seconds after which a used session is extended.',
      },
      'session.storeSessionInDatabase': { type: 'boolean', secret: false },
      'session.cookieCache.enabled': { type: 'boolean', secret: false },
      'rateLimit.enabled': { type: 'boolean' },
      'rateLimit.window': {
        type: 'number',
        description: 'Seconds over which sign-in attempts are counted.',
      },
      'rateLimit.max': {
        type: 'number',
        description: 'Attempts allowed within the window.',
      },
      ...definition.fields,
    },
    validate: [validateAuthConfig, ...extra],
    public: [...new Set([...AUTH_PUBLIC_PATHS, ...(definition.public ?? [])])],
    env: { ...AUTH_ENVIRONMENT, ...definition.env },
  });
}

/** The purpose Better Auth's keys are derived for from the application's secrets keys. */
export const BETTER_AUTH_SECRETS_PURPOSE =
  '@nocobase/app-plugin-authentication/better-auth';

/** What the secrets service offers this plugin; the subset `resolveAuthSecrets` reads. */
export interface AuthSecretsSource {
  readonly ready: boolean;
  keyring(purpose: string): { version: number; value: string }[];
}

/** The keys Better Auth signs and encrypts with, as its `secret` and `secrets` options take them. */
export interface ResolvedAuthSecrets {
  readonly secret?: string;
  readonly secrets?: { version: number; value: string }[];
}

/**
 * The keys sessions and tokens are signed and encrypted with, or a refusal to start without any.
 *
 * `auth.secrets` set by the application is used as it is. Otherwise Better Auth's versioned `secrets` are derived from
 * the application's secrets keys, so rotating those rotates these, and an `auth.secret` beside them is passed on as
 * Better Auth's legacy secret, which still decrypts what was encrypted before the keys were configured. Without
 * secrets keys, `auth.secret` alone works as it always did.
 */
export function resolveAuthSecrets(
  auth: Pick<AuthConfig, 'secret' | 'secrets'>,
  secrets: AuthSecretsSource | undefined,
): ResolvedAuthSecrets {
  // Checked ahead of everything else, because the placeholder is a non-empty string that would otherwise be taken as
  // a configured secret, and it is the same string in every installation that copied `config.example.yml`.
  assertSecretIsNotPlaceholder(auth.secret, 'auth.secret');
  const secret = auth.secret?.trim() ? auth.secret : undefined;
  // Every configured key signs and decrypts, so each is held to the same rule as `auth.secret`.
  auth.secrets?.forEach((entry, index) => {
    const key = `auth.secrets[${index}].value`;
    assertSecretIsNotPlaceholder(entry?.value, key);
    if (typeof entry?.value !== 'string' || !entry.value.trim())
      throw new Error(`${key} must not be empty.`);
  });

  if (auth.secrets?.length)
    return secret
      ? { secret, secrets: auth.secrets }
      : { secrets: auth.secrets };
  if (secrets?.ready) {
    const derived = secrets.keyring(BETTER_AUTH_SECRETS_PURPOSE);
    return secret ? { secret, secrets: derived } : { secrets: derived };
  }
  if (secret) return { secret };

  // The fact only: a standalone start adds `pnpm nocobase config init`, and a host shows this to an operator whose
  // configuration lives in the host, where that advice would be wrong.
  throw new ApplicationNotConfiguredError('secrets.keys is not set.', {
    key: 'secrets.keys',
    environmentVariable: 'SECRETS_KEYS',
  });
}

/**
 * `auth.secret` alone, or a refusal to start without it.
 *
 * @deprecated The provider reads `resolveAuthSecrets`, which also derives Better Auth's keys from `secrets.keys`.
 */
export function resolveAuthSecret(secret: string | undefined): string {
  assertSecretIsNotPlaceholder(secret, 'auth.secret');
  if (secret) return secret;
  throw new ApplicationNotConfiguredError('auth.secret is not set.', {
    key: 'auth.secret',
    environmentVariable: 'AUTH_SECRET',
  });
}
