import {
  defineAppRoutes,
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
  type AppClientRouteContribution,
} from '@nocobase/app-client';
import { defineClientPlugin } from '@nocobase/app-client/plugins';
import { renderWithApp } from '@nocobase/app-testing/client';
import { Building2Icon } from 'lucide-react';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';

import {
  fillOrganizationPagePath,
  resolveOrganizationPageRoute,
} from '../../client/index.js';
import type { OrganizationClientResource } from '../../client/locales/en-US.js';
import locales from '../../client/locales/index.js';
import organization from '../../client/plugin.js';
import {
  defineOrganizationPageRoutes,
  ORGANIZATION_MENU_ROUTES,
  ORGANIZATION_ROUTES,
  organizationRoutes,
  type OrganizationPageDefinition,
  type OrganizationRouteOptions,
} from '../../client/routes.js';

const APP = '@example/app';
const ORGANIZATION = '@nocobase/app-plugin-organization';
const page = async () => ({ default: () => null });

function flatten(
  routes: readonly AppClientRegisteredRoute[],
): AppClientRegisteredRoute[] {
  return routes.flatMap((route) => [route, ...flatten(route.children ?? [])]);
}

/** The application's home page and its HR menu group, plus whatever `extra` contributes. */
function resolve(
  options?: OrganizationRouteOptions,
  extra: { packageName: string; routes: AppClientRouteContribution[] }[] = [],
) {
  return resolveAppClientContributions([
    {
      packageName: APP,
      source: 'application',
      routes: defineAppRoutes([
        { name: 'home', path: '/', authz: 'skip', componentLoader: page },
        {
          name: 'hr',
          navigation: { title: 'navigation.hr' },
          children: [
            {
              name: 'leave',
              path: '/hr/leave',
              auth: 'required',
              authz: 'skip',
              navigation: { title: 'navigation.leave', order: 50 },
              componentLoader: page,
            },
          ],
        },
      ]),
    },
    { packageName: ORGANIZATION, routes: [...organizationRoutes(options)] },
    ...extra,
  ]);
}

const pageAccess = (id: string) => ({
  resource: { type: 'page', id },
  action: 'access',
});

