// @vitest-environment jsdom
import { answerApi } from '@nocobase/app-testing/client';
import { defineAppRoutes } from '@nocobase/app-client/plugins';
import {
  type PermissionGrant,
  type PermissionSet,
} from '../../../client/index.js';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route, useNavigate } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';
import {
  appNamespaces,
  appWords,
  settingsRoutes,
} from '../../helpers/settings-fixture.js';
import { renderSettingsClient as renderWithApp } from '../../helpers/settings-client.js';
import RolesPage from '../../../client/settings/roles.js';
import RoleCreate from '../../../client/settings/role-create.js';
import RoleForm from '../../../client/settings/role-form.js';
import enUS from '../../../client/locales/en-US.js';

afterEach(() => vi.unstubAllGlobals());

const words = enUS.settings;
const editor = words.permissionEditor;
const namespaces = appNamespaces;
const routes = [
  ...settingsRoutes,
  defineAppRoutes([
    {
      name: 'start',
      path: '/start',
      navigation: { title: 'navigation.home' },
      authz: { resource: { type: 'page', id: 'start' }, action: 'access' },
      componentLoader: async () => ({ default: () => null }),
    },
    {
      name: 'library',
      path: '/library',
      navigation: { title: 'navigation.resources' },
      authz: {
        resource: { type: 'page', id: 'library' },
        action: 'access',
      },
      componentLoader: async () => ({ default: () => null }),
    },
  ]),
];
const options = {
  sections: [
    {
      name: 'administration',
      title: 'Administration',
      order: 0,
      subsections: [
        {
          name: 'authorization',
          title: 'Authorization',
          resources: [
            {
              type: 'resource',
              id: 'authorization.roles',
              surface: 'settings',
              pageLinks: ['settings.roles'],
              title: 'Roles',
              actions: [
                { name: 'view', title: 'Read roles' },
                {
                  name: 'edit',
                  title: 'Change roles',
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
  recordAccess: [],
  subjectTypes: [],
  collections: [],
};

function api(roles: PermissionSet[]) {
  return vi.fn(
    ({
      path,
      method,
      json,
    }: {
      path: string;
      method: string;
      json?: {
        key?: string;
        title?: string;
        grants: readonly PermissionGrant[];
      };
    }) => {
      if (path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (path === 'authorization/permissionSets/options')
        return { data: options };
      if (path.endsWith('/assignments')) return { data: [] };
      if (path === 'authorization/permissionSets') {
        if (method === 'POST' && roles.some((role) => role.key === json?.key))
          return Response.json(
            {
              error: {
                code: 409,
                status: 'ALREADY_EXISTS',
                message: 'The key is taken.',
              },
            },
            { status: 409 },
          );
        if (method === 'POST' && json?.key === 'administrator')
          return Response.json(
            {
              error: {
                code: 400,
                status: 'INVALID_ARGUMENT',
                message: 'Permission Set "administrator" is protected.',
                reason: 'PROTECTED_PERMISSION_SET',
              },
            },
            { status: 400 },
          );
        if (method === 'POST' && json?.key === 'refused')
          return Response.json(
            { error: { code: 400, message: 'Refused.' } },
            { status: 400 },
          );
        if (method === 'POST' && json?.key) {
          const role = {
            key: json.key,
            title: json.title,
            grants: json.grants,
          };
          roles.push(role);
          return { data: role };
        }
        return { data: roles };
      }
      const key = decodeURIComponent(path.split('/').at(-1) ?? '');
      const index = roles.findIndex((role) => role.key === key);
      if (index === -1) return new Response(null, { status: 404 });
      if (method === 'DELETE') {
        roles.splice(index, 1);
        return new Response(null, { status: 204 });
      }
      if (method === 'PATCH' && json)
        roles[index] = { ...roles[index]!, grants: json.grants };
      return { data: roles[index] };
    },
  );
}

/** Stands in for the browser's back button. */
function GoBack(): ReactElement {
  const navigate = useNavigate();
  return (
    <button type='button' onClick={() => void navigate(-1)}>
      Go back
    </button>
  );
}

function mount(
  route: string,
  calls: ReturnType<typeof api>,
  create: ReactElement = <RoleCreate />,
) {
  return renderWithApp(
    <>
      <Routes>
        <Route path='/settings/roles' element={<RolesPage />}>
          <Route path='create' element={create} />
          <Route path=':key/edit' element={<RoleForm />} />
        </Route>
      </Routes>
      <GoBack />
    </>,
    {
      route,
      namespaces,
      routes,
      fetch: answerApi(calls),
    },
  );
}

it('lists the roles beside the editor, opens the first one and only offers a title edit for the system administrator', async () => {
  const user = userEvent.setup();
  await mount(
    '/settings/roles',
    api([
      { key: 'team', title: 'NocoBase team', grants: [] },
      { key: 'cp-customer', title: 'Customer', grants: [] },
      {
        key: 'root',
        title: 'System administrator',
        grants: [],
        unrestricted: true,
        protection: { allow: ['updateTitle', 'assign', 'revoke'] },
      },
      {
        key: 'member',
        title: 'Member',
        grants: [],
        protection: { allow: ['update'] },
      },
    ] as PermissionSet[]),
  );
  const list = await screen.findByRole('complementary', { name: words.roles });
  await waitFor(() =>
    expect(
      within(list)
        .getAllByRole('link')
        .map((link) => link.querySelector('[title]')?.textContent),
    ).toEqual(['System administrator', 'Customer', 'Member', 'NocoBase team']),
  );
  expect(within(list).getByText(words.unrestrictedRole)).toBeVisible();
  expect(within(list).getByText(words.protected)).toBeVisible();
  // The first role opens at once: the system administrator, which has nothing to set.
  expect(await screen.findByText(editor.unrestrictedDescription)).toBeVisible();
  // The description already says the permissions are read-only, so the tabs do not repeat it.
  expect(screen.queryByText(words.permissionReadOnlyHint)).toBeNull();
  // Members is a tab beside the permission tabs; an unrestricted role shows its permission tabs read-only, with every
  // page and action on.
  expect(
    screen.getByRole('tab', { name: new RegExp(editor.menusTab) }),
  ).toHaveAttribute('aria-selected', 'true');
  const boxes = screen.getAllByRole('checkbox');
  expect(boxes.length).toBeGreaterThan(0);
  for (const box of boxes) {
    expect(box).toBeChecked();
    expect(box).toHaveAttribute('aria-disabled', 'true');
  }
  await user.click(
    screen.getByRole('tab', { name: new RegExp(words.members.tab) }),
  );
  expect(await screen.findByText(words.members.immediate)).toBeVisible();
  expect(
    screen.queryByRole('button', { name: words.reviewAndSave, exact: true }),
  ).not.toBeInTheDocument();
  const nav = within(list).getByRole('navigation');
  await user.click(
    within(nav).getByRole('button', {
      name: words.actionsFor.replace('{{name}}', 'System administrator'),
    }),
  );
  expect(await screen.findAllByRole('menuitem')).toHaveLength(1);
  await user.click(screen.getByRole('menuitem', { name: words.editRole }));
  const dialog = within(screen.getByRole('dialog', { name: words.editRole }));
  expect(dialog.getByRole('definition')).toHaveTextContent('root');
  await user.click(dialog.getByRole('button', { name: words.cancel }));
  await user.type(
    within(list).getByRole('textbox', { name: words.roleSearch }),
    'Customer',
  );
  await waitFor(() =>
    expect(within(list).getAllByRole('link')).toHaveLength(1),
  );
  expect(within(list).getByRole('link')).toHaveAttribute(
    'href',
    '/settings/roles/cp-customer/edit',
  );
});

it('saves menu access apart from the actions, explains escalation and asks before switching roles with unsaved changes', async () => {
  const user = userEvent.setup();
  const roles = [
    { key: 'team', title: 'NocoBase team', grants: [], revision: 'one' },
    { key: 'support', title: 'Support', grants: [], revision: 'one' },
  ] as PermissionSet[];
  const calls = api(roles);
  await mount('/settings/roles/team/edit', calls);
  const menusTab = await screen.findByRole('tab', {
    name: new RegExp(`^${editor.menusTab}`),
  });
  expect(menusTab).toHaveAttribute('aria-selected', 'true');
  const home = screen.getByRole('checkbox', {
    name: appWords['en-US'].navigation.home,
  });
  await waitFor(() =>
    expect(home).not.toHaveAttribute('aria-disabled', 'true'),
  );
  await user.click(home);
  expect(
    screen.getByRole('tab', {
      name: new RegExp(editor.menusTab),
    }),
  ).toBeVisible();
  expect(screen.getByText(words.unsaved)).toBeVisible();

  // System settings: changing roles needs reading them and explains escalation in its high-risk tooltip.
  await user.click(
    screen.getByRole('tab', { name: new RegExp(editor.settingsTab) }),
  );
  const permissionSets = screen.getByRole('region', { name: words.roles });
  expect(permissionSets).toBeVisible();
  const changeRoles = screen.getByRole('checkbox', { name: 'Change roles' });
  await user.click(changeRoles);
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(screen.getByRole('checkbox', { name: 'Read roles' })).toBeChecked();
  await user.click(
    within(
      changeRoles.closest('[data-slot=permission-action]') as HTMLElement,
    ).getByRole('button', { name: editor.highRisk }),
  );
  expect(
    await screen.findByText(words.escalation.roles, {
      selector: '[data-slot="tooltip-content"] *',
    }),
  ).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: words.reviewAndSave, exact: true }),
  );
  await user.click(
    await screen.findByRole('button', { name: words.review.confirm }),
  );
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'PATCH' }),
    ),
  );
  expect(roles[0]?.grants).toEqual([
    {
      resource: { type: 'resource', id: 'authorization.roles' },
      actions: [{ action: 'view' }, { action: 'edit' }],
    },
    {
      resource: { type: 'page', id: 'start' },
      actions: [{ action: 'access' }],
    },
  ]);
  // After saving, the editor stays on the tab it was showing.
  await waitFor(() =>
    expect(screen.queryByText(/unsaved change/)).not.toBeInTheDocument(),
  );
  expect(screen.getByRole('checkbox', { name: 'Change roles' })).toBeChecked();
  // The settings page shows with reading roles; it is not a menu to check.
  await user.click(
    screen.getByRole('tab', { name: new RegExp(editor.menusTab) }),
  );
  expect(
    screen.queryByRole('checkbox', { name: words.permissionManagement }),
  ).not.toBeInTheDocument();

  // Switching to another role with an unsaved change asks first.
  await user.click(
    screen.getByRole('checkbox', { name: appWords['en-US'].navigation.home }),
  );
  await user.click(screen.getByRole('link', { name: /Support/ }));
  const dialog = await screen.findByRole('alertdialog');
  expect(within(dialog).getByText(words.discardTitle)).toBeVisible();
  await user.click(
    within(dialog).getByRole('button', { name: words.keepEditing }),
  );
  expect(
    screen.getByRole('checkbox', { name: appWords['en-US'].navigation.home }),
  ).not.toBeChecked();
});

it('announces a slow retry after the role list fails to load, from the retry button', async () => {
  const roles = { data: [{ key: 'team', title: 'NocoBase team', grants: [] }] };
  let reads = 0;
  let finish!: () => void;
  const slow = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await renderWithApp(
    <Routes>
      <Route path='/settings/roles' element={<RolesPage />}>
        <Route path=':key/edit' element={null} />
      </Route>
    </Routes>,
    {
      route: '/settings/roles',
      namespaces,
      fetch: answerApi(async ({ path }) => {
        if (path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        reads += 1;
        if (reads === 1)
          return Response.json(
            { error: { status: 'INTERNAL', message: 'Unavailable' } },
            { status: 500 },
          );
        await slow;
        return roles;
      }),
    },
  );
  await screen.findByText('Unable to load data');
  expect(document.querySelector('[data-density=page]')).not.toBeNull();
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.queryByRole('combobox')).toBeNull();
  expect(
    screen.queryByRole('button', { name: enUS.settings.newRole }),
  ).toBeNull();
  vi.useFakeTimers();
  try {
    await act(async () => {
      screen.getByRole('button', { name: 'Retry' }).click();
    });
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(screen.getByRole('button', { name: 'Retrying…' })).toBeDisabled();
    await act(async () => {
      finish();
      await vi.advanceTimersByTimeAsync(0);
    });
  } finally {
    vi.useRealTimers();
  }
  expect(await screen.findByTitle('NocoBase team')).toBeVisible();
  expect(screen.queryByText('Unable to load data')).not.toBeInTheDocument();
});

// An application that ejected the role form before the dialog returned routes the New role address to its copy.
it.each([
  ['the New role page', <RoleCreate key='create' />],
  ['a role form ejected for the New role address', <RoleForm key='form' />],
])('opens the New role dialog over the list from %s', async (_, create) => {
  const user = userEvent.setup();
  await mount(
    '/settings/roles/create',
    api([{ key: 'sales', title: 'Sales', grants: [] }]),
    create,
  );
  // The list opens its first role behind the dialog.
  const dialog = await screen.findByRole('dialog', { name: words.newRole });
  await user.click(within(dialog).getByRole('button', { name: words.cancel }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(await screen.findByRole('heading', { name: 'Sales' })).toBeVisible();
});

it.each([
  ['create', 1440],
  ['create', 390],
  ['discard', 1440],
])(
  'keeps what is typed at the New role address while the list still loads, then follows %s at width %i',
  async (way, width) => {
    // On a phone an open dialog has a history entry of its own, for the back button to close it.
    vi.stubGlobal('innerWidth', width);
    vi.stubGlobal(
      'navigator',
      Object.create(window.navigator, {
        userActivation: { value: { isActive: true } },
      }),
    );
    const user = userEvent.setup();
    const answer = api([{ key: 'sales', title: 'Sales', grants: [] }]);
    let release = (): void => undefined;
    const loaded = new Promise<void>((resolve) => {
      release = resolve;
    });
    await mount('/settings/roles/create', (async (
      request: Parameters<typeof answer>[0],
    ) => {
      if (
        request.path === 'authorization/permissionSets' &&
        request.method === 'GET'
      )
        await loaded;
      return answer(request);
    }) as never);
    const create = within(
      await screen.findByRole('dialog', { name: words.newRole }),
    );
    const name = create.getByLabelText(/Role name/);
    await user.type(name, 'Staff');
    release();
    // The list opens its first role by itself; that is not the person leaving the dialog.
    await screen.findByRole('link', { name: /Sales/, hidden: true });
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(name).toHaveValue('Staff');
    if (way === 'create') {
      await user.type(
        create.getByLabelText(new RegExp(`^${words.key}`)),
        'staff',
      );
      await user.click(
        create.getByRole('button', { name: words.createRoleAction }),
      );
    } else {
      await user.click(create.getByRole('button', { name: words.cancel }));
      await user.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: words.discardChanges,
        }),
      );
    }
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      await screen.findByRole('heading', {
        name: way === 'create' ? 'Staff' : 'Sales',
      }),
    ).toBeVisible();
    if (way === 'create') {
      // Going back to the bare list is a new visit, so it opens its first role again.
      await user.click(screen.getByRole('button', { name: 'Go back' }));
      expect(
        await screen.findByRole('heading', { name: 'Sales' }),
      ).toBeVisible();
      expect(screen.queryByRole('dialog')).toBeNull();
    }
  },
);

