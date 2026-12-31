// @vitest-environment jsdom
import {
  PageBreadcrumbProvider,
  usePageBreadcrumbLevels,
} from '@nocobase/app-client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { act, type ReactElement } from 'react';
import { Link } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import scheduler from '../client/index.js';
import SchedulesPage from '../client/pages/schedules/index.js';
import { errorText } from '../client/lib/error-text.js';
import enUS from '../client/locales/en-US.js';
import type {
  OccurrenceView,
  ScheduleListMeta,
  ScheduleView,
  SchedulerSettingsView,
} from '../shared/types.js';

const NAMESPACE = '@nocobase/app-plugin-scheduler';

// Tell React that updates are wrapped in act(), as Testing Library's own helpers do.
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let unmount: (() => void) | undefined;
afterEach(() => {
  unmount?.();
  unmount = undefined;
  document.body.innerHTML = '';
});

function schedule(
  id: string,
  overrides: Partial<ScheduleView> = {},
): ScheduleView {
  return {
    id,
    scope: '@acme/crm',
    jobName: `${id}-job`,
    backendName: 'memory',
    visibility: 'business',
    title: `Task ${id}`,
    overlap: 'skip',
    pausable: false,
    manualTrigger: false,
    enabled: true,
    lifecycleState: 'active',
    scheduleStatus: 'active',
    running: false,
    runCount: 4,
    succeededCount: 3,
    cron: '0 2 * * *',
    timezone: 'UTC',
    ...overrides,
  };
}

const readOnly = schedule('a');
const open = schedule('b', { pausable: true, manualTrigger: true });
const system = schedule('c', {
  visibility: 'system',
  scope: '@nocobase/app-plugin-scheduler',
  title: 'Clean up history',
});

const settings: SchedulerSettingsView = {
  revision: 'r1',
  retentionDays: {
    value: 90,
    source: 'default',
    editable: true,
    stored: false,
  },
  maxOccurrencesPerSchedule: {
    value: 1000,
    source: 'default',
    editable: true,
    stored: false,
  },
  autoPrune: { value: true, source: 'default', editable: false, stored: false },
};

function meta(canManage: boolean): ScheduleListMeta {
  return {
    page: 1,
    pageSize: 100,
    total: 3,
    counts: {
      all: 3,
      business: 2,
      system: 1,
      enabled: 3,
      paused: 0,
      attention: 0,
    },
    canManage,
    jobs: {
      configuration: null,
      selectedBy: 'built-in',
      adapter: 'memory',
      multiInstance: false,
      concurrency: 1,
      attempts: 1,
      queueStatus: 'reachable',
      backendStatus: 'reachable',
      queues: [],
      settings,
    },
  };
}

const failedRun: OccurrenceView = {
  id: 'o1',
  scheduleId: 'b',
  scheduleTitle: 'Task b',
  status: 'failed',
  triggerType: 'scheduled',
  reason: 'execute-failed',
  executionCount: 1,
  scheduledAt: '2026-12-19T02:00:00.000Z',
  startedAt: '2026-12-19T02:00:01.000Z',
  finishedAt: '2026-12-19T02:00:03.000Z',
  durationMs: 2000,
  resultSummary: { deleted: 3 },
};

function api(canManage: boolean, handle?: (call: ApiCall) => unknown) {
  const calls = vi.fn((call: ApiCall) => {
    const answer = handle?.(call);
    if (answer !== undefined) return answer;
    if (call.path === 'scheduler/schedules')
      return { data: [readOnly, open, system], meta: meta(canManage) };
    if (call.path === 'scheduler/occurrences')
      return { data: [failedRun], meta: {} };
    throw new Error(`Unexpected ${call.method} ${call.path}`);
  });
  return { calls, fetch: answerApi(calls) };
}

/** The trail the page declares, as an application's header renders it. */
function HeaderTrail(): ReactElement {
  const levels = usePageBreadcrumbLevels() ?? [];
  return (
    <nav aria-label='Breadcrumb'>
      {levels.map(({ label, to }) =>
        to ? (
          <Link key={label} to={to}>
            {label}
          </Link>
        ) : (
          <span key={label}>{label}</span>
        ),
      )}
    </nav>
  );
}

