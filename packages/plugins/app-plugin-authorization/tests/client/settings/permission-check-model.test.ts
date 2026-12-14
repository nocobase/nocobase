import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { expect, it } from 'vitest';

import {
  checkObject,
  consistencyIssues,
  decisionKey,
  describeScopeFilter,
  effectiveValue,
  overviewChecks,
  scopeDetails,
  scopeLayers,
  untitledPages,
  unexposedResources,
} from '../../../client/settings/permission-check-model.js';
import type { PermissionWorkspace } from '../../../client/settings/permissions-model.js';

it('reads a data scope in one line and leaves out the operand of an operator that takes none', () => {
  const condition = (path: string, operator: string, value?: unknown) => ({
    kind: 'condition',
    path: [path],
    operator,
    ...(value === undefined ? {} : { value }),
  });
  expect(
    describeScopeFilter(
      {
        kind: 'group',
        logic: 'or',
        items: [
          condition('ownerId', '$eq', 'u1'),
          {
            kind: 'group',
            logic: 'and',
            items: [
              condition('teamId', '$in', ['t1']),
              condition('closedAt', '$empty'),
            ],
          },
        ],
      },
      { $empty: 'Is empty' },
    ),
  ).toBe('ownerId = "u1" or (teamId in ["t1"] and closedAt Is empty)');
  // Without a name for it, the operator still shows, and never an `undefined` operand.
  expect(describeScopeFilter(condition('ownerId', '$empty'))).toBe(
    'ownerId $empty',
  );
});

const binding = (type: string, id: string, action: string, view = false) => ({
  resource: { type, id },
  action,
  view,
  scopes: [],
});
const decision = (effect: 'permit' | 'conditional' | 'deny') => ({
  effect,
  reasons: [],
});

/**
 * A workspace as the role editor builds it: Orders listed on the Orders page, Invoices on no page that opens, and a
 * settings page opening with Users' View.
 */
const workspace: PermissionWorkspace = {
  menus: [
    {
      id: 'menu:orders',
      label: 'Orders',
      uses: { primary: ['resource:orders'] },
    },
    {
      id: 'menu:invoices',
      label: 'Invoices',
      uses: { primary: ['resource:invoices'] },
    },
    { id: 'menu:home', label: 'Home', public: true },
  ],
  objects: [
    {
      id: 'resource:orders',
      label: 'Orders',
      actions: [
        {
          id: 'orders.view',
          label: 'View',
          view: true,
          scopes: [{ id: 'order', options: [{ value: 'all', label: 'All' }] }],
        },
        { id: 'orders.delete', label: 'Delete', risk: 'high' },
        { id: 'orders.reset', label: 'Reset', humanOnly: 'People only' },
      ],
    },
    {
      id: 'resource:invoices',
      label: 'Invoices',
      actions: [{ id: 'invoices.view', label: 'View', view: true }],
    },
  ],
  settings: [
    {
      id: 'admin:users',
      label: 'Users',
      objects: [
        {
          id: 'page:settings.users',
          label: 'Users',
          actions: [{ id: 'users.page', label: 'Enter page', view: true }],
        },
        {
          id: 'resource:users',
          label: 'Users',
          actions: [{ id: 'users.view', label: 'View users', view: true }],
        },
      ],
      defaults: ['users.view'],
    },
  ],
  bindings: new Map([
    ['orders.view', binding('resource', 'orders', 'view', true)],
    ['orders.delete', binding('resource', 'orders', 'delete')],
    ['orders.reset', binding('resource', 'orders', 'reset')],
    ['invoices.view', binding('resource', 'invoices', 'view', true)],
    ['users.page', binding('page', 'settings.users', 'access', true)],
    ['users.view', binding('resource', 'users', 'view', true)],
  ]),
  menuPages: new Map([
    ['menu:orders', ['orders']],
    ['menu:invoices', ['invoices']],
  ]),
  menuDefaults: {},
};

it('asks about every page and action once, and about no page for a credential', () => {
  const extra = [
    {
      type: 'resource',
      id: 'portal.tickets',
      title: 'Tickets',
      actions: [{ name: 'view', title: 'View' }],
    },
  ];
  const keys = (checks: ReturnType<typeof overviewChecks>) =>
    checks.map((check) => decisionKey(check.resource, check.action));
  expect(keys(overviewChecks(workspace, extra, false))).toEqual([
    'page:orders.access',
    'page:invoices.access',
    'resource:orders.view',
    'resource:orders.delete',
    'resource:orders.reset',
    'resource:invoices.view',
    'page:settings.users.access',
    'resource:users.view',
    'resource:portal.tickets.view',
  ]);
  expect(
    keys(overviewChecks(workspace, extra, true)).some((key) =>
      key.startsWith('page:'),
    ),
  ).toBe(false);
});

