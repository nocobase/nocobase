// @vitest-environment jsdom
import { answerApi } from '@nocobase/app-testing/client';
import {
  type PermissionGrant,
  type PermissionSet,
} from '../../../client/index.js';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router';
import { expect, it, vi } from 'vitest';
import {
  appNamespaces,
  settingsRoutes,
} from '../../helpers/settings-fixture.js';
import { renderSettingsClient as renderWithApp } from '../../helpers/settings-client.js';
import RolesPage from '../../../client/settings/roles.js';
import RoleForm from '../../../client/settings/role-form.js';
import type { PermissionWorkspaceSelection } from '../../../client/settings/workspace-selection.js';
import enUS from '../../../client/locales/en-US.js';

// A transport application's dispatcher: creating a shipment reads stations, carriers and vehicles and dispatching
// reads drivers, each another object whose View the role does not have.
const selection: PermissionWorkspaceSelection = {
  business: [
    {
      type: 'composite',
      id: 'tms.shipments',
      actions: ['view', 'create', 'dispatch'],
      scopeOrder: ['allRecords', 'myStations', 'activeRecords'],
    },
    ...['stations', 'carriers', 'vehicles', 'drivers'].map((id) => ({
      type: 'composite',
      id: `tms.${id}`,
      actions: ['view'],
      scopeOrder: ['allRecords', 'myStations', 'activeRecords'],
    })),
  ],
};

const words = enUS.settings;
const editor = words.permissionEditor;
const namespaces = appNamespaces;
const routes = settingsRoutes;
const scope = (key: string, collection: string) => ({
  key,
  collection,
  title: key,
  fields: ['stationId'],
  recordAccess: ['allRecords', 'myStations', 'activeRecords'],
  defaultValue: '',
});
const object = (id: string, title: string) => ({
  type: 'composite',
  id: `tms.${id}`,
  title,
  actions: [{ name: 'view', title: 'View' }],
  dataScopes: { view: [scope('records', id)] },
});
const options = {
  sections: [
    {
      name: 'business',
      title: 'Business operations',
      order: 100,
      subsections: [
        {
          name: 'transport',
          title: 'Transport',
          resources: [
            {
              type: 'composite',
              id: 'tms.shipments',
              title: 'Shipments',
              actions: [
                { name: 'view', title: 'View' },
                { name: 'create', title: 'Create' },
                { name: 'dispatch', title: 'Dispatch' },
              ],
              dataScopes: {
                view: [scope('records', 'shipments')],
                create: [
                  scope('stations', 'stations'),
                  scope('carriers', 'carriers'),
                  scope('vehicles', 'vehicles'),
                ],
                dispatch: [
                  scope('records', 'shipments'),
                  scope('drivers', 'drivers'),
                ],
              },
            },
            object('stations', 'Stations'),
            object('carriers', 'Carriers'),
            object('vehicles', 'Vehicles'),
            object('drivers', 'Drivers'),
          ],
        },
      ],
    },
  ],
  recordAccess: [
    { key: 'allRecords', title: 'All records' },
    { key: 'myStations', title: 'My stations' },
    { key: 'activeRecords', title: 'Active records' },
  ],
  subjectTypes: [],
  collections: [
    { name: 'shipments', title: 'Shipments', fields: ['stationId'] },
    { name: 'stations', title: 'Stations', fields: ['stationId'] },
    { name: 'carriers', title: 'Carriers', fields: ['stationId'] },
    { name: 'vehicles', title: 'Vehicles', fields: ['stationId'] },
    { name: 'drivers', title: 'Drivers', fields: ['stationId'] },
  ],
};
// As a seed stores it: the four scopes on other objects are set while none of their Views is.
const seeded: readonly PermissionGrant[] = [
  {
    resource: { type: 'composite', id: 'tms.shipments' },
    actions: [
      {
        action: 'view',
        policy: { type: 'composite', scopes: { records: 'myStations' } },
      },
      {
        action: 'create',
        policy: {
          type: 'composite',
          scopes: {
            stations: 'myStations',
            carriers: 'activeRecords',
            vehicles: 'activeRecords',
          },
        },
      },
      {
        action: 'dispatch',
        policy: {
          type: 'composite',
          scopes: { records: 'myStations', drivers: 'activeRecords' },
        },
      },
    ],
  },
];

