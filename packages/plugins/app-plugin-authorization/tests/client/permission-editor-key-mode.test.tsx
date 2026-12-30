// @vitest-environment jsdom
import { answerApi } from '@nocobase/app-testing/client';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  PermissionEditor,
  type PermissionObject,
  type PermissionMenuNode,
  type PermissionSettingsPage,
  type PermissionValue,
} from '../../client/components/permission-editor.js';
import {
  keyWorkspace,
  quickKeyGrants,
} from '../../client/settings/key-permission-model.js';
import type { PermissionWorkspace } from '../../client/settings/permissions-model.js';
import type { PermissionGrant } from '../../client/authorization-client.js';
import {
  KeyPermissionEditor,
  type KeyPermissionCeiling,
} from '../../client/settings/key-permission-editor.js';
import { KeyHiddenPermissions } from '../../client/settings/key-permission-parts.js';
import { authorizationSettingsToken } from '../../client/tokens.js';
import { renderSettingsClient } from '../helpers/settings-client.js';

const releases: PermissionObject = {
  id: 'rel:rel.apps',
  label: 'Apps',
  actions: [
    { id: 'view', label: 'View', view: true },
    { id: 'deploy', label: 'Deploy', risk: 'high' },
    {
      id: 'configure',
      label: 'Configure',
      managed: true,
      humanOnly: 'Configuring an App is a person’s only',
    },
    { id: 'rollback', label: 'Roll back', lapsed: true },
  ],
  footnote: 'You don’t have: Delete',
};

