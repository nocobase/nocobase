import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import locales from '../locales/index.js';
import { builtinAuthenticatorVariants } from './authenticators/builtin.js';
import serviceProviders from './providers/index.js';
import authProtocol from './better-auth/http-gateway.js';
import routes from './routes/index.js';
import type { AuthenticationProviderConfig } from './providers/authentication.js';

const authenticationPlugin: AppServerPlugin<AuthenticationProviderConfig> =
  defineServerPlugin<AuthenticationProviderConfig>({
    baseDir: path.resolve(import.meta.dirname, '..'),
    requiredConfigSections: ['auth'],
    packageName: '@nocobase/app-plugin-authentication',
    configVariants: builtinAuthenticatorVariants,
    locales,
    serviceProviders,
    routes: [authProtocol, ...routes],
    database: {
      migrations: './database/migrations',
      seeds: './database/seeds',
    },
  });

export default authenticationPlugin;
