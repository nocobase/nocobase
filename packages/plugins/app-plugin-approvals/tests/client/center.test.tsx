import {
  NavigationSelectionProvider,
  PageBreadcrumbProvider,
  realtimeClientToken,
  RouteSidebarContext,
  useNavigationSelectionValue,
  usePageBreadcrumbLevels,
} from '@nocobase/app-client';
import {
  AuthenticationProvider,
  RequiredAuthentication,
  authenticationClientToken,
  type AuthClient,
} from '@nocobase/app-plugin-authentication/client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Link } from 'lucide-react';
import { useEffect, type ReactElement } from 'react';
import {
  Link as RouterLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import {
  ApprovalSlotContext,
  ApprovalTaskBoxView,
  registerApprovalActionButton,
  useApprovalSlots,
  type ApprovalClientSlots,
  type ApprovalTaskBoxViewProps,
  type DocumentDetailActionProps,
} from '../../client/index.js';
import ApprovalCenterSidebar from '../../client/components/center-sidebar.js';
import { PathPreview } from '../../client/components/path-preview.js';
import { ActionDialog } from '../../client/components/action-dialog.js';
import { DropdownMenuItem } from '../../client/components/ui/dropdown-menu.js';
import ApprovalDocumentPage from '../../client/pages/center/document.js';
import ApprovalStartPage from '../../client/pages/center/start.js';
import ApprovalStartFormPage from '../../client/pages/center/start-form.js';
import ApprovalTasksPage from '../../client/pages/center/tasks.js';
import { COUNTS_QUERY_KEY } from '../../client/hooks/use-task-counts.js';
import { CENTER_BOXES, CENTER_ROUTE_ID } from '../../client/paths.js';
import {
  DOCUMENT_QUERY_KEY,
  TASKS_QUERY_KEY,
} from '../../client/pages/center/shared.js';
import approvalFlows from '../../client/plugin.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import type { ApprovalDocument } from '../../shared/views.js';
import { BOB, document, summary, task } from './center-fixtures.js';

/** Batch handling is hidden; its own test brings the way in back, so the mode still works when it is offered again. */
const batchEntry = vi.hoisted(() => ({ offered: false }));
vi.mock('../../client/pages/center/batch-entry.js', async (original) => ({
  ...(await original<object>()),
  get OFFERS_BATCH() {
    return batchEntry.offered;
  },
}));

const CAROL = { id: '13', nickname: 'Carol' };

/** Where the router is, and the browser's back button. */
function History(): ReactElement {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output aria-label='Location'>
        {location.pathname + location.search}
      </output>
      <button type='button' onClick={() => void navigate(-1)}>
        Go back
      </button>
      <button type='button' onClick={() => void navigate('/approvals/pending')}>
        Go to tasks
      </button>
      <button
        type='button'
        onClick={() =>
          void navigate('/approvals/8', {
            state: { from: '/approvals/pending', taskId: '602' },
          })
        }
      >
        Open legal task
      </button>
    </>
  );
}

/** Opens a page with the state a list's link gives it, which a starting URL cannot carry. */
function Go({ to, state }: { to: string; state: unknown }): null {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate(to, { state, replace: true });
  }, [navigate, to, state]);
  return null;
}

/**
 * The menu entry the page selects and its breadcrumb, as the shell reads them: the nearest level that links is the
 * back arrow on a phone, which replaces the entry, and a link in the trail on a wider screen.
 */
function Shell(): ReactElement {
  const selection = useNavigationSelectionValue();
  const levels = usePageBreadcrumbLevels();
  const parent = levels?.slice(0, -1).findLast((level) => level.to);
  return (
    <>
      <output aria-label='Selection'>{selection ?? ''}</output>
      <output aria-label='Breadcrumb'>
        {(levels ?? []).map((level) => level.label).join(' / ')}
      </output>
      {parent ? (
        <>
          <RouterLink replace to={parent.to!}>
            Header arrow
          </RouterLink>
          <RouterLink to={parent.to!}>Header: {parent.label}</RouterLink>
        </>
      ) : null}
    </>
  );
}

function Pages({
  onQueryClient,
  start,
}: {
  readonly onQueryClient?: ((client: QueryClient) => void) | undefined;
  readonly start?: { readonly to: string; readonly state: unknown };
}): ReactElement {
  const client = useQueryClient();
  useEffect(() => onQueryClient?.(client), [client, onQueryClient]);
  return (
    <Routes>
      {CENTER_BOXES.map((box) => (
        <Route
          key={box}
          path={`/approvals/${box}`}
          element={
            <>
              <ApprovalTasksPage />
              <History />
            </>
          }
        />
      ))}
      <Route path='/approvals/new' element={<ApprovalStartPage />} />
      <Route path='/approvals/new/:key' element={<ApprovalStartFormPage />} />
      <Route
        path='/approvals/:id'
        element={
          <>
            <ApprovalDocumentPage />
            <History />
          </>
        }
      />
      {start ? (
        <Route path='/go' element={<Go to={start.to} state={start.state} />} />
      ) : null}
    </Routes>
  );
}

/** Who the pages see signed in. */
const viewer = '1';

/** Renders `ui` as the application does, once `viewer` is known to be signed in. */
function renderSignedIn(
  ui: ReactElement,
  options: NonNullable<Parameters<typeof renderWithApp>[1]>,
): ReturnType<typeof renderWithApp> {
  return renderWithApp(
    <AuthenticationProvider>
      <RequiredAuthentication>{ui}</RequiredAuthentication>
    </AuthenticationProvider>,
    {
      ...options,
      services: (app) => {
        options.services?.(app);
        app.container.instance(authenticationClientToken, {
          getSession: () =>
            Promise.resolve({
              data: {
                user: { id: viewer },
                session: { id: `session-${viewer}` },
              },
              error: null,
            }),
        } as unknown as AuthClient);
      },
    },
  );
}

/** The pages with what an extension contributes. */
function WithSlots({
  slots,
  children,
}: {
  slots: Partial<ApprovalClientSlots>;
  children: ReactElement;
}): ReactElement {
  return (
    <ApprovalSlotContext.Provider value={{ ...useApprovalSlots(), ...slots }}>
      {children}
    </ApprovalSlotContext.Provider>
  );
}

async function open(
  route: string,
  handler: (call: ApiCall) => unknown,
  onQueryClient?: (client: QueryClient) => void,
  start?: { readonly to: string; readonly state: unknown },
  slots?: Partial<ApprovalClientSlots>,
) {
  const pages = slots ? (
    <WithSlots slots={slots}>
      <Pages onQueryClient={onQueryClient} start={start} />
    </WithSlots>
  ) : (
    <Pages onQueryClient={onQueryClient} start={start} />
  );
  return renderSignedIn(
    start ? (
      <PageBreadcrumbProvider>
        <NavigationSelectionProvider>
          {pages}
          <Shell />
        </NavigationSelectionProvider>
      </PageBreadcrumbProvider>
    ) : (
      pages
    ),
    {
      route: start ? '/go' : route,
      namespace: PACKAGE_NAME,
      // The texts the Users plugin's trace takes from its own namespace.
      namespaces: {
        '@nocobase/app-plugin-users': {
          'en-US': async () => ({
            default: {
              userScopes: {
                trace: {
                  separator: ', ',
                  noted: '{{step}} ({{note}})',
                  nobody: 'nobody',
                },
              },
            },
          }),
        },
      },
      plugins: [approvalFlows()],
      fetch: answerApi(handler),
      services: (app) => {
        const realtime = app.container.resolve(realtimeClientToken);
        inbox.clear();
        vi.spyOn(realtime, 'watch').mockImplementation((_topic, options) => {
          const listener = options.onEvent as InboxListener;
          inbox.add(listener);
          return {
            state: 'subscribed',
            error: undefined,
            retry: () => {},
            close: () => inbox.delete(listener),
          };
        });
      },
    },
  );
}

type InboxListener = (event: { readonly payload: unknown }) => void;
/** Who listens for the viewer's in-app notifications on the page. */
const inbox = new Set<InboxListener>();

/** The viewer's inbox changes, as every listener of the page hears it. */
const notify = (change = 'created') =>
  act(async () => {
    for (const listener of [...inbox])
      listener({ payload: { kind: 'inbox.changed', change } });
  });

const error = (
  status: number,
  reason: string,
  extra: Record<string, unknown> = {},
) =>
  Response.json(
    { error: { code: status, reason, message: reason, ...extra } },
    { status },
  );

/** Where an extension's list (`ApprovalTaskBoxView`) opens a document from. */
const EXTENSION_SOURCE = {
  from: '/approvals/delegations?tab=tasks',
  box: 'delegated',
  routeId: '@example/extension:delegated',
  boxLabel: 'Delegated tasks',
};

const NO_DOCUMENTS = { data: [], meta: { page: 1, pageSize: 20, total: 0 } };
const GROUPS = {
  pending: [
    { approvalKey: 'trip', name: 'Business trip', icon: 'plane', count: 2 },
    { approvalKey: 'leave', name: 'Leave', icon: 'tree-palm', count: 1 },
  ],
  done: [],
  cc: [{ approvalKey: 'trip', name: 'Business trip', icon: 'plane', count: 1 }],
  mine: [
    { approvalKey: 'trip', name: 'Business trip', icon: 'plane', count: 0 },
  ],
};

