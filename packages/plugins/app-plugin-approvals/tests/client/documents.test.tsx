// Documents management and handing over by person (ui.md 5.11, 5.15–5.16, roadmap M4.5): the documents table and its
// tabs, the unassigned list, an administrator assigning and transferring on a document's page, and the handover.
import {
  apiClientToken,
  PageBreadcrumbProvider,
  realtimeClientToken,
  usePageBreadcrumbLevels,
} from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import {
  ApprovalSlotContext,
  useApprovalSlots,
} from '../../client/extensions/slots.js';
import ApprovalDocumentsPage from '../../client/pages/admin/documents.js';
import ApprovalAdminHomePage from '../../client/pages/admin/home.js';
import ApprovalDocumentPage from '../../client/pages/center/document.js';
import approvalFlows from '../../client/plugin.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import { withoutRetries } from '../helpers/without-retries.js';
import { BOB, document, summary, task } from './center-fixtures.js';

const DOCUMENTS_PATH = '/settings/approvals/items';

/** The trail the page declares, as a layout's header shows it. */
function Breadcrumb(): ReactElement {
  const levels = usePageBreadcrumbLevels() ?? [];
  return (
    <nav aria-label='Breadcrumb'>
      {levels.map((level) => level.label).join(' / ')}
    </nav>
  );
}

function Pages(): ReactElement {
  return (
    <PageBreadcrumbProvider>
      <Breadcrumb />
      <Routes>
        <Route path={DOCUMENTS_PATH} element={<ApprovalDocumentsPage />} />
        <Route
          path={`${DOCUMENTS_PATH}/:id`}
          element={<ApprovalDocumentPage />}
        />
        <Route path='/approvals/:id' element={<ApprovalDocumentPage />} />
      </Routes>
    </PageBreadcrumbProvider>
  );
}

const grants = (documents: string[], flows: string[] = ['view']) => ({
  data: {
    unrestricted: false,
    permissions: [
      {
        resource: { type: 'resource', id: 'approvalFlows.flows' },
        actions: flows,
      },
      {
        resource: { type: 'resource', id: 'approvalFlows.documents' },
        actions: documents,
      },
    ],
  },
});

async function open(
  route: string,
  handler: (call: ApiCall) => unknown,
  element: ReactElement = <Pages />,
) {
  return renderWithApp(element, {
    route,
    namespace: PACKAGE_NAME,
    plugins: [approvalFlows()],
    fetch: answerApi(handler),
    services: (app) => {
      app.container.singleton(
        authorizationClientToken,
        (resolver) => new AuthorizationClient(resolver.resolve(apiClientToken)),
      );
      const realtime = app.container.resolve(realtimeClientToken);
      vi.spyOn(realtime, 'watch').mockImplementation(() => ({
        state: 'subscribed',
        error: undefined,
        retry: () => {},
        close: () => {},
      }));
    },
  });
}

const flowList = {
  data: [{ key: 'trip', name: 'Business trip' }],
};

const COUNTS = { running: 3, returned: 1, finished: 5, all: 8 };

describe('approval management entry', () => {
  function Entry(): ReactElement {
    const location = useLocation();
    return (
      <>
        <output aria-label='Location'>{location.pathname}</output>
        <Routes>
          <Route path='/settings/approvals' element={<ApprovalAdminHomePage />}>
            <Route path='flows' element={<p>Flows tab</p>} />
            <Route path='items' element={<p>Items tab</p>} />
          </Route>
        </Routes>
      </>
    );
  }

  it.each([
    [
      'opens the flows tab for whoever may view flows',
      ['view'],
      ['view'],
      '/settings/approvals/flows',
    ],
    [
      'opens the items tab for whoever may only view items',
      ['view'],
      [],
      '/settings/approvals/items',
    ],
  ])('%s', async (_name, documents, flows, target) => {
    await renderWithApp(<Entry />, {
      route: '/settings/approvals',
      namespace: PACKAGE_NAME,
      plugins: [approvalFlows()],
      fetch: answerApi((call) =>
        call.path === 'authorization/permissions'
          ? grants(documents, flows)
          : Response.json({}, { status: 404 }),
      ),
      services: (app) => {
        app.container.singleton(
          authorizationClientToken,
          (resolver) =>
            new AuthorizationClient(resolver.resolve(apiClientToken)),
        );
      },
    });
    await waitFor(() =>
      expect(
        screen.getByRole('status', { name: 'Location' }),
      ).toHaveTextContent(target),
    );
  });
});

