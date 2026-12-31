// @vitest-environment node
import {
  appClientLocales,
  item,
  resolveSettingsMenu,
  submenu,
} from '@nocobase/app-client';
import { describe, expect, it } from 'vitest';
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  resolveAppClientContributions,
  SYSTEM_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';
import type {
  AuthorizationOptionsResponse,
  LocalizedText,
  PermissionGrant,
} from '../../../client/index.js';
import { authorizationSettingsRoutes } from '../../../client/routes.js';
import {
  defaultPermissionPageCatalog,
  permissionSettingsMenu,
} from '../../../client/settings/page-catalog.js';
import { permissionWorkspace } from '../../../client/settings/permission-workspace.js';
import {
  settingsMenuCatalog,
  settingsMenuSlots,
} from '../../../client/settings/settings-menu-slots.js';
import type { PermissionWorkspaceSelection } from '../../../client/settings/workspace-selection.js';
import {
  CUSTOM_FILTER,
  NO_SCOPE,
  applyFilter,
  copyFollowed,
  draftFromGrants,
  filterKey,
  grantsFromDraft,
  permissionRowId,
  sameGrants,
  unconfiguredFilter,
  withConfiguredFilters,
} from '../../../client/settings/permissions-model.js';
import {
  applyQuickSet,
  settingsPageObject,
  menusUsing,
  dependentsOf,
  narrowerOptions,
  permissionChanges,
  setActionEnabled,
  setScopeValue,
  type PermissionGrants,
  type PermissionValue,
} from '../../../client/components/permission-editor-model.js';
import pluginEnUS from '../../../client/locales/en-US.js';
import {
  lapsedGrants,
  withoutLapsed,
} from '../../../client/settings/lapsed-grants.js';
import { appWords, settingsRoutes } from '../../helpers/settings-fixture.js';

// The words of this plugin's pages and of the application's own routes, as one lookup.
const enUS = {
  ...pluginEnUS,
  navigation: appWords['en-US'].navigation,
  settings: { ...pluginEnUS.settings, ...appWords['en-US'].settings },
};

/** The application's home page, which everyone signed in may open. */
const home = defineAppRoutes([
  {
    name: 'home',
    path: '/',
    authz: 'skip',
    navigation: { title: 'navigation.home' },
    componentLoader: async () => ({ default: () => null }),
  },
]);

/** A settings page another plugin guards with a page grant, as the capability guide does. */
const GUIDE_ACCESS = {
  resource: { type: 'page', id: 'fixture-guide' },
  action: 'access',
} as const;
const guide = defineSystemSettingsRoutes([
  {
    parent: SYSTEM_SETTINGS_CATEGORIES.system,
    name: 'fixtureGuide',
    path: '/guide',
    auth: 'required',
    authz: GUIDE_ACCESS,
    navigation: { title: 'Fixture guide' },
    componentLoader: async () => ({ default: () => null }),
  },
]);

const appClientEnUS = (
  (await appClientLocales['en-US']!()) as { readonly default: object }
).default;
const find = (resources: object, key: string): unknown =>
  key
    .split('.')
    .reduce<unknown>(
      (value, part) =>
        value && typeof value === 'object'
          ? Reflect.get(value, part)
          : undefined,
      resources,
    );
const lookup = (key: string): unknown =>
  find(enUS, key) ?? find(appClientEnUS, key);
const words = {
  text: (value: LocalizedText): string =>
    typeof value === 'string'
      ? value
      : String(lookup(value.key) ?? value.defaultValue ?? value.key),
  t: (key: string, values?: Record<string, unknown>): string =>
    String(lookup(key) ?? key).replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
      String(values?.[name] ?? ''),
    ),
};

const scope = (key: string, collection: string, defaultValue = '') => ({
  key,
  collection,
  title: key,
  fields: ['ownerId'],
  recordAccess: ['allRecords', 'customFilter', 'department', 'own'],
  defaultValue,
});

