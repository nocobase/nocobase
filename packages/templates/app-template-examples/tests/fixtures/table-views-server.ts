// The Examples application after `pnpm nocobase plugin register table-views`: its own runtime with the table settings
// server plugin appended, as the registration command does in server/plugins.ts.
import path from 'node:path';
import tableViews from '@nocobase/app-plugin-table-views/server';
import { defineStandaloneServer } from '@nocobase/app-server/node';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  resolveAppRuntime,
  startApplicationInScope,
} from '@nocobase/app-server/runtime';
import { createApp } from '../../server/app.js';
import appRuntime from '../../server/runtime.js';

const runtimeDefinition = {
  ...appRuntime,
  plugins: defineServerPlugins([...appRuntime.plugins.plugins, tableViews]),
};

export const { create: createTableViewsServer } = defineStandaloneServer({
  rootDir: path.resolve(import.meta.dirname, '../..'),
  appRuntime: runtimeDefinition,
  async createServer(scope) {
    return startApplicationInScope(
      scope,
      createApp(await resolveAppRuntime(runtimeDefinition, scope)),
    );
  },
});
