// @vitest-environment node

import {
  AppConfigInvalidError,
  AppConfig,
  defaultAppConfigs,
  type AppConfigAccessor,
} from '@nocobase/app-server/config';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  defineAppRuntime,
  resolveAppRuntime,
} from '@nocobase/app-server/runtime';
import {
  applyConfigStoreChanges,
  ConfigRevisionConflictError,
  type ConfigStoreSnapshot,
} from '@nocobase/config';
import { describe, expect, it } from 'vitest';

import { defineAuthConfig, type AuthConfig } from '../../config.js';
import { updateAuthenticationSettings } from '../../settings-configuration.js';

/** The application's real configuration over a store kept in memory, with the provider's live subscriber. */
async function configuration({
  auth = {},
  env = {},
  store = true,
}: {
  readonly auth?: Record<string, unknown>;
  readonly env?: Readonly<Record<string, string>>;
  readonly store?: boolean;
} = {}) {
  const runtime = await resolveAppRuntime(
    defineAppRuntime({
      createAppConfig: () =>
        new AppConfig().load({
          name: 'configuration-file',
          read: async () => ({
            kind: 'map',
            value: {
              auth,
              mailers: {
                system: {
                  provider: 'resend',
                  apiKey: 'a-test-key',
                  from: 'App <app@example.com>',
                },
              },
            },
          }),
        }),
      defaultConfigs: defaultAppConfigs({
        auth: defineAuthConfig({
          defaults: { emailAndPassword: { enabled: true, autoSignIn: true } },
        }),
      }),
      plugins: defineServerPlugins([]),
      serviceProviders: [],
      routes: [],
    }),
    {
      id: 'authentication-settings-test',
      appName: 'authentication-settings-test',
      basePath: '',
      mode: 'embedded',
      paths: { rootDir: process.cwd() },
      env: { AUTH_SECRET: 'a-test-secret-that-is-long-enough', ...env },
      registerDisposer(): void {},
    },
  );
  const { config } = runtime;
  const applied: (AuthConfig | undefined)[] = [];
  config.subscribe<AuthConfig | undefined>('auth', ({ current }) => {
    applied.push(current);
  });
  let snapshot: ConfigStoreSnapshot = { revision: '0', entries: {} };
  if (store)
    await config.attachStore({
      name: 'memory',
      shared: false,
      read: async () => snapshot,
      write: async (changes, { expectedRevision }) => {
        if (expectedRevision !== snapshot.revision)
          throw new ConfigRevisionConflictError();
        snapshot = {
          revision: String(Number(snapshot.revision) + 1),
          entries: applyConfigStoreChanges(snapshot.entries, changes),
        };
        return snapshot;
      },
    });
  const auth_ = () => config.get<AuthConfig>('auth')!;
  const revision = () => config.revisions().store!;
  return {
    config: config as AppConfigAccessor,
    auth: auth_,
    revision,
    applied,
  };
}

describe('authentication settings saved at runtime', () => {
  it('saves only the given settings and applies them to the running application', async () => {
    const { config, auth, revision, applied } = await configuration({
      auth: { emailAndPassword: { maxPasswordLength: 64 } },
    });

    const change = await updateAuthenticationSettings(
      config,
      {
        revision: revision(),
        selfSignUp: false,
        minPasswordLength: 12,
        sessionExpiresIn: 3600,
        sessionUpdateAge: 600,
        rateLimitEnabled: true,
        rateLimitMax: 50,
        // Recovery can be turned on together with the mailer that sends its email.
        passwordResetEnabled: true,
        passwordResetMailer: 'system',
      },
      'admin',
    );

    expect(change).toMatchObject({ takesEffect: 'now', shadowed: [] });
    expect(auth()).toMatchObject({
      emailAndPassword: {
        enabled: true,
        autoSignIn: true,
        disableSignUp: true,
        minPasswordLength: 12,
        maxPasswordLength: 64,
      },
      session: { expiresIn: 3600, updateAge: 600 },
      rateLimit: { enabled: true, max: 50 },
      passwordReset: { enabled: true, mailer: 'system' },
    });
    expect(applied.at(-1)).toMatchObject({
      emailAndPassword: { disableSignUp: true, minPasswordLength: 12 },
    });

    // `null` removes a saved value, so the code's choice applies again.
    await updateAuthenticationSettings(
      config,
      { revision: revision(), selfSignUp: true, passwordResetMailer: null },
      'admin',
    );
    expect(auth().emailAndPassword?.disableSignUp).toBe(false);
    expect(auth().passwordReset?.mailer).toBeUndefined();
  });

  it('refuses turning password recovery on while no mailer would send its email', async () => {
    // The only mailer is not the default, so without a chosen mailer nothing sends the reset email.
    const { config, auth, revision } = await configuration();
    const error = await updateAuthenticationSettings(
      config,
      { revision: revision(), passwordResetEnabled: true },
      'admin',
    ).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AppConfigInvalidError);
    expect((error as AppConfigInvalidError).message).toContain(
      'auth.passwordReset.enabled',
    );
    expect(auth().passwordReset?.enabled).toBeUndefined();
  });

  it('refuses invalid combinations by path and keeps the previous values', async () => {
    const { config, auth, revision } = await configuration();

    for (const [input, path] of [
      [
        { minPasswordLength: 200, maxPasswordLength: 100 },
        'auth.emailAndPassword.minPasswordLength',
      ],
      [
        { sessionExpiresIn: 3600, sessionUpdateAge: 7200 },
        'auth.session.updateAge',
      ],
      // Nothing in this application sends the verification email.
      [
        { requireEmailVerification: true },
        'auth.emailAndPassword.requireEmailVerification',
      ],
    ] as const) {
      const error = await updateAuthenticationSettings(
        config,
        { revision: revision(), ...input },
        'admin',
      ).catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(AppConfigInvalidError);
      expect((error as AppConfigInvalidError).message).toContain(path);
    }
    expect(auth().emailAndPassword).toEqual({
      enabled: true,
      autoSignIn: true,
    });
  });

  it('refuses a save over a newer revision', async () => {
    const { config, revision } = await configuration();
    const stale = revision();
    await updateAuthenticationSettings(
      config,
      { revision: stale, autoSignIn: false },
      'admin',
    );

    await expect(
      updateAuthenticationSettings(
        config,
        { revision: stale, autoSignIn: true },
        'admin',
      ),
    ).rejects.toMatchObject({ code: 'CONFIG_REVISION_CONFLICT' });
  });

  it('reports a setting the environment sets as not editable', async () => {
    const { config } = await configuration({
      env: { AUTH_PASSWORD_RESET_MAILER: 'system' },
    });
    const items = config.items!();
    expect(
      items.find(({ path }) => path === 'auth.passwordReset.mailer'),
    ).toMatchObject({ editable: false, source: expect.anything() });
    expect(
      items.find(({ path }) => path === 'auth.session.expiresIn'),
    ).toMatchObject({ editable: true });
  });

  it('refuses to save without a configuration store', async () => {
    const { config } = await configuration({ store: false });
    await expect(
      updateAuthenticationSettings(
        config,
        { revision: '0', autoSignIn: false },
        'admin',
      ),
    ).rejects.toThrow();
  });
});
