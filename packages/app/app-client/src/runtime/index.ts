import {
  resolveLocalesContribution,
  resolveSupportedLocale,
  type I18nRuntime,
} from '@nocobase/i18n';

import type { ClientApplication } from '../application.js';
import type {
  AppClientConfig,
  AppClientConfigFactory,
  AppConfigFactory,
  AppClientConfigMap,
} from '../config.js';
import {
  createAppI18nRuntime,
  DEFAULT_LOCALE,
  readStoredLocale,
  type AppClientLocaleContribution,
} from '../i18n.js';
import {
  applyClientRouteComponentOverrides,
  defineClientPlugins,
  defineClientReactProviders,
  resolveAppClientContributions,
  resolveClientPluginConfigs,
  type AppClientContributionSource,
  type AppClientLocales,
  type AppClientPlugins,
  type AppClientReactProviderDefinition,
  type AppClientReactProviders,
  type AppClientRegisteredReactProvider,
  type AppClientRegisteredRoute,
  type AppClientRegisteredServiceProvider,
  type AppClientRouteComponentOverrideDefinition,
  type AppClientRouteContribution,
  type AppClientRoutes,
  type AppClientServiceProviders,
  type AppClientSourceExtension,
  type ClientServiceProviderConstructor,
} from '../plugins.js';
import {
  resolveLayoutExtensions,
  type AppClientRegisteredLayoutExtension,
} from '../layout-extensions.js';
import {
  applyHeaderActionOverrides,
  resolveHeaderActions,
  type AppClientHeaderActionOverride,
  type AppClientHeaderActions,
  type AppClientRegisteredHeaderAction,
} from '../header-actions.js';
import {
  applyUserMenuItemOverrides,
  resolveUserMenuItems,
  type AppClientRegisteredUserMenuItem,
  type AppClientUserMenuItemOverride,
  type AppClientUserMenuItems,
} from '../user-menu-items.js';
import {
  readAppClientPublicConfig,
  readAppClientRuntimeConfig,
} from './browser-config.js';

export {
  readAppClientPublicConfig,
  readAppClientRuntimeConfig,
  type AppClientRuntimeConfigPayload,
} from './browser-config.js';

export type AppRuntimeValidator = (
  app: ClientApplication,
) => void | Promise<void>;

export interface AppRuntimeDefinition {
  readonly packageName: string;
  readonly createAppConfig: AppClientConfigFactory;
  readonly defaultConfigs?: AppConfigFactory<AppClientConfigMap>;
  readonly serviceProviders?: AppClientServiceProviders;
  readonly reactProviders?: AppClientReactProviders;
  /** Mount system settings contributions under /settings. Defaults to true. */
  readonly systemSettingsRoutes?: boolean;
  /** Mount personal settings contributions under /me. Defaults to true. */
  readonly personalSettingsRoutes?: boolean;
  readonly routes?: AppClientRoutes;
  readonly locales?: AppClientLocales;
  readonly plugins: AppClientPlugins;
  /** Entries removed from the Client route tree by package-qualified ID, including descendants. Shared settings categories cannot be excluded. */
  readonly excludedRouteIds?: readonly string[];
  readonly routeComponentOverrides?: readonly AppClientRouteComponentOverrideDefinition[];
  /** The application's own header actions, beside its plugins' (`AppClientHeaderActionDefinition`). */
  readonly headerActions?: AppClientHeaderActions;
  /** Hides or replaces header actions by name, the application's own or its plugins' (`AppClientHeaderActionOverride`). */
  readonly headerActionOverrides?: readonly AppClientHeaderActionOverride[];
  /** The application's own user menu items, beside its plugins' (`AppClientUserMenuItemDefinition`). */
  readonly userMenuItems?: AppClientUserMenuItems;
  /** Hides or replaces user menu items by name (`AppClientUserMenuItemOverride`). */
  readonly userMenuItemOverrides?: readonly AppClientUserMenuItemOverride[];
  readonly sourceExtensions?: readonly AppClientSourceExtension[];
  readonly validate?: AppRuntimeValidator;
}

export interface ResolveAppRuntimeOptions {
  readonly rawConfig?: unknown;
  /** The server's published values; read from the page when neither this nor `rawConfig` is given. */
  readonly rawPublicConfig?: unknown;
  /**
   * The i18n runtime the application runs with, in place of the one built from the application's and the plugins'
   * locales. A test passes one whose translations are strict; production leaves it out.
   */
  readonly i18n?: I18nRuntime;
}