function api(roles: PermissionSet[]) {
  return vi.fn(
    ({
      path,
      method,
      json,
    }: {
      path: string;
      method: string;
      json?: { title?: string; grants?: readonly PermissionGrant[] };
    }) => {
      if (path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (path === 'authorization/permissionSets/options')
        return { data: options };
      if (path === 'authorization/permissionSets') return { data: roles };
      const key = decodeURIComponent(path.split('/').at(-1) ?? '');
      const index = roles.findIndex((role) => role.key === key);
      if (index === -1) return new Response(null, { status: 404 });
      if (method === 'PATCH' && json)
        roles[index] = {
          ...roles[index]!,
          ...(json.title ? { title: json.title } : {}),
          ...(json.grants ? { grants: json.grants } : {}),
        };
      return { data: roles[index] };
    },
  );
}

/** Opens the scope tag of an object's action, as a person clicks it in the Operations table. */
async function openScope(
  user: ReturnType<typeof userEvent.setup>,
  object: string,
  action: string,
): Promise<void> {
  const row = screen.getByRole('region', { name: object });
  await user.click(
    within(row).getByRole('button', {
      name: new RegExp(`^${editor.scopeFor.replace('{{action}}', action)}:`),
    }),
  );
}

it('shows and keeps the scopes a dispatcher has on objects it cannot view when only its name changes', async () => {
  const user = userEvent.setup();
  const roles = [
    {
      key: 'dispatcher',
      title: 'Dispatcher',
      grants: structuredClone(seeded),
      revision: 'one',
    },
  ] as PermissionSet[];
  const calls = api(roles);
  await renderWithApp(
    <Routes>
      <Route path='/settings/roles' element={<RolesPage />}>
        <Route path=':key/edit' element={<RoleForm />} />
      </Route>
    </Routes>,
    {
      route: '/settings/roles/dispatcher/edit',
      namespaces,
      routes,
      authorization: { workspace: selection },
      fetch: answerApi(calls),
    },
  );
  await user.click(
    await screen.findByRole('tab', { name: new RegExp(editor.objectsTab) }),
  );
  // Each scope tag of Shipments opens what is stored, read-only, beside what it needs.
  for (const [action, scopes] of [
    [
      'Create',
      [
        ['Create: Stations', 'My stations', 'Stations'],
        ['Create: Carriers', 'Active records', 'Carriers'],
        ['Create: Vehicles', 'Active records', 'Vehicles'],
      ],
    ],
    ['Dispatch', [['Dispatch: Drivers', 'Active records', 'Drivers']]],
  ] as const) {
    await openScope(user, 'Shipments', action);
    const popover = await screen.findByRole('dialog', {
      name: editor.scopeFor.replace('{{action}}', action),
    });
    for (const [label, shown, needs] of scopes) {
      const select = within(popover).getByRole('combobox', { name: label });
      expect(select).toHaveTextContent(shown);
      expect(select).toBeDisabled();
      expect(
        within(popover).getByText(
          editor.needsView.replace('{{object}}', needs),
        ),
      ).toBeVisible();
    }
    await user.keyboard('{Escape}');
    await waitFor(() => expect(popover).not.toBeInTheDocument());
  }
  expect(screen.queryByText(/unsaved change/)).not.toBeInTheDocument();
  // Only the name changes.
  await user.click(
    within(
      within(
        screen.getByRole('complementary', { name: words.roles }),
      ).getByRole('navigation'),
    ).getByRole('button', {
      name: words.actionsFor.replace('{{name}}', 'Dispatcher'),
    }),
  );
  await user.click(
    await screen.findByRole('menuitem', { name: words.editRole }),
  );
  const editDialog = screen.getByRole('dialog', { name: words.editRole });
  expect(within(editDialog).getByRole('definition')).toHaveTextContent(
    roles[0]!.key,
  );
  expect(
    within(editDialog).queryByRole('textbox', { name: words.key }),
  ).toBeNull();
  await user.type(
    within(editDialog).getByRole('textbox', { name: /Role name/ }),
    ' 2',
  );
  await user.click(
    within(editDialog).getByRole('button', { name: words.save }),
  );
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'PATCH' }),
    ),
  );
  expect(roles[0]?.title).toBe('Dispatcher 2');
  expect(roles[0]?.grants).toEqual(seeded);
});

