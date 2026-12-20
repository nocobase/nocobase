/**
 * Where the department pages open. By default they are the tabs of one System settings module, Departments, in the
 * Accounts and permissions category: Departments & members at `/settings/department/members` and Job titles at
 * `/settings/department/job-titles`. An application can also, or instead, put them in its business menu under a path
 * of its choosing, such as `/hr/members`, through `department({ routes: { menu } })`. Both entries open the same page
 * with the same page access (`settings.department`); the data needs `department.read`, and without `department.manage`
 * the pages are read-only.
 *
 * Route ids are a public contract for `routeComponentOverrides` and for the Enterprise pages that join the module:
 * `@nocobase/app-plugin-department:department` (the module), `:members` and `:jobTitles` in System settings,
 * `:menuMembers` and `:menuJobTitles` in the business menu. Dialogs and drawers are child routes, so they can be linked,
 * refreshed and closed with Back.
 */
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
  type AppClientRouteDefinition,
} from '@nocobase/app-client/plugins';
import { BriefcaseBusinessIcon, Building2Icon, UsersIcon } from 'lucide-react';

import type { AccessCheck } from '@nocobase/authorization/core/access';

import { DEPARTMENT_ACCESS, DEPARTMENT_PAGE } from '../shared/access.js';
import type { DepartmentRoutes } from './extensions.js';

const PACKAGE = '@nocobase/app-plugin-department';

/** The two pages this plugin registers. */
export type DepartmentPage = 'members' | 'jobTitles';

export type DepartmentClientOptions = DepartmentRoutes<DepartmentPage>;

/** The settings module every department page of System settings belongs to, Enterprise pages included. */
export const DEPARTMENT_MODULE_ROUTE =
  '@nocobase/app-plugin-department:department' as const;

/** Route ids of the pages, in System settings and in the business menu. */
export const DEPARTMENT_ROUTES: {
  readonly members: '@nocobase/app-plugin-department:members';
  readonly jobTitles: '@nocobase/app-plugin-department:jobTitles';
  readonly menuMembers: '@nocobase/app-plugin-department:menuMembers';
  readonly menuJobTitles: '@nocobase/app-plugin-department:menuJobTitles';
} = Object.freeze({
  members: `${PACKAGE}:members`,
  jobTitles: `${PACKAGE}:jobTitles`,
  menuMembers: `${PACKAGE}:menuMembers`,
  menuJobTitles: `${PACKAGE}:menuJobTitles`,
});

/**
 * The tab ids of the module, in order, for each entry. Enterprise adds `chart`, `reporting` and `changes` with the same
 * naming; the tab bar shows whichever of them the application registered and the viewer may open.
 */
export const DEPARTMENT_TABS: {
  readonly settings: readonly string[];
  readonly menu: readonly string[];
} = Object.freeze({
  settings: [
    DEPARTMENT_ROUTES.members,
    DEPARTMENT_ROUTES.jobTitles,
    '@nocobase/app-plugin-department-pro:chart',
    '@nocobase/app-plugin-department-pro:reporting',
    '@nocobase/app-plugin-department-pro:changes',
  ],
  menu: [
    DEPARTMENT_ROUTES.menuMembers,
    DEPARTMENT_ROUTES.menuJobTitles,
    '@nocobase/app-plugin-department-pro:menuChart',
    '@nocobase/app-plugin-department-pro:menuReporting',
    '@nocobase/app-plugin-department-pro:menuChanges',
  ],
});

/**
 * Tabs that need more than their route's own check: the tab shows only when the viewer passes both. A tab missing here
 * needs only its route's check.
 */
export const DEPARTMENT_TAB_ACCESS: Readonly<Record<string, AccessCheck>> =
  Object.freeze({
    '@nocobase/app-plugin-department-pro:changes': DEPARTMENT_ACCESS.manage,
    '@nocobase/app-plugin-department-pro:menuChanges': DEPARTMENT_ACCESS.manage,
  });

/** Paths the server answers itself or the shell owns; a business menu entry cannot open there. */
const RESERVED = ['/', '/settings', '/me', '/api', '/assets'];

function menuPath(path: unknown): string {
  if (typeof path !== 'string' || !path.trim().startsWith('/'))
    throw new Error(
      `Department menu path must be an absolute path such as "/hr", not ${JSON.stringify(path)}.`,
    );
  const normalized = `/${path.trim().split('/').filter(Boolean).join('/')}`;
  const reserved = RESERVED.find(
    (prefix) =>
      normalized === prefix ||
      (prefix !== '/' && normalized.startsWith(`${prefix}/`)),
  );
  if (reserved)
    throw new Error(
      `Department menu path "${normalized}" cannot be or lie under "${reserved}"; choose a prefix such as "/hr".`,
    );
  if (normalized.split('/').some((segment) => /[:*?]/.test(segment)))
    throw new Error(
      `Department menu path "${normalized}" must be static, without parameters or wildcards.`,
    );
  return normalized;
}