describe('the todo center', () => {
  it("names the step of a container's task, so two tasks of one document differ", async () => {
    const item = (id: string, nodeName: string, containerKey?: string) => ({
      task: task({ id, nodeName }),
      ...(containerKey ? { containerKey } : {}),
      document: summary(),
      ui: null,
    });
    await open('/approvals/pending', (call) => {
      if (call.path === 'approvalFlows/tasks')
        return {
          data: [
            item('601', 'Finance', 'review'),
            item('602', 'Legal', 'review'),
            item('603', 'Manager'),
          ],
          meta: {},
        };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      return { data: {}, meta: {} };
    });
    await screen.findAllByText('Trip to Berlin');
    const row = (id: string) =>
      globalThis.document.querySelector(
        `[data-row="${id}"] [data-slot="approval-row-summary"]`,
      )!;
    expect(row('601')).toHaveTextContent(/^Step: Finance/);
    expect(row('602')).toHaveTextContent(/^Step: Legal/);
    expect(row('603')).not.toHaveTextContent('Manager');
  });

  it('filters a box by approval from its toolbar and searches it by title or number (ui.todo.list)', async () => {
    const calls: ApiCall[] = [];
    await open('/approvals/pending', (call) => {
      calls.push(call);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 3, ccUnread: 1 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/tasks')
        return {
          data: [{ task: task(), document: summary(), ui: null }],
          meta: {},
        };
      if (call.path === 'approvalFlows/documents') return NO_DOCUMENTS;
      return Response.json({}, { status: 404 });
    });
    expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
    expect(
      screen.getByText('Applicant: Alice · Amount: 1200'),
    ).toBeInTheDocument();
    const location = screen.getByRole('status', { name: 'Location' });

    // The list's search goes to the server and stays out of the URL.
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search by title or number' }),
      { target: { value: 'Berlin' } },
    );
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/tasks').at(-1)
          ?.query,
      ).toMatchObject({ box: 'pending', q: 'Berlin' }),
    );
    expect(location).toHaveTextContent(/^\/approvals\/pending$/);

    // The approval filter lists the box's approvals with what waits in each, and searches their names.
    fireEvent.click(
      screen.getByRole('button', { name: 'Approval: All approvals' }),
    );
    const options = await screen.findByRole('listbox', { name: 'Approval' });
    expect(
      within(options).getByRole('option', { name: /Business trip/ }),
    ).toHaveTextContent('2');
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Filter approvals' }),
      {
        target: { value: 'lea' },
      },
    );
    expect(
      within(options).queryByRole('option', { name: /Business trip/ }),
    ).toBeNull();
    // "All approvals" stays first while searching.
    expect(within(options).getAllByRole('option')[0]).toHaveTextContent(
      'All approvals',
    );
    fireEvent.click(within(options).getByRole('option', { name: /Leave/ }));

    // An approval narrows the list, keeps the search and is a new entry in the history.
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/tasks').at(-1)
          ?.query,
      ).toMatchObject({ box: 'pending', q: 'Berlin', approvalKey: 'leave' }),
    );
    expect(location).toHaveTextContent(
      /^\/approvals\/pending\?approval=leave$/,
    );
    expect(
      screen.getByRole('button', { name: 'Approval: Leave' }),
    ).toHaveTextContent('1');
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    await waitFor(() =>
      expect(location).toHaveTextContent(/^\/approvals\/pending$/),
    );

    // A search that matches no approval still offers "All approvals", which clears the filter.
    fireEvent.click(
      screen.getByRole('button', { name: 'Approval: All approvals' }),
    );
    fireEvent.click(
      within(await screen.findByRole('listbox')).getByRole('option', {
        name: /Leave/,
      }),
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Approval: Leave' }),
    );
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Filter approvals' }),
      { target: { value: 'nothing like it' } },
    );
    const unmatched = await screen.findByRole('listbox', { name: 'Approval' });
    expect(within(unmatched).getAllByRole('option')).toHaveLength(1);
    fireEvent.click(
      within(unmatched).getByRole('option', { name: 'All approvals' }),
    );
    await waitFor(() =>
      expect(location).toHaveTextContent(/^\/approvals\/pending$/),
    );
    expect(
      screen.getByRole('button', { name: 'Approval: All approvals' }),
    ).toBeInTheDocument();

    // Tasks to decide have no tabs; choosing a row opens its document in the page.
    expect(screen.queryByRole('tab', { name: 'All' })).toBeNull();
    fireEvent.click(
      await screen.findByRole('button', { name: 'Trip to Berlin' }),
    );
    await waitFor(() =>
      expect(location).toHaveTextContent('/approvals/pending?item=7&task=501'),
    );
    await waitFor(() =>
      expect(calls.map((call) => call.path)).toContain(
        'approvalFlows/documents/7',
      ),
    );
  });

  it('links the boxes and offers starting an approval only where the shell draws no center sidebar', async () => {
    const answer = (call: ApiCall) => {
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 3, ccUnread: 1 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/tasks') return { data: [], meta: {} };
      return Response.json({}, { status: 404 });
    };
    const rendered = await open('/approvals/done', answer);
    const nav = await screen.findByRole('navigation', {
      name: 'Approvals',
    });
    await waitFor(() =>
      expect(
        within(nav)
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toEqual([
        'Waiting for me3',
        'Started by me',
        'Handled by me',
        'Copied to me1',
      ]),
    );
    expect(
      within(nav).getByRole('link', { name: 'Handled by me' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      screen.getByRole('link', { name: 'Start an approval' }),
    ).toHaveAttribute('href', '/approvals/new');
    rendered.unmount();

    // In the center's own sidebar the shell links the boxes and the start page; the page shows only the list.
    await renderSignedIn(
      <RouteSidebarContext.Provider value={CENTER_ROUTE_ID}>
        <Pages />
      </RouteSidebarContext.Provider>,
      {
        route: '/approvals/done',
        namespace: PACKAGE_NAME,
        plugins: [approvalFlows()],
        fetch: answerApi(answer),
      },
    );
    expect(await screen.findByRole('tab', { name: 'Rejected' })).toBeVisible();
    expect(screen.queryByRole('navigation', { name: 'Approvals' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Approval:/ })).toBeNull();
    expect(
      screen.queryByRole('link', { name: 'Start an approval' }),
    ).toBeNull();
  });

  it('restores the source, approval and status tab from a link, but no search', async () => {
    const calls: ApiCall[] = [];
    await open(
      '/approvals/cc?approval=trip&status=pending&flows=tri&q=Berlin',
      (call) => {
        calls.push(call);
        if (call.path === 'approvalFlows/tasks/counts')
          return { data: { pending: 0, ccUnread: 1 } };
        if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
        if (call.path === 'approvalFlows/tasks')
          return {
            data: [
              {
                task: task({ kind: 'cc', status: 'unread' }),
                document: summary(),
                ui: null,
              },
            ],
            meta: {},
          };
        return Response.json({}, { status: 404 });
      },
    );
    expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
    const list = calls.find((call) => call.path === 'approvalFlows/tasks');
    expect(list?.query).toMatchObject({
      box: 'cc',
      approvalKey: 'trip',
      read: 'false',
    });
    expect(list?.query).not.toHaveProperty('q');
    expect(
      screen.getByRole('searchbox', { name: 'Search in Business trip' }),
    ).toHaveValue('');
    expect(screen.getByRole('tab', { name: /Unread/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.queryByRole('button', { name: /Mark as/ })).toBeNull();
    expect(calls.some((call) => call.path.endsWith('/markRead'))).toBe(false);
    expect(
      screen.getByRole('button', { name: 'Approval: Business trip' }),
    ).toBeInTheDocument();
  });

  it('keeps the unread copies in sync with another window', async () => {
    const calls: ApiCall[] = [];
    let read = false;
    await open('/approvals/cc?status=unread', (call) => {
      calls.push(call);
      if (call.path.endsWith('/counts'))
        return { data: { pending: 3, ccUnread: read ? 0 : 1 } };
      if (call.path.endsWith('/groups')) return { data: GROUPS };
      if (call.path.endsWith('/tasks'))
        return {
          data: read
            ? []
            : [
                {
                  task: task({ kind: 'cc', status: 'unread' }),
                  document: summary(),
                },
              ],
          meta: {},
        };
      return error(404, 'NOT_FOUND');
    });
    expect(await screen.findByRole('img', { name: 'Unread' })).toBeVisible();
    read = true;
    fireEvent(window, new Event('focus'));
    await waitFor(() =>
      expect(screen.queryByText('Trip to Berlin')).toBeNull(),
    );
    expect(calls.some((c) => c.path.endsWith('/markRead'))).toBe(false);
  });

  it('marks an opened copy read once, and only the menu changes it afterwards', async () => {
    const calls: ApiCall[] = [];
    const copies = [
      { taskId: '502', runSeq: 1, nodeName: 'Operations' },
      { taskId: '503', runSeq: 2, nodeName: 'Finance' },
    ].map((copy) => ({
      ...copy,
      createdAt: task().createdAt,
      status: 'unread' as 'unread' | 'read',
    }));
    const current = () =>
      document({
        myTasks: [],
        actions: { ...document().actions, terminate: true },
        myCopies: copies.map((copy) => ({ ...copy })),
      });
    let client!: QueryClient;
    const rendered = await open(
      '/approvals/7',
      (call) => {
        if (call.path.endsWith('/documents/7')) return { data: current() };
        if (call.path.endsWith('/events')) return { data: [], meta: {} };
        const id = /tasks\/(\d+)\/markRead$/.exec(call.path)?.[1];
        if (id) {
          calls.push(call);
          if (calls.length === 1) return error(500, 'UNKNOWN');
          const { read } = call.json as { read: boolean };
          copies.find((copy) => copy.taskId === id)!.status = read
            ? 'read'
            : 'unread';
          return {
            data: {
              document: current(),
              task: task({ id, kind: 'cc', status: read ? 'read' : 'unread' }),
              next: null,
            },
          };
        }
        return error(404, 'NOT_FOUND');
      },
      (value) => {
        client = value;
      },
    );
    const choose = async (name: string) => {
      fireEvent.click(
        await screen.findByRole('button', { name: 'More actions' }),
      );
      const item = await screen.findByRole('menuitem', { name });
      expect(
        screen.getAllByRole('menuitem').map((entry) => entry.textContent),
      ).toEqual(['Copy link', name, 'Terminate']);
      fireEvent.click(item);
    };
    const header = (await screen.findByText('Trip to Berlin')).closest(
      'header',
    )!;
    // The opening failed to mark it: it says so, and the menu repeats the same request.
    await waitFor(() => expect(rendered.toasts()).toHaveLength(1));
    await choose('Mark as read');
    await waitFor(() => expect(copies[0]!.status).toBe('read'));
    // The menu stays with the copy that was opened, rather than offering the next unread one.
    await choose('Mark as unread');
    await waitFor(() => expect(copies[0]!.status).toBe('unread'));
    for (let time = 0; time < 2; time++)
      await act(() =>
        client.invalidateQueries({ queryKey: DOCUMENT_QUERY_KEY }),
      );
    expect(calls).toHaveLength(3);
    await choose('Mark as read');
    await waitFor(() => expect(copies[0]!.status).toBe('read'));
    expect(copies[1]!.status).toBe('unread');
    expect(calls).toMatchObject([
      {
        path: 'approvalFlows/tasks/502/markRead',
        json: { read: true, requestId: expect.any(String) },
      },
      { json: calls[0]!.json },
      { json: { read: false, requestId: expect.any(String) } },
      { json: { read: true, requestId: expect.any(String) } },
    ]);
    expect(new Set(calls.map((call) => call.json.requestId)).size).toBe(3);
    expect(
      within(header).queryByRole('button', { name: /Mark as/ }),
    ).toBeNull();
    // Each of several copies still has its own button on the card.
    fireEvent.click(screen.getByRole('button', { name: 'Mark as read' }));
    await waitFor(() => expect(copies[1]!.status).toBe('read'));
  });

  it('leaves what came back to Started by me, with its own tab', async () => {
    const calls: ApiCall[] = [];
    await open('/approvals/pending', (call) => {
      calls.push(call);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 1, toRevise: 2, ccUnread: 0 } };
      if (call.path === 'approvalFlows/tasks/groups')
        return {
          data: {
            ...GROUPS,
            pending: [{ ...GROUPS.pending[1]! }],
            mine: [
              {
                ...GROUPS.mine[0]!,
                count: 5,
                alert: 2,
                drafts: 2,
                toSubmit: 1,
              },
            ],
          },
        };
      if (call.path === 'approvalFlows/tasks')
        return {
          data: [{ task: task(), document: summary(), ui: null }],
          meta: {},
        };
      if (call.path === 'approvalFlows/documents')
        return {
          data: [
            summary({
              id: '9',
              title: 'My withdrawn trip',
              status: 'returned',
              revisionCause: 'withdraw',
            }),
          ],
          meta: { page: 1, pageSize: 20, total: 2 },
        };
      return Response.json({}, { status: 404 });
    });
    expect(await screen.findByText('Trip to Berlin')).toBeVisible();
    expect(calls.some((c) => c.path === 'approvalFlows/documents')).toBe(false);
    const nav = screen.getByRole('navigation', { name: 'Approvals' });
    expect(
      within(nav).getByRole('link', { name: /Waiting for me/ }),
    ).toHaveTextContent('1');
    const mine = within(nav).getByRole('link', { name: /Started by me/ });
    expect(mine).toHaveTextContent('2/5');
    fireEvent.click(mine);
    expect(
      await screen.findByRole('tab', { name: /Returned/ }),
    ).toHaveTextContent(/^Returned1$/);
    expect(screen.getByRole('tab', { name: /In progress/ })).toHaveTextContent(
      /^In progress3$/,
    );
    fireEvent.click(await screen.findByRole('tab', { name: /Returned/ }));
    await waitFor(() =>
      expect(
        calls.filter((c) => c.path === 'approvalFlows/documents').at(-1)?.query,
      ).toMatchObject({ mine: 'true', status: 'returned' }),
    );
    expect(await screen.findByText('My withdrawn trip')).toBeVisible();
    expect(screen.getByText('Withdrawn')).toBeVisible();
    fireEvent.click(screen.getByRole('tab', { name: /Drafts/ }));
    await waitFor(() =>
      expect(
        calls.filter((c) => c.path === 'approvalFlows/documents').at(-1)?.query,
      ).toMatchObject({ status: 'draft' }),
    );
  });

  it.each([
    ['own drafts only', { drafts: 3 }, 'Drafts3', undefined],
    ['requests only', { alert: 2, count: 2, toSubmit: 2 }, 'Drafts2', '2'],
    ['both', { alert: 1, count: 1, drafts: 2, toSubmit: 1 }, 'Drafts1/3', '1'],
    ['neither', {}, 'Drafts', undefined],
  ])(
    'numbers the Drafts tab of one approval, in red what it was asked to submit: %s',
    async (_, numbers, text, red) => {
      await open('/approvals/mine?approval=trip&status=draft', (call) => {
        if (call.path === 'approvalFlows/tasks/groups')
          return {
            data: {
              ...GROUPS,
              mine: [
                { ...GROUPS.mine[0]!, ...numbers },
                // Another approval, which the filter leaves out.
                {
                  ...GROUPS.mine[0]!,
                  approvalKey: 'leave',
                  count: 4,
                  alert: 4,
                  drafts: 5,
                  toSubmit: 4,
                },
              ],
            },
          };
        if (call.path === 'approvalFlows/documents') return NO_DOCUMENTS;
        return { data: [], meta: {} };
      });
      const nav = await screen.findByRole('navigation', { name: 'Approvals' });
      // The numbers have arrived once the sidebar shows them.
      await waitFor(() =>
        expect(
          within(nav).getByRole('link', { name: /Started by me/ }),
        ).toHaveTextContent(/\d/),
      );
      const tab = screen.getByRole('tab', { name: /Drafts/ });
      expect(tab.textContent).toBe(text);
      expect(tab.querySelector('.text-destructive')?.textContent).toBe(red);
      expect(screen.getByRole('tab', { name: /Returned/ }).textContent).toBe(
        'Returned',
      );
    },
  );

  it("labels drafts a plugin started apart from the applicant's own, with the badges of extensions", async () => {
    await open(
      '/approvals/mine?status=draft',
      (call) => {
        if (call.path === 'approvalFlows/documents')
          return {
            data: [
              summary({ id: '8', title: 'Own trip', status: 'draft' }),
              summary({
                id: '9',
                title: 'Requested seal',
                status: 'draft',
                pluginDraft: true,
              }),
            ],
            meta: { page: 1, pageSize: 20, total: 2 },
          };
        if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
        if (call.path === 'approvalFlows/tasks') return { data: [], meta: {} };
        return Response.json({}, { status: 404 });
      },
      undefined,
      undefined,
      {
        documentBadges: [
          (item) => (item.pluginDraft ? <span>From an order</span> : null),
        ],
      },
    );
    const draft = (await screen.findByText('Requested seal')).closest('li')!;
    expect(within(draft).getByText('To submit')).toBeInTheDocument();
    expect(within(draft).getByText('From an order')).toBeInTheDocument();
    const own = screen.getByText('Own trip').closest('li')!;
    expect(within(own).getByText('Draft')).toBeInTheDocument();
    expect(within(own).queryByText('To submit')).toBeNull();
    expect(within(own).queryByText('From an order')).toBeNull();
  });

  it('reads the open list and the navigation again when a new task arrives, once each on opening', async () => {
    const calls: ApiCall[] = [];
    let pending = 0;
    let client: QueryClient | undefined;
    await open(
      '/approvals/pending?approval=trip',
      (call) => {
        calls.push(call);
        if (call.path === 'approvalFlows/tasks/counts')
          return { data: { pending, ccUnread: 0 } };
        if (call.path === 'approvalFlows/tasks/groups')
          return {
            data: {
              ...GROUPS,
              pending: pending
                ? [{ ...GROUPS.pending[0]!, count: pending }]
                : [],
            },
          };
        if (call.path === 'approvalFlows/tasks')
          return {
            data: pending
              ? [{ task: task(), document: summary(), ui: null }]
              : [],
            meta: {},
          };
        if (call.path === 'approvalFlows/documents') return NO_DOCUMENTS;
        return Response.json({}, { status: 404 });
      },
      (queryClient) => {
        client = queryClient;
      },
    );
    expect(await screen.findByText('Nothing matches the filter')).toBeVisible();
    const paths = () => calls.map((call) => call.path);
    expect(
      paths().filter((path) => path === 'approvalFlows/tasks/groups'),
    ).toHaveLength(1);

    // An in-app notification refreshes the counts; the list keeps its approval.
    pending = 1;
    await act(() => client!.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }));
    expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
    expect(
      calls.filter((call) => call.path === 'approvalFlows/tasks').at(-1)?.query,
    ).toMatchObject({ box: 'pending', approvalKey: 'trip' });
    expect(
      await screen.findByRole('button', { name: 'Approval: Business trip' }),
    ).toHaveTextContent('1');
  });

  it("changes only its own parameters of the host page's URL", async () => {
    const calls: ApiCall[] = [];
    const answer = (call: ApiCall) => {
      calls.push(call);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 3, ccUnread: 1 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/tasks') return { data: [], meta: {} };
      return Response.json({}, { status: 404 });
    };
    const host = (props: Partial<ApprovalTaskBoxViewProps>) => (
      <Routes>
        <Route
          path='/host'
          element={
            <>
              <ApprovalTaskBoxView box='pending' {...props} />
              <History />
            </>
          }
        />
      </Routes>
    );
    await renderSignedIn(host({ box: 'cc' }), {
      route: '/host?tab=tasks&approval=trip&item=7',
      namespace: PACKAGE_NAME,
      plugins: [approvalFlows()],
      fetch: answerApi(answer),
    });
    const location = await screen.findByRole('status', { name: 'Location' });
    const search = () => screen.getByRole('searchbox');
    fireEvent.change(await screen.findByRole('searchbox'), {
      target: { value: 'Berlin' },
    });
    fireEvent.click(await screen.findByRole('tab', { name: /Unread/ }));
    await waitFor(() =>
      expect(location).toHaveTextContent(
        /^\/host\?tab=tasks&approval=trip&status=unread$/,
      ),
    );
    // Text typed right before the change of tab stays.
    expect(search()).toHaveValue('Berlin');
    fireEvent.click(screen.getByRole('tab', { name: 'All' }));
    await waitFor(() =>
      expect(location).toHaveTextContent(/^\/host\?tab=tasks&approval=trip$/),
    );
  });

  it('pages what I started by number and filters it by the status tab', async () => {
    const calls: ApiCall[] = [];
    await open('/approvals/mine?status=closed', (call) => {
      calls.push(call);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 0, ccUnread: 0 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/documents')
        return {
          data: [summary({ status: 'approved' })],
          meta: { total: 41, page: Number(call.query['page']), pageSize: 20 },
        };
      return Response.json({}, { status: 404 });
    });
    expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
    expect(
      calls.find((call) => call.path === 'approvalFlows/documents')?.query,
    ).toMatchObject({
      mine: 'true',
      page: '1',
      status: 'approved,rejected,withdrawn,terminated',
    });
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/documents').at(-1)
          ?.query,
      ).toMatchObject({ page: '2' }),
    );
    expect(
      await screen.findByText('Page 2 of 3, 41 approvals'),
    ).toBeInTheDocument();

    // Drafts have a tab of their own; in progress leaves them out.
    fireEvent.click(screen.getByRole('tab', { name: 'Drafts' }));
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/documents').at(-1)
          ?.query,
      ).toMatchObject({ status: 'draft', page: '1' }),
    );
    expect(screen.getByRole('status', { name: 'Location' })).toHaveTextContent(
      /^\/approvals\/mine\?status=draft$/,
    );
    fireEvent.click(screen.getByRole('tab', { name: 'In progress' }));
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/documents').at(-1)
          ?.query,
      ).toMatchObject({ status: 'running' }),
    );
    fireEvent.click(screen.getByRole('tab', { name: 'All' }));
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/documents').at(-1)
          ?.query,
      ).not.toHaveProperty('status'),
    );
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'All',
      'In progress',
      'Returned',
      'Drafts',
      'Finished',
    ]);
  });

  it('restores the drafts tab of what I started from a link', async () => {
    const calls: ApiCall[] = [];
    await open('/approvals/mine?status=draft', (call) => {
      calls.push(call);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 0, ccUnread: 0 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/documents')
        return {
          data: [summary({ status: 'draft' })],
          meta: { total: 1, page: 1, pageSize: 20 },
        };
      return Response.json({}, { status: 404 });
    });
    expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Drafts' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      calls.find((call) => call.path === 'approvalFlows/documents')?.query,
    ).toMatchObject({ mine: 'true', status: 'draft' });
    // An approval with nothing active shows no number.
    fireEvent.click(
      screen.getByRole('button', { name: 'Approval: All approvals' }),
    );
    const option = within(await screen.findByRole('listbox')).getByRole(
      'option',
      { name: 'Business trip' },
    );
    expect(option).not.toHaveTextContent('0');
    // Another approval starts again from All.
    fireEvent.click(option);
    await waitFor(() =>
      expect(
        screen.getByRole('status', { name: 'Location' }),
      ).toHaveTextContent(/^\/approvals\/mine\?approval=trip$/),
    );
  });

  it('offers a way out of a search or a filter that finds nothing', async () => {
    await open('/approvals/pending?approval=leave', (call) => {
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 3, ccUnread: 1 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/tasks')
        return {
          data:
            call.query['q'] || call.query['approvalKey']
              ? []
              : [{ task: task(), document: summary(), ui: null }],
          meta: {},
        };
      return Response.json({}, { status: 404 });
    });
    const searchbox = () => screen.getByRole('searchbox', { name: /^Search/ });
    expect(await screen.findByText('Nothing matches the filter')).toBeVisible();
    fireEvent.change(searchbox(), { target: { value: 'zzz-none' } });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Clear search' }),
    );
    expect(searchbox()).toHaveValue('');
    fireEvent.click(await screen.findByRole('button', { name: 'Show all' }));
    expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Location' })).toHaveTextContent(
      /^\/approvals\/pending$/,
    );
  });

  it('shows summary values as the document page does, grouped and with their currency', async () => {
    await open('/approvals/pending', (call) => {
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 1, ccUnread: 0 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/tasks')
        return {
          data: [
            {
              task: task(),
              document: summary({
                summary: { amount: 12345.6, days: 1200 },
                summaryTitles: { amount: 'Amount', days: 'Days' },
                summaryDisplay: {
                  amount: {
                    interface: 'decimal',
                    widget: 'money',
                    currency: 'CNY',
                  },
                  days: { interface: 'integer' },
                },
              }),
              ui: null,
            },
          ],
          meta: {},
        };
      if (call.path === 'approvalFlows/documents')
        return { data: [], meta: { total: 0, page: 1, pageSize: 20 } };
      return Response.json({}, { status: 404 });
    });
    expect(
      await screen.findByText(
        'Applicant: Alice · Amount: ¥12,345.6 · Days: 1,200',
      ),
    ).toBeInTheDocument();
  });

  it('names a linked approval the list does not hold by its name, or a translated stand-in, never by its key', async () => {
    const answer = (startable: unknown[]) => (call: ApiCall) => {
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 0, ccUnread: 0 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/tasks') return { data: [], meta: {} };
      if (call.path === 'approvalFlows') return { data: startable };
      return Response.json({}, { status: 404 });
    };
    const named = await open(
      '/approvals/pending?approval=expense',
      answer([
        {
          key: 'expense',
          name: 'Expense claim',
          icon: 'receipt',
          category: 'Finance',
        },
      ]),
    );
    expect(
      await screen.findByRole('button', { name: 'Approval: Expense claim' }),
    ).toHaveTextContent('Expense claim');
    named.unmount();

    await open('/approvals/pending?approval=expense', answer([]));
    const button = await screen.findByRole('button', {
      name: 'Approval: Selected approval',
    });
    fireEvent.click(button);
    const options = await screen.findByRole('listbox', { name: 'Approval' });
    expect(options).not.toHaveTextContent('expense');
    expect(button).not.toHaveTextContent('expense');
  });

  it('keeps the list as it was behind a document on a narrow screen', async () => {
    const searches: unknown[] = [];
    const handler = (call: ApiCall) => {
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 0, ccUnread: 0 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/documents') {
        searches.push(call.query['q']);
        return {
          data: [summary()],
          meta: { total: 41, page: Number(call.query['page']), pageSize: 20 },
        };
      }
      if (call.path === 'approvalFlows/documents/7')
        return { data: document() };
      return { data: [], meta: {} };
    };
    await open('/go', handler, undefined, {
      to: '/approvals/mine?approval=trip',
      state: null,
    });
    const breadcrumb = await screen.findByRole('status', {
      name: 'Breadcrumb',
    });
    fireEvent.change(await screen.findByRole('searchbox'), {
      target: { value: 'Berlin' },
    });
    // The search applies after a pause and starts at the first page again.
    await waitFor(() => expect(searches).toContain('Berlin'));
    fireEvent.click(await screen.findByRole('button', { name: /Next/ }));
    await screen.findByText('Page 2 of 3, 41 approvals');
    // The lists are peers, so the header of one offers no way back to another.
    expect(breadcrumb).toHaveTextContent(/^Approvals \/ Started by me$/);
    expect(screen.queryByRole('link', { name: /^Header/ })).toBeNull();
    expect(
      screen.queryByRole('heading', { name: 'Trip to Berlin' }),
    ).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Trip to Berlin' }));
    await screen.findByRole('heading', { name: 'Trip to Berlin' });
    expect(breadcrumb).toHaveTextContent(
      /^Approvals \/ Started by me \/ Trip to Berlin$/,
    );
    expect(screen.queryByText('Back to list')).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: 'Header arrow' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'Trip to Berlin' }),
      ).toBeNull(),
    );
    expect(screen.getByText('Page 2 of 3, 41 approvals')).toBeVisible();
    expect(screen.getByRole('searchbox')).toHaveValue('Berlin');
    expect(screen.getByRole('status', { name: 'Location' })).toHaveTextContent(
      /^\/approvals\/mine\?approval=trip$/,
    );
  });

  it('shows each list its own empty state, also behind a trailing slash', async () => {
    await open('/approvals/mine/', (call) => {
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 0, ccUnread: 0 } };
      if (call.path === 'approvalFlows') return { data: [] };
      if (call.path === 'approvalFlows/documents')
        return { data: [], meta: { total: 0, page: 1, pageSize: 20 } };
      return Response.json({}, { status: 404 });
    });
    expect(
      await screen.findByText('You have not started an approval yet'),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: 'Start an approval' }).length,
    ).toBeGreaterThan(0);
  });
});

