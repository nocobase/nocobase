/**
 * Where the organization pages open. By default they are System settings pages, in a category of their own,
 * Organization: Departments at `/settings/organization/departments` and Members at `/settings/organization/members`.
 * An application can also, or instead, put them in its business menu under a path prefix of its choosing, such as
 * `/hr/departments`, through `OrganizationRouteOptions`. Both entries open the same page with the same page access, so
 * one grant opens a page wherever it is mounted; the data needs the `organization` resource's `read`, and without
 * `manage` the pages are read-only.
 *
 * `defineOrganizationPageRoutes()` is the same mounting for an extension's own pages, so they follow the application's
 * choice, and `useOrganizationPageLink()` (`lib/page-links.ts`) builds links to whichever entry is mounted.
 */
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_ROUTE_PATH,
  type AppClientRouteAuthz,
  type AppClientRouteComponentLoader,
  type AppClientRouteContribution,
  type AppClientRouteDefinition,
  type AppClientRouteNavigation,
  type AppClientRoutePresentation,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { Building2Icon, UsersIcon } from 'lucide-react';

import { ORGANIZATION_PAGES } from '../shared/access.js';

/** The settings category every organization page of System settings joins. */
export const ORGANIZATION_SETTINGS_CATEGORY = 'organization';

/** The two pages this plugin registers. */
export type OrganizationPage = 'departments' | 'members';

/** Route ids of the System settings pages, unchanged since the plugin's first release. */
export const ORGANIZATION_ROUTES: {
  readonly departments: '@nocobase/app-plugin-organization:departments';
  readonly members: '@nocobase/app-plugin-organization:members';
} = Object.freeze({
  departments: '@nocobase/app-plugin-organization:departments',
  members: '@nocobase/app-plugin-organization:members',
});

/** Route ids of the same pages in the business menu, registered only when the application mounts them there. */
export const ORGANIZATION_MENU_ROUTES: {
  readonly departments: '@nocobase/app-plugin-organization:menuDepartments';
  readonly members: '@nocobase/app-plugin-organization:menuMembers';
} = Object.freeze({
  departments: '@nocobase/app-plugin-organization:menuDepartments',
  members: '@nocobase/app-plugin-organization:menuMembers',
});

/** The settings pages' paths below `/settings`. */
export const ORGANIZATION_PATHS: {
  readonly departments: '/organization/departments';
  readonly members: '/organization/members';
} = Object.freeze({
  departments: '/organization/departments',
  members: '/organization/members',
});

/** The business menu entry of the organization pages. */
export interface OrganizationMenuOptions {
  /**
   * The path prefix the pages open under, such as `/hr` for `/hr/departments` and `/hr/members`. It follows the
   * `parent` group's own path when that group declares one. It cannot be `/` or lie under `/settings` or `/me`.
   */
  readonly path: string;
  /** The application's navigation group, as `packageName:name`; omitted, the pages are top-level menu entries. */
  readonly parent?: string;
  /** Added to each page's own order, to place the pages among the group's other entries; defaults to 0. */
  readonly order?: number;
  /** The pages to mount here, by key; all of them when omitted. */
  readonly pages?: readonly string[];
}

/** The System settings entry of the organization pages. */
export interface OrganizationSettingsOptions {
  /** The pages to keep in System settings › Organization, by key; all of them when omitted. */
  readonly pages?: readonly string[];
}

/**
 * Where the organization pages open: `settings` keeps (default) or removes the System settings entries, `menu` adds
 * business menu entries. Both may be used together, and each may take only some pages. An extension that adds pages
 * of its own takes the same options, so the application passes one object to both.
 */
export interface OrganizationRouteOptions {
  /** `false` removes every System settings entry; `{ pages }` keeps only those. Defaults to `true`. */
  readonly settings?: boolean | OrganizationSettingsOptions;
  /** Adds the pages to the application's business menu. */
  readonly menu?: OrganizationMenuOptions;
}

