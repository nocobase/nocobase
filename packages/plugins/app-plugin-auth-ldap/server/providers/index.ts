import type { AppPluginProviderConstructor } from '@nocobase/app-server/plugins';

import { AuthLdapProvider } from './auth-ldap.js';

export const serviceProviders: readonly AppPluginProviderConstructor[] = [
  AuthLdapProvider,
];

export default serviceProviders;
