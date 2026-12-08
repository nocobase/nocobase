import { PageBreadcrumbProvider } from '@nocobase/app-client';
import { resolveAppClientContributions } from '@nocobase/app-client/plugins';
import { Breadcrumbs } from '../../client/components/breadcrumbs.js';
import { RouteTreeProvider } from '../../client/routing/route-context.js';
import applicationRoutes from '../../client/routes.js';
import SkillProjectDetailPage from '../../client/pages/skill-projects/detail.js';
import { answerApi } from '@nocobase/app-testing/client';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { renderSettingsClient } from '../helpers/settings-client.js';
import SkillProjectsPage from '../../client/pages/skill-projects/index.js';
import SkillProjectEditPage from '../../client/pages/skill-projects/edit.js';
import SkillProjectPreview from '../../client/pages/skill-projects/preview.js';
import SkillProjectSettingsPage from '../../client/pages/skill-projects/settings.js';
import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';
import systemEnUS from '../../client/locales/system/en-US.js';
import systemZhCN from '../../client/locales/system/zh-CN.js';

/**
 * The reads beside a test's own: a new project's form reads the settings and a detail reads its exports. Each test
 * answers only the requests it is about.
 */
const renderClient: typeof renderSettingsClient = (ui, options) =>
  renderSettingsClient(ui, {
    ...options,
    fetch: async (input, init) => {
      const request = new Request(input, init);
      const path = new URL(request.url).pathname;
      if (request.method === 'GET' && path.endsWith('/skillProjects/settings'))
        return Response.json({
          data: { defaultStatus: 'planning', exportPrefix: 'project' },
        });
      if (request.method === 'GET' && path.endsWith('/exports'))
        return Response.json({ data: [] });
      return options!.fetch!(request);
    },
  });

const namespace = 'skill-projects-test';
const original = {
  id: 'abc',
  name: 'Alpha',
  status: 'planning',
  dueDate: null,
  description: null,
};
const list = (name = 'Alpha') => ({
  data: [{ ...original, name }],
  meta: { total: 1 },
});
const namespaces = {
  [namespace]: {
    'en-US': async () => ({ default: enUS }),
    'zh-CN': async () => ({ default: zhCN }),
  },
};
const mount = (
  fetch: typeof globalThis.fetch,
  route = '/skill-projects',
  locale = 'en-US',
) =>
  renderClient(
    <Routes>
      <Route path='/skill-projects' element={<SkillProjectsPage />}>
        <Route path='new' element={<SkillProjectEditPage />} />
        <Route path=':projectId/edit' element={<SkillProjectEditPage />} />
      </Route>
    </Routes>,
    { route, namespace, namespaces, locale, fetch },
  );
const detailRoutes = resolveAppClientContributions([
  { packageName: namespace, source: 'application', routes: applicationRoutes },
]).routes;
// A row's Edit sits in its "⋮" actions menu (T1.5).
async function openRowEdit(
  user: Pick<typeof userEvent, 'click'>,
  index = 0,
): Promise<void> {
  // A trigger is ready once it reports its menu closed (.agents/rules/testing.md).
  const triggers = await screen.findAllByRole('button', {
    name: /^Actions for /,
    expanded: false,
  });
  await user.click(triggers[index]!);
  await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
}

const mountDetail = (fetch: typeof globalThis.fetch) =>
  renderClient(
    <Routes>
      <Route
        path='/skill-projects'
        element={
          <RouteTreeProvider routes={detailRoutes}>
            <PageBreadcrumbProvider>
              <Breadcrumbs />
              <SkillProjectsPage />
            </PageBreadcrumbProvider>
          </RouteTreeProvider>
        }
      >
        <Route path=':projectId/details' element={<SkillProjectDetailPage />} />
      </Route>
    </Routes>,
    {
      route: '/skill-projects/abc/details?detailTab=activity',
      namespace,
      namespaces,
      fetch,
    },
  );
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it.each(['fast', 'slow'])(
  'retains rows while covered and on %s cancel refresh, cancelling delayed feedback',
  async (speed) => {
    let reads = 0;
    let finish!: (response: ReturnType<typeof list>) => void;
    const refresh = new Promise<ReturnType<typeof list>>((resolve) => {
      finish = resolve;
    });
    const view = await mount(
      answerApi(({ path }) => {
        if (path === 'skillProjects/abc') return { data: original };
        if (path === 'skillProjects') return ++reads === 1 ? list() : refresh;
        throw new Error(`Unexpected request: ${path}`);
      }),
    );
    await screen.findByText('Alpha');
    // The table stays mounted through the refresh; its own indicator reports the background read.
    const table = screen.getByRole('table');
    await openRowEdit(userEvent);
    await screen.findByRole('textbox', { name: 'Name' });
    vi.useFakeTimers();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(reads).toBe(1);
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(
      screen.queryByRole('status', { name: 'Refreshing' }),
    ).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    });
    expect(reads).toBe(2);
    expect(
      screen.queryByRole('status', { name: 'Refreshing' }),
    ).not.toBeInTheDocument();
    if (speed === 'slow') {
      await act(() => vi.advanceTimersByTimeAsync(299));
      expect(
        screen.queryByRole('status', { name: 'Refreshing' }),
      ).not.toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(1));
      expect(
        screen.getByRole('status', { name: 'Refreshing' }),
      ).toBeInTheDocument();
    }
    await act(async () => {
      finish(list('Fresh Alpha'));
    });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(screen.getByText('Fresh Alpha')).toBeVisible();
    expect(
      screen.queryByRole('status', { name: 'Refreshing' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('table')).toBe(table);
    view.unmount();
  },
);

