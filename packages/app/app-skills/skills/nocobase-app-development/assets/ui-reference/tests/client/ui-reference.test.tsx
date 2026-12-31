import { answerApi } from '@nocobase/app-testing/client';
import { apiClientToken } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import {
  ClientFileRepositoryManager,
  clientFileRepositoryManagerToken,
} from '@nocobase/app-plugin-file/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveAppClientContributions } from '@nocobase/app-client/plugins';
import { RouteTreeProvider } from '../../client/routing/route-context.js';
import applicationRoutes from '../../client/routes.js';
import { renderSettingsClient } from '../helpers/settings-client.js';
import UiReferenceListPage from '../../client/pages/ui-reference/list.js';
import UiReferenceDetailPage from '../../client/pages/ui-reference/detail-page.js';
import UiReferenceDetailDrawer from '../../client/pages/ui-reference/detail-drawer.js';
import UiReferenceFormDialog from '../../client/pages/ui-reference/form-dialog.js';
import UiReferenceSettingsPage from '../../client/pages/ui-reference/settings.js';
import UiReferencePrintPage from '../../client/pages/ui-reference/print-page.js';
import UiReferenceBatchDialog from '../../client/pages/ui-reference/batch-edit.js';
import UiReferenceWizardPage from '../../client/pages/ui-reference/wizard.js';
import UiReferenceBudgetPage from '../../client/pages/ui-reference/master-detail.js';
import UiReferenceDashboardPage from '../../client/pages/ui-reference/dashboard.js';
import UiReferenceQueuePage from '../../client/pages/ui-reference/queue-split.js';
import UiReferenceTaskDialog from '../../client/pages/ui-reference/relation-picker.js';
import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';
import systemEnUS from '../../client/locales/system/en-US.js';

const namespace = 'ui-reference-test';
const namespaces = {
  [namespace]: {
    'en-US': async () => ({ default: enUS }),
    'zh-CN': async () => ({ default: zhCN }),
  },
};
const copy = enUS.uiReference;
const id = '00000000-0000-4000-8000-000000000001';
const project = {
  id,
  name: 'Website redesign',
  status: 'active',
  owner: null,
  dueDate: '2027-01-15',
  amount: 1234567.5,
  description: 'Refresh the public site.',
};
const projects = Array.from({ length: 12 }, (_, index) => ({
  ...project,
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  name: index === 0 ? project.name : `Project ${index + 1}`,
}));

const routes = resolveAppClientContributions([
  { packageName: namespace, source: 'application', routes: applicationRoutes },
]).routes;

/**
 * The reads every page makes besides its own, answered first: the caller's permissions, the role and settings the
 * setup hints check, and a project's history and uploaded files. A test that needs other answers handles them itself.
 */
type Call = Parameters<Parameters<typeof answerApi>[0]>[0];
function api(
  handler: (call: Call) => unknown,
  {
    settings = {},
    history = [],
    files = [],
  }: { settings?: object; history?: unknown[]; files?: unknown[] } = {},
) {
  return answerApi((call) => {
    const { path, method } = call;
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options')
      return {
        data: {
          roleScopes: [
            {
              key: 'app',
              label: 'Roles',
              selection: 'multiple',
              options: [{ value: 'ui-reference-member', label: 'Member' }],
            },
          ],
        },
      };
    if (path === 'users')
      return { data: [], meta: { total: 1, page: 1, pageSize: 1 } };
    if (method === 'GET' && path === 'uiReferenceProjects/settings')
      return {
        data: {
          defaultStatus: 'planning',
          exportPrefix: 'project',
          defaultOwner: 'Alex Chen',
          ...settings,
        },
      };
    if (method === 'GET' && path.endsWith('/history')) return { data: history };
    if (method === 'GET' && path.endsWith('/files')) return { data: files };
    return handler(call) as never;
  });
}

function mount(
  ui: ReactElement,
  route: string,
  fetch: typeof globalThis.fetch,
  locale = 'en-US',
) {
  return renderSettingsClient(
    <Routes>
      <Route path='/ui-reference' element={<UiReferenceListPage />}>
        <Route path='new' element={<UiReferenceFormDialog />} />
        <Route path='edit/:id' element={<UiReferenceFormDialog />} />
        <Route path='batch' element={<UiReferenceBatchDialog />} />
        <Route path='wizard' element={<UiReferenceWizardPage />} />
        <Route path=':id/drawer' element={<UiReferenceDetailDrawer />} />
        <Route path='settings' element={<UiReferenceSettingsPage />} />
        <Route path=':id' element={<UiReferenceDetailPage />}>
          <Route path='edit' element={<UiReferenceFormDialog />} />
          <Route path='budget' element={<UiReferenceBudgetPage />} />
        </Route>
      </Route>
      <Route
        path='/ui-reference-overview'
        element={<UiReferenceDashboardPage />}
      >
        <Route path=':id' element={<UiReferenceDetailDrawer />} />
      </Route>
      <Route path='/ui-reference-tasks' element={<UiReferenceQueuePage />}>
        <Route path='new' element={<UiReferenceTaskDialog />} />
        <Route path=':taskId/edit' element={<UiReferenceTaskDialog />} />
      </Route>
      <Route
        path='/ui-reference/:id/print'
        element={
          // The application provides the route tree to a page without the shell, so BackButton can check its target.
          <RouteTreeProvider routes={routes}>{ui}</RouteTreeProvider>
        }
      />
    </Routes>,
    {
      route,
      namespace,
      namespaces,
      locale,
      fetch,
      services: (app) => {
        const client = app.container.resolve(apiClientToken);
        app.container.instance(
          authorizationClientToken,
          new AuthorizationClient(client),
        );
        app.container.instance(
          clientFileRepositoryManagerToken,
          new ClientFileRepositoryManager(client),
        );
      },
    },
  );
}

