import { z } from 'zod';

import type { ActiveAuthenticatorView } from '../../shared/authenticators.js';
import type {
  AuthenticationSettings,
  AuthenticationSettingsChange,
  AuthenticationSettingsUpdate,
  ConfigOrigin,
  SignInMethodText,
} from '../../shared/settings.js';
import { AUTH_NUMBER_LIMITS } from '../config.js';

/** The public authentication capabilities returned without a session. */
export interface PasswordResetCapability {
  readonly passwordResetAvailable: boolean;
  /** Whether people can sign in with a password, by email address or username. */
  readonly passwordSignInAvailable: boolean;
  /** For how many days a device can be trusted to skip the two-factor code; 0 when it cannot. */
  readonly trustDeviceDays: number;
}

export const PasswordResetCapabilitySchema: z.ZodObject<{
  passwordResetAvailable: z.ZodBoolean;
  passwordSignInAvailable: z.ZodBoolean;
  trustDeviceDays: z.ZodNumber;
}> = z
  .object({
    passwordResetAvailable: z.boolean().meta({
      description: 'Whether password reset by email is configured.',
    }),
    passwordSignInAvailable: z.boolean().meta({
      description:
        'Whether people can sign in with a password, by email address or username.',
    }),
    trustDeviceDays: z.number().meta({
      description:
        'For how many days a person can trust a device, which then skips the two-factor code; 0 when every sign-in asks for it or two-factor authentication is off.',
    }),
  })
  .meta({
    ref: 'AuthenticationPasswordResetCapability',
    description: 'What people can do with a password.',
  });

const ConfigOriginSchema: z.ZodType<ConfigOrigin> = z
  .object({
    path: z.string().meta({
      description: 'The configuration path, such as `auth.session.expiresIn`.',
    }),
    source: z.enum(['env', 'store', 'file', 'code', 'default']).meta({
      description:
        'Where the value comes from: an environment variable, a value saved from the settings page, `config.yml`, the application code, or the default.',
    }),
    env: z
      .string()
      .optional()
      .meta({ description: 'The environment variable, for `env`.' }),
  })
  .meta({ ref: 'AuthenticationConfigOrigin' });

const TextSchema: z.ZodType<SignInMethodText> = z
  .object({ key: z.string(), ns: z.string(), defaultValue: z.string() })
  .meta({
    ref: 'AuthenticationText',
    description: 'A translatable text and its English default.',
  });

const setting = <TValue extends z.ZodType>(schema: TValue) =>
  z.object({
    value: schema,
    origin: ConfigOriginSchema,
    editable: z.boolean().optional().meta({
      description:
        'For a setting the settings page edits: whether a saved value is the one in use.',
    }),
  });

const InvitationSenderSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('mailer'),
    mailer: z.string(),
    followsDefault: z.boolean(),
  }),
  z.object({ kind: z.enum(['legacyChannel', 'none']) }),
]);

