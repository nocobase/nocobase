import type { AppProductEdition, PublicAppConfig } from '@nocobase/app-client';
import {
  pageAccess,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRoutePageDefinition,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';
import { readAppClientPublicConfig } from '@nocobase/app-client/runtime';
import { BadgeCheck, Blocks } from 'lucide-react';

/** Where the plugins page is mounted, below the System settings path. */
export const PLUGINS_PATH = '/plugins';

/** Where the edition and support page is mounted for Community applications, below the System settings path. */
export const EDITION_PATH = '/edition';

/**
 * System settings › System › Plugins. Its route id is `@nocobase/app-plugin-foundation:plugins`, so an application
 * replaces the whole page with an entry in its `routeComponentOverrides` list,
 * `{ routeId: '@nocobase/app-plugin-foundation:plugins', componentLoader: () => import('./pages/plugins.js') }`.
 */
export const pluginsRoute: AppClientRoutePageDefinition = {
  name: 'plugins',
  path: PLUGINS_PATH,
  auth: 'required',
  authz: pageAccess('settings.plugins'),
  navigation: {
    title: 'nav.plugins',
    description: 'nav.pluginsDescription',
    icon: Blocks,
    order: 100,
  },
  breadcrumb: { title: 'nav.plugins' },
  componentLoader: () => import('./pages/plugins-page.js'),
};

/**
 * System settings › System › Edition and support, which only Community (`ce`) applications register. Its route id is
 * `@nocobase/app-plugin-foundation:edition`.
 */
export const editionRoute: AppClientRoutePageDefinition = {
  name: 'edition',
  path: EDITION_PATH,
  auth: 'required',
  authz: pageAccess('settings.edition'),
  navigation: {
    title: 'nav.edition',
    description: 'nav.editionDescription',
    icon: BadgeCheck,
    order: 900,
  },
  breadcrumb: { title: 'nav.edition' },
  componentLoader: () => import('./pages/edition-page.js'),
};

/** Earlier versions' pages, the overview and the capability guide with its details, which now open the plugins page. */
const LEGACY_PATHS = [
  ['legacyFoundation', '/foundation'],
  ['legacyCapabilities', '/capabilities'],
  ['legacyCapabilityDetail', '/capabilities/:entryId'],
] as const;

function legacyRedirect([
  name,
  path,
]: (typeof LEGACY_PATHS)[number]): AppClientRoutePageDefinition {
  return {
    name,
    path,
    auth: 'required',
    authz: 'skip',
    componentLoader: () => import('./pages/legacy-plugins-redirect.js'),
  };
}

function readPublishedAppEdition(): AppProductEdition | undefined {
  const config = readAppClientPublicConfig() as Partial<PublicAppConfig> | null;
  const edition = config?.app?.edition;
  return edition === 'ce' || edition === 'pro' || edition === 'ee'
    ? edition
    : undefined;
}

/**
 * Foundation's System settings routes for the application's product edition. When `edition` is omitted, it is read
 * from `public.app.edition` published by the server; only Community (`ce`) registers Edition and support.
 */
export function createFoundationRoutes(options?: {
  readonly edition?: AppProductEdition;
}): AppClientSystemSettingsRoutesContribution {
  const edition = options?.edition ?? readPublishedAppEdition();
  return defineSystemSettingsRoutes(
    [
      pluginsRoute,
      ...(edition === 'ce' ? [editionRoute] : []),
      ...LEGACY_PATHS.map(legacyRedirect),
    ].map((route) => ({
      ...route,
      parent: SYSTEM_SETTINGS_CATEGORIES.system,
    })),
  );
}

const routes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes(
    [pluginsRoute, ...LEGACY_PATHS.map(legacyRedirect)].map((route) => ({
      ...route,
      parent: SYSTEM_SETTINGS_CATEGORIES.system,
    })),
  );

export default routes;