beforeEach(() => {
  // The status diagrams measure their container and edge labels; jsdom measures neither.
  Object.defineProperty(SVGElement.prototype, 'getBBox', {
    configurable: true,
    value: () => ({ x: 0, y: 0, width: 80, height: 20 }),
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('lists projects with field-name headers, "—" for empty values, right-aligned amounts and every row action in the menu', async () => {
  const user = userEvent.setup();
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference',
    api(({ path }) => {
      if (path === 'uiReferenceProjects')
        return { data: projects, meta: { total: projects.length } };
      if (path === `uiReferenceProjects/${id}`) return { data: project };
      throw new Error(`Unexpected request: ${path}`);
    }),
  );
  const table = await screen.findByRole('table');
  const headers = within(table)
    .getAllByRole('columnheader')
    .map((header) => header.textContent?.trim());
  // After the selection column, the status column is titled by its field, never by the filter's "All statuses".
  expect(headers.slice(1, 6)).toEqual([
    copy.name,
    copy.status,
    copy.owner,
    copy.dueDate,
    copy.amount,
  ]);
  const row = within(table).getByRole('row', { name: /Website redesign/u });
  expect(within(row).getByText('Active')).toBeVisible();
  expect(within(row).getByText('—')).toBeVisible();
  const amount = within(row).getByText('1,234,567.50');
  expect(amount.closest('.text-right')).not.toBeNull();
  // No action sits beside the menu; Quick view is the menu's first item.
  expect(
    within(row).queryByRole('button', { name: copy.quickView }),
  ).not.toBeInTheDocument();
  await user.click(
    within(row).getByRole('button', {
      name: copy.actionsFor.replace('{{name}}', project.name),
    }),
  );
  expect(
    await screen.findByRole('menuitem', { name: copy.quickView }),
  ).toHaveAttribute(
    'href',
    expect.stringContaining(`/ui-reference/${id}/drawer`),
  );
  // Edit opens the dialog alone over the list, declared under it, so closing it returns to the list.
  const edit = screen.getByRole('menuitem', { name: copy.editAction });
  expect(edit).toHaveAttribute(
    'href',
    expect.stringContaining(`/ui-reference/edit/${id}`),
  );
  await user.click(edit);
  const dialog = await screen.findByRole('dialog', { name: copy.edit });
  // The list stays mounted under the dialog, which hides it from assistive technology while it is open.
  expect(screen.getByRole('table', { hidden: true })).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: copy.cancel }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(screen.getByRole('table')).toBeInTheDocument();
  expect(screen.getByText('Page 1 of 2')).toBeVisible();
});

it('shows the list states through ListFeedback: empty, no results with Clear filters, and a failed read with Retry', async () => {
  const user = userEvent.setup();
  let fail = true;
  let deleted = false;
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference',
    api(({ query }) => {
      if (fail)
        return Response.json(
          { error: { status: 'INTERNAL', reason: 'DOWN', message: 'Down' } },
          { status: 500 },
        );
      const data = query?.q || deleted ? [] : projects.slice(0, 2);
      return { data, meta: { total: data.length } };
    }),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Unable to load data',
  );
  expect(
    screen.queryByRole('button', { name: copy.create }),
  ).not.toBeInTheDocument();
  fail = false;
  await user.click(
    screen.getByRole('button', { name: systemEnUS.listFeedback.retry }),
  );
  expect(await screen.findByRole('table')).toBeVisible();
  await user.type(
    screen.getByRole('searchbox', { name: copy.searchPlaceholder }),
    'zzz{Enter}',
  );
  expect(await screen.findByText('No matching results')).toBeVisible();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  deleted = true;
  await user.click(
    screen.getAllByRole('button', { name: systemEnUS.listFeedback.clear })[0]!,
  );
  // An empty dataset: the business line, nothing to search, and Create only in the header.
  expect(await screen.findByText(copy.empty)).toBeVisible();
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: copy.create })).toHaveLength(1);
});

it('keeps the table on a phone, with search and the Filters sheet on one row, header sort and row actions by tap', async () => {
  const user = userEvent.setup();
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  const sorts: unknown[] = [];
  const searches: unknown[] = [];
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference',
    api(({ query }) => {
      sorts.push(query?.sort);
      searches.push(query?.q);
      return { data: projects, meta: { total: projects.length } };
    }),
  );
  // No card list: the same table as on desktop, inside its own scrolling frame.
  const table = await screen.findByRole('table');
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  expect(table.closest('.overflow-x-auto')).not.toBeNull();
  const row = within(table).getByRole('row', { name: /Website redesign/u });
  expect(within(row).getByRole('link', { name: project.name })).toBeVisible();
  expect(within(row).getByText('Active')).toBeVisible();
  // Search and the Filters button share the toolbar row; without cards there is no separate Sort menu.
  const toolbar = screen
    .getByRole('searchbox', { name: copy.searchPlaceholder })
    .closest('[data-slot=data-table-toolbar]') as HTMLElement;
  expect(
    within(toolbar).queryByRole('button', { name: 'Sort' }),
  ).not.toBeInTheDocument();
  await user.click(within(toolbar).getByRole('button', { name: 'Filters' }));
  const sheet = await screen.findByRole('dialog', { name: 'Filters' });
  expect(
    within(sheet).getByRole('combobox', { name: copy.status }),
  ).toBeVisible();
  await user.keyboard('{Escape}');
  // The row's own actions stay in its "⋮" menu.
  await user.click(
    within(row).getByRole('button', {
      name: copy.actionsFor.replace('{{name}}', project.name),
    }),
  );
  expect(
    await screen.findByRole('menuitem', { name: copy.editAction }),
  ).toHaveAttribute(
    'href',
    expect.stringContaining(`/ui-reference/edit/${id}`),
  );
  await user.keyboard('{Escape}');
  // The column header sorts by tap and the sort reaches the endpoint.
  await user.click(within(table).getByRole('button', { name: copy.name }));
  await user.click(await screen.findByRole('menuitem', { name: 'Asc' }));
  await waitFor(() => expect(sorts).toContain('name'));
  // Typing in the phone's search box searches on the server, keeping the sort.
  await user.type(
    screen.getByRole('searchbox', { name: copy.searchPlaceholder }),
    'Website{Enter}',
  );
  await waitFor(() => expect(searches).toContain('Website'));
  expect(sorts.at(-1)).toBe('name');
});