describe('the permission table of a credential', () => {
  it('keeps Business operations, with its empty state, when the operations catalog becomes empty', () => {
    const props = {
      menus: [],
      value: { menus: [], grants: {} },
      onChange: vi.fn(),
      defaultTab: 'objects' as const,
    };
    const view = render(<PermissionEditor {...props} objects={[releases]} />);
    expect(
      screen.getByRole('tab', { name: /Business operations/ }),
    ).toHaveAttribute('aria-selected', 'true');
    view.rerender(<PermissionEditor {...props} objects={[]} />);
    expect(
      screen.getByRole('tab', { name: /Business operations/ }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('status')).toHaveTextContent(
      'No business objects to configure',
    );
  });
  it('shows only the tabs asked for, an action only a person may take greyed out with its reason, and lapsed ones', async () => {
    const props = {
      menus: [],
      objects: [releases],
      value: { menus: [], grants: { view: {}, rollback: {} } },
      onChange: vi.fn(),
      builtInTabs: ['objects', 'settings'] as const,
      defaultTab: 'menus' as const,
    };
    // A role is edited for people, so it never tags what only a person may do.
    const role = render(<PermissionEditor {...props} />);
    expect(screen.queryByText('People only')).toBeNull();
    role.unmount();
    render(<PermissionEditor {...props} credential />);
    expect(screen.queryByRole('tab', { name: /Page access/ })).toBeNull();
    expect(
      screen.getByRole('tab', { name: 'Business operations' }),
    ).toHaveAttribute('aria-selected', 'true');
    const user = userEvent.setup();
    const humanOnly = screen.getByRole('button', { name: 'People only' });
    // Icon-only inline trigger (no repeated text), with a tooltip showing the label and reason.
    expect(humanOnly.querySelector('svg')).not.toBeNull();
    expect(humanOnly.textContent).toBe('');
    await user.click(humanOnly);
    const tooltip = await screen.findByText(
      'Configuring an App is a person’s only',
      { selector: '[data-slot="tooltip-content"] *' },
    );
    const tooltipContent = tooltip.closest(
      '[data-slot="tooltip-content"]',
    ) as HTMLElement;
    expect(tooltipContent).toBeVisible();
    expect(within(tooltipContent).getByText('People only')).toBeVisible();
    const configure = screen.getByRole('checkbox', { name: 'Configure' });
    expect(configure).toHaveAttribute('aria-disabled', 'true');
    expect(configure).not.toBeChecked();
    expect(screen.getByText('Lapsed')).toBeInTheDocument();
    expect(screen.getByText('Roll back')).toHaveClass('line-through');
    const row = screen
      .getByText('You don’t have: Delete')
      .closest('[data-slot=permission-object-footnote]');
    expect(row).not.toBeNull();
    expect(
      within(screen.getByText('Deploy').parentElement!).getByText('High risk'),
    ).toBeInTheDocument();
  });
});

describe('the permission table of an API key', () => {
  const orders: PermissionObject = {
    id: 'orders',
    label: 'Orders',
    actions: [
      { id: 'orders/view', label: 'View', view: true },
      { id: 'orders/edit', label: 'Edit', requires: ['orders/view'] },
      { id: 'orders/delete', label: 'Delete', risk: 'high' },
    ],
  };
  const users: PermissionObject = {
    id: 'users',
    label: 'Users',
    actions: [
      { id: 'users/view', label: 'View users', view: true, risk: 'sensitive' },
      {
        id: 'users/create',
        label: 'Create users',
        humanOnly: 'Only a person manages accounts',
      },
    ],
  };
  const usersPage: PermissionSettingsPage = {
    id: 'users',
    label: 'Users',
    objects: [users],
  };

  it('shows System settings as a module and its actions, with no page column, page warning or Warnings filter', async () => {
    const user = userEvent.setup();
    function Editor() {
      const [value, setValue] = useState<PermissionValue>({
        menus: [],
        grants: {},
      });
      return (
        <PermissionEditor
          menus={[]}
          objects={[orders]}
          settings={[
            {
              id: 'audit',
              label: 'Audit logs',
              objects: [
                {
                  id: 'audit',
                  label: 'Audit logs',
                  actions: [
                    { id: 'audit/read', label: 'Read', view: true },
                    { id: 'audit/export', label: 'Export' },
                  ],
                },
              ],
            },
          ]}
          value={value}
          onChange={setValue}
          credential
          builtInTabs={['objects', 'settings']}
          defaultTab='settings'
        />
      );
    }
    render(<Editor />);
    const table = document.querySelector(
      '[data-slot=permission-settings-table]',
    )!;
    expect(table).not.toHaveTextContent('Page access');
    expect(
      screen.queryByRole('button', { name: 'Warnings' }),
    ).not.toBeInTheDocument();
    expect(
      document.querySelector('[data-slot=permission-settings-summary]'),
    ).toBeNull();
    // Read sits in the actions column beside Export, and no page is asked for.
    await user.click(screen.getByRole('checkbox', { name: 'Export' }));
    expect(screen.getByRole('checkbox', { name: 'Export' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Read' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Read' }).closest('ul')).toBe(
      screen.getByRole('checkbox', { name: 'Export' }).closest('ul'),
    );
    expect(
      document.querySelector('[data-slot=permission-settings-page-gap]'),
    ).toBeNull();
  });

  it('keeps human-only actions disabled in place with their reasons instead of hiding them', () => {
    const binding = (id: string, action: string) => ({
      resource: { type: 'resource', id },
      action,
      view: action === 'view',
      scopes: [],
    });
    const workspace: PermissionWorkspace = {
      menus: [],
      objects: [orders],
      settings: [usersPage],
      bindings: new Map([
        ['orders/view', binding('orders', 'view')],
        ['orders/edit', binding('orders', 'edit')],
        ['orders/delete', binding('orders', 'delete')],
        ['users/view', binding('users', 'view')],
        ['users/create', binding('users', 'create')],
      ]),
      menuPages: new Map(),
      menuDefaults: {},
    };
    const limited = keyWorkspace(workspace, {
      ceiling: {
        unrestricted: false,
        grants: [
          {
            resource: { type: 'resource', id: 'orders' },
            actions: [
              { action: 'view', humanOnly: null },
              { action: 'edit', humanOnly: 'Only a person edits orders' },
            ],
          },
          {
            resource: { type: 'resource', id: 'users' },
            actions: [
              { action: 'view', humanOnly: null, risk: 'sensitive' },
              { action: 'create', humanOnly: null },
            ],
          },
        ],
      },
      systemKey: false,
      selectedLabel: 'Selected records',
      shown: undefined,
      lapsed: new Set(),
      text: (value) => (typeof value === 'string' ? value : value.key),
      missing: (actions) => `You don't have: ${actions.join(', ')}`,
    });
    expect(limited.objects[0]?.actions).toEqual([
      expect.objectContaining({ id: 'orders/view' }),
      expect.objectContaining({
        id: 'orders/edit',
        managed: true,
        humanOnly: 'Only a person edits orders',
      }),
    ]);
    expect(limited.objects[0]?.footnote).toBe("You don't have: Delete");
    expect(limited.settings[0]?.objects[0]?.actions).toEqual([
      expect.objectContaining({ id: 'users/view' }),
      expect.objectContaining({
        id: 'users/create',
        managed: true,
        humanOnly: 'Only a person manages accounts',
      }),
    ]);
    expect(limited.hidden).toEqual([]);
  });

  it('sets a draft read only, to everything or to nothing, never turning on what is risky or sensitive', () => {
    const objects = [orders, users];
    const grants = { 'orders/edit': {}, 'orders/view': {} };
    expect(
      Object.keys(quickKeyGrants(objects, grants, 'readOnly')).sort(),
    ).toEqual(['orders/view']);
    expect(
      Object.keys(quickKeyGrants(objects, {}, 'everything')).sort(),
    ).toEqual(['orders/edit', 'orders/view']);
    expect(quickKeyGrants(objects, grants, 'clear')).toEqual({});
  });
});

describe('the whole permissions of an API key', () => {
  const grant = (
    type: string,
    id: string,
    ...actions: string[]
  ): PermissionGrant => ({
    resource: { type, id },
    actions: actions.map((action) => ({ action })),
  });
  const catalog = {
    sections: [
      {
        name: 'business',
        title: 'Business operations',
        order: 100,
        subsections: [
          {
            name: 'sales',
            title: 'Sales',
            resources: [
              {
                type: 'resource',
                id: 'orders',
                surface: 'app',
                title: 'Orders',
                actions: [
                  { name: 'view', title: 'View orders' },
                  { name: 'edit', title: 'Edit orders', requires: ['view'] },
                ],
              },
              {
                type: 'resource',
                id: 'portal.quotes',
                surface: 'portal:supplier',
                title: 'Supplier quotes',
                actions: [{ name: 'view', title: 'View quotes' }],
              },
            ],
          },
        ],
      },
    ],
    recordAccess: [],
    subjectTypes: [],
    collections: [],
  };
  const ceiling: KeyPermissionCeiling = {
    unrestricted: false,
    grants: [
      {
        resource: { type: 'resource', id: 'orders' },
        actions: [
          { action: 'view', humanOnly: null },
          { action: 'edit', humanOnly: null },
        ],
      },
      {
        resource: { type: 'resource', id: 'portal.quotes' },
        actions: [{ action: 'view', humanOnly: null }],
      },
      {
        resource: { type: 'mail', id: 'mail.management' },
        actions: [
          { action: 'view', humanOnly: null },
          { action: 'process', humanOnly: null },
        ],
      },
    ],
  };
  // Granted outside every table: Mail, which no tab shows, and a portal's quotes, which the portal tab owns.
  const initial = [
    grant('resource', 'orders', 'view', 'edit'),
    grant('mail', 'mail.management', 'view', 'process'),
    grant('resource', 'portal.quotes', 'view'),
  ];
  async function mount() {
    const saved: (readonly PermissionGrant[])[] = [];
    const received: (readonly PermissionGrant[])[] = [];
    function Host() {
      const [value, setValue] = useState<readonly PermissionGrant[]>(initial);
      return (
        <KeyPermissionEditor
          value={value}
          ceiling={ceiling}
          systemKey
          quick={{ readOnly: true, clear: true }}
          onChange={(next) => {
            saved.push(next);
            setValue(next);
          }}
        />
      );
    }
    const view = await renderSettingsClient(<Host />, {
      fetch: answerApi(
        vi.fn(({ path }: { path: string }) =>
          path === 'authorization/permissionSets/grantableOptions'
            ? { data: catalog }
            : { data: { unrestricted: true, permissions: [] } },
        ),
      ),
    });
    view.app.container.resolve(authorizationSettingsToken).roleTabs.add({
      key: 'portals',
      title: 'Multi-portal',
      targets: ['role', 'apiKey'],
      resourceTypes: ['portal'],
      surfaces: ['portal:*'],
      component: async () => ({
        default: ({ value, onChange, target }) => {
          received.push(value);
          return (
            <button
              type='button'
              onClick={() =>
                onChange([grant('resource', 'portal.quotes', 'view')])
              }
            >
              Portal tab for {target}
            </button>
          );
        },
      }),
    });
    return { saved, received };
  }
  const ids = (grants: readonly PermissionGrant[] | undefined) =>
    (grants ?? []).flatMap((entry) =>
      entry.actions.map((item) => `${entry.resource.id}/${item.action}`),
    );

  it('sets a portal resource in the portal tab only, and saves what that tab writes without touching the rest', async () => {
    const user = userEvent.setup();
    const { saved, received } = await mount();
    expect(await screen.findByText('Orders')).toBeVisible();
    expect(screen.queryByText('Supplier quotes')).not.toBeInTheDocument();
    // Every tab shows only its title, so no number can disagree with what the key holds.
    for (const tab of screen.getAllByRole('tab'))
      expect(tab.textContent).not.toMatch(/\d/);
    const tab = await screen.findByRole('tab', { name: /Multi-portal/ });
    // The tab's module loads while the click is in progress; awaiting it lets React render the loaded tab.
    await act(async () => {
      await user.click(tab);
    });
    const button = await screen.findByRole('button', {
      name: 'Portal tab for apiKey',
    });
    expect(ids(received.at(-1))).toEqual(['portal.quotes/view']);
    await user.click(button);
    expect(ids(saved.at(-1)).sort()).toEqual(
      [
        'mail.management/process',
        'mail.management/view',
        'orders/edit',
        'orders/view',
        'portal.quotes/view',
      ].sort(),
    );
  });

  it('sets the whole key read only or clears it, extension tabs included and nothing left that no tab shows', async () => {
    const user = userEvent.setup();
    const { saved } = await mount();
    await user.click(await screen.findByRole('button', { name: 'Read only' }));
    await waitFor(() =>
      expect(ids(saved.at(-1)).sort()).toEqual([
        'orders/view',
        'portal.quotes/view',
      ]),
    );
    // Changed, every tab still shows only its icon and title.
    for (const tab of screen.getAllByRole('tab')) {
      expect(tab.textContent).not.toMatch(/\d/);
      expect(tab.querySelector('svg')).not.toBeNull();
    }
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(saved.at(-1)).toEqual([]);
  });
});

describe('what a system key may be given', () => {
  const catalog = {
    sections: [
      {
        name: 'business',
        title: 'Business',
        subsections: [
          {
            name: 'general',
            title: 'General',
            resources: [
              {
                type: 'resource',
                id: 'agents',
                title: 'Agents',
                actions: [
                  { name: 'read.related', title: 'Read own agents' },
                  { name: 'read.all', title: 'Read all agents' },
                  { name: 'edit.related', title: 'Manage own agents' },
                  { name: 'edit.all', title: 'Manage all agents' },
                ],
              },
              {
                type: 'resource',
                id: 'notes',
                title: 'Notes',
                actions: [
                  { name: 'propose.related', title: 'Propose own notes' },
                ],
              },
              {
                type: 'resource',
                id: 'orders',
                title: 'Orders',
                actions: [
                  { name: 'view', title: 'View orders' },
                  { name: 'edit', title: 'Edit orders' },
                ],
                dataScopes: Object.fromEntries(
                  ['view', 'edit'].map((action) => [
                    action,
                    [
                      {
                        key: 'orders',
                        collection: 'orders',
                        title: 'Orders',
                        fields: [],
                        recordAccess: ['allRecords', 'mine'],
                        defaultValue: 'mine',
                      },
                    ],
                  ]),
                ),
              },
            ],
          },
        ],
      },
    ],
    recordAccess: [
      { key: 'allRecords', title: 'All records' },
      { key: 'mine', title: 'My records' },
    ],
    subjectTypes: [],
    collections: [],
  };
  const unrestricted: KeyPermissionCeiling = { unrestricted: true, grants: [] };
  const holding = (
    records: { readonly view: readonly string[]; readonly edit: string[] },
    ...agents: readonly string[]
  ): KeyPermissionCeiling => ({
    unrestricted: false,
    grants: [
      {
        resource: { type: 'resource', id: 'agents' },
        actions: agents.map((action) => ({ action, humanOnly: null })),
      },
      {
        resource: { type: 'resource', id: 'orders' },
        actions: (['view', 'edit'] as const).map((action) => ({
          action,
          humanOnly: null,
          scopes: { orders: records[action] },
        })),
      },
    ],
  });
  const all = { view: ['allRecords'], edit: ['allRecords'] };
  const own = { view: ['mine'], edit: ['mine'] };
  // Sees every order, edits only their own.
  const mixed = { view: ['allRecords'], edit: ['mine'] };
  async function mount(props: {
    readonly systemKey: boolean;
    readonly ceiling: KeyPermissionCeiling;
    readonly initial?: readonly PermissionGrant[];
    readonly readOnly?: boolean;
    /** The records the host's picker chooses. */
    readonly pick?: readonly string[];
  }) {
    const saved: (readonly PermissionGrant[])[] = [];
    function Host() {
      const [value, setValue] = useState(props.initial ?? []);
      return (
        <KeyPermissionEditor
          value={value}
          ceiling={props.ceiling}
          systemKey={props.systemKey}
          readOnly={props.readOnly}
          quick={{ everything: true, readOnly: true }}
          scopeRecords={({ action, onChange }) => (
            <button
              type='button'
              onClick={() => onChange(props.pick ?? ['o1'])}
            >
              Pick for {action}
            </button>
          )}
          onChange={(next) => {
            saved.push(next);
            setValue(next);
          }}
        />
      );
    }
    await renderSettingsClient(<Host />, {
      fetch: answerApi(
        vi.fn(({ path }: { path: string }) =>
          path === 'authorization/permissionSets/grantableOptions'
            ? { data: catalog }
            : { data: { unrestricted: true, permissions: [] } },
        ),
      ),
    });
    await screen.findByText('Agents');
    return saved;
  }
  const ids = (grants: readonly PermissionGrant[] | undefined) =>
    (grants ?? []).flatMap((entry) =>
      entry.actions.map((item) => `${entry.resource.id}/${item.action}`),
    );
  const orderScopes = (grants: readonly PermissionGrant[] | undefined) =>
    Object.fromEntries(
      (grants ?? [])
        .filter((entry) => entry.resource.id === 'orders')
        .flatMap((entry) =>
          entry.actions.map((item) => [
            item.action,
            (item.policy?.scopes as Record<string, unknown> | undefined)
              ?.orders,
          ]),
        ),
    );

  it.each([
    ['the header', 'checkbox', 'All operations'],
    ['a row', 'checkbox', 'All operations on Agents'],
    ['a quick setting', 'button', 'Everything I can do'],
  ])(
    'offers no action counted from a person, and selects none with %s',
    async (_name, role, name) => {
      const user = userEvent.setup();
      const saved = await mount({ systemKey: true, ceiling: unrestricted });
      expect(
        screen.getByRole('checkbox', { name: 'Manage all agents' }),
      ).toBeVisible();
      expect(screen.queryByText('Manage own agents')).not.toBeInTheDocument();
      // A module with nothing else to offer leaves no empty row.
      expect(screen.queryByText('Notes')).not.toBeInTheDocument();
      await user.click(screen.getByRole(role, { name }));
      expect(ids(saved.at(-1))).toEqual(
        expect.arrayContaining(['agents/read.all', 'agents/edit.all']),
      );
      expect(ids(saved.at(-1)).join()).not.toContain('.related');
    },
  );

  it('names only what the giver lacks and a system key could hold as missing', async () => {
    await mount({
      systemKey: true,
      ceiling: holding(all, 'read.related', 'read.all'),
    });
    expect(screen.getByText(/Manage all agents/)).toBeVisible();
    expect(screen.queryByText(/own agents/)).not.toBeInTheDocument();
  });

  it('still offers a personal key the actions counted from its owner', async () => {
    const user = userEvent.setup();
    const saved = await mount({ systemKey: false, ceiling: unrestricted });
    expect(screen.getByText('Notes')).toBeVisible();
    await user.click(
      screen.getByRole('checkbox', { name: 'All operations on Agents' }),
    );
    expect(ids(saved.at(-1))).toContain('agents/edit.related');
  });

  it('shows a read-only key every action it holds', async () => {
    await mount({
      systemKey: true,
      ceiling: unrestricted,
      readOnly: true,
      initial: [
        {
          resource: { type: 'resource', id: 'agents' },
          actions: [{ action: 'edit.related' }],
        },
      ],
    });
    expect(screen.getByText('Manage own agents')).toBeVisible();
  });

  it.each([
    ['every record', unrestricted, 'allRecords', 'allRecords'],
    ['only records of their own', holding(own, 'read.all'), '', ''],
    ['more to view than to edit', holding(mixed, 'read.all'), 'allRecords', ''],
  ])(
    'gives a newly selected action the scope shown when the giver holds %s',
    async (_name, ceiling, view, edit) => {
      const user = userEvent.setup();
      const saved = await mount({ systemKey: true, ceiling });
      await user.click(
        screen.getByRole('checkbox', { name: 'All operations on Orders' }),
      );
      expect(orderScopes(saved.at(-1))).toEqual({ view, edit });
      // Following View only while it is given the same scope.
      expect(
        screen.queryByRole('button', { name: /^Data scope of Edit orders/ })
          ?.textContent,
      ).toBe(ceiling === unrestricted ? 'Same as view' : 'Use default rules');
    },
  );

  it('still needs the View of another object once an action has a scope of its own', () => {
    const scope = (follows?: string) => ({
      key: 'orders',
      collection: 'orders',
      fields: [],
      visible: true,
      defaultValue: 'allRecords',
      follows,
    });
    const resource = (id: string) => ({ type: 'resource', id });
    const options = [{ value: 'allRecords', label: 'All records' }];
    const limited = keyWorkspace(
      {
        menus: [],
        objects: [
          {
            id: 'orders',
            label: 'Orders',
            actions: [
              {
                id: 'orders/view',
                label: 'View',
                view: true,
                scopes: [{ id: 'orders', options }],
              },
            ],
          },
          {
            id: 'bills',
            label: 'Bills',
            actions: [
              { id: 'bills/view', label: 'View', view: true },
              {
                id: 'bills/send',
                label: 'Send',
                scopes: [{ id: 'orders', options, followsView: 'orders/view' }],
              },
            ],
          },
        ],
        settings: [],
        bindings: new Map([
          [
            'orders/view',
            {
              resource: resource('orders'),
              action: 'view',
              view: true,
              scopes: [scope()],
            },
          ],
          [
            'bills/view',
            {
              resource: resource('bills'),
              action: 'view',
              view: true,
              scopes: [],
            },
          ],
          [
            'bills/send',
            {
              resource: resource('bills'),
              action: 'send',
              view: false,
              scopes: [scope('orders/view')],
            },
          ],
        ]),
        menuPages: new Map(),
        menuDefaults: {},
      },
      {
        ceiling: {
          unrestricted: true,
          grants: [
            {
              resource: resource('bills'),
              actions: [
                {
                  action: 'send',
                  humanOnly: null,
                  scopes: { orders: ['mine'] },
                },
              ],
            },
          ],
        },
        systemKey: true,
        selectedLabel: 'Selected records',
        shown: undefined,
        lapsed: new Set(),
        text: (value) => (typeof value === 'string' ? value : value.key),
        missing: () => '',
      },
    );
    expect(limited.objects[1]?.actions[1]?.requires).toEqual([
      'bills/view',
      'orders/view',
    ]);
    expect(limited.bindings.get('bills/send')?.scopes[0]).toMatchObject({
      follows: undefined,
      defaultValue: '__none__',
    });
  });

  it('chooses records for an action the giver holds less of apart from View', async () => {
    const user = userEvent.setup();
    const saved = await mount({
      systemKey: true,
      ceiling: holding(mixed, 'read.all'),
    });
    await user.click(
      screen.getByRole('checkbox', { name: 'All operations on Orders' }),
    );
    const choose = async (action: string, name: string) => {
      await user.click(
        screen.getByRole('button', {
          name: new RegExp(`^Data scope of ${action} orders`),
        }),
      );
      await user.click(await screen.findByRole('combobox'));
      if (action === 'Edit')
        expect(
          await screen.findByRole('option', { name: 'All records' }),
        ).toHaveAttribute('aria-disabled', 'true');
      await user.click(await screen.findByRole('option', { name }));
      await user.click(
        await screen.findByRole('button', {
          name: `Pick for ${action.toLowerCase()}`,
        }),
      );
      await user.keyboard('{Escape}');
    };
    const picked = { type: 'records', ids: ['o1'] };
    await choose('View', 'Selected records');
    expect(orderScopes(saved.at(-1))).toEqual({ view: picked, edit: '' });
    await choose('Edit', 'Selected records');
    expect(orderScopes(saved.at(-1))).toEqual({ view: picked, edit: picked });
    // Holding the same records as View, it still shows a scope of its own.
    expect(
      screen.getByRole('button', { name: /^Data scope of Edit orders/ }),
    ).toHaveTextContent('Selected records');
  });

  it('gives actions that follow View the records chosen for View', async () => {
    const user = userEvent.setup();
    const saved = await mount({ systemKey: true, ceiling: unrestricted });
    await user.click(
      screen.getByRole('checkbox', { name: 'All operations on Orders' }),
    );
    await user.click(
      screen.getByRole('button', { name: /^Data scope of View orders/ }),
    );
    await user.click(await screen.findByRole('combobox'));
    await user.click(
      await screen.findByRole('option', { name: 'Selected records' }),
    );
    const none = { type: 'records', ids: [] };
    expect(orderScopes(saved.at(-1))).toEqual({ view: none, edit: none });
    await user.click(
      await screen.findByRole('button', { name: 'Pick for view' }),
    );
    const picked = { type: 'records', ids: ['o1'] };
    expect(orderScopes(saved.at(-1))).toEqual({ view: picked, edit: picked });
  });

  const orders = (view: unknown, edit: unknown): PermissionGrant[] => [
    {
      resource: { type: 'resource', id: 'orders' },
      actions: Object.entries({ view, edit }).map(([action, scope]) => ({
        action,
        policy: { type: 'composite', scopes: { orders: scope } },
      })),
    },
  ];
  const records = (...chosen: string[]) => ({ type: 'records', ids: chosen });
  const pickOrders = async (
    user: ReturnType<typeof userEvent.setup>,
    action: string,
    option: string,
  ) => {
    const tag = new RegExp(`^Data scope of ${action} orders`);
    await user.click(screen.getByRole('button', { name: tag }));
    await user.click(await screen.findByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: option }));
    await user.keyboard('{Escape}');
  };

  it('keeps the scope a saved key gives Edit when View narrows and widens, until it is set to Same as view', async () => {
    const user = userEvent.setup();
    const saved = await mount({
      systemKey: false,
      ceiling: unrestricted,
      initial: orders('allRecords', 'mine'),
    });
    await pickOrders(user, 'View', 'My records');
    expect(orderScopes(saved.at(-1))).toEqual({ view: 'mine', edit: 'mine' });
    await pickOrders(user, 'View', 'All records');
    expect(orderScopes(saved.at(-1))).toEqual({
      view: 'allRecords',
      edit: 'mine',
    });
    await pickOrders(user, 'Edit', 'Same as view (All records)');
    expect(
      screen.getByRole('button', { name: /^Data scope of Edit orders/ }),
    ).toHaveTextContent('Same as view');
    await pickOrders(user, 'View', 'My records');
    await pickOrders(user, 'View', 'All records');
    expect(orderScopes(saved.at(-1))).toEqual({
      view: 'allRecords',
      edit: 'allRecords',
    });
  });

  it.each([
    ['drops only the record View lost', ['o1', 'o2'], ['o1']],
    ['keeps none when View keeps none of its records', ['o2'], []],
    ['keeps its records when View keeps them all', ['o3'], ['o3']],
  ])(
    'limits the records of Edit to those View keeps: %s',
    async (_name, before, after) => {
      const user = userEvent.setup();
      const saved = await mount({
        systemKey: true,
        ceiling: unrestricted,
        initial: orders(records('o1', 'o2', 'o3'), records(...before)),
        pick: ['o1', 'o3'],
      });
      await user.click(
        await screen.findByRole('button', {
          name: /^Data scope of View orders/,
        }),
      );
      await user.click(
        await screen.findByRole('button', { name: 'Pick for view' }),
      );
      expect(orderScopes(saved.at(-1))).toEqual({
        view: records('o1', 'o3'),
        edit: records(...after),
      });
    },
  );

  it.each([false, true])(
    'names the records chosen for Edit once View is wider (read-only: %s)',
    async (readOnly) => {
      const user = userEvent.setup();
      await mount({
        systemKey: true,
        ceiling: unrestricted,
        initial: [
          {
            resource: { type: 'resource', id: 'agents' },
            actions: [{ action: 'read.all' }],
          },
          ...orders(
            readOnly ? 'allRecords' : records('o1', 'o2'),
            records('o1'),
          ),
        ],
        readOnly,
      });
      if (!readOnly) await pickOrders(user, 'View', 'All records');
      const tag = await screen.findByRole('button', {
        name: /^Data scope of Edit orders/,
      });
      expect(tag).toHaveTextContent(/^Selected records$/);
      expect(tag).toHaveAccessibleName(/Selected records/);
      await user.click(tag);
      const select = await screen.findByRole('combobox');
      expect(select).toHaveTextContent(/^Selected records/);
      if (readOnly) return;
      await user.click(select);
      expect(
        (await screen.findAllByRole('option')).map((item) => item.textContent),
      ).toEqual([
        'Same as view (All records)',
        'All records',
        'My records',
        'Use default rules',
        'Selected records',
      ]);
    },
  );

  it('keeps the records a saved key chose for Edit apart from View’s, and never adds to them', async () => {
    const user = userEvent.setup();
    const saved = await mount({
      systemKey: true,
      ceiling: unrestricted,
      initial: orders(records('o1', 'o2'), records('o1', 'o2')),
    });
    // The host's picker leaves View only o1: Edit is limited to it, and Undo brings both lists back.
    await user.click(
      await screen.findByRole('button', { name: /^Data scope of View orders/ }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Pick for view' }),
    );
    await user.keyboard('{Escape}');
    expect(orderScopes(saved.at(-1))).toEqual({
      view: records('o1'),
      edit: records('o1'),
    });
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(orderScopes(saved.at(-1))).toEqual({
      view: records('o1', 'o2'),
      edit: records('o1', 'o2'),
    });
    // Every record holds the chosen ones: Edit keeps them.
    await pickOrders(user, 'View', 'All records');
    expect(orderScopes(saved.at(-1))).toEqual({
      view: 'allRecords',
      edit: records('o1', 'o2'),
    });
    // A View without records leaves Edit none; Undo in the table restores the records Edit had.
    await pickOrders(user, 'View', 'Selected records');
    expect(orderScopes(saved.at(-1))).toEqual({
      view: records(),
      edit: records(),
    });
    await user.click(
      within(await screen.findByRole('status')).getByRole('button', {
        name: 'Undo',
      }),
    );
    expect(orderScopes(saved.at(-1))).toEqual({
      view: 'allRecords',
      edit: records('o1', 'o2'),
    });
  });
});

