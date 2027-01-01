import {
  defineAppRoutes,
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { matchRoutes, type RouteObject } from 'react-router';
import { DEPARTMENT_PAGE } from '../../shared/access.js';
import { describe, expect, it } from 'vitest';

import {
  departmentPageChildren,
  departmentRoutes,
} from '../../client/routes.js';

/** The route id React Router renders for `url`, ranking routes the way the shell's `<Routes>` does. */
function matcher(contributions: readonly AppClientRouteContribution[][]) {
  const { routes } = resolveAppClientContributions(
    contributions.map((routes, index) => ({
      packageName: index ? 'app' : '@nocobase/app-plugin-department',
      routes,
    })),
    { systemSettingsRoutes: true },
  );
  const tree = (list: readonly AppClientRegisteredRoute[]): RouteObject[] =>
    list.map((r) => ({
      id: r.id,
      path: r.path,
      children: r.children ? tree(r.children) : undefined,
    }));
  const objects = tree(routes);
  return (url: string) => matchRoutes(objects, url)?.at(-1)?.route.id;
}

/** Each contribution's routes, with whether the entry is mounted. */
function entries(contributions: readonly AppClientRouteContribution[]) {
  return contributions.flatMap((contribution) =>
    contribution.routes.map((route) => ({
      parent: contribution.parent,
      name: route.name,
      path: 'path' in route ? route.path : undefined,
      disabled: 'disabled' in contribution && contribution.disabled === true,
      children: (route.children ?? []).map((child) => child.name),
    })),
  );
}

describe('department routes', () => {
  it('mount both pages as tabs of System settings › Departments by default, with their dialogs as child routes', () => {
    const mounted = entries(departmentRoutes()).filter(
      (entry) => !entry.disabled,
    );
    expect(
      mounted.map((entry) => [entry.parent, entry.name, entry.path]),
    ).toEqual([
      ['systemSettings', 'department', undefined],
      ['systemSettings', 'members', '/department/members'],
      ['systemSettings', 'jobTitles', '/department/job-titles'],
      ['systemSettings', 'notFound', '/department/:page'],
    ]);
    expect(mounted[1]?.children).toEqual([
      'membersDepartmentCreate',
      'membersDepartmentRemove',
      'membersDepartment',
      'membersAdd',
      'membersEdit',
      'membersAction',
    ]);
  });

  it('name the module, not its tabs, in the breadcrumb of System settings', () => {
    const { routes } = resolveAppClientContributions([
      {
        packageName: '@nocobase/app-plugin-department',
        routes: departmentRoutes(),
      },
    ]);
    const all = (
      list: readonly AppClientRegisteredRoute[],
    ): readonly AppClientRegisteredRoute[] =>
      list.flatMap((route) => [route, ...all(route.children ?? [])]);
    expect(
      all(routes)
        .filter((route) => route.breadcrumb)
        .map((route) => [route.name, route.kind]),
    ).toEqual([['department', 'module']]);
  });

  it('copy the chosen pages into the business menu under their own route names', () => {
    const mounted = entries(
      departmentRoutes({
        routes: {
          settings: { pages: ['jobTitles'] },
          menu: { path: '/hr/', pages: ['members'] },
        },
      }),
    ).filter((entry) => !entry.disabled);
    expect(mounted.map((entry) => [entry.name, entry.path])).toEqual([
      ['department', undefined],
      ['menuMembers', '/hr/members'],
      ['jobTitles', '/department/job-titles'],
      ['notFound', '/department/:page'],
      ['menuNotFound', '/hr/:page'],
    ]);
    expect(mounted[1]?.children).toContain('menuMembersAdd');
  });

  it('retains page and child permissions when mounting both entries', () => {
    const contributions = departmentRoutes({
      routes: { menu: { path: '/hr', pages: ['members', 'jobTitles'] } },
    });
    const menu = contributions.filter((entry) => entry.parent === 'app');
    expect(menu).toHaveLength(3);
    for (const entry of menu) {
      const route = entry.routes[0]!;
      const settings = contributions.find(
        (other) =>
          other.parent === 'systemSettings' &&
          other.routes[0]?.name.toLowerCase() ===
            route.name.slice(4).toLowerCase(),
      )!.routes[0]!;
      for (const mounted of [route, settings])
        expect(mounted).toMatchObject({
          auth: 'required',
          authz: DEPARTMENT_PAGE,
        });
      expect(route.componentLoader).toBe(settings.componentLoader);
      expect(
        route.children?.map((child) =>
          'authz' in child ? child.authz : undefined,
        ),
      ).toEqual(
        settings.children?.map((child) =>
          'authz' in child ? child.authz : undefined,
        ),
      );
    }
  });

  it('give an application route the page drawers with their titles in this plugin', () => {
    const children = departmentPageChildren('jobTitles');
    expect(children.map((child) => child.name)).toEqual([
      'jobTitlesCreate',
      'jobTitlesEdit',
    ]);
    expect(children[0]?.presentation).toEqual({
      kind: 'dialog',
      title: 'jobTitle.add',
      namespace: '@nocobase/app-plugin-department',
    });
    expect(() => departmentPageChildren('chart' as never)).toThrow(
      /choose "members" or "jobTitles"/,
    );
  });

  it('refuse menu paths the shell or the server owns', () => {
    for (const path of ['/', '/settings/hr', '/api', 'hr', '/hr/:id'])
      expect(() =>
        departmentRoutes({ routes: { menu: { path, pages: ['members'] } } }),
      ).toThrow(/Department menu path/);
  });

  it('answer unknown addresses inside each mounted entry with the module not-found page, below every real page', () => {
    const page = async () => ({ default: () => null });
    const at = matcher([
      [
        ...departmentRoutes({
          routes: {
            settings: { pages: ['members'] },
            menu: { path: '/hr/', pages: ['members'] },
          },
        }),
      ],
      // The application reuses the path of the page it left out of the menu.
      [
        defineAppRoutes([
          {
            name: 'hrJobTitles',
            path: '/hr/job-titles',
            auth: 'required',
            authz: 'skip',
            componentLoader: page,
          },
        ]),
      ],
    ]);
    const ns = '@nocobase/app-plugin-department';
    expect(at('/settings/department/members')).toBe(`${ns}:members`);
    expect(at('/settings/department/members/add')).toBe(`${ns}:membersAdd`);
    expect(at('/settings/department/changes')).toBe(`${ns}:notFound`);
    expect(at('/settings/department/job-titles')).toBe(`${ns}:notFound`);
    expect(at('/hr/members')).toBe(`${ns}:menuMembers`);
    expect(at('/hr/job-titles')).toBe('app:hrJobTitles');
    expect(at('/hr/changes')).toBe(`${ns}:menuNotFound`);
    expect(at('/department/changes')).toBeUndefined();

    const unmounted = matcher([
      [...departmentRoutes({ routes: { settings: false } })],
    ]);
    expect(unmounted('/settings/department/changes')).toBeUndefined();
    expect(unmounted('/department/changes')).toBeUndefined();
  });
});