it("shows a project's page in sections, its files, and an export's progress until the file joins them", async () => {
  const user = userEvent.setup();
  const exportId = '0f8b7c5e-6d1a-4c1e-9a55-2a3b4c5d6e7f';
  let exports: unknown[] = [];
  let files: unknown[] = [];
  const keys: (string | null)[] = [];
  const transport = api(({ path, method }) => {
    if (path.endsWith('/exports') && method === 'POST') {
      exports = [
        {
          id: exportId,
          status: 'running',
          processed: 3,
          total: 6,
          createdAt: '2026-12-08T00:00:00.000Z',
        },
      ];
      return { data: exports[0] };
    }
    if (path.endsWith('/exports')) {
      const answer = { data: exports };
      // The next read finds the job done and its file attached.
      if (exports.length) {
        exports = [
          { ...(exports[0] as object), status: 'completed', processed: 6 },
        ];
        files = [
          {
            id: exportId,
            name: 'project-00000000.csv',
            size: 428,
            createdAt: '',
          },
        ];
      }
      return answer;
    }
    if (path.endsWith('/attachments')) return { data: files };
    if (path === 'uiReferenceProjects')
      return { data: [project], meta: { total: 1 } };
    return { data: project };
  });
  await mount(<UiReferencePrintPage />, `/ui-reference/${id}`, ((
    request: Request,
  ) => {
    if (request.method === 'POST')
      keys.push(request.headers.get('Idempotency-Key'));
    return transport(request);
  }) as typeof fetch);
  expect(
    await screen.findByRole('heading', { name: project.name }),
  ).toBeVisible();
  expect(screen.getByText(copy.overview)).toBeVisible();
  // Two-column label–value fields with "—" for the empty owner.
  const owner = screen
    .getByText(copy.owner, { selector: 'dt' })
    .closest('div')!;
  expect(within(owner).getByText('—')).toBeVisible();
  expect(screen.getByText('1,234,567.50')).toBeVisible();
  expect(await screen.findByText(copy.noFiles)).toBeVisible();
  await user.click(screen.getByRole('button', { name: copy.exportAction }));
  expect(
    await screen.findByRole('progressbar', { name: copy.exportLabel }),
  ).toHaveAttribute('aria-valuenow', '50');
  expect(keys).toHaveLength(1);
  const file = await screen.findByRole(
    'link',
    { name: 'project-00000000.csv' },
    { timeout: 3000 },
  );
  expect(file).toHaveAttribute(
    'href',
    expect.stringContaining(
      `/api/uiReferenceProjects/${id}/attachments/${exportId}/file`,
    ),
  );
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
});

it('opens the drawer with the few fields and a link to the page', async () => {
  await mount(
    <UiReferencePrintPage />,
    `/ui-reference/${id}/drawer`,
    api(({ path }) =>
      path === 'uiReferenceProjects'
        ? { data: [project], meta: { total: 1 } }
        : { data: project },
    ),
  );
  const drawer = await screen.findByRole('dialog', { name: project.name });
  expect(within(drawer).getByText('Active')).toBeVisible();
  expect(within(drawer).getByText('Jan 15, 2027')).toBeVisible();
  expect(
    within(drawer).getByRole('button', { name: copy.openPage }),
  ).toHaveAttribute('href', expect.stringContaining(`/ui-reference/${id}`));
});

it('validates fields in the reader language and sends the typed values when creating', async () => {
  const user = userEvent.setup();
  const writes: unknown[] = [];
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference/new',
    api(({ path, method, json }) => {
      if (method === 'POST') {
        writes.push(json);
        return { data: { ...project, ...(json as object), id } };
      }
      if (path === 'uiReferenceProjects/settings')
        return { data: { defaultStatus: 'active', exportPrefix: 'project' } };
      return { data: [], meta: { total: 0 } };
    }),
    'zh-CN',
  );
  const zh = zhCN.uiReference;
  await screen.findByRole('textbox', { name: zh.name });
  const dialog = screen.getByRole('dialog', { name: zh.create });
  // The status is not a form field: the status flow changes it, and a new project starts at the settings' default.
  expect(
    within(dialog).queryByRole('combobox', { name: zh.status }),
  ).not.toBeInTheDocument();
  expect(within(dialog).getByText(zh.uploads)).toBeVisible();
  await user.type(
    within(dialog).getByRole('textbox', { name: zh.amount }),
    '1.234',
  );
  await user.click(
    within(dialog).getByRole('button', { name: zh.createAction }),
  );
  expect(await within(dialog).findByText(zh.required)).toBeVisible();
  expect(within(dialog).getByText(zh.amountInvalid)).toBeVisible();
  expect(writes).toHaveLength(0);
  await user.type(
    within(dialog).getByRole('textbox', { name: zh.name }),
    '新项目',
  );
  await user.clear(within(dialog).getByRole('textbox', { name: zh.amount }));
  await user.type(
    within(dialog).getByRole('textbox', { name: zh.amount }),
    '1200.5',
  );
  await user.click(
    within(dialog).getByRole('button', { name: zh.createAction }),
  );
  await waitFor(() => expect(writes).toHaveLength(1));
  expect(writes[0]).toEqual({
    name: '新项目',
    owner: null,
    dueDate: null,
    amount: 1200.5,
    description: null,
    fileIds: [],
  });
});

