// @vitest-environment jsdom
import { answerApi } from '@nocobase/app-testing/client';
import { defineAppRoutes } from '@nocobase/app-client/plugins';
import {
  type PermissionGrant,
  type PermissionSet,
  type PermissionSetAssignment,
} from '../../../client/index.js';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router';
import { expect, it, vi } from 'vitest';
import {
  appNamespaces,
  appWords,
  settingsRoutes,
} from '../../helpers/settings-fixture.js';
import { renderSettingsClient as renderWithApp } from '../../helpers/settings-client.js';
import RolesPage from '../../../client/settings/roles.js';
import RoleForm from '../../../client/settings/role-form.js';
import type { PermissionWorkspaceSelection } from '../../../client/settings/workspace-selection.js';
import { authorizationSettingsToken } from '../../../client/tokens.js';
import enUS from '../../../client/locales/en-US.js';

const words = enUS.settings;
const editor = words.permissionEditor;
const editWarning = 'Changing roles affects all members of those roles.';
/** The CRM page's menu title. */
const crmTitle = appWords['en-US'].navigation.home;
const routes = [
  ...settingsRoutes,
  defineAppRoutes([
    {
      name: 'crm',
      path: '/crm',
      navigation: { title: 'navigation.home' },
      authz: { resource: { type: 'page', id: 'crm' }, action: 'access' },
      componentLoader: async () => ({ default: () => null }),
    },
  ]),
];
// Customers are used on the CRM page, whose View it turns on; reports are used on no page.
const selection: PermissionWorkspaceSelection = {
  business: [
    { type: 'composite', id: 'crm.customers', actions: ['view', 'create'] },
    { type: 'composite', id: 'crm.reports', actions: ['view'] },
  ],
};
const scope = {
  key: 'records',
  collection: 'customers',
  title: 'records',
  fields: [],
  recordAccess: ['allRecords', 'ownRecords'],
  defaultValue: 'ownRecords',
};
const options = {
  sections: [
    {
      name: 'business',
      title: 'Business operations',
      order: 100,
      subsections: [
        {
          name: 'crm',
          title: 'CRM',
          resources: [
            {
              type: 'composite',
              id: 'crm.customers',
              title: 'Customers',
              usedOn: ['crm'],
              actions: [
                { name: 'view', title: 'View customers', defaultFor: ['crm'] },
                { name: 'create', title: 'Create customers' },
              ],
              dataScopes: { view: [scope] },
            },
            {
              type: 'composite',
              id: 'crm.reports',
              title: 'Reports',
              actions: [{ name: 'view', title: 'View reports' }],
              dataScopes: { view: [{ ...scope, collection: 'reports' }] },
            },
          ],
        },
      ],
    },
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
                  description: editWarning,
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
    { key: 'ownRecords', title: 'Own records' },
  ],
  subjectTypes: [
    { type: 'user', title: 'User', selection: { type: 'collection' } },
  ],
  collections: [
    { name: 'customers', title: 'Customers', fields: [] },
    { name: 'reports', title: 'Reports', fields: [] },
  ],
};
const people = [
  { id: 'u1', title: 'Alice' },
  { id: 'u2', title: 'Bob' },
];

function api(
  roles: PermissionSet[],
  assignments: PermissionSetAssignment[] = [],
  session: object = { unrestricted: true, permissions: [] },
) {
  return vi.fn(
    ({
      path,
      method,
      json,
    }: {
      path: string;
      method: string;
      json?: {
        grants?: readonly PermissionGrant[];
        subject?: { type: string; id: string };
        ids?: readonly string[];
      };
    }) => {
      if (path === 'authorization/permissions') return { data: session };
      if (path === 'authorization/permissionSets/options')
        return { data: options };
      if (path === 'authorization/permissionSets') return { data: roles };
      if (path === 'authorization/permissionSets/subjects/user')
        return { data: people, meta: { page: 1, pageSize: 20, total: 2 } };
      if (path === 'authorization/permissionSets/subjects/user/resolve')
        return {
          data: people.filter((person) => json?.ids?.includes(person.id)),
        };
      const members =
        /^authorization\/permissionSets\/([^/]+)\/assignments(?:\/(.+))?$/.exec(
          path,
        );
      if (members) {
        if (method === 'POST' && json?.subject) {
          const added = {
            id: `a-${json.subject.id}`,
            subject: json.subject,
            permissionSet: decodeURIComponent(members[1]!),
          };
          assignments.push(added);
          return { data: added };
        }
        if (method === 'DELETE') {
          if (assignments.length === 1)
            return Response.json(
              {
                error: {
                  code: 400,
                  status: 'FAILED_PRECONDITION',
                  reason: 'LAST_ASSIGNMENT',
                  message: 'The set must keep an assignment.',
                },
              },
              { status: 400 },
            );
          const index = assignments.findIndex(
            (item) => item.id === decodeURIComponent(members[2]!),
          );
          assignments.splice(index, 1);
          return new Response(null, { status: 204 });
        }
        return {
          data: assignments,
          meta: { total: assignments.length },
        };
      }
      const key = decodeURIComponent(path.split('/').at(-1) ?? '');
      const index = roles.findIndex((role) => role.key === key);
      if (index === -1) return new Response(null, { status: 404 });
      if (method === 'PATCH' && json?.grants)
        roles[index] = { ...roles[index]!, grants: json.grants };
      return { data: roles[index] };
    },
  );
}

