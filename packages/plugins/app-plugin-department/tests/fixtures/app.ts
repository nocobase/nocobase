import apiKeys, { apiKey } from '@nocobase/app-plugin-api-keys/server';
import { defineServerPlugin } from '@nocobase/app-server/plugins';
import department from '../../server/index.js';
import { departmentServer } from '../server/app.js';

const fixture = defineServerPlugin({
  ...department,
  baseDir: import.meta.dirname,
  database: { migrations: './migrations', seeds: './seeds' },
});

export const createStandaloneServer = departmentServer(
  [apiKeys],
  false,
  undefined,
  {
    directory: fixture,
    authPlugins: [apiKey()],
  },
);
