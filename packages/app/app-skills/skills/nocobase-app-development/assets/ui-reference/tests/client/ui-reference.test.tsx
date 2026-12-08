import { answerApi } from '@nocobase/app-testing/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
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
    { route, namespace, namespaces, locale, fetch },
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('lists projects with field-name headers, "—" for empty values, right-aligned amounts and every row action in the menu', async () => {
  const user = userEvent.setup();
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference',
    answerApi(({ path }) => {
      if (path === 'uiReferenceProjects')
        return { data: projects, meta: { total: projects.length } };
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
  expect(screen.getByText('Page 1 of 2')).toBeVisible();
});

it('shows the list states through ListFeedback: empty, no results with Clear filters, and a failed read with Retry', async () => {
  const user = userEvent.setup();
  let fail = true;
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference',
    answerApi(({ query }) => {
      if (fail)
        return Response.json(
          { error: { status: 'INTERNAL', reason: 'DOWN', message: 'Down' } },
          { status: 500 },
        );
      const data = query?.q ? [] : [];
      return { data, meta: { total: 0 } };
    }),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    systemEnUS.listFeedback.failed,
  );
  expect(
    screen.queryByRole('button', { name: copy.create }),
  ).not.toBeInTheDocument();
  fail = false;
  await user.click(
    screen.getByRole('button', { name: systemEnUS.listFeedback.retry }),
  );
  // An empty dataset: the business line, and Create only in the header.
  expect(await screen.findByText(copy.empty)).toBeVisible();
  expect(screen.getAllByRole('button', { name: copy.create })).toHaveLength(1);
  await user.type(
    screen.getByRole('searchbox', { name: copy.searchPlaceholder }),
    'zzz{Enter}',
  );
  expect(
    await screen.findByText(systemEnUS.listFeedback.noResults),
  ).toBeVisible();
  await user.click(
    screen.getAllByRole('button', { name: systemEnUS.listFeedback.clear })[0]!,
  );
  expect(await screen.findByText(copy.empty)).toBeVisible();
});

it('shows phone cards with the status and key fields, and search, filter and sort on one row', async () => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference',
    answerApi(() => ({ data: projects, meta: { total: projects.length } })),
  );
  const card = (await screen.findAllByRole('listitem'))[0]!;
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(within(card).getByRole('link', { name: project.name })).toBeVisible();
  expect(within(card).getByText('Active')).toBeVisible();
  expect(within(card).getByText(copy.owner)).toBeVisible();
  expect(within(card).getByText('—')).toBeVisible();
  const toolbar = screen
    .getByRole('searchbox', { name: copy.searchPlaceholder })
    .closest('[data-slot=data-table-toolbar]') as HTMLElement;
  expect(
    within(toolbar).getByRole('button', { name: 'Filters' }),
  ).toBeVisible();
  expect(within(toolbar).getByRole('button', { name: 'Sort' })).toBeVisible();
});

it("shows a project's page in sections, its files, and an export's progress until the file joins them", async () => {
  const user = userEvent.setup();
  const exportId = '0f8b7c5e-6d1a-4c1e-9a55-2a3b4c5d6e7f';
  let exports: unknown[] = [];
  let files: unknown[] = [];
  const keys: (string | null)[] = [];
  const transport = answerApi(({ path, method }) => {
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
    answerApi(({ path }) =>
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
    answerApi(({ path, method, json }) => {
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
  // The dialog shows Loading while the settings are read, then the form.
  await screen.findByRole('textbox', { name: zh.name });
  const dialog = screen.getByRole('dialog', { name: zh.create });
  // A new project starts at the settings' default status.
  expect(
    await within(dialog).findByRole('combobox', { name: zh.status }),
  ).toHaveTextContent(zh.statusActive);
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
    status: 'active',
    owner: null,
    dueDate: null,
    amount: 1200.5,
    description: null,
  });
});

it('saves each settings card on its own, sending only its own field', async () => {
  const user = userEvent.setup();
  const writes: unknown[] = [];
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference/settings',
    answerApi(({ path, method, json }) => {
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
    await screen.findByRole('option', { name: copy.statusDone }),
  );
  const defaults = screen
    .getByText(copy.defaultsCard)
    .closest('[data-slot=card]') as HTMLElement;
  await user.click(within(defaults).getByRole('button', { name: copy.save }));
  await waitFor(() => expect(writes).toEqual([{ defaultStatus: 'done' }]));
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
    answerApi(() => ({ data: project })),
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
    answerApi(({ path, method, json }) => {
      if (method === 'POST' && path === 'uiReferenceProjects/batch') {
        writes.push(json);
        return { data: { updated: 1, missing: [projects[1]!.id] } };
      }
      return { data: projects, meta: { total: projects.length } };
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
  await user.click(
    within(dialog).getByRole('combobox', { name: copy.batchNewStatus }),
  );
  await user.click(
    await screen.findByRole('option', { name: copy.statusDone }),
  );
  await user.click(within(dialog).getByRole('button', { name: 'Apply to 2' }));
  await waitFor(() =>
    expect(writes).toEqual([
      { ids: [id, projects[1]!.id], values: { status: 'done' } },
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
    answerApi(({ path, method, json }) => {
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
    answerApi(({ path, method }) => {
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
    answerApi(({ path, method, json }) => {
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
    answerApi(({ path, method, json }) => {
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

it('picks the task’s project by searching the server, and sends its id', async () => {
  const user = userEvent.setup();
  const searches: (string | undefined)[] = [];
  const writes: unknown[] = [];
  await mount(
    <UiReferencePrintPage />,
    '/ui-reference-tasks/new',
    answerApi(({ path, method, json, query }) => {
      if (method === 'POST') {
        writes.push(json);
        return { data: { ...task, ...(json as object) } };
      }
      if (path === 'uiReferenceProjects') {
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
  await user.click(
    within(dialog).getByRole('button', { name: copy.createAction }),
  );
  await waitFor(() =>
    expect(writes).toEqual([
      {
        title: 'Plan',
        projectId: id,
        status: 'open',
        assignee: null,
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
    answerApi(() => ({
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