function mount(
  calls: ReturnType<typeof api>,
  route = '/settings/roles/sales/edit',
) {
  return renderWithApp(
    <Routes>
      <Route path='/settings/roles' element={<RolesPage />}>
        <Route path=':key/edit' element={<RoleForm />} />
      </Route>
    </Routes>,
    {
      route,
      namespaces: appNamespaces,
      routes,
      authorization: { workspace: selection },
      fetch: answerApi(calls),
    },
  );
}

const role = (): PermissionSet[] => [
  { key: 'sales', title: 'Sales', grants: [], revision: 'one' },
];

it('turns on the operations a page declares when it is checked and lists where each operation is used', async () => {
  const user = userEvent.setup();
  await mount(api(role()));
  const crm = await screen.findByRole('checkbox', { name: crmTitle });
  await waitFor(() => expect(crm).not.toHaveAttribute('aria-disabled', 'true'));
  await user.click(crm);
  const flash = await screen.findByText(
    editor.defaultsAdded.replace('{{actions}}', '“View customers”'),
  );
  expect(flash).toBeVisible();
  expect(screen.queryByText(editor.opensEmpty)).not.toBeInTheDocument();
  // With a change, the tabs still show only their icon and title, and the save bar counts nothing.
  const pagesTab = screen.getByRole('tab', {
    name: new RegExp(editor.menusTab),
  });
  expect(pagesTab.textContent?.trim()).toBe(editor.menusTab);
  expect(pagesTab.querySelector('svg')).not.toBeNull();
  expect(screen.getByText(words.unsaved)).toBeVisible();
  // The page links to its operations, without counting them.
  expect(
    screen.getByRole('button', { name: editor.adjustOperations }),
  ).toBeVisible();

  await user.click(
    screen.getByRole('tab', { name: new RegExp(editor.objectsTab) }),
  );
  // The pages that list the object.
  const usedOn = document.querySelector<HTMLElement>(
    '[data-slot=permission-object-used-on]',
  );
  expect(usedOn).toHaveTextContent(crmTitle);
  // Reports are used on no page: listed last, in the same flat list, as nothing names a group.
  const titles = screen
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent);
  expect(titles.at(-1)).toBe('Reports');
  expect(screen.queryByRole('group', { name: editor.otherGroup })).toBeNull();
  // Checking the page left Customers at View only: its checkbox is partly checked.
  const customers = screen.getByRole('checkbox', {
    name: editor.selectObject.replace('{{object}}', 'Customers'),
  });
  expect(customers).toHaveAttribute('aria-checked', 'mixed');
  // A partly checked box shows a dash, never the check of a fully checked one.
  expect(customers.querySelector('.lucide-minus')).not.toBeNull();
  expect(customers.querySelector('.lucide-check')).toBeNull();
  expect(
    screen.getByRole('checkbox', { name: 'View customers' }),
  ).toBeChecked();

  // Every operation but high-risk ones in one tap, and off again.
  await user.click(customers);
  expect(customers).toBeChecked();
  expect(customers.querySelector('.lucide-check')).not.toBeNull();
  expect(customers.querySelector('.lucide-minus')).toBeNull();
  await user.click(customers);
  expect(customers).not.toBeChecked();
  expect(
    screen.getByRole('checkbox', { name: 'View customers' }),
  ).not.toBeChecked();

  // With View off the checked page opens empty.
  await user.click(
    screen.getByRole('tab', { name: new RegExp(editor.menusTab) }),
  );
  expect(await screen.findByText(editor.opensEmpty)).toBeVisible();

  // With the page closed, View on says the page is missing.
  await user.click(screen.getByRole('checkbox', { name: crmTitle }));
  await user.click(
    screen.getByRole('tab', { name: new RegExp(editor.objectsTab) }),
  );
  await user.click(screen.getByRole('checkbox', { name: 'View customers' }));
  expect(
    await screen.findByText(
      editor.missingPage.replace('{{pages}}', `“${crmTitle}”`),
    ),
  ).toBeVisible();
});

