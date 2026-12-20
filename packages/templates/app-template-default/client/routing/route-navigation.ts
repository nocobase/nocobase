import {
  childRouteParentPath,
  matchRouteTree,
  promotedSettingsItems,
  resolveAppMenu,
  relativeRoutePath,
  routeKey,
  selectNavigationId,
  stripOptionalRouteItems,
  type AppMenuConfig,
  type MatchedAppClientRoute,
  type RouteNavigationItem,
  type SidebarMenusConfig,
} from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import {
  useAuthorizationRevision,
  useAuthorizationClient,
  type AuthorizationRequirement,
} from '@nocobase/app-plugin-authorization/client';
import { useEffect, useMemo, useState } from 'react';

import { EMPTY_ARRAY } from '#lib/constants';
import {
  isPersonalSettingsShell,
  isSystemSettingsShell,
  withSettingsShell,
} from './settings-shell.js';
import {
  organizeNavigation,
  SETTINGS_HOME,
  settingsCatalog,
  settingsNavigation,
  type SettingsCategory,
  type SettingsModule,
} from '#lib/navigation-transform';

export {
  childRouteParentPath,
  matchRouteTree,
  relativeRoutePath,
  routeKey,
  type MatchedAppClientRoute,
  type RouteNavigationItem,
};

/**
 * Navigation helpers take the registered routes as they are or already gathered (`withSettingsShell`): settings pages
 * always appear under the application's Settings group. Routes declared with `navigation.visibility: 'optional'` are
 * left out of the default navigation and can be included explicitly through `client/config/app-menu.ts`.
 */
export function buildRouteNavigation(
  registered: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
  /** Keeps the subtree of each route with an independent sidebar (`hasRouteSidebar`) out of this navigation's levels. */
  sidebarMenus?: SidebarMenusConfig,
): RouteNavigationItem[] {
  const routes = withSettingsShell(registered);
  // Personal settings open from the account menu, never from the application's menu.
  return organizeNavigation(
    stripOptionalRouteItems(
      visibleRouteNavigation(
        routes,
        denied,
        sidebarBoundary(sidebarMenus),
      ).filter((item) => !isPersonalSettingsShell(item.route)),
    ),
  );
}

/**
 * Full permission-filtered application navigation catalog, including `navigation.visibility: 'optional'` routes and
 * excluding the System and Personal settings shells. Passed into `resolveAppMenu()` so `client/config/app-menu.ts` can
 * explicitly pull in optional built-in pages (such as Mail, Agent conversations, or Inbox).
 */
export function buildAppNavigationCatalog(
  registered: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
  /** Keeps the subtree of each route with an independent sidebar (`hasRouteSidebar`) out of this navigation's levels. */
  sidebarMenus?: SidebarMenusConfig,
): RouteNavigationItem[] {
  const routes = withSettingsShell(registered);
  return organizeNavigation(
    visibleRouteNavigation(
      routes,
      denied,
      sidebarBoundary(sidebarMenus),
    ).filter((item) => !isPersonalSettingsShell(item.route)),
  ).filter(
    (item) =>
      !isSystemSettingsShell(item.route) && item.route.name !== SETTINGS_HOME,
  );
}

/** The settings home's categories and modules the viewer may open (`settingsCatalog`). */
export function buildSettingsCatalog(
  registered: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): SettingsCategory[] {
  const routes = withSettingsShell(registered);
  return settingsCatalog(visibleRouteNavigation(routes, denied));
}

/** The settings navigation (`settingsNavigation`) the viewer may open. */
export function buildSettingsNavigation(
  registered: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): RouteNavigationItem[] {
  const routes = withSettingsShell(registered);
  return settingsNavigation(buildSettingsCatalog(routes, denied), routes);
}

/**
 * The personal settings navigation the viewer may open: each category under the application's personal settings group a
 * headed section, each page or module one entry, laid out like the system settings navigation.
 */
export function buildPersonalSettingsNavigation(
  registered: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
): RouteNavigationItem[] {
  const routes = withSettingsShell(registered);
  const personal = visibleRouteNavigation(routes, denied).find((item) =>
    isPersonalSettingsShell(item.route),
  );
  if (!personal) return [];
  const catalog: SettingsCategory[] = [];
  const loose: SettingsModule[] = [];
  for (const child of personal.children) {
    if (child.route.componentLoader) loose.push(...toModules(child));
    else
      catalog.push({
        route: child.route,
        modules: child.children.flatMap(toModules),
      });
  }
  if (loose.length) catalog.push({ route: personal.route, modules: loose });
  return settingsNavigation(
    catalog.filter((category) => category.modules.length > 0),
    routes,
  );
}

function toModules(item: RouteNavigationItem): SettingsModule[] {
  if (item.route.componentLoader)
    return [{ route: item.route, target: item.route }];
  const target = firstNavigationPage(item.children);
  return target ? [{ route: item.route, target }] : [];
}

/** The first page in a navigation, such as where a settings area's root leads. */
export function firstNavigationPage(
  items: readonly RouteNavigationItem[],
): AppClientRegisteredRoute | undefined {
  for (const item of items) {
    if (item.route.componentLoader) return item.route;
    const nested = firstNavigationPage(item.children);
    if (nested) return nested;
  }
  return undefined;
}