function trail(): HTMLElement {
  return document.querySelector<HTMLElement>('nav[aria-label="Breadcrumb"]')!;
}

async function renderPage(
  route: string,
  canManage: boolean,
  handle?: (call: ApiCall) => unknown,
) {
  const { calls, fetch } = api(canManage, handle);
  const rendered = await renderWithApp(
    <PageBreadcrumbProvider>
      <HeaderTrail />
      <SchedulesPage />
    </PageBreadcrumbProvider>,
    { plugins: [scheduler()], namespace: NAMESPACE, route, fetch },
  );
  unmount = rendered.unmount;
  return { ...rendered, calls };
}

async function waitFor<T>(find: () => T | null | undefined): Promise<T> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const found = find();
    if (found) return found;
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
  throw new Error('Timed out waiting for the page');
}

/** The control, anywhere in the document (dialogs are portaled), whose accessible label or text is `name`. */
function control(name: string): HTMLElement | undefined {
  return [
    ...document.querySelectorAll<HTMLElement>('button, [role="switch"], a'),
  ].find(
    (element) =>
      element.getAttribute('aria-label') === name ||
      element.textContent?.trim() === name,
  );
}

function hasText(text: string): boolean {
  return document.body.textContent?.includes(text) ?? false;
}

/** The task titles the list shows, each a link to the task. */
function titles(): string[] {
  return [...document.querySelectorAll('tbody a')].map(
    (link) => link.textContent ?? '',
  );
}

async function click(element: HTMLElement): Promise<void> {
  await act(async () => {
    element.click();
  });
}