it('reviews every change before saving and marks high-risk permissions', async () => {
  const user = userEvent.setup();
  const roles = role();
  const calls = api(roles);
  await mount(calls);
  const crm = await screen.findByRole('checkbox', { name: crmTitle });
  await waitFor(() => expect(crm).not.toHaveAttribute('aria-disabled', 'true'));
  await user.click(crm);
  await user.click(
    screen.getByRole('tab', { name: new RegExp(editor.settingsTab) }),
  );
  // High-risk settings turn on directly in role mode (reviewed together before save), with their warning in a tooltip.
  const changeRoles = screen.getByRole('checkbox', { name: 'Change roles' });
  await user.click(changeRoles);
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(changeRoles).toBeChecked();
  expect(
    screen.queryByText(editWarning, { selector: ':not(.sr-only)' }),
  ).toBeNull();
  await user.click(
    within(
      changeRoles.closest('[data-slot=permission-action]') as HTMLElement,
    ).getByRole('button', { name: editor.highRisk }),
  );
  expect(
    await screen.findByText(editWarning, {
      selector: '[data-slot="tooltip-content"] *',
    }),
  ).toBeVisible();
  expect(screen.getByText(words.unsavedRisky)).toBeVisible();

  await user.click(
    screen.getByRole('button', { name: words.reviewAndSave, exact: true }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: words.review.title,
  });
  expect(within(dialog).getByText(crmTitle)).toBeVisible();
  expect(within(dialog).getByText('Customers: View customers')).toBeVisible();
  const risky = within(dialog)
    .getByText(/: Change roles$/)
    .closest('li');
  expect(risky).toHaveAttribute('data-risk', 'high');
  expect(within(dialog).getByRole('alert')).toHaveTextContent(
    words.review.highRisk_one.replace('{{count}}', '1'),
  );
  // Back to editing keeps the draft and sends nothing.
  await user.click(
    within(dialog).getByRole('button', { name: words.review.back }),
  );
  expect(calls).not.toHaveBeenCalledWith(
    expect.objectContaining({ method: 'PATCH' }),
  );
  await user.click(
    screen.getByRole('button', { name: words.reviewAndSave, exact: true }),
  );
  await user.click(
    await screen.findByRole('button', { name: words.review.confirm }),
  );
  await waitFor(() =>
    expect(roles[0]?.grants).toEqual(
      expect.arrayContaining([
        {
          resource: { type: 'page', id: 'crm' },
          actions: [{ action: 'access' }],
        },
      ]),
    ),
  );
  expect(
    roles[0]?.grants?.find((grant) => grant.resource.id === 'crm.customers')
      ?.actions[0]?.action,
  ).toBe('view');
});

it('adds and removes members at once and keeps the last one', async () => {
  const user = userEvent.setup();
  const assignments: PermissionSetAssignment[] = [
    { id: 'a-u1', subject: { type: 'user', id: 'u1' }, permissionSet: 'sales' },
  ];
  const calls = api(role(), assignments);
  await mount(calls);
  await user.click(
    await screen.findByRole('tab', { name: new RegExp(words.members.tab) }),
  );
  expect(await screen.findByRole('row', { name: /Alice/ })).toBeVisible();
  // With users only, the type would repeat the same word on every row.
  expect(screen.queryByText('Users')).not.toBeInTheDocument();
  // A user member's permissions open in Permission check with the user picked.
  expect(
    screen.getByRole('link', { name: words.members.checkPermissions }),
  ).toHaveAttribute(
    'href',
    expect.stringMatching(/permission-check\?user=u1$/),
  );

  await user.click(screen.getByRole('button', { name: words.members.add }));
  const dialog = await screen.findByRole('dialog', {
    name: words.members.addTitle,
  });
  expect(
    await within(dialog).findByText(words.members.alreadyMember),
  ).toBeVisible();
  await user.click(
    within(dialog).getByRole('button', {
      name: words.members.addMember.replace('{{name}}', 'Bob'),
    }),
  );
  expect(
    await screen.findByText(words.members.added.replace('{{name}}', 'Bob')),
  ).toBeVisible();
  expect(assignments.map((item) => item.subject.id)).toEqual(['u1', 'u2']);
  await user.keyboard('{Escape}');
  expect(await screen.findByRole('row', { name: /Bob/ })).toBeVisible();
  // Members change apart from the role's draft, which stays unchanged, so there is nothing to save.
  expect(
    screen.queryByRole('button', { name: words.reviewAndSave, exact: true }),
  ).not.toBeInTheDocument();

  // Removing a member takes effect at once, so it is confirmed first.
  await user.click(
    screen.getByRole('button', {
      name: words.members.removeMember.replace('{{name}}', 'Bob'),
    }),
  );
  await user.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: words.members.remove,
    }),
  );
  await waitFor(() => expect(assignments).toHaveLength(1));
  await waitFor(() =>
    expect(screen.queryByRole('row', { name: /Bob/ })).not.toBeInTheDocument(),
  );
  await user.click(
    screen.getByRole('button', {
      name: words.members.removeMember.replace('{{name}}', 'Alice'),
    }),
  );
  await user.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: words.members.remove,
    }),
  );
  expect(await screen.findByText(words.members.keepOne)).toBeVisible();
  expect(assignments).toHaveLength(1);
});

