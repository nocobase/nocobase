// @vitest-environment jsdom
import { renderSettingsClient as renderWithApp } from '../../helpers/settings-client.js';
import { answerApi } from '@nocobase/app-testing/client';
import { type AuthorizationOptionsResponse } from '../../../client/index.js';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Outlet, Routes, Route, useLocation, useNavigate } from 'react-router';
import { expect, it, vi } from 'vitest';
import Page from '../../../client/settings/default-access.js';
import Form from '../../../client/settings/default-access-form.js';
import enUS from '../../../client/locales/en-US.js';
import zhCN from '../../../client/locales/zh-CN.js';
const catalog: AuthorizationOptionsResponse = {
  sections: [
    {
      name: 'business',
      title: 'Business',
      order: 0,
      subsections: [
        {
          name: 'projects',
          title: 'Projects',
          resources: [
            {
              type: 'composite',
              id: 'projects',
              title: 'Projects',
              actions: [
                { name: 'view', title: 'View' },
                { name: 'edit', title: 'Edit' },
              ],
              dataScopes: {
                view: [
                  {
                    key: 'projects',
                    title: 'Projects',
                    collection: 'projects',
                    fields: ['name'],
                    recordAccess: ['own', 'customFilter'],
                  },
                ],
                edit: [
                  {
                    key: 'projects',
                    title: 'Projects',
                    collection: 'projects',
                    fields: ['name'],
                    recordAccess: ['own', 'customFilter'],
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  ],
  recordAccess: [
    { key: 'own', title: 'Own records', collections: ['projects'] },
    { key: 'customFilter', title: 'Custom filter', collections: ['projects'] },
  ],
  subjectTypes: [],
  collections: [],
};
const existing = {
  key: 'project-default',
  resource: { type: 'composite', id: 'projects' },
  actions: [
    {
      action: 'view',
      scopeKey: 'projects',
      selection: {
        type: 'recordAccess',
        key: 'customFilter',
        params: { filter: { $and: [{ name: { $eq: 'Original' } }] } },
      },
    },
    {
      action: 'edit',
      scopeKey: 'projects',
      selection: { type: 'recordAccess', key: 'own' },
    },
  ],
};
function tree() {
  return (
    <Routes>
      <Route
        path='/default-access'
        element={
          <>
            <Page />
            {/* The old addresses, which redirect to the list with the rule's sheet open. */}
            <Outlet />
          </>
        }
      >
        <Route path='create' element={<Form />} />
        <Route path=':key/edit' element={<Form />} />
      </Route>
    </Routes>
  );
}

it('loads and inspects existing scopes without writes, preserving nested filters on opening and cancelling', async () => {
  const user = userEvent.setup();
  const calls = vi.fn(({ path }: { path: string }) =>
    path === 'authorization/permissions'
      ? { data: { unrestricted: true, permissions: [] } }
      : path.endsWith('/options')
        ? { data: catalog }
        : { data: [existing] },
  );
  await renderWithApp(tree(), {
    route: '/default-access/project-default/edit?q=Projects',
    fetch: answerApi(calls),
  });
  expect(await screen.findByRole('textbox', { name: 'Key' })).toHaveValue(
    existing.key,
  );
  await screen.findByRole('combobox', { name: 'Edit · Projects' });
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  await waitFor(() =>
    expect(
      screen.queryByRole('textbox', { name: 'Key' }),
    ).not.toBeInTheDocument(),
  );
  expect(
    calls.mock.calls.every(
      ([request]) =>
        !('method' in request) || Reflect.get(request, 'method') === 'GET',
    ),
  ).toBe(true);
  expect(
    screen.getByRole('searchbox', { name: 'Search business objects or keys' }),
  ).toHaveValue('Projects');
});
it('edits an object excluded from new rules and preserves the other action’s advanced filter', async () => {
  const user = userEvent.setup();
  let saved: unknown;
  const calls = vi.fn(
    (request: { path: string; method?: string; json?: unknown }) => {
      if (request.path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (request.path.endsWith('/options')) return { data: catalog };
      if (request.method === 'PATCH') {
        saved = request.json;
        return { data: existing };
      }
      return { data: [existing] };
    },
  );
  await renderWithApp(tree(), {
    route: '/default-access/project-default/edit',
    authorization: {
      workspace: {
        business: [],
        excludedNewRuleResources: { composite: ['projects'] },
      },
    },
    fetch: answerApi(calls),
  });
  await user.click(
    await screen.findByRole('combobox', { name: 'Edit · Projects' }),
  );
  await user.click(await screen.findByRole('option', { name: 'All records' }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(saved).toEqual({
      actions: [
        existing.actions[0],
        { action: 'edit', scopeKey: 'projects', selection: { type: 'all' } },
      ],
    }),
  );
});
it('supports read-only inspection and does not show write or delete actions without permission', async () => {
  await renderWithApp(tree(), {
    route: '/default-access/project-default/edit',
    fetch: answerApi(({ path }) =>
      path === 'authorization/permissions'
        ? { data: { unrestricted: false, permissions: [] } }
        : path.endsWith('/options')
          ? { data: catalog }
          : { data: [existing] },
    ),
  });
  expect(
    await screen.findByRole('combobox', { name: 'Edit · Projects' }),
  ).toBeDisabled();
  expect(
    screen.queryByRole('button', { name: 'Save' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'New default scope' }),
  ).not.toBeInTheDocument();
});
it('shows unknown rules read-only and refuses overwriting a rule changed after loading', async () => {
  const user = userEvent.setup();
  let changed = false;
  let writes = 0;
  await renderWithApp(tree(), {
    route: '/default-access/project-default/edit',
    fetch: answerApi(({ path, method }) => {
      if (path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (path.endsWith('/options')) return { data: catalog };
      if (method === 'PATCH') writes++;
      return { data: [changed ? { ...existing, actions: [] } : existing] };
    }),
  });
  await user.click(
    await screen.findByRole('combobox', { name: 'Edit · Projects' }),
  );
  await user.click(await screen.findByRole('option', { name: 'All records' }));
  changed = true;
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(
    await screen.findByText(enUS.settings.defaultAccess.changed),
  ).toBeVisible();
  expect(writes).toBe(0);
});
it('keeps unavailable catalog selections visible and read-only rather than creating a replacement rule', async () => {
  await renderWithApp(tree(), {
    route: '/default-access/project-default/edit',
    fetch: answerApi(({ path }) =>
      path === 'authorization/permissions'
        ? { data: { unrestricted: true, permissions: [] } }
        : path.endsWith('/options')
          ? { data: { ...catalog, sections: [] } }
          : { data: [existing] },
    ),
  });
  expect(
    await screen.findByText(enUS.settings.defaultAccess.unsupported),
  ).toBeVisible();
  // Save renders once the write permission answers, which may follow the notice.
  expect(await screen.findByRole('button', { name: 'Save' })).toBeDisabled();
  expect(screen.getByRole('textbox', { name: 'Key' })).toHaveValue(
    existing.key,
  );
});

it('only offers eligible objects when creating a rule, matching both resource type and id', async () => {
  const user = userEvent.setup();
  await renderWithApp(tree(), {
    route: '/default-access/create',
    authorization: {
      workspace: {
        business: [],
        excludedNewRuleResources: {
          composite: ['projects'],
          'database.collection': ['internal'],
        },
      },
    },
    fetch: answerApi(({ path }) => {
      if (path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (path.endsWith('/options'))
        return {
          data: {
            ...catalog,
            collections: [
              { name: 'projects', title: 'Project table', fields: ['name'] },
              { name: 'internal', title: 'Internal data', fields: [] },
            ],
          },
        };
      return { data: [] };
    }),
  });
  const resource = await screen.findByRole('combobox', {
    name: 'Business object',
  });
  // The asterisk is hidden from assistive technology, which reads the field as required instead.
  expect(resource).toBeRequired();
  await user.click(resource);
  expect(
    await screen.findByRole('option', { name: 'Project table' }),
  ).toBeVisible();
  expect(screen.queryByRole('option', { name: 'Projects' })).toBeNull();
  expect(screen.queryByRole('option', { name: 'Internal data' })).toBeNull();
});
it.each(['en-US', 'zh-CN'])(
  'creates an explicitly configured rule in %s without adding all-records grants',
  async (locale) => {
    const copy = locale === 'zh-CN' ? zhCN : enUS;
    const user = userEvent.setup();
    let rules: unknown[] = [];
    let saved: unknown;
    await renderWithApp(tree(), {
      route: '/default-access/create',
      locale,
      fetch: answerApi((request) => {
        if (request.path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        if (request.path.endsWith('/options')) return { data: catalog };
        if (request.method === 'POST') {
          saved = request.json;
          rules = [request.json];
          return { data: request.json };
        }
        return { data: rules };
      }),
    });
    const key = await screen.findByRole('textbox', { name: copy.settings.key });
    await waitFor(() => expect(key).toBeEnabled());
    await user.type(key, 'new-baseline');
    await user.click(
      screen.getByRole('combobox', {
        name: copy.settings.defaultAccess.resource,
      }),
    );
    await user.click(await screen.findByRole('option', { name: 'Projects' }));
    await user.click(screen.getByRole('button', { name: copy.settings.save }));
    await waitFor(() =>
      expect(saved).toEqual({
        key: 'new-baseline',
        resource: { type: 'composite', id: 'projects' },
        actions: [],
      }),
    );
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Projects' })).toBeVisible(),
    );
  },
);
it('keeps failed deletion in its confirmation and deletes only after explicit confirmation', async () => {
  const user = userEvent.setup();
  let rules = [existing];
  let deletes = 0;
  await renderWithApp(tree(), {
    route: '/default-access',
    fetch: answerApi((request) => {
      if (request.path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (request.path.endsWith('/options')) return { data: catalog };
      if (request.method === 'DELETE') {
        deletes++;
        if (deletes === 1)
          return Response.json(
            { error: { message: 'Private server detail' } },
            { status: 500 },
          );
        rules = [];
        return new Response(null, { status: 204 });
      }
      return { data: rules };
    }),
  });
  await user.click(
    await screen.findByRole('button', { name: 'Actions for Projects' }),
  );
  await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
  expect(deletes).toBe(0);
  await user.click(screen.getByRole('button', { name: 'Delete', exact: true }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    enUS.settings.failed,
  );
  expect(screen.getByRole('alertdialog')).toBeVisible();
  expect(screen.queryByText('Private server detail')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Delete', exact: true }));
  // The search box left with the last rule, so the list takes the focus instead of the page.
  const empty = await screen.findByText(enUS.settings.defaultAccess.emptyTitle);
  await waitFor(() => expect(document.activeElement).toContainElement(empty));
  expect(document.body).not.toHaveFocus();
  expect(deletes).toBe(2);
});
it('retains the create draft when the server rejects a duplicate and shows a contextual error', async () => {
  const user = userEvent.setup();
  await renderWithApp(tree(), {
    route: '/default-access/create',
    fetch: answerApi((request) =>
      request.path === 'authorization/permissions'
        ? { data: { unrestricted: true, permissions: [] } }
        : request.path.endsWith('/options')
          ? { data: catalog }
          : request.method === 'POST'
            ? Response.json(
                { error: { reason: 'DEFAULT_ACCESS_CONFLICT' } },
                { status: 409 },
              )
            : { data: [] },
    ),
  });
  const key = await screen.findByRole('textbox', { name: 'Key' });
  await waitFor(() => expect(key).toBeEnabled());
  await user.type(key, 'new-rule');
  await user.click(screen.getByRole('combobox', { name: 'Business object' }));
  await user.click(await screen.findByRole('option', { name: 'Projects' }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(
    await screen.findByText(enUS.settings.defaultAccess.duplicate),
  ).toBeVisible();
  expect(screen.getByRole('textbox', { name: 'Key' })).toHaveValue('new-rule');
});

it('configures custom conditions in a temporary draft and cancels without saving or replacing the previous scope', async () => {
  const user = userEvent.setup();
  const calls = vi.fn((request: { path: string; method?: string }) =>
    request.path === 'authorization/permissions'
      ? { data: { unrestricted: true, permissions: [] } }
      : request.path.endsWith('/options')
        ? { data: catalog }
        : { data: [existing] },
  );
  await renderWithApp(tree(), {
    route: '/default-access/project-default/edit',
    fetch: answerApi(calls),
  });
  await user.click(
    await screen.findByRole('combobox', { name: 'Edit · Projects' }),
  );
  await user.click(
    await screen.findByRole('option', { name: 'Custom filter' }),
  );
  await screen.findByText('Configure record filter');
  expect(
    screen.getByRole('button', { name: 'Save', exact: true }),
  ).toBeDisabled();
  const dialog = screen.getByRole('dialog', {
    name: 'Configure record filter',
  });
  await user.click(
    within(dialog).getByRole('button', { name: 'Cancel', exact: true }),
  );
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  expect(
    screen.getByRole('combobox', { name: 'Edit · Projects' }),
  ).toHaveTextContent('Own records');
  expect(calls.mock.calls.every(([request]) => request.method === 'GET')).toBe(
    true,
  );
});

it('validates a missing key on submit and focuses its inline error without sending a create', async () => {
  const user = userEvent.setup();
  let writes = 0;
  await renderWithApp(tree(), {
    route: '/default-access/create',
    fetch: answerApi((request) => {
      if (request.method === 'POST') writes++;
      return request.path === 'authorization/permissions'
        ? { data: { unrestricted: true, permissions: [] } }
        : request.path.endsWith('/options')
          ? { data: catalog }
          : { data: [] };
    }),
  });
  await user.click(
    await screen.findByRole('combobox', { name: 'Business object' }),
  );
  await user.click(await screen.findByRole('option', { name: 'Projects' }));
  // The key is filled in from the business object until it is changed.
  expect(screen.getByRole('textbox', { name: 'Key' })).toHaveValue('projects');
  await user.clear(screen.getByRole('textbox', { name: 'Key' }));
  expect(
    screen.queryByText(enUS.settings.defaultAccess.keyRequired),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(
    await screen.findByText(enUS.settings.defaultAccess.keyRequired),
  ).toBeVisible();
  await waitFor(() =>
    expect(screen.getByRole('textbox', { name: 'Key' })).toHaveFocus(),
  );
  expect(writes).toBe(0);
});
it('refuses deleting a changed rule and refreshes the list for explicit re-confirmation', async () => {
  const user = userEvent.setup();
  let reads = 0;
  let writes = 0;
  await renderWithApp(tree(), {
    route: '/default-access',
    fetch: answerApi((request) => {
      if (request.path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (request.path.endsWith('/options')) return { data: catalog };
      if (request.method === 'DELETE') writes++;
      reads++;
      return { data: [reads > 1 ? { ...existing, actions: [] } : existing] };
    }),
  });
  await user.click(
    await screen.findByRole('button', { name: 'Actions for Projects' }),
  );
  await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
  await user.click(screen.getByRole('button', { name: 'Delete', exact: true }));
  expect(
    await screen.findByText(enUS.settings.defaultAccess.deleteChanged),
  ).toBeVisible();
  expect(writes).toBe(0);
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
});

it('keeps one authorized create entry in the header for an empty list', async () => {
  await renderWithApp(tree(), {
    route: '/default-access',
    fetch: answerApi(({ path }) =>
      path === 'authorization/permissions'
        ? { data: { unrestricted: true, permissions: [] } }
        : path.endsWith('/options')
          ? { data: catalog }
          : { data: [] },
    ),
  });
  const label = enUS.settings.defaultAccess.new;
  const create = await screen.findByRole('button', { name: label });
  expect(create).toHaveAttribute('href', '/default-access?create=1');
  expect(screen.getAllByRole('button', { name: label })).toHaveLength(1);
  expect(screen.getByText(enUS.settings.defaultAccess.emptyHint)).toBeVisible();
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('keeps the search box when nothing matches and lists the rules again once cleared', async () => {
  await renderWithApp(tree(), {
    route: '/default-access?q=nothing-like-this',
    fetch: answerApi(({ path }) =>
      path === 'authorization/permissions'
        ? { data: { unrestricted: true, permissions: [] } }
        : path.endsWith('/options')
          ? { data: catalog }
          : { data: [existing] },
    ),
  });
  await screen.findByText('No matching results');
  const clear = screen.getByRole('button', { name: 'Clear filters' });
  expect(screen.getByRole('searchbox')).toHaveValue('nothing-like-this');
  expect(
    screen.queryByText(enUS.settings.defaultAccess.emptyTitle),
  ).not.toBeInTheDocument();
  await userEvent.click(clear);
  expect(await screen.findByRole('link', { name: 'Projects' })).toBeVisible();
  expect(screen.getByRole('searchbox')).toHaveValue('');
});

it('says why a first load failed, offers no create entry, and recovers on Retry', async () => {
  let failing = true;
  await renderWithApp(tree(), {
    route: '/default-access',
    fetch: answerApi(({ path }) =>
      path === 'authorization/permissions'
        ? { data: { unrestricted: true, permissions: [] } }
        : path.endsWith('/options')
          ? { data: catalog }
          : failing
            ? Response.json({ error: { message: 'Down' } }, { status: 503 })
            : { data: [existing] },
    ),
  });
  const retry = await screen.findByRole('button', { name: 'Retry' });
  expect(screen.getByRole('alert')).toHaveTextContent(enUS.settings.failed);
  expect(
    screen.queryByRole('button', { name: enUS.settings.defaultAccess.new }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByText(enUS.settings.defaultAccess.emptyTitle),
  ).not.toBeInTheDocument();
  failing = false;
  await userEvent.click(retry);
  expect(await screen.findByRole('link', { name: 'Projects' })).toBeVisible();
});

it('hides the create entry for a read-only empty list', async () => {
  await renderWithApp(tree(), {
    route: '/default-access',
    fetch: answerApi(({ path }) =>
      path === 'authorization/permissions'
        ? { data: { unrestricted: false, permissions: [] } }
        : path.endsWith('/options')
          ? { data: catalog }
          : { data: [] },
    ),
  });
  const label = enUS.settings.defaultAccess.new;
  expect(
    await screen.findByText(enUS.settings.defaultAccess.emptyTitle),
  ).toBeVisible();
  expect(screen.queryByRole('link', { name: label })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: label })).not.toBeInTheDocument();
});

it('disables New rule with a reason when every available resource is already configured', async () => {
  await renderWithApp(tree(), {
    route: '/default-access',
    fetch: answerApi(({ path }) =>
      path === 'authorization/permissions'
        ? { data: { unrestricted: true, permissions: [] } }
        : path.endsWith('/options')
          ? { data: catalog }
          : { data: [existing] },
    ),
  });
  expect(
    await screen.findByText(enUS.settings.defaultAccess.noResourcesShort),
  ).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'New default scope' }),
  ).toBeDisabled();
  expect(
    screen.queryByRole('link', { name: 'New default scope' }),
  ).not.toBeInTheDocument();
});
it('requires at least one specific record and saves its id with the other scopes intact', async () => {
  const user = userEvent.setup();
  let saved: unknown;
  await renderWithApp(tree(), {
    // Ejected pages render under their application's namespace.
    namespace: 'app',
    route: '/default-access/project-default/edit',
    fetch: answerApi((request) => {
      if (request.path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (request.path.endsWith('/options')) return { data: catalog };
      if (request.path.endsWith('/records/projects'))
        return { data: [{ id: 'p1', label: 'South campus' }] };
      if (request.method === 'PATCH') {
        saved = request.json;
        return { data: existing };
      }
      return { data: [existing] };
    }),
  });
  await user.click(
    await screen.findByRole('combobox', { name: 'Edit · Projects' }),
  );
  await user.click(
    await screen.findByRole('option', { name: enUS.settings.chooseRecords }),
  );
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText(enUS.settings.recordsRequired)).toBeVisible();
  expect(saved).toBeUndefined();
  await user.click(await screen.findByText('South campus'));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(saved).toEqual({
      actions: [
        existing.actions[0],
        {
          action: 'edit',
          scopeKey: 'projects',
          selection: { type: 'records', ids: ['p1'] },
        },
      ],
    }),
  );
});

it('maps a server scope validation error to the affected selector and focuses it while retaining the draft', async () => {
  const user = userEvent.setup();
  await renderWithApp(tree(), {
    route: '/default-access/project-default/edit',
    fetch: answerApi((request) =>
      request.path === 'authorization/permissions'
        ? { data: { unrestricted: true, permissions: [] } }
        : request.path.endsWith('/options')
          ? { data: catalog }
          : request.method === 'PATCH'
            ? Response.json(
                {
                  error: {
                    reason: 'INVALID_AUTHORIZATION_INPUT',
                    fieldViolations: [
                      {
                        field: 'actions.1.selection.key',
                        description: 'Private detail',
                      },
                    ],
                  },
                },
                { status: 400 },
              )
            : { data: [existing] },
    ),
  });
  await user.click(
    await screen.findByRole('combobox', { name: 'Edit · Projects' }),
  );
  await user.click(await screen.findByRole('option', { name: 'All records' }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(
    await screen.findByText(enUS.settings.defaultAccess.scopeInvalid),
  ).toBeVisible();
  const scope = screen.getByRole('combobox', { name: 'Edit · Projects' });
  expect(scope).toHaveAttribute('aria-invalid', 'true');
  await waitFor(() => expect(scope).toHaveFocus());
  expect(scope).toHaveTextContent('All records');
  expect(
    screen.getByText(/Default access for Projects includes all records/),
  ).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Reload rule' }),
  ).not.toBeInTheDocument();
  expect(screen.queryByText('Private detail')).not.toBeInTheDocument();
});

it('does not reset a title-filtered page while its metadata is still loading', async () => {
  let resolveCatalog!: (value: { data: AuthorizationOptionsResponse }) => void;
  const pending = new Promise<{ data: AuthorizationOptionsResponse }>(
    (resolve) => {
      resolveCatalog = resolve;
    },
  );
  const resources = Array.from({ length: 25 }, (_, i) => ({
    ...catalog.sections[0]!.subsections[0]!.resources[0]!,
    id: `resource-${i}`,
    title: `Projects ${i}`,
  }));
  const namedCatalog = {
    ...catalog,
    sections: [
      {
        ...catalog.sections[0]!,
        subsections: [{ ...catalog.sections[0]!.subsections[0]!, resources }],
      },
    ],
  };
  const rules = resources.map((resource, i) => ({
    ...existing,
    key: `rule-${i}`,
    resource: { type: 'composite', id: resource.id },
  }));
  function CurrentLocation() {
    const location = useLocation();
    return <output data-testid='metadata-location'>{location.search}</output>;
  }
  const calls = vi.fn(async ({ path }: { path: string }) =>
    path === 'authorization/permissions'
      ? { data: { unrestricted: true, permissions: [] } }
      : path.endsWith('/options')
        ? pending
        : { data: rules },
  );
  await renderWithApp(
    <>
      <Page />
      <CurrentLocation />
    </>,
    {
      route: '/default-access?q=Projects&page=2&pageSize=20',
      fetch: answerApi(calls),
    },
  );
  await waitFor(() =>
    expect(calls).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'authorization/defaultAccess' }),
    ),
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(screen.getByTestId('metadata-location')).toHaveTextContent('page=2');
  await act(async () => {
    resolveCatalog({ data: namedCatalog });
  });
  expect(await screen.findByText('Page 2 of 2')).toBeVisible();
  expect(screen.getByTestId('metadata-location')).toHaveTextContent('page=2');
});

it('replaces the saved editor history entry and keeps the list query when going back', async () => {
  const query = '?q=Projects&pageSize=20&sort=resource&order=desc';
  function History() {
    const location = useLocation();
    const navigate = useNavigate();
    return (
      <>
        <output data-testid='history-location'>
          {location.pathname}
          {location.search}
        </output>
        <button onClick={() => void navigate(-1)}>Back in history</button>
      </>
    );
  }
  let patches = 0;
  let rules = [existing];
  await renderWithApp(
    <>
      {tree()}
      <History />
    </>,
    {
      route: `/default-access${query}`,
      fetch: answerApi((request) => {
        if (request.path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        if (request.path.endsWith('/options')) return { data: catalog };
        if (request.method === 'PATCH') {
          patches += 1;
          expect(request.json).toEqual({ actions: [existing.actions[0]] });
          rules = [{ ...existing, actions: [existing.actions[0]!] }];
          return { data: rules[0] };
        }
        return { data: rules };
      }),
    },
  );
  await userEvent.click(await screen.findByRole('link', { name: 'Projects' }));
  await userEvent.click(
    await screen.findByRole('combobox', { name: 'Edit · Projects' }),
  );
  await userEvent.click(
    await screen.findByRole('option', {
      name: enUS.settings.defaultAccess.none,
    }),
  );
  const save = screen.getByRole('button', { name: enUS.settings.save });
  expect(save).toBeEnabled();
  await userEvent.click(save);
  await waitFor(() =>
    expect(screen.getByTestId('history-location').textContent).toBe(
      `/default-access${query}`,
    ),
  );
  expect(patches).toBe(1);
  await userEvent.click(
    screen.getByRole('button', { name: 'Back in history' }),
  );
  await waitFor(() =>
    expect(screen.getByTestId('history-location').textContent).toBe(
      `/default-access${query}`,
    ),
  );
  expect(
    screen.queryByRole('button', { name: enUS.settings.save }),
  ).not.toBeInTheDocument();
  expect(patches).toBe(1);
});

it.each(['transport', 'server'])(
  'verifies an uncertain %s delete without replaying the mutation',
  async (failure) => {
    let deleted = false;
    let writes = 0;
    await renderWithApp(tree(), {
      route: '/default-access',
      fetch: answerApi(({ path, method }) => {
        if (path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        if (path.endsWith('/options')) return { data: catalog };
        if (method === 'DELETE') {
          deleted = true;
          writes++;
          if (failure === 'transport') throw new TypeError('Response lost');
          return Response.json(
            {
              error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Response lost',
              },
            },
            { status: 500 },
          );
        }
        return { data: deleted ? [] : [existing] };
      }),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for Projects' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Delete' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Delete', exact: true }),
    );
    expect(
      await screen.findByText(enUS.settings.defaultAccess.emptyTitle),
    ).toBeVisible();
    expect(screen.getByRole('alertdialog')).toBeVisible();
    expect(screen.getByText(enUS.settings.failed)).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', { name: 'Cancel', exact: true }),
    );
    await waitFor(() =>
      expect(
        screen.getByText(enUS.settings.defaultAccess.emptyTitle),
      ).toBeVisible(),
    );
    expect(writes).toBe(1);
  },
);