describe('Schedules page', () => {
  it('shows every task read-only unless its code opts in, and only to a manager', async () => {
    await renderPage('/', true);
    await waitFor(() => hasText('Clean up history'));
    // Read-only tasks say so instead of offering controls.
    expect(hasText('Read-only · Enabled')).toBe(true);
    expect(control('Pause “Task a”')).toBeUndefined();
    expect(control('Run “Task a” now')).toBeUndefined();
    // The task whose code allows it offers a switch and Run now.
    expect(control('Pause “Task b”')?.getAttribute('role')).toBe('switch');
    expect(control('Run “Task b” now')).toBeDefined();
    expect(control('New task (phase 2)')).toBeUndefined();
    // Where a task comes from is cut short in its column, and reads in full on hover.
    const source = [
      ...document.querySelectorAll('div.truncate.font-mono'),
    ].find((line) => line.textContent?.includes(' · '));
    expect(source?.getAttribute('title')).toBe(source?.textContent);
    // Each title opens the task's detail page.
    expect(
      [...document.querySelectorAll('a')].some(
        (link) =>
          link.textContent === 'Task a' &&
          link.getAttribute('href')?.includes('schedule=a'),
      ),
    ).toBe(true);
  });

  it('offers no control to a reader without manage', async () => {
    await renderPage('/', false);
    await waitFor(() => hasText('Task b'));
    expect(control('Pause “Task b”')).toBeUndefined();
    expect(control('Run “Task b” now')).toBeUndefined();
    expect(control('New task (phase 2)')).toBeUndefined();
  });

  it('filters by task type', async () => {
    await renderPage('/', true);
    await waitFor(() => hasText('Clean up history'));
    await click(
      await waitFor(() =>
        [...document.querySelectorAll<HTMLElement>('button')].find((button) =>
          button.textContent?.startsWith('System maintenance'),
        ),
      ),
    );
    await waitFor(() => !titles().includes('Task a'));
    expect(titles()).toEqual(['Clean up history']);
  });

  it('runs a task now after confirming', async () => {
    const { calls, toasts } = await renderPage('/', true, (call) =>
      call.method === 'POST' && call.path === 'scheduler/schedules/b/run'
        ? {
            data: {
              occurrenceId: 'o2',
              scheduleId: 'b',
              enqueuedAt: '2026-12-19T12:00:00.000Z',
            },
          }
        : undefined,
    );
    await click(await waitFor(() => control('Run “Task b” now')));
    const confirm = await waitFor(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '[role="alertdialog"] button',
        ),
      ].find((button) => button.textContent?.trim() === 'Run now'),
    );
    expect(calls.mock.calls.some(([call]) => call.method === 'POST')).toBe(
      false,
    );
    await click(confirm);
    await waitFor(() =>
      calls.mock.calls.find(
        ([call]) => call.path === 'scheduler/schedules/b/run',
      ),
    );
    await waitFor(() =>
      toasts().find((toast) => toast.title === 'Started a run of “Task b”.'),
    );
  });

  it('lists runs, opens one in the drawer and retries it', async () => {
    const { calls } = await renderPage('/?tab=runs', true, (call) =>
      call.method === 'POST' && call.path === 'scheduler/occurrences/o1/retry'
        ? {
            data: {
              occurrenceId: 'o3',
              scheduleId: 'b',
              enqueuedAt: '2026-12-19T12:00:00.000Z',
            },
          }
        : undefined,
    );
    const row = await waitFor(() =>
      [...document.querySelectorAll<HTMLElement>('tbody tr')].find((tr) =>
        tr.textContent?.includes('Task b'),
      ),
    );
    expect(row.textContent).toContain('The task failed; see the server log');
    // The default range asks for the last 30 days.
    const listed = calls.mock.calls.find(
      ([call]) => call.path === 'scheduler/occurrences',
    )?.[0];
    expect(listed?.query?.from).toBeDefined();
    await click(row);
    await waitFor(() => hasText('What the task returned (redacted)'));
    expect(hasText('"deleted": 3')).toBe(true);
    expect(hasText('Planned')).toBe(true);
    await click(await waitFor(() => control('Run again')));
    const confirm = await waitFor(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '[role="alertdialog"] button',
        ),
      ].find((button) => button.textContent?.trim() === 'Run again'),
    );
    await click(confirm);
    await waitFor(() =>
      calls.mock.calls.find(
        ([call]) => call.path === 'scheduler/occurrences/o1/retry',
      ),
    );
  });

  it('opens a read-only task with its policy, planned runs and own history', async () => {
    const { calls } = await renderPage('/?schedule=a', true, (call) => {
      if (call.path === 'scheduler/schedules/a')
        return {
          data: {
            ...readOnly,
            upcomingRuns: [
              '2026-12-20T02:00:00.000Z',
              '2026-12-21T02:00:00.000Z',
              '2026-12-22T02:00:00.000Z',
            ],
          },
        };
      if (call.path === 'scheduler/schedules/a/occurrences')
        return { data: [], meta: {} };
      return undefined;
    });
    await waitFor(() => hasText('Next 3 planned runs'));
    expect(hasText('Read-only (cannot be paused or run manually)')).toBe(true);
    expect(hasText('Skip this run')).toBe(true);
    // The header's breadcrumb names the task and is the only way back to the list.
    expect(control('Back to tasks')).toBeUndefined();
    expect(trail().textContent).toBe('SchedulesTask a');
    expect(control('Run now')).toBeUndefined();
    expect(document.querySelector('[role="switch"]')).toBeNull();
    // It never ran, so there is nothing to filter either.
    await waitFor(() => hasText(enUS.runs.empty) || undefined);
    expect(
      document.querySelector(`[aria-label="${enUS.runs.status}"]`),
    ).toBeNull();
    expect(
      calls.mock.calls.some(
        ([call]) => call.path === 'scheduler/schedules/a/occurrences',
      ),
    ).toBe(true);
    await click(trail().querySelector('a')!);
    await waitFor(() => titles().includes('Task b') || undefined);
    expect(trail().textContent).toBe('');
  });

  it('offers a way back from a task that could not be loaded', async () => {
    await renderPage('/?schedule=gone', true, (call) =>
      call.path === 'scheduler/schedules/gone'
        ? Response.json(
            { error: { code: 404, status: 'NOT_FOUND', message: 'Gone' } },
            { status: 404 },
          )
        : undefined,
    );
    await click(await waitFor(() => control('Back to tasks')));
    await waitFor(() => titles().includes('Task a') || undefined);
  });

  it('saves the retention with the revision it read', async () => {
    const { calls, toasts } = await renderPage('/?tab=config', true, (call) =>
      call.method === 'PATCH' && call.path === 'scheduler/config'
        ? {
            data: {
              settings: {
                ...settings,
                revision: 'r2',
                retentionDays: {
                  value: 180,
                  source: 'store',
                  editable: true,
                  stored: true,
                },
              },
              takesEffect: 'now',
            },
          }
        : undefined,
    );
    await waitFor(() => hasText('Single instance only'));
    expect(hasText('config.yml')).toBe(true);
    await click(await waitFor(() => control('180 days')));
    await click(await waitFor(() => control('Save')));
    const patch = await waitFor(
      () => calls.mock.calls.find(([call]) => call.method === 'PATCH')?.[0],
    );
    expect(patch.json).toEqual({ revision: 'r1', retentionDays: 180 });
    await waitFor(() =>
      toasts().find((toast) => toast.title === 'Retention saved.'),
    );
  });

  /** The Configuration tab over a server whose retention another manager can change. */
  async function renderRetention() {
    const server = { revision: 'r1', days: 90, max: 1000 };
    const stored = (value: number) => ({
      value,
      source: 'store' as const,
      editable: true,
      stored: true,
    });
    const current = (): SchedulerSettingsView => ({
      ...settings,
      revision: server.revision,
      retentionDays: stored(server.days),
      maxOccurrencesPerSchedule: stored(server.max),
    });
    const page = await renderPage('/?tab=config', true, (call) => {
      if (call.path === 'scheduler/schedules') {
        const { jobs, ...rest } = meta(true);
        return {
          data: [readOnly, open, system],
          meta: { ...rest, jobs: { ...jobs, settings: current() } },
        };
      }
      if (call.method !== 'PATCH') return undefined;
      const body = call.json as { revision: string; retentionDays?: number };
      if (body.revision !== server.revision)
        return Response.json(
          {
            error: {
              code: 409,
              status: 'ABORTED',
              reason: 'CONFIG_REVISION_CONFLICT',
              message: 'Changed meanwhile',
            },
          },
          { status: 409 },
        );
      server.days = body.retentionDays ?? server.days;
      return { data: { settings: current(), takesEffect: 'now' } };
    });
    const [days, max] = await waitFor(() => {
      const inputs = document.querySelectorAll<HTMLInputElement>(
        'input[type="number"]',
      );
      return inputs.length === 2 ? [...inputs] : undefined;
    });
    const patches = () =>
      page.calls.mock.calls
        .filter(([call]) => call.method === 'PATCH')
        .map(([call]) => call.json);
    return { ...page, server, days, max, patches };
  }

  it('shows the latest retention after a refresh while nothing was edited', async () => {
    const { server, days, max } = await renderRetention();
    Object.assign(server, { revision: 'r2', days: 30, max: 500 });
    await click(await waitFor(() => control('Refresh')));
    await waitFor(() => days.value === '30' || undefined);
    expect(max.value).toBe('500');
    expect(control('Save')).toHaveProperty('disabled', true);
  });

  it('replaces an edit with the value another manager saved first, and overwrites it only once edited again', async () => {
    const { server, days, max, patches } = await renderRetention();
    await click(await waitFor(() => control('180 days')));
    Object.assign(server, { revision: 'r2', days: 30, max: 500 });
    await click(await waitFor(() => control('Save')));
    await waitFor(() => days.value === '30' || undefined);
    expect(max.value).toBe('500');
    expect(control('Save')).toHaveProperty('disabled', true);
    expect(patches()).toEqual([{ revision: 'r1', retentionDays: 180 }]);
    await click(await waitFor(() => control('365 days')));
    await click(await waitFor(() => control('Save')));
    await waitFor(() => patches().length === 2 || undefined);
    expect(patches()[1]).toEqual({ revision: 'r2', retentionDays: 365 });
  });

  it('keeps an edit when only something else was saved meanwhile', async () => {
    const { server, days, max } = await renderRetention();
    await click(await waitFor(() => control('180 days')));
    Object.assign(server, { revision: 'r2', max: 500 });
    await click(await waitFor(() => control('Refresh')));
    await waitFor(() => max.value === '500' || undefined);
    expect(days.value).toBe('180');
    expect(control('Save')).toHaveProperty('disabled', false);
  });

  it('says a shared backend is unreachable instead of ready when its queues do not answer', async () => {
    await renderPage('/?tab=config', true, (call) =>
      call.path === 'scheduler/schedules'
        ? {
            data: [readOnly, open, system],
            meta: {
              ...meta(true),
              jobs: {
                ...meta(true).jobs,
                adapter: 'redis',
                configuration: 'shared',
                selectedBy: 'jobs.default',
                multiInstance: true,
                queueStatus: 'unreachable',
                backendStatus: 'unreachable',
              },
            },
          }
        : undefined,
    );
    await waitFor(() => hasText('Shared backend · not reachable'));
    expect(
      hasText('This instance could not read the job queues just now'),
    ).toBe(true);
  });

  it('says a shared backend is not verified when nothing in this instance could ask it', async () => {
    await renderPage('/?tab=config', true, (call) =>
      call.path === 'scheduler/schedules'
        ? {
            data: [readOnly, open, system],
            meta: {
              ...meta(true),
              jobs: {
                ...meta(true).jobs,
                adapter: 'redis',
                configuration: 'shared',
                selectedBy: 'jobs.default',
                multiInstance: true,
                backendStatus: 'unverified',
              },
            },
          }
        : undefined,
    );
    await waitFor(() => hasText('Shared backend · not verified'));
    expect(hasText('Shared backend · reachable')).toBe(false);
  });

  it('shows the retention read-only to a reader without manage', async () => {
    const { calls } = await renderPage('/?tab=config', false);
    await waitFor(() =>
      hasText('You need the Manage permission to change it.'),
    );
    expect(control('Save')).toBeUndefined();
    expect(calls.mock.calls.some(([call]) => call.method !== 'GET')).toBe(
      false,
    );
  });

  it('offers to clear filters no task matches, and shows no filter without any task', async () => {
    await renderPage('/', true);
    await waitFor(() => hasText('Clean up history'));
    const search = document.querySelector<HTMLInputElement>(
      'input[type="search"]',
    )!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )!.set!.call(search, 'missing');
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await waitFor(() => hasText(enUS.tasks.noMatch) || undefined);
    expect(document.querySelector('table')).toBeNull();
    expect(search.isConnected).toBe(true);
    // The message clears the filters, so the toolbar offers no second button for it.
    expect(control(enUS.page.reset)).toBeUndefined();
    await click(await waitFor(() => control('Clear filters')));
    await waitFor(() => titles().includes('Task a') || undefined);
    unmount?.();
    await renderPage('/', true, ({ path }) =>
      path === 'scheduler/schedules'
        ? { data: [], meta: { ...meta(true), total: 0 } }
        : undefined,
    );
    await waitFor(() => hasText(enUS.empty.title) || undefined);
    expect(document.querySelector('input[type="search"]')).toBeNull();
    expect(document.querySelector('table')).toBeNull();
  });

  it('tells a failed history from an empty time range and keeps its filters', async () => {
    let failing = true;
    await renderPage('/?tab=runs', true, ({ path }) =>
      path !== 'scheduler/occurrences'
        ? undefined
        : failing
          ? new Response(null, { status: 503 })
          : { data: [], meta: {} },
    );
    await waitFor(() => hasText(enUS.runs.loadFailed) || undefined);
    expect(hasText(enUS.runs.emptyInRange)).toBe(false);
    expect(document.querySelector('table')).toBeNull();
    failing = false;
    await click(await waitFor(() => control('Retry')));
    await waitFor(() => hasText(enUS.runs.emptyInRange) || undefined);
    expect(hasText(enUS.runs.loadFailed)).toBe(false);
    // The default 30 days still apply, so nothing says that no task ever ran.
    expect(hasText(enUS.runs.empty)).toBe(false);
    expect(
      document.querySelector(`[aria-label="${enUS.runs.range}"]`),
    ).not.toBeNull();
  });

  it('shows a first read that failed alone, and recovers on retry', async () => {
    let failing = true;
    await renderPage('/?tab=config', true, () =>
      failing ? new Response(null, { status: 503 }) : undefined,
    );
    await waitFor(() => hasText(enUS.page.loadFailed) || undefined);
    expect(document.querySelector('[role="tab"]')).toBeNull();
    failing = false;
    await click(await waitFor(() => control('Retry')));
    await waitFor(() => hasText(enUS.config.queues.title) || undefined);
  });

  it('explains a refused list in the reader’s words, never in the server’s', async () => {
    await renderPage('/', false, () =>
      Response.json(
        {
          error: {
            code: 403,
            status: 'PERMISSION_DENIED',
            message: 'Server text',
            reason: 'SCHEDULE_ACCESS_REQUIRED',
          },
        },
        { status: 403 },
      ),
    );
    await waitFor(
      () => hasText(enUS.errors.SCHEDULE_ACCESS_REQUIRED) || undefined,
    );
    expect(hasText('Server text')).toBe(false);
    // Asking again cannot grant access.
    expect(control('Retry')).toBeUndefined();
    const unknown = Object.assign(new Error('Server text'), { reason: 'NEW' });
    expect(errorText((key) => key, unknown)).toBeUndefined();
  });

  describe('when the interface language changes', () => {
    // The server answers in the language saved for the session, which a switch saves before the interface changes.
    let saved = 'en-US';
    const named = (name: string) =>
      saved === 'zh-CN' ? `任务 ${name}` : `Task ${name}`;
    const inSavedLanguage = (call: ApiCall): unknown => {
      const task = {
        ...open,
        title: named('b'),
        description: `${named('b')} description`,
      };
      const run = { ...failedRun, scheduleTitle: named('b') };
      switch (call.path) {
        case 'scheduler/schedules':
          return {
            data: [{ ...readOnly, title: named('a') }, task, system],
            meta: meta(true),
          };
        case 'scheduler/schedules/b':
          return { data: { ...task, upcomingRuns: [] } };
        case 'scheduler/occurrences':
        case 'scheduler/schedules/b/occurrences':
          return { data: [run], meta: {} };
        default:
          return undefined;
      }
    };
    const switchToChinese = ({ app }: Awaited<ReturnType<typeof renderPage>>) =>
      act(async () => {
        saved = 'zh-CN';
        await app.runtime.i18n.changeLanguage('zh-CN');
      });
    beforeEach(() => {
      saved = 'en-US';
    });

    it('loads the tasks again and keeps the type filter', async () => {
      const page = await renderPage('/', true, inSavedLanguage);
      await waitFor(() => titles().includes('Task b'));
      await click(
        await waitFor(() =>
          [...document.querySelectorAll<HTMLElement>('button')].find((button) =>
            button.textContent?.startsWith('Business'),
          ),
        ),
      );
      await waitFor(() => !titles().includes('Clean up history'));
      await switchToChinese(page);
      await waitFor(() => titles().includes('任务 b'));
      expect(titles()).toEqual(['任务 a', '任务 b']);
    });

    it('loads the open task and its runs again and keeps it open', async () => {
      const page = await renderPage('/?schedule=b', true, inSavedLanguage);
      await waitFor(() => hasText('Task b description'));
      const requests = (path: string) =>
        page.calls.mock.calls.filter(([call]) => call.path === path).length;
      await waitFor(() => requests('scheduler/schedules/b/occurrences') === 1);
      await switchToChinese(page);
      await waitFor(() => hasText('任务 b description'));
      expect(hasText('Task b')).toBe(false);
      expect(requests('scheduler/schedules/b')).toBe(2);
      expect(requests('scheduler/schedules/b/occurrences')).toBe(2);
    });

    it('loads the runs again with the same query and renames the open run', async () => {
      const page = await renderPage('/?tab=runs', true, inSavedLanguage);
      await click(
        await waitFor(() =>
          [...document.querySelectorAll<HTMLElement>('tbody tr')].find((row) =>
            row.textContent?.includes('Task b'),
          ),
        ),
      );
      const drawer = () => document.querySelector('[role="dialog"]');
      await waitFor(() => drawer()?.textContent?.includes('Task b'));
      await switchToChinese(page);
      await waitFor(() => drawer()?.textContent?.includes('任务 b'));
      await waitFor(() =>
        document.querySelector('tbody')?.textContent?.includes('任务 b'),
      );
      expect(hasText('Task b')).toBe(false);
      const queries = page.calls.mock.calls
        .filter(([call]) => call.path === 'scheduler/occurrences')
        .map(([call]) => call.query);
      expect(queries).toHaveLength(2);
      expect(queries[1]).toEqual(queries[0]);
    });
  });
});