describe('the list beside its document', () => {
  const first = { task: task(), document: summary(), ui: null };
  const second = {
    task: task({ id: '502' }),
    document: summary({ id: '8', title: 'Trip to Rome' }),
    ui: null,
  };
  const third = {
    task: task({ id: '503' }),
    document: summary({ id: '9', title: 'Trip to Oslo' }),
    ui: null,
  };
  const batch = {
    revision: 4,
    actions: ['approve', 'return', 'reject'] as const,
  };

  /** A window of 1024px and more, where the list and the document stand side by side. */
  const wide = () =>
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: media === '(min-width: 1024px)',
      media,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  const answer =
    (
      rows: () => readonly unknown[],
      act?: (call: ApiCall) => unknown,
      calls: ApiCall[] = [],
    ) =>
    (call: ApiCall): unknown => {
      calls.push(call);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 3, ccUnread: 1 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/tasks')
        return { data: rows(), meta: {} };
      const answered = act?.(call);
      if (answered) return answered;
      const id = /^approvalFlows\/documents\/(\d+)$/.exec(call.path)?.[1];
      if (id)
        return {
          data: document({
            id,
            title:
              [first, second, third].find((row) => row.document.id === id)
                ?.document.title ?? '',
          }),
        };
      return { data: [], meta: {} };
    };
  const shown = (name: string) => screen.findByRole('heading', { name });

  it('opens the first document, moves with J and K and goes on to the next after a decision', async () => {
    wide();
    try {
      let rows = [first, second, third];
      const rendered = await open(
        '/approvals/pending',
        answer(
          () => rows,
          (call) => {
            if (!call.path.endsWith('/tasks/501/approve')) return undefined;
            rows = [first, third];
            return {
              data: {
                document: document({ id: '8', myTasks: [] }),
                task: task({ id: '501', status: 'approved' }),
                next: { taskId: '777', documentId: '77' },
              },
            };
          },
        ),
      );
      const location = await screen.findByRole('status', {
        name: 'Location',
      });
      await shown('Trip to Berlin');
      expect(location).toHaveTextContent(/^\/approvals\/pending$/);
      fireEvent.keyDown(document_().body, { key: 'j' });
      await shown('Trip to Rome');
      await waitFor(() =>
        expect(location).toHaveTextContent('?item=8&task=502'),
      );
      fireEvent.keyDown(document_().body, { key: 'k' });
      await shown('Trip to Berlin');
      // Typing a "j" writes a "j".
      fireEvent.keyDown(screen.getByLabelText('Approval comment'), {
        key: 'j',
      });
      await waitFor(() =>
        expect(location).toHaveTextContent('?item=7&task=501'),
      );

      fireEvent.keyDown(document_().body, { key: 'j' });
      await shown('Trip to Rome');
      fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
      fireEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Confirm: Approve',
        }),
      );
      await shown('Trip to Oslo');
      expect(rendered.toasts().map((toast) => toast.title)).toEqual([
        'Approve: done',
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('leaves the preselected copy unread until the viewer chooses it', async () => {
    wide();
    onTestFinished(() => vi.unstubAllGlobals());
    const status = new Map([
      ['501', 'unread'],
      ['502', 'unread'],
    ]);
    const marks: string[] = [];
    const rows = () =>
      [first, second].map((row) => ({
        ...row,
        task: { ...row.task, kind: 'cc', status: status.get(row.task.id) },
      }));
    await open(
      '/approvals/cc',
      answer(rows, (call) => {
        if (call.path === 'approvalFlows/tasks/counts')
          return {
            data: {
              pending: 0,
              ccUnread: [...status.values()].filter((v) => v === 'unread')
                .length,
            },
          };
        const marked = /tasks\/(\d+)\/markRead$/.exec(call.path)?.[1];
        if (marked) {
          const { read } = call.json as { read: boolean };
          status.set(marked, read ? 'read' : 'unread');
          marks.push(`${marked} ${status.get(marked)}`);
          return { data: {} };
        }
        const id = /documents\/(\d+)$/.exec(call.path)?.[1];
        const row = rows().find((item) => item.document.id === id);
        return row
          ? {
              data: document({
                id,
                title: row.document.title,
                myTasks: [],
                myCopies: [
                  {
                    taskId: row.task.id,
                    runSeq: 1,
                    nodeName: 'Operations',
                    createdAt: task().createdAt,
                    status: row.task.status as 'unread' | 'read',
                  },
                ],
              }),
            }
          : undefined;
      }),
    );
    const unread = (count: number) =>
      waitFor(() =>
        expect(screen.queryAllByRole('img', { name: 'Unread' })).toHaveLength(
          count,
        ),
      );
    await shown('Trip to Berlin');
    await unread(2);
    fireEvent(window, new Event('focus'));
    await unread(2);
    expect(marks).toEqual([]);

    // Its row is already the selected one.
    fireEvent.click(screen.getByRole('button', { name: 'Trip to Berlin' }));
    await unread(1);
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Mark as unread' }),
    );
    await unread(2);
    fireEvent(window, new Event('focus'));
    await unread(2);
    expect(marks).toEqual(['501 read', '501 unread']);

    fireEvent.keyDown(document_().body, { key: 'j' });
    await shown('Trip to Rome');
    await unread(1);
    // Coming back opens the first one anew.
    fireEvent.keyDown(document_().body, { key: 'k' });
    await shown('Trip to Berlin');
    await unread(0);
    expect(marks).toEqual(['501 read', '501 unread', '502 read', '501 read']);
  });

  describe('while others act on the open document', () => {
    const mine = '/approvals/mine?item=7';
    const running = document({
      myTasks: [],
      actions: { ...document().actions, withdraw: { allowed: true } },
    });
    const approved = document({
      status: 'approved',
      run: { ...document().run!, revision: 1, status: 'approved' },
      myTasks: [],
    });

    /** What I started, with one document whose state the test moves on; no count changes with it. */
    async function openMine(calls: ApiCall[] = []) {
      wide();
      onTestFinished(() => vi.unstubAllGlobals());
      const server = { document: running };
      await open(
        mine,
        answer(
          () => [],
          (call) => {
            if (call.path === 'approvalFlows/documents')
              return {
                data: [summary({ status: server.document.status })],
                meta: { page: 1, pageSize: 20, total: 1 },
              };
            if (call.path === 'approvalFlows/documents/7')
              return { data: server.document };
            return undefined;
          },
          calls,
        ),
      );
      await screen.findByRole('button', { name: 'Withdraw' });
      return server;
    }
    const pane = () => within(screen.getByRole('region', { name: 'Approval' }));

    it('shows an approval in the list and the document once notified, without any count changing', async () => {
      const calls: ApiCall[] = [];
      const server = await openMine(calls);
      server.document = approved;
      calls.length = 0;
      await notify('read');
      expect(
        calls.filter((call) => call.path.startsWith('approvalFlows/documents')),
      ).toEqual([]);
      await notify();
      expect((await pane().findAllByText('Approved'))[0]).toBeVisible();
      expect(screen.queryByRole('button', { name: 'Withdraw' })).toBeNull();
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: /Trip to Berlin/ }).closest('li'),
        ).toHaveTextContent('Approved'),
      );
      // The page's several listeners answer one notification with one reading.
      expect(
        calls.filter((call) => call.path === 'approvalFlows/documents/7'),
      ).toHaveLength(1);
    });

    it('reads the open document again when its row is chosen again', async () => {
      const server = await openMine();
      server.document = approved;
      fireEvent.click(screen.getByRole('button', { name: /Trip to Berlin/ }));
      expect((await pane().findAllByText('Approved'))[0]).toBeVisible();
      expect(screen.queryByRole('button', { name: 'Withdraw' })).toBeNull();
    });

    it('keeps a typed comment and says the document changed until the viewer refreshes', async () => {
      wide();
      onTestFinished(() => vi.unstubAllGlobals());
      let current = document();
      await open(
        '/approvals/pending?item=7&task=501',
        answer(
          () => [first, second],
          (call) =>
            call.path === 'approvalFlows/documents/7'
              ? { data: current }
              : undefined,
        ),
      );
      const comment = await screen.findByLabelText('Approval comment');
      fireEvent.change(comment, { target: { value: 'Check the budget' } });
      current = document({
        status: 'returned',
        revisionCause: 'withdraw',
        run: { ...document().run!, revision: 1 },
        myTasks: [],
      });
      await notify();
      expect(
        await screen.findByText(/This approval has been updated/),
      ).toBeVisible();
      expect(comment).toHaveValue('Check the budget');
      expect(screen.queryByText(/withdrew it/)).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
      expect(await screen.findByText(/withdrew it/)).toBeVisible();
      expect(screen.queryByText(/This approval has been updated/)).toBeNull();
    });
  });

  it('asks before leaving a typed comment behind, and not once it was sent', async () => {
    wide();
    onTestFinished(() => vi.unstubAllGlobals());
    await open(
      '/approvals/pending?item=7&task=501',
      answer(
        () => [first, second, third],
        (call) =>
          call.path.endsWith('/tasks/501/approve')
            ? {
                data: {
                  document: document({ myTasks: [] }),
                  task: task({ status: 'approved' }),
                  next: null,
                },
              }
            : undefined,
      ),
    );
    const comment = await screen.findByLabelText('Approval comment');
    const choose = (name: string) =>
      fireEvent.click(screen.getByRole('button', { name: new RegExp(name) }));
    fireEvent.change(comment, { target: { value: 'Check the budget' } });
    // Its own row leaves nothing behind.
    choose('Trip to Berlin');
    await act(async () => {});
    expect(screen.queryByRole('dialog')).toBeNull();
    choose('Trip to Rome');
    const question = await screen.findByRole('dialog', {
      name: 'Leave this page?',
    });
    fireEvent.click(within(question).getByRole('button', { name: 'Stay' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(comment).toHaveValue('Check the budget');
    await shown('Trip to Berlin');

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Confirm: Approve',
      }),
    );
    // The next document opens by itself, without a question.
    await shown('Trip to Rome');
    expect(screen.getByLabelText('Approval comment')).toHaveValue('');
    expect(screen.queryByText('Leave this page?')).toBeNull();
  });

  describe('on a phone', () => {
    const path = () => screen.getByLabelText('Location').textContent;
    const follow = (name: string) =>
      fireEvent.click(screen.getByRole('link', { name }));
    const press = (name: string) =>
      // Behind an open dialog the page's buttons are hidden, while the browser's Back still works.
      fireEvent.click(screen.getByRole('button', { name, hidden: true }));
    const scroller = () =>
      document_().querySelector<HTMLElement>('[data-slot=approval-list]')!;

    /** The task list, opened from another page and scrolled down, with its first document open. */
    async function openFromList(act?: (call: ApiCall) => unknown) {
      vi.stubGlobal('innerWidth', 390);
      vi.stubGlobal('matchMedia', (media: string) => ({
        matches: media === '(max-width: 767px)',
        media,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      Object.defineProperty(navigator, 'userActivation', {
        configurable: true,
        value: { isActive: true },
      });
      onTestFinished(() => {
        vi.unstubAllGlobals();
        Reflect.deleteProperty(navigator, 'userActivation');
      });
      await open(
        '/go',
        answer(() => [first, second], act),
        undefined,
        { to: '/approvals/cc', state: null },
      );
      await screen.findByText('Trip to Berlin');
      press('Go to tasks');
      await waitFor(() => expect(path()).toBe('/approvals/pending'));
      await screen.findByText('Trip to Berlin');
      scroller().scrollTop = 240;
      fireEvent.scroll(scroller());
      press('Trip to Berlin');
      await shown('Trip to Berlin');
      // A browser forgets the position of a list it no longer draws.
      scroller().scrollTop = 0;
    }

    /** The list is where it was left, and one more step back leaves it. */
    async function expectListLeftAsItWas() {
      await waitFor(() => expect(path()).toBe('/approvals/pending'));
      expect(
        screen.queryByRole('heading', { name: 'Trip to Berlin' }),
      ).toBeNull();
      expect(scroller().scrollTop).toBe(240);
      press('Go back');
      await waitFor(() => expect(path()).toBe('/approvals/cc'));
    }

    it.each([
      ['the header arrow', () => follow('Header arrow')],
      ['the list in the trail', () => follow('Header: Waiting for me')],
      ['Back', () => press('Go back')],
    ])(
      'returns to the scrolled list and leaves no second one behind (%s)',
      async (_way, goBack) => {
        await openFromList();
        goBack();
        await expectListLeftAsItWas();
      },
    );

    it('asks before going back to the list with a comment not sent', async () => {
      await openFromList();
      const comment = screen.getByLabelText('Approval comment');
      fireEvent.change(comment, { target: { value: 'Check the budget' } });
      follow('Header arrow');
      fireEvent.click(await screen.findByRole('button', { name: 'Stay' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(comment).toHaveValue('Check the budget');
      expect(path()).toBe('/approvals/pending?item=7&task=501');
      follow('Header arrow');
      fireEvent.click(await screen.findByRole('button', { name: 'Leave' }));
      await expectListLeftAsItWas();
    });

    it('closes the action dialog before the document, but not while it submits', async () => {
      let finish: (value: unknown) => void = () => undefined;
      await openFromList((call) =>
        call.path.endsWith('/tasks/501/approve')
          ? new Promise((resolve) => {
              finish = resolve;
            })
          : undefined,
      );
      const documentPath = path();
      press('Approve');
      await screen.findByRole('dialog');
      await act(async () => {});
      press('Go back');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(path()).toBe(documentPath);
      await shown('Trip to Berlin');

      press('Approve');
      const dialog = await screen.findByRole('dialog');
      await act(async () => {});
      const confirm = within(dialog).getByRole('button', {
        name: 'Confirm: Approve',
      });
      fireEvent.click(confirm);
      await waitFor(() => expect(confirm).toBeDisabled());
      press('Go back');
      await act(async () => {});
      expect(screen.getByRole('dialog')).toBeVisible();
      expect(path()).toBe(documentPath);
      await act(async () =>
        finish({
          data: {
            document: document({ myTasks: [] }),
            task: task({ status: 'approved' }),
            next: null,
          },
        }),
      );
      await expectListLeftAsItWas();
    });

    it('returns to the list after a decision made in the action dialog', async () => {
      await openFromList((call) =>
        call.path.endsWith('/tasks/501/approve')
          ? {
              data: {
                document: document({ myTasks: [] }),
                task: task({ status: 'approved' }),
                next: null,
              },
            }
          : undefined,
      );
      press('Approve');
      const dialog = await screen.findByRole('dialog');
      await act(async () => {});
      fireEvent.click(
        within(dialog).getByRole('button', { name: 'Confirm: Approve' }),
      );
      await expectListLeftAsItWas();
    });

    it('shows the list for a document opened by its address', async () => {
      await open(
        '/go',
        answer(() => [first, second]),
        undefined,
        { to: '/approvals/pending?item=7&task=501', state: null },
      );
      await shown('Trip to Berlin');
      follow('Header arrow');
      await waitFor(() => expect(path()).toBe('/approvals/pending'));
      expect(
        screen.queryByRole('heading', { name: 'Trip to Berlin' }),
      ).toBeNull();
    });

    it('keeps a way back in the page for a document that is gone', async () => {
      await openFromList((call) =>
        call.path === 'approvalFlows/documents/8'
          ? error(404, 'DOCUMENT_NOT_FOUND')
          : undefined,
      );
      press('Go back');
      await waitFor(() => expect(path()).toBe('/approvals/pending'));
      scroller().scrollTop = 240;
      fireEvent.scroll(scroller());
      press('Trip to Rome');
      press(
        (await screen.findByRole('button', { name: 'Back to list' }))
          .textContent,
      );
      await expectListLeftAsItWas();
    });
  });

  it.each([
    [true, 'Discard'],
    [false, 'Delete draft'],
  ])(
    'shows the next document once the draft it opened by itself is deleted (started by a plugin: %s)',
    async (pluginDraft, action) => {
      wide();
      try {
        const drafts = [
          summary({ id: '7', title: 'Old seal', status: 'draft', pluginDraft }),
          summary({ id: '8', title: 'New seal', status: 'draft', pluginDraft }),
        ];
        let rows = drafts;
        await open('/approvals/mine?status=draft', (call) => {
          if (call.method === 'DELETE') {
            rows = drafts.slice(1);
            return new Response(null, { status: 204 });
          }
          if (call.path === 'approvalFlows/documents')
            return {
              data: rows,
              meta: { page: 1, pageSize: 20, total: rows.length },
            };
          if (call.path === 'approvalFlows/tasks/groups')
            return { data: GROUPS };
          if (call.path.endsWith('/startForm'))
            return {
              data: {
                key: 'trip',
                versionId: '1',
                revision: 1,
                viewerId: '3',
                name: 'Business trip',
                icon: 'plane',
                draftAllowed: true,
                ui: null,
                fields: [
                  {
                    name: 'reason',
                    title: 'Reason',
                    interface: 'string',
                    widget: 'text',
                    permission: 'edit',
                  },
                ],
              },
            };
          const id = /^approvalFlows\/documents\/(\d+)$/.exec(call.path)?.[1];
          if (id)
            return {
              data: document({
                id,
                status: 'draft',
                run: null,
                pluginDraft,
                values: { reason: `Reason ${id}` },
                actions: { ...document().actions, edit: true, submit: true },
              }),
            };
          return { data: [], meta: {} };
        });
        expect(await screen.findByLabelText(/Reason/)).toHaveValue('Reason 7');
        fireEvent.click(screen.getByRole('button', { name: action }));
        fireEvent.click(
          within(await screen.findByRole('dialog')).getByRole('button', {
            name: action,
          }),
        );
        await waitFor(() =>
          expect(screen.getByLabelText(/Reason/)).toHaveValue('Reason 8'),
        );
        expect(screen.queryByText('Old seal')).toBeNull();
        expect(screen.getByLabelText('Location')).toHaveTextContent(
          /^\/approvals\/mine\?status=draft$/,
        );
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it.each([
    ['wide', true],
    ['narrow', false],
  ])(
    'offers no batch mode in a %s window, whatever the address asks for',
    async (_, isWide) => {
      if (isWide) wide();
      try {
        await open(
          '/approvals/pending?batch=true',
          answer(() => [
            { ...first, batch },
            { ...second, batch },
          ]),
        );
        await waitFor(() =>
          expect(document_().querySelectorAll('[data-row]')).toHaveLength(2),
        );
        expect(screen.getByRole('searchbox')).toBeVisible();
        expect(screen.queryByRole('button', { name: 'Batch' })).toBeNull();
        expect(screen.queryByRole('checkbox')).toBeNull();
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it('decides several tasks with one comment, each at the revision it was read at, and keeps the ones that failed', async () => {
    batchEntry.offered = true;
    onTestFinished(() => {
      batchEntry.offered = false;
    });
    const calls: ApiCall[] = [];
    let rows: readonly unknown[] = [
      { ...first, batch },
      { ...second, batch: { ...batch, revision: 6 } },
      // Its step asks for input, so it is decided on its own.
      third,
    ];
    await open(
      '/approvals/pending',
      answer(
        () => rows,
        (call) => {
          if (call.path === 'approvalFlows/tasks/501/return') {
            rows = rows.slice(2);
            return { data: {} };
          }
          if (call.path === 'approvalFlows/tasks/502/return')
            return error(409, 'DOCUMENT_CHANGED');
          return undefined;
        },
        calls,
      ),
    );
    await screen.findByText('Trip to Berlin');
    expect(screen.queryByRole('checkbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Batch' }));
    expect(
      screen.getByRole('checkbox', { name: 'Trip to Oslo' }),
    ).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Select all eligible (2)' }),
    );
    expect(screen.getByText('2 selected')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Return' }));
    const dialog = await screen.findByRole('dialog');
    const confirm = () =>
      within(dialog).getByRole('button', { name: /^Return \(/ });
    expect(confirm()).toHaveTextContent('Return (2)');
    fireEvent.click(confirm());
    expect(within(dialog).getByText('Enter a comment')).toBeVisible();
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'Add the hotel' },
    });
    fireEvent.click(confirm());
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'The approval has been updated. Refresh before continuing.',
    );
    expect(within(dialog).queryByText('Trip to Berlin')).toBeNull();
    expect(within(dialog).getByText('Trip to Rome')).toBeVisible();
    // Someone else decided the failed one, so the list behind the dialog no longer has it.
    await waitFor(() =>
      expect(document_().querySelectorAll('[data-row]')).toHaveLength(1),
    );
    expect(confirm()).toHaveTextContent('Return (1)');
    expect(calls.filter((call) => call.path.endsWith('/return'))).toMatchObject(
      [
        {
          path: 'approvalFlows/tasks/501/return',
          json: { revision: 4, comment: 'Add the hotel', target: 'applicant' },
        },
        { path: 'approvalFlows/tasks/502/return', json: { revision: 6 } },
      ],
    );
  });

  it('shows an extension its list, its tabs and its own status of a task and whom it is handled for', async () => {
    const calls: ApiCall[] = [];
    function Extended(): ReactElement {
      const slots = useApprovalSlots();
      return (
        <ApprovalSlotContext.Provider
          value={{
            ...slots,
            centerNavItems: [
              {
                key: 'delegated',
                labelKey: 'center.tabs.cc',
                path: '/host',
                tabs: [
                  { value: 'all', labelKey: 'center.statusTabs.all' },
                  {
                    value: 'unassigned',
                    labelKey: 'center.status.unassigned',
                    alert: true,
                    count: 'alert',
                  },
                ],
              },
            ],
            taskSummaries: [
              () => ({
                badges: [],
                actingFor: 'Carol',
                status: { label: 'To assign', alert: true },
              }),
            ],
          }}
        >
          <PageBreadcrumbProvider>
            <ApprovalTaskBoxView box='delegated' />
            <Shell />
          </PageBreadcrumbProvider>
        </ApprovalSlotContext.Provider>
      );
    }
    await renderSignedIn(<Extended />, {
      route: '/host',
      namespace: PACKAGE_NAME,
      plugins: [approvalFlows()],
      fetch: answerApi(
        answer(
          () => [first],
          (call) =>
            call.path.endsWith('/groups')
              ? { data: { delegated: [{ ...GROUPS.cc[0]!, alert: 1 }] } }
              : undefined,
          calls,
        ),
      ),
    });
    expect(await screen.findByText(/for Carol/)).toBeVisible();
    const row = document_().querySelector<HTMLElement>('[data-row]')!;
    expect(within(row).getByText('To assign')).toBeVisible();
    expect(within(row).queryByText('In approval')).toBeNull();
    // The title's target covers the row, so a tooltip on it would show wherever the pointer rests.
    expect(row.querySelector('[title]')).toBeNull();
    // An extension's list runs on without day headings, as history does.
    expect(
      within(
        row.closest<HTMLElement>('[data-slot="approval-list"]')!,
      ).queryAllByRole('heading', { level: 2 }),
    ).toHaveLength(0);
    fireEvent.click(screen.getByRole('tab', { name: /Needs an assignee/ }));
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/tasks').at(-1)
          ?.query,
      ).toMatchObject({ box: 'delegated', status: 'unassigned' }),
    );
    // An open document names the list as the extension registered it, and leads back to the same tab.
    fireEvent.click(
      await screen.findByRole('button', { name: 'Trip to Berlin' }),
    );
    await shown('Trip to Berlin');
    expect(
      screen.getByRole('status', { name: 'Breadcrumb' }),
    ).toHaveTextContent(/^Approvals \/ Copied to me \/ Trip to Berlin$/);
    expect(screen.getByRole('link', { name: 'Header arrow' })).toHaveAttribute(
      'href',
      '/host?status=unassigned',
    );
  });
});

describe("the center's sidebar", () => {
  function Sidebar({
    closeMobile = () => {},
  }: {
    closeMobile?: () => void;
  }): ReactElement {
    const slots = useApprovalSlots();
    return (
      <ApprovalSlotContext.Provider
        value={{
          ...slots,
          centerNavItems: [
            { key: 'delegated', labelKey: 'nav.center', path: '/delegated' },
            {
              key: 'rules',
              labelKey: 'nav.administration',
              path: '/rules',
              placement: 'footer',
            },
          ],
        }}
      >
        <ApprovalCenterSidebar
          routeId={CENTER_ROUTE_ID}
          collapsed={false}
          closeMobile={closeMobile}
          primaryActionShown
        />
        <History />
      </ApprovalSlotContext.Provider>
    );
  }

  it('folds the approvals of a source by its whole row, and counts what needs me first', async () => {
    await renderSignedIn(<Sidebar />, {
      route: '/approvals/pending',
      namespace: PACKAGE_NAME,
      plugins: [approvalFlows()],
      fetch: answerApi((call) => {
        if (call.path === 'approvalFlows/tasks/counts')
          return { data: { pending: 3, toRevise: 1, ccUnread: 1 } };
        if (call.path === 'approvalFlows/tasks/groups')
          return {
            data: {
              ...GROUPS,
              mine: [
                { ...GROUPS.mine[0]!, count: 2, alert: 1 },
                { ...GROUPS.pending[1]!, count: 1, alert: 1 },
              ],
            },
          };
        return Response.json({}, { status: 404 });
      }),
    });
    const location = await screen.findByRole('status', { name: 'Location' });
    const row = (name: RegExp) => screen.getByRole('link', { name });
    // Returned and all, folded at first; an extension's source and its link in the footer stand with the others.
    await waitFor(() =>
      expect(row(/^Started by me/)).toHaveTextContent('Started by me2/3'),
    );
    expect(row(/^Waiting for me/)).toHaveTextContent(/^Waiting for me3$/);
    expect(row(/^Copied to me/)).toHaveTextContent('Copied to me1');
    expect(row(/^Handled by me/)).toHaveTextContent(/^Handled by me$/);
    expect(row(/^Approvals$/)).toHaveAttribute('href', '/delegated');
    expect(row(/^Approval administration$/)).toHaveAttribute('href', '/rules');
    expect(screen.queryByRole('link', { name: /^Business trip/ })).toBeNull();

    // On the source's full list its row folds and unfolds.
    fireEvent.click(row(/^Waiting for me/));
    expect(row(/^Business trip/)).toHaveTextContent(/^Business trip2$/);
    // The full list is the row itself, so nothing under it repeats it.
    expect(screen.queryByRole('link', { name: /^All/ })).toBeNull();
    fireEvent.click(row(/^Waiting for me/));
    expect(screen.queryByRole('link', { name: /^Business trip/ })).toBeNull();

    // From one of its approvals the row goes back to the full list and stays open.
    fireEvent.click(row(/^Waiting for me/));
    fireEvent.click(row(/^Leave/));
    await waitFor(() =>
      expect(location).toHaveTextContent('/approvals/pending?approval=leave'),
    );
    fireEvent.click(row(/^Waiting for me/));
    await waitFor(() =>
      expect(location).toHaveTextContent(/^\/approvals\/pending$/),
    );
    expect(row(/^Leave/)).toBeVisible();

    // Another source opens and unfolds.
    fireEvent.click(row(/^Copied to me/));
    await waitFor(() =>
      expect(location).toHaveTextContent(/^\/approvals\/cc$/),
    );
    expect(row(/^Copied to me/)).toHaveAttribute('aria-expanded', 'true');

    // Where everything needs the viewer first, one number says it.
    fireEvent.click(row(/^Started by me/));
    await waitFor(() =>
      expect(location).toHaveTextContent(/^\/approvals\/mine$/),
    );
    const mine = row(/^Started by me/).closest('li')!;
    expect(
      within(mine)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Started by me2/3', 'Business trip1/2', 'Leave1']);
  });

  it("folds in the phone's drawer without leaving the page, and opens a list from All or an approval", async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const closeMobile = vi.fn();
    try {
      await renderSignedIn(<Sidebar closeMobile={closeMobile} />, {
        route: '/approvals/pending?approval=trip',
        namespace: PACKAGE_NAME,
        plugins: [approvalFlows()],
        fetch: answerApi((call) => {
          if (call.path === 'approvalFlows/tasks/counts')
            return { data: { pending: 3, toRevise: 0, ccUnread: 1 } };
          if (call.path === 'approvalFlows/tasks/groups')
            return { data: GROUPS };
          return Response.json({}, { status: 404 });
        }),
      });
      const location = await screen.findByRole('status', { name: 'Location' });
      const marked = () =>
        [...document_().querySelectorAll('nav [aria-current]')].map((item) => {
          expect(item).toHaveClass('bg-sidebar-primary');
          return item.textContent;
        });
      // The current list is unfolded, with All first; only its own row carries its number.
      const pending = await screen.findByRole('button', {
        name: /^Waiting for me/,
      });
      expect(
        within(pending.closest('li')!)
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toEqual(['All', 'Business trip2', 'Leave1']);
      // One row is marked: the approval while the list is unfolded, the list itself once folded.
      expect(marked()).toEqual(['Business trip2']);
      expect(pending).not.toHaveClass('bg-sidebar-primary');
      fireEvent.click(pending);
      expect(pending).toHaveAttribute('aria-expanded', 'false');
      expect(marked()).toEqual(['Waiting for me3']);
      expect(screen.queryByRole('link', { name: /^Leave/ })).toBeNull();

      const copies = screen.getByRole('button', { name: /^Copied to me/ });
      fireEvent.click(copies);
      expect(copies).toHaveAttribute('aria-expanded', 'true');
      expect(location).toHaveTextContent('/approvals/pending?approval=trip');
      expect(closeMobile).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('link', { name: /^All/ }));
      await waitFor(() =>
        expect(location).toHaveTextContent(/^\/approvals\/cc$/),
      );
      expect(closeMobile).toHaveBeenCalledTimes(1);
      expect(marked()).toEqual(['All']);
      fireEvent.click(screen.getByRole('link', { name: /^Business trip/ }));
      await waitFor(() =>
        expect(location).toHaveTextContent('/approvals/cc?approval=trip'),
      );
      expect(closeMobile).toHaveBeenCalledTimes(2);

      // A list without approvals opens at once, and closes the drawer again when chosen again.
      fireEvent.click(screen.getByRole('link', { name: /^Handled by me/ }));
      await waitFor(() =>
        expect(location).toHaveTextContent(/^\/approvals\/done$/),
      );
      expect(closeMobile).toHaveBeenCalledTimes(3);
      expect(marked()).toEqual(['Handled by me']);
      fireEvent.click(screen.getByRole('link', { name: /^Handled by me/ }));
      expect(closeMobile).toHaveBeenCalledTimes(4);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('starting an approval', () => {
  const form = {
    viewerId: '11',
    key: 'trip',
    versionId: '3',
    revision: 0,
    versionNo: 2,
    name: 'Business trip',
    connection: 'main',
    collection: 'trips',
    fields: [
      {
        name: 'reason',
        title: 'Reason',
        interface: 'string',
        permission: 'req',
      },
      { name: 'note', title: 'Note', interface: 'string', permission: 'edit' },
    ],
    icon: 'plane',
    draftAllowed: true,
    ui: null,
  };

  it('shows visible and concealed draft losses and retains the saved read-only date', async () => {
    const calls: ApiCall[] = [];
    await open('/approvals/7', (call) => {
      calls.push(call);
      if (call.path.endsWith('/startForm'))
        return {
          data: {
            ...form,
            fields: [
              ...form.fields,
              {
                name: 'today',
                title: 'Date',
                interface: 'date',
                permission: 'read',
                defaultValue: '2026-02-02',
              },
            ],
          },
        };
      if (call.path.endsWith('/documents/7'))
        return {
          data: document({
            status: 'draft',
            run: null,
            actions: { ...document().actions, edit: true, submit: true },
            draftLoss: {
              fields: ['note'],
              concealed: true,
              labels: ['Note', 'Project number', 'Explanation'],
            },
            values: { today: '2026-02-01', reason: 'Trip' },
          }),
        };
      return { data: [] };
    });
    expect(
      await screen.findByText(/Note.*Project number.*Explanation/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Refresh form' }));
    await waitFor(() =>
      expect(screen.queryByText(/Project number.*Explanation/)).toBeNull(),
    );
    expect(
      calls.filter((call) => call.path.endsWith('/startForm')),
    ).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        values: { reason: 'Trip' },
      }),
    );
  });

  it('sends a cleared field as null when saving a draft and when submitting it', async () => {
    const calls: ApiCall[] = [];
    await open('/approvals/7', (call) => {
      calls.push(call);
      if (call.path.endsWith('/startForm'))
        return {
          data: {
            ...form,
            fields: ['days', 'nights'].map((name) => ({
              name,
              title: name,
              interface: 'integer',
              widget: 'number',
              permission: 'edit',
            })),
          },
        };
      if (call.method === 'PATCH') return error(400, 'FIELD_REQUIRED');
      if (call.path.endsWith('/documents/7'))
        return {
          data: document({
            status: 'draft',
            run: null,
            actions: { ...document().actions, edit: true, submit: true },
            values: { days: 3, nights: 2 },
          }),
        };
      if (call.path.endsWith('/submit')) return error(400, 'FIELD_REQUIRED');
      return { data: [] };
    });
    for (const name of ['days', 'nights'])
      fireEvent.change(await screen.findByLabelText(new RegExp(name)), {
        target: { value: '' },
      });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() =>
      expect(
        calls.find((call) => call.path.endsWith('/submit'))?.json,
      ).toMatchObject({ values: { days: null, nights: null } }),
    );
    const save = screen.getByRole('button', { name: 'Save draft' });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        values: { days: null, nights: null },
      }),
    );
  });

  it('ui.fields: refreshes translated field text without discarding typed values', async () => {
    const { app } = await open('/approvals/new/trip', (call) => {
      if (call.path === 'approvalFlows/trip/startForm')
        return {
          data:
            call.query?.['locale'] === 'en-US'
              ? form
              : {
                  ...form,
                  fields: [
                    { ...form.fields[0], title: '事由', help: '填写原因。' },
                    form.fields[1],
                  ],
                },
        };
      return { data: [] };
    });
    const reason = await screen.findByRole('textbox', { name: /Reason/ });
    fireEvent.change(reason, { target: { value: 'Customer visit' } });
    await act(async () => {
      await app.runtime.i18n.changeLanguage('zh-CN');
    });
    expect(await screen.findByRole('textbox', { name: /事由/ })).toHaveValue(
      'Customer visit',
    );
    expect(screen.getByText('填写原因。')).toBeInTheDocument();
  });

  it('checks required fields, then submits with a request id and opens the document (ui.start.submit)', async () => {
    const calls: ApiCall[] = [];
    const rendered = await open('/approvals/new/trip', (call) => {
      calls.push(call);
      if (call.path === 'approvalFlows/trip/startForm') return { data: form };
      if (call.path === 'approvalFlows/trip/previewPath')
        return {
          data: [
            {
              nodeKey: 'manager',
              name: 'Manager',
              type: 'approve',
              assignees: [{ id: '12', nickname: 'Bob' }],
            },
          ],
        };
      if (
        call.path === 'approvalFlows/trip/documents' &&
        call.method === 'POST'
      )
        return { data: document() };
      if (call.path === 'approvalFlows/documents/7')
        return { data: document() };
      return { data: [], meta: {} };
    });
    const submit = await screen.findByRole('button', { name: 'Submit' });
    // The header's breadcrumb leads back, so the page repeats no link to it.
    expect(screen.queryByRole('link', { name: /Back/ })).toBeNull();
    fireEvent.click(submit);
    expect(
      await screen.findByText('This field is required'),
    ).toBeInTheDocument();
    expect(
      calls.some((call) => call.path === 'approvalFlows/trip/documents'),
    ).toBe(false);
    fireEvent.change(screen.getByLabelText(/Reason/), {
      target: { value: 'Customer visit' },
    });
    expect(await screen.findAllByText('Bob')).not.toHaveLength(0);
    // The applicant's own step comes first and counts.
    const flow = screen.getByRole('list', { name: 'Expected approval flow' });
    expect(within(flow).getAllByRole('listitem')[0]).toHaveTextContent(
      'Filling in',
    );
    expect(screen.getByText('Steps in this order: 2')).toBeInTheDocument();
    fireEvent.click(submit);
    await waitFor(() =>
      expect(rendered.toasts().map((toast) => toast.title)).toContain(
        'Submitted',
      ),
    );
    const created = calls.find(
      (call) => call.path === 'approvalFlows/trip/documents',
    );
    expect(created?.json).toMatchObject({
      values: { reason: 'Customer visit' },
      submit: true,
    });
    expect(
      (created?.json as { requestId?: string } | undefined)?.requestId,
    ).toMatch(/[0-9a-f-]{36}/);
    expect(await screen.findByText('Your action')).toBeInTheDocument();
  });

  it('names the step that has no one to handle it and keeps the typed values', async () => {
    let attempts = 0;
    await open('/approvals/new/trip', (call) => {
      if (call.path === 'approvalFlows/trip/startForm') return { data: form };
      if (
        call.path === 'approvalFlows/trip/documents' &&
        call.method === 'POST'
      )
        // A server without `stepName` answers the retry: the step is named by its key.
        return error(400, 'NO_ASSIGNEE', {
          requestId: 'req-1',
          metadata: {
            nodeKey: 'mgr',
            nodeName: 'node.mgr',
            ...(++attempts === 1 ? { stepName: 'Department manager' } : {}),
          },
        });
      return { data: [], meta: {} };
    });
    fireEvent.change(await screen.findByLabelText(/Reason/), {
      target: { value: 'Customer visit' },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Submit' }));
    expect(
      await screen.findByText(
        'No assignee is available for the “Department manager” step. The approval flow is misconfigured and cannot continue, so this action was not completed. Please contact an administrator.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Something went wrong/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Reason/)).toHaveValue('Customer visit');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(
      await screen.findByText(/^No assignee is available for the “mgr” step/),
    ).toBeInTheDocument();
  });

  it('keeps the seconds of an existing time when the minute changes', async () => {
    const calls: ApiCall[] = [];
    await open('/approvals/new/trip', (call) => {
      calls.push(call);
      if (call.path.endsWith('/startForm'))
        return {
          data: {
            ...form,
            fields: [
              {
                name: 'arrival',
                title: 'Arrival time',
                interface: 'time',
                permission: 'edit',
                defaultValue: '09:15:30',
              },
            ],
          },
        };
      if (call.path === 'approvalFlows/trip/documents')
        return { data: document() };
      return { data: [], meta: {} };
    });
    const time = await screen.findByRole('button', { name: 'Arrival time' });
    fireEvent.click(time);
    fireEvent.click(await screen.findByRole('combobox', { name: 'Minute' }));
    const minute = await screen.findByRole('option', { name: '45' });
    fireEvent.pointerDown(minute, { pointerType: 'mouse' });
    fireEvent.click(minute);
    expect(time).toHaveTextContent('09:45:30');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() =>
      expect(
        calls.find((call) => call.path === 'approvalFlows/trip/documents')
          ?.json,
      ).toMatchObject({ submit: true, values: { arrival: '09:45:30' } }),
    );
  });

  it('refreshes a stale start form in place and keeps only compatible writable fields', async () => {
    let revision = 0;
    const calls: ApiCall[] = [];
    await open('/approvals/new/trip', (call) => {
      calls.push(call);
      if (call.path.endsWith('/startForm'))
        return {
          data: {
            ...form,
            revision,
            fields: revision ? [form.fields[0]] : form.fields,
          },
        };
      if (call.path.endsWith('/documents')) {
        revision = 1;
        return error(409, 'DOCUMENT_CHANGED');
      }
      return { data: [] };
    });
    fireEvent.change(await screen.findByLabelText(/Reason/), {
      target: { value: 'Keep this' },
    });
    fireEvent.change(screen.getByLabelText(/Note/), {
      target: { value: 'Removed field' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Refresh form' }),
    );
    await waitFor(() =>
      expect(screen.queryByLabelText(/Note/)).not.toBeInTheDocument(),
    );
    expect(screen.getByLabelText(/Reason/)).toHaveValue('Keep this');
    await waitFor(() =>
      expect(
        calls.filter((c) => c.path.endsWith('/previewPath')).at(-1)?.json,
      ).toMatchObject({
        revision: 1,
        versionId: '3',
        values: { reason: 'Keep this' },
      }),
    );
  });

  it("nests a container's children in the expected path and counts the container as one step", async () => {
    const step = (nodeKey: string, name: string, containerKey?: string) => ({
      nodeKey,
      name,
      type: 'approve',
      assignees: [],
      ...(containerKey ? { containerKey } : {}),
    });
    await open('/approvals/new/trip', (call) => {
      if (call.path.endsWith('/startForm')) return { data: form };
      if (call.path.endsWith('/previewPath'))
        return {
          data: [
            step('review', 'Joint review'),
            step('finance', 'Finance', 'review'),
            step('legal', 'Legal', 'review'),
            step('gm', 'General manager'),
          ],
        };
      return { data: [], meta: {} };
    });
    const finance = (await screen.findByText('Finance')).closest('li')!;
    expect(finance.parentElement).toHaveAttribute(
      'data-slot',
      'approval-substeps',
    );
    const path = finance.parentElement!.closest('ol')!;
    expect(
      [...path.children].map((item) => item.getAttribute('data-step')),
    ).toEqual(['__start', 'review', 'gm'].slice(-path.children.length));
  });

  it.each([
    ['1 step, 0 skipped', [['gm']]],
    ['2 steps, 1 skipped', [['gm'], ['cfo', { auto: 'applicant' }]]],
    // The container stands for the steps inside it, those left out included.
    [
      '4 steps, 1 skipped',
      [
        ['review', { skippedChildren: 1 }],
        ['finance', { containerKey: 'review' }],
        ['legal', { containerKey: 'review' }],
        ['gm'],
      ],
    ],
    ['3 steps, 2 skipped', [['review', { skippedChildren: 2 }], ['gm']]],
  ] as const)('counts %s under the path', async (total, steps) => {
    renderWithApp(
      <PathPreview
        loading={false}
        failed={false}
        steps={steps.map(([nodeKey, rest]) => ({
          nodeKey,
          name: nodeKey,
          type: 'approve',
          assignees: [],
          ...rest,
        }))}
      />,
      { namespace: PACKAGE_NAME, plugins: [approvalFlows()] },
    );
    expect(await screen.findByText(total)).toBeVisible();
  });

  it('retains valid selections on refresh and unlocks draft and submit before the new path preview returns', async () => {
    let revision = 0;
    const calls: ApiCall[] = [];
    await open('/approvals/new/trip', (call) => {
      calls.push(call);
      if (call.path.endsWith('/startForm'))
        return {
          data: {
            ...form,
            revision,
            fields: [
              {
                name: 'cities',
                title: 'Cities',
                interface: 'array',
                permission: 'edit',
                defaultValue: revision ? [] : ['a', 'b', 'c'],
                options: { values: revision ? ['a', 'c'] : ['a', 'b', 'c'] },
              },
            ],
          },
        };
      if (call.path.endsWith('/previewPath') && revision === 0) {
        revision = 1;
        return error(409, 'DOCUMENT_CHANGED');
      }
      if (call.path.endsWith('/previewPath')) return new Promise(() => {});
      return { data: [] };
    });
    const refresh = await screen.findByRole(
      'button',
      { name: 'Refresh form' },
      { timeout: 3000 },
    );
    const submit = screen.getByRole('button', { name: 'Submit' });
    const save = screen.getByRole('button', { name: 'Save draft' });
    expect(submit).toBeDisabled();
    expect(save).toBeDisabled();
    fireEvent.click(refresh);
    await waitFor(() => expect(save).toBeEnabled());
    expect(submit).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Refresh form' })).toBeNull();
    await waitFor(() =>
      expect(
        calls.filter((c) => c.path.endsWith('/previewPath')).at(-1)?.json,
      ).toMatchObject({ revision: 1, values: { cities: ['a', 'c'] } }),
    );
  });

  it.each([true, false])(
    'keeps later edits separate from a pending start (submit=%s)',
    async (submit) => {
      const writes: ApiCall[] = [];
      await open('/approvals/new/trip', (call) => {
        if (call.path.endsWith('/startForm')) return { data: form };
        if (call.method === 'POST' && !call.path.endsWith('/previewPath')) {
          writes.push(call);
          if (writes.length === 1) return error(500, 'INTERNAL');
          return {
            data: document({
              status: submit || writes.length === 3 ? 'running' : 'draft',
            }),
          };
        }
        return { data: [], meta: {} };
      });
      const field = await screen.findByLabelText(/Reason/);
      fireEvent.change(field, { target: { value: 'Original' } });
      const button = screen.getByRole('button', {
        name: submit ? 'Submit' : 'Save draft',
      });
      fireEvent.click(button);
      fireEvent.click(button);
      const retry = await screen.findByRole('button', {
        name: submit ? 'Retry original submission' : 'Retry original save',
      });
      fireEvent.change(field, { target: { value: 'Updated' } });
      expect(
        screen.getByRole('button', { name: submit ? 'Save draft' : 'Submit' }),
      ).toBeDisabled();
      expect(writes).toHaveLength(1);
      fireEvent.click(retry);
      await waitFor(() => expect(writes).toHaveLength(2));
      expect(writes[1]?.json).toEqual(writes[0]?.json);
      expect(field).toHaveValue('Updated');
      if (submit) {
        expect(await screen.findByText(/#7/)).toBeInTheDocument();
        expect(button).toBeDisabled();
      } else {
        const send = screen.getByRole('button', { name: 'Submit' });
        await waitFor(() => expect(send).toBeEnabled());
        fireEvent.click(send);
        await waitFor(() => expect(writes).toHaveLength(3));
        expect(writes[2]?.path).toBe('approvalFlows/documents/7/submit');
        expect(writes[2]?.json).toMatchObject({
          values: { reason: 'Updated' },
          versionId: '3',
          revision: 0,
        });
        expect((writes[2]!.json as { requestId: string }).requestId).not.toBe(
          (writes[0]!.json as { requestId: string }).requestId,
        );
      }
    },
  );

  it('restores only the pending account and accepts only the original packet after reload', async () => {
    const writes: unknown[] = [];
    const page = (viewerId: string) =>
      open('/approvals/new/trip', (call) => {
        if (call.path.endsWith('/startForm'))
          return { data: { ...form, viewerId } };
        if (call.path.endsWith('trip/documents')) {
          writes.push(call.json);
          if (writes.length === 1)
            return new Response('truncated', { status: 201 });
          return { data: document() };
        }
        if (call.path.endsWith('documents/7')) return { data: document() };
        return { data: [], meta: {} };
      });
    const first = await page('12');
    fireEvent.change(await screen.findByLabelText(/Reason/), {
      target: { value: 'PrivateMarker' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText('Check status');
    expect(JSON.stringify(sessionStorage)).not.toContain('PrivateMarker');
    first.unmount();
    const other = await page('13');
    expect(await screen.findByText('Submit')).toBeEnabled();
    other.unmount();
    await page('12');
    await screen.findByText('Retry original submission');
    // The original values were never stored, and the page says so.
    expect(
      screen.getByText(/What you entered is not stored on this device/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText('Check status'));
    expect(await screen.findByText(/No result yet/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Retry original submission'));
    expect(await screen.findByText(/Enter the original/)).toBeInTheDocument();
    expect(writes).toHaveLength(1);
    fireEvent.change(screen.getByLabelText(/Reason/), {
      target: { value: 'PrivateMarker' },
    });
    fireEvent.click(screen.getByText('Retry original submission'));
    await waitFor(() => expect(writes).toHaveLength(2));
    expect(writes[1]).toEqual(writes[0]);
  });

  it('opens the submitted approval in place of a resumed draft at the same address', async () => {
    let current = document({
      status: 'draft',
      run: null,
      actions: { ...document().actions, edit: true, submit: true },
      values: { reason: 'Plan' },
    });
    await open(
      '/approvals/7',
      (call) => {
        if (call.path.endsWith('/startForm')) return { data: form };
        if (call.path.endsWith('/documents/7/submit')) {
          current = document();
          return { data: current };
        }
        if (call.path.endsWith('/documents/7')) return { data: current };
        return { data: [], meta: {} };
      },
      undefined,
      // Opened from the drafts of what I started.
      {
        to: '/approvals/7',
        state: { from: '/approvals/mine?status=draft', box: 'mine' },
      },
    );
    fireEvent.change(await screen.findByLabelText(/Reason/), {
      target: { value: 'Customer visit' },
    });
    // The draft's form keeps "Started by me" selected in the center's sidebar.
    expect(screen.getByRole('status', { name: 'Selection' })).toHaveTextContent(
      `${CENTER_ROUTE_ID}-mine`,
    );
    expect(
      screen.getByRole('status', { name: 'Breadcrumb' }),
    ).toHaveTextContent('Approvals / Business trip');
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Your action')).toBeInTheDocument();
    expect(screen.queryByText('Draft')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Submit' }),
    ).not.toBeInTheDocument();
  });

  it.each(['', '&status=draft'])(
    'keeps what a draft was saved with, each time it is saved, and submits that (mine?item=7%s)',
    async (filter) => {
      let current = document({
        status: 'draft',
        run: null,
        actions: { ...document().actions, edit: true, submit: true },
        values: { reason: 'Plan' },
      });
      let submitted: unknown;
      let slow = false;
      await open(`/approvals/mine?item=7${filter}`, (call) => {
        if (call.path.endsWith('/startForm')) return { data: form };
        if (call.path === 'approvalFlows/tasks/counts')
          return { data: { pending: 0, ccUnread: 0 } };
        if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
        if (call.path === 'approvalFlows/documents')
          return {
            data: [summary({ status: 'draft' })],
            meta: { page: 1, pageSize: 20, total: 1 },
          };
        if (call.path === 'approvalFlows/documents/7/submit') {
          submitted = (call.json as { values: unknown }).values;
          current = document();
          return { data: current };
        }
        if (call.path === 'approvalFlows/documents/7') {
          if (call.method === 'PATCH') {
            const { values } = call.json as {
              values: ApprovalDocument['values'];
            };
            current = { ...current, values };
            slow = true;
            return { data: current };
          }
          // The form cannot wait for the next reading to show what was saved.
          return slow ? new Promise(() => {}) : { data: current };
        }
        return { data: [], meta: {} };
      });
      for (const reason of ['Visit', 'Second visit']) {
        fireEvent.change(await screen.findByLabelText(/Reason/), {
          target: { value: reason },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
        await waitFor(() => expect(current.values).toEqual({ reason }));
        await waitFor(() =>
          expect(screen.getByLabelText('Location')).toHaveTextContent(
            'status=draft',
          ),
        );
        await waitFor(() =>
          expect(
            screen.getByRole('button', { name: 'Save draft' }),
          ).toBeEnabled(),
        );
        expect(screen.getByLabelText(/Reason/)).toHaveValue(reason);
        expect(screen.queryByText(/Later edits are still/)).toBeNull();
      }
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
      await waitFor(() =>
        expect(submitted).toEqual({ reason: 'Second visit' }),
      );
    },
  );

  it('reads back an uncertain patch before saving newer edits on the same draft', async () => {
    const writes: unknown[] = [];
    const draft = document({
      status: 'draft',
      run: null,
      actions: { ...document().actions, edit: true, submit: true },
      values: { reason: 'Plan' },
    });
    await open('/approvals/7', (call) => {
      if (call.path.endsWith('/startForm')) return { data: form };
      if (call.method === 'PATCH') {
        writes.push(call.json);
        if (writes.length === 1) return error(408, 'REQUEST_TIMEOUT');
        return { data: draft };
      }
      if (call.path.endsWith('documents/7')) return { data: draft };
      return { data: [], meta: {} };
    });
    const field = await screen.findByLabelText(/Reason/);
    fireEvent.change(field, { target: { value: 'New' } });
    const save = screen.getByRole('button', { name: 'Save draft' });
    fireEvent.click(save);
    const check = await screen.findByText('Check status');
    expect(save).toBeDisabled();
    fireEvent.change(field, { target: { value: 'Later' } });
    fireEvent.click(check);
    await screen.findByText(/Check the saved draft/);
    expect(writes).toEqual([{ values: { reason: 'New' } }]);
    fireEvent.click(save);
    await waitFor(() =>
      expect(writes[1]).toEqual({ values: { reason: 'Later' } }),
    );
  });

  it('saves a draft without the required fields and puts server violations on the fields (ui.start.draft)', async () => {
    const calls: ApiCall[] = [];
    let first = true;
    const rendered = await open('/approvals/new/trip', (call) => {
      calls.push(call);
      if (call.path === 'approvalFlows/trip/startForm') return { data: form };
      if (call.path === 'approvalFlows/trip/previewPath') return { data: [] };
      if (call.path === 'approvalFlows/trip/documents') {
        if (first) {
          first = false;
          return error(400, 'INVALID_ARGUMENT', {
            fieldViolations: [
              {
                field: 'values.note',
                description: 'Too short',
                reason: 'MIN_LENGTH',
              },
            ],
          });
        }
        return { data: document({ status: 'draft' }) };
      }
      return { data: [], meta: { total: 0, page: 1, pageSize: 20 } };
    });
    fireEvent.change(await screen.findByLabelText(/Note/), {
      target: { value: 'x' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Too short')).toBeInTheDocument();
    // The page points at the fields rather than reporting a request id.
    expect(
      screen.getByText('Please correct the highlighted fields and try again.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(rendered.toasts().map((toast) => toast.title)).toContain(
        'Draft saved',
      ),
    );
    const saves = calls.filter(
      (call) => call.path === 'approvalFlows/trip/documents',
    );
    expect(
      saves.map((call) => (call.json as { submit: boolean }).submit),
    ).toEqual([false, false]);
    // A business error drops the request id; the retry carries a new one.
    const [a, b] = saves.map(
      (call) => (call.json as { requestId: string }).requestId,
    );
    expect(a).not.toBe(b);
  });
});

describe("a document's page", () => {
  it('names the approver who returned a document last, without any plugin', async () => {
    const base = document();
    const returned = (id: string, person: typeof BOB, comment: string) => ({
      ...base.run!.nodes[0],
      status: 'stopped',
      tasks: [
        task({
          id,
          status: 'returned',
          assignee: person,
          comment,
          actedAt: `2026-12-01T00:00:0${id}Z`,
        }),
      ],
    });
    await open('/approvals/7', (call) =>
      call.path.endsWith('/documents/7')
        ? {
            data: {
              ...base,
              status: 'returned',
              myTasks: [],
              run: {
                ...base.run!,
                nodes: [
                  returned('1', BOB, 'Check again'),
                  { ...base.run!.nodes[0], status: 'done', tasks: [] },
                  returned('2', CAROL, 'Attach the quote'),
                ],
              },
            },
          }
        : { data: [], meta: {} },
    );
    expect(
      await screen.findByText(/Carol returned it: Attach the quote/),
    ).toBeInTheDocument();
  });

  it('says who withdrew a document and warns that canceling it cannot be undone', async () => {
    const withdrawn = document({
      status: 'returned',
      revisionCause: 'withdraw',
      myTasks: [],
      actions: { ...document().actions, resubmit: true, cancel: true },
    });
    await open('/approvals/7', (call) =>
      call.path.endsWith('/documents/7')
        ? { data: withdrawn }
        : { data: [], meta: {} },
    );
    expect(await screen.findByText(/Alice withdrew it/)).toBeInTheDocument();
    expect(screen.getByText('Withdrawn')).toBeInTheDocument();
    expect(screen.queryByText(/returned it/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel request' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent(
      'It cannot be restored',
    );
  });

  it('retries a resubmission on the original run and shows a later return', async () => {
    const returned = document({
      status: 'returned',
      myTasks: [],
      actions: { ...document().actions, resubmit: true },
      fields: [
        {
          name: 'reason',
          title: 'Reason',
          interface: 'string',
          permission: 'edit',
        },
      ],
    });
    const writes: unknown[] = [];
    const page = await open('/approvals/7', (call) => {
      if (call.path.endsWith('/resubmit')) {
        writes.push(call.json);
        if (writes.length === 1) return error(500, 'INTERNAL');
        return {
          data: {
            ...returned,
            run: { ...returned.run, id: '91', seq: 2 },
            values: { reason: 'Again' },
          },
        };
      }
      if (call.path.endsWith('/documents/7')) return { data: returned };
      return { data: [], meta: {} };
    });
    fireEvent.change(await screen.findByLabelText(/Reason/), {
      target: { value: 'Edited' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Resubmit' }));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Retry original submission' }),
    );
    expect(await screen.findByDisplayValue('Again')).toBeInTheDocument();
    expect(writes[0]).toMatchObject({
      runId: '90',
      revision: 0,
      values: { reason: 'Edited' },
    });
    expect(writes[1]).toEqual(writes[0]);
    expect(page.toasts().map((toast) => toast.title)).toContain('Returned');
  });

  it('updates the extension picker when another task is selected', async () => {
    await renderWithApp(
      <ActionDialog
        document={document()}
        operation={{
          kind: 'approve',
          people: 'one',
          choices: [task({ id: '501' }), task({ id: '502' })],
          picker: ({ taskId }) => <output>Picking for {taskId}</output>,
        }}
        onClose={() => {}}
        onConfirm={async () => {}}
      />,
      { namespace: PACKAGE_NAME, plugins: [approvalFlows()] },
    );
    expect(await screen.findByText('Picking for 501')).toBeVisible();
    fireEvent.click(screen.getAllByRole('radio')[1]);
    expect(await screen.findByText('Picking for 502')).toBeVisible();
  });
  it('submits a registered action only for the selected task and refreshes its availability', async () => {
    const unregister = registerApprovalActionButton({
      key: 'test.note',
      label: { 'en-US': 'Review note' },
      position: 'task',
    });
    try {
      const calls: ApiCall[] = [];
      await open('/approvals/7', (call) => {
        if (call.path === 'approvalFlows/documents/7')
          return {
            data: document({
              actions: {
                ...document().actions,
                extensions: [
                  { key: 'test.note', taskId: '501' },
                  { key: 'test.note', taskId: '502' },
                  { key: 'missing.button' },
                ],
              },
            }),
          };
        if (call.path.endsWith('/events')) return { data: [], meta: {} };
        if (call.path.endsWith('/precheck')) {
          calls.push(call);
          return { data: { ok: true } };
        }
        if (call.path.endsWith('/executeAction')) {
          calls.push(call);
          return { data: document() };
        }
        return Response.json({}, { status: 404 });
      });
      fireEvent.click(
        await screen.findByRole('button', { name: 'Review note' }),
      );
      const modal = within(await screen.findByRole('dialog'));
      fireEvent.change(modal.getByRole('textbox'), {
        target: { value: 'Ready' },
      });
      fireEvent.click(modal.getByRole('button', { name: 'Review note' }));
      await waitFor(() => expect(calls).toHaveLength(2));
      const packet = {
        key: 'test.note',
        taskId: '501',
        revision: 0,
        input: { comment: 'Ready' },
      };
      expect(calls[0]?.json).toEqual({ ...packet, event: 'extension' });
      expect(calls[1]?.json).toEqual({
        ...packet,
        requestId: expect.any(String),
      });
      await waitFor(() =>
        expect(
          screen.queryByRole('button', { name: 'Review note' }),
        ).toBeNull(),
      );
    } finally {
      unregister();
    }
  });

  it('keeps the status beside the title plain and says below it which step needs an assignee', async () => {
    const running = document({ myTasks: [] });
    const vacant = task({
      status: 'unassigned',
      assignee: null,
      createdAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
    });
    await open('/approvals/7', (call) =>
      call.path.endsWith('/documents/7')
        ? {
            data: {
              ...running,
              run: {
                ...running.run!,
                nodes: [{ ...running.run!.nodes[0]!, tasks: [vacant] }],
              },
            },
          }
        : { data: [], meta: {} },
    );
    const title = await screen.findByRole('heading', {
      level: 1,
      name: 'Trip to Berlin',
    });
    expect(
      title.parentElement!.querySelector('[data-status]'),
    ).toHaveTextContent(/^In approval$/);
    expect(
      title.closest('[data-slot=approval-document-heading]'),
    ).toHaveTextContent(
      /Alice.*Current step: Manager, Needs an assignee.*waiting 3 hours$/,
    );
  });

  it('shows only the buttons the server allows (ui.detail.buttons)', async () => {
    await open('/approvals/7', (call) => {
      if (call.path === 'approvalFlows/documents/7')
        return {
          data: document({
            actions: {
              ...document().actions,
              withdraw: { allowed: false, reason: 'beforeFirstAction' },
            },
          }),
        };
      if (call.path.endsWith('/events')) return { data: [], meta: {} };
      return Response.json({}, { status: 404 });
    });
    expect(await screen.findByText('Your action')).toBeInTheDocument();
    for (const name of ['Approve', 'Reject', 'Return'])
      expect(screen.getByRole('button', { name })).toBeEnabled();
    // Commenting belongs to the activity.
    expect(screen.queryByRole('textbox', { name: 'Comment' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Transfer/ })).toBeNull();
    // The progress names the submission, the current node and the end.
    const steps = document_().querySelector('[data-slot="approval-steps"]');
    expect(
      [...(steps?.querySelectorAll('[data-step]') ?? [])].map((step) =>
        step.getAttribute('data-tone'),
      ),
    ).toEqual(['done', 'active', 'todo']);
    expect(screen.queryByRole('button', { name: 'Complete' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Terminate' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Withdraw' })).toBeDisabled();
    expect(
      screen.getByText(
        /Someone has already acted on it, so it cannot be withdrawn/,
      ),
    ).toBeInTheDocument();
    // The editable field is an input, the read-only one text.
    expect(screen.getByLabelText(/Amount/)).toHaveValue(1200);
    expect(screen.queryByLabelText(/Reason/)).toBeNull();
  });

  it('returns to a chosen target with a required reason, and offers the next item (ui.detail.return, ui.detail.next)', async () => {
    const calls: ApiCall[] = [];
    let queryClient: QueryClient | undefined;
    const rendered = await open(
      '/approvals/7',
      (call) => {
        calls.push(call);
        if (call.path === 'approvalFlows/documents/7')
          return { data: document() };
        if (call.path === 'approvalFlows/documents/8')
          return { data: document({ id: '8' }) };
        if (call.path.endsWith('/events')) return { data: [], meta: {} };
        if (call.path === 'approvalFlows/tasks/501/return')
          return {
            data: {
              document: document({ status: 'returned', myTasks: [] }),
              task: task({ status: 'returned' }),
              next: { taskId: '502', documentId: '8' },
            },
          };
        return Response.json({}, { status: 404 });
      },
      (client) => {
        queryClient = client;
      },
      // Opened from an extension's box, which names itself and its menu entry.
      { to: '/approvals/7', state: EXTENSION_SOURCE },
    );
    const selection = await screen.findByRole('status', { name: 'Selection' });
    const breadcrumb = screen.getByRole('status', { name: 'Breadcrumb' });
    await waitFor(() =>
      expect(selection).toHaveTextContent('@example/extension:delegated'),
    );
    await waitFor(() =>
      expect(breadcrumb).toHaveTextContent(
        'Approvals / Delegated tasks / Trip to Berlin',
      ),
    );
    fireEvent.change(await screen.findByLabelText(/Amount/), {
      target: { value: '1250' },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Return' }));
    const dialog = await screen.findByRole('dialog');
    const fresh = document();
    await act(() => {
      queryClient!.setQueryData([...DOCUMENT_QUERY_KEY, '7', 'en-US'], {
        ...fresh,
        run: { ...fresh.run!, revision: 1 },
        values: { ...fresh.values, amount: 1800 },
      });
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirm: Return' }),
    );
    expect(
      await within(dialog).findByText('Choose where to return it to'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Enter a comment')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Applicant' }));
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: 'Add the hotel' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirm: Return' }),
    );
    await waitFor(() =>
      expect(
        calls.find((call) => call.path === 'approvalFlows/tasks/501/return')
          ?.json,
      ).toMatchObject({
        target: 'applicant',
        comment: 'Add the hotel',
        revision: 0,
        values: { amount: 1250 },
      }),
    );
    await waitFor(() =>
      expect(rendered.toasts().map((toast) => toast.title)).toEqual([
        'Return: done',
      ]),
    );
    // "Next item" opens the next document of the same list.
    fireEvent.click(
      screen.getByRole('button', { name: 'Next item', hidden: true }),
    );
    await waitFor(() =>
      expect(
        calls.some((call) => call.path === 'approvalFlows/documents/8'),
      ).toBe(true),
    );
    // The next document keeps where the list came from: its menu entry and its name.
    await waitFor(() =>
      expect(breadcrumb).toHaveTextContent(
        'Approvals / Delegated tasks / Trip to Berlin',
      ),
    );
    expect(selection).toHaveTextContent('@example/extension:delegated');
  });

  it('sends the comment typed in the task card with the approval, and comments from the activity (ui.detail.opinion, delegation.confirm)', async () => {
    const calls: ApiCall[] = [];
    await open('/approvals/7', (call) => {
      calls.push(call);
      if (call.path === 'approvalFlows/documents/7')
        return { data: document() };
      if (call.path.endsWith('/events')) return { data: [], meta: {} };
      if (call.path === 'approvalFlows/documents/7/comment')
        return { data: document() };
      if (call.path === 'approvalFlows/tasks/501/approve')
        return {
          data: {
            document: document({ status: 'approved', myTasks: [] }),
            task: task({ status: 'approved' }),
          },
        };
      return Response.json({}, { status: 404 });
    });
    fireEvent.click(await screen.findByRole('tab', { name: 'Activity' }));
    const note = await screen.findByRole('textbox', { name: 'Comment' });
    fireEvent.change(note, { target: { value: 'Looks fine' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() =>
      expect(
        calls.find((call) => call.path === 'approvalFlows/documents/7/comment')
          ?.json,
      ).toMatchObject({ comment: 'Looks fine' }),
    );
    await waitFor(() => expect(note).toHaveValue(''));
    fireEvent.change(screen.getByLabelText('Approval comment'), {
      target: { value: 'Within budget' },
    });
    // Approving asks for confirmation first, with the typed opinion; cancelling sends nothing.
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    let dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Comment')).toHaveValue(
      'Within budget',
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      calls.some((call) => call.path === 'approvalFlows/tasks/501/approve'),
    ).toBe(false);
    expect(screen.getByLabelText('Approval comment')).toHaveValue(
      'Within budget',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirm: Approve' }),
    );
    await waitFor(() =>
      expect(
        calls.find((call) => call.path === 'approvalFlows/tasks/501/approve')
          ?.json,
      ).toMatchObject({ comment: 'Within budget' }),
    );
  });

  it('lists what happened in time order with the submission first, then the node handled now (ui.detail.activity)', async () => {
    const event = (id: string, action: string, at: string) => ({
      id,
      runId: '90',
      runSeq: 1,
      nodeKey: null,
      nodeName: null,
      taskId: null,
      actor: { id: '1', nickname: 'Alice' },
      // Written through the agent, which the timeline does not mark.
      viaAgent: true,
      action,
      data: action === 'comment' ? { comment: 'Please hurry' } : {},
      at,
    });
    const earlier = task({
      id: '400',
      nodeKey: 'lead',
      nodeName: 'Lead',
      status: 'approved',
      createdAt: '2026-11-28T01:00:00.000Z',
      actedAt: '2026-11-28T01:30:00.000Z',
    });
    const base = document();
    await open('/approvals/7', (call) => {
      if (call.path === 'approvalFlows/documents/7')
        return {
          data: document({
            run: {
              ...base.run!,
              nodes: [
                {
                  key: 'lead',
                  name: 'Lead',
                  type: 'approve',
                  status: 'done',
                  tasks: [earlier],
                },
                {
                  ...base.run!.nodes[0]!,
                  tasks: [
                    task({
                      workStartedAt: new Date(
                        Date.now() - 125 * 60_000,
                      ).toISOString(),
                    }),
                    task({ id: '502', status: 'waiting' }),
                  ],
                },
                {
                  key: 'finance',
                  name: 'Finance',
                  type: 'approve',
                  status: 'todo',
                  tasks: [],
                },
              ],
            },
          }),
        };
      if (call.path.endsWith('/events'))
        return {
          data: [
            {
              ...event('1', 'resolve', '2026-11-28T01:00:00.000Z'),
              nodeName: 'Lead',
              actor: null,
              data: {
                traces: [
                  {
                    condition: 0,
                    steps: [
                      { label: { text: 'Sales' }, note: { text: 'vacant' } },
                      { label: { text: 'Head office' } },
                    ],
                    users: [{ id: '9', name: 'Wang Qiang' }],
                    total: 1,
                  },
                ],
              },
            },
            // Without a trace, as events of earlier versions are, there is nothing to say.
            event('4', 'resolve', '2026-11-28T01:10:00.000Z'),
            // Written a moment after the first tasks, but still the first line.
            event('2', 'submit', '2026-11-28T01:00:00.100Z'),
            event('3', 'comment', '2026-11-28T03:00:00.000Z'),
          ],
          meta: {},
        };
      return Response.json({}, { status: 404 });
    });
    fireEvent.click(await screen.findByRole('tab', { name: 'Activity' }));
    await screen.findByText('Please hurry');
    expect(screen.getByText(/waiting 2 hours/)).toBeInTheDocument();
    expect(screen.queryByText(/Agent/)).toBeNull();
    const lines = [
      ...document_().querySelectorAll(
        '[data-event], [data-task], [data-node-status]',
      ),
    ].map(
      (line) =>
        line.getAttribute('data-event') ??
        line.getAttribute('data-task') ??
        `${line.getAttribute('data-node')}:${line.getAttribute('data-node-status')}`,
    );
    expect(
      document_().querySelector('[data-event="resolve"]'),
    ).toHaveTextContent('Alice → Sales (vacant) → Head office → Wang Qiang');
    expect(lines).toEqual([
      'submit',
      'resolve',
      '400',
      'comment',
      'manager:active',
      'finance:todo',
    ]);
  });

  it('keeps the comment and asks to refresh when the document changed meanwhile', async () => {
    await open('/approvals/7', (call) => {
      if (call.path === 'approvalFlows/documents/7')
        return { data: document() };
      if (call.path.endsWith('/events')) return { data: [], meta: {} };
      if (call.path === 'approvalFlows/tasks/501/reject')
        return error(409, 'DOCUMENT_CHANGED');
      return Response.json({}, { status: 404 });
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: 'Too expensive' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirm: Reject' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Refresh', hidden: true }),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Reason/)).toHaveValue(
      'Too expensive',
    );
  });

  it('says so when the viewer may not see the document', async () => {
    await open('/approvals/9', () => error(403, 'PERMISSION_DENIED'));
    expect(
      await screen.findByText(
        'You do not have permission to view this approval',
      ),
    ).toBeInTheDocument();
  });
});

describe('on a phone', () => {
  it('shows up to two action buttons at the bottom, the main one last, and extra actions under More (ui.detail.mobile)', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      await open('/approvals/7', (call) => {
        if (call.path === 'approvalFlows/documents/7')
          return { data: document() };
        if (call.path.endsWith('/events')) return { data: [], meta: {} };
        return Response.json({}, { status: 404 });
      });
      await screen.findByText('Your action');
      const bar = document_().querySelector(
        '[data-slot="approval-action-bar"]',
      );
      expect(bar).not.toBeNull();
      const visible = within(bar as HTMLElement)
        .getAllByRole('button')
        .map((button) => button.textContent);
      expect(visible).toEqual(['More', 'Reject', 'Approve']);
      fireEvent.click(
        within(bar as HTMLElement).getByRole('button', { name: 'More' }),
      );
      expect(
        await screen.findByRole('menuitem', { name: 'Return' }),
      ).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps Terminate under header More actions on a phone without adding a bottom More button', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      await open('/approvals/7', (call) => {
        if (call.path === 'approvalFlows/documents/7')
          return {
            data: document({
              myTasks: [task({ allowed: ['approve'] })],
              actions: {
                ...document().actions,
                withdraw: { allowed: false },
                terminate: true,
                manage: true,
              },
            }),
          };
        if (call.path.endsWith('/events')) return { data: [], meta: {} };
        return Response.json({}, { status: 404 });
      });
      await screen.findByText('Your action');
      const bar = document_().querySelector(
        '[data-slot="approval-action-bar"]',
      ) as HTMLElement;
      expect(
        within(bar)
          .getAllByRole('button')
          .map((button) => button.textContent),
      ).toEqual(['Approve']);
      expect(screen.queryByRole('button', { name: 'Terminate' })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
      expect(
        await screen.findByRole('menuitem', { name: 'Terminate' }),
      ).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('omits the bottom bar when Terminate is the only action, keeping it in header More actions', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      await open('/approvals/7', (call) => {
        if (call.path === 'approvalFlows/documents/7')
          return {
            data: document({
              myTasks: [],
              actions: {
                ...document().actions,
                withdraw: { allowed: false },
                terminate: true,
                manage: true,
              },
            }),
          };
        if (call.path.endsWith('/events')) return { data: [], meta: {} };
        return Response.json({}, { status: 404 });
      });
      await screen.findByRole('heading', { name: 'Trip to Berlin' });
      expect(
        document_().querySelector('[data-slot="approval-action-bar"]'),
      ).toBeNull();
      expect(screen.queryByRole('button', { name: 'Terminate' })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
      expect(
        await screen.findByRole('menuitem', { name: 'Terminate' }),
      ).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

const document_ = (): Document => globalThis.document;

describe('document header actions', () => {
  function HeaderAction({ document }: DocumentDetailActionProps): ReactElement {
    return <button type='button'>Share {document.id}</button>;
  }
  function PrintAction(): ReactElement {
    return <button type='button'>Print with a template</button>;
  }
  function DetailAction(): ReactElement {
    return <DropdownMenuItem>Export records</DropdownMenuItem>;
  }
  function WithActions({
    children,
  }: {
    readonly children: ReactElement;
  }): ReactElement {
    const base = useApprovalSlots();
    return (
      <ApprovalSlotContext.Provider
        value={{
          ...base,
          documentHeaderActions: [HeaderAction],
          documentPrint: PrintAction,
          documentDetailActions: [DetailAction],
        }}
      >
        {children}
      </ApprovalSlotContext.Provider>
    );
  }
  function renderDocument(shown: ReturnType<typeof document>): void {
    renderWithApp(
      <WithActions>
        <Routes>
          <Route path='/approvals/:id' element={<ApprovalDocumentPage />} />
        </Routes>
      </WithActions>,
      {
        route: '/approvals/7',
        namespace: PACKAGE_NAME,
        plugins: [approvalFlows()],
        fetch: answerApi((call) => {
          if (call.path.endsWith('/documents/7')) return { data: shown };
          if (call.path.endsWith('/documents/7/events'))
            return { data: [], meta: {} };
          return Response.json({}, { status: 404 });
        }),
        services: (app) => {
          const realtime = app.container.resolve(realtimeClientToken);
          vi.spyOn(realtime, 'watch').mockImplementation(() => ({
            state: 'subscribed',
            error: undefined,
            retry: () => {},
            close: () => {},
          }));
        },
      },
    );
  }

  it("shows an extension's header control beside the more-actions menu once the document is submitted", async () => {
    renderDocument(document());
    const control = await screen.findByRole('button', { name: 'Share 7' });
    expect(control.closest('header')).not.toBeNull();
    // An extension's print control replaces the built-in one.
    expect(
      screen
        .getAllByRole('button', { name: /Print/ })
        .map((b) => b.textContent),
    ).toEqual(['Print with a template']);
    // The detail actions keep their place in the more-actions menu.
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    expect(
      await screen.findByRole('menuitem', { name: 'Export records' }),
    ).toBeTruthy();
  });

  it.each([
    ['a desktop', 1440],
    ['a phone', 375],
  ])(
    'keeps the title and the facts below it together, apart from every action, on %s',
    async (_name, width) => {
      vi.stubGlobal('innerWidth', width);
      vi.stubGlobal('matchMedia', (media: string) => ({
        matches: media === '(max-width: 767px)' && width < 768,
        media,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      onTestFinished(() => vi.unstubAllGlobals());
      const title = 'A request with a long title '.repeat(6).trim();
      renderDocument(
        document({
          title,
          actions: { ...document().actions, withdraw: { allowed: true } },
        }),
      );
      const heading = (
        await screen.findByRole('heading', { name: title })
      ).closest<HTMLElement>('[data-slot=approval-document-heading]')!;
      expect(within(heading).getByText('#7')).toBeVisible();
      expect(within(heading).queryAllByRole('button')).toEqual([]);
      // Whatever wraps comes after the whole block.
      const header = within(heading.closest('header')!);
      for (const name of ['Share 7', 'More actions', 'Print with a template'])
        expect(
          heading.compareDocumentPosition(
            header.getByRole('button', { name }),
          ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    },
  );

  it('leaves the header control out while the document has no run', async () => {
    renderDocument(document({ run: null }));
    await screen.findByText('#7');
    expect(screen.queryByRole('button', { name: 'Share 7' })).toBeNull();
  });
});

it('restarts polling for each new batch of pending hooks on the same document', async () => {
  let client: QueryClient;
  let pending: string[] = [];
  const reads = vi.fn(() => ({
    data: pending.map((id) => ({
      id,
      runId: '1',
      runSeq: 1,
      action: 'hook',
      data: { queued: true },
      at: '2026-12-01T00:00:00Z',
    })),
    meta: {},
  }));
  function WithHistory(): ReactElement {
    const slots = useApprovalSlots();
    return (
      <ApprovalSlotContext.Provider
        value={{
          ...slots,
          histories: [{ pending: (event) => event.data['queued'] === true }],
        }}
      >
        <Pages
          onQueryClient={(value) => {
            client = value;
          }}
        />
      </ApprovalSlotContext.Provider>
    );
  }
  renderWithApp(<WithHistory />, {
    route: '/approvals/7',
    namespace: PACKAGE_NAME,
    plugins: [approvalFlows()],
    fetch: answerApi((call) => {
      if (call.path.endsWith('/documents/7')) return { data: document() };
      if (call.path.endsWith('/events')) return reads();
      return Response.json({}, { status: 404 });
    }),
  });
  await waitFor(() => expect(reads).toHaveBeenCalledOnce());
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  const refresh = async (ids: string[]) => {
    pending = ids;
    await act(() =>
      client.invalidateQueries({
        queryKey: [...DOCUMENT_QUERY_KEY, '7', 'events'],
      }),
    );
    reads.mockClear();
  };
  const advance = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };
  try {
    for (const id of ['a', 'b', 'c', 'd', 'e']) {
      await refresh([id]);
      await advance(1999);
      expect(reads).not.toHaveBeenCalled();
      await advance(1);
      expect(reads).toHaveBeenCalledOnce();
      pending = [];
      await advance(4000);
      expect(reads).toHaveBeenCalledTimes(2);
      await advance(60000);
      expect(reads).toHaveBeenCalledTimes(2);
    }
    await refresh(['f', 'g']);
    await advance(2000);
    pending.reverse();
    for (const [index, delay] of [
      4000, 8000, 16000, 30000, 30000, 30000, 30000,
    ].entries()) {
      await advance(delay - 1);
      expect(reads).toHaveBeenCalledTimes(index + 1);
      await advance(1);
      expect(reads).toHaveBeenCalledTimes(index + 2);
    }
    await advance(600000);
    expect(reads).toHaveBeenCalledTimes(8);
    await refresh(['h', 'g']);
    await advance(2000);
    expect(reads).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
  }
});

describe('plugin steps and drafts', () => {
  const linked: ApprovalClientSlots['nodeTypes'][number] = {
    type: 'linked',
    icon: Link,
    name: 'Linked approval',
    description: '',
    defaultConfig: () => ({}),
    summary: () => null,
    Settings: () => null,
  };
  const requestedForm = {
    key: 'trip',
    versionId: '1',
    revision: 1,
    viewerId: '3',
    name: 'Business trip',
    fields: [
      {
        name: 'reason',
        title: 'Reason',
        interface: 'string',
        widget: 'text',
        permission: 'edit',
      },
    ],
    icon: 'plane',
    draftAllowed: true,
    ui: null,
  };
  const requestedDraft = () =>
    document({
      status: 'draft',
      run: null,
      pluginDraft: true,
      actions: { ...document().actions, edit: true, submit: true },
    });
  const pages = (
    slots: Partial<ApprovalClientSlots>,
    answer: (call: ApiCall) => unknown,
    onQueryClient?: (client: QueryClient) => void,
  ) => open('/approvals/7', answer, onQueryClient, undefined, slots);

  describe('a container step', () => {
    const finance = task({
      id: '601',
      nodeKey: 'finance',
      nodeName: 'Finance',
    });
    const legal = task({ id: '602', nodeKey: 'legal', nodeName: 'Legal' });
    const gate = { ...linked, type: 'gate', name: 'Gate' };
    const field = (name: string, title: string, permission: string) => ({
      name,
      title,
      interface: 'string',
      permission,
    });
    const node = (key: string, name: string, rest: object = {}) => ({
      key,
      name,
      type: 'approve',
      status: 'active',
      tasks: [],
      ...rest,
    });
    const inside = (key: string, name: string, rest: object = {}) =>
      node(key, name, { id: `${key}-1`, containerId: '40', ...rest });
    const running = (
      nodes: unknown[],
      overrides: Partial<ReturnType<typeof document>> = {},
    ) => {
      const base = document({ myTasks: [finance, legal], ...overrides });
      return { ...base, run: { ...base.run!, nodes } } as typeof base;
    };
    const both = [
      node('review', 'Joint review', { id: '40', type: 'gate' }),
      inside('finance', 'Finance', { tasks: [finance] }),
      inside('legal', 'Legal', { tasks: [legal] }),
      node('gm', 'General manager', { status: 'todo' }),
    ];
    /** What the server answers for each task: a step's own fields, both read-only and editable. */
    const seenBy = (taskId: string | undefined) =>
      running(
        both,
        taskId === '602'
          ? {
              fields: [
                field('reason', 'Reason', 'read'),
                field('clause', 'Clause', 'edit'),
              ] as never,
              values: { reason: 'Customer visit', clause: 'Standard' },
            }
          : {
              fields: [
                field('reason', 'Reason', 'read'),
                field('budget', 'Budget', 'edit'),
              ] as never,
              values: { reason: 'Customer visit', budget: 'Travel' },
            },
      );
    const asked = (call: ApiCall) => call.query?.taskId as string | undefined;

    it('opens the linked task when navigating directly between documents', async () => {
      await pages({ nodeTypes: [gate] }, (call) => {
        if (call.path.endsWith('/documents/7')) return { data: document() };
        if (call.path.endsWith('/documents/8'))
          return { data: { ...seenBy(asked(call)), id: '8' } };
        return { data: [], meta: {} };
      });
      await screen.findByLabelText(/Amount/);
      fireEvent.click(screen.getByRole('button', { name: 'Open legal task' }));
      expect(await screen.findByLabelText(/Clause/)).toHaveValue('Standard');
    });

    it('switches the fields with the task, keeps what was typed at each, and sends one task its own values', async () => {
      const views: (string | undefined)[] = [];
      const decisions: ApiCall[] = [];
      let failing = false;
      await pages({ nodeTypes: [gate] }, (call) => {
        if (call.path.endsWith('/tasks/601/approve')) {
          decisions.push(call);
          return {
            data: {
              document: running(both.slice(0, 1).concat(both.slice(2)), {
                myTasks: [legal],
                fields: [
                  field('reason', 'Reason', 'read'),
                  field('clause', 'Clause', 'edit'),
                ] as never,
                values: {
                  reason: 'Customer visit',
                  clause: 'Standard',
                  budget: 'Hotel',
                },
              }),
              next: null,
            },
          };
        }
        if (call.path.endsWith('/documents/7')) {
          views.push(asked(call));
          if (failing) return error(500, 'INTERNAL');
          return { data: seenBy(asked(call)) };
        }
        return { data: [], meta: {} };
      });
      const type = (label: string, value: string) =>
        fireEvent.change(screen.getByLabelText(label), { target: { value } });
      expect(await screen.findByLabelText('Budget')).toHaveValue('Travel');
      // Asked once without a task to learn there are several steps, then as the first.
      expect(views).toEqual([undefined, '601']);
      expect(screen.queryByText(/Approving moves it/)).toBeNull();
      type('Budget', 'Hotel');
      type('Approval comment', 'Within budget');

      fireEvent.click(screen.getByRole('tab', { name: 'Legal' }));
      expect(await screen.findByLabelText('Clause')).toHaveValue('Standard');
      expect(screen.queryByLabelText('Budget')).toBeNull();
      expect(screen.getByLabelText('Approval comment')).toHaveValue('');
      type('Clause', 'Special');
      type('Approval comment', 'Needs a clause');

      failing = true;
      fireEvent.click(screen.getByRole('tab', { name: 'Finance' }));
      expect(await screen.findByRole('alert')).toBeVisible();
      expect(screen.getByLabelText('Clause')).toHaveValue('Special');
      expect(screen.getByRole('tab', { name: 'Legal' })).toHaveAttribute(
        'aria-selected',
        'true',
      );

      failing = false;
      fireEvent.click(screen.getByRole('tab', { name: 'Finance' }));
      expect(await screen.findByLabelText('Budget')).toHaveValue('Hotel');
      expect(screen.getByLabelText('Approval comment')).toHaveValue(
        'Within budget',
      );
      expect(screen.queryByRole('alert')).toBeNull();
      expect(views.slice(2)).toEqual(['602', '601', '601']);

      fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
      fireEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Confirm: Approve',
        }),
      );
      // The other step's task goes on with what was typed there.
      expect(await screen.findByLabelText('Clause')).toHaveValue('Special');
      expect(screen.getByLabelText('Approval comment')).toHaveValue(
        'Needs a clause',
      );
      expect(decisions[0].json).toMatchObject({
        values: { budget: 'Hotel' },
        comment: 'Within budget',
      });
      // One step is left, so the server chooses the view again.
      expect(views).toHaveLength(5);
    });

    it('drops the input of a task when the value under it changed', async () => {
      let clause = 'Standard';
      await pages({ nodeTypes: [gate] }, (call) => {
        if (!call.path.endsWith('/documents/7')) return { data: [], meta: {} };
        const seen = seenBy(asked(call));
        return {
          data: {
            ...seen,
            values: {
              ...seen.values,
              ...('clause' in seen.values ? { clause } : {}),
            },
          },
        };
      });
      await screen.findByLabelText('Budget');
      fireEvent.click(screen.getByRole('tab', { name: 'Legal' }));
      fireEvent.change(await screen.findByLabelText('Clause'), {
        target: { value: 'Special' },
      });
      fireEvent.click(screen.getByRole('tab', { name: 'Finance' }));
      await screen.findByLabelText('Budget');
      clause = 'Rewritten';
      fireEvent.click(screen.getByRole('tab', { name: 'Legal' }));
      expect(await screen.findByLabelText('Clause')).toHaveValue('Rewritten');
    });

    it('asks for no task of its own while the seats belong to one step', async () => {
      const views: (string | undefined)[] = [];
      await pages({}, (call) => {
        if (!call.path.endsWith('/documents/7')) return { data: [], meta: {} };
        views.push(asked(call));
        return {
          data: document({ myTasks: [task(), task({ id: '502' })] }),
        };
      });
      const tabs = await screen.findAllByRole('tab', { name: 'My task' });
      fireEvent.click(tabs[1]);
      await waitFor(() =>
        expect(tabs[1]).toHaveAttribute('aria-selected', 'true'),
      );
      expect(views).toEqual([undefined]);
    });

    /** What the engine records for the container itself: always that it was entered, later how it ended. */
    const event = (id: string, at: string) => ({
      id,
      runId: '90',
      runSeq: 1,
      action: 'extension',
      nodeKey: 'review',
      nodeName: 'Joint review',
      data: { nodeType: 'gate', nodeRunId: '40' },
      at,
    });
    const rowOf = (key: string) =>
      globalThis.document.querySelector<HTMLElement>(`[data-node="${key}"]`)!;
    const activity = async (
      nodes: unknown[],
      events: unknown[] = [],
      overrides: Parameters<typeof running>[1] = {},
      slot: typeof gate = gate,
    ) => {
      await pages({ nodeTypes: [slot] }, (call) => {
        if (call.path.endsWith('/events')) return { data: events, meta: {} };
        if (call.path.endsWith('/documents/7'))
          return { data: running(nodes, { myTasks: [], ...overrides }) };
        return { data: [], meta: {} };
      });
      const progress = await screen.findByRole('tab', { name: 'Progress' });
      const steps = globalThis.document.querySelector(
        '[data-slot="approval-steps"]',
      )!;
      const nested = [
        ...steps.querySelectorAll('[data-slot="approval-substeps"] li'),
      ].map((item) => item.getAttribute('data-step'));
      const list = progress.parentElement!;
      fireEvent.click(within(list).getByRole('tab', { name: 'Activity' }));
      await waitFor(() => expect(rowOf('review')).not.toBeNull());
      return nested;
    };

    it('nests the children under a container under way and one still to come', async () => {
      const nested = await activity(
        [
          node('review', 'Joint review', { id: '40', type: 'gate' }),
          inside('finance', 'Finance', {
            status: 'done',
            tasks: [
              {
                ...finance,
                status: 'approved',
                comment: 'Fine',
                actedAt: '2026-12-01T00:00:00Z',
              },
            ],
          }),
          inside('legal', 'Legal', { tasks: [legal] }),
          node('final', 'Final gate', { type: 'gate', status: 'todo' }),
          node('board', 'Board', { status: 'todo', containerKey: 'final' }),
        ],
        [event('0', '2026-11-30T00:00:00Z')],
      );
      expect(nested).toEqual(['finance', 'legal', 'board']);
      const review = rowOf('review');
      expect(within(review).getByText('Fine')).toBeVisible();
      // Its line says it was entered; the event does not repeat it inside.
      expect(within(review).getAllByText('Joint review')).toHaveLength(1);
      expect(review).toContainElement(rowOf('legal'));
      expect(screen.getAllByText('Fine')).toHaveLength(1);
      expect(rowOf('final')).toContainElement(rowOf('board'));
    });

    it('reads a finished container from its last event, with the child it cut short', async () => {
      await activity(
        [
          node('review', 'Joint review', {
            id: '40',
            type: 'gate',
            status: 'done',
          }),
          inside('finance', 'Finance', {
            status: 'done',
            tasks: [
              {
                ...finance,
                status: 'approved',
                comment: 'Fine',
                actedAt: '2026-12-01T00:00:00Z',
              },
            ],
          }),
          inside('legal', 'Legal', {
            status: 'stopped',
            tasks: [{ ...legal, status: 'cancelled' }],
          }),
          node('gm', 'General manager'),
        ],
        [
          event('0', '2026-11-30T00:00:00Z'),
          event('1', '2026-12-01T00:00:01Z'),
        ],
        {},
        {
          ...gate,
          timelineRow: ({ event: shown }) => ({
            sub: <i>Settled {shown?.id}</i>,
          }),
        } as typeof gate,
      );
      const review = rowOf('review');
      await waitFor(() =>
        expect(within(rowOf('review')).getByText('Settled 1')).toBeVisible(),
      );
      expect(screen.getAllByText(/^Settled/)).toHaveLength(1);
      expect(within(review).getByText('Fine')).toBeVisible();
      expect(rowOf('legal')).toHaveTextContent(/Legal.*Not finished.*Bob/);
      expect(rowOf('gm')).not.toBeNull();
      expect(review).not.toContainElement(rowOf('gm'));
    });

    it.each([
      [undefined, 'done'],
      ['rejected', 'failed'],
      ['cancelled', 'failed'],
      ['returned', 'returned'],
      ['skipped', 'skipped'],
    ])(
      'marks a container that ended %s as %s in the progress',
      async (ended, tone) => {
        await activity([
          node('review', 'Joint review', {
            id: '40',
            type: 'gate',
            status: 'done',
            ...(ended ? { ended } : {}),
          }),
          inside('finance', 'Finance', { status: 'done' }),
        ]);
        fireEvent.click(screen.getByRole('tab', { name: 'Progress' }));
        expect(
          globalThis.document.querySelector('[data-step="review"]'),
        ).toHaveAttribute('data-tone', tone);
      },
    );

    it('names who returned the document from inside a container, whose other child is not finished', async () => {
      await activity(
        [
          node('review', 'Joint review', {
            id: '40',
            type: 'gate',
            status: 'stopped',
          }),
          inside('finance', 'Finance', {
            status: 'stopped',
            tasks: [
              {
                ...finance,
                status: 'returned',
                comment: 'Attach the quote',
                actedAt: '2026-12-01T00:00:00Z',
              },
            ],
          }),
          inside('legal', 'Legal', {
            status: 'stopped',
            tasks: [{ ...legal, status: 'cancelled' }],
          }),
        ],
        [],
        { status: 'returned' },
      );
      expect(
        screen.getByText(/Bob returned it: Attach the quote/),
      ).toBeVisible();
      const review = rowOf('review');
      expect(review).toHaveTextContent(/Joint review.*Not finished/);
      expect(within(review).getByText('Attach the quote')).toBeVisible();
      expect(rowOf('legal')).toHaveTextContent('Not finished');
      expect(rowOf('finance')).not.toHaveTextContent('Not finished');
    });
  });

  it('lets a plugin write the rows of its step and hide an event another row covers', async () => {
    const base = document();
    const event = (id: string, runSeq: number, outcome?: string) => ({
      id,
      runId: runSeq === base.run!.seq ? base.run!.id : 'earlier',
      runSeq,
      action: 'extension',
      nodeKey: 'seal',
      nodeName: 'Seal',
      data: { nodeType: 'linked', ...(outcome ? { outcome } : {}) },
      at: '2026-12-01T00:00:00Z',
    });
    const entries: string[] = [];
    await pages(
      {
        nodeTypes: [
          {
            ...linked,
            timelineRow: ({ event: shown, last, node }) => {
              entries.push(
                [shown?.id ?? 'waiting', last, node?.key ?? '-'].join(' '),
              );
              return shown && !last ? null : { sub: <i>Row {shown?.id}</i> };
            },
          },
        ],
      },
      (call) => {
        if (call.path.endsWith('/events'))
          return {
            data: [
              event('1', base.run!.seq),
              event('2', base.run!.seq, 'approved'),
            ],
            meta: {},
          };
        if (call.path.endsWith('/documents/7'))
          return {
            data: {
              ...base,
              run: {
                ...base.run!,
                nodes: [
                  {
                    key: 'seal',
                    name: 'Seal',
                    type: 'linked',
                    status: 'done',
                    tasks: [],
                  },
                  {
                    key: 'pay',
                    name: 'Pay',
                    type: 'linked',
                    status: 'active',
                    tasks: [],
                  },
                ],
              },
            },
          };
        return error(404, 'NOT_FOUND');
      },
    );
    fireEvent.click(await screen.findByRole('tab', { name: 'Activity' }));
    expect(await screen.findByText('Row 2')).toBeInTheDocument();
    expect(screen.queryByText('Row 1')).toBeNull();
    expect(new Set(entries)).toEqual(
      new Set(['1 false -', '2 true seal', 'waiting true pay']),
    );
  });

  it.each([
    ['nothing of its own', {}, false],
    ['a badge only', { badge: 'Working' }, false],
    ['no row', null, true],
  ])(
    'keeps the plugin’s default caption off a waiting row it writes: %s',
    async (_, row, captioned) => {
      const base = document();
      await pages(
        {
          nodeTypes: [
            {
              ...linked,
              description: 'Starts another approval',
              timelineRow: () => row,
            },
          ],
        },
        (call) =>
          call.path.endsWith('/documents/7')
            ? {
                data: document({
                  run: {
                    ...base.run!,
                    nodes: [
                      {
                        key: 'seal',
                        name: 'Seal',
                        type: 'linked',
                        status: 'active',
                        tasks: [],
                      },
                    ],
                  },
                }),
              }
            : { data: [], meta: {} },
      );
      fireEvent.click(await screen.findByRole('tab', { name: 'Activity' }));
      const waiting = await waitFor(() => {
        const found = globalThis.document.querySelector(
          '[data-node="seal"][data-node-status="active"]',
        );
        expect(found).toHaveTextContent('Seal');
        return found;
      });
      if (captioned)
        expect(waiting).toHaveTextContent('Starts another approval');
      else expect(waiting).not.toHaveTextContent('Starts another approval');
    },
  );

  it.each([
    ['what it came to', undefined, 'Order rejected'],
    ['its reason', 'Wrong supplier', 'Wrong supplier'],
  ])(
    'names the plugin step that returned a document and %s',
    async (_, reason, said) => {
      const base = document();
      await pages(
        {
          nodeTypes: [
            {
              ...linked,
              step: () => 'Order rejected',
              returnReason: () => reason,
            },
          ],
        },
        (call) =>
          call.path.endsWith('/documents/7')
            ? {
                data: document({
                  status: 'returned',
                  myTasks: [],
                  run: {
                    ...base.run!,
                    nodes: [
                      {
                        key: 'seal',
                        name: 'Seal',
                        type: 'linked',
                        status: 'done',
                        tasks: [],
                      },
                    ],
                  },
                }),
              }
            : { data: [], meta: {} },
      );
      expect(
        await screen.findByText(new RegExp('Seal returned it: ' + said)),
      ).toBeInTheDocument();
    },
  );

  it('shows the latest visit of a plugin step the round went through twice', async () => {
    const base = document();
    const seal = (status: string, child?: string) => ({
      key: 'seal',
      name: 'Seal',
      type: 'linked',
      status,
      tasks: [],
      ...(child ? { pluginView: child } : {}),
    });
    const lead = {
      ...base.run!.nodes[0],
      status: 'done',
      tasks: [{ ...task(), status: 'returned', comment: 'Seal again' }],
    };
    // Events 1 and 2 are of the first visit, 3 and 4 of the second.
    const event = (id: string, outcome?: string) => ({
      id,
      runId: base.run!.id,
      runSeq: base.run!.seq,
      action: 'extension',
      nodeKey: 'seal',
      nodeName: 'Seal',
      data: {
        nodeType: 'linked',
        nodeRunId: Number(id) < 3 ? '1' : '2',
        ...(outcome ? { outcome } : {}),
      },
      pluginView: Number(id) < 3 ? 'Child 1' : 'Child 2',
      at: `2026-12-01T00:00:0${id}Z`,
    });
    const firstVisit = [event('1'), event('2', 'approved')];
    let shown = {
      nodes: [seal('done', 'Child 1'), lead, seal('active', 'Child 2')],
      events: [...firstVisit, event('3')],
    };
    let client: QueryClient | undefined;
    await open(
      '/approvals/7',
      (call) => {
        if (call.path.endsWith('/events'))
          return { data: shown.events, meta: {} };
        if (call.path.endsWith('/documents/7'))
          return {
            data: { ...base, run: { ...base.run!, nodes: shown.nodes } },
          };
        return { data: [], meta: {} };
      },
      (value) => {
        client = value;
      },
      undefined,
      {
        nodeTypes: [
          {
            ...linked,
            timelineRow: ({ event: recorded, node, view, last }) =>
              recorded && (!last || node?.status === 'active')
                ? null
                : {
                    sub: (
                      <i>
                        Row {recorded?.id ?? 'waiting'}: {String(view)}
                      </i>
                    ),
                  },
          },
        ],
      },
    );
    const rows = () =>
      screen.queryAllByText(/^Row /).map((row) => row.textContent);
    const reload = async (next: typeof shown) => {
      shown = next;
      await act(() =>
        client!.invalidateQueries({ queryKey: DOCUMENT_QUERY_KEY }),
      );
    };
    fireEvent.click(await screen.findByRole('tab', { name: 'Activity' }));
    // Waiting again: the arrival is left to the waiting row, and the first visit keeps its own child.
    await waitFor(() =>
      expect(rows()).toEqual(['Row 2: Child 1', 'Row waiting: Child 2']),
    );
    await reload({
      nodes: [seal('done', 'Child 1'), lead, seal('done', 'Child 2')],
      events: [...firstVisit, event('3'), event('4', 'approved')],
    });
    await waitFor(() =>
      expect(rows()).toEqual(['Row 2: Child 1', 'Row 4: Child 2']),
    );
    // Back at an earlier step, with the plugin step ahead again: its last result stays its own.
    await reload({
      nodes: [
        seal('done', 'Child 1'),
        { ...lead, status: 'active', tasks: [] },
        seal('todo'),
      ],
      events: firstVisit,
    });
    await waitFor(() => expect(rows()).toEqual(['Row 2: Child 1']));
  });

  it.each([
    ['its own name', 'Seal', 'Seal'],
    ['its type without one', '', 'Linked approval'],
  ])(
    'names the plugin step that returned a document by %s, not somebody who returned it to a step before',
    async (_, name, shown) => {
      const base = document();
      const lead = base.run!.nodes[0];
      const returned = document({
        status: 'returned',
        myTasks: [],
        run: {
          ...base.run!,
          nodes: [
            {
              ...lead,
              status: 'stopped',
              tasks: [
                {
                  ...task(),
                  status: 'returned',
                  comment: 'Check again',
                  actedAt: '2026-12-01T00:00:00Z',
                },
              ],
            },
            { ...lead, status: 'done', tasks: [] },
            { key: 'seal', name, type: 'linked', status: 'done', tasks: [] },
          ],
        },
      });
      await pages(
        { nodeTypes: [{ ...linked, step: () => 'Order rejected' }] },
        (call) =>
          call.path.endsWith('/documents/7')
            ? { data: returned }
            : { data: [], meta: {} },
      );
      const banner = (await screen.findByText(/returned it:/)).textContent;
      expect(banner).toContain(`${shown} returned it: Order rejected`);
      expect(banner).not.toContain('Check again');
    },
  );

  it("asks before discarding a plugin's draft, with what extensions say it causes", async () => {
    const calls: ApiCall[] = [];
    let client: QueryClient | undefined;
    const rendered = await pages(
      {
        confirmations: [
          (operation, shown) => (
            <p>
              {operation.kind} stops the order of #{shown?.id}
            </p>
          ),
        ],
      },
      (call) => {
        calls.push(call);
        if (call.path.endsWith('/startForm')) return { data: requestedForm };
        if (call.method === 'DELETE')
          return new Response(null, { status: 204 });
        if (call.path.endsWith('/documents/7'))
          return { data: requestedDraft() };
        return { data: [] };
      },
      (value) => {
        client = value;
      },
    );
    expect(await screen.findByText('To submit')).toBeInTheDocument();
    // A list of tasks read before, which showed this draft.
    const list = [...TASKS_QUERY_KEY, 'read before'];
    client!.setQueryData(list, {});
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('discardDraft stops the order of #7');
    expect(dialog).toHaveTextContent(
      'The request and what you entered will be deleted.',
    );
    expect(dialog).not.toHaveTextContent(/draft and what it holds/);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Discard' }));
    await waitFor(() =>
      expect(calls.some((call) => call.method === 'DELETE')).toBe(true),
    );
    await waitFor(() =>
      expect(client!.getQueryState(list)?.isInvalidated).toBe(true),
    );
    // Back on the list that showed it.
    await waitFor(() =>
      expect(screen.getByLabelText('Location')).toHaveTextContent(
        '/approvals/mine?status=draft',
      ),
    );
    expect(rendered.toasts().map((toast) => toast.title)).toContain(
      'Request discarded',
    );
  });

  it.each([[true], [false]])(
    'opens the drafts after saving one (started by a plugin: %s)',
    async (pluginDraft) => {
      const saved = { ...requestedDraft(), pluginDraft };
      const rendered = await pages({}, (call) =>
        call.path.endsWith('/startForm')
          ? { data: requestedForm }
          : call.path.endsWith('/documents/7')
            ? { data: saved }
            : { data: [], meta: { total: 0, page: 1, pageSize: 20 } },
      );
      fireEvent.change(await screen.findByLabelText(/Reason/), {
        target: { value: 'Visit' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
      await waitFor(() =>
        expect(screen.getByLabelText('Location')).toHaveTextContent(
          '/approvals/mine?status=draft&item=7',
        ),
      );
      expect(rendered.toasts().map((toast) => toast.title)).toContain(
        'Draft saved',
      );
    },
  );
});