it('saves each settings card on its own, sending only its own field', async () => {
  const user = userEvent.setup();
  const writes: unknown[] = [];
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference/settings',
    api(({ path, method, json }) => {
      if (method === 'PATCH') writes.push(json);
      if (path === 'uiReferenceProjects')
        return { data: [], meta: { total: 0 } };
      return {
        data: {
          defaultStatus: 'planning',
          exportPrefix: 'project',
          ...(json as object),
        },
      };
    }),
  );
  await user.click(
    await screen.findByRole('combobox', { name: copy.defaultStatus }),
  );
  await user.click(
    await screen.findByRole('option', { name: copy.statusActive }),
  );
  // A new project can only start in an initial status.
  expect(
    screen.queryByRole('option', { name: copy.statusDone }),
  ).not.toBeInTheDocument();
  const defaults = screen
    .getByText(copy.defaultsCard)
    .closest('[data-slot=card]') as HTMLElement;
  await user.click(within(defaults).getByRole('button', { name: copy.save }));
  await waitFor(() =>
    expect(writes).toEqual([
      { defaultStatus: 'active', defaultOwner: 'Alex Chen' },
    ]),
  );
  // The status flow Card draws every allowed change.
  expect(screen.getByText(copy.statusFlowCard)).toBeVisible();
  const exportsCard = screen
    .getByText(copy.exportsCard)
    .closest('[data-slot=card]') as HTMLElement;
  const prefix = within(exportsCard).getByRole('textbox', {
    name: copy.exportPrefix,
  });
  await user.clear(prefix);
  await user.type(prefix, 'Bad Prefix');
  await user.click(
    within(exportsCard).getByRole('button', { name: copy.save }),
  );
  expect(
    await within(exportsCard).findByText(copy.exportPrefixInvalid),
  ).toBeVisible();
  expect(writes).toHaveLength(1);
});

it('leads back from the standalone print page to the record with BackButton', async () => {
  await mount(
    <UiReferencePrintPage />,
    `/ui-reference/${id}/print`,
    api(() => ({ data: project })),
  );
  expect(
    await screen.findByRole('heading', { name: project.name }),
  ).toBeVisible();
  expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
    'href',
    `/ui-reference/${id}`,
  );
  expect(screen.getByRole('button', { name: copy.print })).toBeVisible();
});

it('edits the selected rows together: the count and Edit selected appear with a selection, one request changes them', async () => {
  const user = userEvent.setup();
  const writes: unknown[] = [];
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference',
    api(({ path, method, json, query }) => {
      if (method === 'POST' && path === 'uiReferenceProjects/batch') {
        writes.push(json);
        return { data: { updated: 1, missing: [projects[1]!.id] } };
      }
      // The dialog reads the selected projects by the ids in its URL.
      const ids = String(query?.ids ?? '');
      const data = ids
        ? projects.filter((row) => ids.split(',').includes(row.id))
        : projects;
      return { data, meta: { total: data.length } };
    }),
  );
  const table = await screen.findByRole('table');
  expect(
    screen.queryByRole('button', { name: copy.batchAction }),
  ).not.toBeInTheDocument();
  await user.click(
    within(table).getByRole('checkbox', {
      name: copy.selectRow.replace('{{name}}', project.name),
    }),
  );
  await user.click(
    within(table).getByRole('checkbox', {
      name: copy.selectRow.replace('{{name}}', 'Project 2'),
    }),
  );
  expect(screen.getByText('Selected: 2')).toBeVisible();
  await user.click(screen.getByRole('button', { name: copy.batchAction }));
  const dialog = await screen.findByRole('dialog', { name: copy.batchTitle });
  expect(
    within(dialog).getByText(/Website redesign, Project 2/u),
  ).toBeVisible();
  await user.type(
    within(dialog).getByRole('textbox', { name: copy.batchNewOwner }),
    'Sam Patel',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Apply to 2' }));
  await waitFor(() =>
    expect(writes).toEqual([
      { ids: [id, projects[1]!.id], values: { owner: 'Sam Patel' } },
    ]),
  );
  // One project was removed meanwhile: the toast says so, and the list starts over with nothing selected.
  expect(
    await screen.findByText('Projects that no longer exist: 1.'),
  ).toBeVisible();
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: copy.batchAction }),
    ).not.toBeInTheDocument(),
  );
});

