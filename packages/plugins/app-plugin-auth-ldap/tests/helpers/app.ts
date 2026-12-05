// A minimal application with the authentication, authorization, users and LDAP plugins, laid out the way a generated
// one is. Its database configuration names no connection of its own, so every database it opens is one a test
// provisioned; `configure` runs before the application starts, to bind a substitute directory.
import path from 'node:path';

import authentication, {
  defineAuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import authorization from '@nocobase/app-plugin-authorization/server';
import users from '@nocobase/app-plugin-users/server';
import type { Application } from '@nocobase/app-server/application';
import { CachingProvider } from '@nocobase/app-server/caching';
import {
  AppConfig,
  defaultAppConfigs,
  defineAppConfig,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import {
  DatabaseProvider,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';
import { I18nProvider, i18nHttpMiddleware } from '@nocobase/app-server/i18n';
import { IdGeneratorProvider } from '@nocobase/app-server/id-generator';
import {
  defineStandaloneServer,
  type StandaloneServer,
  type StandaloneServerOptions,
} from '@nocobase/app-server/node';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  createAppFromRuntime,
  defineAppRuntime,
  resolveAppRuntime,
  startApplicationInScope,
  type AppRuntimeDefinition,
  type AppScope,
} from '@nocobase/app-server/runtime';
import {
  joinBasePath,
  normalizeBasePath,
  resolveAppNameFromBasePath,
} from '@nocobase/app-server/support';

import authLdap, { defineLdapConfig } from '../../server/index.js';

const appRuntime: AppRuntimeDefinition = defineAppRuntime({
  createAppConfig: (context) => {
    const config = new AppConfig();
    const configPath =
      context.configPath ?? context.environment.APP_CONFIG_FILE;
    if (configPath) config.loadFile(context.paths.root(configPath));
    return config;
  },
  defaultConfigs: defaultAppConfigs({
    ldap: defineLdapConfig(),
    caching: defineAppConfig({
      defaults: {
        default: 'memory',
        providers: { memory: { driver: 'memory' } },
      },
    }),
    snowflake: defineAppConfig({ defaults: { workerId: 0 } }),
    auth: defineAuthConfig({
      defaults: {
        secret: 'auth-ldap-test-secret-of-at-least-32-characters',
        emailAndPassword: { enabled: true },
        session: { storeSessionInDatabase: true },
      },
    }),
    users: defineAppConfig({ defaults: { permissionSets: true } }),
    app: defineAppConfig({
      defaults: ({ routing }): AppIdentityConfig => {
        const publicBasePath = normalizeBasePath(
          routing.publicBasePath || '/main',
        );
        return {
          publicOrigin: 'http://localhost',
          name:
            routing.name || resolveAppNameFromBasePath(publicBasePath, 'main'),
          publicBasePath,
          internalBasePath: routing.internalBasePath,
          publicApiUrl: joinBasePath(publicBasePath, '/api'),
        };
      },
    }),
    database: defineAppDatabaseConfig(() => ({
      default: 'main',
      connections: {},
    })),
  }),
  plugins: defineServerPlugins([
    authentication,
    authorization,
    users,
    authLdap,
  ]),
  serviceProviders: [],
  routes: [],
  locales: {
    'en-US': async () => ({ default: {} }),
  },
});

function createApp(runtime: Awaited<ReturnType<typeof resolveAppRuntime>>) {
  const app = createAppFromRuntime(runtime);
  app.addServiceProvider(DatabaseProvider);
  app.addServiceProvider(I18nProvider);
  app.addServiceProvider(CachingProvider);
  app.addServiceProvider(IdGeneratorProvider);
  app.addHttpMiddleware(i18nHttpMiddleware);
  app.addRuntimeContributions(runtime);
  return app;
}

/** A server factory for `createTestApp({ createServer })`; `configure` runs on the application before it starts. */
export function createLdapTestServer(
  configure?: (app: Application) => void,
): (options?: StandaloneServerOptions) => Promise<StandaloneServer> {
  return defineStandaloneServer({
    rootDir: path.resolve(import.meta.dirname, '../fixtures/app'),
    appRuntime,
    async createServer(scope: AppScope): Promise<Application> {
      const runtime = await resolveAppRuntime(appRuntime, scope);
      const app = createApp(runtime);
      configure?.(app);
      return startApplicationInScope(scope, app);
    },
  }).create;
}

/** The origin test requests are addressed to; it matches `app.publicOrigin`, which Better Auth trusts. */
export const ORIGIN = 'http://localhost';

/** `POST /api/auth/sign-in/ldap` with the headers a browser sends. */
export function ldapSignIn(
  app: { request(path: string, init?: RequestInit): Promise<Response> },
  body: Record<string, unknown>,
): Promise<Response> {
  return app.request('/auth/sign-in/ldap', {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** The `cookie` header that carries the session a response set. */
export function sessionCookie(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((header) => header.split(';')[0])
    .join('; ');
}
