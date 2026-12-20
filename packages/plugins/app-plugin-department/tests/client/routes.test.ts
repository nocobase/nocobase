import type { AppClientRouteContribution } from '@nocobase/app-client/plugins';
import { describe, expect, it } from 'vitest';

import {
  departmentPageChildren,
  departmentRoutes,
} from '../../client/routes.js';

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
      ['systemSettings', 'positions', '/department/positions'],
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

  it('copy the chosen pages into the business menu under their own route names', () => {
    const mounted = entries(
      departmentRoutes({
        routes: {
          settings: { pages: ['positions'] },
          menu: { path: '/hr/', pages: ['members'] },
        },
      }),
    ).filter((entry) => !entry.disabled);
    expect(mounted.map((entry) => [entry.name, entry.path])).toEqual([
      ['department', undefined],
      ['menuMembers', '/hr/members'],
      ['positions', '/department/positions'],
    ]);
    expect(mounted[1]?.children).toContain('menuMembersAdd');
  });

  it('give an application route the page drawers with their titles in this plugin', () => {
    const children = departmentPageChildren('positions');
    expect(children.map((child) => child.name)).toEqual([
      'positionsCreate',
      'positionsEdit',
    ]);
    expect(children[0]?.presentation).toEqual({
      kind: 'dialog',
      title: 'position.add',
      namespace: '@nocobase/app-plugin-department',
    });
    expect(() => departmentPageChildren('chart' as never)).toThrow(
      /choose "members" or "positions"/,
    );
  });

  it('refuse menu paths the shell or the server owns', () => {
    for (const path of ['/', '/settings/hr', '/api', 'hr', '/hr/:id'])
      expect(() =>
        departmentRoutes({ routes: { menu: { path, pages: ['members'] } } }),
      ).toThrow(/Department menu path/);
  });
});