it('creates, copies and deletes roles from the list while targeting the chosen row', async () => {
  const user = userEvent.setup();
  const grants = [
    {
      resource: { type: 'page', id: 'start' },
      actions: [{ action: 'access' }],
    },
  ];
  const roles: PermissionSet[] = [{ key: 'sales', title: 'Sales', grants }];
  await mount('/settings/roles/sales/edit', api(roles));
  const list = within(
    await screen.findByRole('complementary', { name: words.roles }),
  );
  // New role opens a dialog like the other role actions; a taken key is told beside the key.
  await user.click(await list.findByRole('button', { name: words.newRole }));
  const create = within(
    await screen.findByRole('dialog', { name: words.newRole }),
  );
  await user.type(create.getByLabelText(/Role name/), 'Staff');
  const key = create.getByLabelText(new RegExp(`^${words.key}`));
  await user.type(key, 'sales');
  await user.click(
    create.getByRole('button', { name: words.createRoleAction }),
  );
  expect(await create.findByRole('alert')).toHaveTextContent(words.keyConflict);
  expect(key).toHaveAttribute('aria-invalid', 'true');
  // A key the application keeps for a built-in role is taken as well.
  await user.clear(key);
  await user.type(key, 'administrator');
  await user.click(
    create.getByRole('button', { name: words.createRoleAction }),
  );
  expect(await create.findByRole('alert')).toHaveTextContent(words.keyConflict);
  // Any other failure is told above the fields, which keep what was typed.
  await user.clear(key);
  await user.type(key, 'refused');
  await user.click(
    create.getByRole('button', { name: words.createRoleAction }),
  );
  const failure = await create.findByText(words.invalidRequest);
  expect(
    failure.compareDocumentPosition(create.getByLabelText(/Role name/)) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(key).toHaveValue('refused');
  // Leaving the dialog with something typed asks first, whichever way it is closed.
  await user.keyboard('{Escape}');
  await user.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: words.keepEditing,
    }),
  );
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  expect(key).toHaveValue('refused');
  await user.clear(key);
  await user.type(key, 'staff');
  await user.click(
    create.getByRole('button', { name: words.createRoleAction }),
  );
  // The new role opens at once, ready for its permissions.
  await screen.findByRole('heading', { name: 'Staff' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(roles.find((role) => role.key === 'staff')?.grants).toEqual([]);
  const nav = within(list.getByRole('navigation'));
  const actions = () =>
    nav.getByRole('button', {
      name: words.actionsFor.replace('{{name}}', 'Sales'),
    });
  await user.click(actions());
  await user.click(
    await screen.findByRole('menuitem', { name: words.duplicateRole }),
  );
  await user.click(
    within(await screen.findByRole('dialog')).getByRole('button', {
      name: words.createRoleAction,
    }),
  );
  await screen.findByRole('heading', { name: 'Sales (copy)' });
  expect(roles.find((role) => role.key === 'sales-copy')?.grants).toEqual(
    grants,
  );
  await user.click(actions());
  await user.click(
    await screen.findByRole('menuitem', { name: words.deleteRole }),
  );
  const confirm = within(await screen.findByRole('alertdialog'));
  // A click beside it does not answer the question.
  await user.click(document.querySelector('[data-slot=alert-dialog-overlay]')!);
  expect(screen.getByRole('alertdialog')).toBeVisible();
  expect(
    confirm.getByText(words.deleteRoleHint.replace('{{name}}', 'Sales')),
  ).toBeVisible();
  await user.click(confirm.getByRole('button', { name: words.deleteRole }));
  await waitFor(() =>
    expect(nav.queryByRole('link', { name: /^Sales sales$/ })).toBeNull(),
  );
  expect(roles.map((role) => role.key)).toEqual(['staff', 'sales-copy']);
  expect(screen.getByRole('heading', { name: 'Sales (copy)' })).toBeVisible();
});