/** A child route renamed for the business menu (`membersAdd` → `menuMembersAdd`), so ids stay unique. */
function forMenu(
  children: readonly AppClientRouteDefinition[],
): readonly AppClientRouteDefinition[] {
  return children.map((child) => ({
    ...child,
    name: `menu${child.name.charAt(0).toUpperCase()}${child.name.slice(1)}`,
    ...(child.children ? { children: forMenu(child.children) } : {}),
  }));
}

const MEMBER_CHILDREN: readonly AppClientRouteDefinition[] = [
  {
    name: 'membersDepartmentCreate',
    path: 'departments/new',
    authz: DEPARTMENT_ACCESS.manage,
    presentation: {
      kind: 'drawer',
      title: 'department.add',
      namespace: PACKAGE,
    },
    componentLoader: () => import('./pages/members/department-form.js'),
  },
  {
    name: 'membersDepartmentRemove',
    path: 'departments/:departmentId/remove',
    authz: DEPARTMENT_ACCESS.manage,
    presentation: {
      kind: 'drawer',
      title: 'remove.waiting',
      namespace: PACKAGE,
    },
    componentLoader: () => import('./pages/members/remove-department.js'),
  },
  {
    name: 'membersDepartment',
    path: 'departments/:departmentId',
    authz: DEPARTMENT_ACCESS.read,
    presentation: {
      kind: 'drawer',
      title: 'department.info',
      namespace: PACKAGE,
    },
    componentLoader: () => import('./pages/members/department-form.js'),
  },
  {
    name: 'membersAdd',
    path: 'add',
    authz: DEPARTMENT_ACCESS.manage,
    presentation: {
      kind: 'drawer',
      title: 'addMembers.title',
      namespace: PACKAGE,
    },
    componentLoader: () => import('./pages/members/add-members.js'),
  },
  {
    name: 'membersEdit',
    path: 'users/:userId',
    authz: DEPARTMENT_ACCESS.read,
    presentation: {
      kind: 'drawer',
      title: 'member.waiting',
      namespace: PACKAGE,
    },
    componentLoader: () => import('./pages/members/member-editor.js'),
  },
  {
    // The generic panel of an action another plugin added to the list, such as Enterprise's import.
    name: 'membersAction',
    path: 'actions/:actionKey',
    componentLoader: () => import('./pages/members/action-panel.js'),
  },
];

const JOB_TITLE_CHILDREN: readonly AppClientRouteDefinition[] = [
  {
    name: 'jobTitlesCreate',
    path: 'new',
    authz: DEPARTMENT_ACCESS.manage,
    presentation: { kind: 'dialog', title: 'jobTitle.add', namespace: PACKAGE },
    componentLoader: () => import('./pages/job-titles/job-title-form.js'),
  },
  {
    name: 'jobTitlesEdit',
    path: ':jobTitleId',
    authz: DEPARTMENT_ACCESS.read,
    presentation: {
      kind: 'dialog',
      title: 'jobTitle.edit',
      namespace: PACKAGE,
    },
    componentLoader: () => import('./pages/job-titles/job-title-form.js'),
  },
];

/**
 * The drawers and dialogs of a page, for an application that renders `DepartmentMembersPage` or
 * `DepartmentJobTitlesPage` on a route of its own: declare them as that route's `children`, so adding, editing and
 * deleting open there the way they do in System settings. Their titles keep this plugin's translations, and each child
 * checks `department.read` or `department.manage` as it does here.
 */
export function departmentPageChildren(
  page: DepartmentPage,
): readonly AppClientRouteDefinition[] {
  if (page === 'members') return MEMBER_CHILDREN;
  if (page === 'jobTitles') return JOB_TITLE_CHILDREN;
  throw new Error(
    `Department page ${JSON.stringify(page)} has no child routes; choose "members" or "jobTitles".`,
  );
}

const PAGES: readonly {
  readonly key: DepartmentPage;
  readonly path: string;
  readonly title: string;
  readonly icon: typeof UsersIcon;
  readonly order: number;
  readonly children: readonly AppClientRouteDefinition[];
  readonly componentLoader: AppClientRouteDefinition['componentLoader'];
}[] = [
  {
    key: 'members',
    path: 'members',
    title: 'tabs.members',
    icon: UsersIcon,
    order: 10,
    children: MEMBER_CHILDREN,
    componentLoader: () => import('./pages/members/index.js'),
  },
  {
    key: 'jobTitles',
    path: 'job-titles',
    title: 'tabs.jobTitles',
    icon: BriefcaseBusinessIcon,
    order: 20,
    children: JOB_TITLE_CHILDREN,
    componentLoader: () => import('./pages/job-titles/index.js'),
  },
];

function selected(
  entry: string,
  pages: readonly string[] | undefined,
): ReadonlySet<string> {
  if (pages === undefined) return new Set(PAGES.map((page) => page.key));
  for (const key of pages)
    if (!PAGES.some((page) => page.key === key))
      throw new Error(
        `Department ${entry} pages list ${JSON.stringify(key)}; choose "members" or "jobTitles".`,
      );
  return new Set(pages);
}

