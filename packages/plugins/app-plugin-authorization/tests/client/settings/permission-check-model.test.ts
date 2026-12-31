import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { expect, it } from 'vitest';

import {
  checkObject,
  checkTargets,
  consistencyIssues,
  decidedGrants,
  decisionKey,
  describeScopeFilter,
  effectiveValue,
  overviewChecks,
  scopeDetails,
  scopeLayers,
  untitledPages,
  unexposedResources,
  unlimitedReach,
} from '../../../client/settings/permission-check-model.js';
import type { PermissionValue } from '../../../client/components/permission-editor-model.js';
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

it('reports a page of several objects once, and only while none of them can be viewed', () => {
  const desk: PermissionWorkspace = {
    ...workspace,
    menus: [
      {
        id: 'menu:desk',
        label: 'Service desk',
        uses: { primary: ['resource:orders', 'resource:invoices'] },
      },
    ],
  };
  const issues = (grants: PermissionValue['grants']) =>
    consistencyIssues(desk, { menus: ['menu:desk'], grants });
  expect(issues({})).toEqual([
    {
      kind: 'empty-page',
      page: 'Service desk',
      object: 'Orders',
      action: 'View',
      target: { resource: { type: 'resource', id: 'orders' }, action: 'view' },
    },
  ]);
  expect(issues({ 'invoices.view': {} })).toEqual([]);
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
  // A key's own limit is a layer of its own, after the four, and never read as a role's scope.
  const keyed = scopeLayers({
    ...details[0]!,
    selections: [
      ...details[0]!.selections,
      {
        effect: 'restrict',
        source: { plugin: 'key-scope', id: 'k1' },
        selection: { type: 'records', ids: ['p1', 'p2'] },
      },
    ],
  });
  expect(keyed.map(({ layer }) => layer)).toEqual([
    'role',
    'defaultAccess',
    'sharingRules',
    'restrictionRules',
    'keyScope',
  ]);
  expect(keyed[0]!.entries.map((entry) => entry.source.id)).toEqual([
    'support',
  ]);
  expect(keyed[4]!.entries.map((entry) => entry.source.id)).toEqual(['k1']);
});

it('checks every object a settings page links, and every page linking an object', () => {
  const page = (id: string, label: string, links: readonly string[]) => ({
    id: `admin:${id}`,
    label,
    objects: [
      {
        id: `page:settings.${id}`,
        label,
        actions: [{ id: `${id}.page`, label: 'Enter page', view: true }],
      },
      ...links.map((link) => linkedObjects[link]!),
    ],
  });
  const linkedObjects: Record<string, PermissionWorkspace['objects'][number]> =
    {
      users: {
        id: 'resource:users',
        label: 'Users',
        actions: [
          { id: 'users.view', label: 'View users', view: true },
          { id: 'users.update', label: 'Edit users' },
        ],
      },
      policies: {
        id: 'resource:policies',
        label: 'Policies',
        actions: [{ id: 'policies.update', label: 'Edit policies' }],
      },
      teams: {
        id: 'resource:teams',
        label: 'Teams',
        actions: [{ id: 'teams.view', label: 'View teams', view: true }],
      },
    };
  // Users and Audit both link users; Profile lists policies for reference only (`linkPage: false`). No `defaultFor`.
  const settingsWorkspace: PermissionWorkspace = {
    ...workspace,
    menus: [],
    objects: [],
    settings: [
      page('users', 'Users', ['users']),
      page('audit', 'Audit', ['users']),
      {
        ...page('profile', 'Profile', ['policies']),
        unlinked: ['resource:policies'],
      },
    ],
    bindings: new Map([
      ['users.page', binding('page', 'settings.users', 'access', true)],
      ['audit.page', binding('page', 'settings.audit', 'access', true)],
      ['profile.page', binding('page', 'settings.profile', 'access', true)],
      ['users.view', binding('resource', 'users', 'view', true)],
      ['users.update', binding('resource', 'users', 'update')],
      ['policies.update', binding('resource', 'policies', 'update')],
    ]),
    menuPages: new Map(),
  };
  const issues = (grants: readonly string[]) =>
    consistencyIssues(settingsWorkspace, {
      menus: [],
      grants: Object.fromEntries(grants.map((id) => [id, {}])),
    });
  // The Users page opens without View on users: it opens empty.
  expect(issues(['users.page'])).toEqual([
    {
      kind: 'empty-page',
      page: 'Users',
      object: 'Users',
      action: 'View users',
      target: { resource: { type: 'resource', id: 'users' }, action: 'view' },
    },
  ]);
  // Audit opens and lists users: they are reachable though Users stays closed.
  expect(issues(['audit.page', 'users.view', 'users.update'])).toEqual([]);
  // Neither page opens: every page linking users is named.
  expect(issues(['users.update', 'policies.update'])).toEqual([
    {
      kind: 'unreachable',
      object: 'Users',
      pages: ['Users', 'Audit'],
      target: {
        resource: { type: 'resource', id: 'users' },
        action: 'update',
      },
    },
  ]);

  // A page of several objects with a default shows something with any one of them; without a default it needs each.
  const directory = (
    grants: readonly string[],
    defaults: readonly string[] = ['users.view'],
  ) =>
    consistencyIssues(
      {
        ...settingsWorkspace,
        settings: [
          {
            ...page('directory', 'Directory', ['users', 'teams']),
            ...(defaults.length ? { defaults } : {}),
          },
        ],
        bindings: new Map([
          ...settingsWorkspace.bindings,
          [
            'directory.page',
            binding('page', 'settings.directory', 'access', true),
          ],
          ['teams.view', binding('resource', 'teams', 'view', true)],
        ]),
      },
      {
        menus: [],
        grants: Object.fromEntries(grants.map((id) => [id, {}])),
      },
    ).map((issue) => [issue.kind, issue.object]);
  expect(directory(['directory.page', 'users.view'])).toEqual([]);
  expect(directory(['directory.page', 'teams.view'])).toEqual([]);
  expect(directory(['directory.page'])).toEqual([['empty-page', 'Users']]);
  expect(directory(['directory.page', 'teams.view'], [])).toEqual([
    ['empty-page', 'Users'],
  ]);
});

