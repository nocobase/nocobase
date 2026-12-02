import path from 'node:path';
import { resolveConfig } from 'vite';
import type { ConfigEnv, UserConfig, UserConfigFn } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createAppViteConfig } from '../vite/app.ts';

const buildEnvironment: ConfigEnv = { command: 'build', mode: 'production' };
const serveEnvironment: ConfigEnv = { command: 'serve', mode: 'development' };

const resolveAppConfig = async (
  localConfig: UserConfig = {},
  environment: ConfigEnv = buildEnvironment,
): Promise<UserConfig> => {
  const config = createAppViteConfig(localConfig) as UserConfigFn;
  return (await config(environment)) as UserConfig;
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('createAppViteConfig base', () => {
  // A relative base resolves every chunk, preload dependency and asset against the module that references it, so one
  // build can be mounted at any path. See the comment in vite/app.ts.
  it('builds with a relative base, whatever mount path the environment names', async () => {
    vi.stubEnv('APP_BASE_PATH', '/crm');

    const config = await resolveAppConfig();

    expect(config.base).toBe('./');
    expect(config.experimental?.renderBuiltUrl).toBeUndefined();
  });

  it('serves development from the mount path pnpm dev passes', async () => {
    vi.stubEnv('APP_BASE_PATH', 'crm/');

    const config = await resolveAppConfig({}, serveEnvironment);

    expect(config.base).toBe('/crm/');
  });

  it('serves development from the origin root for an empty mount path', async () => {
    vi.stubEnv('APP_BASE_PATH', '');

    const config = await resolveAppConfig({}, serveEnvironment);

    expect(config.base).toBe('/');
  });

  it('refuses to serve development without a mount path', async () => {
    vi.stubEnv('APP_BASE_PATH', undefined);

    await expect(resolveAppConfig({}, serveEnvironment)).rejects.toThrow(
      'APP_BASE_PATH is not set',
    );
  });

  it('keeps a base the consumer configures', async () => {
    const config = await resolveAppConfig({ base: '/cdn/' });

    expect(config.base).toBe('/cdn/');
  });
});

describe('createAppViteConfig HMR', () => {
  it.each([undefined, '127.0.0.1', 'localhost', '::1', '0.0.0.0', '::'])(
    'uses the page hostname when the listener host is %s',
    async (host) => {
      vi.stubEnv('APP_BASE_PATH', '/main');
      vi.stubEnv('APP_VITE_DEV_HOST', host);
      vi.stubEnv('APP_VITE_DEV_PORT', '5180');

      const config = await resolveAppConfig({}, serveEnvironment);

      expect(config.server?.hmr).toEqual({ clientPort: 5180 });
    },
  );

  it('retains a specific network hostname', async () => {
    vi.stubEnv('APP_BASE_PATH', '/main');
    vi.stubEnv('APP_VITE_DEV_HOST', 'dev.example.test');
    vi.stubEnv('APP_VITE_DEV_PORT', '5180');

    const config = await resolveAppConfig({}, serveEnvironment);

    expect(config.server?.hmr).toEqual({
      host: 'dev.example.test',
      clientPort: 5180,
    });
  });

  it('uses the assigned port and preserves a consumer HMR override without env files', async () => {
    vi.stubEnv('APP_BASE_PATH', '/main');
    vi.stubEnv('APP_VITE_DEV_HOST', '127.0.0.1');
    vi.stubEnv('APP_VITE_DEV_PORT', '5180');

    const config = await resolveAppConfig(
      { envDir: false, server: { hmr: { host: 'dev.example.test' } } },
      serveEnvironment,
    );

    expect(config.server?.hmr).toEqual({
      host: 'dev.example.test',
      clientPort: 5180,
    });
  });
});

it('preserves OOXML WASM URLs and consumer dependency exclusions', async () => {
  const config = await resolveAppConfig({
    optimizeDeps: { exclude: ['custom-viewer'] },
  });
  expect(config.optimizeDeps?.exclude).toEqual(
    expect.arrayContaining(['@silurus/ooxml', 'custom-viewer']),
  );
});

it('watches the application plugin registry only during development', async () => {
  vi.stubEnv('APP_BASE_PATH', '/');
  const root = path.resolve('test-app');
  for (const env of [serveEnvironment, buildEnvironment]) {
    const local = await resolveAppConfig({ root }, env);
    const config = await resolveConfig(
      { ...local, configFile: false },
      env.command,
    );
    expect(
      config.configFileDependencies.includes(
        path.join(root, 'client/plugins.ts'),
      ),
    ).toBe(env.command === 'serve');
  }
});
