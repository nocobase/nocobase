import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { useEffect } from 'react';
import { Outlet, Route, Routes, useLocation, useNavigate } from 'react-router';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import {
  realtimeClientToken,
  type RealtimeWatchOptions,
} from '@nocobase/app-client';
import {
  AuthenticationProvider,
  authenticationClientToken,
  type AuthClient,
} from '@nocobase/app-plugin-authentication/client';
import type { TaskBody } from '@nocobase/app-plugin-notification-example/realtime';
import { RouteDialog } from '../../client/components/route-dialog.js';
import plugin from '../../client/index.js';
import Business from '../../client/pages/business/index.js';
import Tasks from '../../client/pages/business/tasks.js';
import TaskCreate from '../../client/pages/business/task-create.js';
import TaskDetail from '../../client/pages/business/task-detail.js';
import Exports from '../../client/pages/business/exports.js';

/** The browser's Back button. */
let goBack: () => void;
function Location() {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    goBack = () => void navigate(-1);
  });
  return (
    <output aria-label='location'>
      {location.pathname}
      {location.search}
    </output>
  );
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
async function setup(
  route = '/realtime-example?example=1',
  initialTask?: TaskBody,
) {
  let task: TaskBody | undefined = initialTask;
  let rejectList = false;
  let rejectWrite = 0;
  let rejectCreate = false;
  let heldCreate: Promise<void> | undefined;
  let denyDetail = false;
  const writes: unknown[] = [];
  const watches = new Set<RealtimeWatchOptions<unknown>>();
  const view = await renderWithApp(
    <AuthenticationProvider>
      <Routes>
        <Route path='/realtime-example' element={<Business />}>
          <Route path='exports' element={<Exports />} />
          <Route path='tasks' element={<Tasks />}>
            <Route path='new' element={<TaskCreate />} />
            <Route path=':taskId' element={<TaskDetail />} />
          </Route>
        </Route>
      </Routes>
      <Location />
    </AuthenticationProvider>,
    {
      plugins: [plugin()],
      namespace: '@nocobase/app-plugin-realtime-example',
      route,
      services(app) {
        app.container.instance(authenticationClientToken, {
          getSession: async () => ({
            data: { user: { id: 'alice' }, session: { id: 'fixture' } },
          }),
        } as unknown as AuthClient);
        const realtime = app.container.resolve(realtimeClientToken);
        vi.spyOn(realtime, 'watch').mockImplementation(
          (_topic, options = {}) => {
            watches.add(options);
            return {
              state: 'ready',
              retry() {},
              close() {
                watches.delete(options);
              },
            };
          },
        );
      },
      fetch: answerApi(async ({ path, method, json }) => {
        if (path === 'realtimeExample/exports') {
          if (method === 'POST')
            return Response.json(
              {
                data: {
                  id: 'export-one',
                  status: 'queued',
                  processed: 0,
                  total: 0,
                  createdAt: '2026-10-18T12:00:00Z',
                  finishedAt: null,
                  reason: null,
                },
              },
              { status: 202 },
            );
          if (rejectList)
            return Response.json(
              { error: { reason: 'UNAVAILABLE' } },
              { status: 500 },
            );
          return { data: [] };
        }
        if (path === 'notificationExample/assignees')
          return { data: [{ id: 'alice', name: 'Alice' }] };
        if (path === 'notificationExample/tasks' && method === 'GET') {
          if (rejectList)
            return Response.json(
              { error: { reason: 'UNAVAILABLE' } },
              { status: 500 },
            );
          return {
            data: task ? [task] : [],
            meta: { page: 1, pageSize: 30, total: task ? 1 : 0 },
          };
        }
        if (path === 'notificationExample/tasks' && method === 'POST') {
          if (heldCreate) await heldCreate;
          if (rejectCreate)
            return Response.json(
              { error: { reason: 'UNAVAILABLE' } },
              { status: 500 },
            );
          writes.push(json);
          const input = json as {
            title: string;
            description: string;
            assigneeId: string;
          };
          task = {
            id: 'task-one',
            ...input,
            status: 'open',
            creatorId: 'alice',
            creator: { id: 'alice', name: 'Alice' },
            assignee: { id: 'alice', name: 'Alice' },
            createdAt: '2026-10-18T12:00:00Z',
            updatedAt: '2026-10-18T12:00:00Z',
          };
          return Response.json({ data: task }, { status: 201 });
        }
        if (path === 'notificationExample/tasks/task-one') {
          if (denyDetail)
            return Response.json(
              { error: { reason: 'TASK_ACCESS_DENIED' } },
              { status: 403 },
            );
          if (method === 'PATCH') {
            if (rejectWrite)
              return Response.json(
                { error: { reason: 'DENIED' } },
                { status: rejectWrite },
              );
            writes.push(json);
            task = { ...task!, ...(json as object) };
          }
          return { data: task };
        }
        throw new Error(`Unexpected API request: ${method} ${path}`);
      }),
    },
  );
  return {
    view,
    writes,
    failList(value: boolean) {
      rejectList = value;
    },
    denyWrite(status: number) {
      rejectWrite = status;
    },
    /** Holds the next create until the returned function is called. */
    holdCreate() {
      let release!: () => void;
      heldCreate = new Promise((resolve) => {
        release = resolve;
      });
      return release;
    },
    failCreate(value: boolean) {
      rejectCreate = value;
    },
    revoke() {
      denyDetail = true;
      task = undefined;
      for (const watch of watches) watch.onReady?.();
    },
  };
}
it('validates the routed form, preserves failed input, then updates the board and submits only the status', async () => {
  const test = await setup();
  const user = userEvent.setup();
  await screen.findByText('No tasks yet');
  expect(screen.getByLabelText('location')).toHaveTextContent(
    '/realtime-example/tasks?example=1',
  );
  await user.click(screen.getByRole('link', { name: 'New task' }));
  const dialog = await screen.findByRole('dialog');
  await waitFor(() =>
    expect(
      within(dialog).getByRole('button', { name: 'Create', exact: true }),
    ).toBeEnabled(),
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Create', exact: true }),
  );
  const title = within(dialog).getByRole('textbox', { name: 'Title' });
  const description = within(dialog).getByRole('textbox', {
    name: 'Description',
  });
  for (const control of [
    title,
    description,
    within(dialog).getByRole('combobox', { name: 'Assignee' }),
  ])
    expect(control).toHaveAttribute('aria-required', 'true');
  expect(title).toHaveFocus();
  await user.type(title, 'Review launch');
  await user.type(description, 'Verify release notes');
  test.failCreate(true);
  await user.click(
    within(dialog).getByRole('button', { name: 'Create', exact: true }),
  );
  await within(dialog).findByText('The request failed. Please try again.');
  expect(title).toHaveValue('Review launch');
  test.failCreate(false);
  test.failList(true);
  await user.click(
    within(dialog).getByRole('button', { name: 'Create', exact: true }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  await screen.findByRole('link', { name: 'Review launch' });
  expect(test.writes).toEqual([
    {
      title: 'Review launch',
      description: 'Verify release notes',
      assigneeId: 'alice',
    },
  ]);
  await user.click(screen.getByRole('button', { name: 'Start', exact: true }));
  await screen.findByRole('button', { name: 'Complete', exact: true });
  expect(
    within(screen.getByRole('region', { name: 'In progress' })).getByRole(
      'link',
      { name: 'Review launch' },
    ),
  ).toBeInTheDocument();
  test.failList(false);
  expect(test.writes[1]).toEqual({ status: 'in-progress' });
  await user.click(screen.getByRole('link', { name: 'Review launch' }));
  const detail = await screen.findByRole('dialog');
  await within(detail).findByText('Verify release notes');
  await act(async () => {
    test.revoke();
  });
  await within(detail).findByText(
    'You no longer have access to this task. Close it and check with its creator.',
  );
  expect(
    within(detail).queryByText('Verify release notes'),
  ).not.toBeInTheDocument();
  expect(
    within(detail).queryByRole('button', { name: 'Retry' }),
  ).not.toBeInTheDocument();
  await screen.findByText('No tasks yet');
});

it.each(['Escape', 'Cancel', 'Close'])(
  'asks before %s discards a new task that has input',
  async (way) => {
    await setup();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('link', { name: 'New task' }));
    const leave = async () => {
      const dialog = screen.getByRole('dialog', { name: 'New task' });
      if (way === 'Escape') await user.keyboard('{Escape}');
      else await user.click(within(dialog).getByRole('button', { name: way }));
    };
    const title = await screen.findByRole('textbox', { name: 'Title' });
    await user.type(title, 'Review launch');
    await leave();
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Keep editing',
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(title).toHaveValue('Review launch');
    await leave();
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Discard changes',
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  },
);

it('keeps a new task open until its save settles, whichever way it is closed, and then shows why it failed', async () => {
  const test = await setup();
  const user = userEvent.setup();
  await user.click(await screen.findByRole('link', { name: 'New task' }));
  const title = await screen.findByRole('textbox', { name: 'Title' });
  await user.type(title, 'Review launch');
  await user.type(
    screen.getByRole('textbox', { name: 'Description' }),
    'Check the plan',
  );
  const dialog = screen.getByRole('dialog', { name: 'New task' });
  test.failCreate(true);
  const release = test.holdCreate();
  await user.click(within(dialog).getByRole('button', { name: 'Create' }));
  await user.click(within(dialog).getByRole('button', { name: 'Close' }));
  await user.keyboard('{Escape}');
  await act(async () => goBack());
  await waitFor(() =>
    expect(screen.getByLabelText('location')).toHaveTextContent('/tasks/new'),
  );
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(dialog).toBeInTheDocument();
  await act(async () => release());
  expect(await within(dialog).findByRole('alert')).toBeVisible();
  expect(title).toHaveValue('Review launch');
});

it('keeps a dialog open until a form inside reports that its save settled', async () => {
  const user = userEvent.setup();
  await renderWithApp(
    <Routes>
      <Route path='/orders' element={<Outlet />}>
        <Route
          path='edit'
          element={
            <RouteDialog title='Edit'>
              <form aria-label='Edit form' />
            </RouteDialog>
          }
        />
      </Route>
    </Routes>,
    {
      plugins: [plugin()],
      namespace: '@nocobase/app-plugin-realtime-example',
      route: '/orders/edit',
    },
  );
  const dialog = await screen.findByRole('dialog', { name: 'Edit' });
  const close = () => within(dialog).getByRole('button', { name: 'Close' });
  // What a `FeedbackForm` announces around its save.
  const announce = (phase: 'start' | 'end') =>
    fireEvent(
      within(dialog).getByRole('form', { name: 'Edit form' }),
      new CustomEvent('nocobase:form-submit', {
        bubbles: true,
        detail: { phase },
      }),
    );
  announce('start');
  await user.click(close());
  await user.keyboard('{Escape}');
  expect(dialog).toBeInTheDocument();
  announce('end');
  await user.click(close());
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
});

const initialTask: TaskBody = {
  id: 'task-one',
  title: 'Confidential renewal',
  description: 'Private customer terms',
  status: 'open',
  creatorId: 'alice',
  assigneeId: 'alice',
  creator: { id: 'alice', name: 'Alice' },
  assignee: { id: 'alice', name: 'Alice' },
  createdAt: '2026-10-18T12:00:00Z',
  updatedAt: '2026-10-18T12:00:00Z',
};
it.each([401, 403, 404])(
  'clears a task after authoritative write denial %s even when refresh fails',
  async (status) => {
    const test = await setup('/realtime-example/tasks/task-one', initialTask);
    await screen.findByText('Private customer terms');
    const dialog = screen.getByRole('dialog');
    test.denyWrite(status);
    test.failList(true);
    await userEvent
      .setup()
      .click(
        within(dialog).getByRole('button', { name: 'Start', exact: true }),
      );
    await waitFor(() =>
      expect(
        within(dialog).queryByText('Private customer terms'),
      ).not.toBeInTheDocument(),
    );
    expect(
      within(dialog).queryByRole('button', { name: 'Start', exact: true }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Confidential renewal' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/demonstration has expired/i),
    ).not.toBeInTheDocument();
  },
);
it('keeps the accepted export visible when the following history refresh fails', async () => {
  const test = await setup('/realtime-example/exports');
  await screen.findByText('No exports yet');
  test.failList(true);
  await userEvent
    .setup()
    .click(screen.getByRole('button', { name: 'Export tasks', exact: true }));
  await screen.findByText('Queued');
  // The queued job has no total yet, so its bar shows no invented 0%.
  expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow');
  await screen.findByText('The request failed. Please try again.');
  expect(screen.queryByText('No exports yet')).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Export tasks', exact: true }),
  ).toBeDisabled();
});