it('walks the wizard a step at a time, saves a draft, and creates the project from the review', async () => {
  const user = userEvent.setup();
  const drafts: unknown[] = [];
  const created: unknown[] = [];
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference/wizard',
    api(({ path, method, json }) => {
      if (path === 'uiReferenceProjects/drafts/current' && method === 'PUT') {
        drafts.push(json);
        return {
          data: { ...(json as object), updatedAt: '2026-12-08T00:00:00.000Z' },
        };
      }
      if (path === 'uiReferenceProjects/drafts/current') return { data: null };
      if (path === 'uiReferenceProjects/drafts/current/complete') {
        created.push(json);
        return { data: { ...project, ...(json as object) } };
      }
      if (path === 'uiReferenceProjects')
        return { data: [], meta: { total: 0 } };
      return { data: project };
    }),
  );
  expect(await screen.findByText('Step 1 of 4')).toBeInTheDocument();
  // Next checks the current step only.
  await user.click(screen.getByRole('button', { name: copy.next }));
  expect(await screen.findByText(copy.required)).toBeVisible();
  await user.type(screen.getByRole('textbox', { name: copy.name }), 'Pilot');
  await user.click(screen.getByRole('button', { name: copy.next }));
  const amount = await screen.findByRole('textbox', { name: copy.amount });
  await user.type(amount, '250');
  await user.click(screen.getByRole('button', { name: copy.saveDraft }));
  await waitFor(() =>
    expect(drafts).toEqual([
      {
        step: 1,
        values: {
          name: 'Pilot',
          owner: '',
          status: 'planning',
          dueDate: '',
          amount: '250',
          description: '',
        },
      },
    ]),
  );
  await user.click(screen.getByRole('button', { name: copy.next }));
  await user.click(await screen.findByRole('button', { name: copy.next }));
  // The review shows every answer, with "—" for what was left empty.
  expect(await screen.findByText('Pilot')).toBeVisible();
  expect(screen.getByText('250.00')).toBeVisible();
  await user.click(screen.getByRole('button', { name: copy.createAction }));
  await waitFor(() =>
    expect(created).toEqual([
      {
        name: 'Pilot',
        status: 'planning',
        owner: null,
        dueDate: null,
        amount: 250,
        description: null,
      },
    ]),
  );
});

it('restores a saved draft at its step and offers to start over', async () => {
  const user = userEvent.setup();
  let deleted = false;
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference/wizard',
    api(({ path, method }) => {
      if (
        path === 'uiReferenceProjects/drafts/current' &&
        method === 'DELETE'
      ) {
        deleted = true;
        return { data: null };
      }
      if (path === 'uiReferenceProjects/drafts/current')
        return {
          data: {
            step: 2,
            values: { name: 'Saved earlier', status: 'active' },
            updatedAt: '2026-12-07T09:00:00.000Z',
          },
        };
      return { data: [], meta: { total: 0 } };
    }),
  );
  expect(await screen.findByText('Step 3 of 4')).toBeInTheDocument();
  expect(screen.getByText(/Continuing the draft you saved on/u)).toBeVisible();
  await user.click(screen.getByRole('button', { name: copy.startOver }));
  await waitFor(() => expect(deleted).toBe(true));
  expect(await screen.findByText('Step 1 of 4')).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: copy.name })).toHaveValue('');
});

it('edits budget lines with live line totals and a total, and saves them all at once', async () => {
  const user = userEvent.setup();
  const writes: unknown[] = [];
  await mount(
    <UiReferencePrintPage />,
    `/ui-reference/${id}/budget`,
    api(({ path, method, json }) => {
      if (path.endsWith('/budget') && method === 'PUT') {
        writes.push(json);
        return { data: { project, lines: [], total: 0 } };
      }
      // The project page stays mounted under the budget page it opened.
      if (path.endsWith('/attachments') || path.endsWith('/exports'))
        return { data: [] };
      if (path.endsWith('/budget'))
        return {
          data: {
            project,
            lines: [
              { id: 'a', item: 'Licences', quantity: 2, unitPrice: 100.5 },
              { id: 'b', item: 'Training', quantity: 1, unitPrice: 300 },
            ],
            total: 501,
          },
        };
      if (path === 'uiReferenceProjects')
        return { data: [project], meta: { total: 1 } };
      return { data: project };
    }),
  );
  const total = (await screen.findByText(copy.budgetTotal)).parentElement!;
  expect(total).toHaveTextContent('501.00');
  expect(screen.getByText('201.00')).toBeVisible();
  await user.click(screen.getByRole('button', { name: copy.addLine }));
  // A line that is not a valid number yet makes the total "—" until it is fixed.
  expect(total).toHaveTextContent('—');
  await user.type(
    screen.getByRole('textbox', { name: 'Item, line 3' }),
    'Travel',
  );
  await user.type(
    screen.getByRole('textbox', { name: 'Unit price, line 3' }),
    '49.5',
  );
  expect(total).toHaveTextContent('550.50');
  await user.click(screen.getByRole('button', { name: 'Remove line 2' }));
  expect(total).toHaveTextContent('250.50');
  await user.click(screen.getByRole('button', { name: copy.save }));
  await waitFor(() =>
    expect(writes).toEqual([
      {
        lines: [
          { item: 'Licences', quantity: 2, unitPrice: 100.5 },
          { item: 'Travel', quantity: 1, unitPrice: 49.5 },
        ],
      },
    ]),
  );
});

const task = {
  id: '00000000-0000-4000-a000-000000000001',
  projectId: id,
  projectName: project.name,
  title: 'Collect requirements',
  status: 'open',
  relatedProjects: [],
  assigneeId: null,
  assignee: null,
  dueDate: '2026-12-20',
  notes: 'Talk to every team.',
  updatedAt: '2026-12-01T08:30:00.000Z',
};