it('reads decisions as the editor’s value and points out both kinds of contradiction', () => {
  const decisions = new Map([
    ['page:orders.access', decision('permit')],
    ['page:invoices.access', decision('deny')],
    ['resource:orders.view', decision('deny')],
    ['resource:invoices.view', decision('conditional')],
    ['page:settings.users.access', decision('permit')],
    ['resource:users.view', decision('deny')],
  ]);
  const value = effectiveValue(workspace, decisions);
  expect(value).toEqual({
    menus: ['menu:orders'],
    grants: { 'invoices.view': {}, 'users.page': {} },
  });
  expect(consistencyIssues(workspace, value)).toEqual([
    {
      kind: 'empty-page',
      page: 'Orders',
      object: 'Orders',
      action: 'View',
      target: { resource: { type: 'resource', id: 'orders' }, action: 'view' },
    },
    {
      kind: 'unreachable',
      object: 'Invoices',
      pages: ['Invoices'],
      target: {
        resource: { type: 'resource', id: 'invoices' },
        action: 'view',
      },
    },
    {
      kind: 'empty-page',
      page: 'Users',
      object: 'Users',
      action: 'View users',
      target: { resource: { type: 'resource', id: 'users' }, action: 'view' },
    },
  ]);
  // Viewing users without the page open: the operation has no page to be used on.
  expect(
    consistencyIssues(workspace, {
      menus: ['menu:orders'],
      grants: { 'orders.view': {}, 'users.view': {} },
    }),
  ).toEqual([
    {
      kind: 'unreachable',
      object: 'Users',
      pages: ['Users'],
      target: { resource: { type: 'resource', id: 'users' }, action: 'view' },
    },
  ]);
});

it('shows an object without scope selects, and keeps a person’s actions off for a credential', () => {
  const [orders] = workspace.objects;
  const member = checkObject(orders!, workspace, false);
  expect(member.actions.map((action) => action.scopes)).toEqual([
    undefined,
    undefined,
    undefined,
  ]);
  expect(member.actions.some((action) => action.managed)).toBe(false);
  const key = checkObject(orders!, workspace, true);
  expect(key.actions.find((action) => action.id === 'orders.reset')).toEqual(
    expect.objectContaining({ managed: true, humanOnly: 'People only' }),
  );
  // A key never opens a page, so a settings page's entry is not listed for it.
  expect(
    checkObject(workspace.settings[0]!.objects[0]!, workspace, true).actions,
  ).toEqual([]);
});

it('explains a resource’s data scope by layer, restrictions included', () => {
  const selection = (code: string, plugin: string, id: string) => ({
    code,
    message: `${plugin}:${id}`,
    details: {
      source: { plugin, id },
      selection: { type: 'recordAccess', key: 'mine' },
    },
  });
  const details = scopeDetails({
    effect: 'conditional',
    conditions: {
      type: 'resource',
      checks: [
        {
          resource: { type: 'database.collection', id: 'user' },
          action: 'read',
          decision: {
            effect: 'conditional',
            conditions: {
              type: 'database',
              scope: {
                root: {
                  kind: 'condition',
                  path: ['id'],
                  operator: '$eq',
                  value: 'u1',
                },
              },
            },
            reasons: [
              selection('SELECTION_EXPANDED', 'permission-sets', 'support'),
              selection('SELECTION_EXPANDED', 'sharing-rules', 'admins'),
              selection('SELECTION_RESTRICTED', 'restriction-rules', 'hide'),
            ],
          },
        },
      ],
    },
    reasons: [],
  });
  expect(details).toHaveLength(1);
  expect(details[0]!.conditions).toBe('id = "u1"');
  expect(
    scopeLayers(details[0]!).map(({ layer, entries }) => [
      layer,
      entries.map((entry) => `${entry.effect}:${entry.source.id}`),
    ]),
  ).toEqual([
    ['role', ['expand:support']],
    ['defaultAccess', []],
    ['sharingRules', ['expand:admins']],
    ['restrictionRules', ['restrict:hide']],
  ]);
});

it('finds pages named only by their path and resources no tab lists', () => {
  const route = (
    name: string,
    page: string,
    extra: Partial<AppClientRegisteredRoute> = {},
  ) =>
    ({
      name,
      path: `/${name}`,
      packageName: 'app',
      source: 'application',
      componentLoader: () => Promise.resolve({ default: () => null }),
      authz: { resource: { type: 'page', id: page }, action: 'access' },
      ...extra,
    }) as unknown as AppClientRegisteredRoute;
  expect(
    untitledPages(
      [
        route('reports', 'reports'),
        route('named', 'named', { navigation: { title: 'Named' } }),
        route('titled', 'titled'),
      ],
      { titled: 'Titled' },
    ),
  ).toEqual([{ page: 'reports', path: '/reports' }]);
  const catalog = {
    sections: [
      {
        name: 'business',
        title: 'Business',
        order: 0,
        subsections: [
          {
            name: 'other',
            title: 'Other',
            resources: [
              ...['orders', 'legacy', 'portal'].map((id) => ({
                type: 'resource',
                id,
                title: id,
                actions: [{ name: 'view', title: 'View' }],
              })),
              { type: 'resource', id: 'empty', title: 'Empty', actions: [] },
            ],
          },
        ],
      },
    ],
    recordAccess: [],
    subjectTypes: [],
    collections: [],
  };
  expect(
    unexposedResources(
      catalog,
      workspace,
      (resource) => resource.id === 'portal',
    ).map((resource) => resource.id),
  ).toEqual(['legacy']);
});
