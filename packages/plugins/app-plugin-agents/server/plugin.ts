import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import serviceProviders from './providers/index.js';
import mcpEndpoint from './mcp/endpoint.js';
import routes from './routes/index.js';

const agentsPlugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['agents'],
  packageName: '@nocobase/app-plugin-agents',
  locales: () => import('./locales/index.js'),
  serviceProviders,
  routes: [...routes, mcpEndpoint],
  database: {
    migrations: './database/migrations',
    seeds: './database/seeds',
  },
  queue: {
    jobs: ['./server/tasks'],
  },
});

export default agentsPlugin;