/**
 * The routes the viewer may open, as navigation: a route without `navigation` lends its entries to its parent's level.
 * A `boundary` route never does: its subtree belongs to its own sidebar, so without an entry of its own it adds nothing.
 */
function visibleRouteNavigation(
  routes: readonly AppClientRegisteredRoute[],
  denied: ReadonlySet<string>,
  boundary?: (route: AppClientRegisteredRoute) => boolean,
): RouteNavigationItem[] {
  return routes.flatMap((route) => {
    if (denied.has(routeKey(route))) return [];
    const children = visibleRouteNavigation(
      route.children ?? EMPTY_ARRAY,
      denied,
      boundary,
    );
    if (route.navigation && (route.componentLoader || children.length))
      return [{ route, children }];
    return boundary?.(route) ? [] : children;
  });
}

function sidebarBoundary(
  sidebarMenus: SidebarMenusConfig | undefined,
): (route: AppClientRegisteredRoute) => boolean {
  return (route) => hasRouteSidebar(route, sidebarMenus);
}

export function selectedNavigationId(
  registered: readonly AppClientRegisteredRoute[],
  pathname: string,
  denied: ReadonlySet<string> = new Set(),
  /** The menu the selection is for; defaults to the application's navigation. */
  items: readonly RouteNavigationItem[] = buildRouteNavigation(
    registered,
    denied,
  ),
): string | undefined {
  return selectNavigationId(withSettingsShell(registered), pathname, items);
}

const NONE_DENIED: ReadonlySet<string> = new Set();

/**
 * The System settings pages `appMenu` places in the main sidebar, resolved against every registered route rather than
 * the permitted ones: whether a page belongs to the main sidebar is configuration, so it holds while the permission
 * check loads or reruns, and a page the viewer may not open is refused by its own guard.
 */
export function promotedSettingsNavigation(
  registered: readonly AppClientRegisteredRoute[],
  appMenu: AppMenuConfig | undefined,
): RouteNavigationItem[] {
  if (!appMenu) return [];
  return promotedSettingsItems(
    resolveAppMenu(
      buildAppNavigationCatalog(registered, NONE_DENIED),
      appMenu,
      buildSettingsNavigation(registered, NONE_DENIED),
    ),
  );
}

export function useRouteNavigation(
  routes: readonly AppClientRegisteredRoute[],
  /** The shell's `sidebarMenus`: routes with an independent sidebar keep their subtree out of `items` and `catalog`. */
  sidebarMenus?: SidebarMenusConfig,
) {
  const client = useAuthorizationClient();
  // Recheck mounted menus after session or realtime permission invalidation.
  const revision = useAuthorizationRevision();
  const guards = useMemo(() => {
    const collect = (
      nodes: readonly AppClientRegisteredRoute[],
    ): { id: string; check: AuthorizationRequirement }[] =>
      // `unrestricted` pages are checked like any other: hidden unless the snapshot is unrestricted.
      nodes.flatMap((route) => [
        ...(route.componentLoader && route.authz !== 'skip'
          ? [{ id: routeKey(route), check: route.authz }]
          : []),
        ...collect(route.children ?? EMPTY_ARRAY),
      ]);
    return collect(routes);
  }, [routes]);
  const [result, setResult] = useState<{
    client: typeof client;
    guards: typeof guards;
    revision: number;
    denied: ReadonlySet<string>;
  }>();
  useEffect(() => {
    if (!guards.length) return;
    let active = true;
    void Promise.all(
      guards.map(async ({ id, check }) => {
        try {
          return (await client.can(check)) ? undefined : id;
        } catch {
          return id;
        }
      }),
    ).then((ids) => {
      if (active)
        setResult({
          client,
          guards,
          revision,
          denied: new Set(ids.filter((id) => id !== undefined)),
        });
    });
    return () => {
      active = false;
    };
  }, [client, guards, revision]);
  const loading = Boolean(
    guards.length &&
    (result?.client !== client ||
      result.guards !== guards ||
      result.revision !== revision),
  );
  // A stable empty set keeps consumers that memoize on `denied` from recomputing on every render.
  const denied = (guards.length && result?.denied) || NONE_DENIED;
  return {
    loading,
    items: loading ? [] : buildRouteNavigation(routes, denied, sidebarMenus),
    catalog: loading
      ? []
      : buildAppNavigationCatalog(routes, denied, sidebarMenus),
    denied,
  };
}

/**
 * The menu `sidebarMenus` gives a route's independent sidebar: by the route's `id`, or by its `name` for an application
 * route. `false` turns the sidebar off; `undefined` keeps the default menu.
 */
export function routeSidebarMenu(
  route: AppClientRegisteredRoute,
  sidebarMenus: SidebarMenusConfig | undefined,
): AppMenuConfig | false | undefined {
  if (!sidebarMenus) return undefined;
  if (route.id in sidebarMenus) return sidebarMenus[route.id];
  return route.source === 'application' ? sidebarMenus[route.name] : undefined;
}