it('offers a menu opening several pages once, and gives extension tabs what is allowed', () => {
  const menus: PermissionWorkspace = {
    ...workspace,
    menus: [{ id: 'menu:reports', label: 'Reports' }],
    menuPages: new Map([['menu:reports', ['reports.list', 'reports.board']]]),
  };
  const [pages] = checkTargets(menus, {
    credential: false,
    labels: {
      menus: 'Pages',
      objects: 'Objects',
      settings: 'Settings',
      access: 'Open',
    },
    tabs: [],
    text: String,
  });
  expect(pages!.targets).toEqual([
    {
      key: 'page:reports.list',
      resource: { type: 'page', id: 'reports.list' },
      alternatives: [{ type: 'page', id: 'reports.board' }],
      label: 'Reports',
      actions: [{ name: 'access', label: 'Open' }],
    },
  ]);
  const tickets = {
    type: 'resource',
    id: 'portal.tickets',
    title: 'Tickets',
    actions: [
      { name: 'reply', title: 'Reply' },
      { name: 'close', title: 'Close' },
    ],
  };
  expect(
    decidedGrants(
      [tickets, { ...tickets, id: 'portal.faq' }],
      new Map([
        ['resource:portal.tickets.reply', decision('conditional')],
        ['resource:portal.tickets.close', decision('deny')],
      ]),
    ),
  ).toEqual([
    {
      resource: { type: 'resource', id: 'portal.tickets' },
      actions: [{ action: 'reply' }],
    },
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

it('tells unrestricted and unlimited database decisions from ones a scope or the fields limit', () => {
  const database = (
    scope: unknown,
    allFields: boolean,
    code = 'GRANT_MATCHED',
  ) => ({
    effect: 'conditional' as const,
    conditions: { type: 'database', scope, allFields },
    reasons: [{ code, message: code }],
  });
  expect(unlimitedReach(database(true, true, 'UNRESTRICTED_ACCESS'))).toBe(
    'unrestricted',
  );
  expect(unlimitedReach(database(true, true))).toBe('everything');
  expect(unlimitedReach(database(true, false))).toBeUndefined();
  expect(unlimitedReach(database({ root: {} }, true))).toBeUndefined();
  expect(unlimitedReach({ effect: 'permit', reasons: [] })).toBeUndefined();
});
