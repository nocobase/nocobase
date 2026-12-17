import { actionAccess } from '@nocobase/authorization/core/access';
import {
  resolveMailSenderFactory,
  type MailersConfig,
} from '@nocobase/app-server/mailers';
import {
  createPasswordResetSender,
  type PasswordResetSenderSelection,
} from '../reset-sender.js';
import {
  createAppCookieScope,
  joinBasePath,
  normalizeBasePath,
} from '@nocobase/app-server/support';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ServiceProvider,
  type ServiceResolver,
} from '@nocobase/service-provider';
import { databaseManagerToken } from '@nocobase/db';
import { cachingToken } from '@nocobase/app-server/caching';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import { loggingToken } from '@nocobase/app-server/logging';
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import {
  resolveConfigStoreType,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import type { NodeServerConfig } from '@nocobase/app-server/node';
import {
  realtimePrincipalResolverToken,
  realtimeServiceToken,
  type RealtimePrincipal,
} from '@nocobase/app-server/realtime';
import { apiDocsToken, cliToken } from '@nocobase/app-server/router';
import { APIError, type BetterAuthPlugin } from 'better-auth';
import {
  deviceAuthorization,
  type DeviceAuthorizationOptions,
} from 'better-auth/plugins';

import {
  createAuthentication,
  type Auth,
  type AuthRequestOptions,
  type CreateAuthenticationOptions,
} from '../auth.js';
import {
  createAuthenticationApiFragment,
  createSessionApiDocsAccess,
  createSessionSecurityFragment,
} from '../api-docs.js';
import { createAuthStorage } from '../auth-storage.js';
import {
  authenticationToken,
  AUTHENTICATION_SETTINGS_ID,
  authenticationAuthorizationToken,
  authenticationSettingsAccessToken,
  authenticationSettingsConfigureAccessToken,
  signInMethodsToken,
  beforeUserRemovalToken,
  userAdministrationServiceToken,
} from '../tokens.js';
import { createSignInMethodRegistry } from '../sign-in-methods.js';
import {
  authenticationSettingsServiceToken,
  createAuthenticationSettingsService,
  describeResetSender,
} from '../settings-service.js';
import { createUserAdministrationService } from '../user-administration.js';
import {
  type AuthConfig,
  resolveAuthSecrets,
  registrationFeedbackWarning,
} from '../config.js';

interface RequestInitWithDuplex extends RequestInit {
  duplex?: 'half';
}

export interface AuthenticationProviderConfig {
  readonly app: {
    readonly name: string;
    readonly publicOrigin: string | undefined;
    readonly publicBasePath: string;
  };
  readonly auth: Omit<
    CreateAuthenticationOptions,
    'basePath' | 'baseURL' | 'connection'
  >;
}

export type AuthenticationProviderApplication<
  TConfig extends AuthenticationProviderConfig = AuthenticationProviderConfig,
> = AppPluginApplication<TConfig>;

export class AuthenticationProvider<
  TConfig extends AuthenticationProviderConfig = AuthenticationProviderConfig,
  TApplication extends AuthenticationProviderApplication<TConfig> =
    AuthenticationProviderApplication<TConfig>,
> extends ServiceProvider<TApplication> {
  public readonly name: string = '@nocobase/app-plugin-authentication';

  private emailSnapshot?: Pick<AuthConfig, 'email' | 'passwordReset'>;
  /** This Provider owns the reset sender and closes it alongside Auth's native work. */
  private resetSender?: PasswordResetSenderSelection;
  /**
   * Senders replaced when the settings page chose another mailer. A reset email may still be on its way through one,
   * and closing a sender cancels what it sends, so they are closed at shutdown.
   */
  private readonly retiredSenders: PasswordResetSenderSelection[] = [];
  private shutdownPromise?: Promise<void>;

  private resetDescription?: ReturnType<typeof describeResetSender>;

  private prepareResetSender(): ReturnType<typeof describeResetSender> {
    if (this.resetDescription) return this.resetDescription;
    // Freeze only the sender selection; other auth settings keep their lazy read so later defaults still apply.
    const auth = this.app.config.get<AuthConfig>('auth') ?? {};
    this.selectResetSender({
      email: auth.email && structuredClone(auth.email),
      passwordReset: auth.passwordReset && { ...auth.passwordReset },
    });
    return this.resetDescription!;
  }

  /** Selects the sender for `snapshot`; an invalid mailer reference throws before anything is replaced. */
  private selectResetSender(
    snapshot: Pick<AuthConfig, 'email' | 'passwordReset'>,
  ): void {
    // Select now so an invalid reference fails startup; no transport is allocated until the first send.
    const mailerFactory = resolveMailSenderFactory(
      this.app.container,
      this.app.config.get<MailersConfig>('mailers') ?? {},
    );
    const sender = createPasswordResetSender(mailerFactory, {
      ...snapshot,
      legacyChannels: this.app.config.get<{
        channels?: Readonly<Record<string, unknown>>;
      }>('notification')?.channels,
    });
    if (this.resetSender) this.retiredSenders.push(this.resetSender);
    this.emailSnapshot = snapshot;
    this.resetSender = sender;
    this.resetDescription = describeResetSender(snapshot, mailerFactory);
  }

  /**
   * Applies the settings the settings page changed to the running Better Auth instance. Only the live settings reach
   * here (see `defineAuthConfig`); the rest of the section keeps the values it started with until a restart.
   */
  private applyLiveSettings(auth: AuthConfig | undefined): void {
    const running = this.app.container.resolveIfCreated(authenticationToken);
    if (!this.emailSnapshot) return;
    const passwordReset = auth?.passwordReset && { ...auth.passwordReset };
    if (passwordReset?.mailer !== this.emailSnapshot.passwordReset?.mailer)
      this.selectResetSender({
        email: this.emailSnapshot.email,
        passwordReset,
      });
    else this.emailSnapshot = { ...this.emailSnapshot, passwordReset };
    if (running)
      running.reconfigure(this.authenticationOptions(this.app.container));
  }

  public override register(): void {
    // Preserve registration-time selection without a store. Stored reset settings arrive before boot.
    if (resolveConfigStoreType(this.app.config) === 'none')
      this.prepareResetSender();
    this.app.container.singleton(authenticationToken, (container) =>
      this.createAuthentication(container),
    );
    this.app.config.subscribe<AuthConfig | undefined>('auth', ({ current }) =>
      this.applyLiveSettings(current),
    );
    this.app.container.singleton(signInMethodsToken, () =>
      createSignInMethodRegistry(),
    );
    this.app.container.singleton(
      authenticationSettingsServiceToken,
      (container) =>
        createAuthenticationSettingsService({
          config: this.app.config,
          authentication: () => container.resolve(authenticationToken),
          methods: container.resolve(signInMethodsToken),
          resetSender: () => this.prepareResetSender(),
          authBasePath: resolvePublicPath(
            '/api/auth',
            this.app.config.get<AppIdentityConfig>('app')?.publicBasePath ?? '',
          ),
          secretsReady: () =>
            container.has(secretsServiceToken) &&
            container.resolve(secretsServiceToken).ready,
        }),
    );
    this.app.container.instance(beforeUserRemovalToken, new Set());
    this.app.container.singleton(
      userAdministrationServiceToken,
      (container) => {
        const database = container.resolve(databaseManagerToken);
        return createUserAdministrationService({
          beforeRemove: container.resolve(beforeUserRemovalToken),
          auth: container.resolve(authenticationToken),
          connection: database.connection(),
          ...(container.has(realtimeServiceToken)
            ? { realtime: container.resolve(realtimeServiceToken) }
            : {}),
        });
      },
    );
    if (!this.app.container.has(realtimePrincipalResolverToken)) {
      this.app.container.singleton(
        realtimePrincipalResolverToken,
        (container) => ({
          async resolve(
            request: Request,
          ): Promise<RealtimePrincipal | undefined> {
            try {
              const session = await container
                .resolve(authenticationToken)
                .getSession(request.headers, {
                  disableRefresh: true,
                  disableCookieCache: true,
                });
              // An issued credential, such as an agent's run token, is not the person's own connection.
              return session && !session.credential
                ? { userId: session.user.id, sessionId: session.session.id }
                : undefined;
            } catch (error) {
              // A refused credential (Better Auth APIError) is not signed in, here.
              if (error instanceof APIError) return undefined;
              throw error;
            }
          },
        }),
      );
    }
  }

  /**
   * Lets a signed-in session read the API documentation, and adds the session cookie's security scheme and Better
   * Auth's endpoints to it. All are resolved lazily, on the first request for the document, so starting the application
   * does not build Better Auth's schema.
   */
  public override async boot(): Promise<void> {
    const { container } = this.app;
    if (container.has(authenticationAuthorizationToken)) {
      const authz = container.resolve(authenticationAuthorizationToken);
      const id = AUTHENTICATION_SETTINGS_ID;
      const ns = '@nocobase/app-plugin-authorization';
      authz.resources.define({
        id,
        surface: 'settings',
        usedOn: ['settings.authentication'],
        legacyAliases: [{ type: 'settings', id }],
        title: {
          key: 'settings.title',
          ns: '@nocobase/app-plugin-authentication',
        },
        humanOnly: { key: 'settings.permissionEditor.humanOnly', ns },
        actions: {
          read: { title: { key: 'options.actions.read', ns } },
          configure: {
            title: { key: 'options.actions.configure', ns },
            risk: 'sensitive',
          },
        },
      });
      if (!container.has(authenticationSettingsAccessToken))
        container.singleton(authenticationSettingsAccessToken, () =>
          authz.guard(actionAccess(id, 'read')),
        );
      if (!container.has(authenticationSettingsConfigureAccessToken))
        container.singleton(authenticationSettingsConfigureAccessToken, () =>
          authz.guard(actionAccess(id, 'configure')),
        );
    }
    if (resolveConfigStoreType(this.app.config) !== 'none')
      this.prepareResetSender();
    const warning = registrationFeedbackWarning(
      this.app.config.get<AuthConfig>('auth') ?? {},
    );
    if (warning && this.app.container.has(loggingToken)) {
      this.app.container
        .resolve(loggingToken)
        .getLogger('auth')
        .warn(
          { configKey: 'auth.emailAndPassword.autoSignIn', fix: warning.fix },
          warning.message,
        );
    }
    // Better Auth's endpoints are the browser's sign-in and session flow: a command line signs in its own way.
    if (this.app.container.has(cliToken))
      this.app.container.resolve(cliToken).exclude({ paths: ['/api/auth/'] });
    if (!this.app.container.has(apiDocsToken)) return;
    const apiDocs = this.app.container.resolve(apiDocsToken);
    const resolveAuth = (): Auth =>
      this.app.container.resolve(authenticationToken);
    apiDocs.addAccess(createSessionApiDocsAccess(resolveAuth));
    apiDocs.addFragment(() => createSessionSecurityFragment(resolveAuth()));
    apiDocs.addFragment(() =>
      createAuthenticationApiFragment(
        resolveAuth(),
        this.app.config.get<AppIdentityConfig>('app')?.publicBasePath ?? '',
      ),
    );
  }

  public override shutdown(): Promise<void> {
    this.shutdownPromise ??= settleShutdown(
      [
        () => this.app.container.resolveIfCreated(authenticationToken)?.close(),
        ...[this.resetSender, ...this.retiredSenders].map(
          (selection) => () => selection?.sender?.close(),
        ),
      ],
      'Authentication provider shutdown failed.',
    );
    return this.shutdownPromise;
  }

  private createAuthentication(container: ServiceResolver): Auth {
    const app = this.app.config.get<AppIdentityConfig>('app')!;
    const publicPaths = this.app.config.publicPaths?.();
    if (
      publicPaths &&
      !publicPaths.includes('auth.emailAndPassword.disableSignUp') &&
      container.has(loggingToken)
    ) {
      container
        .resolve(loggingToken)
        .getLogger('auth')
        .warn(
          {},
          'The auth section is not declared with defineAuthConfig, so its settings are not validated and the browser cannot tell whether sign-up is open. Declare it with defineAuthConfig from @nocobase/app-plugin-authentication/server in server/config/auth.ts.',
        );
    }
    const auth = createAuthentication(this.authenticationOptions(container));
    const originalAuthHandler = auth.handler.bind(auth);
    auth.handler = (
      request: Request,
      options?: AuthRequestOptions,
    ): Promise<Response> =>
      originalAuthHandler(
        toPublicRequest(request, app.publicBasePath),
        options,
      );
    return auth;
  }

  /** Better Auth's options from the configuration as it is now, with the selected password reset sender. */
  private authenticationOptions(
    container: ServiceResolver,
  ): CreateAuthenticationOptions {
    this.prepareResetSender();
    const app = this.app.config.get<AppIdentityConfig>('app')!;
    const configuredAuth = this.app.config.get<AuthConfig>('auth') ?? {};
    const { secret: _secret, secrets: _secrets, ...rest } = configuredAuth;
    const authConfig = {
      ...rest,
      ...(rest.plugins
        ? {
            plugins: resolveDeviceVerificationUri(
              rest.plugins,
              app.publicBasePath,
            ),
          }
        : {}),
      ...resolveAuthSecrets(
        configuredAuth,
        container.has(secretsServiceToken)
          ? container.resolve(secretsServiceToken)
          : undefined,
      ),
    };
    const caching = container.resolve(cachingToken);
    const idGenerator = container.resolve(idGeneratorToken);
    const database = container.has(databaseManagerToken)
      ? container.resolve(databaseManagerToken)
      : undefined;
    const logger = container.has(loggingToken)
      ? container.resolve(loggingToken).getLogger('auth')
      : undefined;
    return {
      connection: database?.connection(),
      secondaryStorage: createAuthStorage(caching),
      appName: app.name,
      ...authConfig,
      ...this.emailSnapshot,
      passwordResetServices: {
        sender: this.resetSender?.sender,
        legacySender: this.resetSender?.legacy,
        increment: (key) =>
          caching
            .getCounter({ namespace: 'password-reset-rate-limit' })
            .increment(key, 1, 60_000),
        warning: (message) => logger?.warn({}, message),
        report: (category) =>
          logger?.warn(
            { category },
            'Password reset submission did not complete.',
          ),
      },
      logger:
        authConfig.logger ??
        (logger
          ? {
              level: 'debug',
              log: (level, message, ...details: unknown[]) => {
                logger[level](
                  { ...(details.length ? { details } : {}) },
                  message,
                );
              },
            }
          : undefined),
      baseURL: app.publicOrigin,
      basePath: resolvePublicPath('/api/auth', app.publicBasePath),
      advanced: {
        cookiePrefix: createCookiePrefix(app.name, {
          publicBasePath: app.publicBasePath,
          publicOrigin: app.publicOrigin,
          // Only a standalone app owns its port. An embedded app carries a
          // `server` config all the same, because the template's defaults are
          // merged in both modes, but there the port belongs to the host and
          // says nothing about which app a cookie belongs to.
          listenPort:
            this.app.mode === 'standalone'
              ? this.app.config.get<NodeServerConfig>('server')?.port
              : undefined,
        }),
        ...authConfig.advanced,
        database: {
          ...authConfig.advanced?.database,
          generateId:
            authConfig.advanced?.database?.generateId ??
            (() => idGenerator.generateString()),
        },
        defaultCookieAttributes: {
          path: normalizeBasePath(app.publicBasePath) || '/',
          ...authConfig.advanced?.defaultCookieAttributes,
        },
      },
    };
  }
}

function settleShutdown(
  operations: readonly (() => void | Promise<void>)[],
  message: string,
): Promise<void> {
  const started = operations.map((operation) => {
    try {
      return Promise.resolve(operation());
    } catch (error) {
      return Promise.reject(asError(error));
    }
  });
  return Promise.allSettled(started).then((results) => {
    const failures: unknown[] = [];
    for (const result of results)
      if (result.status === 'rejected') failures.push(result.reason);
    if (failures.length) throw new AggregateError(failures, message);
  });
}

function asError(value: unknown): Error {
  return value instanceof Error
    ? value
    : new Error('Authentication shutdown operation failed.', {
        cause: value,
      });
}

export interface CookiePrefixOptions {
  /** The complete public mount path, independent of application name and internal routing. */
  readonly publicBasePath?: string;
  /** The origin browsers reach this app on, when the app knows it. */
  readonly publicOrigin?: string;
  /** The port this app listens on, when it owns one. */
  readonly listenPort?: number;
}

/**
 * Names this app's cookies so they cannot collide with another app's.
 *
 * Cookies are scoped by host and path but never by port (RFC 6265), so two
 * apps on one host share a cookie jar even on different ports. The name is
 * the only thing left to separate them, and the app name alone does not:
 * every standalone app defaults to `main`. Appending the port the app is
 * reached on restores the distinction, and is stable for as long as the app
 * stays where it is. An app that owns no port of its own passes none, and
 * keeps the base name. The full mount path also separates root, nested, and similarly named applications.
 */
export function createCookiePrefix(
  appName: string,
  options: CookiePrefixOptions = {},
): string {
  const normalized = appName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const base = normalized || 'nocobase3';
  const port = resolveCookieScopePort(options);
  const prefix = port === undefined ? base : `${base}-${port}`;
  return `${prefix}__${createAppCookieScope(options.publicBasePath ?? '')}`;
}

/**
 * Resolves the port that distinguishes this app within its host's cookie jar.
 *
 * A configured `publicOrigin` is what browsers actually see, so it wins over
 * the listen port a reverse proxy hides. It deliberately yields nothing when
 * it carries no explicit port: a production `https://example.com` keeps the
 * app name without a port suffix.
 *
 * The listen port is the fallback for development, where `publicOrigin` is
 * usually unset and the port is the only thing telling two apps apart. The
 * caller passes it only for a standalone app, which is the one case where the
 * app owns the port it is reached on; embedded apps take their names from
 * their full base paths and are separated by the path scope.
 */
function resolveCookieScopePort(
  options: CookiePrefixOptions,
): number | undefined {
  const publicOrigin = options.publicOrigin
    ? parseOrigin(options.publicOrigin)
    : undefined;
  if (publicOrigin) {
    return publicOrigin.port ? Number(publicOrigin.port) : undefined;
  }
  return options.listenPort;
}

function parseOrigin(publicOrigin: string): URL | undefined {
  try {
    return new URL(publicOrigin);
  } catch {
    return undefined;
  }
}

/**
 * Places the device authorization's approval page below the application's public base path. Better Auth resolves a
 * `verificationUri` that starts with `/` against its base URL's origin, which would drop the base path an application
 * is served under; an app-local `/device` (also the default) becomes `/main/device` under `/main`. An absolute URL is
 * left as it is.
 */
export function resolveDeviceVerificationUri(
  plugins: readonly BetterAuthPlugin[],
  publicBasePath: string,
): BetterAuthPlugin[] {
  const basePath = normalizeBasePath(publicBasePath);
  if (!basePath) return [...plugins];
  return plugins.map((plugin) => {
    if (plugin.id !== 'device-authorization') return plugin;
    const options = (plugin.options ?? {}) as DeviceAuthorizationOptions;
    const uri = options.verificationUri ?? '/device';
    if (!uri.startsWith('/') || uri.startsWith(`${basePath}/`)) return plugin;
    return deviceAuthorization({
      ...options,
      verificationUri: resolvePublicPath(uri, publicBasePath),
    });
  });
}

/** Resolves an app-local pathname to the path exposed by the app runtime. */
export function resolvePublicPath(
  appLocalPath: string,
  publicBasePath: string,
): string {
  const basePath = normalizeBasePath(publicBasePath);
  const localPath = normalizeBasePath(appLocalPath);

  if (!basePath) {
    return localPath || '/';
  }

  return localPath ? joinBasePath(basePath, localPath) : `${basePath}/`;
}

/** Restores the public mount path on an app-local request. */
export function toPublicRequest(
  request: Request,
  publicBasePath: string,
): Request {
  if (!normalizeBasePath(publicBasePath)) {
    return request;
  }

  const url = new URL(request.url);
  url.pathname = resolvePublicPath(url.pathname, publicBasePath);

  const init: RequestInitWithDuplex = {
    method: request.method,
    headers: request.headers,
    signal: request.signal,
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
    init.duplex = 'half';
  }

  return new Request(url, init);
}