describe('documents management', () => {
  it('lists documents in progress with their tab counts, people, waiting and version (ui.md 5.15)', async () => {
    const calls: ApiCall[] = [];
    await open(DOCUMENTS_PATH, (call) => {
      calls.push(call);
      if (call.path === 'authorization/permissions')
        return grants(['view', 'manage']);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 0, ccUnread: 0, unassigned: 0 } };
      if (call.path === 'approvalFlows') return flowList;
      if (call.path === 'approvalFlows/tasks') return { data: [], meta: {} };
      if (call.path === 'approvalFlows/documents')
        return {
          data: [
            summary({
              assignees: [BOB],
              lastActionAt: '2026-11-28T03:00:00.000Z',
              waitingSince: '2026-11-28T03:00:00.000Z',
              unassigned: false,
            }),
          ],
          meta: { total: 1, page: 1, pageSize: 20, counts: COUNTS },
        };
      return Response.json({}, { status: 404 });
    });
    expect(
      await screen.findByRole('link', { name: 'Trip to Berlin' }),
    ).toHaveAttribute('href', '/settings/approvals/items/7');
    // Cut short in its column, the title reads in full on hover.
    expect(
      screen.getByRole('link', { name: 'Trip to Berlin' }),
    ).toHaveAttribute('title', 'Trip to Berlin');
    const row = screen.getByText('Trip to Berlin').closest('tr')!;
    expect(within(row).getByText('Bob')).toBeInTheDocument();
    expect(within(row).getByText('V2')).toBeInTheDocument();
    expect(within(row).getByText('Manager')).toBeInTheDocument();
    expect(screen.getByText(/^1 approval, open a row/)).toBeInTheDocument();
    // In flight, the longest waiting comes first.
    expect(
      calls.find((call) => call.path === 'approvalFlows/documents')?.query,
    ).toMatchObject({ status: 'running,returned', sort: 'waiting', page: '1' });
    expect(
      within(screen.getByRole('tab', { name: /In progress/ })).getByText('3'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('tab', { name: /Finished/ })).getByText('5'),
    ).toBeInTheDocument();
    // Nothing is stuck, so there is nothing to point at, and no tab of its own.
    expect(
      screen.queryByRole('region', { name: 'Needs attention' }),
    ).toBeNull();
    expect(screen.queryByRole('tab', { name: /Needs an assignee/ })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /Finished/ }));
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/documents').at(-1)
          ?.query,
      ).toMatchObject({
        status: 'approved,rejected,withdrawn,terminated',
        sort: 'ended',
      }),
    );
    expect(
      await screen.findByRole('columnheader', { name: 'Ended' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Waiting' })).toBeNull();
  });

  it('shows a queue whose list an extension reads itself, without asking for tasks', async () => {
    const calls: ApiCall[] = [];
    const Queue = (): ReactElement => {
      const base = useApprovalSlots();
      return (
        <ApprovalSlotContext.Provider
          value={{
            ...base,
            adminQueues: [
              {
                box: 'orders',
                label: 'Order issues',
                badge: (count) => `${count} order issues`,
                list: ({ approvalKey, open: openDocument }) => (
                  <button type='button' onClick={() => openDocument('7')}>
                    Order issues of {approvalKey || 'all'}
                  </button>
                ),
              },
            ],
          }}
        >
          <Pages />
        </ApprovalSlotContext.Provider>
      );
    };
    await open(
      DOCUMENTS_PATH,
      (call) => {
        calls.push(call);
        if (call.path === 'authorization/permissions')
          return grants(['view', 'manage']);
        if (call.path === 'approvalFlows/tasks/counts')
          return { data: { pending: 0, ccUnread: 0, orders: 2 } };
        if (call.path === 'approvalFlows') return flowList;
        if (call.path === 'approvalFlows/documents')
          return {
            data: [],
            meta: { total: 0, page: 1, pageSize: 20, counts: COUNTS },
          };
        if (call.path === 'approvalFlows/documents/7')
          return { data: document() };
        return Response.json({}, { status: 404 });
      },
      <Queue />,
    );
    fireEvent.click(await screen.findByRole('tab', { name: /Order issues/ }));
    const entry = await screen.findByRole('button', {
      name: 'Order issues of all',
    });
    expect(calls.map((call) => call.path)).not.toContain('approvalFlows/tasks');
    fireEvent.click(entry);
    await waitFor(() =>
      expect(calls.map((call) => call.path)).toContain(
        'approvalFlows/documents/7',
      ),
    );
  });

  it('names the version on each card on a phone', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      await open(DOCUMENTS_PATH, (call) => {
        if (call.path === 'authorization/permissions') return grants(['view']);
        if (call.path === 'approvalFlows') return flowList;
        if (call.path === 'approvalFlows/documents')
          return {
            data: [summary()],
            meta: { total: 1, page: 1, pageSize: 20, counts: COUNTS },
          };
        return Response.json({}, { status: 404 });
      });
      const card = await screen.findByRole('button', {
        name: /Trip to Berlin/,
      });
      expect(within(card).getByText('V2')).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('lists approvals for whoever may view approvals but not flows, without the filters that read flows', async () => {
    const calls: ApiCall[] = [];
    await open(`${DOCUMENTS_PATH}?approval=trip`, (call) => {
      calls.push(call);
      if (call.path === 'authorization/permissions')
        return grants(['view'], []);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 0, ccUnread: 0, unassigned: 0 } };
      if (call.path === 'approvalFlows/documents')
        return {
          data: [summary()],
          meta: { total: 1, page: 1, pageSize: 20, counts: COUNTS },
        };
      return Response.json({}, { status: 403 });
    });
    expect(
      await screen.findByRole('link', { name: 'Trip to Berlin' }),
    ).toHaveAttribute('href', '/settings/approvals/items/7');
    expect(screen.queryByRole('combobox', { name: 'Approval' })).toBeNull();
    expect(screen.queryByRole('combobox', { name: 'Version' })).toBeNull();
    expect(
      calls.filter(
        (call) =>
          call.path === 'approvalFlows' ||
          call.path.startsWith('approvalFlows/trip'),
      ),
    ).toEqual([]);
  });

  it('offers to widen or clear a search that finds nothing', async () => {
    const calls: ApiCall[] = [];
    await open(`${DOCUMENTS_PATH}?q=projector`, (call) => {
      calls.push(call);
      if (call.path === 'authorization/permissions') return grants(['view']);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 0, ccUnread: 0 } };
      if (call.path === 'approvalFlows') return flowList;
      if (call.path === 'approvalFlows/documents')
        return {
          data: [],
          meta: { total: 0, page: 1, pageSize: 20, counts: COUNTS },
        };
      return Response.json({}, { status: 404 });
    });
    expect(await screen.findByText('No approvals match')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }));
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/documents').at(-1)
          ?.query,
      ).toMatchObject({ q: 'projector', sort: 'submitted' }),
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Clear filters' }),
    );
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/documents').at(-1)
          ?.query,
      ).not.toHaveProperty('q'),
    );
  });

  it('keeps a failed first read apart from an empty tab, and the tabs with both', async () => {
    let fail = true;
    let data: unknown[] = [];
    const { container } = await open(
      DOCUMENTS_PATH,
      (call) => {
        if (call.path === 'authorization/permissions') return grants(['view']);
        if (call.path === 'approvalFlows/tasks/counts')
          return { data: { pending: 0, ccUnread: 0 } };
        if (call.path === 'approvalFlows') return flowList;
        if (call.path === 'approvalFlows/documents')
          return fail
            ? Response.json({}, { status: 503 })
            : {
                data,
                meta: {
                  total: data.length,
                  page: 1,
                  pageSize: 20,
                  counts: COUNTS,
                },
              };
        return Response.json({}, { status: 404 });
      },
      withoutRetries(<Pages />),
    );
    const placeholder = () =>
      container.ownerDocument.querySelector<HTMLElement>(
        '[data-slot="list-placeholder"]',
      );
    await waitFor(() =>
      expect(placeholder()).toHaveAttribute('data-state', 'error'),
    );
    expect(placeholder()).toHaveTextContent('The list could not be loaded');
    expect(screen.queryByText('No approvals in progress')).toBeNull();
    fail = false;
    fireEvent.click(
      within(placeholder()!).getByRole('button', { name: 'Retry' }),
    );
    expect(
      await screen.findByText('No approvals in progress'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
    expect(screen.getByRole('tab', { name: /^All/ })).toBeInTheDocument();
    // A refresh that fails later keeps the rows it cannot replace.
    data = [summary()];
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await screen.findByRole('link', { name: 'Trip to Berlin' });
    fail = true;
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The list could not be loaded',
    );
    expect(screen.getByRole('link', { name: 'Trip to Berlin' })).toBeVisible();
  });
});
describe('an administrator on a document', () => {
  it.each([
    ['its title', { title: 'Trip to Berlin' }, 'Trip to Berlin'],
    ['its approval without one', { title: '' }, 'Business trip'],
  ])('names the document by %s under the module', async (_by, data, name) => {
    await open(`${DOCUMENTS_PATH}/7`, (call) => {
      if (call.path === 'approvalFlows/documents/7')
        return { data: document(data) };
      if (call.path.endsWith('/events')) return { data: [], meta: {} };
      return Response.json({}, { status: 404 });
    });
    const trail = screen.getByLabelText('Breadcrumb');
    await waitFor(() =>
      expect(trail).toHaveTextContent(new RegExp(`^Approvals / ${name}$`, 'u')),
    );
  });

  it('keeps a generic name for a document that cannot be read', async () => {
    await open(`${DOCUMENTS_PATH}/7`, () => Response.json({}, { status: 404 }));
    expect(screen.getByLabelText('Breadcrumb')).toHaveTextContent(
      /^Approvals \/ Approval$/u,
    );
  });

  it('leaves the way back to the breadcrumb, under System settings and on its own page, and puts Copy link inside More actions', async () => {
    const serve = (call: ApiCall) => {
      if (call.path === 'approvalFlows/documents/7')
        return { data: document({ myTasks: [] }) };
      if (call.path.endsWith('/events')) return { data: [], meta: {} };
      return Response.json({}, { status: 404 });
    };
    const settings = await open(`${DOCUMENTS_PATH}/7`, serve);
    await screen.findByRole('heading', { name: 'Trip to Berlin' });
    expect(screen.queryByRole('link', { name: 'Back to list' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copy link' })).toBeNull();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    try {
      fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
      fireEvent.click(
        await screen.findByRole('menuitem', { name: 'Copy link' }),
      );
      expect(await screen.findByText('Link copied')).toBeInTheDocument();
    } finally {
      Reflect.deleteProperty(navigator, 'clipboard');
    }
    // The approval's own address, which also works for people without System settings.
    expect(writeText.mock.calls).toEqual([
      [new URL('/approvals/7', window.location.href).href],
    ]);
    settings.unmount();

    await open('/approvals/7', serve);
    await screen.findByRole('heading', { name: 'Trip to Berlin' });
    expect(screen.queryByRole('link', { name: 'Back to list' })).toBeNull();
    expect(screen.getByLabelText('Breadcrumb')).toHaveTextContent(
      /^Approvals \/ Trip to Berlin$/u,
    );
    expect(screen.queryByRole('button', { name: 'Copy link' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    expect(
      await screen.findByRole('menuitem', { name: 'Copy link' }),
    ).toBeInTheDocument();
  });

  it('terminates a document with a reason and offers no transfer for someone else without an extension', async () => {
    const calls: ApiCall[] = [];
    const bobs = task({ id: '701', assignee: BOB, allowed: [] });
    await open('/approvals/7', (call) => {
      calls.push(call);
      if (call.path === 'approvalFlows/documents/7')
        return {
          data: document({
            myTasks: [],
            actions: { ...document().actions, terminate: true, manage: true },
            run: {
              ...document().run!,
              nodes: [
                {
                  key: 'manager',
                  name: 'Manager',
                  type: 'approve',
                  status: 'active',
                  tasks: [bobs],
                },
              ],
            },
          }),
        };
      if (call.path.endsWith('/events')) return { data: [], meta: {} };
      if (call.path === 'approvalFlows/documents/7/terminate')
        return { data: document({ status: 'terminated' }) };
      return Response.json({}, { status: 404 });
    });
    // Terminate is never shown directly: it waits behind the header's More actions.
    await screen.findByText('#7');
    expect(screen.queryByRole('button', { name: 'Terminate' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Terminate' }));
    expect(screen.queryByRole('button', { name: /Transfer/ })).toBeNull();
    const dialog = await screen.findByRole('dialog');
    const confirm = within(dialog).getByRole('button', {
      name: 'Confirm: Terminate',
    });
    // The reason is required: the applicant reads it.
    fireEvent.click(confirm);
    expect(calls.some((call) => call.path.endsWith('/terminate'))).toBe(false);
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'Duplicate request' },
    });
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(
        calls.find(
          (call) => call.path === 'approvalFlows/documents/7/terminate',
        )?.json,
      ).toMatchObject({ reason: 'Duplicate request' }),
    );
  });
});
