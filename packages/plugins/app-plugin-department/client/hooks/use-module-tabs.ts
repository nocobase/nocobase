import { useClientApplication, useService } from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useMemo } from 'react';
import { useLocation } from 'react-router';

import { departmentClientExtensionsToken } from '../extensions.js';
import { DEPARTMENT_TAB_ACCESS, DEPARTMENT_TABS } from '../routes.js';

function findRoutes(
  routes: readonly AppClientRegisteredRoute[],
  ids: ReadonlySet<string>,
  found: Map<string, AppClientRegisteredRoute>,
): void {
  for (const route of routes) {
    if (ids.has(route.id) && route.componentLoader) found.set(route.id, route);
    if (route.children) findRoutes(route.children, ids, found);
  }
}

/** Whether `pathname` is the tab's page or one of its drawers below it. */
function within(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

/** Whether `pathname` sits next to the tab, as the module's not-found page does. */
function beside(pathname: string, path: string): boolean {
  const parent = (value: string) => value.slice(0, value.lastIndexOf('/'));
  return parent(pathname) === parent(path);
}

/**
 * Whether the viewer may see a tab: its route's own check, and the extra check `DEPARTMENT_TAB_ACCESS` or the tab's
 * registration in `moduleTabs` asks for.
 * A tab stays hidden while either check is answering, so it never flashes.
 */
export function useDepartmentTabAllowed(
  route: AppClientRegisteredRoute,
): boolean {
  const own = route.authz && route.authz !== 'skip' ? route.authz : undefined;
  const registered = useService(departmentClientExtensionsToken)
    .moduleTabs.list()
    .find(({ routes }) => [routes.settings, routes.menu].includes(route.id));
  const extra = DEPARTMENT_TAB_ACCESS[route.id] ?? registered?.access;
  // Only tabs with an extra check ask: the others keep showing exactly as before.
  const page = useCan(own, { enabled: Boolean(extra) });
  const action = useCan(extra, { enabled: Boolean(extra) });
  if (!extra) return true;
  if (page.isPending || action.isPending) return false;
  return (!own || page.can) && action.can;
}

/**
 * The tabs of the Departments module that this application registered, in order: Departments & members and Job titles,
 * plus Organization chart and Reporting lines when Enterprise is installed and the tabs other plugins added to
 * `moduleTabs`. The entry (System settings or the business
 * menu) is the one the current address belongs to, so links stay in the entry the viewer opened; a page embedded on an
 * application's own route belongs to neither and has no tabs.
 */
export function useModuleTabs(): {
  readonly tabs: readonly AppClientRegisteredRoute[];
  readonly active: string | undefined;
} {
  const app = useClientApplication();
  const routes = app.runtime.routes;
  const { pathname } = useLocation();
  const extensions = useService(departmentClientExtensionsToken);
  const all = useMemo(() => {
    const found = new Map<string, AppClientRegisteredRoute>();
    // Tabs are registered while the application boots, before any page renders.
    const ids = (entry: 'settings' | 'menu') =>
      [
        ...DEPARTMENT_TABS[entry].map((id, index) => ({
          id,
          order: (index + 1) * 10,
        })),
        ...extensions.moduleTabs.list().flatMap((tab) => {
          const id = tab.routes[entry];
          return id ? [{ id, order: tab.order }] : [];
        }),
      ]
        .sort((a, b) => a.order - b.order)
        .map(({ id }) => id);
    const settings = ids('settings');
    const menu = ids('menu');
    findRoutes(routes, new Set([...settings, ...menu]), found);
    const pick = (list: readonly string[]) =>
      list.flatMap((id) => {
        const route = found.get(id);
        return route ? [route] : [];
      });
    return { settings: pick(settings), menu: pick(menu) };
  }, [routes, extensions]);
  const inMenu = all.menu.some((route) => within(pathname, route.path));
  const inSettings = all.settings.some((route) => within(pathname, route.path));
  // The not-found page is no tab, but sits beside them and shows the entry's tabs.
  const nearMenu = !inMenu && all.menu.some((r) => beside(pathname, r.path));
  const nearSettings =
    !inSettings && all.settings.some((r) => beside(pathname, r.path));
  // A page an application embedded on a route of its own shows no tabs: the other tabs belong to another entry.
  const tabs =
    inMenu || (!inSettings && nearMenu)
      ? all.menu
      : inSettings || nearSettings
        ? all.settings
        : [];
  return {
    tabs,
    active: tabs.find((route) => within(pathname, route.path))?.id,
  };
}