export interface AppRuntimeContext {
  /** All explicit Client registrations, including locales-only and provider-only plugins. Older hand-composed runtimes may omit this. */
  readonly registeredPlugins?: readonly { readonly packageName: string }[];
  app?: ClientApplication;
  readonly config: AppClientConfig;
  readonly i18n: I18nRuntime;
  readonly basename: string;
  readonly serviceProviders: readonly AppClientRegisteredServiceProvider[];
  readonly reactProviders: readonly AppClientRegisteredReactProvider[];
  readonly routes: readonly AppClientRegisteredRoute[];
  /** The header's actions in order, overrides applied. Older hand-composed runtimes may omit this. */
  readonly headerActions?: readonly AppClientRegisteredHeaderAction[];
  /** The account menu items in order, overrides applied. Older hand-composed runtimes may omit this. */
  readonly userMenuItems?: readonly AppClientRegisteredUserMenuItem[];
  /** The plugins' layout providers and asides, in registration order. Older hand-composed runtimes may omit this. */
  readonly layoutExtensions?: readonly AppClientRegisteredLayoutExtension[];
  readonly validate?: AppRuntimeValidator;
}

export type ResolvedAppRuntime = AppRuntimeContext;

export function defineAppRuntime(
  definition: AppRuntimeDefinition,
): AppRuntimeDefinition {
  return Object.freeze({
    ...definition,
    plugins: defineClientPlugins(definition.plugins.plugins),
    serviceProviders: freezeOptionalList(definition.serviceProviders),
    reactProviders: freezeOptionalList(definition.reactProviders),
    routes: freezeRouteDeclarations(definition.routes),
    excludedRouteIds:
      definition.excludedRouteIds &&
      Object.freeze([...definition.excludedRouteIds]),
    headerActions: freezeOptionalList(definition.headerActions),
    headerActionOverrides: definition.headerActionOverrides
      ? Object.freeze([...definition.headerActionOverrides])
      : undefined,
    userMenuItems: freezeOptionalList(definition.userMenuItems),
    userMenuItemOverrides: definition.userMenuItemOverrides
      ? Object.freeze([...definition.userMenuItemOverrides])
      : undefined,
    routeComponentOverrides: definition.routeComponentOverrides
      ? Object.freeze([...definition.routeComponentOverrides])
      : undefined,
    sourceExtensions: definition.sourceExtensions
      ? Object.freeze([...definition.sourceExtensions])
      : undefined,
  });
}