it('loads more people to add twenty at a time, starting again for another member type', async () => {
  const user = userEvent.setup();
  const many = Array.from({ length: 25 }, (_, index) => ({
    id: `p${index + 1}`,
    title: `Person ${index + 1}`,
  }));
  const calls = api(role());
  const answer = calls.getMockImplementation()!;
  calls.mockImplementation((request) => {
    if (request.path === 'authorization/permissionSets/options')
      return {
        data: {
          ...options,
          subjectTypes: [
            ...options.subjectTypes,
            {
              type: 'department',
              title: 'Departments',
              selection: { type: 'collection' },
            },
          ],
        },
      };
    if (request.path === 'authorization/permissionSets/subjects/department')
      return {
        data: [{ id: 'd1', title: 'Sales department' }],
        meta: { total: 1 },
      };
    if (request.path === 'authorization/permissionSets/subjects/user') {
      const page = Number(request.query?.page);
      return {
        data: many.slice((page - 1) * 20, page * 20),
        meta: { total: many.length },
      };
    }
    return answer(request);
  });
  await mount(calls);
  await user.click(
    await screen.findByRole('tab', { name: new RegExp(words.members.tab) }),
  );
  await user.click(
    await screen.findByRole('button', { name: words.members.add }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: words.members.addTitle,
  });
  const loadMore = await within(dialog).findByRole('button', {
    name: 'Load more (20 of 25)',
  });
  expect(within(dialog).queryByText('Person 21')).toBeNull();
  await user.click(loadMore);
  expect(await within(dialog).findByText('Person 25')).toBeVisible();
  expect(
    within(dialog).queryByRole('button', { name: /Load more/ }),
  ).toBeNull();

  // Another member type lists its own first page, and coming back starts the people again from the first page.
  await user.click(within(dialog).getByRole('button', { name: 'Departments' }));
  expect(await within(dialog).findByText('Sales department')).toBeVisible();
  expect(within(dialog).queryByText('Person 1')).toBeNull();
  await user.click(within(dialog).getByRole('button', { name: 'User' }));
  expect(
    await within(dialog).findByRole('button', { name: 'Load more (20 of 25)' }),
  ).toBeVisible();
  expect(within(dialog).queryByText('Person 25')).toBeNull();
});

it('offers only the member types a role accepts and explains a refused type', async () => {
  const user = userEvent.setup();
  const assignments: PermissionSetAssignment[] = [];
  const roles: PermissionSet[] = [
    ...role(),
    {
      key: 'member',
      title: 'Member',
      grants: [],
      revision: 'one',
      protection: {
        owner: '@nocobase/app-plugin-authorization',
        allow: ['update', 'assign', 'revoke'],
        assignableTo: ['user'],
      },
    },
  ];
  const calls = api(roles, assignments);
  const answer = calls.getMockImplementation()!;
  calls.mockImplementation((request) => {
    if (request.path === 'authorization/permissionSets/options')
      return {
        data: {
          ...options,
          subjectTypes: [
            ...options.subjectTypes,
            {
              type: 'department',
              title: 'Departments',
              selection: { type: 'collection' },
            },
          ],
        },
      };
    if (request.path === 'authorization/permissionSets/subjects/department')
      return {
        data: [{ id: 'd1', title: 'Sales department' }],
        meta: { page: 1, pageSize: 20, total: 1 },
      };
    // The server refuses a type the role does not accept, as it does for the built-in Member role.
    if (
      request.method === 'POST' &&
      request.json?.subject?.type === 'department'
    )
      return Response.json(
        {
          error: {
            code: 400,
            status: 'INVALID_ARGUMENT',
            reason: 'PERMISSION_SET_SUBJECT_NOT_ALLOWED',
            message: 'The sales Permission Set cannot be assigned.',
          },
        },
        { status: 400 },
      );
    return answer(request);
  });
  const view = await mount(calls, '/settings/roles/member/edit');
  const openAdd = async () => {
    await user.click(
      await screen.findByRole('tab', { name: new RegExp(words.members.tab) }),
    );
    await user.click(
      await screen.findByRole('button', { name: words.members.add }),
    );
    return screen.findByRole('dialog', { name: words.members.addTitle });
  };

  // Member accepts only users, so the dialog says so and offers no department to pick.
  let dialog = await openAdd();
  expect(
    within(dialog).getByText(
      words.members.onlyTypes.replace('{{types}}', 'User'),
    ),
  ).toBeVisible();
  expect(
    within(dialog).queryByRole('button', { name: 'Departments' }),
  ).toBeNull();
  await user.click(
    await within(dialog).findByRole('button', {
      name: words.members.addMember.replace('{{name}}', 'Bob'),
    }),
  );
  expect(
    await screen.findByText(words.members.added.replace('{{name}}', 'Bob')),
  ).toBeVisible();
  expect(assignments.map((item) => item.subject)).toEqual([
    { type: 'user', id: 'u2' },
  ]);
  await user.keyboard('{Escape}');
  view.unmount();

  // A role open to every type still offers departments; a refusal names the type instead of a generic error.
  await mount(calls);
  dialog = await openAdd();
  expect(within(dialog).queryByText(/can only be given to/)).toBeNull();
  await user.click(within(dialog).getByRole('button', { name: 'Departments' }));
  await user.click(
    await within(dialog).findByRole('button', {
      name: words.members.addMember.replace('{{name}}', 'Sales department'),
    }),
  );
  expect(
    await within(dialog).findByText(
      words.members.typeNotAllowed.replace('{{type}}', 'Departments'),
    ),
  ).toBeVisible();
  expect(within(dialog).queryByText(words.invalidRequest)).toBeNull();
});

