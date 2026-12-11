import {
  configStoreRegistryToken,
  configStoreToken,
  resolveConfigStoreType,
  type AppConfigStoreSettings,
} from '../config/store-config.js';
import { ConfigStoreProvider } from '../config/store-provider.js';
import { configNodeStatusReaderToken } from '../config/sync.js';
import { enterRunningApplication } from '../backup/runtime-guard.js';
import type { ReleaseStorageLock } from '@nocobase/drive';
import { MailSenderFactoryProvider } from '../mailers/index.js';
import { ConfigNotifierProvider } from '../config/notifier-provider.js';
import type { AppRuntimeLogging } from '../logging/config.js';
import { loggingToken } from '../logging/token.js';
import { Hono, type ExecutionContext } from 'hono';
import type { AppConfigAccessor } from '../config/index.js';
import {
  AppConfigInvalidError,
  type ConfigIssue,
  type AppIdentityConfig,
} from '../config/index.js';

import type { AppPaths } from '../config/index.js';
import {
  apiErrorHandler,
  apiNotFoundHandler,
  type ApiConfig,
  type AppApiRouteContribution,
  type AppHttpMiddleware,
  installApiLimits,
  type AppRouteContribution,
  requestIdMiddleware,
  toApiError,
  RouterProvider,
  routerToken,
} from '../router/index.js';
import {
  assertNoDuplicateApiRoutes,
  type OwnedApiRouter,
} from '../router/duplicate-routes.js';
import {
  planApiRouteOverrides,
  type MountedApiRouter,
  type OverriddenApiRoute,
} from '../router/api-route-overrides.js';
import { createApiDocsRouter } from '../router/openapi/docs-routes.js';
import { createCliRouter } from '../router/cli/routes.js';
import { cliToken } from '../router/cli/service.js';
import type { ApiDocsDescription } from '../router/openapi/service.js';
import { apiDocsToken } from '../router/openapi/service.js';
import {
  isForwardedTo,
  type ApiForwardedRoutes,
} from '../router/openapi/document.js';
import {
  readAppPackage,
  type AppPackageIdentity,
} from '../support/app-package.js';
import { normalizeBasePath, resolveAppName } from '../support/index.js';
import {
  ServiceContainer,
  type ServiceProviderLifecycle,
  ServiceProviderRegistry,
  type ServiceResolver,
} from '@nocobase/service-provider';
import type { AppWebSocketHandler } from '@nocobase/app-websocket';
import { registerRealtimeWebSocketRoutes } from '../realtime/websocket.js';
import { createDefaultWebSocketHandler } from './websocket.js';
import { RealtimeProvider } from '../realtime/provider.js';
import {
  createAppDatabaseTaskContributions,
  type AppServerPluginSnapshot,
  type AppServerPluginLocales,
  type ResolvedAppServerPlugins,
} from '../plugins/index.js';
import type { AppDatabaseTaskContributions } from '../database/types.js';
import { resolveLocalesContribution } from '@nocobase/i18n';
import { i18nToken, registerAppLocales } from '../i18n/index.js';
import { sampleDataToken } from '../sample-data/token.js';

export {
  webSocketRegistryToken,
  type AppWebSocketRegistry,
} from './websocket.js';
export type { AppWebSocketHandler } from '@nocobase/app-websocket';
export type { OverriddenApiRoute } from '../router/api-route-overrides.js';

export type ApplicationFetchHandler = (
  request: Request,
  env?: unknown,
  executionContext?: ExecutionContext,
) => Response | Promise<Response>;

export type ApplicationWebSocketFactory = (
  container: ServiceResolver,
) => AppWebSocketHandler;

export type ApplicationConfig = AppConfigAccessor;

export interface ApplicationOptions<
  TConfig extends ApplicationConfig = ApplicationConfig,
> {
  readonly config: TConfig;
  readonly mode?: 'standalone' | 'embedded';
  /** The application's resolved NODE_ENV, not the hosting process's environment. */
  readonly nodeEnv?: string;
  readonly paths: AppPaths;
  readonly configurationFile?: string;
  readonly websocket?: ApplicationWebSocketFactory;
  readonly runtimeLogging?: AppRuntimeLogging;
  readonly managedConfig?: boolean;
  /** Where console log records go; see `AppScope.consoleLogStream`. */
  readonly consoleLogStream?: 'stdout' | 'stderr';
  readonly strictStartup?: boolean;
}