/** Whether a route shows its subtree in an independent sidebar: it declares `sidebar` and `sidebarMenus` keeps it. */
export function hasRouteSidebar(
  route: AppClientRegisteredRoute,
  sidebarMenus: SidebarMenusConfig | undefined,
): boolean {
  return (
    route.sidebar !== undefined &&
    routeSidebarMenu(route, sidebarMenus) !== false
  );
}

/** The route whose independent sidebar the location is inside, the way `layout: 'fullWidth'` is found. */
export function findActiveRouteSidebar(
  routes: readonly AppClientRegisteredRoute[],
  pathname: string,
  sidebarMenus: SidebarMenusConfig | undefined,
): AppClientRegisteredRoute | undefined {
  const candidate = matchRouteTree(routes, pathname)?.find(
    ({ route }) => route.sidebar,
  )?.route;
  return candidate && hasRouteSidebar(candidate, sidebarMenus)
    ? candidate
    : undefined;
}

/**
 * The main menu's view of routes with an independent sidebar: each stays one entry without its children, which live in
 * its own sidebar. A group, having no page of its own, leads to the first page of its subtree the viewer may open.
 */
export function collapseRouteSidebars(
  items: readonly RouteNavigationItem[],
  sidebarMenus: SidebarMenusConfig | undefined,
): RouteNavigationItem[] {
  return items.flatMap((item) => {
    if (!hasRouteSidebar(item.route, sidebarMenus)) {
      const children = collapseRouteSidebars(item.children, sidebarMenus);
      return [
        children.every((child, index) => child === item.children[index])
          ? item
          : { ...item, children },
      ];
    }
    if (item.route.componentLoader) return [{ ...item, children: [] }];
    const target = firstNavigationPage(item.children);
    if (!target) return [];
    return [
      {
        ...item,
        route: Object.freeze({
          ...item.route,
          path: target.path,
          componentLoader: target.componentLoader,
        }),
        children: [],
      },
    ];
  });
}

/**
 * The permission-filtered entries of a route's independent sidebar: its own subtree, the route itself excluded. A page
 * hides everything below it, so the sidebar is empty when the viewer may not open the route or any of its ancestors in
 * `routes`, even for a child that skips its own check.
 */
export function buildRouteSidebarNavigation(
  sidebarRoute: AppClientRegisteredRoute,
  denied: ReadonlySet<string>,
  routes: readonly AppClientRegisteredRoute[],
): RouteNavigationItem[] {
  const ancestry = findRouteAncestry(routes, sidebarRoute.id) ?? [sidebarRoute];
  if (ancestry.some((route) => denied.has(routeKey(route)))) return [];
  return visibleRouteNavigation(sidebarRoute.children ?? EMPTY_ARRAY, denied);
}

/** A registered route by its `id` and the routes above it, outermost first. */
function findRouteAncestry(
  routes: readonly AppClientRegisteredRoute[],
  id: string,
): AppClientRegisteredRoute[] | undefined {
  for (const route of routes) {
    if (route.id === id) return [route];
    const nested = findRouteAncestry(route.children ?? EMPTY_ARRAY, id);
    if (nested) return [route, ...nested];
  }
  return undefined;
}

/** A registered route by its `id`, at any depth. */
export function findRouteById(
  routes: readonly AppClientRegisteredRoute[],
  id: string,
): AppClientRegisteredRoute | undefined {
  for (const route of routes) {
    if (route.id === id) return route;
    const nested = findRouteById(route.children ?? EMPTY_ARRAY, id);
    if (nested) return nested;
  }
  return undefined;
}

/**
 * The route key of the menu entry a page declared with `useNavigationSelection`: a full route ID, or a route name of
 * the menu, which may also be completed with `packageName`. Undefined when the menu holds no such entry.
 */
export function declaredNavigationKey(
  items: readonly RouteNavigationItem[],
  declared: string | undefined,
  packageName?: string,
): string | undefined {
  if (!declared) return undefined;
  const qualified = packageName ? `${packageName}:${declared}` : undefined;
  let byName: RouteNavigationItem | undefined;
  const visit = (
    nodes: readonly RouteNavigationItem[],
  ): RouteNavigationItem | undefined => {
    for (const item of nodes) {
      if (item.route.id === declared || item.route.id === qualified)
        return item;
      if (!byName && item.route.name === declared) byName = item;
      const nested = visit(item.children);
      if (nested) return nested;
    }
    return undefined;
  };
  const found = visit(items) ?? byName;
  return found ? routeKey(found.route) : undefined;
}

/** Pure groups can span shells; a page and its descendants always share their shell. */
export function filterRouteTree(
  routes: readonly AppClientRegisteredRoute[],
  predicate: (route: AppClientRegisteredRoute) => boolean,
): AppClientRegisteredRoute[] {
  return routes.flatMap((route) => {
    if (route.componentLoader) return predicate(route) ? [route] : [];
    const children = filterRouteTree(route.children ?? EMPTY_ARRAY, predicate);
    // A group declared empty, such as a settings category waiting for modules, stays so its title is still known.
    return children.length || !route.children?.length
      ? [{ ...route, children }]
      : [];
  });
}