export const AuthenticationSettingsSchema: z.ZodObject = z
  .object({
    configuration: z
      .object({
        revision: z.string().meta({
          description:
            'The configuration revision; send it back when changing the settings.',
        }),
        storeEnabled: z.boolean(),
        canConfigure: z.boolean().meta({
          description: 'Whether the caller may change the settings.',
        }),
      })
      .optional()
      .meta({
        description:
          'How the settings can be changed; absent when the application cannot save them at runtime.',
      }),
    issues: z.array(
      z.object({
        code: z.enum([
          'passwordResetUnavailable',
          'publicOriginMissing',
          'registrationFeedback',
        ]),
        path: z.string(),
      }),
    ),
    app: z.object({
      publicOrigin: setting(z.string().nullable()),
      authBasePath: z.string(),
      authBaseUrl: z.string().nullable(),
    }),
    methods: z.array(
      z.object({
        id: z.string(),
        title: TextSchema,
        description: TextSchema.optional(),
        config: z.string().optional(),
        configNote: TextSchema.optional(),
        status: z.enum([
          'enabled',
          'incomplete',
          'disabled',
          'error',
          'notConfigured',
        ]),
        origin: ConfigOriginSchema.optional(),
        signInEntry: z.boolean(),
        entryLabel: z
          .object({
            label: z.string().optional(),
            labels: z.record(z.string(), z.string()).optional(),
          })
          .optional(),
        entryTitle: TextSchema.optional(),
        detailsPath: z.string().optional(),
        providers: z.array(z.string()),
        incompleteProviders: z
          .array(z.object({ id: z.string(), missing: z.array(z.string()) }))
          .optional(),
        codeProviders: z
          .array(z.object({ id: z.string(), name: z.string() }))
          .optional()
          .meta({
            description:
              "The providers the application's code configures, rather than an authenticator.",
          }),
        authenticator: z.string().optional().meta({
          description:
            'The entry of `auth.authenticators` that is edited for this method.',
        }),
        failedAuthenticators: z
          .array(z.object({ name: z.string(), message: z.string() }))
          .optional()
          .meta({
            description:
              'The authenticators of this method the application leaves out, with the reason.',
          }),
        guide: z.enum(['sso', 'social', 'passkey']).optional(),
      }),
    ),
    signInPage: z.object({
      password: z.boolean(),
      signUp: z.boolean(),
      forgotPassword: z.boolean(),
    }),
    registration: z.object({
      selfSignUp: setting(z.boolean()),
      autoSignIn: setting(z.boolean()),
      requireEmailVerification: setting(z.boolean()),
      verificationSender: z.boolean().meta({
        description:
          'Whether the application can send verification emails, which email verification needs.',
      }),
      invitations: z
        .object({
          mailer: setting(z.string().nullable()),
          sender: InvitationSenderSchema,
          fallback: InvitationSenderSchema,
        })
        .nullable()
        .meta({
          description:
            'Invitation emails: the mailer chosen in users.invitations.mailer, what sends them now and what sends them while none is chosen; null without user invitations.',
        }),
    }),
    password: z.object({
      enabled: setting(z.boolean()),
      minLength: setting(z.number()),
      maxLength: setting(z.number()),
      username: z
        .object({
          minLength: z.number(),
          maxLength: z.number(),
          origin: ConfigOriginSchema,
        })
        .nullable(),
    }),
    passwordReset: z.object({
      available: z.boolean(),
      passwordSignIn: z.boolean(),
      enabled: setting(z.boolean().nullable()),
      mailer: setting(z.string().nullable()),
      mailers: z.array(
        z.object({
          name: z.string(),
          provider: z.string(),
          isDefault: z.boolean(),
        }),
      ),
      fallback: z
        .object({
          kind: z.enum(['mailer', 'inline', 'legacyChannel', 'custom', 'none']),
          mailer: z.string().optional(),
          provider: z.string().optional(),
        })
        .meta({
          description:
            'What sends reset and verification emails while mailer is not set, such as the default mailer.',
        }),
      customSender: z.boolean(),
      sender: z.object({
        kind: z.enum(['mailer', 'inline', 'legacyChannel', 'custom', 'none']),
        mailer: z.string().optional(),
        provider: z.string().optional(),
        configured: z.boolean(),
        origin: ConfigOriginSchema,
      }),
      publicOrigin: z.boolean(),
    }),
    session: z.object({
      expiresIn: setting(z.number()),
      updateAge: setting(z.number()),
      storage: setting(z.enum(['database', 'cache'])),
      cookieCache: setting(z.boolean()),
      cookie: z.object({
        secure: z.boolean(),
        sameSite: z.string(),
        httpOnly: z.boolean(),
        origin: ConfigOriginSchema,
      }),
    }),
    security: z.object({
      signingKeys: z.object({
        kind: z.enum(['authSecrets', 'secretsKeys', 'authSecret']),
        origin: ConfigOriginSchema,
        versions: z.array(z.number()),
        currentVersion: z.number().nullable(),
        legacySecret: z.boolean(),
      }),
      encryptOAuthTokens: setting(z.boolean()),
      rateLimit: z.object({
        enabled: setting(z.boolean()),
        window: setting(z.number()),
        max: setting(z.number()),
      }),
      blockedAccounts: z
        .object({
          disabledUsers: z.number().int(),
          serviceAccounts: z.number().int(),
        })
        .nullable()
        .meta({
          description:
            'Accounts that cannot sign in: disabled people and service accounts, deleted ones not counted; null when they could not be counted.',
        }),
    }),
  })
  .meta({
    ref: 'AuthenticationSettings',
    description:
      'The effective sign-in and authentication settings, where each comes from, and the problems to fix. Never holds a secret, a signing key, a client secret or a mail credential.',
  }) satisfies z.ZodType<AuthenticationSettings>;

