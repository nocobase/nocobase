// The default application template with this plugin registered, for tests that need real sign-in, permissions and
// migrations.
import path from 'node:path';

import type { AppDatabaseConfig } from '@nocobase/app-server/database';
import { defineStandaloneServer } from '@nocobase/app-server/node';
import type { Application } from '@nocobase/app-server/application';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  resolveAppRuntime,
  type AppRuntimeDefinition,
  startApplicationInScope,
} from '@nocobase/app-server/runtime';

import { createApp } from '../../../../templates/app-template-default/server/app.js';
import runtime from '../../../../templates/app-template-default/server/runtime.js';
import plugin from '../../server/index.js';

const definition = {
  ...runtime,
  plugins: defineServerPlugins([...(runtime.plugins?.plugins ?? []), plugin]),
};

export function createApprovalFlowsTestServer(
  configure?: (app: Application) => void,
  firstConnection?: string,
) {
  const serverDefinition: AppRuntimeDefinition = firstConnection
    ? {
        ...definition,
        defaultConfigs: Object.assign(
          (
            context: Parameters<
              NonNullable<AppRuntimeDefinition['defaultConfigs']>
            >[0],
          ) => {
            const defaults = definition.defaultConfigs!(context);
            const database = defaults.database as AppDatabaseConfig;
            return {
              ...defaults,
              database: {
                ...database,
                default: undefined,
                connections: { [firstConnection]: database.connections.main },
              },
            };
          },
          { sections: definition.defaultConfigs?.sections },
        ),
      }
    : definition;
  return defineStandaloneServer({
    rootDir: path.resolve(
      import.meta.dirname,
      '../../../../templates/app-template-default',
    ),
    appRuntime: serverDefinition,
    createServer: async (scope) => {
      const app = createApp(await resolveAppRuntime(serverDefinition, scope));
      configure?.(app);
      return startApplicationInScope(scope, app);
    },
  });
}

/** The configuration every application test starts from. */
export const testConfig = {
  auth: { secret: 'approval-flows-integration-tests-local-auth-secret' },
  approvals: {},
  notification: { channels: { inbox: { type: 'in-app' } } },
  logging: {
    level: 'error',
    file: { enabled: false },
    console: { enabled: false },
  },
};
