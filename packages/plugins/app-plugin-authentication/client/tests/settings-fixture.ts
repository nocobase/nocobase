import type {
  AuthenticationSettings,
  AuthenticationSignInMethod,
  ConfigOrigin,
} from '../settings/data.js';

export const fromFile = (path: string): ConfigOrigin => ({
  path,
  source: 'file',
});
export const fromEnv = (path: string, env: string): ConfigOrigin => ({
  path,
  source: 'env',
  env,
});

export function method(
  id: string,
  guide: AuthenticationSignInMethod['guide'],
  providers: readonly string[],
): AuthenticationSignInMethod {
  return {
    id,
    title: { key: `settings.methods.${id}.title`, ns: 'x', defaultValue: id },
    status: providers.length ? 'enabled' : 'notConfigured',
    signInEntry: true,
    providers,
    ...(guide ? { guide } : {}),
  };
}

export const settings = {
  issues: [],
  app: {
    publicOrigin: {
      value: 'https://crm.example.com',
      origin: fromFile('app.publicOrigin'),
    },
    authBasePath: '/api/auth',
    authBaseUrl: 'https://crm.example.com/api/auth',
  },
  methods: [
    method('sso', 'sso', ['acme-sso']),
    method('social', 'social', ['github']),
    {
      ...method('twoFactor', 'twoFactor', []),
      config: 'twoFactor()',
      configNote: {
        key: 'settings.methods.migration',
        ns: 'x',
        defaultValue: 'Database migration',
      },
    },
  ],
  signInPage: { password: true, signUp: true, forgotPassword: true },
  registration: {
    selfSignUp: {
      value: true,
      origin: fromFile('auth.emailAndPassword.disableSignUp'),
    },
    autoSignIn: {
      value: true,
      origin: fromFile('auth.emailAndPassword.autoSignIn'),
    },
    requireEmailVerification: {
      value: false,
      origin: fromEnv(
        'auth.emailAndPassword.requireEmailVerification',
        'AUTH_REQUIRE_EMAIL_VERIFICATION',
      ),
    },
    verificationSender: false,
    invitations: {
      mailer: {
        value: null,
        origin: { path: 'users.invitations.mailer', source: 'default' },
      },
      sender: { kind: 'mailer', mailer: 'system', followsDefault: true },
      fallback: { kind: 'mailer', mailer: 'system', followsDefault: true },
    },
  },
  password: {
    enabled: {
      value: true,
      origin: fromFile('auth.emailAndPassword.enabled'),
    },
    minLength: {
      value: 8,
      origin: fromFile('auth.emailAndPassword.minPasswordLength'),
    },
    maxLength: {
      value: 128,
      origin: fromFile('auth.emailAndPassword.maxPasswordLength'),
    },
    username: null,
  },
  passwordReset: {
    available: false,
    passwordSignIn: true,
    enabled: { value: true, origin: fromFile('auth.passwordReset.enabled') },
    mailer: {
      value: null,
      origin: { path: 'auth.passwordReset.mailer', source: 'default' },
    },
    mailers: [
      { name: 'marketing', provider: 'resend', isDefault: false },
      { name: 'system', provider: 'smtp', isDefault: true },
    ],
    fallback: { kind: 'mailer', mailer: 'system' },
    customSender: false,
    sender: {
      kind: 'none',
      configured: false,
      origin: fromEnv('mailers.default', 'MAILERS_DEFAULT'),
    },
    publicOrigin: true,
  },
  session: {
    expiresIn: { value: 604_800, origin: fromFile('auth.session.expiresIn') },
    updateAge: { value: 86_400, origin: fromFile('auth.session.updateAge') },
    storage: {
      value: 'database',
      origin: fromFile('auth.session.storeSessionInDatabase'),
    },
    cookieCache: {
      value: false,
      origin: fromFile('auth.session.cookieCache.enabled'),
    },
  },
  security: {
    rateLimit: {
      enabled: { value: true, origin: fromFile('auth.rateLimit.enabled') },
      window: { value: 10, origin: fromFile('auth.rateLimit.window') },
      max: { value: 100, origin: fromFile('auth.rateLimit.max') },
    },
  },
} as unknown as AuthenticationSettings;

/** The settings as a person who may change them sees them, with `locked` set by the deployment. */
export function editable(
  locked: readonly string[] = [],
  configuration: Partial<
    NonNullable<AuthenticationSettings['configuration']>
  > = {},
): AuthenticationSettings {
  const open = <T extends { origin: ConfigOrigin }>(value: T): T => ({
    ...value,
    editable: !locked.includes(value.origin.path),
  });
  return {
    ...settings,
    configuration: {
      revision: '3',
      storeEnabled: true,
      canConfigure: true,
      ...configuration,
    },
    registration: {
      ...settings.registration,
      selfSignUp: open(settings.registration.selfSignUp),
      autoSignIn: open(settings.registration.autoSignIn),
      requireEmailVerification: open(
        settings.registration.requireEmailVerification,
      ),
      invitations: {
        ...settings.registration.invitations!,
        mailer: open(settings.registration.invitations!.mailer),
      },
    },
    password: {
      ...settings.password,
      enabled: open(settings.password.enabled),
      minLength: open(settings.password.minLength),
      maxLength: open(settings.password.maxLength),
    },
    passwordReset: {
      ...settings.passwordReset,
      enabled: open(settings.passwordReset.enabled),
      mailer: open(settings.passwordReset.mailer),
    },
    session: {
      ...settings.session,
      expiresIn: open(settings.session.expiresIn),
      updateAge: open(settings.session.updateAge),
    },
  };
}
