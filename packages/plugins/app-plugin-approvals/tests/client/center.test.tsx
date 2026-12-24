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
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import {
  ApprovalSlotContext,
  ApprovalTaskBoxView,
  registerApprovalActionButton,
  useApprovalSlots,
  type ApprovalClientSlots,
  type ApprovalTaskBoxViewProps,
  type DocumentDetailActionProps,
} from '../../client/index.js';
import { ActionDialog } from '../../client/components/action-dialog.js';
import { DropdownMenuItem } from '../../client/components/ui/dropdown-menu.js';
import ApprovalDocumentPage from '../../client/pages/center/document.js';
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
import { BOB, document, summary, task } from './center-fixtures.js';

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

/** The menu entry the page selects and its breadcrumb, as the shell reads them. */
function Shell(): ReactElement {
  const selection = useNavigationSelectionValue();
  const levels = usePageBreadcrumbLevels();
  return (
    <>
      <output aria-label='Selection'>{selection ?? ''}</output>
      <output aria-label='Breadcrumb'>
        {(levels ?? []).map((level) => level.label).join(' / ')}
      </output>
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

/** Who the pages see signed in: a user id, or `undefined` while the session read has not answered yet. */
let viewer: string | undefined = '1';

/**
 * Renders `ui` as the application does, once `viewer` is known to be signed in; while it is not, `ui` shows at once,
 * as a page already open does while the session is read again.
 */
function renderSignedIn(
  ui: ReactElement,
  options: NonNullable<Parameters<typeof renderWithApp>[1]>,
): ReturnType<typeof renderWithApp> {
  const signedIn = viewer;
  return renderWithApp(
    <AuthenticationProvider>
      {signedIn === undefined ? (
        ui
      ) : (
        <RequiredAuthentication>{ui}</RequiredAuthentication>
      )}
    </AuthenticationProvider>,
    {
      ...options,
      services: (app) => {
        options.services?.(app);
        app.container.instance(authenticationClientToken, {
          getSession: () =>
            signedIn === undefined
              ? new Promise(() => {})
              : Promise.resolve({
                  data: {
                    user: { id: signedIn },
                    session: { id: `session-${signedIn}` },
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
    expect(screen.getByText('Amount')).toBeInTheDocument();
    expect(screen.getByText('1200')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Waiting for me' }),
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

    // Opening a card goes to its document.
    fireEvent.click(screen.getByRole('button', { name: 'Trip to Berlin' }));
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
        'Handled by me',
        'Started by me',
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

    // In the center's own sidebar the shell links the boxes and the start page; the page shows only its title.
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
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Handled by me' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Approvals' })).toBeNull();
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
      screen.getByRole('searchbox', { name: 'Search by title or number' }),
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

  it('keeps the filtered copy list in sync with another window without opening the document', async () => {
    const calls: ApiCall[] = [];
    let read = false;
    await open('/approvals/cc?status=pending', (call) => {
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
                  copy: {
                    taskId: '501',
                    runSeq: 2,
                    nodeName: 'Travel desk',
                    createdAt: task().createdAt,
                    status: 'unread',
                  },
                },
              ],
          meta: {},
        };
      if (call.path.endsWith('/markRead')) {
        read = true;
        return { data: {} };
      }
      return error(404, 'NOT_FOUND');
    });
    const first = await screen.findByRole('button', { name: 'Mark as read' });
    fireEvent.mouseOver(first);
    fireEvent.focus(first);
    expect(calls.some((c) => c.path.endsWith('/markRead'))).toBe(false);
    read = true;
    fireEvent(window, new Event('focus'));
    await waitFor(() => expect(first).not.toBeInTheDocument());
    read = false;
    fireEvent(window, new Event('focus'));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Mark as read' }),
    );
    await waitFor(() => expect(screen.queryByText('Travel desk')).toBeNull());
    expect(calls.filter((c) => c.path.endsWith('/markRead'))).toMatchObject([
      { path: 'approvalFlows/tasks/501/markRead', json: { read: true } },
    ]);
    expect(calls.some((c) => c.path.endsWith('/documents/7'))).toBe(false);
  });

  it('opens copies without marking them and retries only an explicit change with its original id', async () => {
    const calls: ApiCall[] = [];
    const copy = {
      taskId: '502',
      runSeq: 1,
      nodeName: 'Operations',
      createdAt: task().createdAt,
      status: 'unread' as const,
    };
    let read = false;
    const current = () =>
      document({
        myTasks: [task({ kind: 'cc', status: 'unread' })],
        myCopies: [read ? { ...copy, status: 'read' } : copy],
      });
    await open('/approvals/7', (call) => {
      if (call.path.endsWith('/documents/7')) return { data: current() };
      if (call.path.endsWith('/events')) return { data: [], meta: {} };
      if (call.path.endsWith('/markRead')) {
        calls.push(call);
        if (calls.length === 1) return error(500, 'UNKNOWN');
        read = Boolean((call.json as { read: boolean }).read);
        return {
          data: {
            document: current(),
            task: task({
              id: '502',
              kind: 'cc',
              status: read ? 'read' : 'unread',
            }),
            next: null,
          },
        };
      }
      return error(404, 'NOT_FOUND');
    });
    await screen.findByText('Trip to Berlin');
    expect(calls).toHaveLength(0);
    const button = await screen.findByRole('button', { name: 'Mark as read' });
    fireEvent.click(button);
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Mark as unread' }),
    );
    await screen.findByRole('button', { name: 'Mark as read' });
    expect(calls).toMatchObject([
      {
        path: 'approvalFlows/tasks/502/markRead',
        json: { read: true, requestId: expect.any(String) },
      },
      { json: calls[0]!.json },
      { json: { read: false, requestId: expect.any(String) } },
    ]);
    expect(calls[2]!.json.requestId).not.toBe(calls[0]!.json.requestId);
  });

  it('lists my withdrawn and returned documents to revise above my tasks and counts them', async () => {
    const calls: ApiCall[] = [];
    const mine = (id: string, title: string, cause: 'withdraw' | 'return') =>
      summary({ id, title, status: 'returned', revisionCause: cause });
    await open('/approvals/pending', (call) => {
      calls.push(call);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 1, toRevise: 2, ccUnread: 0 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/tasks')
        return {
          data: [{ task: task(), document: summary(), ui: null }],
          meta: {},
        };
      if (call.path === 'approvalFlows/documents')
        return {
          data: [
            // Document and task ids are separate sequences, so the two lists can hold the same one.
            mine(task().id, 'My withdrawn trip', 'withdraw'),
            mine('9', 'My returned trip', 'return'),
          ],
          meta: { page: 1, pageSize: 20, total: 2 },
        };
      return Response.json({}, { status: 404 });
    });
    const section = await screen.findByRole('region', { name: 'To revise' });
    expect(within(section).getByText('Withdrawn')).toBeInTheDocument();
    expect(within(section).getByText('Returned')).toBeInTheDocument();
    expect(within(section).queryByText('Trip to Berlin')).toBeNull();
    expect(screen.getByText('Trip to Berlin')).toBeInTheDocument();
    expect(
      calls.find((call) => call.path === 'approvalFlows/documents')?.query,
    ).toMatchObject({ mine: 'true', status: 'returned' });
    expect(
      screen.getByRole('link', { name: /Waiting for me/ }),
    ).toHaveTextContent('3');
    fireEvent.click(
      within(section).getByRole('button', { name: 'My withdrawn trip' }),
    );
    await waitFor(() =>
      expect(calls.map((call) => call.path)).toContain(
        `approvalFlows/documents/${task().id}`,
      ),
    );
  });

  it('lists drafts a plugin started apart from returned documents, with the badges of extensions', async () => {
    await open(
      '/approvals/pending',
      (call) => {
        if (call.path === 'approvalFlows/documents')
          return {
            data: [
              summary({ id: '8', title: 'Returned trip', status: 'returned' }),
              summary({ id: '9', title: 'Requested seal', status: 'draft' }),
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
          (item) =>
            item.status === 'draft' ? <span>From an order</span> : null,
        ],
      },
    );
    const drafts = await screen.findByRole('region', { name: 'To submit' });
    expect(within(drafts).getByText('Requested seal')).toBeInTheDocument();
    expect(within(drafts).getByText('From an order')).toBeInTheDocument();
    const returned = screen.getByRole('region', { name: 'To revise' });
    expect(within(returned).getByText('Returned trip')).toBeInTheDocument();
    expect(within(returned).queryByText('From an order')).toBeNull();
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
    // `status` is the host's own here: a box without status tabs leaves it alone.
    const rendered = await renderSignedIn(host({}), {
      route: '/host?tab=tasks&status=open',
      namespace: PACKAGE_NAME,
      plugins: [approvalFlows()],
      fetch: answerApi(answer),
    });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Approval: All approvals' }),
    );
    fireEvent.click(
      within(await screen.findByRole('listbox')).getByRole('option', {
        name: /Leave/,
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole('status', { name: 'Location' }),
      ).toHaveTextContent(/^\/host\?tab=tasks&status=open&approval=leave$/),
    );
    rendered.unmount();

    // Copied to me owns `status` (its read tabs), so another approval resets it.
    const copies = await renderSignedIn(host({ box: 'cc' }), {
      route: '/host?tab=tasks&status=pending',
      namespace: PACKAGE_NAME,
      plugins: [approvalFlows()],
      fetch: answerApi(answer),
    });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Approval: All approvals' }),
    );
    fireEvent.click(
      within(await screen.findByRole('listbox')).getByRole('option', {
        name: /Business trip/,
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole('status', { name: 'Location' }),
      ).toHaveTextContent(/^\/host\?tab=tasks&approval=trip$/),
    );
    copies.unmount();

    // Without the filter the view neither reads nor writes `approval`, and its search stays on the page.
    calls.length = 0;
    await renderSignedIn(host({ showFlowFilter: false }), {
      route: '/host?tab=tasks&approval=trip',
      namespace: PACKAGE_NAME,
      plugins: [approvalFlows()],
      fetch: answerApi(answer),
    });
    await waitFor(() =>
      expect(calls.some((call) => call.path === 'approvalFlows/tasks')).toBe(
        true,
      ),
    );
    expect(screen.queryByRole('button', { name: /^Approval:/ })).toBeNull();
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Search by title or number' }),
      { target: { value: 'Berlin' } },
    );
    await waitFor(() =>
      expect(
        calls.filter((call) => call.path === 'approvalFlows/tasks').at(-1)
          ?.query,
      ).toMatchObject({ q: 'Berlin' }),
    );
    for (const call of calls.filter((c) => c.path === 'approvalFlows/tasks'))
      expect(call.query).not.toHaveProperty('approvalKey');
    expect(screen.getByRole('status', { name: 'Location' })).toHaveTextContent(
      /^\/host\?tab=tasks&approval=trip$/,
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
      ).toMatchObject({ status: 'running,returned' }),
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
    // What I started carries no totals per approval, so the filter lists names only.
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

  it('clears the approval and the search in one step, from the toolbar or the empty list', async () => {
    const calls: ApiCall[] = [];
    await open('/approvals/pending?approval=leave', (call) => {
      calls.push(call);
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
      if (call.path === 'approvalFlows/documents')
        return { data: [], meta: { total: 0, page: 1, pageSize: 20 } };
      return Response.json({}, { status: 404 });
    });
    const location = await screen.findByRole('status', { name: 'Location' });
    const searchbox = screen.getByRole('searchbox', {
      name: 'Search by title or number',
    });
    expect(await screen.findByText('Nothing matches the filter')).toBeVisible();
    // One condition: the empty list offers clearing it, the toolbar does not.
    expect(
      screen.getAllByRole('button', { name: 'Clear filters' }),
    ).toHaveLength(1);
    fireEvent.change(searchbox, { target: { value: 'zzz-none' } });
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: 'Clear filters' }),
      ).toHaveLength(2),
    );
    // The toolbar's button clears both at once.
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Clear filters' })[0]!,
    );
    expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
    expect(location).toHaveTextContent(/^\/approvals\/pending$/);
    const cleared = () =>
      screen.getByRole('searchbox', { name: 'Search by title or number' });
    expect(cleared()).toHaveValue('');
    expect(
      screen.getByRole('button', { name: 'Approval: All approvals' }),
    ).toBeInTheDocument();
    expect(
      calls.filter((call) => call.path === 'approvalFlows/tasks').at(-1)?.query,
    ).not.toHaveProperty('q');

    // So does the empty list's.
    fireEvent.change(cleared(), { target: { value: 'zzz-none' } });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Clear filters' }),
    );
    expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
    expect(cleared()).toHaveValue('');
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
    expect(await screen.findByText('¥12,345.6')).toBeInTheDocument();
    expect(screen.getByText('1,200')).toBeInTheDocument();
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

  it('comes back from a document to the search and the scroll position the list was left at', async () => {
    // jsdom lays nothing out: the list scrolls the document's scrolling element.
    const scroller = { scrollTop: 0 };
    Object.defineProperty(document_(), 'scrollingElement', {
      value: scroller,
      configurable: true,
    });
    try {
      const calls: ApiCall[] = [];
      let revisions = Promise.resolve();
      const answer = async (call: ApiCall) => {
        calls.push(call);
        if (call.path === 'approvalFlows/tasks/counts')
          return { data: { pending: 1, ccUnread: 0 } };
        if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
        if (call.path === 'approvalFlows/tasks')
          return {
            data: [{ task: task(), document: summary(), ui: null }],
            meta: {},
          };
        if (call.path === 'approvalFlows/documents/7')
          return { data: document() };
        if (call.path === 'approvalFlows/documents') await revisions;
        return { data: [], meta: {} };
      };
      const list = await open('/approvals/pending', answer);
      fireEvent.change(
        await screen.findByRole('searchbox', {
          name: 'Search by title or number',
        }),
        { target: { value: 'Berlin' } },
      );
      await waitFor(() =>
        expect(
          calls.filter((call) => call.path === 'approvalFlows/tasks').at(-1)
            ?.query,
        ).toMatchObject({ q: 'Berlin' }),
      );
      scroller.scrollTop = 480;
      fireEvent.click(
        await screen.findByRole('button', { name: 'Trip to Berlin' }),
      );
      await waitFor(() =>
        expect(
          screen.getByRole('status', { name: 'Location' }),
        ).toHaveTextContent(/^\/approvals\/7$/),
      );
      scroller.scrollTop = 0;
      await screen.findByRole('heading', { name: 'Trip to Berlin' });
      fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
      await waitFor(() =>
        expect(
          screen.getByRole('status', { name: 'Location' }),
        ).toHaveTextContent(/^\/approvals\/pending$/),
      );
      expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
      expect(
        screen.getByRole('searchbox', { name: 'Search by title or number' }),
      ).toHaveValue('Berlin');
      await waitFor(() => expect(scroller.scrollTop).toBe(480));

      // Without the cached list, the position waits for the approvals to revise, which stand above the tasks.
      fireEvent.click(screen.getByRole('button', { name: 'Trip to Berlin' }));
      await screen.findByRole('heading', { name: 'Trip to Berlin' });
      list.unmount();
      scroller.scrollTop = 0;
      calls.length = 0;
      let loaded = (): void => undefined;
      revisions = new Promise((resolve) => {
        loaded = resolve;
      });
      await open('/approvals/pending', answer);
      await waitFor(() =>
        expect(calls.map((call) => call.path)).toContain('approvalFlows/tasks'),
      );
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      loaded();
      expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
      await waitFor(() => expect(scroller.scrollTop).toBe(480));
    } finally {
      Reflect.deleteProperty(document_(), 'scrollingElement');
    }
  });

  it("never gives a list's search back to another person signing in in the same tab, nor before it is known who is", async () => {
    const calls: ApiCall[] = [];
    const answer = (call: ApiCall) => {
      calls.push(call);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 1, ccUnread: 0 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/tasks')
        return {
          data: [{ task: task(), document: summary(), ui: null }],
          meta: {},
        };
      if (call.path === 'approvalFlows/documents/7')
        return { data: document() };
      return { data: [], meta: {} };
    };
    const searchbox = () =>
      screen.getByRole('searchbox', { name: 'Search by title or number' });
    const listQueries = () =>
      calls
        .filter((call) => call.path === 'approvalFlows/tasks')
        .map((call) => call.query);
    const leave = async () => {
      const first = await open('/approvals/done', answer);
      fireEvent.change(
        await screen.findByRole('searchbox', {
          name: 'Search by title or number',
        }),
        { target: { value: 'Berlin' } },
      );
      await waitFor(() =>
        expect(listQueries().at(-1)).toMatchObject({ q: 'Berlin' }),
      );
      fireEvent.click(
        await screen.findByRole('button', { name: 'Trip to Berlin' }),
      );
      await screen.findByRole('heading', { name: 'Trip to Berlin' });
      first.unmount();
    };
    try {
      sessionStorage.clear();
      await leave();
      // Someone else signs in in the same tab and opens the same list.
      viewer = '2';
      calls.length = 0;
      const other = await open('/approvals/done', answer);
      expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
      expect(searchbox()).toHaveValue('');
      expect(listQueries().length).toBeGreaterThan(0);
      expect(listQueries().every((query) => !('q' in query))).toBe(true);
      other.unmount();
      // While nobody is known to be signed in, the list neither restores nor uses up what was left.
      viewer = undefined;
      const unsettled = await open('/approvals/done', answer);
      await waitFor(() => expect(searchbox()).toHaveValue(''));
      unsettled.unmount();
      // The person who left it still gets it back.
      viewer = '1';
      calls.length = 0;
      await open('/approvals/done', answer);
      await waitFor(() => expect(searchbox()).toHaveValue('Berlin'));
      expect(listQueries().every((query) => query['q'] === 'Berlin')).toBe(
        true,
      );
    } finally {
      viewer = '1';
      sessionStorage.clear();
    }
  });

  it('comes back from a document to the page of what I started it was opened from', async () => {
    const calls: ApiCall[] = [];
    await open('/approvals/mine', (call) => {
      calls.push(call);
      if (call.path === 'approvalFlows/tasks/counts')
        return { data: { pending: 0, ccUnread: 0 } };
      if (call.path === 'approvalFlows/tasks/groups') return { data: GROUPS };
      if (call.path === 'approvalFlows/documents')
        return {
          data: [summary()],
          meta: { total: 41, page: Number(call.query['page']), pageSize: 20 },
        };
      if (call.path === 'approvalFlows/documents/7')
        return { data: document() };
      return { data: [], meta: {} };
    });
    expect(await screen.findByText('Trip to Berlin')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    expect(
      await screen.findByText('Page 2 of 3, 41 approvals'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Trip to Berlin' }));
    await waitFor(() =>
      expect(
        screen.getByRole('status', { name: 'Location' }),
      ).toHaveTextContent(/^\/approvals\/7$/),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(
      await screen.findByText('Page 2 of 3, 41 approvals'),
    ).toBeInTheDocument();
    expect(
      calls.filter((call) => call.path === 'approvalFlows/documents').at(-1)
        ?.query,
    ).toMatchObject({ page: '2' });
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
    expect(screen.getByRole('textbox', { name: 'Comment' })).toBeEnabled();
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
    expect(breadcrumb).toHaveTextContent(
      'Approvals / Delegated tasks / Approval',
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
        'Approvals / Delegated tasks / Approval',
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
  it('keeps two buttons at the bottom, the main one last, and the rest under More (ui.detail.mobile)', async () => {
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
      expect(visible).toEqual(['More', 'Approve']);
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

  it('keeps Terminate under More even beside a single other button', async () => {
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
              actions: { ...document().actions, terminate: true, manage: true },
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
      ).toEqual(['More', 'Approve']);
      expect(screen.queryByRole('button', { name: 'Terminate' })).toBeNull();
      fireEvent.click(within(bar).getByRole('button', { name: 'More' }));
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
    return <button type='button'>Print {document.id}</button>;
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
    const control = await screen.findByRole('button', { name: 'Print 7' });
    expect(control.closest('header')).not.toBeNull();
    // The detail actions keep their place in the more-actions menu.
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    expect(
      await screen.findByRole('menuitem', { name: 'Export records' }),
    ).toBeTruthy();
  });

  it('leaves the header control out while the document has no run', async () => {
    renderDocument(document({ run: null }));
    await screen.findByText('#7');
    expect(screen.queryByRole('button', { name: 'Print 7' })).toBeNull();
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
        '/approvals/pending',
      ),
    );
    expect(rendered.toasts().map((toast) => toast.title)).toContain(
      'Request discarded',
    );
  });

  it.each([
    [true, '/approvals/pending'],
    [false, '/approvals/mine'],
  ])(
    'opens the list that shows the draft after saving it (started by a plugin: %s)',
    async (pluginDraft, path) => {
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
        expect(screen.getByLabelText('Location')).toHaveTextContent(path),
      );
      expect(rendered.toasts().map((toast) => toast.title)).toContain(
        'Draft saved',
      );
    },
  );
});