it('revalidates a corrected name, keeps a rejected draft, and refreshes the list after saving', async () => {
  const user = userEvent.setup();
  let current = original;
  let attempts = 0;
  const writes: unknown[] = [];
  await mount(
    answerApi(({ path, method, json }) => {
      if (path === 'skillProjects') return list(current.name);
      if (path === 'skillProjects/abc' && method === 'PATCH') {
        writes.push(json);
        if (++attempts === 1)
          return Response.json(
            {
              error: {
                status: 'INVALID_ARGUMENT',
                reason: 'REJECTED',
                message: 'Rejected',
              },
            },
            { status: 400 },
          );
        current = { ...original, name: (json as { name: string }).name };
        return { data: current };
      }
      return { data: current };
    }),
  );
  await openRowEdit(user);
  const name = await screen.findByRole('textbox', { name: 'Name' });
  await user.clear(name);
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  expect(await screen.findAllByText('Enter a project name.')).toHaveLength(1);
  expect(writes).toHaveLength(0);
  await user.type(name, 'New Alpha');
  await waitFor(() =>
    expect(screen.queryAllByText('Enter a project name.')).toHaveLength(0),
  );
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(writes).toHaveLength(1));
  expect(name).toHaveValue('New Alpha');
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Save', exact: true }),
    ).toBeEnabled(),
  );
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(await screen.findByText('New Alpha')).toBeVisible();
  expect(writes).toEqual([
    { name: 'New Alpha', status: 'planning', dueDate: null, description: null },
    { name: 'New Alpha', status: 'planning', dueDate: null, description: null },
  ]);
});

it.each([
  ['en-US', enUS.skillProjects],
  ['zh-CN', zhCN.skillProjects],
] as const)(
  'renders an empty list and creates a project in %s',
  async (locale, copy) => {
    let created = false;
    const view = await mount(
      answerApi(({ method, json }) => {
        if (method === 'POST') {
          created = true;
          return { data: { id: 'abc', ...(json as { name: string }) } };
        }
        return {
          data: created ? [original] : [],
          meta: { total: created ? 1 : 0 },
        };
      }),
      '/skill-projects',
      locale,
    );
    expect(await screen.findByText(copy.empty)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: copy.create }));
    await screen.findByRole('textbox', { name: copy.name });
    expect(
      screen.getByRole('button', { name: copy.createAction, exact: true }),
    ).toBeEnabled();
    await userEvent.type(
      screen.getByRole('textbox', { name: copy.name }),
      'Alpha',
    );
    await userEvent.click(
      screen.getByRole('button', { name: copy.createAction, exact: true }),
    );
    expect(await screen.findByText('Alpha')).toBeVisible();
    expect(created).toBe(true);
    expect(view.toasts()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: copy.created.replace('{{name}}', 'Alpha'),
        }),
      ]),
    );
  },
);

it.each([401, 403, 404])(
  'handles an unavailable edit record (%i) without an editable form',
  async (status) => {
    await mount(
      answerApi(() =>
        Response.json(
          {
            error: {
              status: 'NOT_FOUND',
              reason: 'UNAVAILABLE',
              message: 'Unavailable',
            },
          },
          { status },
        ),
      ),
      '/skill-projects/abc/edit',
    );
    await screen.findAllByRole('alert');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Retry' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Save', exact: true }),
    ).not.toBeInTheDocument();
  },
);

it('keeps the original payload/key after an unknown result, asks before closing and applies the saved row before revalidation', async () => {
  const keys: (string | null)[] = [];
  let reads = 0;
  let writes = 0;
  let complete!: () => void;
  let finishRead!: (response: ReturnType<typeof list>) => void;
  const saving = new Promise<void>((resolve) => {
    complete = resolve;
  });
  const refreshed = new Promise<ReturnType<typeof list>>((resolve) => {
    finishRead = resolve;
  });
  const transport = answerApi(async ({ path, method, json }) => {
    if (path === 'skillProjects') return ++reads === 1 ? list() : refreshed;
    if (method !== 'PATCH') return { data: original };
    expect(json).toEqual({
      name: 'Confirmed Alpha',
      status: 'planning',
      dueDate: null,
      description: null,
    });
    if (++writes === 1)
      return Response.json(
        {
          error: {
            status: 'INTERNAL',
            reason: 'LOST_RESPONSE',
            message: 'Unavailable',
          },
        },
        { status: 500 },
      );
    await saving;
    return { data: { ...original, name: 'Confirmed Alpha' } };
  });
  const view = await mount(((request: Request) => {
    if (request.method === 'PATCH')
      keys.push(request.headers.get('Idempotency-Key'));
    return transport(request);
  }) as typeof fetch);
  await openRowEdit(userEvent);
  const name = await screen.findByRole('textbox', { name: 'Name' });
  await userEvent.clear(name);
  await userEvent.type(name, 'Confirmed Alpha');
  await userEvent.click(
    screen.getByRole('button', { name: 'Save', exact: true }),
  );
  await screen.findByText(enUS.skillProjects.uncertain);
  expect(name).toBeDisabled();
  // An unknown outcome never locks the dialog: Cancel asks, and "Keep editing" keeps the input for the retry.
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await screen.findByRole('alertdialog', { name: 'Discard changes?' });
  await userEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
  await waitFor(() =>
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
  );
  expect(name).toHaveValue('Confirmed Alpha');
  const form = name.closest('form')!;
  await act(async () => {
    fireEvent.submit(form);
    fireEvent.submit(form);
  });
  await waitFor(() => expect(writes).toBe(2));
  expect(
    screen.getByRole('button', { name: /^(Save|Saving…)$/u }),
  ).toBeDisabled();
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);
  await act(async () => {
    complete();
  });
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(screen.getByText('Confirmed Alpha')).toBeVisible();
  expect(view.toasts()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        type: 'success',
        title: 'Saved “Confirmed Alpha”.',
      }),
    ]),
  );
  await act(async () => {
    finishRead(list('Confirmed Alpha'));
  });
});

