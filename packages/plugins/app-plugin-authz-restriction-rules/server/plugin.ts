import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import locales from './locales/index.js';
import routes from './routes/index.js';

const authzRestrictionRulesPlugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-authz-restriction-rules',
  locales,
  routes,
  database: {
    migrations: './database/migrations',
  },
});

export default authzRestrictionRulesPlugin;