it('works the queue: picking a task shows it beside the queue, and its next step moves it on', async () => {
  const user = userEvent.setup();
  const moves: unknown[] = [];
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference-tasks',
    api(({ path, method, json }) => {
      if (method === 'POST' && path.endsWith('/status')) {
        moves.push(json);
        return { data: { ...task, ...(json as object) } };
      }
      if (path === 'uiReferenceTasks')
        return { data: [task], meta: { total: 1 } };
      return { data: task };
    }),
  );
  expect(await screen.findByText(copy.noTaskSelected)).toBeVisible();
  await user.click(await screen.findByRole('link', { name: task.title }));
  const detail = (await screen.findByText(task.notes)).closest(
    '[data-slot=card]',
  ) as HTMLElement;
  expect(
    within(detail).getByRole('link', { name: project.name }),
  ).toHaveAttribute('href', `/ui-reference/${id}`);
  // One primary next step (Start) and an outline one (Mark blocked).
  await user.click(
    within(detail).getByRole('button', { name: copy.startTask }),
  );
  await waitFor(() => expect(moves).toEqual([{ status: 'inProgress' }]));
  expect(
    await within(detail).findByRole('button', { name: copy.completeTask }),
  ).toBeVisible();
});

it('picks the task’s project, other projects as chips and an assignee by searching the server, and sends their ids', async () => {
  const user = userEvent.setup();
  const searches: (string | undefined)[] = [];
  const writes: unknown[] = [];
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference-tasks/new',
    api(({ path, method, json, query }) => {
      if (method === 'POST') {
        writes.push(json);
        return { data: { ...task, ...(json as object) } };
      }
      // Nobody holds the assignee role yet.
      if (path === 'uiReferenceTasks/assignees') return { data: [] };
      if (path === 'uiReferenceProjects') {
        // The pickers ask for selectable projects only; the server leaves cancelled ones out.
        expect(query?.selectable).toBe('true');
        const q = typeof query?.q === 'string' ? query.q : undefined;
        searches.push(q);
        const matches = q
          ? projects.filter((item) => item.name.includes(q))
          : projects;
        return { data: matches, meta: { total: matches.length } };
      }
      if (path === 'uiReferenceTasks') return { data: [], meta: { total: 0 } };
      return { data: task };
    }),
  );
  const dialog = await screen.findByRole('dialog', { name: copy.createTask });
  await user.click(
    within(dialog).getByRole('button', { name: copy.createAction }),
  );
  expect(await within(dialog).findByText(copy.projectRequired)).toBeVisible();
  await user.type(
    within(dialog).getByRole('textbox', { name: copy.taskTitle }),
    'Plan',
  );
  await user.type(
    within(dialog).getByRole('combobox', { name: copy.project }),
    'Website',
  );
  // The server searches once typing pauses; its matches are the options.
  await waitFor(() => expect(searches).toContain('Website'));
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
  await user.click(screen.getByRole('option', { name: project.name }));
  // Several projects in one control: each chosen one becomes a chip; the task's own project is not offered.
  await user.type(
    within(dialog).getByRole('combobox', { name: copy.relatedProjects }),
    'Project 2',
  );
  await waitFor(() => expect(searches).toContain('Project 2'));
  await user.click(await screen.findByRole('option', { name: 'Project 2' }));
  expect(
    within(dialog)
      .getByRole('combobox', { name: copy.relatedProjects })
      .closest('[data-slot=combobox-chips]'),
  ).toHaveTextContent('Project 2');
  // An empty picker says why: nobody holds the role yet.
  await user.click(
    within(dialog).getByRole('combobox', { name: copy.assignee }),
  );
  expect(await screen.findByText(copy.assigneeNoMatches)).toBeVisible();
  await user.keyboard('{Escape}');
  await user.click(
    within(dialog).getByRole('button', { name: copy.createAction }),
  );
  await waitFor(() =>
    expect(writes).toEqual([
      {
        title: 'Plan',
        projectId: id,
        relatedProjectIds: [projects[1]!.id],
        status: 'open',
        assigneeId: null,
        dueDate: null,
        notes: null,
      },
    ]),
  );
});

it('shows the overview: metrics, a chart per status, and the projects due next with Overdue', async () => {
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference-overview',
    api(() => ({
      data: {
        projects: [
          { status: 'planning', count: 2, amount: 1000 },
          { status: 'active', count: 3, amount: 2500.5 },
        ],
        tasks: [{ status: 'blocked', count: 4 }],
        dueNext: [{ ...project, dueDate: '2020-01-01' }],
      },
    })),
  );
  const metric = (label: string) =>
    screen.getByText(label).closest('[data-slot=card]') as HTMLElement;
  expect(await screen.findByText(copy.metricProjects)).toBeVisible();
  expect(metric(copy.metricProjects)).toHaveTextContent('5');
  expect(metric(copy.metricActive)).toHaveTextContent('3');
  expect(metric(copy.metricBlockedTasks)).toHaveTextContent('4');
  expect(metric(copy.metricBudget)).toHaveTextContent('3,500.50');
  expect(screen.getByText(copy.projectsByStatus)).toBeVisible();
  expect(screen.getByText(copy.tasksByStatus)).toBeVisible();
  const due = metric(copy.dueNext);
  // The name opens the drawer over this page.
  expect(within(due).getByRole('link', { name: project.name })).toHaveAttribute(
    'href',
    `/ui-reference-overview/${id}`,
  );
  expect(within(due).getByText(copy.overdue)).toBeVisible();
  expect(
    within(due).getByRole('button', { name: copy.viewAll }),
  ).toHaveAttribute('href', '/ui-reference?sort=dueDate&order=asc');
});