it('shows the list loading state without a create action until the initial read finishes', async () => {
  let finish!: (response: ReturnType<typeof list>) => void;
  const response = new Promise<ReturnType<typeof list>>((resolve) => {
    finish = resolve;
  });
  await mount(answerApi(() => response));
  // The table keeps its headers and toolbar; its body shows ListFeedback's loading state.
  expect(within(screen.getByRole('table')).getByText('Name')).toBeVisible();
  expect(document.querySelector('table [data-slot=loading]')).not.toBeNull();
  expect(
    screen.queryByRole('button', { name: 'Create project' }),
  ).not.toBeInTheDocument();
  await act(async () => {
    finish(list());
  });
  expect(screen.getByText('Alpha')).toBeVisible();
  expect(
    screen.getAllByRole('button', { name: 'Create project' }),
  ).toHaveLength(1);
});

it.each(['cancel', 'save', 'removed', 'lastPageRemoved'])(
  'preserves page 2 and restores focus after %s and the completed return read',
  async (action) => {
    let rows = Array.from({ length: 12 }, (_, index) => ({
      id: `project-${String(index).padStart(2, '0')}`,
      name: `Project ${index + 1}`,
    }));
    let reads = 0;
    let finish!: () => void;
    const refreshed = new Promise<void>((resolve) => {
      finish = resolve;
    });
    await mount(
      answerApi(async ({ path, method, json }) => {
        if (path === 'skillProjects') {
          if (++reads > 1) await refreshed;
          return { data: [...rows], meta: { total: rows.length } };
        }
        if (path === 'skillProjects/summary')
          return { data: { total: rows.length } };
        const id = path.split('/')[1];
        if (method === 'PATCH') {
          rows = rows.map((row) =>
            row.id === id
              ? { ...row, name: (json as { name: string }).name }
              : row,
          );
        }
        return { data: rows.find((row) => row.id === id) };
      }),
    );
    await screen.findByText('Project 1');
    await userEvent.click(
      screen.getByRole('button', { name: 'Go to next page' }),
    );
    expect(screen.getByText('Page 2 of 2')).toBeVisible();
    const opener = (
      await screen.findAllByRole('button', {
        name: /^Actions for /,
        expanded: false,
      })
    )[0]!;
    await userEvent.click(opener);
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Edit' }),
    );
    const name = await screen.findByRole('textbox', { name: 'Name' });
    if (action === 'save') {
      await userEvent.clear(name);
      await userEvent.type(name, 'Renamed project');
      await userEvent.click(
        screen.getByRole('button', { name: 'Save', exact: true }),
      );
    } else {
      if (action === 'lastPageRemoved') rows = rows.slice(0, 10);
      if (action === 'removed')
        rows = rows.filter((row) => row.id !== 'project-10');
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    }
    await waitFor(() => expect(reads).toBe(2));
    await act(async () => {
      finish();
    });
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(
      screen.getByText(
        action === 'lastPageRemoved' ? 'Page 1 of 1' : 'Page 2 of 2',
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        action === 'lastPageRemoved' ? 'Project 1' : 'Project 12',
      ),
    ).toBeVisible();
    if (action === 'save')
      expect(screen.getByText('Renamed project')).toBeVisible();
    await waitFor(() =>
      expect(
        action === 'removed' || action === 'lastPageRemoved'
          ? screen.getByRole('region', { name: 'Projects' })
          : opener,
      ).toHaveFocus(),
    );
  },
);

it('returns a direct edit link to a stable page focus target', async () => {
  let reads = 0;
  await mount(
    answerApi(({ path }) => {
      if (path === 'skillProjects') {
        reads += 1;
        return list();
      }
      return { data: original };
    }),
    '/skill-projects/abc/edit',
  );
  await screen.findByRole('textbox', { name: 'Name' });
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await screen.findByText('Alpha');
  expect(reads).toBe(1);
  await waitFor(() =>
    expect(screen.getByRole('region', { name: 'Projects' })).toHaveFocus(),
  );
});

/** The route dialog's own "Discard changes?" copy, which the edit dialog asks through its `dirty`. */
function dirtyCopy(locale: typeof enUS) {
  return {
    discard: locale['routeOverlay.discardTitle'],
    keepEditing: locale['routeOverlay.keepEditing'],
    discardAction: locale['routeOverlay.discard'],
  };
}