it('keeps unsaved permission changes while members change on the Members tab', async () => {
  const user = userEvent.setup();
  const assignments: PermissionSetAssignment[] = [
    { id: 'a-u1', subject: { type: 'user', id: 'u1' }, permissionSet: 'sales' },
  ];
  await mount(api(role(), assignments));
  const crm = await screen.findByRole('checkbox', { name: crmTitle });
  await waitFor(() => expect(crm).not.toHaveAttribute('aria-disabled', 'true'));
  await user.click(crm);
  expect(screen.getByText(words.unsaved)).toBeVisible();
  // Members is a tab beside the permission tabs, with a note that its changes apply at once.
  await user.click(
    screen.getByRole('tab', { name: new RegExp(words.members.tab) }),
  );
  expect(await screen.findByRole('row', { name: /Alice/ })).toBeVisible();
  expect(screen.getByText(words.members.immediate)).toBeVisible();
  await user.click(screen.getByRole('button', { name: words.members.add }));
  await user.click(
    await within(
      await screen.findByRole('dialog', { name: words.members.addTitle }),
    ).findByRole('button', {
      name: words.members.addMember.replace('{{name}}', 'Bob'),
    }),
  );
  await screen.findByText(words.members.added.replace('{{name}}', 'Bob'));
  await user.keyboard('{Escape}');
  expect(await screen.findByRole('row', { name: /Bob/ })).toBeVisible();
  await user.click(
    screen.getByRole('tab', { name: new RegExp(editor.menusTab) }),
  );
  expect(await screen.findByRole('checkbox', { name: crmTitle })).toBeChecked();
  expect(screen.getByText(words.unsaved)).toBeVisible();
  expect(assignments.map((item) => item.subject.id)).toEqual(['u1', 'u2']);
});

it('shows a tab another package registers for a role', async () => {
  const user = userEvent.setup();
  const view = await mount(api(role()));
  const settings = view.app.container.resolve(authorizationSettingsToken);
  settings.roleTabs.add({
    key: 'audit',
    title: 'Audit',
    component: async () => ({
      default: ({ permissionSet, editable }) => (
        <p>
          Audit for {permissionSet.key}
          {editable ? ' (editable)' : ''}
        </p>
      ),
    }),
  });
  await user.click(await screen.findByRole('tab', { name: 'Audit' }));
  expect(await screen.findByText('Audit for sales (editable)')).toBeVisible();
});

it('keeps showing a role tab’s failed load instead of loading it again', async () => {
  const user = userEvent.setup();
  const view = await mount(api(role()));
  let loads = 0;
  view.app.container.resolve(authorizationSettingsToken).roleTabs.add({
    key: 'audit',
    title: 'Audit',
    component: () => {
      loads += 1;
      return Promise.reject(new Error('Audit chunk failed'));
    },
  });
  await user.click(await screen.findByRole('tab', { name: 'Audit' }));
  expect(await screen.findByText(words.failed)).toBeVisible();
  // The editor offers no retry, and coming back to the tab shows the same failure.
  expect(screen.queryByRole('button', { name: /Retry/ })).toBeNull();
  await user.click(screen.getByRole('tab', { name: editor.objectsTab }));
  await user.click(screen.getByRole('tab', { name: 'Audit' }));
  expect(await screen.findByText(words.failed)).toBeVisible();
  expect(loads).toBe(1);
});