/** One organization page as an extension declares it, mounted by `defineOrganizationPageRoutes()`. */
export interface OrganizationPageDefinition {
  /**
   * The page's key, unique in its package: what `pages` lists and `useOrganizationPageLink()` names. Its settings
   * route is named after it and its menu route `menu<Key>`, as in `ORGANIZATION_ROUTES` and `ORGANIZATION_MENU_ROUTES`.
   */
  readonly key: string;
  /** The page's own path segment, such as `/departments`: below `/settings/organization` and below the menu prefix. */
  readonly path: string;
  /** The same check in both entries, so one grant opens the page wherever it is mounted. */
  readonly authz: AppClientRouteAuthz;
  /**
   * The page's menu entry in both entries. Leave it out for a page that opens only by its address, such as a tab
   * beside Departments (`/settings/organization/types` and `<menu.path>/types`) that has a grant of its own but no menu
   * entry; give such a page a `breadcrumb`.
   */
  readonly navigation?: AppClientRouteNavigation;
  /** The page's trail entry; the navigation title by default. */
  readonly breadcrumb?: { readonly title: string };
  readonly presentation?: AppClientRoutePresentation;
  readonly componentLoader: AppClientRouteComponentLoader;
  /**
   * Child routes, such as tabs, with paths relative to the page; they are mounted in both entries, the menu copies
   * renamed like the page (`positions` → `menuPositions`), so each route id stays unique and overridable.
   */
  readonly children?: readonly AppClientRouteDefinition[];
}

const RESERVED_PREFIXES = [SYSTEM_SETTINGS_ROUTE_PATH, '/me'];

/**
 * First path segments the application server answers itself before the client router: the HTTP API, the built
 * assets and the runtime module shims. A page there opens inside the application but fails when opened directly or
 * refreshed, so no organization page may open there.
 */
const SERVER_PREFIXES = ['/api', '/assets', '/runtime-modules'];