it('moves a project along its status flow from the detail page: only the next steps, a confirmation, then the history', async () => {
  const user = userEvent.setup();
  const moves: unknown[] = [];
  let current = { ...project, status: 'active' };
  const history = [
    {
      id: 'h2',
      fromStatus: 'planning',
      toStatus: 'active',
      transition: 'start',
      actorName: 'Alex Chen',
      createdAt: '2026-12-02T09:00:00.000Z',
    },
    {
      id: 'h1',
      fromStatus: null,
      toStatus: 'planning',
      transition: 'create',
      actorName: 'Alex Chen',
      createdAt: '2026-12-01T09:00:00.000Z',
    },
  ];
  await mount(
    <UiReferencePrintPage />,
    `/ui-reference/${id}`,
    api(
      ({ path, method, json }) => {
        if (path.endsWith('/transitions')) {
          moves.push(json);
          current = { ...current, status: 'done' };
          return { data: current };
        }
        if (path.endsWith('/attachments') || path.endsWith('/exports'))
          return { data: [] };
        if (path === 'uiReferenceProjects')
          return { data: [current], meta: { total: 1 } };
        if (method === 'GET') return { data: current };
        throw new Error(`Unexpected request: ${path}`);
      },
      {
        history,
        files: [
          {
            id: 'f1',
            filename: 'site-plan.pdf',
            ext: 'pdf',
            mimeType: 'application/pdf',
            size: 2048,
            contentUrl: '/uploads/ui-reference/f1.pdf',
          },
        ],
      },
    ),
  );
  const status = (
    await screen.findByRole('button', { name: copy.transition_complete })
  ).closest('[data-slot=card]') as HTMLElement;
  // An active project offers Complete and Cancel project, and nothing it cannot do.
  expect(within(status).getByText(copy.statusCard)).toBeVisible();
  expect(
    within(status).getByRole('button', { name: copy.transition_cancel }),
  ).toBeVisible();
  expect(
    within(status).queryByRole('button', { name: copy.transition_start }),
  ).not.toBeInTheDocument();
  // The history lists each change with who made it.
  expect(await within(status).findAllByText(/Alex Chen/u)).toHaveLength(2);
  // Completing asks first; Cancel in the question changes nothing.
  await user.click(
    within(status).getByRole('button', { name: copy.transition_complete }),
  );
  const question = await screen.findByRole('alertdialog');
  expect(question).toHaveTextContent(`Complete “${project.name}”?`);
  await user.click(
    within(question).getByRole('button', { name: copy.transition_complete }),
  );
  await waitFor(() => expect(moves).toEqual([{ transition: 'complete' }]));
  // Done: the next step is Reopen.
  expect(
    await within(status).findByRole('button', { name: copy.transition_reopen }),
  ).toBeVisible();
  // The uploaded files show with the template's file list.
  expect(await screen.findByText('site-plan.pdf')).toBeVisible();
});

it('points to the settings from the list while a setting new projects need is missing', async () => {
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference',
    api(() => ({ data: projects, meta: { total: projects.length } }), {
      settings: { defaultOwner: null },
    }),
  );
  expect(await screen.findByText(copy.setupOwnerHint)).toBeVisible();
  expect(
    screen.getByRole('button', { name: copy.openSettings }),
  ).toHaveAttribute('href', expect.stringContaining('/ui-reference/settings'));
});