export async function resolveAppRuntime(
  definition: AppRuntimeDefinition,
  options: ResolveAppRuntimeOptions = {},
): Promise<ResolvedAppRuntime> {
  const config = await definition.createAppConfig({
    rawConfig:
      options.rawConfig === undefined
        ? readAppClientRuntimeConfig()
        : options.rawConfig,
    rawPublicConfig:
      options.rawPublicConfig ??
      (options.rawConfig === undefined ? readAppClientPublicConfig() : {}),
  });
  const applicationContribution = createApplicationContribution(definition);
  const pluginContributions = definition.plugins.plugins.map((plugin) => ({
    packageName: plugin.packageName,
    source: 'plugin' as const,
    routes: plugin.routes,
    reactProviders: plugin.reactProviders,
  }));
  const contributions = resolveAppClientContributions(
    [applicationContribution, ...pluginContributions],
    {
      excludedRouteIds: definition.excludedRouteIds,
      systemSettingsRoutes: definition.systemSettingsRoutes,
      personalSettingsRoutes: definition.personalSettingsRoutes,
    },
  );
  const i18n = options.i18n ?? (await createI18nRuntime(definition, config));
  const extensionOverrides = collectSourceExtensionRouteOverrides(
    definition.sourceExtensions ?? [],
  );

  const routes = applyClientRouteComponentOverrides(
    contributions.routes,
    [
      ...definition.plugins.routeComponentOverrides,
      ...(definition.routeComponentOverrides ?? []),
      ...extensionOverrides,
    ].filter(
      ({ routeId }) => !contributions.excludedRoutes?.has(routeId.trim()),
    ),
  );
  const routesById = new Map<string, AppClientRegisteredRoute>();
  const visitRoute = (route: AppClientRegisteredRoute): void => {
    routesById.set(route.id, route);
    route.children?.forEach(visitRoute);
  };
  routes.forEach(visitRoute);

  const headerActions = resolveHeaderActions([
    {
      packageName: definition.packageName,
      source: 'application',
      headerActions:
        resolveDeclaration(definition.headerActions, undefined) ?? [],
    },
    ...definition.plugins.plugins.map((plugin) => ({
      packageName: plugin.packageName,
      source: 'plugin' as const,
      headerActions: plugin.headerActions,
    })),
  ]);
  // A shortcut to a page must name a page that exists or one the application excluded on purpose.
  const assertShortcutTargets = (
    subject: string,
    entries: readonly { readonly name: string; readonly routeId?: string }[],
  ): void => {
    for (const { name, routeId } of entries) {
      if (routeId === undefined) continue;
      const route = routesById.get(routeId);
      const excluded = contributions.excludedRoutes?.get(routeId);
      if (route?.componentLoader || (!route && excluded === 'page')) continue;
      throw new Error(
        route || excluded === 'group'
          ? `${subject} "${name}" cannot target route group "${routeId}".`
          : `${subject} "${name}" references missing route "${routeId}".`,
      );
    }
  };
  assertShortcutTargets('Header action', headerActions);

  const userMenuItems = resolveUserMenuItems([
    {
      packageName: definition.packageName,
      source: 'application',
      userMenuItems:
        resolveDeclaration(definition.userMenuItems, undefined) ?? [],
    },
    ...definition.plugins.plugins.map((plugin) => ({
      packageName: plugin.packageName,
      source: 'plugin' as const,
      userMenuItems: plugin.userMenuItems,
    })),
  ]);
  assertShortcutTargets('User menu item', userMenuItems);
  // A route sidebar's primary action and footer items are shortcuts too, and each needs a label to show.
  for (const route of routesById.values()) {
    if (!route.sidebar) continue;
    const { primaryAction } = route.sidebar;
    const links = [
      ...(primaryAction && 'routeId' in primaryAction ? [primaryAction] : []),
      ...(route.sidebar.footerItems ?? []),
    ];
    assertShortcutTargets(
      `Route sidebar of "${route.id}" link`,
      links.map((link) => ({ name: link.routeId, routeId: link.routeId })),
    );
    for (const link of links) {
      const target = routesById.get(link.routeId);
      if (
        target &&
        link.title === undefined &&
        !target.navigation?.title &&
        !target.breadcrumb?.title
      )
        throw new Error(
          `Route sidebar of "${route.id}" link "${link.routeId}" needs a title: the target page declares neither navigation nor breadcrumb.`,
        );
    }
  }

  const runtime: AppRuntimeContext = {
    registeredPlugins: Object.freeze(
      definition.plugins.plugins.map(({ packageName }) =>
        Object.freeze({ packageName }),
      ),
    ),
    config,
    i18n,
    // The mount path the server published, so the router and every URL the client builds agree on one value.
    basename: config.get<string>('app.basePath') ?? '/',
    serviceProviders: Object.freeze([
      ...registerServiceProviders(
        definition.packageName,
        'application',
        resolveServiceProviders(definition.serviceProviders),
        {},
      ),
      ...definition.plugins.plugins.flatMap((plugin) =>
        registerServiceProviders(
          plugin.packageName,
          'plugin',
          plugin.serviceProviders,
          plugin.options,
        ),
      ),
    ]),
    reactProviders: contributions.reactProviders,
    routes,
    headerActions: Object.freeze(
      applyHeaderActionOverrides(
        headerActions,
        definition.headerActionOverrides ?? [],
      ).filter(
        ({ routeId }) => routeId === undefined || routesById.has(routeId),
      ),
    ),
    userMenuItems: Object.freeze(
      applyUserMenuItemOverrides(
        userMenuItems,
        definition.userMenuItemOverrides ?? [],
      ).filter(
        ({ routeId }) => routeId === undefined || routesById.has(routeId),
      ),
    ),
    layoutExtensions: resolveLayoutExtensions(
      definition.plugins.plugins.map((plugin) => ({
        packageName: plugin.packageName,
        source: 'plugin' as const,
        layoutExtensions: plugin.layoutExtensions,
      })),
    ),
    validate: definition.validate,
  };
  const pluginConfigs = resolveClientPluginConfigs(definition.plugins.plugins);
  if (pluginConfigs.size > 0) {
    runtime.config.mergeDefaults(
      Object.fromEntries(
        [...pluginConfigs.entries()].map(([section, factory]) => [
          section,
          factory(runtime),
        ]),
      ),
    );
  }
  if (definition.defaultConfigs) {
    runtime.config.mergeDefaults(definition.defaultConfigs(runtime));
  }
  return runtime;
}

function createApplicationContribution(definition: AppRuntimeDefinition): {
  readonly packageName: string;
  readonly source: 'application';
  readonly routes: readonly AppClientRouteContribution[];
  readonly reactProviders: readonly AppClientReactProviderDefinition[];
} {
  return {
    packageName: definition.packageName,
    source: 'application',
    routes: normalizeRoutes(resolveDeclaration(definition.routes, undefined)),
    reactProviders: defineClientReactProviders(
      resolveDeclaration(definition.reactProviders, undefined) ?? [],
    ),
  };
}

