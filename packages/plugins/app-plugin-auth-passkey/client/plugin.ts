import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import serviceProviders from './service-provider.js';

/** Adds passkeys to the sign-in page, to Account and security and to the Authentication settings. */
const authPasskey: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-auth-passkey',
  locales,
  serviceProviders,
});

export default authPasskey;
