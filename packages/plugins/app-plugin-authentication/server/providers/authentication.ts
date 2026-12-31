import { notificationServiceToken } from '@nocobase/notification';
import { registerAccountTemplates } from '../account-email.js';
import { matchingEmailChannel } from '../template-mail.js';
import { settleShutdown } from '../shutdown.js';
import { actionAccess } from '@nocobase/authorization/core/access';
import {
  resolveMailSenderFactory,
  type MailersConfig,
} from '@nocobase/app-server/mailers';
import {
  createLiveResetSender,
  type LiveResetSender,
  type ResetSenderSources,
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
import type { AppIdentityConfig } from '@nocobase/app-server/config';
import type { NodeServerConfig } from '@nocobase/app-server/node';
import {
  realtimePrincipalResolverToken,
  realtimeServiceToken,
  type RealtimePrincipal,
} from '@nocobase/app-server/realtime';
import { ApiError, apiDocsToken, cliToken } from '@nocobase/app-server/router';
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
import { registerBuiltinAuthenticators } from '../authenticators/builtin.js';
import {
  authenticatorAdministrationToken,
  createAuthenticatorAdministration,
} from '../authenticators/administration.js';
import {
  compileAuthenticators,
  describeFailure,
  type AuthenticatorCompileSnapshot,
} from '../authenticators/compile.js';
import { mergeAuthenticators } from '../authenticators/merge.js';
import type {
  AuthenticatorBuildContext,
  AuthenticatorType,
} from '../authenticators/types.js';
import { createRebuildQueue } from '../authenticators/rebuild-queue.js';
import { createAuthenticatorTypeRegistry } from '../authenticators/registry.js';
import { canonicalAuthPath } from '../audit.js';
import {
  authenticationToken,
  AUTHENTICATION_SETTINGS_ID,
  authenticationAuthorizationToken,
  authenticationSettingsAccessToken,
  authenticationSettingsConfigureAccessToken,
  authenticatorTypesToken,
  signInMethodsToken,
  beforeUserRemovalToken,
  userAdministrationServiceToken,
} from '../tokens.js';
import { createSignInMethodRegistry } from '../sign-in-methods.js';
import {
  authenticationSettingsServiceToken,
  countBlockedAccounts,
  countLinkedAccounts,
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

/** What Better Auth is built with, and what is true of the running instance once it has accepted that. */
interface AuthenticationBuild {
  readonly options: CreateAuthenticationOptions;
  readonly authenticators: AuthenticatorCompileSnapshot;
  readonly sender: string;
}

/** An entry Better Auth did not start with, as it and its type were then. */
interface RefusedAuthenticator {
  readonly entry: string | undefined;
  readonly type: AuthenticatorType | undefined;
  readonly diagnostic: string;
}

export class AuthenticationProvider<
  TConfig extends AuthenticationProviderConfig = AuthenticationProviderConfig,
  TApplication extends AuthenticationProviderApplication<TConfig> =
    AuthenticationProviderApplication<TConfig>,
> extends ServiceProvider<TApplication> {
  public readonly name: string = '@nocobase/app-plugin-authentication';

  /** The built-in sender for password reset and email verification; this Provider owns and closes it. */
  private liveSender?: LiveResetSender;
  /** Whether a sender was selected, and through a legacy channel, as the running Better Auth was built with. */
  private builtWith?: string;
  private shutdownPromise?: Promise<void>;
  /** The authenticator types this and other plugins registered. */
  private readonly authenticatorTypes = createAuthenticatorTypeRegistry(() => {
    // Nothing to apply until Better Auth is built, which reads the types registered by then.
    if (!this.authenticators) return;
    this.typesChanged = true;
    // The registering plugin has nothing to do about a failure, which leaves the running instance as it was.
    void this.rebuilds.request(true).catch((error: unknown) => {
      this.logger()?.error(
        { err: error },
        'Applying a changed authenticator type failed; sign-in keeps working as before.',
      );
    });
  });
  /** Whether an authenticator type was added or removed since the last build. */
  private typesChanged = false;
  /** Entries Better Auth does not start with, left out for as long as neither they nor their type change. */
  private refused = new Map<string, RefusedAuthenticator>();
  /** Why the running instance does not have the last change, when Better Auth refused it. */
  private failure?: string;
  /** The authenticators as the running Better Auth has them. */
  private authenticators?: AuthenticatorCompileSnapshot;
  /** Whether every plugin has booted, so an authenticator without its type is a problem rather than early. */
  private booted = false;
  private reportedProblems = new Set<string>();
  /** Every change that Better Auth is built again for goes through here, one build at a time. */
  private readonly rebuilds = createRebuildQueue((force) =>
    this.applyLiveSettings(force),
  );

  /** What the reset sender is selected from, as the configuration has it now. */
  private senderSources(): ResetSenderSources {
    const auth = this.app.config.get<AuthConfig>('auth') ?? {};
    return {
      email: auth.email,
      passwordReset: auth.passwordReset,
      legacyChannels: this.app.config.get<{
        channels?: Readonly<Record<string, unknown>>;
      }>('notification')?.channels,
    };
  }

  private mailerFactory() {
    return resolveMailSenderFactory(
      this.app.container,
      this.app.config.get<MailersConfig>('mailers') ?? {},
    );
  }

  /** Creates the sender on first use; an invalid explicit mailer reference fails here, at startup. */
  private resetSender(): LiveResetSender {
    this.liveSender ??= createLiveResetSender(this.mailerFactory(), () =>
      this.senderSources(),
    );
    return this.liveSender;
  }

  /** Which sender password reset uses now, for the settings page. */
  private describeSender(): ReturnType<typeof describeResetSender> {
    return describeResetSender(this.senderSources(), this.mailerFactory());
  }

  /**
   * Builds Better Auth again when what it was built with changed: the settings page saved `auth`, or a mailer or
   * channel was added or removed so that password reset and email verification gained or lost their sender. A sender
   * that only changed which mailer it uses needs no rebuild; it follows by itself at the next email.
   */
  private applyLiveSettings(force: boolean): void {
    if (this.shutdownPromise) return;
    const running = this.app.container.resolveIfCreated(authenticationToken);
    if (!running || !this.liveSender) return;
    const state = JSON.stringify(this.liveSender.refresh());
    if (!force && state === this.builtWith) return;
    const { typesChanged } = this;
    this.typesChanged = false;
    const apply = (build: AuthenticationBuild): void => {
      running.reconfigure(build.options);
      this.commit(build);
    };
    try {
      // A plugin that adds a type Better Auth refuses must not hold back the other plugins' types. A changed
      // configuration, on the other hand, applies completely or not at all.
      if (typesChanged) this.withoutRefused(this.app.container, apply);
      else apply(this.prepareBuild(this.app.container));
    } catch (error) {
      this.failure = this.describeRefusal(error);
      throw error;
    }
  }

  /**
   * Builds and hands over to `apply`, which throws when Better Auth does not start with the options. The authenticators
   * at fault are then found one at a time and left out, so the application and every other sign-in method survive them.
   */
  private withoutRefused<T>(
    container: ServiceResolver,
    apply: (build: AuthenticationBuild) => T,
  ): T {
    const build = this.prepareBuild(container);
    try {
      return apply(build);
    } catch (error) {
      const names = [...build.authenticators.entries.values()]
        .filter(({ status }) => status === 'active')
        .map(({ name }) => name);
      const known = this.refused;
      const starts = (
        waiting: readonly string[],
        found: ReadonlyMap<string, RefusedAuthenticator>,
      ): string | undefined => {
        this.refused = new Map([
          ...found,
          ...waiting.map(
            (name) => [name, this.refusal(name, 'waiting')] as const,
          ),
        ]);
        try {
          this.tryBuild(this.prepareBuild(container));
          return undefined;
        } catch (failure) {
          return this.describeRefusal(failure);
        }
      };
      if (!names.length || starts(names, known) !== undefined) {
        // Better Auth does not start without them either, so they are not at fault.
        this.refused = known;
        throw error;
      }
      const found = new Map(known);
      names.forEach((name, index) => {
        const problem = starts(names.slice(index + 1), found);
        if (problem !== undefined) found.set(name, this.refusal(name, problem));
      });
      this.refused = found;
      return apply(this.prepareBuild(container));
    }
  }

  /** What Better Auth reported, without the authenticators' secrets. */
  private describeRefusal(error: unknown): string {
    const { authenticators = {} } =
      this.app.config.get<AuthConfig>('auth') ?? {};
    return describeFailure(error, authenticators);
  }

  private refusal(name: string, diagnostic: string): RefusedAuthenticator {
    const entry =
      this.app.config.get<AuthConfig>('auth')?.authenticators?.[name];
    return {
      entry: JSON.stringify(entry),
      type: entry && this.authenticatorTypes.get(entry.type),
      diagnostic,
    };
  }

  /** Starts Better Auth with the options and discards it, to learn whether it accepts them. */
  private tryBuild({ options }: AuthenticationBuild): void {
    const trial = createAuthentication({
      ...options,
      passwordResetServices: {
        ...options.passwordResetServices,
        warning: undefined,
      },
    });
    void trial.close().catch(() => undefined);
  }

  /**
   * Records what Better Auth now runs with. Called only after it accepted the options: when it refuses them it keeps
   * the previous ones, which the recorded state then still describes.
   */
  private commit({ authenticators, sender }: AuthenticationBuild): void {
    this.authenticators = authenticators;
    this.builtWith = sender;
    this.failure = undefined;
    this.reportAuthenticatorProblems(authenticators);
  }

  public override register(): void {
    this.app.container.singleton(authenticationToken, (container) =>
      this.createAuthentication(container),
    );
    registerBuiltinAuthenticators(this.authenticatorTypes);
    this.app.container.instance(
      authenticatorTypesToken,
      this.authenticatorTypes,
    );
    // The returned promise lets a configuration update answer once the change applies. Another instance's update
    // arrives through the same subscriptions.
    this.app.config.subscribe('auth', () => this.rebuilds.request(true));
    for (const namespace of ['mailers', 'notification'])
      this.app.config.subscribe(namespace, () => this.rebuilds.request(false));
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
          authenticators: () => this.authenticators,
          resetSender: () => this.describeSender(),
          blockedAccounts: async () =>
            countBlockedAccounts(
              container.resolve(databaseManagerToken).connection(),
            ),
          fallbackSender: () => {
            const sources = this.senderSources();
            const { mailer: _mailer, ...passwordReset } =
              sources.passwordReset ?? {};
            return describeResetSender(
              { ...sources, passwordReset },
              this.mailerFactory(),
            );
          },
          authBasePath: resolvePublicPath(
            '/api/auth',
            this.app.config.get<AppIdentityConfig>('app')?.publicBasePath ?? '',
          ),
          secretsReady: () =>
            container.has(secretsServiceToken) &&
            container.resolve(secretsServiceToken).ready,
        }),
    );
    this.app.container.singleton(
      authenticatorAdministrationToken,
      (container) =>
        createAuthenticatorAdministration({
          config: this.app.config,
          types: this.authenticatorTypes,
          running: () => ({
            snapshot:
              this.authenticators ?? this.compileAuthenticators(container),
            ...(this.failure === undefined ? {} : { failure: this.failure }),
          }),
          check: (authenticators) => {
            const build = this.prepareBuild(
              container,
              authenticators as AuthConfig['authenticators'],
            );
            this.tryBuild(build);
            return build.authenticators;
          },
          context: (name) => ({ ...this.buildContext(container), name }),
          linkedAccounts: (providerIds) =>
            countLinkedAccounts(
              container.resolve(databaseManagerToken).connection(),
              providerIds,
            ),
          countTest: (userId) =>
            container
              .resolve(cachingToken)
              .getCounter({ namespace: 'authenticator-connection-tests' })
              .increment(userId, 1, 60_000),
          hiddenProviders: () =>
            container.resolve(signInMethodsToken).hiddenProviders(),
          passwordSignIn: () =>
            this.app.config.get<AuthConfig>('auth')?.emailAndPassword
              ?.enabled !== false,
          completeProviders: async () =>
            (
              await container
                .resolve(authenticationSettingsServiceToken)
                .providers()
            ).map(({ id }) => id),
          signInMethods: () => container.resolve(signInMethodsToken).list(),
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
              // A refused credential (Better Auth's APIError, or an issued-credential resolver's ApiError) is not
              // signed in, here.
              if (error instanceof APIError || error instanceof ApiError)
                return undefined;
              throw error;
            }
          },
        }),
      );
    }
  }

  private releaseAccountTemplates?: () => void;
  private notificationChannel(): string | undefined {
    const { passwordReset, email, legacyChannels } = this.senderSources();
    if (passwordReset?.emailChannel !== undefined)
      return passwordReset.emailChannel;
    if (!passwordReset?.mailer && email) return;
    const fallback = this.mailerFactory().defaultMailer;
    const selected = passwordReset?.mailer ?? fallback;
    return selected
      ? matchingEmailChannel(legacyChannels, selected, fallback)
      : 'system-email';
  }

  /**
   * Lets a signed-in session read the API documentation, and adds the session cookie's security scheme and Better
   * Auth's endpoints to it. All are resolved lazily, on the first request for the document, so starting the application
   * does not build Better Auth's schema.
   */
  public override async boot(): Promise<void> {
    if (this.app.container.has(notificationServiceToken)) {
      this.releaseAccountTemplates ??= await registerAccountTemplates(
        this.app.container.resolve(notificationServiceToken),
        () => {
          const sender = this.describeSender();
          const name =
            this.notificationChannel() ?? sender.mailer ?? 'auth.email';
          const configured = sender.kind !== 'none';
          return {
            type: 'email',
            name,
            configured,
            enabled: configured ? true : null,
          };
        },
      );
    }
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
        actions: {
          read: { title: { key: 'options.actions.read', ns } },
          configure: {
            title: { key: 'options.actions.configure', ns },
            risk: 'high',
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
    // Select now, with stored settings attached, so an invalid mailer reference fails startup.
    this.resetSender();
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

  public override ready(): Promise<void> {
    this.booted = true;
    this.reportAuthenticatorProblems(
      this.authenticators ?? this.compileAuthenticators(this.app.container),
    );
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.shutdownPromise ??= settleShutdown(
      [
        () => this.app.container.resolveIfCreated(authenticationToken)?.close(),
        () => this.liveSender?.close(),
      ],
      'Authentication provider shutdown failed.',
    ).finally(() => this.releaseAccountTemplates?.());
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
    const auth = this.withoutRefused(container, (build) => {
      const created = createAuthentication(build.options);
      this.commit(build);
      return created;
    });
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

  private logger() {
    return this.app.container.has(loggingToken)
      ? this.app.container.resolve(loggingToken).getLogger('auth')
      : undefined;
  }

  private buildContext(
    container: ServiceResolver,
  ): Omit<AuthenticatorBuildContext, 'name'> {
    const app = this.app.config.get<AppIdentityConfig>('app')!;
    return {
      app: {
        name: app.name,
        publicOrigin: app.publicOrigin,
        publicBasePath: app.publicBasePath,
      },
      ...sharedAuthStorage(container),
      logger: this.logger(),
    };
  }

  /** Compiles the configured authenticators, or the ones a change would lead to. */
  private compileAuthenticators(
    container: ServiceResolver,
    authenticators?: AuthConfig['authenticators'],
  ): AuthenticatorCompileSnapshot {
    const auth = this.app.config.get<AuthConfig>('auth') ?? {};
    const entries = authenticators ?? auth.authenticators ?? {};
    return compileAuthenticators({
      authenticators: entries,
      types: this.authenticatorTypes,
      explicit: auth,
      context: this.buildContext(container),
      refused: new Map(
        [...this.refused]
          .filter(
            ([name, { entry, type }]) =>
              JSON.stringify(entries[name]) === entry &&
              type === this.authenticatorTypes.get(entries[name]?.type),
          )
          .map(([name, { diagnostic }]) => [name, diagnostic]),
      ),
    });
  }

  /** Warns about an authenticator that is left out, once for each reason. */
  private reportAuthenticatorProblems(
    snapshot: AuthenticatorCompileSnapshot,
  ): void {
    if (!this.booted) return;
    const problems = new Set<string>();
    for (const {
      name,
      type,
      status,
      diagnostic,
    } of snapshot.entries.values()) {
      if (status !== 'error') continue;
      const problem = JSON.stringify([name, type, diagnostic]);
      problems.add(problem);
      if (this.reportedProblems.has(problem)) continue;
      this.logger()?.warn(
        { configKey: `auth.authenticators.${name}`, diagnostic },
        'An authenticator cannot be used and is left out; the other sign-in methods are not affected.',
      );
    }
    this.reportedProblems = problems;
  }

  /** Better Auth's options from the configuration as it is now, with the selected password reset sender. */
  private prepareBuild(
    container: ServiceResolver,
    candidate?: AuthConfig['authenticators'],
  ): AuthenticationBuild {
    const sender = this.resetSender();
    const selected = sender.refresh();
    const app = this.app.config.get<AppIdentityConfig>('app')!;
    const configuredAuth = this.app.config.get<AuthConfig>('auth') ?? {};
    const {
      secret: _secret,
      secrets: _secrets,
      authenticators: _authenticators,
      ...rest
    } = configuredAuth;
    const authenticators = this.compileAuthenticators(container, candidate);
    const merged = mergeAuthenticators(rest, authenticators);
    const authConfig = {
      ...rest,
      ...merged,
      ...(merged.plugins
        ? {
            plugins: resolveDeviceVerificationUri(
              merged.plugins,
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
    const options: CreateAuthenticationOptions = {
      connection: database?.connection(),
      ...sharedAuthStorage(container),
      // A `username` authenticator that is turned off turns off what is otherwise on by default.
      ...(turnsUsernameOff(authenticators) ? { defaultUsername: false } : {}),
      managedProviderIds: authenticators.managedProviderIds,
      appName: app.name,
      ...authConfig,
      passwordResetServices: {
        sender: selected.available
          ? {
              send: (message, options) => sender.send(message, options),
              notificationRoute: () =>
                container.has(notificationServiceToken)
                  ? {
                      notifications: container.resolve(
                        notificationServiceToken,
                      ),
                      channel: this.notificationChannel(),
                    }
                  : undefined,
            }
          : undefined,
        legacySender: selected.legacy,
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
        disconnectUser: async (userId) => {
          if (container.has(realtimeServiceToken))
            await container
              .resolve(realtimeServiceToken)
              .disconnectUser(userId);
        },
      },
      logger:
        authConfig.logger ??
        (logger
          ? {
              ...betterAuthLogLevel(logger.level),
              log: (level, message, ...details: unknown[]) => {
                logger[level](
                  details.length ? { details: redactLogDetails(details) } : {},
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
    return { options, authenticators, sender: JSON.stringify(selected) };
  }
}

/**
 * Sessions, verification tokens and revocations kept in a cache only one instance sees would be lost or stay valid on
 * the others: only a shared cache backs Better Auth's secondary storage.
 */
function sharedAuthStorage(
  container: ServiceResolver,
): Pick<CreateAuthenticationOptions, 'secondaryStorage'> {
  const caching = container.resolve(cachingToken);
  return caching.describe().sharing === 'shared'
    ? { secondaryStorage: createAuthStorage(caching) }
    : {};
}

function turnsUsernameOff(snapshot: AuthenticatorCompileSnapshot): boolean {
  const states = [...snapshot.entries.values()]
    .filter(({ type }) => type === 'username')
    .map(({ status }) => status);
  return states.length > 0 && states.every((status) => status === 'disabled');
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

/**
 * Restores the public mount path on an app-local request, in the canonical spelling the audit records it under: no
 * repeated or trailing slashes.
 */
export function toPublicRequest(
  request: Request,
  publicBasePath: string,
): Request {
  const url = new URL(request.url);
  const pathname = canonicalAuthPath(
    resolvePublicPath(url.pathname, publicBasePath),
  );
  if (pathname === url.pathname) {
    return request;
  }
  url.pathname = pathname;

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

/** Better Auth's log level for the application's: its debug output only when the application logs at debug. */
function betterAuthLogLevel(level: string): {
  readonly level?: 'debug' | 'info' | 'warn' | 'error';
  readonly disabled?: boolean;
} {
  switch (level) {
    case 'trace':
    case 'debug':
      return { level: 'debug' };
    case 'info':
      return { level: 'info' };
    case 'warn':
      return { level: 'warn' };
    case 'silent':
      return { disabled: true };
    default:
      return { level: 'error' };
  }
}

const SENSITIVE_LOG_KEY =
  /pass(?:word|wd)?|secret|token|api[-_]?key|authorization|cookie|credential|session|otp|verifier|^key$|^code$/iu;

/**
 * Better Auth's log arguments, with every value under a sensitive key replaced at any depth. The application's logger
 * redacts only known top-level fields, and Better Auth passes its details as an array.
 */
export function redactLogDetails(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[TRUNCATED]';
  if (typeof value === 'string')
    return value.replace(/((?:Bearer|Basic)\s+)[^\s"',;]+/giu, '$1[REDACTED]');
  if (value instanceof Error)
    return {
      name: value.name,
      message: redactLogDetails(value.message, depth + 1),
    };
  if (Array.isArray(value))
    return value.map((item) => redactLogDetails(item, depth + 1));
  if (value && typeof value === 'object') {
    if (value instanceof Date) return value;
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value))
      result[key] = SENSITIVE_LOG_KEY.test(key)
        ? '[REDACTED]'
        : redactLogDetails(item, depth + 1);
    return result;
  }
  return value;
}