/** The server prefix `path` lies under, if any; `/apis` or `/hr/api` are ordinary paths. */
export function organizationServerPrefixOf(path: string): string | undefined {
  const normalized =
    `/${path.split('/').filter(Boolean).join('/')}`.toLowerCase();
  return SERVER_PREFIXES.find(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

/** The menu route name of a page key: `departments` → `menuDepartments`. */
export function organizationMenuRouteName(key: string): string {
  return `menu${key.charAt(0).toUpperCase()}${key.slice(1)}`;
}

/**
 * The business menu pages `defineOrganizationPageRoutes()` mounted, by route name, each with the path it declared
 * (`<menu.path>/<page path>`). The application prepends its menu group's own path, if any, when it resolves the tree.
 */
const MOUNTED_MENU_PAGES = new Map<string, Set<string>>();

function rememberMenuPage(name: string, path: string): void {
  let paths = MOUNTED_MENU_PAGES.get(name);
  if (!paths) MOUNTED_MENU_PAGES.set(name, (paths = new Set()));
  paths.add(path);
}

/** Whether `route` is a business menu page some `defineOrganizationPageRoutes()` call mounted, in any package. */
function isMountedMenuPage(route: AppClientRegisteredRoute): boolean {
  if (!route.componentLoader || route.surface !== undefined) return false;
  const paths = MOUNTED_MENU_PAGES.get(route.name);
  if (!paths) return false;
  for (const path of paths)
    if (route.path === path || route.path.endsWith(path)) return true;
  return false;
}

/**
 * Refuses an organization page, of this plugin or of an extension mounted with `defineOrganizationPageRoutes()`, that
 * ended up under a server prefix such as `/api/...` because its menu group declares a path of its own there.
 * `menu.path` is checked when the routes are declared; this checks the final path once the application resolved the
 * route tree. Routes of other plugins are left alone. The Organization plugin runs it when the application starts.
 */
export function assertOrganizationPagePaths(
  routes: readonly AppClientRegisteredRoute[],
): void {
  for (const route of routes) {
    const server = isMountedMenuPage(route)
      ? organizationServerPrefixOf(route.path)
      : undefined;
    if (server)
      throw new Error(
        `Organization page "${route.id}" opens at "${route.path}", under "${server}", which the server answers itself; give its menu group another path.`,
      );
    if (route.children) assertOrganizationPagePaths(route.children);
  }
}

/** A normalized menu prefix such as `/hr`, or an error naming what is wrong. */
function menuPrefix(path: unknown): string {
  if (typeof path !== 'string' || !path.trim().startsWith('/'))
    throw new Error(
      `Organization menu path must be an absolute path such as "/hr", not ${JSON.stringify(path)}.`,
    );
  const normalized = `/${path.trim().split('/').filter(Boolean).join('/')}`;
  if (normalized === '/')
    throw new Error(
      'Organization menu path cannot be "/"; choose a prefix such as "/hr".',
    );
  if (normalized.split('/').some((segment) => /[:*?]/.test(segment)))
    throw new Error(
      `Organization menu path "${normalized}" must be static, without parameters or wildcards.`,
    );
  const reserved = RESERVED_PREFIXES.find(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
  if (reserved)
    throw new Error(
      `Organization menu path "${normalized}" lies under "${reserved}"; keep the pages there with the settings option instead.`,
    );
  const server = organizationServerPrefixOf(normalized);
  if (server)
    throw new Error(
      `Organization menu path "${normalized}" lies under "${server}", which the server answers itself; choose a prefix such as "/hr".`,
    );
  return normalized;
}

/**
 * The selected keys, or every key. A repeated key or one that cannot name a page is an error. Keys no page here has are
 * allowed, since one options object also serves extensions that add pages of their own.
 */
function selectedKeys(
  entry: string,
  pages: readonly string[] | undefined,
  known: readonly string[],
): ReadonlySet<string> {
  if (pages === undefined) return new Set(known);
  if (!Array.isArray(pages))
    throw new Error(
      `Organization ${entry} pages must be a list of page keys, such as ["departments", "members"].`,
    );
  const selected = new Set<string>();
  for (const key of pages) {
    if (typeof key !== 'string' || !PAGE_KEY.test(key))
      throw new Error(
        `Organization ${entry} pages list ${JSON.stringify(key)}, which is not a page key such as "departments".`,
      );
    if (selected.has(key))
      throw new Error(`Organization ${entry} pages list "${key}" twice.`);
    selected.add(key);
  }
  return selected;
}

/** A page key: an identifier such as `departments` or an extension's `chart`. */
const PAGE_KEY = /^[a-z][a-zA-Z0-9]*$/;

/**
 * Mounts organization pages where `options` says: in System settings › Organization at
 * `/settings/organization/<path>` and in the business menu at `<menu.path>/<path>`. A page left out of an entry is
 * still declared there but disabled, so its path stays free and route component overrides naming it are dropped
 * instead of failing; an extension can therefore replace a page by both route ids whatever the application mounts.
 */
export function defineOrganizationPageRoutes(
  options: OrganizationRouteOptions | undefined,
  pages: readonly OrganizationPageDefinition[],
): readonly AppClientRouteContribution[] {
  const keys = pages.map((page) => page.key);
  const duplicate = keys.find((key, index) => keys.indexOf(key) !== index);
  if (duplicate)
    throw new Error(`Organization page "${duplicate}" is declared twice.`);
  for (const key of keys)
    if (!PAGE_KEY.test(key))
      throw new Error(
        `Organization page key "${key}" must be an identifier such as "chart".`,
      );
  const settings = options?.settings ?? true;
  const inSettings =
    settings === false
      ? new Set<string>()
      : selectedKeys(
          'settings',
          settings === true ? undefined : settings.pages,
          keys,
        );
  const menu = options?.menu;
  const prefix = menu ? menuPrefix(menu.path) : undefined;
  const inMenu = menu
    ? selectedKeys('menu', menu.pages, keys)
    : new Set<string>();

  const settingsRoute = (page: OrganizationPageDefinition) =>
    ({
      parent: ORGANIZATION_SETTINGS_CATEGORY,
      name: page.key,
      path: `/organization/${segment(page.path)}`,
      auth: 'required',
      authz: page.authz,
      ...(page.navigation ? { navigation: page.navigation } : {}),
      ...breadcrumbOf(page),
      ...(page.presentation ? { presentation: page.presentation } : {}),
      componentLoader: page.componentLoader,
      ...(page.children ? { children: page.children } : {}),
    }) satisfies AppClientRouteDefinition;
  const menuRoute = (page: OrganizationPageDefinition, mounted: boolean) =>
    ({
      // A page left out keeps no parent, so it never depends on the application's group existing.
      ...(mounted && menu?.parent ? { parent: menu.parent } : {}),
      name: organizationMenuRouteName(page.key),
      path: `${prefix ?? '/organization'}/${segment(page.path)}`,
      auth: 'required',
      authz: page.authz,
      ...(page.navigation
        ? {
            navigation: {
              ...page.navigation,
              order: (menu?.order ?? 0) + (page.navigation.order ?? 0),
            },
          }
        : {}),
      ...breadcrumbOf(page),
      ...(page.presentation ? { presentation: page.presentation } : {}),
      componentLoader: page.componentLoader,
      ...(page.children ? { children: menuChildren(page.children) } : {}),
    }) satisfies AppClientRouteDefinition;

  if (prefix)
    for (const page of pages)
      if (inMenu.has(page.key))
        rememberMenuPage(
          organizationMenuRouteName(page.key),
          `${prefix}/${segment(page.path)}`,
        );
  return pages.flatMap((page) => [
    defineSystemSettingsRoutes([settingsRoute(page)], {
      disabled: !inSettings.has(page.key),
    }),
    defineAppRoutes([menuRoute(page, inMenu.has(page.key))], {
      disabled: !inMenu.has(page.key),
    }),
  ]);
}

/** The page's trail entry: its own, else its navigation title, else none. */
function breadcrumbOf(page: OrganizationPageDefinition): {
  readonly breadcrumb?: { readonly title: string };
} {
  const breadcrumb =
    page.breadcrumb ??
    (page.navigation ? { title: page.navigation.title } : undefined);
  return breadcrumb ? { breadcrumb } : {};
}

/** A route's children for the menu entry, renamed like the page (`positions` → `menuPositions`) so ids stay unique. */
function menuChildren(
  children: readonly AppClientRouteDefinition[],
): readonly AppClientRouteDefinition[] {
  return children.map((child) => ({
    ...child,
    name: organizationMenuRouteName(child.name),
    ...(child.children ? { children: menuChildren(child.children) } : {}),
  }));
}

function segment(path: string): string {
  const trimmed = path.trim().replace(/^\/+|\/+$/g, '');
  if (!trimmed)
    throw new Error('An organization page needs a path such as "/chart".');
  return trimmed;
}

const ORGANIZATION_PAGE_DEFINITIONS: readonly OrganizationPageDefinition[] =
  Object.freeze([
    {
      key: 'departments',
      path: '/departments',
      authz: ORGANIZATION_PAGES.departments,
      navigation: {
        title: 'navigation.departments',
        description: 'departments.description',
        icon: Building2Icon,
        order: 10,
      },
      componentLoader: () => import('./pages/departments.js'),
    },
    {
      key: 'members',
      path: '/members',
      authz: ORGANIZATION_PAGES.members,
      navigation: {
        title: 'navigation.members',
        description: 'members.description',
        icon: UsersIcon,
        order: 20,
      },
      componentLoader: () => import('./pages/members.js'),
    },
  ]);

/**
 * The plugin's routes for `options`: the Organization settings submenu category, ordered 150 among the categories, and
 * both pages in each entry the application chose. The category disappears with its last page.
 */
export function organizationRoutes(
  options?: OrganizationRouteOptions,
): readonly AppClientRouteContribution[] {
  return [
    defineSystemSettingsRoutes([
      {
        name: ORGANIZATION_SETTINGS_CATEGORY,
        category: true,
        submenu: true,
        navigation: {
          title: 'navigation.organization',
          icon: Building2Icon,
          order: 150,
        },
        children: [],
      },
    ]),
    ...defineOrganizationPageRoutes(options, ORGANIZATION_PAGE_DEFINITIONS),
  ];
}