const source = {
  sections: [
    {
      name: 'business',
      title: 'Business operations',
      order: 100,
      subsections: [
        {
          name: 'fixtureContracts',
          title: 'Contracts',
          resources: [
            {
              type: 'composite',
              id: 'contracts',
              title: 'Contracts',
              actions: [
                { name: 'view', title: 'View' },
                { name: 'update', title: 'Edit' },
                { name: 'approve', title: 'Approve' },
                {
                  name: 'refund',
                  title: 'Refund',
                  description: {
                    key: 'refund.help',
                    defaultValue: 'Returns funds to the customer.',
                  },
                },
                { name: 'sign', title: 'Sign' },
              ],
              dataScopes: {
                view: [scope('records', 'contracts', 'own')],
                update: [scope('records', 'contracts')],
                approve: [
                  scope('records', 'contracts'),
                  scope('departments', 'departments'),
                ],
                // Signing also reads the contract's contacts, another object's records.
                sign: [
                  scope('records', 'contracts'),
                  scope('signers', 'contacts', 'own'),
                ],
              },
            },
            {
              type: 'composite',
              id: 'contract-contacts',
              title: 'Contacts',
              actions: [
                { name: 'view', title: 'View' },
                { name: 'update', title: 'Edit' },
              ],
              dataScopes: {
                view: [scope('records', 'contacts')],
                update: [scope('records', 'contacts')],
              },
            },
          ],
        },
      ],
    },
    {
      name: 'administration',
      title: 'Administration',
      order: 200,
      subsections: [
        {
          name: 'authorization',
          title: 'Authorization',
          resources: [
            {
              type: 'settings',
              id: 'fixture-personal',
              title: 'Personal tools',
              actions: [
                {
                  name: 'create',
                  title: 'Create personal tool',
                  risk: 'high',
                  description: 'Allows running custom tools.',
                },
              ],
            },
            {
              type: 'resource',
              id: 'authorization.roles',
              surface: 'settings',
              pageLinks: ['settings.roles'],
              title: 'Roles',
              actions: [
                { name: 'view', title: 'View', defaultFor: ['settings.roles'] },
                {
                  name: 'edit',
                  title: 'Edit',
                  risk: 'high',
                  requires: ['view'],
                },
              ],
            },
            {
              type: 'settings',
              id: 'authorization.default-access',
              title: 'Default access',
              actions: [
                { name: 'read', title: 'Read' },
                { name: 'create', title: 'Create' },
              ],
            },
            {
              type: 'resource',
              id: 'users',
              surface: 'settings',
              pageLinks: ['settings.users'],
              title: 'Users',
              actions: [
                {
                  name: 'view',
                  title: 'View users',
                  risk: 'sensitive',
                  description: 'Lists user accounts.',
                },
                {
                  name: 'assignRole',
                  title: 'Assign roles',
                  risk: 'high',
                  requires: ['view'],
                },
                {
                  name: 'delete',
                  title: 'Delete',
                  risk: 'high',
                  requires: ['view'],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  recordAccess: [
    { key: 'allRecords', title: 'All records' },
    { key: 'customFilter', title: 'Custom filter' },
    { key: 'department', title: 'Their department' },
    { key: 'own', title: 'Their own' },
  ],
  subjectTypes: [],
  // Registered with `authz.database.collections.add`; the server titles untitled scopes only with their keys.
  collections: [
    { name: 'contracts', title: 'Contract records', fields: ['ownerId'] },
    { name: 'departments', title: 'Departments', fields: ['ownerId'] },
  ],
} as unknown as AuthorizationOptionsResponse;

const business = defineAppRoutes([
  {
    name: 'fixtureSales',
    navigation: { title: 'Fixture sales' },
    children: [
      {
        name: 'fixtureContracts',
        path: '/fixture-contracts',
        authz: {
          resource: { type: 'page', id: 'contracts' },
          action: 'access',
        },
        navigation: { title: 'Fixture contracts' },
        componentLoader: async () => ({ default: () => null }),
        children: [
          {
            name: 'fixtureContractDetails',
            authz: {
              resource: { type: 'page', id: 'contract-detail' },
              action: 'access',
            },
            path: ':id',
            componentLoader: async () => ({ default: () => null }),
          },
        ],
      },
      {
        name: 'fixtureReports',
        path: '/fixture-reports',
        authz: {
          resource: { type: 'page', id: 'fixture-reports' },
          action: 'access',
        },
        navigation: { title: 'Fixture reports' },
        componentLoader: async () => ({ default: () => null }),
      },
      {
        name: 'fixtureHelp',
        path: '/fixture-help',
        authz: 'skip',
        navigation: { title: 'Fixture help' },
        componentLoader: async () => ({ default: () => null }),
      },
    ],
  },
]);

const selection: PermissionWorkspaceSelection = {
  business: [
    {
      type: 'composite',
      id: 'contracts',
      actions: ['view', 'update', 'approve', 'refund', 'sign'],
      risks: { refund: 'high' },
      scopeOrder: ['allRecords', 'department', 'own'],
    },
    {
      type: 'composite',
      id: 'contract-contacts',
      actions: ['view', 'update'],
      scopeOrder: ['allRecords', 'department', 'own'],
    },
  ],
  pages: {
    fixtureContracts: {
      primary: ['contracts'],
      related: ['contract-contacts'],
    },
    fixtureReports: { related: ['contracts'] },
  },
};

/** A page of the built-in AI category, which the settings menu shows as a submenu. */
const providers = defineSystemSettingsRoutes([
  {
    parent: SYSTEM_SETTINGS_CATEGORIES.ai,
    name: 'fixtureProviders',
    path: '/providers',
    auth: 'required',
    authz: {
      resource: { type: 'page', id: 'fixture-providers' },
      action: 'access',
    },
    navigation: { title: 'Fixture providers' },
    componentLoader: async () => ({ default: () => null }),
  },
]);

/** A submenu a plugin declares at the root with `kind: 'submenu'`, with a page guarded by a page grant. */
const WEBHOOKS_ACCESS = {
  resource: { type: 'page', id: 'fixture-webhooks' },
  action: 'access',
} as const;
const integrations = defineSystemSettingsRoutes([
  {
    name: 'fixtureIntegrations',
    kind: 'submenu',
    navigation: { title: 'Integrations', order: 100000 },
    children: [
      {
        name: 'fixtureWebhooks',
        path: '/integrations/webhooks',
        auth: 'required',
        authz: WEBHOOKS_ACCESS,
        navigation: { title: 'Fixture webhooks' },
        componentLoader: async () => ({ default: () => null }),
      },
    ],
  },
]);

/** The workspace of an application that adds an AI page, with the System settings menu it arranges, if any. */
function menuWorkspace(
  arrange?: (
    catalog: ReturnType<typeof defaultPermissionPageCatalog>,
  ) => Parameters<typeof permissionWorkspace>[1],
  extra: readonly (typeof integrations)[] = [],
  options: AuthorizationOptionsResponse = source,
) {
  const { routes } = resolveAppClientContributions([
    {
      packageName: '@nocobase/app-testing',
      source: 'application',
      routes: [home, ...settingsRoutes, business, providers, ...extra],
    },
    {
      packageName: '@nocobase/app-plugin-authorization',
      source: 'plugin',
      routes: [authorizationSettingsRoutes(), guide],
    },
  ]);
  const catalog = defaultPermissionPageCatalog(routes);
  return permissionWorkspace(
    options,
    arrange ? arrange(catalog) : catalog,
    {},
    words,
    selection,
  );
}

async function workspace(
  chosen: PermissionWorkspaceSelection = selection,
  options: AuthorizationOptionsResponse = source,
) {
  const { routes } = resolveAppClientContributions([
    {
      packageName: '@nocobase/app-testing',
      source: 'application',
      routes: [home, ...settingsRoutes, business],
    },
    {
      packageName: '@nocobase/app-plugin-authorization',
      source: 'plugin',
      routes: [authorizationSettingsRoutes(), guide],
    },
  ]);
  return {
    workspace: permissionWorkspace(
      options,
      defaultPermissionPageCatalog(routes),
      {},
      words,
      chosen,
    ),
  };
}

type Workspace = Awaited<ReturnType<typeof workspace>>['workspace'];

const contract = (action: string) =>
  permissionRowId({ type: 'composite', id: 'contracts' }, action);
const contact = (action: string) =>
  permissionRowId({ type: 'composite', id: 'contract-contacts' }, action);
const objectOf = (ws: Workspace, label: string) =>
  ws.objects.find((object) => object.label === label);
const leaves = (
  nodes: Workspace['menus'],
  path: readonly string[] = [],
): { path: readonly string[]; menu: Workspace['menus'][number] }[] =>
  nodes.flatMap((node) =>
    node.children
      ? leaves(node.children, [...path, node.label])
      : [{ path, menu: node }],
  );
const menuOf = (ws: Workspace, label: string) =>
  leaves(ws.menus).find(({ menu }) => menu.label === label)?.menu;
const value = (
  grants: PermissionGrants,
  menus: readonly string[] = [],
): PermissionValue => ({ menus, grants });

/** What the review lists between two drafts: object, action, and the records before and after. */
const review = (
  ws: Workspace,
  before: PermissionGrants,
  after: PermissionGrants,
) =>
  permissionChanges(value(before), value(after), [], ws.objects, []).flatMap(
    (change) =>
      (change.scopes ?? []).map((item) => [
        change.owner,
        change.label,
        item.before,
        item.after,
      ]),
  );

describe('role permission workspace', () => {
  it('keeps page access separate from linked settings actions and their scopes', async () => {
    const directory = {
      type: 'resource',
      id: 'directory',
      surface: 'settings',
      pageLinks: ['fixture-guide'],
      title: 'Directory',
      actions: [
        {
          name: 'create',
          title: 'Create',
          requires: ['view'],
          humanOnly: 'Only people',
        },
        { name: 'view', title: 'View', risk: 'sensitive' as const },
      ],
      dataScopes: { view: [scope('user', 'user')] },
    };
    const { workspace: ws } = await workspace(selection, {
      ...source,
      sections: source.sections.map((section) => ({
        ...section,
        subsections: section.subsections.map((sub) =>
          sub.name === 'authorization'
            ? { ...sub, resources: [...sub.resources, directory] }
            : sub,
        ),
      })),
    });
    const objects = ws.settings.find(
      (item) => item.label === 'Fixture guide',
    )!.objects;
    expect(
      objects.find((object) => object.label === 'Directory')?.actions,
    ).toMatchObject([
      { view: true, risk: 'sensitive', scopes: [{ id: 'user' }] },
      {
        requires: [permissionRowId(directory, 'view')],
        humanOnly: 'Only people',
      },
    ]);
    expect(
      objects.some((object) =>
        object.actions.some(
          (action) =>
            action.id === permissionRowId(GUIDE_ACCESS.resource, 'access'),
        ),
      ),
    ).toBe(true);
  });
  it('sets each business object once, with View first and the other scopes following it', async () => {
    const { workspace: ws } = await workspace();
    const contracts = objectOf(ws, 'Contracts')!;
    // Objects are grouped by the catalog subsection that registers them.
    expect(contracts.group).toBe('Contracts');
    expect(contracts.actions.map((action) => action.label)).toEqual([
      'View',
      'Edit',
      'Approve',
      'Refund',
      'Sign',
    ]);
    const [view, edit, approve, refund] = contracts.actions;
    expect(view).toMatchObject({ view: true });
    expect(view?.scopes?.[0]?.options?.map((option) => option.value)).toEqual([
      'allRecords',
      'department',
      'own',
      CUSTOM_FILTER,
      NO_SCOPE,
    ]);
    expect(edit?.scopes).toEqual([
      expect.objectContaining({ id: 'records', followsView: true }),
    ]);
    // An action with two kinds of data has a scope for each; only the one on View's collection follows it.
    expect(approve).toMatchObject({ business: true });
    expect(approve?.scopes?.map((slot) => [slot.id, slot.followsView])).toEqual(
      [
        ['records', true],
        ['departments', undefined],
      ],
    );
    expect(refund).toMatchObject({
      risk: 'high',
      business: true,
      description: 'Returns funds to the customer.',
      warning: 'Returns funds to the customer.',
    });
    // A second object on the same page is an object of its own, never flattened into the first.
    expect(
      objectOf(ws, 'Contacts')?.actions.map((action) => action.label),
    ).toEqual(['View', 'Edit']);
    expect(contracts.actions.some((action) => action.label.includes('·'))).toBe(
      false,
    );
  });

  it('lists the businesses a plugin places under Business without the application selecting them', async () => {
    const [businessSection, ...rest] = source.sections;
    const withPlugin = {
      ...source,
      sections: [
        {
          ...businessSection!,
          subsections: [
            ...businessSection!.subsections,
            {
              name: 'fixtureApprovals',
              title: 'Approvals',
              resources: [
                {
                  type: 'fixtureApprovals',
                  id: 'fixtureApprovals.flows',
                  title: 'Approval flows',
                  actions: [
                    { name: 'view', title: 'View flows' },
                    { name: 'design', title: 'Design drafts' },
                    {
                      name: 'publish',
                      title: 'Publish',
                      risk: 'sensitive',
                      humanOnly: 'Publishing is a person’s decision.',
                    },
                  ],
                },
                // A composite the application does not select is listed too: the server declares what there is.
                {
                  type: 'composite',
                  id: 'unselected',
                  title: 'Unselected',
                  actions: [{ name: 'view', title: 'View' }],
                },
              ],
            },
          ],
        },
        ...rest,
      ],
    } as AuthorizationOptionsResponse;
    const { workspace: ws } = await workspace(selection, withPlugin);
    const flows = objectOf(ws, 'Approval flows');
    expect(flows?.actions.map((action) => action.label)).toEqual([
      'View flows',
      'Design drafts',
      'Publish',
    ]);
    expect(flows?.actions[0]).toMatchObject({ view: true });
    expect(flows?.actions[2]).toMatchObject({
      risk: 'sensitive',
      humanOnly: 'Publishing is a person’s decision.',
    });
    expect(objectOf(ws, 'Unselected')?.actions.map((a) => a.label)).toEqual([
      'View',
    ]);
    // A deprecated selection naming fewer actions no longer hides the ones the server declares.
    for (const actions of [['view'], [], ['unregistered']]) {
      const { workspace: chosen } = await workspace(
        {
          ...selection,
          business: [
            ...selection.business,
            { type: 'fixtureApprovals', id: 'fixtureApprovals.flows', actions },
          ],
        },
        withPlugin,
      );
      expect(
        objectOf(chosen, 'Approval flows')?.actions.map(
          (action) => action.label,
        ),
      ).toEqual(['View flows', 'Design drafts', 'Publish']);
    }
  });

  it('lists every menu with the objects its page uses, for reference only', async () => {
    const { workspace: ws } = await workspace();
    // Two groups: the sidebar's pages, as it shows them, under Menu pages, then the pages no menu reaches.
    expect(ws.menus.map((node) => node.label)).toEqual([
      enUS.settings.menuPages,
      enUS.settings.otherPages,
    ]);
    const navigation = ws.menus[0]?.children ?? [];
    expect(navigation.some((node) => node.id === 'group:main')).toBe(false);
    expect(
      navigation.find((node) => node.label === enUS.navigation.home),
    ).toMatchObject({ public: true });
    const sales = navigation.find((node) => node.label === 'Fixture sales');
    expect(sales?.children?.map((menu) => menu.label)).toEqual([
      'Fixture contracts',
      'Fixture reports',
      'Fixture help',
    ]);
    const contracts = menuOf(ws, 'Fixture contracts')!;
    // A page declares the objects it uses.
    expect(contracts.uses).toEqual({
      primary: ['composite:contracts'],
      related: ['composite:contract-contacts'],
    });
    expect(menuOf(ws, 'Fixture reports')?.uses).toEqual({
      related: ['composite:contracts'],
    });
    expect(ws.menuPages.get(contracts.id)).toEqual(['contracts']);
    expect(ws.menus.at(-1)).toMatchObject({
      id: 'group:outside-navigation',
      children: expect.arrayContaining([
        expect.objectContaining({ id: 'page:contract-detail' }),
      ]),
    });
    expect(menuOf(ws, 'Fixture help')).toMatchObject({ public: true });
    // One object, used by two menus.
    expect(
      menusUsing(ws.menus, 'composite:contracts').map((menu) => menu.label),
    ).toEqual(['Fixture contracts', 'Fixture reports']);
  });

  it('infers a primary object from the stored page id when no mapping is declared', async () => {
    const { workspace: ws } = await workspace({ business: selection.business });
    expect(menuOf(ws, 'Fixture contracts')?.uses).toEqual({
      primary: ['composite:contracts'],
    });
    expect(menuOf(ws, 'Fixture reports')?.uses).toBeUndefined();
  });

  it.each([
    {
      declaration: { primary: ['contract-contacts'], related: ['contracts'] },
      expected: {
        primary: ['composite:contract-contacts'],
        related: ['composite:contracts'],
      },
    },
    {
      declaration: { related: ['contracts'] },
      expected: { related: ['composite:contracts'] },
    },
    { declaration: {}, expected: undefined },
  ])(
    'honors an explicit mapping over inference ($declaration)',
    async ({ declaration, expected }) => {
      const { workspace: ws } = await workspace({
        business: selection.business,
        pages: { fixtureContracts: declaration },
      });
      expect(menuOf(ws, 'Fixture contracts')?.uses).toEqual(expected);
    },
  );

  it('lists system settings in the order of the settings menu, a submenu page under its submenu', () => {
    const ws = menuWorkspace();
    const pages = ws.settings.filter((page) => !page.standalone);
    // Accounts first, then the AI submenu, then System, as the default settings menu lists them.
    expect(pages.map((page) => page.label)).toEqual([
      enUS.settings.users,
      enUS.settings.roles,
      'Fixture providers',
      'Fixture guide',
    ]);
    expect(pages.map((page) => page.parentPath)).toEqual([
      undefined,
      [enUS.settings.permissionManagement],
      ['AI'],
      undefined,
    ]);
    // Capabilities without a page of their own follow every page.
    expect(
      ws.settings.slice(pages.length).every((page) => page.standalone),
    ).toBe(true);
    // Editors that list settings by resource, such as an agent's, read the same rows.
    expect(
      settingsMenuSlots(ws).map(({ label, parentPath, resources }) => [
        label,
        parentPath,
        resources,
      ]),
    ).toEqual([
      [enUS.settings.users, undefined, ['users']],
      [
        enUS.settings.roles,
        [enUS.settings.permissionManagement],
        ['authorization.roles'],
      ],
      ['Fixture providers', ['AI'], []],
      ['Fixture guide', undefined, []],
    ]);
  });

  it('places an editor’s own settings catalog by the menu, whatever the signed-in person may grant', () => {
    // An agent's catalog lists every settings action, including those of pages its editor may not open, such as a
    // provider page linked only through `usedOn`: the rows come from the routes and the links, never from grants.
    const ws = menuWorkspace(
      undefined,
      [],
      settingsMenuCatalog([
        { id: 'users', actions: ['view'], pages: ['settings.users'] },
        {
          id: 'fixture.providers',
          actions: ['view', 'manage'],
          pages: ['fixture-providers'],
        },
        { id: 'fixture.unplaced', actions: ['read'] },
      ]),
    );
    expect(
      settingsMenuSlots(ws).flatMap(({ label, parentPath, resources }) =>
        resources.length ? [[label, parentPath, resources]] : [],
      ),
    ).toEqual([
      [enUS.settings.users, undefined, ['users']],
      ['Fixture providers', ['AI'], ['fixture.providers']],
    ]);
  });

  it('lists the pages of a root submenu group under it, each with its own Enter page', () => {
    const ws = menuWorkspace(undefined, [integrations]);
    const pages = ws.settings.filter((page) => !page.standalone);
    const webhooks = pages.find((page) => page.label === 'Fixture webhooks');
    // The submenu follows the categories in the menu's order, its page under its title.
    expect(pages.at(-1)).toBe(webhooks);
    expect(webhooks?.parentPath).toEqual(['Integrations']);
    const open = webhooks!.objects[0]!.actions[0]!;
    expect(open).toMatchObject({ label: enUS.settings.openPage, view: true });
    expect(
      grantsFromDraft({ menus: [], grants: { [open.id]: {} } }, {}, [], ws),
    ).toEqual([
      {
        resource: WEBHOOKS_ACCESS.resource,
        actions: [{ action: 'access' }],
      },
    ]);
  });

  it('follows the order and nested submenus of an application-arranged settings menu', () => {
    const ws = menuWorkspace((catalog) => ({
      ...catalog,
      settingsMenu: permissionSettingsMenu(
        resolveSettingsMenu(
          catalog.settings.map((category) => ({
            route: category.route,
            children: category.modules.map(({ route }) => ({
              route,
              children: [],
            })),
          })),
          [
            item('fixtureGuide'),
            submenu({
              id: 'access',
              title: 'Access',
              children: [
                submenu({
                  id: 'people',
                  title: { 'en-US': 'People', 'zh-CN': '人员' },
                  children: [item('settingsUsers')],
                }),
              ],
            }),
            item('fixtureProviders'),
          ],
        ),
      ),
    }));
    const pages = ws.settings.filter((page) => !page.standalone);
    // Roles & permissions, which the menu leaves out, still follows, so it can be granted.
    expect(
      pages.map((page) => [page.label, page.parentPath?.join(' › ')]),
    ).toEqual([
      ['Fixture guide', undefined],
      [enUS.settings.users, 'Access › People'],
      ['Fixture providers', undefined],
      [enUS.settings.roles, enUS.settings.permissionManagement],
    ]);
  });

  it('sets system settings in their own tab, one page per settings module', async () => {
    const { workspace: ws } = await workspace();
    const page = (label: string) =>
      ws.settings.find((item) => item.label === label);
    // Roles & permissions has pages of its own: Roles is its own card, apart from Data rules.
    const roles = page(enUS.settings.roles)!;
    expect(page(enUS.settings.permissionManagement)).toBeUndefined();
    expect(roles.objects.map((object) => object.id)).toEqual([
      'page:settings.roles',
      'resource:authorization.roles',
    ]);
    // Opening Roles turns on viewing roles, as its resource declares.
    expect(roles.defaults).toEqual([
      permissionRowId({ type: 'resource', id: 'authorization.roles' }, 'view'),
    ]);
    // Data rules never joins Roles, so granting it never asks to open Roles. Its page belongs to its rule plugin, which
    // this fixture does not register, so it is listed with the capabilities that have no page here.
    expect(
      ws.settings.find(
        (item) =>
          item.id === 'standalone:settings:authorization.default-access',
      ),
    ).toMatchObject({ standalone: true });
    const sets = roles.objects.find(
      (object) => object.id === 'resource:authorization.roles',
    )!;
    // Settings menus and objects appear only here, never among the business menus and objects.
    expect(
      leaves(ws.menus).some(({ menu }) =>
        [enUS.settings.users, enUS.settings.permissionManagement].includes(
          menu.label,
        ),
      ),
    ).toBe(false);
    expect(ws.objects.some((object) => object.id.startsWith('resource:'))).toBe(
      false,
    );
    // Listed flat, without the settings home's categories; a tab names the module it belongs to. No data scopes.
    expect(roles).not.toHaveProperty('group');
    expect(roles.parentPath).toEqual([enUS.settings.permissionManagement]);
    expect(page(enUS.settings.users)).not.toHaveProperty('parentPath');
    expect(
      ws.settings.flatMap((item) =>
        item.objects.flatMap((object) =>
          object.actions.filter((action) => action.scopes?.length),
        ),
      ),
    ).toEqual([]);
    // The page opens Roles; the resource its `usedOn` names joins it, with the server's risks and requirements.
    expect(roles.objects[0]?.id).toBe('page:settings.roles');
    expect(sets.actions[0]).toMatchObject({
      id: permissionRowId(
        { type: 'resource', id: 'authorization.roles' },
        'view',
      ),
      view: true,
    });
    expect(
      sets.actions.find(
        (action) =>
          action.id ===
          permissionRowId(
            { type: 'resource', id: 'authorization.roles' },
            'edit',
          ),
      ),
    ).toMatchObject({ risk: 'high' });
    expect(sets.notice).toBe(enUS.settings.escalation.roles);
    const users = page(enUS.settings.users)!.objects[1]!;
    expect(users.actions[0]).toMatchObject({
      label: 'View users',
      risk: 'sensitive',
      description: 'Lists user accounts.',
      view: true,
    });
    expect(users.actions[0]).not.toHaveProperty('warning');
    // The risk of assigning roles belongs to that action, never to Users as a whole.
    expect(users).not.toHaveProperty('notice');
    expect(
      users.actions.find((action) => action.label === 'Assign roles'),
    ).toMatchObject({ risk: 'high', warning: enUS.settings.escalation.users });
    expect(
      users.actions.find((action) => action.label === 'Delete'),
    ).toMatchObject({
      risk: 'high',
      warning: enUS.settings.escalation.deleteUsers,
    });
    // A page guarded by a page grant opens with one action, stored as that page's access and not as a menu.
    const guide = ws.settings.find((item) =>
      item.objects.some((object) =>
        object.actions.some(
          (action) =>
            action.id ===
            permissionRowId(
              { type: 'page', id: GUIDE_ACCESS.resource.id },
              'access',
            ),
        ),
      ),
    )!;
    expect(guide.objects).toHaveLength(1);
    // A capability no settings page uses is listed last, with its actions only.
    const personal = ws.settings.find(
      (item) => item.id === 'standalone:settings:fixture-personal',
    )!;
    expect(personal).toMatchObject({ standalone: true });
    expect(personal).not.toHaveProperty('group');
    const firstStandalone = ws.settings.findIndex((item) => item.standalone);
    expect(
      ws.settings.slice(firstStandalone).every((item) => item.standalone),
    ).toBe(true);
    expect(ws.settings.indexOf(personal)).toBeGreaterThanOrEqual(
      firstStandalone,
    );
    const personalAction = personal.objects[0]!.actions[0]!;
    expect(personalAction).toMatchObject({
      label: 'Create personal tool',
      risk: 'high',
      warning: 'Allows running custom tools.',
    });
    const personalOnly = setActionEnabled(
      personal.objects,
      {},
      personalAction.id,
      true,
    );
    expect(
      grantsFromDraft({ menus: [], grants: personalOnly.grants }, {}, [], ws),
    ).toEqual([
      {
        resource: { type: 'settings', id: 'fixture-personal' },
        actions: [{ action: 'create' }],
      },
    ]);
    const open = guide.objects[0]!.actions[0]!;
    expect(open).toMatchObject({ label: enUS.settings.openPage, view: true });
    expect(
      [...ws.menuPages.values()].some((pages) =>
        pages.includes(GUIDE_ACCESS.resource.id),
      ),
    ).toBe(false);
    const saved = grantsFromDraft(
      { menus: [], grants: { [open.id]: {} } },
      {},
      [],
      ws,
    );
    expect(saved).toEqual([
      {
        resource: { type: 'page', id: GUIDE_ACCESS.resource.id },
        actions: [{ action: 'access' }],
      },
    ]);
    expect(draftFromGrants(saved, ws).draft).toEqual({
      menus: [],
      grants: { [open.id]: {} },
    });
    // Enable all for a page includes all configurable actions, including risky ones.
    const enabled = applyQuickSet(
      [...ws.objects, ...ws.settings.flatMap((item) => item.objects)],
      {},
      settingsPageObject(roles),
      'all',
    ).grants;
    expect(Object.keys(enabled)).toContain(sets.actions[0]!.id);
    expect(
      sets.actions
        .filter((action) => !action.managed)
        .every((action) => Boolean(enabled[action.id])),
    ).toBe(true);
    // Opting into excludeRisky still leaves risky actions off (used by API key quick templates).
    const safeEnabled = applyQuickSet(
      [...ws.objects, ...ws.settings.flatMap((item) => item.objects)],
      {},
      settingsPageObject(roles),
      'all',
      { excludeRisky: true },
    ).grants;
    expect(
      sets.actions
        .filter((action) => action.risk)
        .some((action) => safeEnabled[action.id]),
    ).toBe(false);
  });

  it('groups multi-page settings submenus while keeping parentPath intact', () => {
    const ws = menuWorkspace((catalog) => ({
      ...catalog,
      settingsMenu: permissionSettingsMenu(
        resolveSettingsMenu(
          catalog.settings.map((category) => ({
            route: category.route,
            children: category.modules.map(({ route }) => ({
              route,
              children: [],
            })),
          })),
          [
            item('settingsUsers'),
            submenu({
              id: 'platform',
              title: 'Platform',
              children: [item('fixtureProviders'), item('fixtureGuide')],
            }),
          ],
        ),
      ),
    }));
    const users = ws.settings.find(
      (page) => page.label === enUS.settings.users,
    );
    const providers = ws.settings.find(
      (page) => page.label === 'Fixture providers',
    );
    const guide = ws.settings.find((page) => page.label === 'Fixture guide');
    expect(users?.group).toBeUndefined();
    expect(providers).toMatchObject({
      group: 'Platform',
      parentPath: ['Platform'],
    });
    expect(guide).toMatchObject({
      group: 'Platform',
      parentPath: ['Platform'],
    });
  });

  it('marks resources shown with a page only for reference, so they need not open it', async () => {
    const { workspace: ws } = await workspace(selection, {
      ...source,
      sections: source.sections.map((section) =>
        section.name !== 'administration'
          ? section
          : {
              ...section,
              subsections: section.subsections.map((sub) => ({
                ...sub,
                resources: [
                  ...sub.resources,
                  {
                    type: 'resource',
                    id: 'fixture.personalKeys',
                    surface: 'settings',
                    pageLinks: [{ page: 'settings.users', linkPage: false }],
                    title: 'Personal keys',
                    actions: [
                      { name: 'create', title: 'Create a personal key' },
                    ],
                  },
                ],
              })),
            },
      ),
    } as AuthorizationOptionsResponse);
    const users = ws.settings.find(
      (item) => item.label === enUS.settings.users,
    )!;
    expect(users.objects.map((object) => object.id)).toEqual([
      'page:settings.users',
      'resource:users',
      'resource:fixture.personalKeys',
    ]);
    expect(users.unlinked).toEqual(['resource:fixture.personalKeys']);
  });

  it('lists a business object under Business operations only, even when a settings page checks it', () => {
    const contracts = {
      resource: { type: 'composite', id: 'contracts' },
      action: 'view',
    };
    const archive = defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.system,
        name: 'fixtureArchive',
        path: '/archive',
        auth: 'required',
        authz: {
          resource: { type: 'page', id: 'fixture-archive' },
          action: 'access',
        },
        navigation: { title: 'Fixture archive' },
        componentLoader: async () => ({ default: () => null }),
        children: [
          {
            name: 'fixtureArchiveList',
            path: 'list',
            authz: contracts,
            componentLoader: async () => ({ default: () => null }),
          },
        ],
      },
    ]);
    const ws = menuWorkspace(undefined, [archive]);
    expect(ws.objects.map((object) => object.id)).toContain(
      'composite:contracts',
    );
    expect(
      ws.settings
        .find((item) => item.label === 'Fixture archive')
        ?.objects.map((object) => object.id),
    ).toEqual(['page:fixture-archive']);
  });

  it('stores what the editor shows and keeps what it does not', async () => {
    const { workspace: ws } = await workspace();
    const unrelated: PermissionGrant = {
      resource: { type: 'composite', id: 'other-plugin' },
      actions: [{ action: 'run' }],
    };
    const original: PermissionGrant[] = [
      unrelated,
      {
        resource: { type: 'composite', id: 'contracts' },
        actions: [
          {
            action: 'view',
            policy: { type: 'composite', scopes: { records: 'department' } },
          },
          // Stored with View's own value: it reads as that value, not as following View.
          {
            action: 'update',
            policy: { type: 'composite', scopes: { records: 'department' } },
          },
          {
            action: 'approve',
            policy: {
              type: 'composite',
              scopes: {
                records: 'own',
                departments: { type: 'legacyPolicy', filter: {} },
              },
            },
          },
        ],
      },
      {
        resource: { type: 'page', id: 'contracts' },
        actions: [{ action: 'access' }],
      },
    ];
    const { draft, filters } = draftFromGrants(original, ws);
    expect(draft).toEqual({
      menus: [menuOf(ws, 'Fixture contracts')!.id],
      grants: {
        [contract('view')]: { scopes: { records: 'department' } },
        [contract('update')]: { scopes: { records: 'department' } },
        [contract('approve')]: {
          scopes: { records: 'own', departments: '__preserved__' },
        },
      },
    });
    expect(
      sameGrants(grantsFromDraft(draft, filters, original, ws), original),
    ).toBe(true);

    // Narrowing View narrows what follows it.
    const narrowed = grantsFromDraft(
      {
        ...draft,
        grants: {
          ...draft.grants,
          [contract('view')]: { scopes: { records: 'own' } },
          [contract('update')]: {},
        },
      },
      filters,
      original,
      ws,
    );
    const actions = narrowed.find(
      (grant) => grant.resource.id === 'contracts',
    )!.actions;
    expect(actions.find((entry) => entry.action === 'update')?.policy).toEqual({
      type: 'composite',
      scopes: { records: 'own' },
    });
    // An unknown stored scope is kept as it was.
    expect(
      actions.find((entry) => entry.action === 'approve')?.policy?.scopes,
    ).toEqual({
      records: 'own',
      departments: { type: 'legacyPolicy', filter: {} },
    });
    expect(narrowed).toContainEqual(unrelated);
  });

  it('stores menu access apart from the objects’ actions', async () => {
    const { workspace: ws } = await workspace();
    const page = { type: 'page', id: 'contracts' };
    const menu = menuOf(ws, 'Fixture contracts')!.id;
    // An action alone opens no menu.
    const actionOnly = grantsFromDraft(
      value({ [contract('update')]: {} }),
      {},
      [],
      ws,
    );
    expect(actionOnly.some((grant) => grant.resource.type === 'page')).toBe(
      false,
    );
    expect(
      actionOnly.find((grant) => grant.resource.id === 'contracts')?.actions,
    ).toEqual([
      // Edit follows View's default when View is off.
      {
        action: 'update',
        policy: { type: 'composite', scopes: { records: '' } },
      },
    ]);
    // A checked menu opens its page without any action.
    expect(grantsFromDraft(value({}, [menu]), {}, [], ws)).toEqual([
      { resource: page, actions: [{ action: 'access' }] },
    ]);
    // Unchecking it closes the page and leaves the object's actions as they are.
    const stored: PermissionGrant[] = [
      { resource: page, actions: [{ action: 'access' }] },
      {
        resource: { type: 'composite', id: 'contracts' },
        actions: [
          {
            action: 'view',
            policy: { type: 'composite', scopes: { records: 'own' } },
          },
        ],
      },
    ];
    const { draft, filters } = draftFromGrants(stored, ws);
    expect(draft.menus).toEqual([menu]);
    expect(
      grantsFromDraft({ ...draft, menus: [] }, filters, stored, ws),
    ).toEqual([stored[1]]);
  });

  it('keeps per-page grants of a menu nobody toggled and opens or closes all its pages only when it is toggled', () => {
    const list = { type: 'page', id: 'orders-list' };
    const detail = { type: 'page', id: 'orders-detail' };
    const ws = {
      menus: [],
      objects: [],
      settings: [],
      bindings: new Map(),
      menuPages: new Map([['orders', ['orders-list', 'orders-detail']]]),
    } satisfies Parameters<typeof grantsFromDraft>[3];
    // Only the list opens, so the menu reads as checked.
    const stored: PermissionGrant[] = [
      { resource: list, actions: [{ action: 'access' }] },
    ];
    const { draft, filters } = draftFromGrants(stored, ws);
    expect(draft.menus).toEqual(['orders']);
    // Saving it unchanged, or only renaming the role, grants the detail nothing.
    expect(grantsFromDraft(draft, filters, stored, ws)).toEqual(stored);
    // Unchecking closes every page; checking it again from nothing opens every page.
    expect(
      grantsFromDraft({ ...draft, menus: [] }, filters, stored, ws),
    ).toEqual([]);
    expect(grantsFromDraft(draft, filters, [], ws)).toEqual([
      { resource: list, actions: [{ action: 'access' }] },
      { resource: detail, actions: [{ action: 'access' }] },
    ]);
  });

  it('keeps a granted action’s hidden scopes as stored and gives only a new action their initial value', () => {
    const resource = { type: 'composite', id: 'orders' };
    const id = permissionRowId(resource, 'create');
    const ws = {
      menus: [],
      objects: [],
      settings: [],
      bindings: new Map([
        [
          id,
          {
            resource,
            action: 'create',
            view: false,
            scopes: [
              {
                key: 'orders',
                collection: 'orders',
                fields: [],
                visible: false,
                defaultValue: 'allRecords',
              },
              {
                key: 'stations',
                collection: 'stations',
                fields: [],
                visible: true,
                defaultValue: 'own',
              },
            ],
          },
        ],
      ]),
      menuPages: new Map(),
    } satisfies Parameters<typeof grantsFromDraft>[3];
    const roundTrip = (stored: PermissionGrant[]) => {
      const { draft, filters } = draftFromGrants(stored, ws);
      return grantsFromDraft(draft, filters, stored, ws);
    };
    const withScopes = (scopes: Record<string, unknown>): PermissionGrant[] => [
      {
        resource,
        actions: [{ action: 'create', policy: { type: 'composite', scopes } }],
      },
    ];
    // The hidden key is missing, or null: both stay so.
    const missing = withScopes({ stations: 'own' });
    expect(roundTrip(missing)).toEqual(missing);
    const nulled = withScopes({ orders: null, stations: 'own' });
    expect(roundTrip(nulled)).toEqual(nulled);
    // Turned on now, the action gets the hidden scope's initial value.
    expect(grantsFromDraft(value({ [id]: {} }), {}, [], ws)).toEqual(
      withScopes({ orders: 'allRecords', stations: 'own' }),
    );
  });

  it('asks for custom filter conditions before saving and stores them with the scope', async () => {
    const { workspace: ws } = await workspace();
    const grants = {
      [contract('view')]: { scopes: { records: CUSTOM_FILTER } },
    };
    expect(unconfiguredFilter(grants, {}, ws)).toEqual({
      action: contract('view'),
      scope: 'records',
    });
    const filter = { status: { $eq: 'signed' } };
    const filters = { [filterKey(contract('view'), 'records')]: filter };
    expect(unconfiguredFilter(grants, filters, ws)).toBeUndefined();
    const stored = grantsFromDraft(value(grants), filters, [], ws);
    expect(
      stored.find((grant) => grant.resource.type === 'composite')?.actions,
    ).toEqual([
      {
        action: 'view',
        policy: {
          type: 'composite',
          scopes: {
            records: {
              type: 'recordAccess',
              key: CUSTOM_FILTER,
              params: { filter },
            },
          },
        },
      },
    ]);
    expect(draftFromGrants(stored, ws)).toEqual({
      draft: value(grants),
      filters,
    });
  });

  it('offers Edit only scopes provably inside View', async () => {
    const values = async (chosen: PermissionWorkspaceSelection) => {
      const { workspace: ws } = await workspace(chosen);
      const contracts = objectOf(ws, 'Contracts')!;
      const edit = contracts.actions[1]!;
      const grants = {
        [contract('view')]: { scopes: { records: 'department' } },
        [contract('update')]: {},
      };
      return {
        offered: narrowerOptions(contracts, grants, edit.scopes![0]!).map(
          (option) => option.value,
        ),
        // An unrelated scope cannot be picked: Edit stays on Same as view.
        picked: setScopeValue(
          ws.objects,
          grants,
          contract('update'),
          'records',
          'own',
        ).grants[contract('update')]?.scopes,
      };
    };
    // Their department and Their own filter different fields: neither is known to hold the other.
    expect(await values(selection)).toEqual({
      offered: [NO_SCOPE],
      picked: undefined,
    });
    const nested: PermissionWorkspaceSelection = {
      business: [
        { ...selection.business[0]!, scopeSubsets: { department: ['own'] } },
      ],
    };
    expect(await values(nested)).toEqual({
      offered: ['own', NO_SCOPE],
      picked: { records: 'own' },
    });
  });

  it('lets each object follow its own View', async () => {
    const { workspace: ws } = await workspace();
    const edit = objectOf(ws, 'Contacts')!.actions.find(
      (action) => action.id === contact('update'),
    )!;
    expect(edit.scopes?.[0]?.followsView).toBe(true);
    // Contacts View narrowed to Their own sets a wider contacts Edit to it, whatever the contracts View is.
    const change = setScopeValue(
      ws.objects,
      {
        [contract('view')]: { scopes: { records: 'allRecords' } },
        [contact('view')]: { scopes: { records: 'allRecords' } },
        [contact('update')]: { scopes: { records: 'department' } },
      },
      contact('view'),
      'records',
      'own',
    );
    expect(change.grants[contact('update')]?.scopes).toEqual({
      records: 'own',
    });
    expect(change.notices).toHaveLength(1);
    // Saved, the contacts Edit stores the contacts View's value.
    const stored = grantsFromDraft(value(change.grants), {}, [], ws);
    expect(
      stored
        .find((grant) => grant.resource.id === 'contract-contacts')
        ?.actions.find((entry) => entry.action === 'update')?.policy?.scopes,
    ).toEqual({ records: 'own' });
  });

  it('lets a scope on another object’s records follow that object’s View, set in one place', async () => {
    const { workspace: ws } = await workspace();
    const contracts = objectOf(ws, 'Contracts')!;
    const sign = contracts.actions.find(
      (action) => action.id === contract('sign'),
    )!;
    expect(sign.scopes?.map((slot) => slot.followsView)).toEqual([
      true,
      contact('view'),
    ]);
    const grants: PermissionGrants = {
      [contract('view')]: { scopes: { records: 'allRecords' } },
      [contract('sign')]: {},
      [contact('view')]: { scopes: { records: 'department' } },
    };
    // Never wider than the contacts View; without declared subsets only No records is provably inside it.
    expect(
      narrowerOptions(contracts, grants, sign.scopes![1]!, ws.objects).map(
        (option) => option.value,
      ),
    ).toEqual([NO_SCOPE]);
    // Saved, signing stores the contacts View's value; reloaded, it keeps that value as its own.
    const stored = grantsFromDraft(value(grants), {}, [], ws);
    expect(
      stored
        .find((grant) => grant.resource.id === 'contracts')
        ?.actions.find((entry) => entry.action === 'sign')?.policy?.scopes,
    ).toEqual({ records: 'allRecords', signers: 'department' });
    expect(
      draftFromGrants(stored, ws).draft.grants[contract('sign')]?.scopes,
    ).toEqual({ records: 'allRecords', signers: 'department' });
    // Narrowing the contacts View sets a wider signer scope to it.
    const change = setScopeValue(
      ws.objects,
      {
        ...grants,
        [contact('view')]: { scopes: { records: 'allRecords' } },
        [contract('sign')]: { scopes: { signers: 'department' } },
      },
      contact('view'),
      'records',
      'own',
    );
    expect(change.grants[contract('sign')]?.scopes).toEqual({ signers: 'own' });
    // Widening it again does not bring the signer scope back up, while one that follows it goes along.
    const widenContacts = (from: PermissionGrants) =>
      setScopeValue(ws.objects, from, contact('view'), 'records', 'allRecords')
        .grants;
    expect(widenContacts(change.grants)[contract('sign')]?.scopes).toEqual({
      signers: 'own',
    });
    expect(review(ws, change.grants, widenContacts(change.grants))).toEqual([
      ['Contacts', 'View', 'Their own', 'All records'],
    ]);
    expect(review(ws, grants, widenContacts(grants))).toEqual([
      ['Contracts', 'Sign', 'Their department', 'All records'],
      ['Contacts', 'View', 'Their department', 'All records'],
    ]);
    // The contacts View is a requirement of signing: turning it off asks first and turns signing off with it.
    expect(
      dependentsOf(ws.objects, grants, [contact('view')]).map(
        (action) => action.id,
      ),
    ).toEqual([contract('sign')]);
    expect(
      setActionEnabled(ws.objects, grants, contact('view'), false).grants[
        contract('sign')
      ],
    ).toBeUndefined();
    // A stored role that signs without the contacts View never falls back to the scope's own, wider default: it is
    // saved with no signer records and reloads that way.
    const alone = grantsFromDraft(
      value({ [contract('view')]: {}, [contract('sign')]: {} }),
      {},
      [],
      ws,
    );
    expect(
      alone
        .find((grant) => grant.resource.id === 'contracts')
        ?.actions.find((entry) => entry.action === 'sign')?.policy?.scopes
        ?.signers,
    ).toBe('');
    expect(
      draftFromGrants(alone, ws).draft.grants[contract('sign')]?.scopes,
    ).toEqual({ records: 'own', signers: NO_SCOPE });
    // An explicit signer scope stored while the contacts View is off, by a seed or the API, is read, saved and
    // reloaded exactly as stored: opening the role never rewrites it.
    const existing: PermissionGrant[] = [
      {
        resource: { type: 'composite', id: 'contracts' },
        actions: [
          {
            action: 'view',
            policy: { type: 'composite', scopes: { records: 'allRecords' } },
          },
          {
            action: 'sign',
            policy: {
              type: 'composite',
              scopes: { records: 'allRecords', signers: 'allRecords' },
            },
          },
        ],
      },
    ];
    const read = draftFromGrants(existing, ws);
    expect(read.draft.grants[contract('sign')]?.scopes).toEqual({
      records: 'allRecords',
      signers: 'allRecords',
    });
    const signersOf = (grants: readonly PermissionGrant[]) =>
      grants
        .find((grant) => grant.resource.id === 'contracts')
        ?.actions.find((entry) => entry.action === 'sign')?.policy?.scopes
        ?.signers;
    const saved = grantsFromDraft(read.draft, read.filters, existing, ws);
    expect(saved).toEqual(existing);
    expect(draftFromGrants(saved, ws).draft.grants[contract('sign')]).toEqual({
      scopes: { records: 'allRecords', signers: 'allRecords' },
    });
    // A new action has nothing stored to keep: while that View is off it reaches no records.
    const draft = value({
      [contract('view')]: {},
      [contract('sign')]: { scopes: { signers: 'allRecords' } },
    });
    expect(signersOf(grantsFromDraft(draft, {}, [], ws))).toBe('');
  });

  it('saves a stored role unchanged until one scope is changed, whatever the Views its scopes follow', async () => {
    const { workspace: ws } = await workspace();
    const signersOf = (grants: readonly PermissionGrant[]) =>
      grants
        .find((grant) => grant.resource.id === 'contracts')
        ?.actions.find((entry) => entry.action === 'sign')?.policy?.scopes;
    // Seeded through the API: signing keeps signers with parameters and a plugin key, the contacts View stays off,
    // and a second stored sign entry has no signer key at all.
    const signers = {
      type: 'recordAccess',
      key: 'department',
      params: { depth: 2 },
    };
    const existing: PermissionGrant[] = [
      {
        resource: { type: 'composite', id: 'contracts' },
        actions: [
          {
            action: 'view',
            policy: { type: 'composite', scopes: { records: 'allRecords' } },
          },
          {
            action: 'sign',
            policy: {
              type: 'composite',
              scopes: {
                records: 'allRecords',
                signers,
                pluginSlot: 'kept',
              },
            },
          },
        ],
      },
    ];
    const read = draftFromGrants(existing, ws);
    // Opened and saved without a change, as when only the role's name changes, nothing is rewritten.
    expect(grantsFromDraft(read.draft, read.filters, existing, ws)).toEqual(
      existing,
    );
    const missing: PermissionGrant[] = [
      {
        resource: { type: 'composite', id: 'contracts' },
        actions: [
          {
            action: 'view',
            policy: { type: 'composite', scopes: { records: 'allRecords' } },
          },
          {
            action: 'sign',
            policy: { type: 'composite', scopes: { records: 'allRecords' } },
          },
        ],
      },
    ];
    const reread = draftFromGrants(missing, ws);
    expect(grantsFromDraft(reread.draft, reread.filters, missing, ws)).toEqual(
      missing,
    );
    // Turning the contacts View on and narrowing only the signer scope changes that scope alone.
    const on = setActionEnabled(
      ws.objects,
      read.draft.grants,
      contact('view'),
      true,
    );
    const narrowed = setScopeValue(
      ws.objects,
      on.grants,
      contract('sign'),
      'signers',
      NO_SCOPE,
    );
    const saved = grantsFromDraft(
      value(narrowed.grants),
      read.filters,
      existing,
      ws,
    );
    expect(signersOf(saved)).toEqual({
      records: 'allRecords',
      signers: '',
      pluginSlot: 'kept',
    });
    expect(
      saved.find((grant) => grant.resource.id === 'contract-contacts'),
    ).toBeDefined();
  });

  it('saves an Edit scope of its own unchanged when View widens', async () => {
    const { workspace: ws } = await workspace();
    const contracts = (records: Record<string, unknown>): PermissionGrant[] => [
      {
        resource: { type: 'composite', id: 'contracts' },
        actions: [
          {
            action: 'view',
            policy: { type: 'composite', scopes: { records: 'department' } },
          },
          {
            action: 'update',
            policy: { type: 'composite', scopes: records },
          },
        ],
      },
    ];
    const editOf = (grants: readonly PermissionGrant[]) =>
      grants
        .find((grant) => grant.resource.id === 'contracts')
        ?.actions.find((entry) => entry.action === 'update')?.policy?.scopes;
    // Edit keeps a scope of its own: one View does not hold provably, and one the catalog does not declare.
    for (const records of [
      { records: 'own' },
      {
        records: {
          type: 'recordAccess',
          key: 'legacyLimited',
          params: { depth: 1 },
        },
      },
    ]) {
      const existing = contracts(records);
      const read = draftFromGrants(existing, ws);
      const widened = setScopeValue(
        ws.objects,
        read.draft.grants,
        contract('view'),
        'records',
        'allRecords',
      );
      expect(widened.notices).toEqual([]);
      const saved = grantsFromDraft(
        value(widened.grants),
        read.filters,
        existing,
        ws,
      );
      expect(editOf(saved)).toEqual(records);
      expect(
        saved
          .find((grant) => grant.resource.id === 'contracts')
          ?.actions.find((entry) => entry.action === 'view')?.policy?.scopes,
      ).toEqual({ records: 'allRecords' });
    }
  });

  it('caps Edit to View when View gets new custom filter conditions, and keeps it otherwise', async () => {
    const { workspace: ws } = await workspace();
    const custom = (filter: unknown) => ({
      type: 'recordAccess',
      key: CUSTOM_FILTER,
      params: { filter },
    });
    const below = (amount: number) => ({ amount: { $lt: amount } });
    // View and Edit store their own custom filters; Approve stores a copy of View's; Sign stores No records of its own.
    const existing: PermissionGrant[] = [
      {
        resource: { type: 'composite', id: 'contracts' },
        actions: [
          {
            action: 'view',
            policy: {
              type: 'composite',
              scopes: { records: custom(below(100)) },
            },
          },
          {
            action: 'update',
            policy: {
              type: 'composite',
              scopes: { records: custom(below(50)) },
            },
          },
          {
            action: 'approve',
            policy: {
              type: 'composite',
              scopes: { records: custom(below(100)), departments: 'own' },
            },
          },
          {
            action: 'sign',
            policy: {
              type: 'composite',
              scopes: { records: '', signers: 'own' },
            },
          },
        ],
      },
    ];
    const scopesOf = (grants: readonly PermissionGrant[], action: string) =>
      grants
        .find((grant) => grant.resource.id === 'contracts')
        ?.actions.find((entry) => entry.action === action)?.policy?.scopes;
    const read = draftFromGrants(existing, ws);
    expect(read.draft.grants[contract('approve')]?.scopes).toEqual({
      records: CUSTOM_FILTER,
      departments: 'own',
    });
    // Saving unchanged, as when only the name changes, stores exactly what was read.
    expect(
      sameGrants(
        grantsFromDraft(read.draft, read.filters, existing, ws),
        existing,
      ),
    ).toBe(true);
    // The same conditions again change nothing and say nothing.
    const again = applyFilter(
      ws.objects,
      read.draft,
      read.filters,
      contract('view'),
      'records',
      below(100),
      ws,
    );
    expect(again.notices).toEqual([]);
    expect(again.value).toBe(read.draft);
    expect(
      sameGrants(
        grantsFromDraft(again.value, again.filters, existing, ws),
        existing,
      ),
    ).toBe(true);
    // New conditions with the same scope key: Edit's own filter cannot be shown to be inside them, so it takes a copy
    // of them, as Approve does.
    const narrowed = applyFilter(
      ws.objects,
      read.draft,
      read.filters,
      contract('view'),
      'records',
      below(10),
      ws,
    );
    expect(narrowed.notices).toEqual([
      expect.objectContaining({
        kind: 'scope-reset',
        actions: ['Edit', 'Approve'],
      }),
    ]);
    const saved = grantsFromDraft(
      narrowed.value,
      narrowed.filters,
      existing,
      ws,
    );
    expect(scopesOf(saved, 'view')).toEqual({ records: custom(below(10)) });
    expect(scopesOf(saved, 'update')).toEqual({ records: custom(below(10)) });
    expect(scopesOf(saved, 'approve')).toEqual({
      records: custom(below(10)),
      departments: 'own',
    });
    // No records is declared inside every scope: it stays.
    expect(scopesOf(saved, 'sign')).toEqual({ records: '', signers: 'own' });
    // Widening View to All records keeps Edit's own filter.
    const widened = setScopeValue(
      ws.objects,
      read.draft.grants,
      contract('view'),
      'records',
      'allRecords',
    );
    expect(widened.notices).toEqual([]);
    expect(
      scopesOf(
        grantsFromDraft(value(widened.grants), read.filters, existing, ws),
        'update',
      ),
    ).toEqual({ records: custom(below(50)) });
  });

  it('never widens an Edit nobody changed when View narrows and widens again across saves', async () => {
    const { workspace: ws } = await workspace();
    const stored = (view: string, update: string): PermissionGrant[] => [
      {
        resource: { type: 'composite', id: 'contracts' },
        actions: Object.entries({ view, update }).map(([action, records]) => ({
          action,
          policy: { type: 'composite', scopes: { records } },
        })),
      },
    ];
    const setView = (saved: readonly PermissionGrant[], to: string) => {
      const read = draftFromGrants(saved, ws);
      const change = setScopeValue(
        ws.objects,
        read.draft.grants,
        contract('view'),
        'records',
        to,
      );
      return {
        ...change,
        listed: review(ws, read.draft.grants, change.grants),
        saved: grantsFromDraft(value(change.grants), read.filters, saved, ws),
      };
    };
    // Equal to the new View: kept, silently, and still its own after the role is opened again.
    const narrowed = setView(stored('allRecords', 'own'), 'own');
    expect(narrowed.notices).toEqual([]);
    expect(narrowed.listed).toEqual([
      ['Contracts', 'View', 'All records', 'Their own'],
    ]);
    expect(narrowed.saved).toEqual(stored('own', 'own'));
    const widened = setView(narrowed.saved, 'allRecords');
    expect(widened.notices).toEqual([]);
    expect(widened.listed).toEqual([
      ['Contracts', 'View', 'Their own', 'All records'],
    ]);
    expect(widened.saved).toEqual(stored('allRecords', 'own'));
    // Narrower than the new View: kept.
    expect(setView(stored('allRecords', NO_SCOPE), 'own')).toMatchObject({
      notices: [],
      grants: { [contract('update')]: { scopes: { records: NO_SCOPE } } },
    });
    // Wider: set to the new View and named, and not widened back within the same edit.
    const capped = setView(stored('allRecords', 'allRecords'), 'own');
    expect(capped.notices).toEqual([
      { kind: 'scope-reset', view: 'Their own', actions: ['Edit'] },
    ]);
    expect(capped.listed).toEqual([
      ['Contracts', 'View', 'All records', 'Their own'],
      ['Contracts', 'Edit', 'All records', 'Their own'],
    ]);
    expect(
      setScopeValue(
        ws.objects,
        capped.grants,
        contract('view'),
        'records',
        'allRecords',
      ).grants[contract('update')]?.scopes,
    ).toEqual({ records: 'own' });
    // A scope the catalog no longer lists is inside All records, so it is not raised to it.
    expect(
      setView(stored('legacy', 'legacy'), 'allRecords').grants[
        contract('update')
      ]?.scopes,
    ).toEqual({ records: 'legacy' });
  });

  it('changes Edit with View only while it is on Same as view, and lists both', async () => {
    const { workspace: ws } = await workspace();
    const before: PermissionGrants = {
      [contract('view')]: { scopes: { records: 'own' } },
      [contract('update')]: { scopes: { records: 'own' } },
    };
    const set = (grants: PermissionGrants, action: string, to?: string) =>
      setScopeValue(ws.objects, grants, contract(action), 'records', to).grants;
    // Choosing Same as view reaches the same records, so by itself it is no change.
    const following = set(before, 'update');
    expect(following[contract('update')]?.scopes).toEqual({});
    expect(review(ws, before, following)).toEqual([]);
    expect(review(ws, before, set(following, 'view', 'allRecords'))).toEqual([
      ['Contracts', 'View', 'Their own', 'All records'],
      ['Contracts', 'Edit', 'Their own', 'All records'],
    ]);
    // An action turned on now follows View and names the records it gets.
    const enabled = setActionEnabled(
      ws.objects,
      { [contract('view')]: { scopes: { records: 'own' } } },
      contract('update'),
      true,
    ).grants;
    expect(
      review(
        ws,
        { [contract('view')]: before[contract('view')]! },
        set(enabled, 'view', 'allRecords'),
      ),
    ).toEqual([
      ['Contracts', 'View', 'Their own', 'All records'],
      ['Contracts', 'Edit', undefined, 'All records'],
    ]);
    // View on its narrowest scope: Edit can still hold that scope itself, and nothing wider.
    const narrowest = set(before, 'view', NO_SCOPE);
    expect(
      set(set(narrowest, 'update'), 'update', NO_SCOPE)[contract('update')]
        ?.scopes,
    ).toEqual({ records: NO_SCOPE });
    expect(set(narrowest, 'update', 'own')).toBe(narrowest);
  });

  it('copies View’s custom filter to what it limits, and lists every action a new condition reaches', async () => {
    const { workspace: ws } = await workspace();
    const below = (amount: number) => ({ amount: { $lt: amount } });
    const viewKey = filterKey(contract('view'), 'records');
    const editKey = filterKey(contract('update'), 'records');
    const before: PermissionGrants = {
      [contract('view')]: { scopes: { records: 'allRecords' } },
      [contract('update')]: { scopes: { records: 'allRecords' } },
      [contract('approve')]: { scopes: { departments: 'own' } },
    };
    // Without conditions yet, the filter limits nothing: Edit waits for them instead of holding an empty copy.
    const chosen = setScopeValue(
      withConfiguredFilters(ws.objects, {}),
      before,
      contract('view'),
      'records',
      CUSTOM_FILTER,
    );
    expect(chosen.notices).toEqual([]);
    expect(chosen.grants[contract('update')]?.scopes).toEqual({
      records: 'allRecords',
    });
    const applied = applyFilter(
      ws.objects,
      value(chosen.grants),
      {},
      contract('view'),
      'records',
      below(100),
      ws,
    );
    expect(applied.notices).toEqual([
      expect.objectContaining({ kind: 'scope-reset', actions: ['Edit'] }),
    ]);
    expect(applied.filters).toEqual({
      [viewKey]: below(100),
      [editKey]: below(100),
    });
    // New conditions reach Approve, which follows View; Edit keeps a copy of its own only while it is inside them.
    const next = { ...applied.filters, [viewKey]: below(200) };
    expect(
      permissionChanges(
        applied.value,
        applied.value,
        [],
        ws.objects,
        [],
        applied.filters,
        next,
      ).map(({ label, scopes }) => [label, scopes?.[0]?.filterChanged]),
    ).toEqual([
      ['View', true],
      ['Approve', true],
    ]);
    // A View changed to a filter it already has conditions for hands its own to an Edit holding another filter.
    const own: PermissionGrants = {
      [contract('view')]: { scopes: { records: 'allRecords' } },
      [contract('update')]: { scopes: { records: CUSTOM_FILTER } },
    };
    const filters = { [viewKey]: below(100), [editKey]: below(50) };
    const capped = setScopeValue(
      withConfiguredFilters(ws.objects, filters),
      own,
      contract('view'),
      'records',
      CUSTOM_FILTER,
    );
    expect(capped.notices).toHaveLength(1);
    expect(
      copyFollowed(own, capped.grants, filters, ws, CUSTOM_FILTER),
    ).toEqual({ [viewKey]: below(100), [editKey]: below(100) });
  });

  it('stores the parameters of View’s scope with an Edit set to the same scope', async () => {
    const { workspace: ws } = await workspace();
    const department = {
      type: 'recordAccess',
      key: 'department',
      params: { depth: 2 },
    };
    const existing: PermissionGrant[] = [
      {
        resource: { type: 'composite', id: 'contracts' },
        actions: [
          {
            action: 'view',
            policy: { type: 'composite', scopes: { records: department } },
          },
          {
            action: 'update',
            policy: { type: 'composite', scopes: { records: '' } },
          },
        ],
      },
    ];
    const read = draftFromGrants(existing, ws);
    const change = setScopeValue(
      ws.objects,
      read.draft.grants,
      contract('update'),
      'records',
      'department',
    );
    expect(
      grantsFromDraft(value(change.grants), {}, existing, ws)[0]?.actions[1]
        ?.policy?.scopes,
    ).toEqual({ records: department });
  });

  it('keeps stored scope keys the catalog does not declare', async () => {
    const { workspace: ws } = await workspace();
    const original: PermissionGrant[] = [
      {
        resource: { type: 'composite', id: 'contracts' },
        actions: [
          {
            action: 'view',
            policy: {
              type: 'composite',
              scopes: { records: 'department', pluginSlot: 'kept' },
            },
          },
        ],
      },
      {
        resource: { type: 'page', id: 'contracts' },
        actions: [{ action: 'access' }],
      },
    ];
    const { draft, filters } = draftFromGrants(original, ws);
    expect(
      sameGrants(grantsFromDraft(draft, filters, original, ws), original),
    ).toBe(true);
    const changed = grantsFromDraft(
      {
        ...draft,
        grants: { [contract('view')]: { scopes: { records: 'own' } } },
      },
      filters,
      original,
      ws,
    );
    expect(
      changed.find((grant) => grant.resource.id === 'contracts')?.actions[0]
        ?.policy?.scopes,
    ).toEqual({ records: 'own', pluginSlot: 'kept' });
  });

  it('labels the scopes of a multi-scope action with their registered collection titles', async () => {
    const { workspace: ws } = await workspace();
    const approve = objectOf(ws, 'Contracts')!.actions.find(
      (action) => action.id === contract('approve'),
    );
    // The server titles these scopes only with their keys; the registered tables have real names.
    expect(approve?.scopes?.map((slot) => slot.label)).toEqual([
      'Contract records',
      'Departments',
    ]);
  });

  it('overrides the label of a scope slot by its key, not its table name', async () => {
    const { workspace: ws } = await workspace({
      ...selection,
      business: selection.business.map((entry) => ({
        ...entry,
        scopeTitles: { contracts: 'Contracts by table' },
        actionScopeTitles: {
          approve: { contracts: 'Legacy table label', records: 'By slot' },
        },
      })),
    });
    expect(
      objectOf(ws, 'Contracts')!
        .actions.find((action) => action.id === contract('approve'))
        ?.scopes?.map((slot) => slot.label),
    ).toEqual(['By slot', 'Departments']);
  });
});

it('lists stored actions nothing declares any more, and removes only the chosen ones', () => {
  const grants: PermissionGrant[] = [
    {
      resource: { type: 'composite', id: 'contracts' },
      actions: [{ action: 'view' }, { action: 'legacyExport' }],
    },
    {
      resource: { type: 'resource', id: 'gone' },
      actions: [{ action: 'view' }],
    },
    // A type the catalog does not list here is not judged.
    {
      resource: { type: 'page', id: 'elsewhere' },
      actions: [{ action: 'access' }],
    },
  ];
  const lapsed = lapsedGrants(
    grants,
    source,
    (resource) => resource.id === 'gone',
  );
  expect(
    lapsed.map(({ id, label, tabOwned }) => ({ id, label, tabOwned })),
  ).toEqual([
    {
      id: 'composite:contracts/legacyExport',
      label: 'legacyExport',
      tabOwned: false,
    },
    { id: 'resource:gone/view', label: 'view', tabOwned: true },
  ]);
  expect(lapsed[0]?.object).toBe('Contracts');
  expect(
    withoutLapsed(
      grants,
      new Set(['composite:contracts/legacyExport', 'resource:gone/view']),
    ),
  ).toEqual([
    {
      resource: { type: 'composite', id: 'contracts' },
      actions: [{ action: 'view' }],
    },
    grants[2],
  ]);
});
