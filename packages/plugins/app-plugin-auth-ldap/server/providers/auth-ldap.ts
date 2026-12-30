import {
  authenticationToken,
  authenticatorTypesToken,
  signInMethodsToken,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { cachingToken } from '@nocobase/app-server/caching';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

import { ldapAuthenticator } from '../authenticator.js';
import {
  countLdapPlugins,
  LDAP_PLUGIN_ID,
  ldapPluginService,
  otherProviderIds,
  resolveLdapSettings,
  type LdapConfig,
} from '../config.js';
import type { LdapLogger } from '../logger.js';
import { AuthLdapService } from '../service.js';
import { registerLdapSettings } from '../settings.js';
import { registerLdapSyncSource } from '../user-sync/register.js';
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
          providerIdsInUse: () => otherProviderIds(config.get('auth')),
          // Counted in the application's caching service, so every instance that shares its store shares the limit.
          ...(resolver.has(cachingToken)
            ? {
                countConnectionTest: (key: string, windowMs: number) =>
                  resolver
                    .resolve(cachingToken)
                    .getCounter({ namespace: 'auth-ldap-connection-tests' })
                    .increment(key, 1, windowMs),
              }
            : {}),
          writes: {
            transaction: (work) =>
              resolver
                .resolve(databaseManagerToken)
                .connection()
                .transaction((connection) =>
                  resolver
                    .resolve(authenticationToken)
                    .withTransaction(connection, work),
                ),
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

  public override async boot(): Promise<void> {
    const { container, config } = this.app;
    const service = container.resolve(authLdapServiceToken);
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
    if (container.has(authenticatorTypesToken))
      this.releases.push(
        container
          .resolve(authenticatorTypesToken)
          .register(ldapAuthenticator(service)),
      );
    // The row stands for the `ldap` section. An application that has LDAP authenticators only, each with a row of its
    // own, would otherwise list a method that is always off.
    if (container.has(signInMethodsToken) && this.usesLdapSection())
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
    // What only the running application knows: permission sets need the authorization plugin, every ldap(runtime) in
    // auth.plugins must be this application's (even while LDAP is off; none at all is fine then), and an enabled LDAP
    // needs its endpoint served. The application does not start otherwise, and from now on a reload that breaks one
    // of them is refused.
    service.startChecking();
    const errors = service
      .applicationIssues(config.get<LdapConfig>(LDAP_CONFIG_SECTION) ?? {})
      .filter((issue) => issue.level === 'error');
    if (errors.length)
      throw new Error(
        errors.map((issue) => `ldap.${issue.path} ${issue.message}`).join(' '),
      );
    const release = await registerLdapSyncSource(container, service);
    if (release) this.releases.push(release);
  }

  public override shutdown(): Promise<void> {
    for (const release of this.releases.splice(0)) release();
    return Promise.resolve();
  }

  /** Whether the application signs people in, or is set up to, with the `ldap` section and `ldap(runtime)`. */
  private usesLdapSection(): boolean {
    const { config } = this.app;
    return (
      countLdapPlugins(config.get<AuthConfig>('auth')?.plugins ?? []).withId >
        0 ||
      resolveLdapSettings(config.get<LdapConfig>(LDAP_CONFIG_SECTION)).urls
        .length > 0
    );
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
