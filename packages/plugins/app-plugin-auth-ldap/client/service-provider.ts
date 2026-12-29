import type { ClientApplication } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { clientAuthenticatorTypesToken } from '@nocobase/app-plugin-authentication/client';
import { ServiceProvider } from '@nocobase/service-provider';
import { FolderTreeIcon } from 'lucide-react';

import { AUTH_LDAP_NAMESPACE } from './namespace.js';

/** Adds the authenticator type `ldap` to the browser: its form on the sign-in page and its settings. */
export class AuthLdapServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-auth-ldap/client';
  private release: (() => void) | undefined;

  public override boot(): Promise<void> {
    const { container } = this.app;
    // The `ldap` section and its hooks work without the registry, so an application composed without it still starts.
    if (!container.has(clientAuthenticatorTypesToken)) return Promise.resolve();
    this.release = container.resolve(clientAuthenticatorTypesToken).register({
      type: 'ldap',
      title: {
        key: 'method.title',
        ns: AUTH_LDAP_NAMESPACE,
        defaultValue: 'LDAP / Active Directory',
      },
      description: {
        key: 'method.description',
        ns: AUTH_LDAP_NAMESPACE,
        defaultValue:
          'Directory user name and password, checked by the LDAP server',
      },
      icon: FolderTreeIcon,
      signInForm: () => import('./components/sign-in-form.js'),
      settingsForm: () => import('./components/settings-form.js'),
    });
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    this.release = undefined;
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  AuthLdapServiceProvider,
];

export default serviceProviders;