export const AuthenticationProviderSchema: z.ZodObject<{
  id: z.ZodString;
  name: z.ZodString;
  type: z.ZodEnum<{ oidc: 'oidc'; social: 'social' }>;
  label: z.ZodOptional<z.ZodString>;
  authenticatorType: z.ZodOptional<z.ZodString>;
}> = z
  .object({
    id: z.string().meta({
      description: 'The provider id Better Auth links accounts with.',
    }),
    name: z.string().meta({
      description:
        'The name the provider is configured with, the same in every language.',
    }),
    type: z.enum(['oidc', 'social']),
    label: z.string().optional().meta({
      description:
        'The name the sign-in page shows, in the request language; `name` applies when absent.',
    }),
    authenticatorType: z.string().optional().meta({
      description:
        "The type of the authenticator that configures the provider; absent for one the application's code configures.",
    }),
  })
  .meta({
    ref: 'AuthenticationProvider',
    description: 'A single sign-on or social provider a person can link.',
  });

export const AuthenticationProvidersMetaSchema: z.ZodType<{
  readonly total: number;
  readonly authenticators: readonly ActiveAuthenticatorView[];
}> = z.object({
  total: z.number().int(),
  authenticators: z
    .array(z.object({ name: z.string(), type: z.string(), label: z.string() }))
    .meta({ description: 'The authenticators in use, of every type.' }),
});

const wholeNumber = ({
  min,
  max,
}: {
  readonly min: number;
  readonly max: number;
}) => z.number().int().min(min).max(max);

/** The body of `PATCH /api/authentication/settings`. */
export const AuthenticationSettingsUpdateSchema: z.ZodType<AuthenticationSettingsUpdate> =
  z
    .strictObject({
      revision: z.string().meta({
        description:
          '`configuration.revision` as it was read; a change saved over an older revision is refused.',
      }),
      passwordSignIn: z.boolean().optional().meta({
        description:
          'Whether people sign in with a password, by email address or username. Refused as `false` while it is the last way to sign in.',
      }),
      selfSignUp: z.boolean().optional().meta({
        description:
          'Whether people may create an account on the sign-in page (`auth.emailAndPassword.disableSignUp`, inverted).',
      }),
      autoSignIn: z.boolean().optional(),
      requireEmailVerification: z.boolean().optional(),
      minPasswordLength: wholeNumber(
        AUTH_NUMBER_LIMITS.passwordLength,
      ).optional(),
      maxPasswordLength: wholeNumber(
        AUTH_NUMBER_LIMITS.passwordLength,
      ).optional(),
      passwordResetEnabled: z.boolean().optional(),
      passwordResetMailer: z.string().min(1).nullable().optional().meta({
        description:
          'The application mailer for reset emails; `null` returns to the one the deployment or the defaults select.',
      }),
      invitationMailer: z.string().min(1).nullable().optional().meta({
        description:
          'The application mailer for invitation emails (`users.invitations.mailer`); `null` returns to the one the deployment or the defaults select.',
      }),
      sessionExpiresIn: wholeNumber(AUTH_NUMBER_LIMITS.sessionExpiresIn)
        .optional()
        .meta({ description: 'Seconds a sign-in lasts.' }),
      sessionUpdateAge: wholeNumber(AUTH_NUMBER_LIMITS.sessionUpdateAge)
        .optional()
        .meta({
          description: 'Seconds after which a used session is extended.',
        }),
      storeSessionInDatabase: z.boolean().optional(),
      cookieCache: z.boolean().optional(),
      rateLimitEnabled: z.boolean().optional(),
      rateLimitWindow: wholeNumber(AUTH_NUMBER_LIMITS.rateLimitWindow)
        .optional()
        .meta({ description: 'Seconds over which requests are counted.' }),
      rateLimitMax: wholeNumber(AUTH_NUMBER_LIMITS.rateLimitMax).optional(),
    })
    .meta({ ref: 'AuthenticationSettingsUpdate' });

const AuthenticationSettingsChangeSchema: z.ZodType<AuthenticationSettingsChange> =
  z.object({
    takesEffect: z.enum(['now', 'restart', 'restartAll', 'shadowed']).meta({
      description:
        '`now` for the next request, or `shadowed` while an environment variable keeps the value in use.',
    }),
    hint: z.string(),
    shadowed: z.array(
      z.object({ path: z.string(), variable: z.string().optional() }),
    ),
  });

export const AuthenticationSettingsSavedSchema: z.ZodObject = z
  .object({
    settings: AuthenticationSettingsSchema,
    change: AuthenticationSettingsChangeSchema,
  })
  .meta({ ref: 'AuthenticationSettingsSaved' });
