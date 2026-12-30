import type { ClientApplication } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { clientAuthenticatorTypesToken } from '@nocobase/app-plugin-authentication/client';
import { ServiceProvider } from '@nocobase/service-provider';
import { FolderTreeIcon } from 'lucide-react';

import { AUTH_LDAP_NAMESPACE } from './namespace.js';

/** Adds the authenticator type `ldap` to the browser: its form on the sign-in page and its settings. */
export class AuthLdapServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-plugin-auth-ldap/client';
  private readonly releases: (() => void)[] = [];

  public override async boot(): Promise<void> {
    this.registerAuthenticatorType();
    await this.registerSyncSource();
  }

  /** The connection form of the sync source, where the user sync plugin is installed and enabled. */
  private async registerSyncSource(): Promise<void> {
    const { container } = this.app;
    // An application without the package builds this import into a module without exports, or into one that throws.
    const token = await import('@nocobase/app-plugin-user-sync/client').then(
      (userSync) =>
        userSync.clientUserSyncSourceTypesToken as
          typeof userSync.clientUserSyncSourceTypesToken | undefined,
      () => undefined,
    );
    if (!token || !container.has(token)) return;
    this.releases.push(
      container.resolve(token).register({
        type: 'ldap',
        connectionForm: () => import('./components/sync-connection-form.js'),
      }),
    );
  }

  private registerAuthenticatorType(): void {
    const { container } = this.app;
    // The `ldap` section and its hooks work without the registry, so an application composed without it still starts.
    if (!container.has(clientAuthenticatorTypesToken)) return;
    const release = container.resolve(clientAuthenticatorTypesToken).register({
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
    this.releases.push(release);
  }

  public override shutdown(): Promise<void> {
    for (const release of this.releases.splice(0)) release();
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  AuthLdapServiceProvider,
];

export default serviceProviders;