/**
 * The plugin's routes for `options`: the Departments module in System settings (default) with each selected page as
 * a tab, and the selected pages in the business menu when `menu` is given. A page left out of an entry is declared but
 * disabled, so its path stays free and overrides naming it are dropped instead of failing.
 */
export function departmentRoutes(
  options?: DepartmentClientOptions,
): readonly AppClientRouteContribution[] {
  const settings = options?.routes?.settings ?? true;
  const inSettings =
    settings === false
      ? new Set<string>()
      : selected('settings', settings === true ? undefined : settings.pages);
  const menu = options?.routes?.menu;
  const prefix = menu ? menuPath(menu.path) : '/department';
  const inMenu = menu ? selected('menu', menu.pages) : new Set<string>();
  return [
    defineSystemSettingsRoutes(
      [
        {
          // Place Departments after User management (100) and before Roles and permissions (200).
          parent: SYSTEM_SETTINGS_CATEGORIES.account,
          name: 'department',
          kind: 'module',
          navigation: {
            title: 'navigation.department',
            description: 'page.description',
            icon: Building2Icon,
            order: 150,
          },
          breadcrumb: { title: 'navigation.department' },
          children: [],
        },
      ],
      { disabled: inSettings.size === 0 },
    ),
    ...PAGES.flatMap((page) => [
      defineSystemSettingsRoutes(
        [
          {
            parent: DEPARTMENT_MODULE_ROUTE,
            name: page.key,
            path: `/department/${page.path}`,
            auth: 'required',
            authz: DEPARTMENT_PAGE,
            navigation: {
              title: page.title,
              icon: page.icon,
              order: page.order,
            },
            componentLoader: page.componentLoader!,
            children: page.children,
          },
        ],
        { disabled: !inSettings.has(page.key) },
      ),
      defineAppRoutes(
        [
          {
            ...(inMenu.has(page.key) && menu?.parent
              ? { parent: menu.parent }
              : {}),
            name: `menu${page.key.charAt(0).toUpperCase()}${page.key.slice(1)}`,
            path: `${prefix}/${page.path}`,
            auth: 'required',
            authz: DEPARTMENT_PAGE,
            navigation: {
              title: page.title,
              icon: page.icon,
              order: (menu?.order ?? 0) + page.order,
            },
            componentLoader: page.componentLoader!,
            children: forMenu(page.children),
          },
        ],
        { disabled: !inMenu.has(page.key) },
      ),
    ]),
    // Job titles used to open at `…/positions`; earlier links open the same page or dialog at its current address.
    ...(['settings', 'menu'] as const).map((entry) =>
      (entry === 'settings' ? defineSystemSettingsRoutes : defineAppRoutes)(
        LEGACY_JOB_TITLE_PATHS.map(([name, path]) => ({
          ...(entry === 'settings'
            ? { parent: DEPARTMENT_MODULE_ROUTE }
            : menu?.parent
              ? { parent: menu.parent }
              : {}),
          name:
            entry === 'settings'
              ? name
              : `menu${name.charAt(0).toUpperCase()}${name.slice(1)}`,
          path: `${entry === 'settings' ? '/department' : prefix}${path}`,
          auth: 'required' as const,
          authz: DEPARTMENT_PAGE,
          componentLoader: LEGACY_JOB_TITLES,
        })),
        {
          disabled: !(entry === 'settings' ? inSettings : inMenu).has(
            'jobTitles',
          ),
        },
      ),
    ),
    // A dynamic segment ranks below every static page, so this answers only addresses nothing else in the entry
    // claims, a disabled page's path included unless the application reuses it. Not registered without the entry.
    defineSystemSettingsRoutes(
      [
        {
          parent: DEPARTMENT_MODULE_ROUTE,
          name: 'notFound',
          path: '/department/:page',
          auth: 'required',
          authz: DEPARTMENT_PAGE,
          componentLoader: NOT_FOUND,
        },
      ],
      { disabled: inSettings.size === 0 },
    ),
    defineAppRoutes(
      [
        {
          ...(menu?.parent ? { parent: menu.parent } : {}),
          name: 'menuNotFound',
          path: `${prefix}/:page`,
          auth: 'required',
          authz: DEPARTMENT_PAGE,
          componentLoader: NOT_FOUND,
        },
      ],
      { disabled: inMenu.size === 0 },
    ),
  ];
}

/** The addresses Job titles had before, as `[route name, path below the entry]`. */
const LEGACY_JOB_TITLE_PATHS = [
  ['legacyPositions', '/positions'],
  ['legacyPositionsItem', '/positions/:legacyJobTitleId'],
] as const;

const LEGACY_JOB_TITLES: NonNullable<
  AppClientRouteDefinition['componentLoader']
> = () => import('./pages/job-titles/legacy-redirect.js');

const NOT_FOUND: NonNullable<
  AppClientRouteDefinition['componentLoader']
> = () => import('./pages/not-found/index.js');
