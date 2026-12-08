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
        <Route path=':id/drawer' element={<UiReferenceDetailDrawer />} />
        <Route path='settings' element={<UiReferenceSettingsPage />} />
        <Route path=':id' element={<UiReferenceDetailPage />}>
          <Route path='edit' element={<UiReferenceFormDialog />} />
        </Route>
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

it('lists projects with field-name headers, "—" for empty values, right-aligned amounts and one exposed action', async () => {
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
  // The status column is titled by its field, never by the filter's "All statuses".
  expect(headers.slice(0, 5)).toEqual([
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
  // Quick view is the one exposed action; Edit and Print stay in the menu.
  expect(
    within(row).getByRole('button', { name: copy.quickView }),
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