it('keeps a role’s own custom filters when View’s stored condition is applied again, and reads locked ones', async () => {
  const user = userEvent.setup();
  const filterOptions = structuredClone(options);
  filterOptions.recordAccess.push({
    key: 'customFilter',
    title: 'Custom filter',
  });
  for (const resource of filterOptions.sections[0]!.subsections[0]!.resources)
    for (const scopes of Object.values(resource.dataScopes))
      for (const item of scopes) item.recordAccess.push('customFilter');
  // Stored by the API as single conditions, with keys in their own order, not as the groups the form writes.
  const below = (amount: number) => ({
    type: 'recordAccess',
    key: 'customFilter',
    params: {
      filter: {
        value: amount,
        operator: '$lt',
        path: ['stationId'],
        kind: 'condition',
      },
    },
  });
  const stored: readonly PermissionGrant[] = [
    {
      resource: { type: 'composite', id: 'tms.shipments' },
      actions: [
        {
          action: 'view',
          policy: { type: 'composite', scopes: { records: below(100) } },
        },
        {
          action: 'create',
          policy: {
            type: 'composite',
            scopes: {
              stations: below(20),
              carriers: 'activeRecords',
              vehicles: 'activeRecords',
            },
          },
        },
        {
          action: 'dispatch',
          policy: {
            type: 'composite',
            scopes: { records: below(50), drivers: 'activeRecords' },
          },
        },
      ],
    },
  ];
  const roles = [
    {
      key: 'pricing',
      title: 'Pricing',
      grants: structuredClone(stored),
      revision: 'one',
    },
  ] as PermissionSet[];
  const base = api(roles);
  const calls = vi.fn((request: Parameters<typeof base>[0]) =>
    request.path === 'authorization/permissionSets/options'
      ? { data: filterOptions }
      : base(request),
  );
  await renderWithApp(
    <Routes>
      <Route path='/settings/roles' element={<RolesPage />}>
        <Route path=':key/edit' element={<RoleForm />} />
      </Route>
    </Routes>,
    {
      route: '/settings/roles/pricing/edit',
      namespaces,
      routes,
      authorization: { workspace: selection },
      fetch: answerApi(calls),
    },
  );
  await user.click(
    await screen.findByRole('tab', { name: new RegExp(editor.objectsTab) }),
  );
  // Every filter reads its conditions; the locked one on Stations names its scope rather than its key.
  const filters = async (action: string): Promise<HTMLElement> => {
    await openScope(user, 'Shipments', action);
    return screen.findByRole('dialog', {
      name: editor.scopeFor.replace('{{action}}', action),
    });
  };
  const dispatch = await filters('Dispatch');
  expect(within(dispatch).getByText(/Less than 50$/)).toBeVisible();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(dispatch).not.toBeInTheDocument());
  const create = await filters('Create');
  expect(within(create).getByText(/Less than 20$/)).toBeVisible();
  const stations = within(create).getByRole('combobox', {
    name: 'Create: Stations',
  });
  expect(stations).toHaveTextContent('Custom filter');
  expect(stations).toBeDisabled();
  // Only View's filter can be opened.
  expect(
    within(create)
      .getAllByRole('button', { name: words.permissionFilter.configure })
      .filter((button) => !(button as HTMLButtonElement).disabled),
  ).toHaveLength(0);
  await user.keyboard('{Escape}');
  await waitFor(() => expect(create).not.toBeInTheDocument());
  const view = await filters('View');
  expect(within(view).getByText(/Less than 100$/)).toBeVisible();
  // Applying View's stored condition as it stands changes nothing and says nothing.
  await user.click(
    within(view).getByRole('button', {
      name: words.permissionFilter.configure,
    }),
  );
  await user.click(
    await screen.findByRole('button', { name: words.permissionFilter.apply }),
  );
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: words.permissionFilter.apply }),
    ).not.toBeInTheDocument(),
  );
  expect(
    screen.queryByText(/now follows the view scope/),
  ).not.toBeInTheDocument();
  expect(screen.queryByText(/unsaved change/)).not.toBeInTheDocument();
  await user.click(
    within(
      within(
        screen.getByRole('complementary', { name: words.roles }),
      ).getByRole('navigation'),
    ).getByRole('button', {
      name: words.actionsFor.replace('{{name}}', 'Pricing'),
    }),
  );
  await user.click(
    await screen.findByRole('menuitem', { name: words.editRole }),
  );
  const editDialog = screen.getByRole('dialog', { name: words.editRole });
  await user.type(
    within(editDialog).getByRole('textbox', { name: /Role name/ }),
    ' 2',
  );
  await user.click(
    within(editDialog).getByRole('button', { name: words.save }),
  );
  await waitFor(() => expect(roles[0]?.title).toBe('Pricing 2'));
  expect(roles[0]?.grants).toEqual(stored);
});