// Every page pattern on a phone: the same business actions by tap, and its state in the URL so a reload, a shared link
// and the browser's back and forward bring it back (M3.2).
describe('on a phone', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });

  it('selects projects in the table, and the batch dialog keeps them in its URL', async () => {
    const user = userEvent.setup();
    const answer = api(({ query }) => {
      const ids = String(query?.ids ?? '');
      const data = ids
        ? projects.filter((row) => ids.split(',').includes(row.id))
        : projects;
      return { data, meta: { total: data.length } };
    });
    const view = await mount(<UiReferencePrintPage />, '/ui-reference', answer);
    const table = await screen.findByRole('table');
    const rows = within(table).getAllByRole('row').slice(1);
    await user.click(within(rows[0]!).getByRole('checkbox'));
    await user.click(within(rows[1]!).getByRole('checkbox'));
    expect(
      screen.getByRole('button', { name: copy.batchAction }),
    ).toHaveAttribute(
      'href',
      `/ui-reference/batch?ids=${encodeURIComponent(`${id},${projects[1]!.id}`)}`,
    );
    view.unmount();
    // Opening that URL directly, as a reload does, edits the same two projects.
    await mount(
      <UiReferencePrintPage />,
      `/ui-reference/batch?ids=${id},${projects[1]!.id}`,
      answer,
    );
    // The dialog shows Loading while it reads the projects, then the form.
    expect(
      await screen.findByRole('button', { name: 'Apply to 2' }),
    ).toBeVisible();
    expect(screen.getByText(/Website redesign, Project 2/u)).toBeVisible();
  });

  it('walks the wizard forward and back with its buttons', async () => {
    const user = userEvent.setup();
    await mount(
      <UiReferencePrintPage />,
      '/ui-reference/wizard',
      api(({ path }) =>
        path === 'uiReferenceProjects/drafts/current'
          ? { data: null }
          : { data: [], meta: { total: 0 } },
      ),
    );
    expect(await screen.findByText('Step 1 of 4')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: copy.name }), 'Pilot');
    await user.click(screen.getByRole('button', { name: copy.next }));
    expect(await screen.findByText('Step 2 of 4')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: copy.back }));
    expect(await screen.findByText('Step 1 of 4')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: copy.name })).toHaveValue(
      'Pilot',
    );
  });

  it('edits budget lines stacked one per line, each with its own labels', async () => {
    const user = userEvent.setup();
    await mount(
      <UiReferencePrintPage />,
      `/ui-reference/${id}/budget`,
      api(({ path }) => {
        if (path.endsWith('/attachments') || path.endsWith('/exports'))
          return { data: [] };
        if (path.endsWith('/budget'))
          return {
            data: {
              project,
              lines: [
                { id: 'a', item: 'Licences', quantity: 2, unitPrice: 100.5 },
              ],
              total: 201,
            },
          };
        if (path === 'uiReferenceProjects')
          return { data: [project], meta: { total: 1 } };
        return { data: project };
      }),
    );
    expect(
      await screen.findByRole('textbox', { name: 'Item, line 1' }),
    ).toHaveValue('Licences');
    await user.click(screen.getByRole('button', { name: copy.addLine }));
    expect(screen.getByRole('textbox', { name: 'Item, line 2' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Remove line 2' })).toBeVisible();
  });

  it('opens a task from its row by link, keeps it in the URL, and returns to the queue', async () => {
    const user = userEvent.setup();
    await mount(
      <UiReferencePrintPage />,
      `/ui-reference-tasks?task=${task.id}`,
      api(({ path }) =>
        path === 'uiReferenceTasks'
          ? { data: [task], meta: { total: 1 } }
          : { data: task },
      ),
    );
    // A shared link opens the task straight away, with the way back to the queue.
    expect(await screen.findByText(task.notes)).toBeVisible();
    await user.click(screen.getByRole('button', { name: copy.backToQueue }));
    expect(await screen.findByText(copy.noTaskSelected)).toBeVisible();
    const table = await screen.findByRole('table');
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(
      within(table).getByRole('link', { name: task.title }),
    ).toHaveAttribute('href', expect.stringContaining(`task=${task.id}`));
  });

  it('picks a project in the task dialog from a searchable list', async () => {
    const user = userEvent.setup();
    await mount(
      <UiReferencePrintPage />,
      '/ui-reference-tasks/new',
      api(({ path, query }) => {
        if (path === 'uiReferenceTasks/assignees') return { data: [] };
        if (path === 'uiReferenceProjects') {
          const q = typeof query?.q === 'string' ? query.q : '';
          const matches = projects.filter((item) => item.name.includes(q));
          return { data: matches, meta: { total: matches.length } };
        }
        return { data: [], meta: { total: 0 } };
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: copy.createTask });
    await user.click(
      within(dialog).getByRole('combobox', { name: copy.project }),
    );
    await user.click(await screen.findByRole('option', { name: project.name }));
    expect(
      within(dialog).getByRole('combobox', { name: copy.project }),
    ).toHaveValue(project.name);
  });

  it('shows the projects due next as cards whose names open the drawer', async () => {
    await mount(
      <UiReferencePrintPage />,
      '/ui-reference-overview',
      api(() => ({
        data: {
          projects: [{ status: 'active', count: 1, amount: 100 }],
          tasks: [],
          dueNext: [project],
        },
      })),
    );
    const card = (await screen.findAllByRole('listitem'))[0]!;
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(
      within(card).getByRole('link', { name: project.name }),
    ).toHaveAttribute('href', `/ui-reference-overview/${id}`);
  });

  it('offers the status actions in the drawer and reopens a file preview from its URL', async () => {
    const view = await mount(
      <UiReferencePrintPage />,
      `/ui-reference/${id}/drawer?file=f1`,
      api(
        ({ path }) =>
          path === 'uiReferenceProjects'
            ? { data: [project], meta: { total: 1 } }
            : { data: project },
        {
          files: [
            {
              id: 'f1',
              filename: 'site-photo.png',
              ext: 'png',
              mimeType: 'image/png',
              size: 2048,
              contentUrl: '/uploads/ui-reference/f1.png',
            },
          ],
        },
      ),
    );
    const drawer = await screen.findByRole('dialog', { name: project.name });
    expect(
      await within(drawer).findByRole('button', {
        name: copy.transition_complete,
      }),
    ).toBeVisible();
    // The preview the link names is open over the drawer.
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('dialog')
          .some((dialog) => dialog.textContent?.includes('site-photo.png')),
      ).toBe(true),
    );
    // The status diagram observes its size: unmount it while the test's ResizeObserver stand-in is still in place.
    view.unmount();
  });
  it('reopens a status question from its URL, and changes nothing until it is confirmed', async () => {
    const user = userEvent.setup();
    const moves: unknown[] = [];
    const view = await mount(
      <UiReferencePrintPage />,
      `/ui-reference/${id}/drawer?confirm=complete`,
      api(({ path, json }) => {
        if (path.endsWith('/transitions')) {
          moves.push(json);
          return { data: { ...project, status: 'done' } };
        }
        if (path === 'uiReferenceProjects')
          return { data: [project], meta: { total: 1 } };
        return { data: project };
      }),
    );
    // A shared link or a reload brings the question back, and only the question.
    const question = await screen.findByRole('alertdialog');
    expect(question).toHaveTextContent(`Complete “${project.name}”?`);
    expect(moves).toEqual([]);
    // Cancel closes it without a change; asking again and confirming moves the project.
    await user.click(
      within(question).getByRole('button', { name: copy.cancel }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(moves).toEqual([]);
    await user.click(
      await screen.findByRole('button', { name: copy.transition_complete }),
    );
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: copy.transition_complete,
      }),
    );
    await waitFor(() => expect(moves).toEqual([{ transition: 'complete' }]));
    // The status diagram observes its size: unmount it while the test's ResizeObserver stand-in is still in place.
    view.unmount();
  });
});
