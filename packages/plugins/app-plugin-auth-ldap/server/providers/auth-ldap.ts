import {
  authenticationToken,
  signInMethodsToken,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import type { AuthContext } from 'better-auth';

import {
  LDAP_PLUGIN_ID,
  ldapPluginService,
  ldapConfigIssues,
  type LdapConfig,
} from '../config.js';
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
          writes: {
            transaction: (work) =>
              resolver
                .resolve(databaseManagerToken)
                .connection()
                .transaction(work),
            contextFor: async (connection) =>
              (await resolver
                .resolve(authenticationToken)
                .forConnection(connection)
                .administrationContext()) as unknown as AuthContext,
          },
          endpointServed: () => {
            if (!resolver.has(authenticationToken)) return false;
            const auth = resolver.resolve(authenticationToken);
            // The plugin must be one ldap() made for this application, and Better Auth must serve its endpoint.
            if (
              ldapPluginService(auth.plugin(LDAP_PLUGIN_ID)) !==
              resolver.resolve(authLdapServiceToken)
            )
              return false;
            try {
              return (
                typeof Reflect.get(
                  auth.pluginApi(LDAP_PLUGIN_ID),
                  'signInLdap',
                ) === 'function'
              );
            } catch {
              return false;
            }
          },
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
          config: 'ldap(runtime)',
          signInEntry: true,
          // The tab's name while ldap.label and ldap.labels give none, as useLdapSignInMethod() shows it.
          entryTitle: {
            key: 'login.label',
            ns: NAMESPACE,
            defaultValue: 'LDAP',
          },
          detailsPath: LDAP_SETTINGS_PATH,
          // Read each time the settings page asks, so a reloaded configuration shows at once. On only while the
          // endpoint is really installed in auth.plugins and ldap.enabled is set. The tab is named by ldap.label and
          // ldap.labels, which the settings page shows for the sign-in page entry.
          describe: () => {
            const settings = service.settings();
            if (!(service.endpointInstalled() && settings.enabled))
              return { status: 'notConfigured' };
            const { label, labels } = settings;
            return {
              status: 'enabled',
              configPath: 'ldap.enabled',
              ...(label || labels
                ? {
                    entryLabel: {
                      ...(label ? { label } : {}),
                      ...(labels ? { labels } : {}),
                    },
                  }
                : {}),
            };
          },
        }),
      );
    // An ldap() made for another application, or without a runtime, would serve sign-ins with another application's
    // service: refused even while LDAP is off. No ldap() at all is fine while it is off.
    const configured = container.has(authenticationToken)
      ? container.resolve(authenticationToken).plugin(LDAP_PLUGIN_ID)
      : undefined;
    if (configured && ldapPluginService(configured) !== service)
      throw new Error(
        'auth.plugins holds an ldap() that was not made with this application’s runtime. Create it in this application’s server/config/auth.ts as ldap(runtime), with the runtime defineAuthConfig({ defaults: (runtime) => … }) is given, and never share one instance between applications.',
      );
    // A configuration validator sees only auth.plugins; the authentication service knows what it really serves.
    if (service.settings().enabled && !service.endpointInstalled())
      throw new Error(
        'ldap.enabled is true, but the authentication service serves no single ldap(runtime) endpoint made for this application. Add ldap(runtime) from @nocobase/app-plugin-auth-ldap/server to auth.plugins in server/config/auth.ts.',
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
