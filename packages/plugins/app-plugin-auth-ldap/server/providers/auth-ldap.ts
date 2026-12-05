import {
  signInMethodsToken,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { createLdapAuthPlugin, LDAP_PLUGIN_ID } from '../better-auth.js';
import type { LdapConfig } from '../config.js';
import type { LdapLogger } from '../logger.js';
import { AuthLdapService } from '../service.js';
import { authLdapServiceToken, ldapDirectoryFactoryToken } from '../tokens.js';

/** The `ldap` configuration section. */
export const LDAP_CONFIG_SECTION = 'ldap';

/** Where the settings page lists the method's details. */
export const LDAP_SETTINGS_PATH = '/settings/authentication/ldap';

const NAMESPACE = '@nocobase/app-plugin-auth-ldap';

/**
 * Binds the LDAP service and adds the LDAP Better Auth plugin to this application's `auth.plugins`, before the
 * authentication plugin creates Better Auth on first use; the endpoint then answers according to the `ldap` section.
 * At boot it lists LDAP on System settings › Authentication.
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
    const auth = config.get<AuthConfig>('auth');
    if (!auth) return;
    const plugins = auth.plugins ?? [];
    if (plugins.some((plugin) => plugin.id === LDAP_PLUGIN_ID))
      throw new Error(
        `A Better Auth plugin with the id "${LDAP_PLUGIN_ID}" is already in auth.plugins. @nocobase/app-plugin-auth-ldap adds its own; remove the other one.`,
      );
    // The service is resolved on the first sign-in, so the plugin reads the settings of this application only.
    const service = (): AuthLdapService =>
      container.resolve(authLdapServiceToken);
    const plugin = createLdapAuthPlugin({
      settings: () => service().settings(),
      authenticate: (settings, username, password) =>
        service().authenticate(settings, username, password),
      beforeSession: (event) => service().beforeSession(event),
      logger: {
        info: (details, message) => service().logger.info(details, message),
        warn: (details, message) => service().logger.warn(details, message),
        error: (details, message) => service().logger.error(details, message),
      },
    });
    config.mergeDefaults({ auth: { plugins: [...plugins, plugin] } });
  }

  public override boot(): Promise<void> {
    const { container } = this.app;
    if (!container.has(signInMethodsToken)) return Promise.resolve();
    this.releases.push(
      container.resolve(signInMethodsToken).add({
        id: LDAP_PLUGIN_ID,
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
        config: 'ldap',
        signInEntry: true,
        detailsPath: LDAP_SETTINGS_PATH,
        // Read each time the settings page asks, so a reloaded configuration shows at once.
        describe: () =>
          container.resolve(authLdapServiceToken).settings().enabled
            ? { status: 'enabled', configPath: 'ldap.enabled' }
            : { status: 'notConfigured' },
      }),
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