/** Loads the application's and the plugins' locales and builds the i18n runtime the application starts in. */
async function createI18nRuntime(
  definition: AppRuntimeDefinition,
  config: AppClientConfig,
): Promise<I18nRuntime> {
  const localeContributions = await collectLocaleContributions(definition);
  const applicationLocales = localeContributions
    .filter(({ source }) => source === 'application')
    .flatMap(({ locales }) =>
      Object.keys('default' in locales ? locales.default : locales),
    );
  // The server publishes the locale it starts in; a `client.i18n.defaultLocale` is the fallback for a page served
  // without it.
  const configuredLocale = config.public.has('i18n.defaultLocale')
    ? config.public.get('i18n.defaultLocale')
    : config.get<unknown>('i18n.defaultLocale');
  const defaultLocale =
    (typeof configuredLocale === 'string'
      ? resolveSupportedLocale(configuredLocale, [
          DEFAULT_LOCALE,
          ...applicationLocales,
        ])
      : undefined) ?? DEFAULT_LOCALE;
  const supportedLocales = [...applicationLocales, defaultLocale];
  const storedLocale = readStoredLocale();
  const initialLocale =
    (storedLocale === undefined
      ? undefined
      : resolveSupportedLocale(storedLocale, supportedLocales)) ??
    defaultLocale;
  return createAppI18nRuntime({
    contributions: localeContributions,
    defaultLocale,
    initialLocale,
  });
}

async function collectLocaleContributions(
  definition: AppRuntimeDefinition,
): Promise<readonly AppClientLocaleContribution[]> {
  const sources: {
    packageName: string;
    source: AppClientContributionSource;
    locales: AppClientLocales;
  }[] = [];
  if (definition.locales) {
    sources.push({
      packageName: definition.packageName,
      source: 'application',
      locales: definition.locales,
    });
  }
  for (const plugin of definition.plugins.plugins) {
    if (plugin.locales) {
      sources.push({
        packageName: plugin.packageName,
        source: 'plugin',
        locales: plugin.locales,
      });
    }
  }
  const contributions = await Promise.all(
    sources.map(async ({ packageName, source, locales }) => ({
      packageName,
      source,
      locales: await resolveLocalesContribution(locales),
    })),
  );
  return Object.freeze(contributions);
}

function registerServiceProviders(
  packageName: string,
  source: 'application' | 'plugin',
  Providers: readonly ClientServiceProviderConstructor[],
  options: unknown,
): readonly AppClientRegisteredServiceProvider[] {
  return Providers.map((Provider) =>
    Object.freeze({
      Provider,
      context: Object.freeze({ packageName, source, options }),
    }),
  );
}

function collectSourceExtensionRouteOverrides(
  extensions: readonly AppClientSourceExtension[],
): readonly AppClientRouteComponentOverrideDefinition[] {
  const names = new Set<string>();
  return extensions.flatMap((extension) => {
    const name = extension.name.trim();
    if (!name) {
      throw new Error(
        'A client source extension must define a non-empty name.',
      );
    }
    if (names.has(name)) {
      throw new Error(
        `Client source extension "${name}" is registered more than once.`,
      );
    }
    names.add(name);
    return extension.routeComponentOverrides ?? [];
  });
}

function resolveDeclaration<T>(
  declaration: T | ((options: void) => T) | undefined,
  options: void,
): T | undefined {
  return typeof declaration === 'function'
    ? (declaration as (value: void) => T)(options)
    : declaration;
}

function resolveServiceProviders(
  declaration: AppClientServiceProviders | undefined,
): readonly ClientServiceProviderConstructor[] {
  return (resolveDeclaration(declaration, undefined) ??
    []) as readonly ClientServiceProviderConstructor[];
}

function normalizeRoutes(
  routes:
    | AppClientRouteContribution
    | readonly AppClientRouteContribution[]
    | undefined,
): readonly AppClientRouteContribution[] {
  if (routes === undefined) {
    return Object.freeze([]);
  }
  return Object.freeze('parent' in routes ? [routes] : [...routes]);
}

function freezeOptionalList<T>(
  value: readonly T[] | ((options: void) => readonly T[]) | undefined,
): readonly T[] | ((options: void) => readonly T[]) | undefined {
  return isReadonlyArray(value) ? Object.freeze([...value]) : value;
}

function isReadonlyArray<T>(
  value: readonly T[] | ((options: void) => readonly T[]) | undefined,
): value is readonly T[] {
  return Array.isArray(value);
}

function freezeRouteDeclarations(
  value: AppClientRoutes | undefined,
): AppClientRoutes | undefined {
  if (value === undefined || typeof value === 'function') {
    return value;
  }
  return Object.freeze('parent' in value ? { ...value } : [...value]);
}
