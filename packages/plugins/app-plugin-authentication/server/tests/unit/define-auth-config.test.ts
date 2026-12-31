// @vitest-environment node

import { AppConfig, defaultAppConfigs } from '@nocobase/app-server/config';
import { describe, expect, it } from 'vitest';
import { defineAuthConfig } from '../../config.js';

async function validate(
  overrides: Record<string, unknown>,
  extra?: Parameters<typeof defineAuthConfig>[0]['validate'],
): Promise<{ config: AppConfig; issues: readonly unknown[] }> {
  const config = new AppConfig().load({
    name: 'test',
    read: async () => ({ kind: 'map', value: { auth: overrides } }),
  });
  await config.loadAll();
  const defaults = defaultAppConfigs({
    auth: defineAuthConfig({
      defaults: { emailAndPassword: { enabled: true, autoSignIn: true } },
      ...(extra ? { validate: extra } : {}),
    }),
  });
  config.mergeDefaults(defaults({} as never));
  config.defineSections(defaults.sections!);
  return { config, issues: await config.validate() };
}

describe('defineAuthConfig', () => {
  it('includes explicitly declared secret paths alongside environment secrets', () => {
    const factory = defineAuthConfig({
      defaults: {},
      secret: ['emailAndPassword.integrationKey'],
    });

    expect(factory.rules?.secret).toEqual(
      expect.arrayContaining(['secret', 'emailAndPassword.integrationKey']),
    );
  });

  it('warns about ambiguous unsigned-in registration without changing an explicit override', async () => {
    const { config, issues } = await validate({
      emailAndPassword: { autoSignIn: false },
    });
    expect(config.get('auth.emailAndPassword.autoSignIn')).toBe(false);
    expect(issues).toEqual([
      expect.objectContaining({
        level: 'warning',
        path: 'auth.emailAndPassword.autoSignIn',
        fix: expect.stringContaining('server/config/auth.ts or config.yml'),
      }),
    ]);
    expect(config.publicValues()).toEqual({
      auth: { emailAndPassword: { enabled: true } },
    });
  });

  it.each([
    { autoSignIn: true },
    { autoSignIn: false, enabled: false },
    { autoSignIn: false, disableSignUp: true },
    { autoSignIn: false, requireEmailVerification: true },
    { autoSignIn: false, onExistingUserSignUp: async () => {} },
  ])(
    'does not warn about alternative registration flows: %j',
    async (emailAndPassword) => {
      expect(
        (
          await validate({
            emailAndPassword,
            emailVerification: { sendVerificationEmail: async () => {} },
          })
        ).issues,
      ).toEqual([]);
    },
  );

  it('warns about required email verification that no sender delivers', async () => {
    const { issues } = await validate({
      emailAndPassword: { requireEmailVerification: true },
    });
    expect(issues).toEqual([
      expect.objectContaining({
        level: 'warning',
        path: 'auth.emailAndPassword.requireEmailVerification',
      }),
    ]);
  });

  it.each([
    [
      { emailAndPassword: { minPasswordLength: 0 } },
      'auth.emailAndPassword.minPasswordLength',
      'must be a whole number from 1 to 256.',
    ],
    [
      { emailAndPassword: { minPasswordLength: 20, maxPasswordLength: 12 } },
      'auth.emailAndPassword.minPasswordLength',
      'must not be greater than emailAndPassword.maxPasswordLength.',
    ],
    [
      { session: { expiresIn: 3600, updateAge: 7200 } },
      'auth.session.updateAge',
      'must not be greater than session.expiresIn.',
    ],
    [
      { session: { expiresIn: 1.5 } },
      'auth.session.expiresIn',
      'must be a whole number from 300 to 31536000.',
    ],
    [
      { rateLimit: { max: 0 } },
      'auth.rateLimit.max',
      'must be a whole number from 1 to 100000.',
    ],
    [
      { rateLimit: { enabled: 'yes' } },
      'auth.rateLimit.enabled',
      'must be true or false.',
    ],
  ])('rejects a setting out of its range: %j', async (auth, path, message) => {
    expect((await validate(auth)).issues).toEqual([
      { level: 'error', path, message },
    ]);
  });

  it('publishes whether password sign-up is open, and nothing else', async () => {
    const { config, issues } = await validate({
      secret: 'a-real-secret',
      emailAndPassword: { disableSignUp: true },
    });

    expect(issues).toEqual([]);
    expect(config.publicValues()).toEqual({
      auth: { emailAndPassword: { enabled: true, disableSignUp: true } },
    });
    expect(config.desired()).toMatchObject({
      auth: {
        emailAndPassword: {
          enabled: true,
          disableSignUp: true,
          autoSignIn: true,
        },
        secret: '[redacted]',
      },
    });
    expect(
      config
        .items()
        .find(({ path }) => path === 'auth.emailAndPassword.autoSignIn'),
    ).toMatchObject({
      type: 'boolean',
      secret: false,
      value: true,
      baseValue: true,
      apply: 'live',
    });
    // What the settings page cannot save still needs a restart.
    expect(
      config.items().find(({ path }) => path === 'auth.secret'),
    ).toMatchObject({ apply: 'restart' });
    expect(config.isSensitive('auth.emailAndPassword.disableSignUp')).toBe(
      false,
    );
  });

  it('rejects a sign-up switch that is not a boolean', async () => {
    const { issues } = await validate({
      emailAndPassword: { disableSignUp: 'yes' },
    });

    expect(issues).toEqual([
      {
        level: 'error',
        path: 'auth.emailAndPassword.disableSignUp',
        message: 'must be true or false.',
      },
    ]);
  });

  it('warns about a sign-up switch that password authentication being off overrides', async () => {
    const { issues } = await validate({
      emailAndPassword: { enabled: false, disableSignUp: false },
    });

    expect(issues).toEqual([
      {
        level: 'warning',
        path: 'auth.emailAndPassword.disableSignUp',
        message: 'has no effect while emailAndPassword.enabled is false.',
      },
    ]);
  });

  it('runs an application validator after its own', async () => {
    const { issues } = await validate({}, (_auth, context) => {
      context.error('trustedOrigins', 'must list the portal origin.');
    });

    expect(issues).toEqual([
      {
        level: 'error',
        path: 'auth.trustedOrigins',
        message: 'must list the portal origin.',
      },
    ]);
  });
});

