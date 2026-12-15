/**
 * Links between organization pages that follow where the application mounted them (`client/routes.ts`). A link names
 * a page by key; it opens the entry the viewer is in, the business menu or System settings, and the other one when the
 * page is mounted only there. A page mounted nowhere, or one the viewer may not open, has no link, so a page never
 * shows one that fails. The path is relative to the application's base path, for `Link` or `navigate`.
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
  /** Query parameters to open the page with, such as `{ department: id }` for one department. */
  readonly search?: Readonly<Record<string, string>>;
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
  packageName: string = ORGANIZATION_NAMESPACE,
): AppClientRegisteredRoute | undefined {
  const byEntry: Record<Entry, string> = {
    settings: `${packageName}:${key}`,
    menu: `${packageName}:${organizationMenuRouteName(key)}`,
  };
  const current = organizationEntryOf(pathname);
  const other: Entry = current === 'settings' ? 'menu' : 'settings';
  return findPage(routes, byEntry[current]) ?? findPage(routes, byEntry[other]);
}

const NO_ROUTES: readonly AppClientRegisteredRoute[] = Object.freeze([]);

/**
 * The path of organization page `key` for a link from the current page, or `undefined` when the page is mounted in
 * neither entry or the viewer may not open it (also while that is being checked).
 */
export function useOrganizationPageLink(
  key: string,
  { packageName, search }: OrganizationPageLinkOptions = {},
): string | undefined {
  const routes =
    useContext(ClientApplicationContext)?.runtime.routes ?? NO_ROUTES;
  const { pathname } = useLocation();
  const route = useMemo(
    () => resolveOrganizationPageRoute(routes, key, pathname, packageName),
    [routes, key, pathname, packageName],
  );
  const authz = route?.authz;
  const open = useCan(
    authz === undefined || authz === 'skip' ? undefined : authz,
  ).can;
  const query = search ? new URLSearchParams(search).toString() : '';
  if (!route || (authz !== 'skip' && !open)) return undefined;
  return query ? `${route.path}?${query}` : route.path;
}
