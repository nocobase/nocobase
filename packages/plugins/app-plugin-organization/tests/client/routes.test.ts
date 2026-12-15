import {
  defineAppRoutes,
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client';
import { expect, it } from 'vitest';

import {
  ORGANIZATION_ROUTES,
  organizationRoutes,
} from '../../client/routes.js';

function flatten(
  routes: readonly AppClientRegisteredRoute[],
): AppClientRegisteredRoute[] {
  return routes.flatMap((route) => [route, ...flatten(route.children ?? [])]);
}

// An extension replaces both pages by these ids, so their ids, paths and permission are a public contract.
it('declares both pages in an Organization category, each behind its own page access', () => {
  const { routes } = resolveAppClientContributions([
    {
      packageName: '@example/app',
      source: 'application',
      routes: defineAppRoutes([
        {
          name: 'home',
          path: '/',
          authz: 'skip',
          componentLoader: async () => ({ default: () => null }),
        },
      ]),
    },
    {
      packageName: '@nocobase/app-plugin-organization',
      routes: [organizationRoutes],
    },
  ]);
  const all = flatten(routes);
  expect(all.find((route) => route.category === 'organization')).toMatchObject({
    kind: 'category',
  });
  for (const [id, path, page] of [
    [
      ORGANIZATION_ROUTES.departments,
      '/settings/organization/departments',
      'settings.organization.departments',
    ],
    [
      ORGANIZATION_ROUTES.members,
      '/settings/organization/members',
      'settings.organization.members',
    ],
  ] as const)
    expect(all.find((route) => route.id === id)).toMatchObject({
      path,
      authz: { resource: { type: 'page', id: page }, action: 'access' },
    });
});
