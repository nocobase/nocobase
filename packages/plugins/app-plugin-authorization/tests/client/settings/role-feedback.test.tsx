// @vitest-environment jsdom
import { FeedbackForm } from '../../../client/components/feedback-form.js';
import { answerApi } from '@nocobase/app-testing/client';
import { defineAppRoutes } from '@nocobase/app-client/plugins';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { renderSettingsClient as renderWithApp } from '../../helpers/settings-client.js';
import { appNamespaces, appWords } from '../../helpers/settings-fixture.js';
import RoleForm from '../../../client/settings/role-form.js';
import RolesPage from '../../../client/settings/roles.js';
import enUS from '../../../client/locales/en-US.js';
import zhCN from '../../../client/locales/zh-CN.js';

const list = (
  <Routes>
    <Route path='/settings/roles' element={<RolesPage />} />
  </Routes>
);

describe.each([
  ['en-US', enUS, 'No data yet', 'No matching results'],
  ['zh-CN', zhCN, '暂无数据', '未找到匹配项'],
] as const)('%s', (language, copy, empty, noResults) => {
  it('shows the empty status and hides creation for a read-only role list', async () => {
    await renderWithApp(list, {
      route: '/settings/roles',
      locale: language,
      namespaces: appNamespaces,
      fetch: answerApi(({ path }) => {
        if (path === 'authorization/permissions')
          return { data: { unrestricted: false, permissions: [] } };
        return { data: [], meta: { total: 0 } };
      }),
    });
    expect((await screen.findByRole('status')).textContent).toBe(empty);
    expect(
      screen.queryByRole('button', { name: copy.settings.newRole }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(noResults)).not.toBeInTheDocument();
  });

  it('keeps a single creation entry for an authorized empty role list', async () => {
    await renderWithApp(list, {
      route: '/settings/roles',
      locale: language,
      namespaces: appNamespaces,
      fetch: answerApi(({ path }) => {
        if (path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        return { data: [], meta: { total: 0 } };
      }),
    });
    const create = await screen.findByRole('button', {
      name: copy.settings.newRole,
    });
    expect(screen.getByRole('status').textContent).toBe(empty);
    // The message takes the page: no search, role select or second pane, and the header holds the only create button.
    expect(document.querySelector('[data-density=page]')).not.toBeNull();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(
      create.compareDocumentPosition(
        screen.getByRole('button', { name: copy.settings.refresh }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // A new role is named in a dialog, like the other role actions.
    await userEvent.click(create);
    expect(
      await screen.findByRole('dialog', { name: copy.settings.newRole }),
    ).toBeVisible();
  });
});

it('shows failed role options with retry and prevents saving', async () => {
  const calls = vi.fn(({ path }: { path: string }) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path.endsWith('/options'))
      return Response.json(
        { error: { code: 'INTERNAL_SERVER_ERROR', message: 'Unavailable' } },
        { status: 500 },
      );
    if (path.endsWith('/assignments')) return { data: [] };
    const sales = { key: 'sales', title: 'Sales', grants: [] };
    return { data: path.endsWith('/sales') ? sales : [sales] };
  });
  await renderWithApp(
    <Routes>
      <Route path='/settings/roles' element={<RolesPage />}>
        <Route path=':key/edit' element={<RoleForm />} />
      </Route>
    </Routes>,
    {
      route: '/settings/roles/sales/edit',
      namespaces: appNamespaces,
      fetch: answerApi(calls),
    },
  );
  expect((await screen.findAllByText(enUS.settings.failed))[0]).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Review and save', exact: true }),
  ).not.toBeInTheDocument();
  expect(
    screen.getAllByRole('button', { name: 'Retry' }).length,
  ).toBeGreaterThan(0);
  expect(
    calls.mock.calls.some(([call]) =>
      ['POST', 'PATCH'].includes(String(Reflect.get(call, 'method'))),
    ),
  ).toBe(false);
});

it('preserves the role draft on a conditional save conflict and submits the original revision', async () => {
  const user = userEvent.setup();
  const role = {
    key: 'sales',
    title: 'Sales',
    grants: [],
    revision: 'version-1',
  };
  const calls = vi.fn(({ path, method }: { path: string; method: string }) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path.endsWith('/options'))
      return {
        data: {
          sections: [
            {
              name: 'administration',
              title: 'Business operations',
              order: 0,
              subsections: [
                {
                  name: 'settings',
                  title: 'Settings',
                  resources: [
                    {
                      type: 'resource',
                      id: 'authorization.roles',
                      surface: 'settings',
                      pageLinks: ['settings.roles'],
                      title: 'Roles',
                      actions: [{ name: 'view', title: 'Read roles' }],
                    },
                  ],
                },
              ],
            },
          ],
          recordAccess: [],
          subjectTypes: [],
          collections: [],
        },
      };
    if (path === 'authorization/permissionSets') return { data: [role] };
    if (path.endsWith('/assignments')) return { data: [] };
    if (method === 'PATCH')
      return Response.json(
        {
          error: {
            code: 'ALREADY_EXISTS',
            message: 'Conflict',
            reason: 'PERMISSION_SET_CONFLICT',
          },
        },
        { status: 409 },
      );
    return { data: role };
  });
  await renderWithApp(
    <Routes>
      <Route path='/settings/roles' element={<RolesPage />}>
        <Route path=':key/edit' element={<RoleForm />} />
      </Route>
    </Routes>,
    {
      route: '/settings/roles/sales/edit',
      routes: [
        defineAppRoutes([
          {
            name: 'contracts',
            path: '/contracts',
            navigation: { title: 'navigation.home' },
            componentLoader: async () => ({ default: () => null }),
            authz: {
              resource: { type: 'page', id: 'contracts' },
              action: 'access',
            },
          },
        ]),
      ],
      namespaces: appNamespaces,
      fetch: answerApi(calls),
    },
  );
  const home = appWords['en-US'].navigation.home;
  const toggle = await screen.findByRole('checkbox', { name: home });
  await waitFor(() =>
    expect(toggle).not.toHaveAttribute('aria-disabled', 'true'),
  );
  await user.click(toggle);
  await user.click(
    screen.getByRole('button', { name: 'Review and save', exact: true }),
  );
  await user.click(
    await screen.findByRole('button', { name: 'Confirm and save' }),
  );
  expect(await screen.findByText(enUS.settings.conflict)).toBeVisible();
  expect(screen.getByRole('checkbox', { name: home })).toBeChecked();
  expect(calls).toHaveBeenCalledWith(
    expect.objectContaining({
      method: 'PATCH',
      json: expect.objectContaining({
        expectedRevision: 'version-1',
        grants: [
          {
            resource: { type: 'page', id: 'contracts' },
            actions: [{ action: 'access' }],
          },
        ],
      }),
    }),
  );
});

it('explains native validation in the interface language', async () => {
  await renderWithApp(
    <FeedbackForm>
      <input aria-label='Name' name='name' required />
      <input
        aria-label='Email'
        name='email'
        type='email'
        defaultValue='invalid'
      />
      <button type='submit'>Save</button>
    </FeedbackForm>,
    { locale: 'zh-CN', namespaces: appNamespaces },
  );
  await userEvent.click(await screen.findByRole('button', { name: 'Save' }));
  expect((await screen.findAllByText('请填写此字段。')).length).toBeGreaterThan(
    0,
  );
  expect(screen.getAllByText('请检查此值。').length).toBeGreaterThan(0);
});