it.each([
  ['a desktop', false],
  ['a phone', true],
])(
  'tells members of several kinds apart by their type on %s',
  async (_, phone) => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: phone,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      const user = userEvent.setup();
      const calls = api(role(), [
        {
          id: 'a-u1',
          subject: { type: 'user', id: 'u1' },
          permissionSet: 'sales',
        },
        {
          id: 'a-t1',
          subject: { type: 'team', id: 't1' },
          permissionSet: 'sales',
        },
      ]);
      const answer = calls.getMockImplementation()!;
      calls.mockImplementation((request) => {
        if (request.path === 'authorization/permissionSets/options')
          return {
            data: {
              ...options,
              subjectTypes: [
                ...options.subjectTypes,
                {
                  type: 'team',
                  title: 'Team',
                  selection: { type: 'collection' },
                },
              ],
            },
          };
        if (
          request.path === 'authorization/permissionSets/subjects/team/resolve'
        )
          return { data: [{ id: 't1', title: 'Sales team' }] };
        return answer(request);
      });
      await mount(calls);
      await user.click(
        await screen.findByRole('tab', { name: new RegExp(words.members.tab) }),
      );
      const member = phone ? 'listitem' : 'row';
      const alice = await screen.findByRole(member, { name: 'Alice' });
      const team = await screen.findByRole(member, { name: 'Sales team' });
      expect(within(alice).getByText('User')).toBeVisible();
      expect(within(team).getByText('Team')).toBeVisible();
      // Only a person's permissions can be checked.
      expect(
        within(alice).getByRole('link', {
          name: words.members.checkPermissions,
        }),
      ).toBeVisible();
      expect(
        within(team).queryByRole('link', {
          name: words.members.checkPermissions,
        }),
      ).toBeNull();
      // A phone lists cards, so nothing scrolls sideways; a desktop has a Type column.
      if (phone) expect(screen.queryByRole('table')).toBeNull();
      else
        expect(
          screen.getByRole('columnheader', { name: words.members.type }),
        ).toBeVisible();
    } finally {
      vi.unstubAllGlobals();
    }
  },
);

it('offers Permission check only to a person who may open it', async () => {
  const user = userEvent.setup();
  const roleAction = (action: string) => ({
    resource: { type: 'resource', id: 'authorization.roles' },
    actions: [action],
  });
  const calls = api(
    role(),
    [
      {
        id: 'a-u1',
        subject: { type: 'user', id: 'u1' },
        permissionSet: 'sales',
      },
    ],
    {
      unrestricted: false,
      permissions: [
        {
          resource: { type: 'page', id: 'settings.roles' },
          actions: ['access'],
        },
        roleAction('view'),
        roleAction('assign'),
      ],
    },
  );
  await mount(calls);
  await user.click(
    await screen.findByRole('tab', { name: new RegExp(words.members.tab) }),
  );
  expect(await screen.findByRole('row', { name: /Alice/ })).toBeVisible();
  // Permission check opens to an unrestricted role only, so nobody else is sent to a page that refuses them.
  expect(
    screen.queryByRole('link', { name: words.members.checkPermissions }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', {
      name: words.members.removeMember.replace('{{name}}', 'Alice'),
    }),
  ).toBeVisible();
});

it('shows a role administrator the data rules they may view on each table', async () => {
  const calls = api(role(), [], {
    unrestricted: false,
    permissions: [
      {
        resource: { type: 'page', id: 'settings.roles' },
        actions: ['access'],
      },
      {
        resource: { type: 'resource', id: 'authorization.roles' },
        actions: ['view', 'edit'],
      },
      {
        resource: { type: 'resource', id: 'authorization.defaultAccess' },
        actions: ['view'],
      },
    ],
  });
  const rule = (kind: string) => ({
    key: `${kind}-customers`,
    resource: { type: 'composite', id: 'crm.customers' },
    actions: [{ action: 'view', selection: { type: 'all' } }],
  });
  const answer = calls.getMockImplementation()!;
  calls.mockImplementation((request) => {
    if (request.path === 'authorization/defaultAccess')
      return { data: [rule('default')] };
    if (request.path === 'authorization/sharingRules')
      return { data: [rule('sharing')] };
    return answer(request);
  });
  const user = userEvent.setup();
  await mount(calls);
  await user.click(
    await screen.findByRole('tab', { name: new RegExp(editor.objectsTab) }),
  );
  expect(
    await screen.findByText(
      words.ruleHints.inEffect.replace(
        '{{rules}}',
        words.ruleHints.defaults.replace('{{count}}', '1'),
      ),
    ),
  ).toBeVisible();
  expect(screen.getByText(words.ruleHints.wide)).toBeVisible();
  // Sharing rules stay unread: this person may not view them.
  expect(
    calls.mock.calls.some(([request]) =>
      request.path.startsWith('authorization/sharingRules'),
    ),
  ).toBe(false);
});

