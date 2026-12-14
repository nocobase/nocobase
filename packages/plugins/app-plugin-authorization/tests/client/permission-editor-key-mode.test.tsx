// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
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
  it('shows only the tabs asked for, an action only a person may take greyed out with its reason, and lapsed ones', () => {
    render(
      <PermissionEditor
        menus={[]}
        objects={[releases]}
        value={{ menus: [], grants: { view: {}, rollback: {} } }}
        onChange={vi.fn()}
        builtInTabs={['objects', 'settings']}
        showTabCounts={false}
        defaultTab='menus'
      />,
    );
    expect(screen.queryByRole('tab', { name: /Page access/ })).toBeNull();
    expect(
      screen.getByRole('tab', { name: 'Business operations' }),
    ).toHaveAttribute('aria-selected', 'true');
    const humanOnly = screen.getByText('People only');
    // A lock drawn as SVG, so it shows on every platform.
    expect(humanOnly.querySelector('svg')).not.toBeNull();
    expect(humanOnly).toHaveAttribute(
      'title',
      'Configuring an App is a person’s only',
    );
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

  it('leaves out what only a person may do and lists it, by object, with every page', () => {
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
    expect(limited.objects[0]?.actions.map((action) => action.id)).toEqual([
      'orders/view',
    ]);
    expect(limited.objects[0]?.footnote).toBe("You don't have: Delete");
    expect(
      limited.settings[0]?.objects[0]?.actions.map((action) => action.id),
    ).toEqual(['users/view']);
    expect(limited.hidden).toEqual([
      { label: 'Orders', actions: ['Edit'] },
      { label: 'Users', actions: ['Create users'] },
    ]);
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
  function Editor(props: {
    readonly initial: PermissionValue;
    readonly settings?: readonly PermissionSettingsPage[];
    readonly menus?: readonly PermissionMenuNode[];
    readonly menuDefaults?: Readonly<Record<string, readonly string[]>>;
    readonly tab?: 'menus' | 'objects' | 'settings';
  }) {
    const [value, setValue] = useState(props.initial);
    return (
      <PermissionEditor
        menus={props.menus ?? []}
        menuDefaults={props.menuDefaults}
        objects={[orders]}
        settings={props.settings}
        value={value}
        onChange={setValue}
        defaultTab={props.tab ?? (props.settings ? 'settings' : 'objects')}
      />
    );
  }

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
    expect(within(keys).getByText('No page needed')).toBeVisible();
    await user.click(
      within(logs).getByRole('button', { name: 'Open the page' }),
    );
    expect(
      within(logs).getAllByRole('checkbox', { name: 'Allow access' })[0],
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
      within(region).getByRole('checkbox', { name: 'Allow access' }),
    );
    expect(
      within(region).getByRole('checkbox', { name: 'View roles' }),
    ).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(
      within(region).getByRole('checkbox', { name: 'Allow access' }),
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
});
