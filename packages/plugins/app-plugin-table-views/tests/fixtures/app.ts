import authentication, {
  defineAuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import authorization, {
  authorizationToken,
} from '@nocobase/app-plugin-authorization/server';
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
import { I18nProvider } from '@nocobase/app-server/i18n';
import { IdGeneratorProvider } from '@nocobase/app-server/id-generator';
import { LoggingProvider } from '@nocobase/app-server/logging';
import { defineStandaloneServer } from '@nocobase/app-server/node';
import {
  defineServerPlugins,
  type AppPluginApplication,
} from '@nocobase/app-server/plugins';
import {
  createAppFromRuntime,
  defineAppRuntime,
  resolveAppRuntime,
  startApplicationInScope,
} from '@nocobase/app-server/runtime';
import { ServiceProvider } from '@nocobase/service-provider';

import tableViews, {
  defineTableSource,
  operationTableViewAccess,
  registerTableViewPermissions,
  tableViewSourcesToken,
} from '../../server/index.js';

/** A table as an application declares it: the fields its list filters and sorts by. */
export const ordersSource = defineTableSource({
  key: 'fixture.orders',
  fields: {
    title: { type: 'string', filter: ['eq', 'ne', 'contains'], sort: true },
    status: {
      type: 'enum',
      values: ['open', 'closed'],
      filter: ['eq', 'ne'],
    },
    amount: { type: 'number', filter: ['gte', 'lte'], sort: true },
    note: { type: 'string' },
  },
});

/** The check the orders list makes; opening the table's settings needs it too. */
export const readOrders = {
  resource: { type: 'settings', id: 'fixture.orders' },
  action: 'read',
};

/**
 * An application without a portal: it lists the two table settings operations in its permission workspace, and its
 * orders list registers its table with the generic access.
 */
class FixtureTablesProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = 'fixture/tables';
  private release?: () => void;

  public override boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    registerTableViewPermissions(authz);
    authz.settings.add({
      id: 'fixture.orders',
      title: 'Orders',
      actions: [{ name: 'read' }],
    });
    this.release = this.app.container
      .resolve(tableViewSourcesToken)
      .register(ordersSource, operationTableViewAccess({ read: readOrders }));
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}

const appRuntime = defineAppRuntime({
  createAppConfig(context) {
    const config = new AppConfig();
    if (context.configPath)
      config.loadFile(context.paths.root(context.configPath));
    return config;
  },
  defaultConfigs: defaultAppConfigs({
    app: defineAppConfig<AppIdentityConfig>({
      defaults: {
        name: 'main',
        publicBasePath: '/main',
        internalBasePath: '',
        publicApiUrl: '/main/api',
        publicOrigin: 'http://localhost',
      },
    }),
    auth: defineAuthConfig({
      defaults: {
        secret: 'table-views-fixture-secret-at-least-32-characters',
        trustedOrigins: ['http://localhost'],
        emailAndPassword: { enabled: true, autoSignIn: false },
      },
    }),
    logging: defineAppConfig({
      defaults: {
        level: 'error',
        file: { enabled: false },
        console: { enabled: false },
      },
    }),
    caching: defineAppConfig({
      defaults: {
        default: 'memory',
        providers: { memory: { driver: 'memory' } },
      },
    }),
    snowflake: defineAppConfig({ defaults: { workerId: 1 } }),
    database: defineAppDatabaseConfig(() => ({
      default: 'main',
      connections: {},
    })),
  }),
  routes: [],
  serviceProviders: [FixtureTablesProvider],
  plugins: defineServerPlugins([authentication, authorization, tableViews]),
});

export const { create: createStandaloneServer } = defineStandaloneServer({
  rootDir: import.meta.dirname,
  appRuntime,
  async createServer(scope) {
    const runtime = await resolveAppRuntime(appRuntime, scope);
    const app = createAppFromRuntime(runtime);
    app.addServiceProvider(DatabaseProvider);
    app.addServiceProvider(CachingProvider);
    app.addServiceProvider(IdGeneratorProvider);
    app.addServiceProvider(I18nProvider);
    app.addServiceProvider(LoggingProvider);
    app.addRuntimeContributions(runtime);
    return startApplicationInScope(scope, app);
  },
});