export type ApplicationServiceProviderConstructor<
  TConfig extends ApplicationConfig = ApplicationConfig,
  TArguments extends readonly unknown[] = [],
> = new (
  app: Application<TConfig>,
  ...args: TArguments
) => ServiceProviderLifecycle;

export interface ApplicationRuntimeContributions<
  TConfig extends ApplicationConfig = ApplicationConfig,
> {
  readonly plugins: ResolvedAppServerPlugins;
  readonly serviceProviders: readonly ApplicationServiceProviderConstructor<TConfig>[];
  readonly routes: readonly AppRouteContribution<Application<TConfig>>[];
  /** The application's API route overrides; see `addApiRouteOverride()`. */
  readonly apiRouteOverrides?: readonly AppApiRouteContribution<
    Application<TConfig>
  >[];
  readonly locales?: AppServerPluginLocales;
}

export interface AddRoutesOptions {
  /** Names the contribution, such as a plugin's package name, when start reports a duplicate API route. */
  readonly owner?: string;
}

/**
 * A composed NocoBase server application.
 *
 * The HTTP router is an application service, not the application itself.
 * Application owns its resolved config, paths, service container and provider lifecycle,
 * while fetch and websocket form its framework-neutral host boundary.
 */
export class Application<
  TConfig extends ApplicationConfig = ApplicationConfig,