describe('the role permission editor', () => {
  const orders: PermissionObject = {
    id: 'resource:orders',
    code: 'resource:orders',
    label: 'Orders',
    actions: [
      { id: 'orders/view', label: 'View', view: true },
      { id: 'orders/edit', label: 'Edit', requires: ['orders/view'] },
      { id: 'orders/delete', label: 'Delete', risk: 'high' },
    ],
  };
  const users: PermissionObject = {
    id: 'resource:users',
    label: 'Users',
    actions: [
      { id: 'users/view', label: 'View users', view: true, risk: 'sensitive' },
      { id: 'users/create', label: 'Create users', requires: ['users/view'] },
      { id: 'users/edit', label: 'Edit users', requires: ['users/view'] },
    ],
  };
  function Editor(props: {
    readonly initial: PermissionValue;
    readonly settings?: readonly PermissionSettingsPage[];
    readonly menus?: readonly PermissionMenuNode[];
    readonly menuDefaults?: Readonly<Record<string, readonly string[]>>;
    readonly tab?: 'menus' | 'objects' | 'settings';
    readonly objects?: readonly PermissionObject[];
    readonly revealObjects?: { readonly ids: readonly string[] };
  }) {
    const [value, setValue] = useState(props.initial);
    return (
      <PermissionEditor
        menus={props.menus ?? []}
        menuDefaults={props.menuDefaults}
        objects={props.objects ?? [orders]}
        settings={props.settings}
        value={value}
        onChange={setValue}
        defaultTab={props.tab ?? (props.settings ? 'settings' : 'objects')}
        revealObjects={props.revealObjects}
      />
    );
  }

  it.each([false, true])(
    'limits business selection to search results (grouped: %s)',
    async (grouped) => {
      const user = userEvent.setup();
      const objects = grouped
        ? [
            { ...orders, group: 'Sales' },
            { ...users, group: 'Sales' },
            { ...releases, group: 'Tools' },
          ]
        : [orders, users];
      render(<Editor initial={{ menus: [], grants: {} }} objects={objects} />);
      const search = screen.getByPlaceholderText('Search this tab');
      await user.type(search, 'Users');
      const toggle = screen.getByRole('checkbox', {
        name: grouped ? 'All operations in Sales' : 'All operations',
      });
      await user.click(toggle);
      expect(toggle).toBeChecked();
      await user.clear(search);
      expect(
        screen.getByRole('checkbox', { name: 'View users' }),
      ).toBeChecked();
      expect(
        screen.getByRole('checkbox', { name: 'Delete' }),
      ).not.toBeChecked();
    },
  );

  it('identifies each object in a high-risk credential batch', async () => {
    const user = userEvent.setup();
    render(
      <PermissionEditor
        menus={[]}
        objects={[
          orders,
          {
            ...users,
            actions: [{ id: 'users/delete', label: 'Delete', risk: 'high' }],
          },
        ]}
        credential
        defaultTab='objects'
        value={{ menus: [], grants: {} }}
        onChange={vi.fn()}
      />,
    );
    await user.click(screen.getByRole('checkbox', { name: 'All operations' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('Orders: Delete');
    expect(dialog).toHaveTextContent('Users: Delete');
  });

  it('turns off what needs View at once, says so and offers Undo', async () => {
    const user = userEvent.setup();
    render(
      <Editor
        initial={{
          menus: [],
          grants: { 'orders/view': {}, 'orders/edit': {} },
        }}
      />,
    );
    await user.click(screen.getByRole('checkbox', { name: 'View' }));
    expect(screen.getByRole('checkbox', { name: 'Edit' })).not.toBeChecked();
    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent(
      'Turned off View, and Edit, which needs it.',
    );
    expect(toast).toHaveAttribute('data-tone', 'info');
    await user.click(within(toast).getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('checkbox', { name: 'View' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Edit' })).toBeChecked();
    // Filters and internal ids help a large tab: only what is on, then the ids beside the titles.
    await user.click(
      screen.getByRole('button', { name: 'High risk / sensitive' }),
    );
    expect(screen.getByText('Orders')).toBeVisible();
    await user.click(
      screen.getByRole('switch', { name: 'Show permission IDs' }),
    );
    expect(screen.getByText('resource:orders')).toBeVisible();
  });

  it('warns when settings actions are on without their page, except for ones that work without it', async () => {
    const user = userEvent.setup();
    const page = (id: string, unlinked: boolean): PermissionSettingsPage => ({
      id,
      label: id === 'keys' ? 'API keys' : 'Audit logs',
      objects: [
        {
          id: `page:${id}`,
          label: 'Page',
          actions: [{ id: `${id}/open`, label: 'Allow access', view: true }],
        },
        {
          id: `resource:${id}`,
          label: 'Resource',
          actions: [{ id: `${id}/use`, label: `Use ${id}` }],
        },
      ],
      ...(unlinked ? { unlinked: [`resource:${id}`] } : {}),
    });
    render(
      <Editor
        initial={{ menus: [], grants: { 'logs/use': {}, 'keys/use': {} } }}
        settings={[page('logs', false), page('keys', true)]}
      />,
    );
    const logs = screen.getByRole('region', { name: 'Audit logs' });
    expect(within(logs).getByRole('note')).toHaveTextContent(
      'Actions are on, but this role cannot open the page.',
    );
    const keys = screen.getByRole('region', { name: 'API keys' });
    expect(within(keys).queryByRole('note')).not.toBeInTheDocument();
    expect(
      keys.querySelector('[data-slot=permission-settings-page-optional]'),
    ).toBeNull();
    await user.click(
      within(logs).getByRole('button', { name: 'Open the page' }),
    );
    expect(
      within(logs).getByRole('switch', { name: 'Enter page' }),
    ).toBeChecked();
    expect(within(logs).queryByRole('note')).not.toBeInTheDocument();
  });

  it('takes back only the View a page turned on, and then says the page opens empty', async () => {
    const user = userEvent.setup();
    render(
      <Editor
        tab='menus'
        initial={{ menus: [], grants: {} }}
        menus={[
          {
            id: 'menu:orders',
            label: 'Order list',
            uses: { primary: ['resource:orders'] },
          },
        ]}
        menuDefaults={{ 'menu:orders': ['orders/view'] }}
      />,
    );
    await user.click(screen.getByRole('checkbox', { name: 'Order list' }));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('checkbox', { name: 'Order list' })).toBeChecked();
    expect(screen.getByText('Opens empty')).toBeVisible();
    // Turning View on from the warning brings the page back to working order.
    await user.click(screen.getByRole('button', { name: 'Turn on “View”' }));
    expect(screen.queryByText('Opens empty')).not.toBeInTheDocument();
  });

  it('turns on what a settings page declares when it opens, takes back only that, and asks for it while missing', async () => {
    const user = userEvent.setup();
    const roles: PermissionSettingsPage = {
      id: 'roles',
      label: 'Roles',
      objects: [
        {
          id: 'page:settings.roles',
          label: 'Roles',
          actions: [{ id: 'roles/open', label: 'Allow access', view: true }],
        },
        {
          id: 'resource:authorization.roles',
          label: 'Roles',
          actions: [{ id: 'roles/view', label: 'View roles', view: true }],
        },
      ],
      defaults: ['roles/view'],
    };
    render(<Editor initial={{ menus: [], grants: {} }} settings={[roles]} />);
    const region = screen.getByRole('region', { name: 'Roles' });
    await user.click(
      within(region).getByRole('switch', { name: 'Enter page' }),
    );
    expect(
      within(region).getByRole('checkbox', { name: 'View roles' }),
    ).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(
      within(region).getByRole('switch', { name: 'Enter page' }),
    ).toBeChecked();
    expect(
      within(region).getByRole('checkbox', { name: 'View roles' }),
    ).not.toBeChecked();
    expect(within(region).getByRole('note')).toHaveTextContent(
      'The page opens, but this role cannot view what it lists',
    );
    await user.click(
      within(region).getByRole('button', { name: 'Turn on “View roles”' }),
    );
    expect(within(region).queryByRole('note')).not.toBeInTheDocument();
  });
  it('opens a page of several objects without adding one more View, and warns only while it shows none', async () => {
    const user = userEvent.setup();
    const approvals: PermissionSettingsPage = {
      id: 'approvals',
      label: 'Approvals',
      objects: [
        {
          id: 'page:settings.approvals',
          label: 'Approvals',
          actions: [
            { id: 'approvals/open', label: 'Allow access', view: true },
          ],
        },
        {
          id: 'resource:flows',
          label: 'Flows',
          actions: [
            { id: 'flows/view', label: 'View flows', view: true },
            { id: 'flows/manage', label: 'Manage flows', risk: 'high' },
          ],
        },
        {
          id: 'resource:documents',
          label: 'Documents',
          actions: [{ id: 'documents/view', label: 'View all', view: true }],
        },
        {
          id: 'resource:policies',
          label: 'Policies',
          actions: [
            { id: 'policies/view', label: 'View policies', view: true },
          ],
        },
      ],
      unlinked: ['resource:policies'],
      defaults: ['flows/view'],
    };
    render(
      <Editor initial={{ menus: [], grants: {} }} settings={[approvals]} />,
    );
    const region = screen.getByRole('region', { name: 'Approvals' });
    const box = (name: string) =>
      within(region).getByRole('checkbox', { name });
    const entry = within(region).getByRole('switch', { name: 'Enter page' });
    const note = () => within(region).queryByRole('note');
    const missing = 'The page opens, but this role cannot view what it lists';

    // Documents alone fill the page: opening it leaves flows off.
    await user.click(box('View all'));
    await user.click(
      within(region).getByRole('button', { name: 'Open the page' }),
    );
    expect(entry).toBeChecked();
    expect(box('View flows')).not.toBeChecked();
    expect(note()).not.toBeInTheDocument();

    // With none left the page is empty, and either View fills it again; a reference-only object does not.
    await user.click(box('View all'));
    await user.click(box('View policies'));
    expect(note()).toHaveTextContent(missing);
    expect(
      within(note()!)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Turn on “View flows”', 'Turn on “View all”']);
    await user.click(
      within(region).getByRole('button', { name: 'Turn on “View all”' }),
    );
    expect(note()).not.toBeInTheDocument();

    // Turning on an action never opens the page by itself; from nothing, opening it turns on its default.
    await user.click(box('View all'));
    await user.click(entry);
    expect(entry).not.toBeChecked();
    await user.click(box('Manage flows'));
    expect(box('View flows')).toBeChecked();
    expect(entry).not.toBeChecked();
    expect(note()).toHaveTextContent('this role cannot open the page');
    await user.click(box('View flows'));
    await user.click(entry);
    expect(box('View flows')).toBeChecked();
    expect(box('View all')).not.toBeChecked();
  });
  it('lists settings actions in one grid by risk, behind a switch that opens the page, in groups that fold', async () => {
    const user = userEvent.setup();
    const keys: PermissionSettingsPage = {
      id: 'keys',
      label: 'API keys',
      group: 'Accounts',
      objects: [
        {
          id: 'page:keys',
          label: 'API keys',
          actions: [{ id: 'keys/open', label: 'Open page', view: true }],
        },
        {
          id: 'resource:system-keys',
          label: 'System keys',
          actions: [
            { id: 'system/delete', label: 'Delete', risk: 'high' },
            { id: 'system/view', label: 'View', view: true },
          ],
        },
        {
          id: 'resource:personal-keys',
          label: 'Personal keys',
          actions: [
            { id: 'personal/revoke', label: 'Revoke', risk: 'sensitive' },
            { id: 'personal/create', label: 'Create' },
            { id: 'personal/view', label: 'View', view: true },
          ],
        },
      ],
    };
    const jobs: PermissionSettingsPage = {
      id: 'jobs',
      label: 'Schedules',
      group: 'Automation',
      objects: [
        {
          id: 'page:jobs',
          label: 'Schedules',
          actions: [{ id: 'jobs/open', label: 'Open page', view: true }],
        },
      ],
    };
    render(
      <Editor initial={{ menus: [], grants: {} }} settings={[keys, jobs]} />,
    );
    const region = screen.getByRole('region', { name: 'API keys' });
    // No subheading per object: one grid, View first, then ordinary, sensitive and high-risk actions.
    expect(
      [
        ...region.querySelectorAll(
          '[data-slot=permission-actions] [data-slot=permission-action] label',
        ),
      ].map((label) => label.textContent),
    ).toEqual([
      // A name two objects share says whose it is.
      'System keys: View',
      'Personal keys: View',
      'Create',
      'Revoke',
      'Delete',
    ]);
    expect(within(region).queryByText(/\d+\s*\/\s*\d+/)).toBeNull();
    await user.click(
      within(region).getByRole('switch', { name: 'Enter page' }),
    );
    expect(
      within(region).getByRole('switch', { name: 'Enter page' }),
    ).toBeChecked();
    // A group folds away and back.
    const fold = screen.getByRole('button', {
      name: 'Show or hide Automation',
    });
    expect(fold).toHaveAttribute('aria-expanded', 'true');
    await user.click(fold);
    expect(screen.queryByRole('region', { name: 'Schedules' })).toBeNull();
    await user.click(fold);
    expect(screen.getByRole('region', { name: 'Schedules' })).toBeVisible();
  });

  it('selects all configurable actions in a group or table, including risky ones, and clears them on the second click', async () => {
    const user = userEvent.setup();
    const page = (id: string, label: string): PermissionObject => ({
      id: `page:${id}`,
      label,
      actions: [{ id: `${id}/open`, label: 'Open page', view: true }],
    });
    const rules: PermissionSettingsPage = {
      id: 'rules',
      label: 'Restriction rules',
      group: 'Accounts & permissions',
      objects: [
        page('rules', 'Restriction rules'),
        {
          id: 'resource:rules',
          label: 'Restriction rules',
          actions: [
            { id: 'rules/view', label: 'View rules', risk: 'sensitive' },
            { id: 'rules/edit', label: 'Edit rules', risk: 'high' },
          ],
        },
      ],
    };
    const people: PermissionSettingsPage = {
      id: 'people',
      label: 'People',
      group: 'Accounts & permissions',
      objects: [page('people', 'People')],
    };
    const other: PermissionSettingsPage = {
      id: 'other',
      label: 'Other page',
      group: 'Other',
      objects: [page('other', 'Other page')],
    };
    render(
      <Editor
        initial={{ menus: [], grants: {} }}
        settings={[rules, people, other]}
      />,
    );
    const group = screen.getByRole('checkbox', {
      name: 'All operations in Accounts & permissions',
    });
    await user.click(group);
    // True select-all turns on every configurable action in the group, including sensitive and high-risk ones.
    expect(group).toBeChecked();
    expect(group).not.toHaveAttribute('aria-checked', 'mixed');
    for (const name of ['View rules', 'Edit rules'])
      expect(screen.getByRole('checkbox', { name })).toBeChecked();
    // The compact toolbar summary pill reports opened pages and lists them in its tooltip.
    const summary = document.querySelector<HTMLButtonElement>(
      '[data-slot=permission-settings-summary]',
    )!;
    expect(summary).toHaveTextContent('2 / 3 pages open');
    await user.click(summary);
    await user.unhover(summary);
    expect(
      await screen.findByText(
        'This role sees in System settings: Restriction rules and People.',
        { selector: '[data-slot="tooltip-content"]' },
      ),
    ).toBeVisible();
    await user.click(summary);
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).toBeNull(),
    );
    // Second click clears the whole group, risky actions included.
    await user.click(group);
    expect(group).not.toBeChecked();
    for (const name of ['View rules', 'Edit rules'])
      expect(screen.getByRole('checkbox', { name })).not.toBeChecked();
    expect(
      screen.getByRole('checkbox', {
        name: 'All operations on Restriction rules',
      }),
    ).not.toBeChecked();
    // The table header select-all toggles every shown settings page at once.
    const selectAll = screen.getByRole('checkbox', { name: 'All operations' });
    await user.click(selectAll);
    expect(selectAll).toBeChecked();
    expect(summary).toHaveTextContent('3 / 3 pages open');
    await user.click(selectAll);
    expect(selectAll).not.toBeChecked();
    expect(summary).toHaveTextContent('0 / 3 pages open');
  });

  it('shows high-risk warnings in a neutral tooltip in role mode and consolidates batch confirmation in credential mode', async () => {
    const user = userEvent.setup();
    const assignWarning = 'Assigning roles gives users everything.';
    const deleteWarning = 'Deleting users cannot be undone.';
    const usersPage: PermissionSettingsPage = {
      id: 'users',
      label: 'Users',
      group: 'Accounts & permissions',
      objects: [
        {
          id: 'page:users',
          label: 'Users',
          actions: [{ id: 'users/open', label: 'Open page', view: true }],
        },
        {
          id: 'resource:users',
          label: 'Users',
          actions: [
            {
              id: 'users/view',
              label: 'View users',
              view: true,
              risk: 'sensitive',
            },
            {
              id: 'users/assign',
              label: 'Assign roles',
              risk: 'high',
              warning: assignWarning,
            },
            {
              id: 'users/delete',
              label: 'Delete users',
              risk: 'high',
              warning: deleteWarning,
            },
          ],
        },
      ],
    };
    const roleView = render(
      <Editor initial={{ menus: [], grants: {} }} settings={[usersPage]} />,
    );
    // Role mode toggles high-risk directly with no interrupting dialog and no inline red warning wall.
    const deleteBox = screen.getByRole('checkbox', { name: 'Delete users' });
    await user.click(deleteBox);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(deleteBox).toBeChecked();
    expect(deleteBox).not.toHaveClass('data-checked:bg-destructive');
    expect(
      screen.queryByText(deleteWarning, { selector: ':not(.sr-only)' }),
    ).toBeNull();
    // Clicking the neutral high-risk shield icon shows only that action's warning in a tooltip.
    const deleteAction = deleteBox.closest('[data-slot=permission-action]')!;
    const shield = within(deleteAction as HTMLElement).getByRole('button', {
      name: 'High risk',
    });
    await user.click(shield);
    await user.unhover(shield);
    expect(
      await screen.findByText(deleteWarning, {
        selector: '[data-slot="tooltip-content"] *',
      }),
    ).toBeVisible();
    expect(
      screen.queryByText(assignWarning, {
        selector: '[data-slot="tooltip-content"] *',
      }),
    ).toBeNull();
    await user.click(shield);
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).toBeNull(),
    );
    roleView.unmount();

    // Credential mode keeps a single consolidated confirmation dialog when selecting all turns on several high-risk actions.
    function CredentialEditor() {
      const [value, setValue] = useState<PermissionValue>({
        menus: [],
        grants: {},
      });
      return (
        <PermissionEditor
          menus={[]}
          objects={[]}
          settings={[usersPage]}
          value={value}
          onChange={setValue}
          credential
          builtInTabs={['settings']}
          defaultTab='settings'
        />
      );
    }
    render(<CredentialEditor />);
    await user.click(
      screen.getByRole('checkbox', { name: 'All operations on Users' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm).toHaveTextContent(
      'This turns on 2 high-risk operations: Assign roles and Delete users.',
    );
    expect(confirm).toHaveTextContent(assignWarning);
    expect(confirm).toHaveTextContent(deleteWarning);
    await user.click(within(confirm).getByRole('button', { name: 'Turn on' }));
    expect(
      screen.getByRole('checkbox', { name: 'Assign roles' }),
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Delete users' }),
    ).toBeChecked();
  });

  it('groups business objects only when more than one group is named, with the rest under Other', () => {
    const object = (id: string, group?: string): PermissionObject => ({
      id,
      label: id,
      ...(group ? { group } : {}),
      actions: [{ id: `${id}/view`, label: `View ${id}`, view: true }],
    });
    const props = {
      menus: [],
      value: { menus: [], grants: {} },
      onChange: vi.fn(),
      defaultTab: 'objects' as const,
    };
    const flat = render(
      <PermissionEditor
        {...props}
        objects={[object('Mail', 'Mail'), object('Agents')]}
      />,
    );
    expect(screen.queryByRole('button', { name: /Show or hide/ })).toBeNull();
    expect(
      screen.getByRole('checkbox', { name: 'All operations' }),
    ).toBeVisible();
    flat.unmount();
    render(
      <PermissionEditor
        {...props}
        objects={[
          object('Agents'),
          object('Mail', 'Mail'),
          object('Crm', 'Sales'),
        ]}
      />,
    );
    const groups = [
      ...document.querySelectorAll('[data-slot=permission-object-group]'),
    ].map((group) => group.getAttribute('aria-label'));
    expect(groups).toEqual(['Mail', 'Sales', 'Other']);
    expect(
      within(screen.getByRole('group', { name: 'Other' })).getByRole('region', {
        name: 'Agents',
      }),
    ).toBeVisible();
  });

  it('shows a public page checked and fixed, and a page that would open empty with its fix on its own row', async () => {
    const user = userEvent.setup();
    render(
      <Editor
        tab='menus'
        initial={{ menus: ['menu:orders'], grants: {} }}
        menus={[
          {
            id: 'group:menu-pages',
            label: 'Menu pages',
            children: [
              { id: 'menu:home', label: 'Home', public: true },
              {
                id: 'menu:orders',
                label: 'Order list',
                uses: { primary: ['resource:orders'] },
              },
            ],
          },
        ]}
      />,
    );
    const home = screen.getByRole('checkbox', { name: 'Home' });
    expect(home).toBeChecked();
    expect(home).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Everyone')).toBeVisible();
    expect(screen.getByText('Opens empty')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Turn on “View”' }));
    expect(screen.queryByText('Opens empty')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Adjust operations/ }));
    expect(
      screen.getByRole('tab', { name: 'Business operations' }),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('selects a whole group from a search, with what each of its pages opens with', async () => {
    const user = userEvent.setup();
    const clients: PermissionObject = {
      id: 'resource:clients',
      label: 'Clients',
      actions: [{ id: 'clients/view', label: 'View clients', view: true }],
    };
    render(
      <Editor
        tab='menus'
        objects={[orders, clients]}
        initial={{ menus: [], grants: {} }}
        menus={[
          {
            id: 'group:menu-pages',
            label: 'Menu pages',
            children: [
              {
                id: 'menu:orders',
                label: 'Order list',
                uses: { primary: ['resource:orders'] },
              },
              {
                id: 'menu:clients',
                label: 'Clients',
                uses: { primary: ['resource:clients'] },
              },
            ],
          },
        ]}
        menuDefaults={{
          'menu:orders': ['orders/view'],
          'menu:clients': ['clients/view'],
        }}
      />,
    );
    const search = screen.getByRole('textbox', { name: 'Search this tab' });
    await user.type(search, 'Order');
    expect(screen.queryByRole('checkbox', { name: 'Clients' })).toBeNull();
    await user.click(screen.getByRole('checkbox', { name: 'Menu pages' }));
    await user.clear(search);
    expect(screen.getByRole('checkbox', { name: 'Clients' })).toBeChecked();
    // Both pages open with their View, so neither opens empty.
    expect(screen.queryByText('Opens empty')).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Clients' }));
    await user.type(search, 'Order');
    // The narrowed group still reads the menus the search hides.
    expect(
      screen.getByRole('checkbox', { name: 'Menu pages' }),
    ).toHaveAttribute('aria-checked', 'mixed');
  });

  it('says once what a whole module needs first, and turns it on in one click', async () => {
    const user = userEvent.setup();
    const adminRoles: PermissionObject = {
      id: 'resource:roles',
      label: 'Roles',
      actions: [{ id: 'roles/manage', label: 'Manage roles', risk: 'high' }],
    };
    const invites: PermissionObject = {
      id: 'resource:invites',
      label: 'Invites',
      actions: [
        {
          id: 'invites/send',
          label: 'Send invites',
          requires: ['roles/manage'],
        },
        {
          id: 'invites/resend',
          label: 'Resend invites',
          requires: ['roles/manage'],
        },
      ],
    };
    render(
      <Editor
        objects={[adminRoles, invites]}
        initial={{ menus: [], grants: {} }}
      />,
    );
    await user.click(
      screen.getByRole('checkbox', { name: 'All operations on Invites' }),
    );
    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent(
      'Send invites and Resend invites stay off. Turn on Manage roles first: it is never turned on automatically.',
    );
    // Kept off reads as a warning, unlike what was turned on for you.
    expect(toast).toHaveAttribute('data-tone', 'warning');
    await user.click(
      within(toast).getByRole('button', { name: 'Turn on “Manage roles”' }),
    );
    expect(
      screen.getByRole('checkbox', { name: 'Manage roles' }),
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Send invites' }),
    ).not.toBeChecked();
  });

  it('unfolds the group of the module a page jumps to', async () => {
    const user = userEvent.setup();
    render(
      <Editor
        tab='objects'
        objects={[
          { ...orders, group: 'Sales' },
          { ...users, group: 'Accounts' },
        ]}
        initial={{ menus: ['menu:orders'], grants: { 'orders/view': {} } }}
        menus={[
          {
            id: 'menu:orders',
            label: 'Order list',
            uses: { primary: ['resource:orders'] },
          },
        ]}
      />,
    );
    await user.click(
      screen.getByRole('button', { name: 'Show or hide Sales' }),
    );
    expect(screen.queryByRole('region', { name: 'Orders' })).toBeNull();
    await user.click(screen.getByRole('tab', { name: 'Page access' }));
    await user.click(screen.getByRole('button', { name: /Adjust operations/ }));
    expect(screen.getByRole('region', { name: 'Orders' })).toBeVisible();
  });

  it('shows the first object a host asks for, in the order the table lists them, keeping what is set', async () => {
    const user = userEvent.setup();
    const initial = {
      menus: [],
      grants: { 'orders/view': {}, 'users/view': {} },
    };
    const objects = [
      { ...orders, group: 'Sales' },
      { ...users, group: 'Accounts' },
    ];
    const view = render(
      <Editor tab='objects' objects={objects} initial={initial} />,
    );
    await user.click(
      screen.getByRole('button', { name: 'Show or hide Sales' }),
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Search this tab' }),
      'zzz',
    );
    await user.click(screen.getByRole('tab', { name: 'Page access' }));
    view.rerender(
      <Editor
        tab='objects'
        objects={objects}
        initial={initial}
        revealObjects={{ ids: ['resource:users', 'resource:orders'] }}
      />,
    );
    expect(
      screen.getByRole('tab', { name: /Business operations/ }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.getByRole('textbox', { name: 'Search this tab' }),
    ).toHaveValue('');
    const shown = screen.getByRole('region', { name: 'Orders' });
    expect(shown).toBeVisible();
    expect(screen.getByRole('region', { name: 'Users' })).toBeVisible();
    expect(within(shown).getByRole('checkbox', { name: /View/ })).toBeChecked();
  });

  it.each([
    {
      hiddenBy: 'the search only',
      search: 'zzz',
      target: 'resource:orders',
      keptSearch: '',
      keptFilter: 'Enabled',
    },
    {
      hiddenBy: 'the filter only',
      search: 'Users',
      target: 'resource:users',
      keptSearch: 'Users',
      keptFilter: 'All',
    },
    {
      hiddenBy: 'both the search and the filter',
      search: 'zzz',
      target: 'resource:users',
      keptSearch: '',
      keptFilter: 'All',
    },
  ])(
    'clears only what hides the object a host asks for, when hidden by $hiddenBy',
    async ({ search, target, keptSearch, keptFilter }) => {
      const user = userEvent.setup();
      // Orders is enabled and passes Enabled; Users is not.
      const initial = { menus: [], grants: { 'orders/view': {} } };
      const objects = [orders, users];
      const view = render(
        <Editor tab='objects' objects={objects} initial={initial} />,
      );
      const filters = screen.getByRole('group', { name: 'All' });
      await user.click(
        within(filters).getByRole('button', { name: 'Enabled' }),
      );
      await user.type(
        screen.getByRole('textbox', { name: 'Search this tab' }),
        search,
      );
      const label = target === 'resource:orders' ? 'Orders' : 'Users';
      expect(screen.queryByRole('region', { name: label })).toBeNull();

      view.rerender(
        <Editor
          tab='objects'
          objects={objects}
          initial={initial}
          revealObjects={{ ids: [target] }}
        />,
      );
      expect(screen.getByRole('region', { name: label })).toBeVisible();
      expect(
        screen.getByRole('textbox', { name: 'Search this tab' }),
      ).toHaveValue(keptSearch);
      expect(
        within(filters).getByRole('button', { name: keptFilter }),
      ).toHaveAttribute('aria-pressed', 'true');
      // What is set stays: Orders is still enabled wherever the kept search shows it.
      const ordersRow = screen.queryByRole('region', { name: 'Orders' });
      if (ordersRow)
        expect(
          within(ordersRow).getByRole('checkbox', { name: /View/ }),
        ).toBeChecked();
      else expect(keptSearch).toBe('Users');
    },
  );

  it('offers each View that would fill an empty page, naming its object, until one is on', async () => {
    const user = userEvent.setup();
    render(
      <Editor
        tab='menus'
        objects={[orders, users]}
        initial={{ menus: ['menu:desk'], grants: {} }}
        menus={[
          {
            id: 'menu:desk',
            label: 'Service desk',
            uses: { primary: ['resource:orders', 'resource:users'] },
          },
        ]}
      />,
    );
    // In the order the page declares its objects.
    expect(
      screen
        .getAllByRole('button', { name: /^Turn on/ })
        .map((button) => button.textContent),
    ).toEqual(['Turn on “Orders: View”', 'Turn on “Users: View users”']);
    await user.click(screen.getByRole('button', { name: 'Warnings' }));
    expect(screen.getByText('Service desk')).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Turn on “Orders: View”' }),
    );
    // Orders fill the page: it leaves the Warnings filter, and Users is no longer offered.
    expect(screen.queryByText('Service desk')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText('Service desk')).toBeVisible();
    expect(screen.queryByText('Opens empty')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Turn on/ }),
    ).not.toBeInTheDocument();
  });

  it('strips record data scopes when showScopes is false and supports hiding the pages chip in KeyHiddenPermissions', async () => {
    const user = userEvent.setup();
    const scopedOrders: PermissionObject = {
      id: 'orders',
      label: 'Orders',
      actions: [
        {
          id: 'orders/view',
          label: 'View',
          view: true,
          scopes: [
            {
              id: 'order',
              options: [
                { value: 'allRecords', label: 'All records' },
                { value: 'ownRecords', label: 'Own records' },
              ],
              defaultValue: 'allRecords',
            },
          ],
        },
      ],
    };
    const workspace: PermissionWorkspace = {
      menus: [],
      objects: [scopedOrders],
      settings: [],
      bindings: new Map([
        [
          'orders/view',
          {
            resource: { type: 'resource', id: 'orders' },
            action: 'view',
            view: true,
            scopes: [{ key: 'order', targetType: 'orders' }],
          },
        ],
      ]),
      menuPages: new Map(),
      menuDefaults: {},
    };
    const withScopes = keyWorkspace(workspace, {
      ceiling: { unrestricted: true, grants: [] },
      systemKey: false,
      showScopes: true,
      selectedLabel: 'Selected records',
      shown: undefined,
      lapsed: new Set(),
      text: (value) => (typeof value === 'string' ? value : value.key),
      missing: () => '',
    });
    expect(withScopes.objects[0]?.actions[0]?.scopes).toHaveLength(1);

    const actionsOnly = keyWorkspace(workspace, {
      ceiling: { unrestricted: true, grants: [] },
      systemKey: false,
      showScopes: false,
      selectedLabel: 'Selected records',
      shown: undefined,
      lapsed: new Set(),
      text: (value) => (typeof value === 'string' ? value : value.key),
      missing: () => '',
    });
    expect(actionsOnly.objects[0]?.actions[0]?.scopes).toBeUndefined();

    const readOnlyActionsOnly = keyWorkspace(workspace, {
      ceiling: undefined,
      systemKey: false,
      showScopes: false,
      selectedLabel: 'Selected records',
      shown: new Set(['resource:orders/view']),
      lapsed: new Set(),
      text: (value) => (typeof value === 'string' ? value : value.key),
      missing: () => '',
    });
    expect(readOnlyActionsOnly.objects[0]?.actions[0]?.scopes).toBeUndefined();

    const { container, rerender } = render(
      <KeyHiddenPermissions hidden={[]} includePages={false} />,
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <KeyHiddenPermissions
        hidden={[{ label: 'Deals', actions: ['Delete'] }]}
        includePages={false}
        summary='Hidden human-only operations (1)'
      />,
    );
    expect(screen.getByText('Hidden human-only operations (1)')).toBeVisible();
    await user.click(screen.getByRole('button'));
    expect(screen.getByText('Deals')).toBeVisible();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('does not let a human-only view action block granting other actions on the same object', async () => {
    const user = userEvent.setup();
    const auditLogs: PermissionObject = {
      id: 'audit',
      label: 'Audit',
      actions: [
        {
          id: 'audit/view',
          label: 'View',
          view: true,
          humanOnly: 'Only people view audit logs',
        },
        { id: 'audit/export', label: 'Export' },
      ],
    };
    const workspace: PermissionWorkspace = {
      menus: [],
      objects: [auditLogs],
      settings: [],
      bindings: new Map([
        [
          'audit/view',
          {
            resource: { type: 'resource', id: 'audit' },
            action: 'view',
            view: true,
          },
        ],
        [
          'audit/export',
          {
            resource: { type: 'resource', id: 'audit' },
            action: 'export',
          },
        ],
      ]),
      menuPages: new Map(),
      menuDefaults: {},
    };
    const limited = keyWorkspace(workspace, {
      ceiling: { unrestricted: true, grants: [] },
      systemKey: false,
      selectedLabel: 'Selected records',
      shown: undefined,
      lapsed: new Set(),
      text: (value) => (typeof value === 'string' ? value : value.key),
      missing: () => '',
    });
    expect(limited.objects[0]?.actions[0]).toMatchObject({
      id: 'audit/view',
      managed: true,
      humanOnly: 'Only people view audit logs',
    });
    expect(limited.objects[0]?.actions[0]?.view).toBeUndefined();

    const onChange = vi.fn();
    render(
      <PermissionEditor
        menus={[]}
        objects={limited.objects}
        settings={[]}
        value={{ menus: [], grants: {} }}
        onChange={onChange}
        credential
        builtInTabs={['objects']}
      />,
    );
    await user.click(screen.getByRole('checkbox', { name: 'Export' }));
    expect(onChange).toHaveBeenCalledWith({
      menus: [],
      grants: { 'audit/export': {} },
    });

    // Hovering then clicking the human-only icon keeps its tooltip visible rather than closing it.
    const humanOnly = screen.getByRole('button', { name: 'People only' });
    await user.hover(humanOnly);
    await user.click(humanOnly);
    expect(
      await screen.findByText('Only people view audit logs', {
        selector: '[data-slot="tooltip-content"] *',
      }),
    ).toBeVisible();
  });

  it('wraps operations by their own width and shows sensitive risk in a tooltip instead of a pill', async () => {
    const user = userEvent.setup();
    const mail: PermissionObject = {
      id: 'mail',
      label: 'Team mail',
      actions: [
        { id: 'mail/view', label: 'View', view: true },
        {
          id: 'mail/process',
          label: 'Process (mark read, star, archive)',
          risk: 'sensitive',
          description: 'Changes shared mailbox state.',
        },
      ],
    };
    render(
      <PermissionEditor
        menus={[]}
        objects={[mail]}
        settings={[]}
        value={{ menus: [], grants: {} }}
        onChange={vi.fn()}
        credential
        builtInTabs={['objects']}
      />,
    );
    const list = document.querySelector('[data-slot="permission-actions"]');
    expect(list).toHaveClass('flex', 'flex-wrap');
    expect(list).not.toHaveClass('grid');
    expect(list?.querySelectorAll(':scope > li')).toHaveLength(2);
    expect(document.querySelector('[data-slot="permission-risk"]')).toBeNull();
    const processLabel = screen.getByText('Process (mark read, star, archive)');
    expect(processLabel).toHaveClass('decoration-dotted');
    await user.hover(processLabel);
    expect(
      await screen.findByText('Sensitive', {
        selector: '[data-slot="tooltip-content"] *',
      }),
    ).toBeVisible();
    expect(
      screen.getByText('Changes shared mailbox state.', {
        selector: '[data-slot="tooltip-content"] *',
      }),
    ).toBeVisible();
  });

  it('lists settings pages flat when ungrouped, with table select-all, and finds them by parent path', async () => {
    const user = userEvent.setup();
    const page = (
      id: string,
      label: string,
      parentPath?: readonly string[],
    ): PermissionSettingsPage => ({
      id,
      label,
      ...(parentPath ? { parentPath } : {}),
      objects: [
        {
          id: `page:${id}`,
          label,
          actions: [{ id: `${id}/open`, label: 'Open page', view: true }],
        },
      ],
    });
    render(
      <Editor
        initial={{ menus: [], grants: {} }}
        settings={[
          page('users', 'Users'),
          page('roles', 'Roles', ['Roles & permissions']),
          page('providers', 'Providers', ['AI']),
          page('mcp', 'MCP', ['AI']),
        ]}
      />,
    );
    // No category bars: one table, its head filled with a select-all checkbox, in the order given.
    expect(
      screen.queryByRole('checkbox', { name: /^All operations in / }),
    ).toBeNull();
    const head = document.querySelector(
      '[data-slot="permission-settings-head"]',
    );
    expect(head).not.toBeNull();
    expect(head).not.toHaveClass('bg-transparent');
    expect(
      within(head as HTMLElement).getByRole('checkbox', {
        name: 'All operations',
      }),
    ).toBeVisible();
    const rows = [
      ...document.querySelectorAll('[data-slot="permission-settings-page"]'),
    ];
    expect(rows.map((row) => row.querySelector('h3')?.textContent)).toEqual([
      'Users',
      'Roles',
      'Providers',
      'MCP',
    ]);
    const parents = (row: Element) =>
      row.querySelector('[data-slot="permission-settings-parent"]')
        ?.textContent;
    expect(rows.map(parents)).toEqual([
      undefined,
      'Roles & permissions',
      'AI',
      'AI',
    ]);
    await user.type(
      screen.getByRole('textbox', { name: 'Search this tab' }),
      'AI',
    );
    expect(
      [
        ...document.querySelectorAll('[data-slot="permission-settings-page"]'),
      ].map((row) => row.querySelector('h3')?.textContent),
    ).toEqual(['Providers', 'MCP']);
  });
});
