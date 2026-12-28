import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import locales from '../locales/index.js';
import { passkeyVariant } from './authenticator.js';
import serviceProviders from './providers/index.js';

const authPasskeyPlugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-auth-passkey',
  configVariants: [passkeyVariant],
  serviceProviders,
  locales,
  database: { migrations: './database/migrations' },
});

export default authPasskeyPlugin;
