import { matchRouteTree } from '@nocobase/app-client';
import { resolveAppClientContributions } from '@nocobase/app-client/plugins';
import { Stamp } from 'lucide-react';
import { describe, expect, it } from 'vitest';

import {
  todoCount,
  useApprovalTodoBadge,
  useCcUnreadBadge,
  usePendingBadge,
  useReturnedBadge,
} from '../../client/hooks/use-task-counts.js';
import approvals from '../../client/plugin.js';
import routes, { adminRoutes, centerRoutes } from '../../client/routes.js';

const DOCUMENTS_VIEW = {
  resource: { type: 'resource', id: 'approvalFlows.documents' },
  action: 'view',
};
const FLOWS_VIEW = {
  resource: { type: 'resource', id: 'approvalFlows.flows' },
  action: 'view',
};

const PAGE_ACCESS = {
  resource: { type: 'page', id: 'settings.approvals' },
  action: 'access',
};

describe('@nocobase/app-plugin-approvals client routes', () => {
  it('opens the todo center to every signed-in person and guards approval management with its page grant', () => {
    expect(centerRoutes.routes[0]).toMatchObject({
      name: 'approvals',
      path: '/approvals',
      auth: 'required',
      authz: 'skip',
    });
    expect(routes).toHaveLength(2);
    const admin = adminRoutes.routes[0];
    expect(admin?.navigation?.icon).toBe(Stamp);
    // The page grant opens the settings item; each tab still needs its own view (ui.md 2).
    expect(admin?.authz).toEqual(PAGE_ACCESS);
    const child = (name: string) =>
      admin?.children?.find((item) => item.name === name);
    expect(child('approvals-admin-flows')).toMatchObject({
      path: 'flows',
      authz: FLOWS_VIEW,
    });
    expect(child('approvals-admin-list')).toMatchObject({
      path: 'items',
      authz: DOCUMENTS_VIEW,
    });
    expect(child('approvals-admin-item')).toMatchObject({
      path: 'items/:id',
      authz: DOCUMENTS_VIEW,
    });
  });

  it('gives the approval center its own sidebar, shows it in the main menu by default and keeps its header button optional', () => {
    const center = centerRoutes.routes[0]!;
    expect(center).toMatchObject({
      navigation: {
        title: 'nav.center',
        order: 100,
        badge: useApprovalTodoBadge,
      },
      sidebar: {
        primaryAction: { routeId: 'approvals-new' },
        footerItems: [
          { routeId: 'approvals-admin', title: 'nav.administration' },
        ],
      },
    });
    expect(center.navigation?.visibility).toBeUndefined();
    expect(approvals().headerActions).toMatchObject([
      {
        name: 'approval-flows-todo',
        placement: 'beforeAccount',
        routeId: '@nocobase/app-plugin-approvals:approvals',
        visibility: 'optional',
      },
    ]);
    // One root: the document page joined the center, so its URL and route name stay.
    expect(centerRoutes.routes).toHaveLength(1);
    const children = center.children ?? [];
    expect(children.map((child) => [child.name, child.path])).toEqual([
      ['approvals-tasks', undefined],
      ['approvals-new', 'new'],
      ['approvals-new-form', 'new/:key'],
      ['approvals-document', ':id'],
    ]);
    const group = children[0]!;
    expect(group.navigation?.title).toBe('nav.groupApprovals');
    expect(
      group.children?.map((child) => [
        child.name,
        child.path,
        child.navigation?.order,
        child.navigation?.badge,
      ]),
    ).toEqual([
      ['approvals-pending', 'pending', 10, usePendingBadge],
      ['approvals-mine', 'mine', 20, useReturnedBadge],
      ['approvals-done', 'done', 30, undefined],
      ['approvals-cc', 'cc', 40, useCcUnreadBadge],
    ]);
    expect(children[1]?.navigation).toMatchObject({
      title: 'center.start.action',
      visibility: 'optional',
    });
  });

  it('opens Waiting for me at /approvals and keeps every center page and its sidebar entry at its own address', () => {
    const { routes: registered } = resolveAppClientContributions([
      {
        packageName: '@nocobase/app-plugin-approvals',
        source: 'plugin',
        routes,
      },
    ]);
    const center = registered.find((route) => route.path === '/approvals');
    expect(center?.defaultChild).toEqual({
      routeId: '@nocobase/app-plugin-approvals:approvals-pending',
      path: '/approvals/pending',
    });
    const trail = (pathname: string) =>
      matchRouteTree(registered, pathname)?.map(({ route }) => route.name);
    // The center's own address renders the center, whose default child then replaces it; the heading group of the
    // lists has no address of its own to take it.
    expect(trail('/approvals')).toEqual(['approvals']);
    expect(
      ['pending', 'mine', 'done', 'cc'].map((box) =>
        trail(`/approvals/${box}`),
      ),
    ).toEqual(
      ['pending', 'mine', 'done', 'cc'].map((box) => [
        'approvals',
        'approvals-tasks',
        `approvals-${box}`,
      ]),
    );
    expect(trail('/approvals/new')).toEqual(['approvals', 'approvals-new']);
    expect(trail('/approvals/new/leave')).toEqual([
      'approvals',
      'approvals-new-form',
    ]);
    expect(trail('/approvals/42')).toEqual(['approvals', 'approvals-document']);
  });

  it('counts vacant seats an extension reports into what waits on the viewer', () => {
    expect(todoCount(undefined)).toBeUndefined();
    expect(todoCount({ pending: 2, ccUnread: 5 })).toBe(2);
    expect(todoCount({ pending: 0, ccUnread: 0, delegatedVacant: 3 })).toBe(3);
    expect(todoCount({ pending: 2, ccUnread: 0, delegatedVacant: 1 })).toBe(3);
  });
});
