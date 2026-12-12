import {
  authenticationToken,
  signInMethodsToken,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { ldapConfigIssues, type LdapConfig } from '../config.js';
import type { LdapLogger } from '../logger.js';
import { AuthLdapService } from '../service.js';
import { registerLdapSettings } from '../settings.js';
import { authLdapServiceToken, ldapDirectoryFactoryToken } from '../tokens.js';

/** The `ldap` configuration section. */
export const LDAP_CONFIG_SECTION = 'ldap';

/** Where the settings page lists the method's details. */
export const LDAP_SETTINGS_PATH = '/settings/authentication/ldap';

const NAMESPACE = '@nocobase/app-plugin-auth-ldap';

/**
 * Binds the LDAP service of this application and owns its lifecycle: the settings, the connection-test permission, the
 * permission sets of users an LDAP sign-in creates, and the row on System settings › Authentication. The sign-in
 * endpoint itself is the `ldap()` Better Auth plugin the application adds to `auth.plugins`; it reaches this service
 * through the application's container.
 */
export class AuthLdapProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = NAMESPACE;
  private readonly releases: (() => void)[] = [];

  public override register(): void {
    const { container, config } = this.app;
    container.singleton(
      authLdapServiceToken,
      (resolver) =>
        new AuthLdapService({
          config: () => config.get<LdapConfig>(LDAP_CONFIG_SECTION),
          authPlugins: () => config.get<AuthConfig>('auth')?.plugins,
          authorization: () =>
            resolver.has(authorizationToken)
              ? resolver.resolve(authorizationToken)
              : undefined,
          logger: this.logger(),
          ...(resolver.has(ldapDirectoryFactoryToken)
            ? { directory: resolver.resolve(ldapDirectoryFactoryToken) }
            : {}),
        }),
    );
  }

  public override boot(): Promise<void> {
    const { container, config } = this.app;
    const service = container.resolve(authLdapServiceToken);
    // Permission sets need the authorization plugin, which only the running application knows about; a
    // configuration that assigns them without it cannot work, so the application does not start.
    const missing = ldapConfigIssues(
      config.get<LdapConfig>(LDAP_CONFIG_SECTION) ?? {},
      {
        authorizationAvailable: container.has(authorizationToken),
      },
    ).filter((issue) => issue.code === 'AUTHORIZATION_MISSING');
    if (missing.length)
      throw new Error(
        missing.map((issue) => `ldap.${issue.path} ${issue.message}`).join(' '),
      );
    this.releases.push(
      config.subscribe(LDAP_CONFIG_SECTION, () =>
        service.configurationChanged(),
      ),
    );
    if (container.has(authorizationToken))
      registerLdapSettings(container.resolve(authorizationToken));
    if (container.has(authenticationToken))
      this.releases.push(
        container
          .resolve(authenticationToken)
          .addUserInitializer((user, transaction) =>
            service.initializeCreatedUser(user, transaction),
          ),
      );
    if (container.has(signInMethodsToken))
      this.releases.push(
        container.resolve(signInMethodsToken).add({
          id: 'ldap',
          title: {
            key: 'method.title',
            ns: NAMESPACE,
            defaultValue: 'LDAP / Active Directory',
          },
          description: {
            key: 'method.description',
            ns: NAMESPACE,
            defaultValue:
              'Directory user name and password, checked by the LDAP server',
          },
          config: 'ldap()',
          signInEntry: true,
          detailsPath: LDAP_SETTINGS_PATH,
          // Read each time the settings page asks, so a reloaded configuration shows at once. On only while the
          // endpoint is really installed in auth.plugins and ldap.enabled is set.
          describe: () =>
            service.endpointInstalled() && service.settings().enabled
              ? { status: 'enabled', configPath: 'ldap.enabled' }
              : { status: 'notConfigured' },
        }),
      );
    if (service.settings().enabled && !service.endpointInstalled())
      service.logger.warn(
        {},
        'ldap.enabled is on, but auth.plugins has no single ldap(); LDAP sign-in answers nothing until it is added.',
      );
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    for (const release of this.releases.splice(0)) release();
    return Promise.resolve();
  }

  private logger(): LdapLogger | undefined {
    const { container } = this.app;
    if (!container.has(loggingToken)) return undefined;
    const logger = container.resolve(loggingToken).getLogger('auth-ldap');
    return {
      info: (details, message) => logger.info(details, message),
      warn: (details, message) => logger.warn(details, message),
      error: (details, message) => logger.error(details, message),
    };
  }
}
