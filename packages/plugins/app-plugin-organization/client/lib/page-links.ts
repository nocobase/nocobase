/**
 * Links between organization pages that follow where the application mounted them (`client/routes.ts`). A link names
 * a page by key; it opens the entry the viewer is in, the business menu or System settings, and the other one when the
 * page is mounted only there. A page mounted nowhere, or one the viewer may not open, has no link, so a page never
 * shows one that fails. System settings pages count as mounted only while the application mounts System settings
 * (`client.systemSettings.enabled` is not `false`); hiding its entry (`entry: 'none'`) keeps them reachable. A link to
 * a route with path parameters, such as a child route `:planId`, fills them from `params` and is left out while one is
 * missing. The path is relative to the application's base path, for `Link` or `navigate`.
 */
import { ClientApplicationContext } from '@nocobase/app-client';
import {
  SYSTEM_SETTINGS_ROUTE_PATH,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useContext, useMemo } from 'react';
import { useLocation } from 'react-router';

import { ORGANIZATION_NAMESPACE } from '../../shared/access.js';
import { organizationMenuRouteName } from '../routes.js';

export interface OrganizationPageLinkOptions {
  /** The package that declared the page; this plugin by default. An extension names its own package. */
  readonly packageName?: string;
  /** Values of the route's path parameters, such as `{ planId: id }` for `/plans/:planId`. */
  readonly params?: Readonly<Record<string, string | undefined>>;
  /** Query parameters to open the page with, such as `{ department: id }` for one department. */
  readonly search?: Readonly<Record<string, string>>;
}

export interface ResolveOrganizationPageRouteOptions {
  /** The package that declared the page; this plugin by default. */
  readonly packageName?: string;
  /** `false` when the application mounts no System settings page (`client.systemSettings.enabled: false`). */
  readonly systemSettings?: boolean;
}

type Entry = 'settings' | 'menu';

function findPage(
  routes: readonly AppClientRegisteredRoute[],
  id: string,
): AppClientRegisteredRoute | undefined {
  for (const route of routes) {
    if (route.id === id && route.componentLoader) return route;
    const found = route.children && findPage(route.children, id);
    if (found) return found;
  }
  return undefined;
}

/** Which entry a path is in: System settings, or anywhere else in the application. */
export function organizationEntryOf(pathname: string): Entry {
  return pathname === SYSTEM_SETTINGS_ROUTE_PATH ||
    pathname.startsWith(`${SYSTEM_SETTINGS_ROUTE_PATH}/`)
    ? 'settings'
    : 'menu';
}

/**
 * The registered route a link to page `key` opens from `pathname`: the one in the same entry when that is mounted,
 * otherwise the one in the other entry, otherwise none.
 */
export function resolveOrganizationPageRoute(
  routes: readonly AppClientRegisteredRoute[],
  key: string,
  pathname: string,
  {
    packageName = ORGANIZATION_NAMESPACE,
    systemSettings = true,
  }: ResolveOrganizationPageRouteOptions = {},
): AppClientRegisteredRoute | undefined {
  const byEntry: Record<Entry, string | undefined> = {
    settings: systemSettings ? `${packageName}:${key}` : undefined,
    menu: `${packageName}:${organizationMenuRouteName(key)}`,
  };
  const current = organizationEntryOf(pathname);
  const other: Entry = current === 'settings' ? 'menu' : 'settings';
  const find = (entry: Entry) => {
    const id = byEntry[entry];
    return id === undefined ? undefined : findPage(routes, id);
  };
  return find(current) ?? find(other);
}

/**
 * `path` with its parameters filled from `params`, each encoded as one segment, or `undefined` when a required one is
 * missing, empty, `.` or `..`, so a placeholder such as `:planId` never ends up in a link. An optional parameter (`:tab?`) that
 * is missing is dropped with its segment.
 */
export function fillOrganizationPagePath(
  path: string,
  params: Readonly<Record<string, string | undefined>> = {},
): string | undefined {
  const segments: string[] = [];
  for (const segment of path.split('/')) {
    const match = /^:([\w-]+)(\?)?$/.exec(segment);
    const name = segment === '*' ? '*' : match?.[1];
    if (name === undefined) {
      segments.push(segment);
      continue;
    }
    const value = params[name];
    // `.` and `..` would be resolved away by the router, so they cannot name a record.
    if (
      value === undefined ||
      value === '' ||
      value === '.' ||
      value === '..'
    ) {
      if (match?.[2]) continue;
      return undefined;
    }
    if (name !== '*') {
      segments.push(encodeURIComponent(value));
      continue;
    }
    const parts = value.split('/');
    if (parts.some((part) => part === '.' || part === '..')) return undefined;
    segments.push(parts.map(encodeURIComponent).join('/'));
  }
  return segments.join('/') || '/';
}

const NO_ROUTES: readonly AppClientRegisteredRoute[] = Object.freeze([]);

/**
 * The path of organization page `key` for a link from the current page, or `undefined` when the page is mounted in
 * neither entry or the viewer may not open it (also while that is being checked).
 */
export function useOrganizationPageLink(
  key: string,
  { packageName, params, search }: OrganizationPageLinkOptions = {},
): string | undefined {
  const application = useContext(ClientApplicationContext);
  const routes = application?.runtime.routes ?? NO_ROUTES;
  const systemSettings =
    application?.config.get<unknown>('systemSettings.enabled') !== false;
  const { pathname } = useLocation();
  const route = useMemo(
    () =>
      resolveOrganizationPageRoute(routes, key, pathname, {
        packageName,
        systemSettings,
      }),
    [routes, key, pathname, packageName, systemSettings],
  );
  const authz = route?.authz;
  const open = useCan(
    authz === undefined || authz === 'skip' ? undefined : authz,
  ).can;
  if (!route || (authz !== 'skip' && !open)) return undefined;
  const path = fillOrganizationPagePath(route.path, params);
  if (path === undefined) return undefined;
  const query = search ? new URLSearchParams(search).toString() : '';
  return query ? `${path}?${query}` : path;
}