it.each([['an existing role', '/settings/roles/sales/edit']])(
  'lists what an extension tab changed and its high-risk actions before saving %s',
  async (_name, route) => {
    const user = userEvent.setup();
    const view = await mount(api(role()), route);
    view.app.container.resolve(authorizationSettingsToken).roleTabs.add({
      key: 'portals',
      title: 'Multi-portal',
      surfaces: ['portal:*'],
      resourceTypes: ['portal'],
      component: async () => ({
        default: ({ onChange, onSummary, value }) => (
          <button
            type='button'
            onClick={() => {
              onChange(
                [
                  {
                    resource: { type: 'portal', id: 'shop' },
                    actions: [{ action: 'publish' }],
                  },
                ],
                () => 'Shop portal',
              );
              onSummary?.({ enabled: value.length + 1, risky: 1 });
            }}
          >
            Open the shop portal
          </button>
        ),
      }),
    });
    await user.click(await screen.findByRole('tab', { name: /Multi-portal/ }));
    await user.click(
      await screen.findByRole('button', { name: 'Open the shop portal' }),
    );
    await user.click(
      screen.getByRole('button', { name: words.reviewAndSave, exact: true }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: words.review.title,
    });
    expect(within(dialog).getByText('Multi-portal')).toBeVisible();
    expect(
      within(dialog).getByText(/Multi-portal · .* · Shop portal/),
    ).toBeVisible();
    expect(
      within(dialog).getByText(
        words.review.extensionRisky.replace('{{count}}', '1'),
      ),
    ).toBeVisible();
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      words.review.highRisk_one.replace('{{count}}', '1'),
    );
  },
);

it('lists a grant for an action no longer declared and drops it from the draft at once when removed', async () => {
  const user = userEvent.setup();
  const roles: PermissionSet[] = [
    {
      key: 'sales',
      title: 'Sales',
      revision: 'one',
      grants: [
        {
          resource: { type: 'composite', id: 'crm.customers' },
          actions: [{ action: 'legacyExport' }],
        },
      ],
    },
  ];
  await mount(api(roles));
  await user.click(
    await screen.findByRole('tab', { name: new RegExp(editor.objectsTab) }),
  );
  const lapsed = await screen.findByRole('region', {
    name: editor.lapsedHeading,
  });
  expect(within(lapsed).getByText(/legacyExport/)).toHaveClass('line-through');
  await user.click(
    within(lapsed).getByRole('button', { name: editor.removeLapsed }),
  );
  expect(
    screen.queryByRole('region', { name: editor.lapsedHeading }),
  ).not.toBeInTheDocument();
  await user.click(
    screen.getByRole('button', { name: words.reviewAndSave, exact: true }),
  );
  await user.click(
    await screen.findByRole('button', { name: words.review.confirm }),
  );
  await waitFor(() => expect(roles[0]?.grants).toEqual([]));
});

it.each([
  ['adding', ['u1'], 'Bob', ['Alice', 'Bob']],
  ['removing', ['u1', 'u2'], 'Bob', ['Alice']],
] as const)(
  'shows the saved members and their count after %s a member and coming back from Page access',
  async (change, initial, name, expected) => {
    const user = userEvent.setup();
    const assignments: PermissionSetAssignment[] = initial.map((id) => ({
      id: `a-${id}`,
      subject: { type: 'user', id },
      permissionSet: 'sales',
    }));
    await mount(api(role(), assignments));
    const membersTab = () =>
      screen.findByRole('tab', { name: new RegExp(words.members.tab) });
    await user.click(await membersTab());
    await screen.findByRole('row', { name: /Alice/ });
    if (change === 'adding') {
      await user.click(screen.getByRole('button', { name: words.members.add }));
      const dialog = await screen.findByRole('dialog', {
        name: words.members.addTitle,
      });
      await user.click(
        await within(dialog).findByRole('button', {
          name: words.members.addMember.replace('{{name}}', name),
        }),
      );
      await screen.findByText(words.members.added.replace('{{name}}', name));
      await user.keyboard('{Escape}');
      await screen.findByRole('row', { name: new RegExp(name) });
    } else {
      await user.click(
        screen.getByRole('button', {
          name: words.members.removeMember.replace('{{name}}', name),
        }),
      );
      await user.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: words.members.remove,
        }),
      );
      await waitFor(() =>
        expect(
          screen.queryByRole('row', { name: new RegExp(name) }),
        ).not.toBeInTheDocument(),
      );
    }
    // Leave for Page access and come back: the list shows what is saved. The tab shows only its title.
    await user.click(
      screen.getByRole('tab', { name: new RegExp(editor.menusTab) }),
    );
    expect((await membersTab()).textContent?.trim()).toBe(words.members.tab);
    await user.click(await membersTab());
    await waitFor(() =>
      expect(
        [...document.querySelectorAll('[data-slot=role-member]')].map((item) =>
          item.getAttribute('aria-label'),
        ),
      ).toEqual(expected),
    );
    expect(assignments.map((item) => item.subject.id)).toEqual(
      expected.map(
        (title) => people.find((person) => person.title === title)!.id,
      ),
    );
  },
);

