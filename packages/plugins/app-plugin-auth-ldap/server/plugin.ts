import path from 'node:path';

import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import locales from '../locales/index.js';
import { ldapAuthenticatorVariant } from './authenticator.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const authLdapPlugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-auth-ldap',
  configVariants: [ldapAuthenticatorVariant],
  serviceProviders,
  locales,
  routes,
});

export default authLdapPlugin;