> {
  public readonly strictStartup: boolean;
  public readonly runtimeLogging: AppRuntimeLogging | undefined;
  private readonly managedConfig: boolean;
  public readonly consoleLogStream: 'stdout' | 'stderr' | undefined;
  public readonly config: TConfig;
  public readonly mode: 'standalone' | 'embedded';
  public readonly nodeEnv: string | undefined;
  public readonly paths: AppPaths;
  public readonly configurationFile: string | undefined;
  public readonly container: ServiceContainer;
  public readonly fetch: ApplicationFetchHandler = async (
    request,
    env,
    executionContext,
  ) => {
    await this.start();
    return this.router.fetch(request, env, executionContext);
  };
  public readonly websocket: AppWebSocketHandler;

  private readonly providerRegistry: ServiceProviderRegistry =
    new ServiceProviderRegistry();
  private readonly usesDefaultWebSocket: boolean;
  private serviceProvidersRegistered = false;
  private routesRegistered = false;
  private apiRouterValue: Hono | undefined;
  private ownApiRoutersValue: readonly Hono[] = [];
  private readonly httpMiddleware: AppHttpMiddleware<Application<TConfig>>[] =
    [];
  private readonly apiMiddleware: AppHttpMiddleware<Application<TConfig>>[] =
    [];
  private readonly routes: {
    readonly contribution: AppRouteContribution<Application<TConfig>>;
    readonly owner: string | undefined;
    /** True for the application's own routes. */
    readonly own?: boolean;
  }[] = [];
  private readonly apiRouteOverrides: {
    readonly contribution: AppApiRouteContribution<Application<TConfig>>;
    readonly owner: string | undefined;
  }[] = [];
  private overriddenApiRoutesValue: readonly OverriddenApiRoute[] = [];
  private releaseStorage: ReleaseStorageLock | undefined;
  private startPromise: Promise<void> | undefined;
  private shutdownPromise: Promise<void> | undefined;
  private appPackageName: string | undefined;
  private registeredServerPluginsValue: readonly AppServerPluginSnapshot[] = [];
  /** Defaults match an application that registered no server plugins. */
  private databaseTaskContributionsValue: AppDatabaseTaskContributions = {
    appPackageName: 'app',
    migrations: [],
    seeds: [],
  };
  private readonly localeContributions: {
    packageName: string;
    locales: AppServerPluginLocales;
  }[] = [];
  private applicationLocales: AppServerPluginLocales | undefined;
  /** Plugins still declaring the removed `queue: { jobs }` contribution. */
  private readonly queueJobPlugins: string[] = [];

  public constructor(options: ApplicationOptions<TConfig>) {
    this.strictStartup = options.strictStartup ?? false;
    this.runtimeLogging = options.runtimeLogging;
    this.managedConfig = options.managedConfig ?? false;
    options.config.setRuntimeHooks?.({
      hostedLoggingLevel: Boolean(options.runtimeLogging?.level),
    });
    this.consoleLogStream = options.consoleLogStream;
    this.config = options.config;
    this.mode = options.mode ?? 'embedded';
    this.nodeEnv = options.nodeEnv;
    this.paths = options.paths;
    this.configurationFile = options.configurationFile;
    this.container = new ServiceContainer();
    const websocketFactory = options.websocket;
    this.usesDefaultWebSocket = websocketFactory === undefined;
    let customHandler: AppWebSocketHandler | undefined;
    const dispatch: AppWebSocketHandler = websocketFactory
      ? (request, env) => {
          customHandler ??= websocketFactory(this.container);
          return customHandler(request, env);
        }
      : createDefaultWebSocketHandler(this.container);
    this.websocket = async (request, env) => {
      await this.start();
      return dispatch(request, env);
    };
    this.addServiceProvider(MailSenderFactoryProvider);
    this.addServiceProvider(ConfigStoreProvider);
    this.addServiceProvider(ConfigNotifierProvider);
    this.addServiceProvider(RouterProvider);
    if (this.usesDefaultWebSocket) {
      this.addServiceProvider(RealtimeProvider);
    }
  }

  public get appName(): string {
    return resolveAppName(this.config.get<AppIdentityConfig>('app')!.name);
  }

  public get publicBasePath(): string {
    return normalizeBasePath(
      this.config.get<AppIdentityConfig>('app')!.publicBasePath,
    );
  }

  public get router(): Hono {
    return this.container.resolve(routerToken);
  }

  /**
   * The router every `/api` contribution is mounted into, once the application has started and registered its routes.
   * The API document is generated from it, and `inspectApiRoutes(app)` reads it.
   */
  public get apiRouter(): Hono | undefined {
    return this.apiRouterValue;
  }

  /** Routers contributed by the application's runtime definition, available once it has started. */
  public get ownApiRouters(): readonly Hono[] {
    return this.ownApiRoutersValue;
  }

  /**
   * The routes behind runtime dispatchers that plugins registered with the API documentation service, inspected by
   * `inspectApiRoutes(app)` and documented along with `apiRouter`'s own. Empty when the application has no API
   * documentation service.
   */
  public get forwardedApiRoutes(): ApiForwardedRoutes {
    return this.container.has(apiDocsToken)
      ? this.container.resolve(apiDocsToken).forwardedApiRoutes
      : { routers: [], undeclared: [] };
  }

  /**
   * The endpoints the application's API route overrides took over, each with the override's path below the API prefix,
   * what registered it and what provides the route it took over. Empty until the application has started.
   */
  public get overriddenApiRoutes(): readonly OverriddenApiRoute[] {
    return this.overriddenApiRoutesValue;
  }

  public addServiceProvider<TArguments extends readonly unknown[]>(
    Provider: ApplicationServiceProviderConstructor<TConfig, TArguments>,
    ...args: TArguments
  ): void {
    this.providerRegistry.add(new Provider(this, ...args));
  }

  public addServiceProviders(
    Providers: readonly ApplicationServiceProviderConstructor<TConfig>[],
  ): void {
    for (const Provider of Providers) {
      this.addServiceProvider(Provider);
    }
  }

  public get databaseTaskContributions(): AppDatabaseTaskContributions {
    return this.databaseTaskContributionsValue;
  }

  /** Static registration facts only: reading this never constructs Providers or executes Route factories. */
  public get registeredServerPlugins(): readonly AppServerPluginSnapshot[] {
    return this.registeredServerPluginsValue;
  }

  public addServerPlugins(serverPlugins: ResolvedAppServerPlugins): void {
    this.appPackageName = serverPlugins.appPackageName;
    this.databaseTaskContributionsValue =
      createAppDatabaseTaskContributions(serverPlugins);
    this.registeredServerPluginsValue = Object.freeze([
      ...this.registeredServerPluginsValue,
      ...serverPlugins.plugins.map(({ definition, metadata }, index) =>
        Object.freeze({
          order: this.registeredServerPluginsValue.length + index + 1,
          packageName: metadata.packageName,
          version: metadata.version,
          rootDir: metadata.rootDir,
          baseDir: metadata.baseDir,
          contributions: Object.freeze({
            serviceProviders: definition.serviceProviders.length,
            routes: definition.routes.length,
            locales: Boolean(definition.locales),
            migrations: Boolean(definition.database?.migrations),
            seeds: Boolean(definition.database?.seeds),
            jobLocations: definition.queue?.jobs?.length ?? 0,
          }),
        }),
      ),
    ]);
    for (const plugin of serverPlugins.plugins) {
      for (const Provider of plugin.definition.serviceProviders) {
        this.addServiceProvider(Provider);
      }
      for (const routes of plugin.definition.routes) {
        this.assertRoutesMutable();
        this.routes.push({
          contribution: routes,
          owner: plugin.definition.packageName,
        });
      }
      if (plugin.definition.queue) {
        this.queueJobPlugins.push(plugin.definition.packageName);
      }
      if (plugin.definition.locales) {
        this.localeContributions.push({
          packageName: plugin.definition.packageName,
          locales: plugin.definition.locales,
        });
      }
    }
  }

  public addRuntimeContributions(
    runtime: ApplicationRuntimeContributions<TConfig>,
  ): void {
    this.addServerPlugins(runtime.plugins);
    if (runtime.locales) {
      this.addApplicationLocales(runtime.locales);
    }
    this.addServiceProviders(runtime.serviceProviders);
    const owner = this.appPackageName ?? 'the application';
    for (const routes of runtime.routes) {
      this.assertRoutesMutable();
      this.routes.push({ contribution: routes, owner, own: true });
    }
    for (const overrides of runtime.apiRouteOverrides ?? []) {
      this.addApiRouteOverride(overrides, { owner });
    }
  }

  public addApplicationLocales(locales: AppServerPluginLocales): void {
    this.applicationLocales = locales;
  }

  /**
   * Adds a route contribution. `owner` names what contributed it, such as a plugin's package name, in the error that a
   * duplicate API route raises at start; contributions added without one are named by their position.
   */
  public addRoutes(
    routes: AppRouteContribution<Application<TConfig>>,
    options: AddRoutesOptions = {},
  ): void {
    this.assertRoutesMutable();
    this.routes.push({ contribution: routes, owner: options.owner });
  }

  /**
   * Adds an API route override: a contribution whose router registers one or more endpoints, each taking over the route
   * a plugin or the framework registers with the same method and path (parameter names aside), in place, so the order
   * routes are matched in does not change. Under a catch-all route such as `/auth/*` an override takes a single path.
   * Its router registers nothing but its endpoints, with their middleware inline on each route.
   *
   * Start fails when the override registers anything else, when one of its endpoints overrides nothing (as after a
   * plugin upgrade renamed or removed the route), when it targets one of the application's own routes, and when two
   * overrides take over the same endpoint. `overriddenApiRoutes` lists what was taken over. An application lists its
   * overrides under `apiRouteOverrides` in its runtime definition rather than calling this directly.
   */
  public addApiRouteOverride(
    routes: AppApiRouteContribution<Application<TConfig>>,
    options: AddRoutesOptions = {},
  ): void {
    this.assertRoutesMutable();
    if ((routes.scope as string) !== 'api') {
      throw new Error(
        'An API route override must be an API route contribution, defined with defineApiRoutes().',
      );
    }
    this.apiRouteOverrides.push({ contribution: routes, owner: options.owner });
  }

  public addHttpMiddleware(
    middleware: AppHttpMiddleware<Application<TConfig>>,
  ): void {
    this.assertRoutesMutable();
    this.httpMiddleware.push(middleware);
  }

  /** Registers middleware after request ID assignment and before API limits and route handlers. */
  public addApiMiddleware(
    middleware: AppHttpMiddleware<Application<TConfig>>,
  ): void {
    this.assertRoutesMutable();
    this.apiMiddleware.push(middleware);
  }

  public registerProviders(): void {
    if (this.serviceProvidersRegistered) {
      return;
    }
    this.providerRegistry.registerAll();
    this.serviceProvidersRegistered = true;
    if (this.usesDefaultWebSocket && this.container.has(routerToken)) {
      registerRealtimeWebSocketRoutes(this.router);
    }
  }

  public start(): Promise<void> {
    this.startPromise ??= this.startServiceProviders();
    return this.startPromise;
  }

  public shutdown(): Promise<void> {
    this.shutdownPromise ??= this.shutdownProviders();
    return this.shutdownPromise;
  }

  private async shutdownProviders(): Promise<void> {
    await this.startPromise?.catch(() => undefined);
    try {
      await this.providerRegistry.shutdown();
    } finally {
      this.releaseStorage?.();
      this.releaseStorage = undefined;
    }
  }

  private async startServiceProviders(): Promise<void> {
    const configIssues = await this.validateConfig();
    if (this.config.get('drive') || this.config.get('database')) {
      this.releaseStorage = await enterRunningApplication(this.paths);
    }
    this.registerProviders();
    await this.registerLocales();
    await this.providerRegistry.bootAll(
      this.config.attachStore
        ? {
            first: '@nocobase/app-server/database',
            afterFirst: () => this.attachConfigStore(),
          }
        : undefined,
    );
    this.reportConfigWarnings(configIssues);
    this.reportQueueJobPlugins();
    await this.registerRoutes();
    await this.providerRegistry.startAll();
    await this.providerRegistry.readyAll();
    this.reportConfigWarnings(this.config.subscriptionIssues?.() ?? []);
    await this.buildSampleData();
  }

  /** Attach the store after database startup, or to an already migrated database in a read-only command. */
  public async attachConfigStore(options?: {
    readonly previewRestart?: boolean;
    /** Attach an invalid configuration too, reporting its errors in status, for commands that repair it. */
    readonly allowInvalid?: boolean;
  }): Promise<void> {
    if (!this.config.attachStore) return;
    const type = resolveConfigStoreType(this.config);
    const registry = this.container.has(configStoreRegistryToken)
      ? this.container.resolve(configStoreRegistryToken)
      : undefined;
    let store = undefined;
    if (type !== 'none') {
      if (this.container.has(configStoreToken)) {
        store = this.container.resolve(configStoreToken);
      } else if (registry?.has(type)) {
        const context = {
          config: this.config,
          paths: this.paths,
          managedConfig: this.managedConfig,
          settings: this.config.get<AppConfigStoreSettings>('config') ?? {},
        };
        store = registry.create(type, context);
        this.container.instance(configStoreToken, store);
        if (!this.container.has(configNodeStatusReaderToken)) {
          const reader = registry.createNodeStatusReader(type, context);
          if (reader) {
            this.container.instance(configNodeStatusReaderToken, reader);
          }
        }
      }
    }
    await this.config.attachStore(store, {
      ...options,
      availableStores: registry?.list(),
    });
  }

  /**
   * Builds the sample data services registered, once every provider is ready, so that a sample may go through any
   * plugin's services. A failed sample is logged and remains eligible for a later run.
   */
  private async buildSampleData(): Promise<void> {
    if (!this.container.has(sampleDataToken)) return;
    const result = await this.container.resolve(sampleDataToken).run();
    if (result.executed.length === 0 && result.failed.length === 0) return;
    const logger = this.container.has(loggingToken)
      ? this.container.resolve(loggingToken).getLogger('app')
      : undefined;
    for (const name of result.executed) {
      if (logger) logger.info({ sample: name }, 'Sample data built');
    }
    for (const { name, error } of result.failed) {
      const message = `Sample data "${name}" could not be built; run "nocobase db sample" to try again.`;
      if (logger) logger.error({ err: error, sample: name }, message);
      else console.error(message, error);
    }
  }

  /** Warns once per plugin whose `queue: { jobs }` contribution is no longer loaded. */
  private reportQueueJobPlugins(): void {
    const logger = this.container.has(loggingToken)
      ? this.container.resolve(loggingToken).getLogger('plugins')
      : undefined;
    for (const packageName of this.queueJobPlugins) {
      const message = `Plugin ${packageName} declares queue.jobs, which is deprecated and ignored: Job modules are no longer discovered. Register queue handlers from a service provider's boot() through queueServiceToken, or move the work to @nocobase/jobs.`;
      if (logger) logger.warn({ packageName }, message);
      else console.warn(message);
    }
  }

  /**
   * Refuses to start on a configuration that breaks a rule its sections declare. It runs here rather than when the
   * runtime is resolved, so commands that only read the configuration, such as `config init` and `config check`, still
   * load it and can report what is wrong.
   */
  private async validateConfig(): Promise<readonly ConfigIssue[]> {
    // With a store, only settings the store cannot change are checked here. Attaching the store after the database
    // starts validates the complete configuration, stored values included, and reports its warnings.
    const issues =
      (await this.config.validate?.({
        storeIndependent: 'attachStore' in this.config,
      })) ?? [];
    if (issues.some((issue) => issue.level === 'error')) {
      throw new AppConfigInvalidError(issues);
    }
    return issues;
  }

  private reportConfigWarnings(issues: readonly ConfigIssue[]): void {
    if (issues.length === 0) return;
    const logger = this.container.has(loggingToken)
      ? this.container.resolve(loggingToken).getLogger('config')
      : undefined;
    for (const issue of issues) {
      if (issue.level !== 'warning') continue;
      const message = `${issue.path} ${issue.message}`;
      if (logger) logger.warn(message);
      else console.warn(message);
    }
  }

  /**
   * Registers each plugin's locale loaders against its package name and brings the runtime up.
   *
   * Only the default language is read here; another one is imported the first time a request asks for it.
   */
  private async registerLocales(): Promise<void> {
    if (!this.container.has(i18nToken)) {
      return;
    }

    const runtime = this.container.resolve(i18nToken);
    const sources = [
      ...(this.applicationLocales
        ? [
            {
              packageName: this.appPackageName ?? '',
              locales: this.applicationLocales,
            },
          ]
        : []),
      ...this.localeContributions,
    ];
    const contributions = await Promise.all(
      sources.map(async (contribution) => ({
        packageName: contribution.packageName,
        locales: await resolveLocalesContribution(contribution.locales),
      })),
    );
    await registerAppLocales(runtime, this.appPackageName ?? '', contributions);
  }

  private async registerRoutes(): Promise<void> {
    if (this.routesRegistered) {
      return;
    }

    for (const middleware of this.httpMiddleware) {
      await middleware.register(this.router, this);
    }
    // Every API contribution mounts into one router so `/api` answers errors and unknown paths in the standard error
    // body. It mounts before the root contributions, whose catch-alls (the SPA's `/*`) would otherwise answer an
    // unknown API path with a page.
    const api = new Hono();
    api.use('*', requestIdMiddleware());
    const apiConfig = this.config.get<ApiConfig>('api');
    for (const middleware of this.apiMiddleware) {
      await middleware.register(api, this);
    }
    // The `api` section's global limits, each installed only when configured.
    installApiLimits(api, apiConfig);
    // The last resort: anything no router recognized is an unexpected failure, answered with an opaque 500.
    api.onError((error, context) =>
      apiErrorHandler(toApiError(error), context),
    );
    const apiRouters: MountedApiRouter[] = [];
    const roots: Hono[] = [];
    for (const [index, { contribution, owner, own }] of this.routes.entries()) {
      const router = await contribution.createRouter(this);
      if (contribution.scope === 'api') {
        apiRouters.push({
          owner: owner ?? `route contribution #${index + 1}`,
          router,
          own,
        });
      } else roots.push(router);
    }
    const overrideRouters: OwnedApiRouter[] = [];
    for (const [
      index,
      { contribution, owner },
    ] of this.apiRouteOverrides.entries()) {
      const name = `API route override #${index + 1} of ${this.apiRouteOverrides.length}${owner ? ` from ${owner}` : ''}`;
      let router: Hono;
      try {
        router = await contribution.createRouter(this);
      } catch (error) {
        // The factory runs before the override is matched against any route, so nothing else would name it.
        throw new Error(
          `${name} could not build its router: ${error instanceof Error ? error.message : String(error)} This most likely means the plugin whose route it overrides is not registered in this application. An application started with a reduced plugin list must also leave that plugin's overrides out of apiRouteOverrides.`,
          { cause: error },
        );
      }
      overrideRouters.push({
        owner: owner ?? `API route override #${index + 1}`,
        router,
      });
    }
    // The API documentation, mounted with the contributions so a plugin route under `/swagger` fails start as a
    // duplicate rather than shadowing it.
    const apiDocs = this.container.has(apiDocsToken)
      ? this.container.resolve(apiDocsToken)
      : undefined;
    if (apiDocs) {
      apiRouters.push({
        owner: '@nocobase/app-server',
        router: createApiDocsRouter(apiDocs),
      });
      if (this.container.has(cliToken))
        apiRouters.push({
          owner: '@nocobase/app-server',
          router: createCliRouter(this.container.resolve(cliToken), apiDocs),
        });
    }
    // Routers a runtime dispatcher forwards to are checked with the rest, at the paths they answer below `/api`. Only
    // those registered by now, during boot, are seen; they are checked here and never mounted.
    const forwardedRouters: OwnedApiRouter[] = (
      apiDocs?.forwardedApiRoutes.routers ?? []
    ).map((registration) => ({
      owner: registration.owner,
      router: registration.router,
      mount: registration.prefix.slice('/api'.length),
      // A route outside the forwarded path is never reached, so it cannot shadow anything.
      includes: (path: string) => isForwardedTo(registration, `/api${path}`),
    }));
    // Hono lets the first matching route win without a word, so a second contribution answering the same method and
    // path would be dead code nobody notices. Checked before anything mounts, so a failed start leaves no half-built
    // router behind.
    assertNoDuplicateApiRoutes([...apiRouters, ...forwardedRouters]);
    // Overrides are mounted in place of the routes they take over, so the documentation, the CLI manifest and route
    // inspection, all read from the mounted router, describe the override. Resolved before anything mounts.
    const overrides = planApiRouteOverrides({
      routers: apiRouters,
      forwarded: forwardedRouters,
      overrides: overrideRouters,
    });
    overrides.mount(api);
    this.overriddenApiRoutesValue = Object.freeze(
      overrides.overridden.map((route) => Object.freeze({ ...route })),
    );
    api.all('*', apiNotFoundHandler);
    this.router.route('/api', api);
    for (const router of roots) this.router.route('/', router);
    this.apiRouterValue = api;
    this.ownApiRoutersValue = Object.freeze(
      apiRouters.filter(({ own }) => own).map(({ router }) => router),
    );
    apiDocs?.attach({
      api,
      describe: () => this.describeApiDocument(),
      onWarning: (message) => {
        if (this.container.has(loggingToken)) {
          this.container
            .resolve(loggingToken)
            .getLogger('api-docs')
            .warn(message);
        } else console.warn(message);
      },
    });
    this.routesRegistered = true;
  }

  /**
   * The document's title and version, from the application's `package.json` or else its name, and its server: the
   * public base path the API is served under.
   */
  private async describeApiDocument(): Promise<ApiDocsDescription> {
    let manifest: AppPackageIdentity = {};
    try {
      manifest = await readAppPackage(this.paths.rootDir);
    } catch {
      // An application assembled without a manifest, such as one in a test, is named by its configuration.
    }
    const text = (value: unknown): string | undefined =>
      typeof value === 'string' && value ? value : undefined;
    const identity = this.config.get<AppIdentityConfig>('app');
    return {
      info: {
        title:
          text(manifest.displayName) ??
          text(manifest.name) ??
          this.appPackageName ??
          (identity ? this.appName : 'NocoBase application'),
        version: text(manifest.version) ?? '0.0.0',
      },
      servers: [{ url: (identity && this.publicBasePath) || '/' }],
    };
  }

  private assertRoutesMutable(): void {
    if (this.startPromise || this.routesRegistered) {
      throw new Error('Routes cannot be added after the application starts.');
    }
  }
}