it('shows the extension tabs a system administrator may open, read-only', async () => {
  const user = userEvent.setup();
  const roles: PermissionSet[] = [
    { key: 'sales', title: 'Administrator', grants: [], unrestricted: true },
  ];
  const view = await mount(api(roles));
  const seen: { editable: boolean; unrestricted?: boolean }[] = [];
  view.app.container.resolve(authorizationSettingsToken).roleTabs.add({
    key: 'portals',
    title: 'Multi-portal',
    surfaces: ['portal:*'],
    resourceTypes: ['portal'],
    component: async () => ({
      default: ({ editable, unrestricted }) => {
        seen.push({ editable, unrestricted });
        return <p>Portal access</p>;
      },
    }),
  });
  await user.click(await screen.findByRole('tab', { name: /Multi-portal/ }));
  expect(await screen.findByText('Portal access')).toBeVisible();
  expect(seen.at(-1)).toEqual({ editable: false, unrestricted: true });
  // The built-in tabs are read-only and fully on.
  await user.click(
    screen.getByRole('tab', { name: new RegExp(editor.menusTab) }),
  );
  for (const box of screen.getAllByRole('checkbox')) {
    expect(box).toBeChecked();
    expect(box).toHaveAttribute('aria-disabled', 'true');
  }
});

it.each([
  ['adding', ['u1'], 'Bob', ['Alice', 'Bob']],
  ['removing', ['u1', 'u2'], 'Bob', ['Alice']],
] as const)(
  'keeps updating the members after %s one when Page access is opened before the list is read again',
  async (change, initial, name, expected) => {
    const user = userEvent.setup();
    const assignments: PermissionSetAssignment[] = initial.map((id) => ({
      id: `a-${id}`,
      subject: { type: 'user', id },
      permissionSet: 'sales',
    }));
    const answer = api(role(), assignments);
    // The read that follows the change waits until the test lets it through, after Members was left.
    let armed = false;
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const calls = vi.fn(async (request: Parameters<typeof answer>[0]) => {
      if (
        armed &&
        request.path.endsWith('/assignments') &&
        request.method !== 'POST'
      ) {
        armed = false;
        await held;
      }
      const result = answer(request);
      if (request.method === 'POST' || request.method === 'DELETE')
        armed = true;
      return result;
    }) as unknown as typeof answer;
    await mount(calls);
    const membersTab = () =>
      screen.getByRole('tab', { name: new RegExp(words.members.tab) });
    const pagesTab = () =>
      screen.getByRole('tab', { name: new RegExp(editor.menusTab) });
    const listed = () =>
      [...document.querySelectorAll('[data-slot=role-member]')].map((item) =>
        item.getAttribute('aria-label'),
      );
    await user.click(
      await screen.findByRole('tab', { name: new RegExp(words.members.tab) }),
    );
    await screen.findByRole('row', { name: /Alice/ });
    if (change === 'adding') {
      await user.click(screen.getByRole('button', { name: words.members.add }));
      const dialog = await screen.findByRole('dialog', {
        name: words.members.addTitle,
      });
      await user.click(
        await within(dialog).findByRole('button', {
          name: words.members.addMember.replace('{{name}}', name),
        }),
      );
      await screen.findByText(words.members.added.replace('{{name}}', name));
      await user.keyboard('{Escape}');
    } else {
      await user.click(
        screen.getByRole('button', {
          name: words.members.removeMember.replace('{{name}}', name),
        }),
      );
      await user.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: words.members.remove,
        }),
      );
      await screen.findByText(words.members.removed.replace('{{name}}', name));
    }
    // Leave at once, before the list is read again; the read answers while Members is closed.
    await user.click(pagesTab());
    release();
    for (let round = 0; round < 2; round += 1) {
      await user.click(membersTab());
      await waitFor(() => expect(listed()).toEqual(expected));
      await user.click(pagesTab());
    }
    expect(assignments.map((item) => item.subject.id)).toEqual(
      expected.map(
        (title) => people.find((person) => person.title === title)!.id,
      ),
    );
  },
);