it.each([
  ['en-US', { ...enUS.skillProjects, ...dirtyCopy(enUS) }],
  ['zh-CN', { ...zhCN.skillProjects, ...dirtyCopy(zhCN) }],
] as const)(
  'confirms dirty cancellation and Escape in %s without losing the draft on rejection',
  async (locale, copy) => {
    const nativeConfirm = vi.spyOn(window, 'confirm');
    await mount(
      answerApi(({ path }) =>
        path === 'skillProjects' ? list() : { data: original },
      ),
      '/skill-projects/abc/edit',
      locale,
    );
    const name = await screen.findByRole('textbox', { name: copy.name });
    await userEvent.type(name, ' draft');
    await userEvent.click(screen.getByRole('button', { name: copy.cancel }));
    expect(
      await screen.findByRole('alertdialog', { name: copy.discard }),
    ).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', { name: copy.keepEditing }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(name).toHaveValue('Alpha draft');
    await userEvent.keyboard('{Escape}');
    await screen.findByRole('alertdialog', { name: copy.discard });
    await userEvent.click(
      screen.getByRole('button', { name: copy.discardAction }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(await screen.findByText('Alpha')).toBeVisible();
    expect(nativeConfirm).not.toHaveBeenCalled();
  },
);

it('keeps a consistent frame across held loading, retryable error and recovery', async () => {
  let finish!: () => void;
  let reads = 0;
  const held = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await mount(
    answerApi(async ({ path }) => {
      if (path === 'skillProjects') return list();
      if (++reads === 1) {
        await held;
        return Response.json(
          {
            error: {
              status: 'INTERNAL',
              reason: 'UNAVAILABLE',
              message: 'Unavailable',
            },
          },
          { status: 500 },
        );
      }
      return { data: original };
    }),
    '/skill-projects/abc/edit',
  );
  expect(screen.getByRole('dialog')).toHaveClass('sm:max-w-md');
  expect(
    screen.getByRole('dialog').querySelector('[data-slot=loading]'),
  ).not.toBeNull();
  await act(async () => {
    finish();
  });
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveAttribute('data-slot', 'alert');
  expect(screen.getByRole('dialog')).toHaveClass('sm:max-w-md');
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await screen.findByRole('textbox', { name: 'Name' });
  expect(screen.getByRole('dialog')).toHaveClass('sm:max-w-md');
});

it.each([
  ['en-US', enUS.skillProjects, systemEnUS],
  ['zh-CN', zhCN.skillProjects, systemZhCN],
] as const)(
  'shows localized list error recovery for 401/403/500 in %s',
  async (locale, copy, system) => {
    for (const status of [401, 403, 500]) {
      let failed = true;
      const view = await mount(
        answerApi(() =>
          failed
            ? Response.json(
                {
                  error: {
                    status: 'INTERNAL',
                    reason: 'UNAVAILABLE',
                    message: 'Unavailable',
                  },
                },
                { status },
              )
            : list(),
        ),
        '/skill-projects',
        locale,
      );
      // The table body shows ListFeedback's state; its recovery action sits in the toolbar.
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(
        system.listFeedback[
          status === 401
            ? 'unauthenticated'
            : status === 403
              ? 'forbidden'
              : 'failed'
        ],
      );
      expect(
        screen.queryByRole('button', { name: copy.create }),
      ).not.toBeInTheDocument();
      if (status === 500) {
        failed = false;
        await userEvent.click(
          screen.getByRole('button', { name: system.listFeedback.retry }),
        );
        expect(await screen.findByText('Alpha')).toBeVisible();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      } else {
        expect(
          screen.queryByRole('button', { name: system.listFeedback.retry }),
        ).not.toBeInTheDocument();
        if (status === 401)
          expect(
            screen.getByRole('button', { name: system.listFeedback.signIn }),
          ).toHaveAttribute('href', '/login');
      }
      view.unmount();
    }
  },
);

it.each(['create', 'edit'])(
  'restores an uncertain %s after remount by matching the original input and key',
  async (operation) => {
    const create = operation === 'create';
    const route = create ? '/skill-projects/new' : '/skill-projects/abc/edit';
    const method = create ? 'POST' : 'PATCH';
    const action = create ? 'Create' : 'Save';
    const keys: (string | null)[] = [];
    let writes = 0;
    const transport = answerApi(({ path, method: verb, json }) => {
      if (verb === method) {
        expect(json).toEqual({
          name: 'Pending project',
          status: 'planning',
          dueDate: null,
          description: null,
        });
        if (++writes === 1)
          return Response.json(
            {
              error: {
                status: 'INTERNAL',
                reason: 'LOST_RESPONSE',
                message: 'Unavailable',
              },
            },
            { status: 500 },
          );
        return { data: { ...original, name: 'Pending project' } };
      }
      return path === 'skillProjects' ? list() : { data: original };
    });
    const fetch = ((request: Request) => {
      if (request.method === method)
        keys.push(request.headers.get('Idempotency-Key'));
      return transport(request);
    }) as typeof globalThis.fetch;
    const first = await mount(fetch, route);
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await userEvent.clear(name);
    await userEvent.type(name, ' Pending project ');
    await userEvent.click(
      screen.getByRole('button', { name: action, exact: true }),
    );
    await screen.findByText(enUS.skillProjects.uncertain);
    expect(name).toBeDisabled();
    first.unmount();
    await mount(fetch, route);
    const restored = await screen.findByRole('textbox', { name: 'Name' });
    await screen.findByText(enUS.skillProjects.restoreInput);
    expect(restored).toBeEnabled();
    // Neither the controller nor this feature stores form values in the session.
    expect(JSON.stringify(window.sessionStorage)).not.toContain(
      'Pending project',
    );
    await userEvent.clear(restored);
    await userEvent.type(restored, 'Different project');
    await userEvent.click(
      screen.getByRole('button', { name: action, exact: true }),
    );
    await screen.findByText(enUS.skillProjects.restoreInput);
    expect(writes).toBe(1);
    expect(restored).toBeEnabled();
    await userEvent.clear(restored);
    await userEvent.type(restored, ' Pending project ');
    await userEvent.click(
      screen.getByRole('button', { name: action, exact: true }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(writes).toBe(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
  },
);

it.each([
  ['PROJECT_UPDATE_NOT_APPLIED', enUS.skillProjects.notAppliedGone],
  ['PROJECT_UPDATE_COMMITTED_RECORD_MISSING', enUS.skillProjects.committedGone],
])(
  'releases a pending edit only after the server confirms %s',
  async (reason, message) => {
    let writes = 0;
    await mount(
      answerApi(({ path, method }) => {
        if (method === 'PATCH') {
          const status = ++writes === 1 ? 500 : 404;
          return Response.json(
            {
              error: {
                status: status === 500 ? 'INTERNAL' : 'NOT_FOUND',
                reason: status === 500 ? 'LOST_RESPONSE' : reason,
                message: 'Unavailable',
              },
            },
            { status },
          );
        }
        return path === 'skillProjects'
          ? { data: [], meta: { total: 0 } }
          : { data: original };
      }),
      '/skill-projects/abc/edit',
    );
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await userEvent.type(name, ' changed');
    await userEvent.click(
      screen.getByRole('button', { name: 'Save', exact: true }),
    );
    await screen.findByText(enUS.skillProjects.uncertain);
    await userEvent.click(
      screen.getByRole('button', { name: 'Save', exact: true }),
    );
    await screen.findByText(message);
    expect(
      screen.getByRole('button', { name: 'Save', exact: true }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    expect(
      Object.keys(window.sessionStorage).filter((key) =>
        key.startsWith('nocobase:submission:'),
      ),
    ).toEqual([]);
    // The typed input is still there to lose although it can no longer be saved, so leaving asks first.
    await userEvent.keyboard('{Escape}');
    const prompt = await screen.findByRole('alertdialog', {
      name: 'Discard changes?',
    });
    await userEvent.click(
      within(prompt).getByRole('button', { name: 'Discard' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(await screen.findByText(enUS.skillProjects.empty)).toBeVisible();
    expect(writes).toBe(2);
  },
);

it('keeps a retryable pending operation after an ordinary recovery 404 without claiming an outcome', async () => {
  let writes = 0;
  await mount(
    answerApi(({ path, method }) => {
      if (method === 'PATCH') {
        if (++writes === 3) return { data: original };
        const status = writes === 1 ? 500 : 404;
        return Response.json(
          {
            error: {
              status: status === 500 ? 'INTERNAL' : 'NOT_FOUND',
              reason: status === 500 ? 'LOST_RESPONSE' : 'PROJECT_NOT_FOUND',
              message: 'Unavailable',
            },
          },
          { status },
        );
      }
      return path === 'skillProjects' ? list() : { data: original };
    }),
    '/skill-projects/abc/edit',
  );
  await screen.findByRole('textbox', { name: 'Name' });
  await userEvent.click(
    screen.getByRole('button', { name: 'Save', exact: true }),
  );
  await screen.findByText(enUS.skillProjects.uncertain);
  await userEvent.click(
    screen.getByRole('button', { name: 'Save', exact: true }),
  );
  await waitFor(() => expect(writes).toBe(2));
  expect(screen.queryByText(enUS.skillProjects.gone)).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Save', exact: true }),
    ).toBeEnabled(),
  );
  expect(
    Object.keys(window.sessionStorage).some((key) =>
      key.startsWith('nocobase:submission:'),
    ),
  ).toBe(true);
  await userEvent.click(
    screen.getByRole('button', { name: 'Save', exact: true }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(writes).toBe(3);
});

it.each(['Cancel', 'Close', 'Escape', 'backdrop', 'back'] as const)(
  'asks before leaving through %s after a failed save with an unknown outcome, and discarding leaves',
  async (way) => {
    let writes = 0;
    let back!: () => void;
    function HistoryBack() {
      const navigate = useNavigate();
      back = () => void navigate(-1);
      return null;
    }
    await renderClient(
      <>
        <Routes>
          <Route path='/skill-projects' element={<SkillProjectsPage />}>
            <Route path=':projectId/edit' element={<SkillProjectEditPage />} />
          </Route>
        </Routes>
        <HistoryBack />
      </>,
      {
        route: '/skill-projects',
        namespace,
        namespaces,
        fetch: answerApi(({ path, method }) => {
          if (method === 'PATCH') {
            writes += 1;
            return Response.json(
              {
                error: {
                  status: 'INTERNAL',
                  reason: 'LOST_RESPONSE',
                  message: 'Unavailable',
                },
              },
              { status: 500 },
            );
          }
          return path === 'skillProjects' ? list() : { data: original };
        }),
      },
    );
    await screen.findByText('Alpha');
    await openRowEdit(userEvent);
    const name = await screen.findByRole('textbox', { name: 'Name' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Renamed Alpha');
    await userEvent.click(
      screen.getByRole('button', { name: 'Save', exact: true }),
    );
    await screen.findByText(enUS.skillProjects.uncertain);
    expect(writes).toBe(1);
    const leave = async () => {
      if (way === 'Escape') await userEvent.keyboard('{Escape}');
      else if (way === 'back') act(() => back());
      else if (way === 'backdrop')
        await userEvent.click(
          screen
            .getByRole('dialog', { name: 'Edit project' })
            .closest('[data-base-ui-portal]')!
            .querySelector(':scope > [data-slot="dialog-overlay"]')!,
        );
      else await userEvent.click(screen.getByRole('button', { name: way }));
    };
    await leave();
    await screen.findByRole('alertdialog', {
      name: enUS['routeOverlay.discardTitle'],
    });
    await userEvent.click(
      screen.getByRole('button', { name: enUS['routeOverlay.keepEditing'] }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('dialog', { name: 'Edit project' })).toBeVisible();
    expect(name).toHaveValue('Renamed Alpha');
    await leave();
    await userEvent.click(
      await screen.findByRole('button', {
        name: enUS['routeOverlay.discard'],
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Edit project' }),
      ).not.toBeInTheDocument(),
    );
    expect(writes).toBe(1);
  },
);

it('keeps a default list parent while a directly opened record loads, then names the record', async () => {
  let finish!: (value: { data: typeof original }) => void;
  const pending = new Promise<{ data: typeof original }>((resolve) => {
    finish = resolve;
  });
  const view = await mountDetail(
    answerApi(({ path }) => (path === 'skillProjects/abc' ? pending : list())),
  );
  const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });
  expect(trail).toHaveTextContent('Projects');
  expect(trail).toHaveTextContent('Project details');
  expect(
    screen.getByRole('link', { name: 'Back to Projects' }),
  ).toHaveAttribute('href', '/skill-projects');
  await act(async () => {
    finish({ data: original });
  });
  await screen.findByRole('heading', { name: 'Alpha' });
  expect(trail).toHaveTextContent('Alpha');
  view.unmount();
});

it('returns to the same list page after a reloaded edit is saved, without detail parameters (mobile.md M2.3)', async () => {
  function LocationProbe() {
    const location = useLocation();
    return (
      <output data-testid='location'>
        {location.pathname + location.search}
      </output>
    );
  }
  const user = userEvent.setup();
  const writes: unknown[] = [];
  let current = original;
  // A fresh shell at the edit URL is what a reload leaves: no recorded visit to the list.
  await renderClient(
    <Routes>
      <Route
        path='/skill-projects'
        element={
          <RouteTreeProvider routes={detailRoutes}>
            <PageBreadcrumbProvider>
              <Breadcrumbs />
              <LocationProbe />
              <SkillProjectsPage />
            </PageBreadcrumbProvider>
          </RouteTreeProvider>
        }
      >
        <Route path=':projectId/details' element={<SkillProjectDetailPage />}>
          <Route path='edit' element={<SkillProjectEditPage />} />
        </Route>
      </Route>
    </Routes>,
    {
      route:
        '/skill-projects/abc/details/edit?page=2&pageSize=20&detailTab=activity',
      namespace,
      namespaces,
      fetch: answerApi(({ path, method, json }) => {
        if (path === 'skillProjects') return list(current.name);
        if (method === 'PATCH') {
          writes.push(json);
          current = { ...original, name: (json as { name: string }).name };
        }
        return { data: current };
      }),
    },
  );
  const name = await screen.findByRole('textbox', { name: 'Name' });
  await user.clear(name);
  await user.type(name, 'Saved Alpha');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/skill-projects/abc/details?page=2&pageSize=20&detailTab=activity',
    ),
  );
  expect(writes).toEqual([
    {
      name: 'Saved Alpha',
      status: 'planning',
      dueDate: null,
      description: null,
    },
  ]);
  const back = screen.getByRole('link', { name: 'Back to Projects' });
  expect(back).toHaveAttribute('href', '/skill-projects?page=2&pageSize=20');
  expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute(
    'href',
    '/skill-projects?page=2&pageSize=20',
  );
  await user.click(back);
  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent(
      /^\/skill-projects\?page=2&pageSize=20$/u,
    ),
  );
});

it.each([403, 404, 500])(
  'keeps its parent and fallback title after record error %s',
  async (status) => {
    const view = await mountDetail(
      answerApi(({ path }) =>
        path === 'skillProjects/abc'
          ? Response.json(
              {
                error: {
                  status: 'NOT_FOUND',
                  reason: 'TEST_RECORD_ERROR',
                  message: 'Test record error',
                },
              },
              { status },
            )
          : list(),
      ),
    );
    await screen.findByRole('alert');
    expect(
      screen.getByRole('navigation', { name: 'Breadcrumb' }),
    ).toHaveTextContent('Project details');
    expect(
      screen.getByRole('link', { name: 'Back to Projects' }),
    ).toHaveAttribute('href', '/skill-projects');
    expect(
      screen.queryByRole('heading', { name: 'Alpha' }),
    ).not.toBeInTheDocument();
    view.unmount();
  },
);

it('shows each status as a badge, filters by status and clears the filters', async () => {
  const rows = [
    { id: 'a', name: 'Alpha', status: 'planning' },
    { id: 'b', name: 'Beta', status: 'active' },
    { id: 'c', name: 'Gamma', status: 'done' },
  ];
  const queries: Record<string, unknown>[] = [];
  const user = userEvent.setup();
  await mount(
    answerApi(({ path, query }) => {
      if (path === 'skillProjects/summary') return { data: { total: 3 } };
      if (path !== 'skillProjects')
        throw new Error(`Unexpected request: ${path}`);
      queries.push({ ...query });
      const data = rows.filter(
        (row) =>
          (!query?.status || row.status === query.status) &&
          row.name.includes(String(query?.q ?? '')),
      );
      return { data, meta: { total: data.length } };
    }),
  );
  const table = await screen.findByRole('table');
  for (const [name, label] of [
    ['Alpha', 'Planning'],
    ['Beta', 'Active'],
    ['Gamma', 'Done'],
  ]) {
    const row = within(table).getByRole('row', { name: new RegExp(name) });
    expect(within(row).getByText(label)).toBeVisible();
  }
  expect(
    screen.queryByRole('button', { name: 'Clear filters' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('combobox', { name: 'Status' }));
  await user.click(await screen.findByRole('option', { name: 'Active' }));
  await waitFor(() =>
    expect(
      screen.queryByRole('link', { name: 'Alpha' }),
    ).not.toBeInTheDocument(),
  );
  expect(screen.getByRole('link', { name: 'Beta' })).toBeVisible();
  expect(queries.at(-1)).toMatchObject({ status: 'active' });
  // A filter that matches nothing keeps the toolbar and offers Clear filters.
  await user.type(
    screen.getByRole('searchbox', { name: 'Search projects' }),
    'Gamma{Enter}',
  );
  expect(await screen.findByText('No results')).toBeVisible();
  await user.click(
    screen.getAllByRole('button', { name: 'Clear filters' })[0]!,
  );
  expect(await screen.findByRole('link', { name: 'Gamma' })).toBeVisible();
  expect(queries.at(-1)).toEqual({});
  expect(
    screen.getByRole('searchbox', { name: 'Search projects' }),
  ).toHaveValue('');
  expect(
    screen.queryByRole('button', { name: 'Clear filters' }),
  ).not.toBeInTheDocument();
});

it('shows each project as a card with its detail link and edit action on a phone', async () => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  try {
    await mount(
      answerApi(({ path }) => {
        if (path === 'skillProjects') return list();
        if (path === 'skillProjects/abc') return { data: original };
        throw new Error(`Unexpected request: ${path}`);
      }),
      '/skill-projects?page=1',
    );
    const card = (await screen.findAllByRole('listitem'))[0]!;
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(card).toHaveTextContent('Alpha');
    expect(within(card).getByText('Planning')).toBeVisible();
    // Search, the Filters sheet and the Sort menu share the toolbar row (mobile.md M4.1).
    const toolbar = screen
      .getByRole('searchbox', { name: 'Search projects' })
      .closest('[data-slot=data-table-toolbar]') as HTMLElement;
    expect(
      within(toolbar).getByRole('button', { name: 'Filters' }),
    ).toBeVisible();
    expect(within(toolbar).getByRole('button', { name: 'Sort' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Alpha' })).toHaveAttribute(
      'href',
      expect.stringContaining('/skill-projects/abc/details'),
    );
    await openRowEdit(userEvent);
    expect(await screen.findByRole('textbox', { name: 'Name' })).toHaveValue(
      'Alpha',
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

it('asks before browser back leaves a dirty edit dialog, as Cancel and Escape do', async () => {
  // Browser back (the phone's back gesture) never calls the dialog's beforeClose; the page's navigation guard asks.
  let back!: () => void;
  function HistoryBack() {
    const navigate = useNavigate();
    back = () => void navigate(-1);
    return null;
  }
  await renderClient(
    <>
      <Routes>
        <Route path='/skill-projects' element={<SkillProjectsPage />}>
          <Route path=':projectId/edit' element={<SkillProjectEditPage />} />
        </Route>
      </Routes>
      <HistoryBack />
    </>,
    {
      route: '/skill-projects?page=1',
      namespace,
      namespaces,
      fetch: answerApi(({ path }) =>
        path === 'skillProjects' ? list() : { data: original },
      ),
    },
  );
  await screen.findByText('Alpha');
  await openRowEdit(userEvent);
  const name = await screen.findByRole('textbox', { name: 'Name' });
  await userEvent.type(name, ' draft');
  act(() => back());
  expect(
    await screen.findByRole('alertdialog', {
      name: enUS['routeOverlay.discardTitle'],
    }),
  ).toBeVisible();
  await userEvent.click(
    screen.getByRole('button', { name: enUS['routeOverlay.keepEditing'] }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
  );
  expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue(
    'Alpha draft',
  );
  act(() => back());
  await userEvent.click(
    await screen.findByRole('button', {
      name: enUS['routeOverlay.discard'],
    }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(screen.getByText('Alpha')).toBeVisible();
});

it('opens a quick view drawer from the row menu with the fields and a link to the page', async () => {
  const user = userEvent.setup();
  const project = {
    ...original,
    status: 'active',
    dueDate: '2026-12-31',
    description: null,
  };
  await renderClient(
    <Routes>
      <Route path='/skill-projects' element={<SkillProjectsPage />}>
        <Route path=':projectId/preview' element={<SkillProjectPreview />} />
      </Route>
    </Routes>,
    {
      route: '/skill-projects',
      namespace,
      namespaces,
      fetch: answerApi(({ path }) => {
        if (path === 'skillProjects')
          return { data: [project], meta: { total: 1 } };
        if (path === 'skillProjects/summary') return { data: { total: 1 } };
        if (path === 'skillProjects/abc') return { data: project };
        throw new Error(`Unexpected request: ${path}`);
      }),
    },
  );
  // The list shows the due date in the reader's language and the status as its badge.
  const row = await screen.findByRole('row', { name: /Alpha/u });
  expect(within(row).getByText('Active')).toBeVisible();
  expect(within(row).getByText('Dec 31, 2026')).toBeVisible();
  await user.click(
    await screen.findByRole('button', {
      name: 'Actions for Alpha',
      expanded: false,
    }),
  );
  await user.click(await screen.findByRole('menuitem', { name: 'Quick view' }));
  const drawer = await screen.findByRole('dialog', { name: 'Alpha' });
  const description = within(drawer).getByText('Description').closest('div')!;
  // An empty value is a muted "—".
  expect(within(description).getByText('—')).toBeVisible();
  expect(
    within(drawer).getByRole('button', { name: 'Open page' }),
  ).toHaveAttribute(
    'href',
    expect.stringContaining('/skill-projects/abc/details'),
  );
});

it('sends the due date and an emptied description as null when saving an edit', async () => {
  const user = userEvent.setup();
  const writes: unknown[] = [];
  const project = {
    ...original,
    dueDate: '2026-12-31',
    description: 'Ship it.',
  };
  await mount(
    answerApi(({ path, method, json }) => {
      if (method === 'PATCH') {
        writes.push(json);
        return { data: { ...project, ...(json as object) } };
      }
      if (path === 'skillProjects')
        return { data: [project], meta: { total: 1 } };
      if (path === 'skillProjects/summary') return { data: { total: 1 } };
      return { data: project };
    }),
    '/skill-projects/abc/edit',
  );
  // The DatePicker shows the stored 'yyyy-MM-dd' value as a date in the reader's language.
  expect(
    await screen.findByRole('button', { name: 'Due date' }),
  ).toHaveTextContent('December 31st, 2026');
  await user.clear(screen.getByRole('textbox', { name: 'Description' }));
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(writes).toHaveLength(1));
  expect(writes[0]).toEqual({
    name: 'Alpha',
    status: 'planning',
    dueDate: '2026-12-31',
    description: null,
  });
});

it("shows a project's export progress from its record, then the file to download", async () => {
  const user = userEvent.setup();
  const created = '2026-12-08T00:00:00.000Z';
  const exportId = '0f8b7c5e-6d1a-4c1e-9a55-2a3b4c5d6e7f';
  let exports: unknown[] = [];
  const keys: (string | null)[] = [];
  const transport = answerApi(({ path, method }) => {
    if (path === 'skillProjects/abc/exports' && method === 'POST') {
      exports = [
        {
          id: exportId,
          status: 'running',
          processed: 1,
          total: 4,
          fileName: null,
          createdAt: created,
        },
      ];
      return { data: exports[0] };
    }
    if (path === 'skillProjects/abc/exports') {
      const answer = { data: exports };
      // The next read finds the job done.
      if (exports.length)
        exports = [
          {
            id: exportId,
            status: 'completed',
            processed: 4,
            total: 4,
            fileName: 'project-abc.csv',
            createdAt: created,
          },
        ];
      return answer;
    }
    if (path === 'skillProjects') return list();
    if (path === 'skillProjects/summary') return { data: { total: 1 } };
    return { data: { ...original, description: 'Ship it.' } };
  });
  await renderSettingsClient(
    <Routes>
      <Route path='/skill-projects' element={<SkillProjectsPage />}>
        <Route path=':projectId/details' element={<SkillProjectDetailPage />} />
      </Route>
    </Routes>,
    {
      route: '/skill-projects/abc/details',
      namespace,
      namespaces,
      fetch: ((request: Request) => {
        if (request.method === 'POST')
          keys.push(request.headers.get('Idempotency-Key'));
        return transport(request);
      }) as typeof fetch,
    },
  );
  expect(await screen.findByText('Ship it.')).toBeVisible();
  // No exports yet: ListFeedback's empty state with the business line.
  expect(await screen.findByText(enUS.skillProjects.noExports)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Export' }));
  // While the job runs, its record drives a determinate bar: 1 of 4.
  expect(
    await screen.findByRole('progressbar', { name: 'Project export' }),
  ).toHaveAttribute('aria-valuenow', '25');
  expect(keys).toHaveLength(1);
  expect(keys[0]).toBeTruthy();
  // The page reads the record again until it is done; then the file is listed.
  const file = await screen.findByRole(
    'link',
    { name: 'project-abc.csv' },
    { timeout: 3000 },
  );
  expect(file).toHaveAttribute(
    'href',
    expect.stringContaining(`/api/skillProjects/abc/exports/${exportId}/file`),
  );
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
});

it('saves each settings card on its own, sending only its own field', async () => {
  const user = userEvent.setup();
  const writes: unknown[] = [];
  await renderClient(
    <Routes>
      <Route
        path='/skill-projects/settings'
        element={<SkillProjectSettingsPage />}
      />
    </Routes>,
    {
      route: '/skill-projects/settings',
      namespace,
      namespaces,
      locale: 'zh-CN',
      fetch: answerApi(({ method, json }) => {
        if (method === 'PATCH') writes.push(json);
        return {
          data: {
            defaultStatus: 'planning',
            exportPrefix: 'project',
            ...(json as object),
          },
        };
      }),
    },
  );
  const copy = zhCN.skillProjects;
  await user.click(
    await screen.findByRole('combobox', { name: copy.defaultStatus }),
  );
  await user.click(
    await screen.findByRole('option', { name: copy.statusActive }),
  );
  const defaults = screen
    .getByText(copy.defaultsCard)
    .closest('[data-slot=card]') as HTMLElement;
  await user.click(within(defaults).getByRole('button', { name: copy.save }));
  await waitFor(() => expect(writes).toEqual([{ defaultStatus: 'active' }]));
  // A field-level message in the reader's language, and nothing is sent.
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
  await user.clear(prefix);
  await user.type(prefix, 'acme');
  await user.click(
    within(exportsCard).getByRole('button', { name: copy.save }),
  );
  await waitFor(() =>
    expect(writes).toEqual([
      { defaultStatus: 'active' },
      { exportPrefix: 'acme' },
    ]),
  );
});
