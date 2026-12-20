import { matchPath, matchRoutes, type RouteObject } from 'react-router';

import type { AppClientRegisteredRoute } from '../plugins.js';

const EMPTY_ROUTES: readonly AppClientRegisteredRoute[] = [];

/** Permission-filtered navigation entry used to compose and render application and settings menus. */
export interface RouteNavigationItem {
  /** Begin a separate sidebar group before this entry. */
  readonly startGroup?: boolean;
  /** Route keys represented by a single sidebar entry whose content uses tabs. */
  readonly activeRouteKeys?: readonly string[];
  /** Original `kind: 'module'` group route when `route` points to its first readable tab page. */
  readonly moduleRoute?: AppClientRegisteredRoute;
  readonly section?: boolean;
  readonly route: AppClientRegisteredRoute;
  readonly children: readonly RouteNavigationItem[];
}

/** A matched registered route from `matchRouteTree`. */
export interface MatchedAppClientRoute {
  readonly params: Readonly<Record<string, string | undefined>>;
  readonly pathname: string;
  readonly pathnameBase: string;
  readonly route: AppClientRegisteredRoute;
}

/** Stable composite key identifying a registered route instance across packages and paths. */
export function routeKey(route: AppClientRegisteredRoute): string {
  return `${route.packageName}:${route.path}:${route.id}`;
}

/**
 * A registered route's path relative to its parent's, as the router nests it. Registered paths are absolute; a page at
 * its parent's own path (a group's home page) nests with an empty path, so it renders at that address. A group whose
 * address is its parent's (one declared without a path of its own) has no path at all: it is a layout route that only
 * matches through its children, so it never takes its parent's address away from the parent page.
 */
export function relativeRoutePath(
  route: AppClientRegisteredRoute,
  parentPath: string,
): string | undefined {
  if (!parentPath)
    return !route.componentLoader && route.path === '/'
      ? undefined
      : route.path;
  if (
    route.path === parentPath ||
    parentPath.startsWith(`${route.path.replace(/\/$/, '')}/`)
  )
    return route.componentLoader ? '' : undefined;
  return route.path.slice(parentPath === '/' ? 1 : parentPath.length + 1);
}

/** The path a route's children are relative to. */
export function childRouteParentPath(
  route: AppClientRegisteredRoute,
  parentPath: string,
): string {
  return parentPath.startsWith(`${route.path.replace(/\/$/, '')}/`)
    ? parentPath
    : route.path;
}

/** Matches `pathname` against a tree of registered client routes. */
export function matchRouteTree(
  routes: readonly AppClientRegisteredRoute[],
  pathname: string,
): MatchedAppClientRoute[] | undefined {
  const toMatch = (
    nodes: readonly AppClientRegisteredRoute[],
    parentPath = '',
  ): RouteObject[] =>
    nodes.map((route) => ({
      path: relativeRoutePath(route, parentPath),
      handle: route,
      children: toMatch(
        route.children ?? EMPTY_ROUTES,
        childRouteParentPath(route, parentPath),
      ),
    }));
  return matchRoutes(toMatch(routes), pathname)?.map((match) => ({
    params: match.params,
    pathname: match.pathname,
    pathnameBase: match.pathnameBase,
    route: match.route.handle as AppClientRegisteredRoute,
  }));
}

/**
 * Selects the route key of the active entry in `items` for `pathname` against `routes`. Checks explicit
 * `activeRouteKeys` (such as tabbed settings modules) first, then falls back to the nearest navigable matched ancestor
 * or longest prefix match.
 */
export function selectNavigationId(
  routes: readonly AppClientRegisteredRoute[],
  pathname: string,
  items: readonly RouteNavigationItem[],
): string | undefined {
  const matches = matchRouteTree(routes, pathname);
  const represented = (
    nodes: readonly RouteNavigationItem[],
  ): AppClientRegisteredRoute | undefined => {
    for (const entry of nodes) {
      if (
        entry.activeRouteKeys?.some((key) =>
          matches?.some(({ route }) => routeKey(route) === key),
        )
      )
        return entry.route;
      const child = represented(entry.children);
      if (child) return child;
    }
    return undefined;
  };
  const active = represented(items);
  if (active) return routeKey(active);
  const pages = navigationPages(items);
  const visible = new Set(pages.map(routeKey));
  const selected =
    matches
      ?.map(({ route }) => route)
      .reverse()
      .find(
        (route) =>
          route.componentLoader &&
          route.navigation &&
          visible.has(routeKey(route)),
      ) ??
    (matches
      ? undefined
      : pages
          .filter((route) =>
            matchPath({ path: route.path, end: false }, pathname),
          )
          .sort((a, b) => b.path.length - a.path.length)[0]);
  return selected ? routeKey(selected) : undefined;
}

function navigationPages(
  items: readonly RouteNavigationItem[],
): AppClientRegisteredRoute[] {
  return items.flatMap(({ route, children }) => [
    ...(route.componentLoader ? [route] : []),
    ...navigationPages(children),
  ]);
}