it('keeps an unchanged scope in place when View narrows and widens, and reviews the records of every action', async () => {
  const user = userEvent.setup();
  const scoped = (action: string, scopes: Record<string, string>) => ({
    action,
    policy: { type: 'composite', scopes },
  });
  const roles = [
    {
      key: 'dispatcher',
      title: 'Dispatcher',
      revision: 'one',
      grants: [
        {
          resource: { type: 'composite', id: 'tms.shipments' },
          actions: [
            scoped('view', { records: 'allRecords' }),
            scoped('dispatch', {
              records: 'myStations',
              drivers: 'activeRecords',
            }),
          ],
        },
        {
          resource: { type: 'composite', id: 'tms.drivers' },
          actions: [scoped('view', { records: 'allRecords' })],
        },
      ],
    },
  ] as PermissionSet[];
  const storedOf = (id: string, action: string) =>
    roles[0]!.grants
      .find((grant) => grant.resource.id === id)
      ?.actions.find((entry) => entry.action === action)?.policy?.scopes;
  await renderWithApp(
    <Routes>
      <Route path='/settings/roles' element={<RolesPage />}>
        <Route path=':key/edit' element={<RoleForm />} />
      </Route>
    </Routes>,
    {
      route: '/settings/roles/dispatcher/edit',
      namespaces,
      routes,
      authorization: { workspace: selection },
      fetch: answerApi(api(roles)),
    },
  );
  await user.click(
    await screen.findByRole('tab', { name: new RegExp(editor.objectsTab) }),
  );
  const tag = (object: string, action: string) =>
    within(screen.getByRole('region', { name: object })).getByRole('button', {
      name: new RegExp(`^${editor.scopeFor.replace('{{action}}', action)}:`),
    });
  const pick = async (
    object: string,
    action: string,
    option: string,
    slot = editor.scopeFor.replace('{{action}}', action),
  ) => {
    await openScope(user, object, action);
    await user.click(await screen.findByRole('combobox', { name: slot }));
    await user.click(await screen.findByRole('option', { name: option }));
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('combobox', { name: slot })).toBeNull(),
    );
  };
  const openReview = async (): Promise<readonly (string | null)[]> => {
    await user.click(
      screen.getByRole('button', { name: words.reviewAndSave, exact: true }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: words.review.title,
    });
    return within(dialog)
      .getAllByRole('listitem')
      .map((item) => item.textContent);
  };
  const confirm = async () => {
    await user.click(
      screen.getByRole('button', { name: words.review.confirm }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: words.review.title }),
      ).toBeNull(),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: words.discardChanges }),
      ).toBeNull(),
    );
  };
  // Narrowed to the very scope Dispatch has: only View is a change, and Dispatch stays a solid tag of its own.
  await pick('Shipments', 'View', 'My stations');
  expect(tag('Shipments', 'Dispatch')).toHaveTextContent('My stations');
  expect(tag('Shipments', 'Dispatch')).not.toHaveClass('border-dashed');
  expect(await openReview()).toEqual([
    'Scope changedShipments: ViewFrom All records to My stations',
  ]);
  await confirm();
  await pick('Shipments', 'View', 'All records');
  expect(await openReview()).toEqual([
    'Scope changedShipments: ViewFrom My stations to All records',
  ]);
  await confirm();
  expect(storedOf('tms.shipments', 'view')).toEqual({ records: 'allRecords' });
  expect(storedOf('tms.shipments', 'dispatch')).toEqual({
    records: 'myStations',
    drivers: 'activeRecords',
  });
  // Another object's View narrowed below what Dispatch reads there says so, and Undo takes the whole change back.
  await pick('Drivers', 'View', words.noRecordScope);
  const status = (
    await screen.findByText(
      editor.noticeScopeReset_one
        .replace('{{actions}}', 'Dispatch')
        .replace('{{view}}', words.noRecordScope),
    )
  ).closest<HTMLElement>('[role=status]')!;
  await user.click(within(status).getByRole('button', { name: editor.undo }));
  expect(tag('Drivers', 'View')).toHaveTextContent('All records');
  expect(
    screen.queryByRole('button', { name: words.discardChanges }),
  ).toBeNull();
  // On Same as view, chosen by hand, Dispatch goes along with View and the review names both.
  await pick(
    'Shipments',
    'Dispatch',
    editor.sameAsView.replace('{{scope}}', 'All records'),
    'Dispatch: Shipments',
  );
  // View on its narrowest scope still leaves the choice between following it and holding that scope.
  await pick('Shipments', 'View', words.noRecordScope);
  await openScope(user, 'Shipments', 'Dispatch');
  await user.click(
    await screen.findByRole('combobox', { name: 'Dispatch: Shipments' }),
  );
  expect(
    (await screen.findAllByRole('option')).map((option) => option.textContent),
  ).toEqual([
    editor.sameAsView.replace('{{scope}}', words.noRecordScope),
    words.noRecordScope,
  ]);
  await user.keyboard('{Escape}{Escape}');
  expect(await openReview()).toEqual([
    `Scope changedShipments: ViewFrom All records to ${words.noRecordScope}`,
    `Scope changedShipments: DispatchShipments: From My stations to ${words.noRecordScope}`,
  ]);
});