describe('authentication email configuration', () => {
  it.each(['email.apiKey', 'passwordReset', 'passwordReset.mailer'])(
    'refuses to publish private sender configuration: %s',
    (path) => {
      expect(() => defineAuthConfig({ defaults: {}, public: [path] })).toThrow(
        'must remain private',
      );
    },
  );
  it.each([
    [{ provider: 'smtp', port: 587 }, 'auth.email.host'],
    [{ provider: 'smtp', host: 'smtp.test', port: '587' }, 'auth.email.port'],
    [
      { provider: 'smtp', host: 'smtp.test', port: 587, secure: 'false' },
      'auth.email.secure',
    ],
    [
      {
        provider: 'smtp',
        host: 'smtp.test',
        port: 587,
        auth: { user: 'synthetic' },
      },
      'auth.email.auth',
    ],
    [{ provider: 'resend', from: 'sender@example.test' }, 'auth.email.apiKey'],
    [{ provider: 'resend', apiKey: 'synthetic' }, 'auth.email.from'],
    [
      {
        provider: 'smtp',
        host: 'smtp.test',
        port: 587,
        apiKey: 'synthetic-secret',
      },
      'auth.email',
    ],
    [
      {
        provider: 'resend',
        apiKey: 'synthetic',
        from: 'sender@example.test',
        host: 'smtp.test',
      },
      'auth.email',
    ],
    [null, 'auth.email'],
    [{}, 'auth.email.provider'],
    [{ mailer: 'system' }, 'auth.email.provider'],
  ])(
    'rejects invalid explicit email without falling back: %j',
    async (email, path) => {
      const { issues } = await validate({
        email,
        emailAndPassword: { sendResetPassword: () => undefined },
        passwordReset: { enabled: true, emailChannel: 'legacy' },
      });
      expect(issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ level: 'error', path }),
        ]),
      );
      expect(JSON.stringify(issues)).not.toContain('synthetic-secret');
    },
  );

  it('loads SMTP entirely from declared environment mappings and keeps secrets private', async () => {
    const { config } = await validate({});
    await config.loadSectionEnvironment({
      AUTH_EMAIL_PROVIDER: 'smtp',
      AUTH_EMAIL_HOST: 'smtp.test',
      AUTH_EMAIL_PORT: '587',
      AUTH_EMAIL_SECURE: 'false',
      AUTH_EMAIL_USER: 'synthetic',
      AUTH_EMAIL_PASSWORD: 'synthetic-password',
      AUTH_EMAIL_FROM: 'sender@example.test',
      AUTH_EMAIL_REPLY_TO: 'support@example.test',
      MAIL_HOST: 'unrelated.test',
    });
    expect(await config.validate()).toEqual([]);
    expect(config.get('auth.email')).toEqual({
      provider: 'smtp',
      host: 'smtp.test',
      port: 587,
      secure: false,
      auth: { user: 'synthetic', pass: 'synthetic-password' },
      from: 'sender@example.test',
      replyTo: 'support@example.test',
    });
    expect(config.environmentVariableMappings()).toMatchObject({
      AUTH_EMAIL_PASSWORD: { path: 'auth.email.auth.pass', secret: true },
      AUTH_EMAIL_API_KEY: { path: 'auth.email.apiKey', secret: true },
      AUTH_EMAIL_PORT: { path: 'auth.email.port', type: 'integer' },
      AUTH_EMAIL_SECURE: { path: 'auth.email.secure', type: 'boolean' },
    });
    expect(config.publicValues()).toEqual({
      auth: { emailAndPassword: { enabled: true } },
    });
  });

  it('loads Resend from environment and reports incomplete configuration by path', async () => {
    const { config } = await validate({});
    await config.loadSectionEnvironment({
      AUTH_EMAIL_PROVIDER: 'resend',
      AUTH_EMAIL_API_KEY: 'synthetic-key',
    });
    expect(await config.validate()).toEqual([
      expect.objectContaining({ path: 'auth.email.from', level: 'error' }),
    ]);
    await config.loadSectionEnvironment({
      AUTH_EMAIL_PROVIDER: 'resend',
      AUTH_EMAIL_API_KEY: 'synthetic-key',
      AUTH_EMAIL_FROM: 'sender@example.test',
    });
    expect(await config.validate()).toEqual([]);
    expect(JSON.stringify(config.publicValues())).not.toContain(
      'synthetic-key',
    );
  });
});
