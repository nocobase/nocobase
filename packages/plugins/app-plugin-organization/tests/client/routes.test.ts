import {
  defineAppRoutes,
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
  type AppClientRouteContribution,
} from '@nocobase/app-client';
import { describe, expect, it } from 'vitest';

import { resolveOrganizationPageRoute } from '../../client/lib/page-links.js';
import {
  defineOrganizationPageRoutes,
  ORGANIZATION_MENU_ROUTES,
  ORGANIZATION_ROUTES,
  organizationRoutes,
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
  it('keeps both pages in System settings › Organization by default, ordered 150, each behind its own page access', () => {
    const all = flatten(resolve().routes);
    expect(
      all.find((route) => route.category === 'organization'),
    ).toMatchObject({ kind: 'category', navigation: { order: 150 } });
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
      resolveOrganizationPageRoute(
        routes,
        'chart',
        '/hr/members',
        '@example/organization-extension',
      )?.path,
    ).toBe('/hr/chart');
  });

  it('refuses a prefix at the root or under the settings surfaces, a repeated page and a path another route holds', () => {
    for (const path of ['/', '', 'hr', '/settings/hr', '/me', '/hr/:id'])
      expect(() => organizationRoutes({ menu: { path } })).toThrow(
        /Organization menu path/,
      );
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
});