describe('organization routes', () => {
  // An extension replaces both pages by these ids, so their ids, paths, order and permission are a public contract.
  it('keeps both pages in a collapsed System settings › Organization submenu by default, ordered 150, each behind its own page access', () => {
    const all = flatten(resolve().routes);
    expect(
      all.find((route) => route.category === 'organization'),
    ).toMatchObject({
      kind: 'category',
      submenu: true,
      defaultOpen: false,
      navigation: { icon: Building2Icon, order: 150 },
    });
    expect(
      all.find((route) => route.id === ORGANIZATION_ROUTES.departments),
    ).toMatchObject({
      path: '/settings/organization/departments',
      navigation: { order: 10 },
      authz: pageAccess('settings.organization.departments'),
    });
    expect(
      all.find((route) => route.id === ORGANIZATION_ROUTES.members),
    ).toMatchObject({
      path: '/settings/organization/members',
      navigation: { order: 20 },
      authz: pageAccess('settings.organization.members'),
    });
    expect(
      all.some((route) => route.id.startsWith(`${ORGANIZATION}:menu`)),
    ).toBe(false);
  });

  it('mounts the pages in a menu group under a prefix with the same page access, removing the settings entries', () => {
    const all = flatten(
      resolve({
        settings: false,
        menu: { path: '/hr/', parent: `${APP}:hr`, order: 100 },
      }).routes,
    );
    const group = all.find((route) => route.id === `${APP}:hr`)!;
    expect(group.children?.map((route) => [route.id, route.path])).toEqual([
      [`${APP}:leave`, '/hr/leave'],
      [ORGANIZATION_MENU_ROUTES.departments, '/hr/departments'],
      [ORGANIZATION_MENU_ROUTES.members, '/hr/members'],
    ]);
    expect(
      all.find((route) => route.id === ORGANIZATION_MENU_ROUTES.members),
    ).toMatchObject({
      auth: 'required',
      navigation: { title: 'navigation.members', order: 120 },
      authz: pageAccess('settings.organization.members'),
    });
    // The empty category leaves the settings menu with its pages.
    expect(all.some((route) => route.category === 'organization')).toBe(false);
    expect(
      all.some((route) => route.path.startsWith('/settings/organization')),
    ).toBe(false);
  });

  it('mounts only the chosen pages in each entry, and both entries together', () => {
    const all = flatten(
      resolve({
        settings: { pages: ['departments'] },
        menu: { path: '/hr', pages: ['members'] },
      }).routes,
    );
    expect(
      all
        .filter(
          (route) =>
            route.packageName === ORGANIZATION && route.componentLoader,
        )
        .map((route) => route.path),
    ).toEqual(['/hr/members', '/settings/organization/departments']);
  });

  it('links from each entry to the same entry first, then to the other, and to nothing when the page is not mounted', () => {
    const both = resolve({ menu: { path: '/hr' } }).routes;
    expect(
      resolveOrganizationPageRoute(both, 'departments', '/hr/members')?.path,
    ).toBe('/hr/departments');
    expect(
      resolveOrganizationPageRoute(
        both,
        'departments',
        '/settings/organization/members',
      )?.path,
    ).toBe('/settings/organization/departments');
    const split = resolve({
      settings: { pages: ['departments'] },
      menu: { path: '/hr', pages: ['members'] },
    }).routes;
    expect(
      resolveOrganizationPageRoute(split, 'departments', '/hr/members')?.path,
    ).toBe('/settings/organization/departments');
    expect(
      resolveOrganizationPageRoute(
        split,
        'members',
        '/settings/organization/departments',
      )?.path,
    ).toBe('/hr/members');
    const none = resolve({ settings: { pages: ['members'] } }).routes;
    expect(
      resolveOrganizationPageRoute(
        none,
        'departments',
        '/settings/organization/members',
      ),
    ).toBeUndefined();
    // `client.systemSettings.enabled: false` mounts no settings page, though the routes are still registered.
    const menuMembers = resolve({
      menu: { path: '/hr', pages: ['members'] },
    }).routes;
    expect(
      resolveOrganizationPageRoute(menuMembers, 'departments', '/hr/members')
        ?.path,
    ).toBe('/settings/organization/departments');
    expect(
      resolveOrganizationPageRoute(menuMembers, 'departments', '/hr/members', {
        systemSettings: false,
      }),
    ).toBeUndefined();
    expect(
      resolveOrganizationPageRoute(menuMembers, 'members', '/', {
        systemSettings: false,
      })?.path,
    ).toBe('/hr/members');
  });

  it('mounts a page without navigation in both entries at its own address, beside the others and out of the menus', () => {
    const options: OrganizationRouteOptions = {
      menu: { path: '/hr', parent: `${APP}:hr` },
    };
    const { routes } = resolve(options, [
      {
        packageName: '@example/organization-extension',
        routes: [
          ...defineOrganizationPageRoutes(options, [
            {
              key: 'types',
              path: '/types',
              authz: pageAccess('settings.organization.types') as never,
              breadcrumb: { title: 'navigation.types' },
              componentLoader: page,
            },
          ]),
        ],
      },
    ]);
    const types = flatten(routes).filter(
      (route) => route.packageName === '@example/organization-extension',
    );
    expect(
      types.map((route) => [
        route.name,
        route.path,
        route.navigation,
        route.breadcrumb?.title,
        route.authz,
      ]),
    ).toEqual([
      [
        'menuTypes',
        '/hr/types',
        undefined,
        'navigation.types',
        pageAccess('settings.organization.types'),
      ],
      [
        'types',
        '/settings/organization/types',
        undefined,
        'navigation.types',
        pageAccess('settings.organization.types'),
      ],
    ]);
    // Departments keeps its address and its menu entry.
    expect(
      flatten(routes)
        .filter((route) => route.navigation && route.componentLoader)
        .map((route) => route.path),
    ).toEqual([
      '/hr/departments',
      '/hr/members',
      '/hr/leave',
      '/settings/organization/departments',
      '/settings/organization/members',
    ]);
  });

  it('fills a child route’s parameters in either entry, and links to nothing while one is missing', () => {
    const options: OrganizationRouteOptions = {
      settings: { pages: ['plans'] },
      menu: { path: '/hr', pages: ['plans'] },
    };
    const extension = '@example/organization-extension';
    const { routes } = resolve(options, [
      {
        packageName: extension,
        routes: [
          ...defineOrganizationPageRoutes(options, [
            {
              key: 'plans',
              path: '/plans',
              authz: pageAccess('settings.organization.plans') as never,
              navigation: { title: 'navigation.plans', order: 30 },
              componentLoader: page,
              children: [
                {
                  name: 'planDetails',
                  path: ':planId',
                  breadcrumb: { title: 'navigation.plan' },
                  componentLoader: page,
                },
              ],
            },
          ]),
        ],
      },
    ]);
    const link = (pathname: string, params?: Record<string, string>) => {
      const route = resolveOrganizationPageRoute(
        routes,
        'planDetails',
        pathname,
        { packageName: extension },
      );
      return route && fillOrganizationPagePath(route.path, params);
    };
    expect(link('/hr/plans', { planId: 'p 1/2' })).toBe('/hr/plans/p%201%2F2');
    expect(link('/settings/organization/plans', { planId: '7' })).toBe(
      '/settings/organization/plans/7',
    );
    expect(link('/hr/plans')).toBeUndefined();
    expect(link('/hr/plans', { planId: '' })).toBeUndefined();
    // Mounted in neither entry.
    const unmounted = resolve({ settings: false }, [
      {
        packageName: extension,
        routes: [
          ...defineOrganizationPageRoutes({ settings: false }, [
            {
              key: 'plans',
              path: '/plans',
              authz: pageAccess('settings.organization.plans') as never,
              navigation: { title: 'navigation.plans' },
              componentLoader: page,
              children: [
                { name: 'planDetails', path: ':planId', componentLoader: page },
              ],
            },
          ]),
        ],
      },
    ]).routes;
    expect(
      resolveOrganizationPageRoute(unmounted, 'planDetails', '/', {
        packageName: extension,
      }),
    ).toBeUndefined();
    expect(
      fillOrganizationPagePath('/hr/plans/:planId/:tab?', { planId: '7' }),
    ).toBe('/hr/plans/7');
    expect(fillOrganizationPagePath('/hr/files/*', { '*': 'a b/c' })).toBe(
      '/hr/files/a%20b/c',
    );
    expect(fillOrganizationPagePath('/hr/files/*')).toBeUndefined();
    expect(
      fillOrganizationPagePath('/hr/plans/:planId', { planId: '42' }),
    ).toBe('/hr/plans/42');
    // The router would resolve these segments away, so they name no record.
    for (const planId of ['.', '..'])
      expect(
        fillOrganizationPagePath('/hr/plans/:planId', { planId }),
      ).toBeUndefined();
    expect(
      fillOrganizationPagePath('/hr/files/*', { '*': 'a/../b' }),
    ).toBeUndefined();
  });

  it('mounts an extension’s pages and their child routes where the same options say', () => {
    const options: OrganizationRouteOptions = {
      menu: { path: '/hr', parent: `${APP}:hr`, pages: ['members', 'chart'] },
    };
    const { routes } = resolve(options, [
      {
        packageName: '@example/organization-extension',
        routes: [
          ...defineOrganizationPageRoutes(options, [
            {
              key: 'chart',
              path: '/chart',
              authz: pageAccess('settings.organization.chart') as never,
              navigation: { title: 'navigation.chart', order: 30 },
              componentLoader: page,
              children: [
                {
                  name: 'chartPositions',
                  path: 'positions',
                  componentLoader: page,
                },
              ],
            },
          ]),
        ],
      },
    ]);
    expect(
      flatten(routes)
        .filter(
          (route) => route.packageName === '@example/organization-extension',
        )
        .map((route) => [route.name, route.path]),
    ).toEqual([
      ['menuChart', '/hr/chart'],
      ['menuChartPositions', '/hr/chart/positions'],
      ['chart', '/settings/organization/chart'],
      ['chartPositions', '/settings/organization/chart/positions'],
    ]);
    expect(
      resolveOrganizationPageRoute(routes, 'chart', '/hr/members', {
        packageName: '@example/organization-extension',
      })?.path,
    ).toBe('/hr/chart');
  });

  it('refuses a prefix at the root or under the settings surfaces, a repeated page and a path another route holds', () => {
    for (const path of [
      '/',
      '',
      'hr',
      '/settings/hr',
      '/me',
      '/hr/:id',
      '/api',
      '/api/organization',
      '/API/hr',
      '/assets',
      '/runtime-modules/hr',
    ])
      expect(() => organizationRoutes({ menu: { path } })).toThrow(
        /Organization menu path/,
      );
    // Only the leading segment is the server's; similar prefixes are ordinary paths.
    for (const path of ['/apis', '/hr/api', '/asset-register', '/me-too'])
      expect(() => resolve({ menu: { path } })).not.toThrow();
    expect(() =>
      organizationRoutes({
        menu: { path: '/hr', pages: ['members', 'members'] },
      }),
    ).toThrow('Organization menu pages list "members" twice.');
    expect(() =>
      organizationRoutes({ settings: { pages: ['Members!'] } }),
    ).toThrow(/not a page key/);
    expect(() => resolve({ menu: { path: '/hr/leave' } })).not.toThrow();
    expect(() =>
      resolveAppClientContributions([
        {
          packageName: APP,
          source: 'application',
          routes: defineAppRoutes([
            {
              name: 'people',
              path: '/hr/members',
              authz: 'skip',
              componentLoader: page,
            },
          ]),
        },
        {
          packageName: ORGANIZATION,
          routes: [...organizationRoutes({ menu: { path: '/hr' } })],
        },
      ]),
    ).toThrow(
      /Client route path "\/hr\/members" .* conflicts with route "@example\/app:people"/,
    );
  });

  it('refuses to start when the menu group’s own path puts any mounted organization page under a server prefix', async () => {
    const extensionPages: OrganizationPageDefinition[] = [
      {
        key: 'chart',
        path: '/chart',
        authz: pageAccess('settings.organization.chart') as never,
        navigation: { title: 'navigation.chart' },
        componentLoader: page,
      },
      {
        key: 'types',
        path: '/types',
        authz: pageAccess('settings.organization.types') as never,
        breadcrumb: { title: 'navigation.types' },
        componentLoader: page,
      },
    ];
    const start = (groupPath: string, pages: readonly string[]) => {
      const options: OrganizationRouteOptions = {
        settings: false,
        menu: { path: '/hr', parent: '@nocobase/app-testing:hr', pages },
      };
      return renderWithApp(createElement('div'), {
        strictTranslations: false,
        routes: defineAppRoutes([
          {
            name: 'hr',
            path: groupPath,
            navigation: { title: 'navigation.hr' },
            children: [],
          },
          // Another plugin's page under /api is not the organization's concern.
          {
            name: 'apiExplorer',
            path: '/api/explorer',
            authz: 'skip',
            componentLoader: page,
          },
        ]),
        plugins: [
          organization({ routes: options }),
          defineClientPlugin({
            packageName: '@example/organization-extension',
            routes: () => defineOrganizationPageRoutes(options, extensionPages),
          })(),
        ],
      });
    };
    for (const pages of [
      ['chart', 'types'],
      ['members', 'types'],
    ])
      for (const prefix of ['/api', '/assets', '/runtime-modules'])
        await expect(start(prefix, pages)).rejects.toThrow(
          new RegExp(
            `opens at "${prefix}/hr/(${pages.join('|')})", under "${prefix}"`,
          ),
        );
    for (const pages of [
      ['chart', 'types'],
      ['members', 'types'],
    ]) {
      const { app } = await start('/people', pages);
      expect(
        flatten(app.runtime.routes)
          .filter((route) => route.componentLoader && !route.surface)
          .map((route) => route.path),
      ).toEqual(
        expect.arrayContaining(
          pages.map((key) => `/people/hr/${key}`).concat('/api/explorer'),
        ),
      );
    }
  });

  it('names the Departments page by its menu title in the setup note’s link, in every language', async () => {
    for (const [locale, load] of Object.entries(locales)) {
      const { navigation, setup } = (
        (await load()) as { default: OrganizationClientResource }
      ).default;
      expect(
        setup.action.toLocaleLowerCase(locale),
        `${locale}: "${setup.action}" should name "${navigation.departments}"`,
      ).toContain(navigation.departments.toLocaleLowerCase(locale));
    }
  });
});
