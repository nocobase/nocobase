import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEffect, type ReactElement } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';

import { RUNNERS_TOPIC } from '../../shared/realtime.js';
import type { RunnerSummary } from '../../shared/runners.js';
import {
  api,
  callsTo,
  clientMocks,
  FakeApiError,
  realtime,
  resetApi,
  toasts,
} from './fake-client.js';
import { runner } from './fixtures.js';
import { ChatPanelScope, useChatPanel } from '../../client/chat/provider.js';
import { renderPage, renderRoute } from './render.js';
import { RunnersRefresh } from '../../client/components/runners-refresh.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { RouteDialog } = await import('../../client/components/route-dialog.js');
const { RuntimesPage } = await import('../../client/pages/runtimes/index.js');
const { ConnectRuntimePage: ConnectPage } =
  await import('../../client/pages/runtimes/connect.js');

const workspacePage = (usage: RunnerSummary['workspaceUsage']) => ({
  data: usage?.workspaces ?? [],
  meta: {
    page: 1,
    pageSize: 50,
    total: usage?.workspaces.length ?? 0,
    usage: usage ?? null,
  },
});

describe('runtimes page', () => {
  let runners: RunnerSummary[];
  beforeEach(() => {
    runners = [
      runner('r1', {
        name: 'Mac Studio',
        tools: [
          {
            kind: 'claude',
            version: '2.1.0',
            path: '/usr/bin/claude',
            authenticated: true,
          },
          { kind: 'codex', version: '0.159.3', authenticated: false },
        ],
        canChangeTrust: true,
        canManage: true,
        canRevoke: true,
        activeRuns: 1,
        slots: 2,
      }),
      runner('r2', { name: 'old-box', status: 'revoked', tools: [] }),
    ];
    resetApi({
      'settings/agents/runners': () => runners,
      'settings/agents/runners/r1': () => runners[0],
      'settings/agents/runners/r2': () => runners[1],
      'settings/agents/runners/r1/workspaces': () =>
        workspacePage(runners[0]?.workspaceUsage),
      'settings/agents/runners/r1/runs': () => ({
        data: [
          {
            id: 'run1',
            title: 'Coder',
            status: 'completed',
            startedAt: '2026-10-01T08:00:00.000Z',
            finishedAt: '2026-10-01T08:10:00.000Z',
            createdAt: '2026-10-01T08:00:00.000Z',
            path: '/samples/1',
          },
        ],
        meta: { nextCursor: null, total: 1 },
      }),
      'PATCH settings/agents/runners/r1': (request) => ({
        ...runners[0],
        ...(request.json as object),
      }),
      'me/agents/runners': () => runners,
      'POST me/agents/runners/registrationTokens': (request) => ({
        id: 't1',
        token: 'fgreg_secret',
        trust: (request.json as { trust: string }).trust,
        enabledTools: (request.json as { enabledTools: unknown }).enabledTools,
        slots: (request.json as { slots: unknown }).slots,
        toolSlots: (request.json as { toolSlots?: unknown }).toolSlots ?? null,
        expiresAt: '2026-10-01T09:00:00.000Z',
      }),
    });
  });

  /** Opens r1's sheet by clicking its row. */
  const openSheet = async (id = 'r1'): Promise<HTMLElement> => {
    api.routes[`settings/agents/runners/${id}`] ??= () =>
      runners.find((item) => item.id === id);
    fireEvent.click(await screen.findByTestId(`runner-${id}`));
    const sheet = await screen.findByTestId('runner-sheet');
    await within(sheet).findByText('runtimes.detail.general');
    return sheet;
  };

  const openWorkspaces = async (sheet: HTMLElement): Promise<void> => {
    await userEvent.click(
      within(sheet).getByRole('tab', { name: 'runtimes.quota.workspaces' }),
    );
    await waitFor(() =>
      expect(within(sheet).queryByRole('status')).not.toBeInTheDocument(),
    );
  };

  it('shows a model discovery failure behind a warning beside the tool state and supports old runner reports', async () => {
    runners[0] = runner('r1', {
      tools: [
        {
          kind: 'opencode',
          authenticated: true,
          modelsDetectionStatus: 'failed',
          modelsDetectionError: 'Model detection timed out',
          modelsDetectionDetail:
            'HTTP 503: Location plugins did not finish activating',
        },
        {
          kind: 'pi',
          authenticated: true,
          modelsDetectionStatus: 'failed',
          modelsDetectionError: 'Model listing command failed',
        },
        { kind: 'claude', authenticated: true },
      ],
    });
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    const opencode = within(sheet).getByTestId('runner-tool-opencode');
    expect(
      within(sheet).queryByText(
        'HTTP 503: Location plugins did not finish activating',
      ),
    ).not.toBeInTheDocument();
    expect(
      within(within(sheet).getByTestId('runner-tool-claude')).queryByRole(
        'button',
        { name: /runtimes\.modelDetection\./ },
      ),
    ).not.toBeInTheDocument();

    fireEvent.click(
      within(opencode).getByRole('button', {
        name: 'runtimes.modelDetection.timedOut',
      }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'runtimes.modelDetection.timedOut',
    });
    expect(dialog).toHaveAccessibleDescription(
      'HTTP 503: Location plugins did not finish activating',
    );

    fireEvent.click(
      within(within(sheet).getByTestId('runner-tool-pi')).getByRole('button', {
        name: 'runtimes.modelDetection.commandFailed',
      }),
    );
    const popup = await screen.findByRole('dialog', {
      name: 'runtimes.modelDetection.commandFailed',
    });
    expect(popup).not.toHaveAttribute('aria-describedby');
  });

  it('shows loading and a retryable failure while fetching a runner instead of an empty diagnostic', async () => {
    let rejectDetail!: (error: Error) => void;
    api.routes['settings/agents/runners/r1'] = () =>
      new Promise((_resolve, reject) => {
        rejectDetail = reject;
      });
    renderPage(<RuntimesPage />);
    fireEvent.click(await screen.findByTestId('runner-r1'));
    const sheet = await screen.findByTestId('runner-sheet');
    expect(within(sheet).getByRole('status')).toBeInTheDocument();
    expect(
      within(sheet).queryByText('runtimes.workspaces.empty'),
    ).not.toBeInTheDocument();
    rejectDetail(new FakeApiError(500));
    await within(sheet).findByText('runtimes.loadFailed');
    api.routes['settings/agents/runners/r1'] = () => runners[0];
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'common.retry' }),
    );
    await within(sheet).findByText('runtimes.detail.general');
    expect(callsTo('GET', 'settings/agents/runners/r1')).toHaveLength(2);
  });

  it('fetches directories only after opening the runner and keeps list totals separate', async () => {
    const detail = runner('r1', {
      canSeeMachine: true,
      workspaceUsage: {
        disk: null,
        count: 1,
        unpushedCount: 1,
        measuredAt: new Date().toISOString(),
        workspaces: [
          {
            workDir: '/work/PM-396',
            lastUsedAt: new Date().toISOString(),
            unpushed: true,
            subjectKey: 'PM-396',
          },
        ],
      },
    });
    api.routes['settings/agents/runners'] = () => [
      {
        ...detail,
        workspaceUsage: {
          disk: null,
          count: 1,
          unpushedCount: 1,
          measuredAt: detail.workspaceUsage!.measuredAt,
        },
      },
    ];
    api.routes['settings/agents/runners/r1'] = () => detail;
    api.routes['settings/agents/runners/r1/workspaces'] = () =>
      workspacePage(detail.workspaceUsage);
    renderPage(<RuntimesPage />);
    await screen.findByTestId('runner-r1');
    expect(callsTo('GET', 'settings/agents/runners/r1')).toHaveLength(0);
    const sheet = await openSheet();
    await openWorkspaces(sheet);
    expect(callsTo('GET', 'settings/agents/runners/r1')).toHaveLength(1);
    expect(within(sheet).getByText('PM-396')).toBeInTheDocument();
  });

  it('uses the shared numbered pagination for workspaces and returns to cached pages', async () => {
    const measuredAt = new Date().toISOString();
    const usage = {
      disk: null,
      count: 51,
      unpushedCount: 0,
      measuredAt,
      counts: { all: 51, active: 0, retained: 0, ended: 51 },
      workspaces: [],
    };
    runners[0] = {
      ...runners[0]!,
      canSeeMachine: true,
      workspaceUsage: usage,
    };
    const workspace = (id: number) => ({
      workDir: `/workspace/${id}`,
      unpushed: false,
      lastUsedAt: measuredAt,
      subjectKind: 'task',
      subjectId: String(id),
      subjectKey: `Task ${id}`,
      settled: true,
    });
    api.routes['settings/agents/runners/r1/workspaces'] = ({ query }) => {
      const page = Number(query.page ?? 1);
      return {
        data:
          page === 1
            ? Array.from({ length: 50 }, (_, index) => workspace(index + 1))
            : [workspace(51)],
        meta: {
          page,
          pageSize: 50,
          total: 51,
          usage: {
            disk: null,
            count: 51,
            unpushedCount: 0,
            measuredAt,
            counts: usage.counts,
          },
        },
      };
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await openWorkspaces(sheet);

    const nav = within(sheet).getByRole('navigation', {
      name: 'runtimes.quota.workspaces',
    });
    const previous = within(nav).getByRole('button', {
      name: 'runtimes.quota.previous',
    });
    const next = within(nav).getByRole('button', {
      name: 'runtimes.quota.next',
    });
    expect(previous).toBeDisabled();
    expect(next).toHaveClass('h-7');
    expect(nav.parentElement).toHaveClass('mt-3', 'px-2');
    expect(
      within(sheet).getByText('runtimes.detail.runsPage(page=1,pageCount=2)'),
    ).toBeInTheDocument();
    expect(within(sheet).getByText('Task 1')).toBeInTheDocument();

    await userEvent.click(next);
    expect(
      await within(sheet).findByText(
        'runtimes.detail.runsPage(page=2,pageCount=2)',
      ),
    ).toBeInTheDocument();
    expect(within(sheet).getByText('Task 51')).toBeInTheDocument();
    expect(next).toBeDisabled();
    expect(previous).toBeEnabled();

    await userEvent.click(previous);
    expect(
      await within(sheet).findByText(
        'runtimes.detail.runsPage(page=1,pageCount=2)',
      ),
    ).toBeInTheDocument();
    expect(within(sheet).getByText('Task 1')).toBeInTheDocument();
  });

  it('updates disk state from a fresh heartbeat while retaining the older directory collection time', async () => {
    runners[0] = {
      ...runners[0]!,
      canSeeMachine: true,
      workspaceUsage: {
        disk: { freeBytes: 1, totalBytes: 100, minFreeBytes: 20 },
        count: 0,
        unpushedCount: 0,
        measuredAt: '2026-10-01T00:00:00.000Z',
        workspaces: [],
      },
    };
    renderPage(
      <>
        <RunnersRefresh />
        <RuntimesPage />
      </>,
    );
    await screen.findByText('runtimes.workspaces.previousLow');
    expect(
      screen.getByText(/runtimes\.activity\.low_disk/u),
    ).toBeInTheDocument();
    const sheet = await openSheet();
    await openWorkspaces(sheet);
    expect(
      within(sheet).getByText('runtimes.workspaces.empty'),
    ).toBeInTheDocument();
    runners = [
      { ...runners[0]!, lastSeenAt: new Date().toISOString() },
      ...runners.slice(1),
    ];
    realtime.publish(RUNNERS_TOPIC, {
      kind: 'runners.changed',
      runnerId: 'r1',
    });
    expect(
      within(sheet).getByText('runtimes.workspaces.stale'),
    ).toBeInTheDocument();
    runners = [
      {
        ...runners[0]!,
        workspaceUsage: {
          ...runners[0]!.workspaceUsage!,
          diskMeasuredAt: new Date().toISOString(),
          disk: { freeBytes: 50, totalBytes: 100, minFreeBytes: 20 },
        },
      },
      ...runners.slice(1),
    ];
    realtime.publish(RUNNERS_TOPIC, {
      kind: 'runners.changed',
      runnerId: 'r1',
    });
    await waitFor(() =>
      expect(within(sheet).queryByRole('alert')).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByText('runtimes.workspaces.previousLow'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/runtimes\.activity\.low_disk/u),
    ).not.toBeInTheDocument();
    expect(
      within(sheet).queryByText('runtimes.workspaces.stale'),
    ).not.toBeInTheDocument();
  });

  it('shows heartbeat disk capacity without claiming an uncollected directory list is empty', async () => {
    runners[0] = {
      ...runners[0]!,
      canSeeMachine: true,
      workspaceUsage: {
        disk: { freeBytes: 1, totalBytes: 100, minFreeBytes: 20 },
        count: 0,
        unpushedCount: 0,
        measuredAt: null,
        diskMeasuredAt: new Date().toISOString(),
        workspaces: [],
      },
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await openWorkspaces(sheet);
    expect(
      within(sheet).getByText('runtimes.workspaces.notReported'),
    ).toBeInTheDocument();
    expect(
      within(sheet).getByText('runtimes.workspaces.paused'),
    ).toBeInTheDocument();
    expect(
      within(sheet).queryByText('runtimes.workspaces.empty'),
    ).not.toBeInTheDocument();
  });

  it('shows a previous low disk report and hides private directory diagnostics without explicit permission', async () => {
    runners[0] = {
      ...runners[0]!,
      status: 'offline',
      workspaceUsage: {
        disk: { freeBytes: 1, totalBytes: 100, minFreeBytes: 20 },
        count: 1,
        unpushedCount: 1,
        measuredAt: '2026-10-01T00:00:00.000Z',
        workspaces: [],
      },
    };
    renderPage(<RuntimesPage />);
    expect(
      await screen.findByText('runtimes.workspaces.previousLow'),
    ).toBeInTheDocument();
    const sheet = await openSheet();
    await openWorkspaces(sheet);
    expect(
      within(sheet).getByText('runtimes.workspaces.low'),
    ).toBeInTheDocument();
    expect(
      within(sheet).getByText('runtimes.workspaces.stale'),
    ).toBeInTheDocument();
    expect(
      within(sheet).queryByText('runtimes.workspaces.title'),
    ).not.toBeInTheDocument();
    expect(
      within(sheet).queryByText('runtimes.workspaces.empty'),
    ).not.toBeInTheDocument();
  });

  it('keeps ended work distinct from cleanup in the compact workspace table', async () => {
    runners[0] = {
      ...runners[0]!,
      canSeeMachine: true,
      workspaceUsage: {
        disk: null,
        count: 1,
        unpushedCount: 1,
        measuredAt: '2026-10-01T00:00:00.000Z',
        workspaces: [
          {
            runId: 'run',
            workDir: '/work/long/subject',
            unpushed: true,
            lastUsedAt: '2026-10-01T00:00:00.000Z',
            subjectKind: 'sample',
            subjectId: 'subject',
            settled: true,
          },
        ],
      },
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await openWorkspaces(sheet);
    expect(within(sheet).getByText('/work/long/subject')).toBeInTheDocument();
    expect(
      within(sheet).getByText('runtimes.quota.workspaceStatus.unpushed'),
    ).toBeInTheDocument();
    expect(
      within(sheet).getByText('runtimes.quota.unpushed'),
    ).toBeInTheDocument();
    expect(within(sheet).getAllByRole('cell')[2]).toHaveTextContent('—');
  });

  it('shows a working directory size when the runner reported one', async () => {
    runners[0] = {
      ...runners[0]!,
      canSeeMachine: true,
      workspaceUsage: {
        disk: null,
        count: 1,
        unpushedCount: 0,
        measuredAt: '2026-10-01T00:00:00.000Z',
        workspaces: [
          {
            runId: 'run',
            workDir: '/work/long/subject',
            unpushed: false,
            sizeBytes: 2048,
            lastUsedAt: '2026-10-01T00:00:00.000Z',
            subjectKind: 'sample',
            subjectId: 'subject',
          },
        ],
      },
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await openWorkspaces(sheet);
    expect(within(sheet).getByText('2.00 KiB')).toBeInTheDocument();
  });

  it('uses an unknown placeholder when neither workspace measurement time was reported', async () => {
    runners[0] = {
      ...runners[0]!,
      canSeeMachine: true,
      workspaceUsage: {
        disk: null,
        count: 0,
        unpushedCount: 0,
        measuredAt: null,
        workspaces: [],
      },
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await openWorkspaces(sheet);
    expect(
      within(sheet).getByText('runtimes.workspaces.reportedAt(time=—)'),
    ).toBeInTheDocument();
    expect(sheet).not.toHaveTextContent('Invalid Date');
  });

  it('asks in a dialog before clearing a tool quota mark, keeps the row intact and lets a runtime administrator cancel or confirm', async () => {
    const confirm = vi.spyOn(window, 'confirm');
    runners[0] = {
      ...runners[0]!,
      canManage: false,
      canClearQuota: true,
      quotaRevision: 4,
      unavailableModels: [
        {
          tool: 'claude',
          model: '',
          scope: 'tool',
          reason: 'toolQuota',
          window: 'account',
          resetsAt: null,
          at: new Date().toISOString(),
          reported: [],
        },
      ],
    };
    api.routes['POST settings/agents/runners/r1/quota/clear'] = () => {
      runners[0] = { ...runners[0]!, unavailableModels: [], quotaRevision: 5 };
      return undefined;
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    const row = within(sheet).getByTestId('runner-tool-claude');
    const cells = row.querySelectorAll('td').length;
    expect(cells).toBe(6);
    fireEvent.click(
      within(row).getByRole('button', { name: 'runtimes.quota.clear' }),
    );
    const dialog = await screen.findByRole('alertdialog');
    // Opened from the runtime sheet, the dialog still brings its own backdrop over the sheet.
    expect(
      document.querySelectorAll('[data-slot=alert-dialog-overlay]'),
    ).toHaveLength(1);
    expect(
      within(dialog).getByText(
        'runtimes.quota.confirmTitle(target=tools.claude)',
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('runtimes.quota.confirm(target=tools.claude)'),
    ).toBeInTheDocument();
    // The row keeps every column while the dialog is open.
    expect(row.querySelectorAll('td')).toHaveLength(cells);
    expect(row).not.toHaveTextContent('runtimes.quota.confirm');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'actions.cancel' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(
      callsTo('POST', 'settings/agents/runners/r1/quota/clear'),
    ).toHaveLength(0);
    fireEvent.click(
      within(row).getByRole('button', { name: 'runtimes.quota.clear' }),
    );
    fireEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'runtimes.quota.clearMark',
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
    expect(
      callsTo('POST', 'settings/agents/runners/r1/quota/clear'),
    ).toHaveLength(1);
    expect(confirm).not.toHaveBeenCalled();
    expect(
      callsTo('POST', 'settings/agents/runners/r1/quota/clear')[0]?.json,
    ).toEqual({
      tool: 'claude',
      scope: 'tool',
      target: '',
      window: 'account',
    });
    await waitFor(() =>
      expect(
        within(sheet).queryByRole('button', { name: 'runtimes.quota.clear' }),
      ).not.toBeInTheDocument(),
    );
    confirm.mockRestore();
  });

  it('clears a known-reset model quota mark through the same dialog', async () => {
    runners[0] = {
      ...runners[0]!,
      canManage: false,
      canClearQuota: true,
      unavailableModels: [
        {
          tool: 'claude',
          model: 'claude-opus-5-5',
          scope: 'model',
          reason: 'toolQuota',
          window: 'seven_day_opus',
          resetsAt: new Date(Date.now() + 3_600_000).toISOString(),
          at: new Date().toISOString(),
          reported: [],
        },
      ],
    };
    api.routes['POST settings/agents/runners/r1/quota/clear'] = () => {
      runners[0] = { ...runners[0]!, unavailableModels: [] };
      return undefined;
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    expect(
      within(sheet).getByText('runtimes.quota.automatic'),
    ).toBeInTheDocument();
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'runtimes.quota.clear' }),
    );
    const dialog = await screen.findByRole('alertdialog');
    // Opened from the runtime sheet, the dialog still brings its own backdrop over the sheet.
    expect(
      document.querySelectorAll('[data-slot=alert-dialog-overlay]'),
    ).toHaveLength(1);
    expect(
      within(dialog).getByText(
        /^runtimes\.quota\.confirmTitle\(target=.*opus/iu,
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'runtimes.quota.clearMark' }),
    );
    await waitFor(() =>
      expect(
        callsTo('POST', 'settings/agents/runners/r1/quota/clear'),
      ).toHaveLength(1),
    );
    expect(
      callsTo('POST', 'settings/agents/runners/r1/quota/clear')[0]?.json,
    ).toEqual({
      tool: 'claude',
      scope: 'model',
      target: 'claude-opus-5-5',
      window: 'seven_day_opus',
    });
  });

  it('clears everything that holds a tool back at its pause threshold, keeping the threshold', async () => {
    const usage = (scope: 'tool' | 'model', target: string) => ({
      tool: 'claude' as const,
      scope,
      target,
      window: 'seven_day',
      usedPercent: 80,
      resetsAt: null,
      observedAt: new Date().toISOString(),
    });
    runners[0] = {
      ...runners[0]!,
      canClearQuota: true,
      quotaLimits: { claude: 75 },
      quotaUsage: [usage('tool', ''), usage('model', 'claude-opus-5-5')],
      unavailableModels: [],
    };
    api.routes['POST settings/agents/runners/r1/quota/clear'] = (request) => {
      const { target } = request.json as { target: string };
      runners[0] = {
        ...runners[0]!,
        quotaUsage: runners[0]!.quotaUsage!.filter((u) => u.target !== target),
      };
      return undefined;
    };
    renderPage(<RuntimesPage />);
    const row = within(await openSheet()).getByTestId('runner-tool-claude');
    expect(row).toHaveTextContent('runtimes.quota.ceilingReached');
    fireEvent.click(
      within(row).getByRole('button', { name: 'runtimes.quota.clear' }),
    );
    fireEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'runtimes.quota.clearMark',
      }),
    );
    await waitFor(() =>
      expect(row).not.toHaveTextContent('runtimes.quota.ceilingReached'),
    );
    expect(
      callsTo('POST', 'settings/agents/runners/r1/quota/clear').map(
        (call) => call.json,
      ),
    ).toEqual([
      { tool: 'claude', scope: 'tool', target: '' },
      { tool: 'claude', scope: 'model', target: 'claude-opus-5-5' },
    ]);
    expect(
      within(row).getByRole('spinbutton', { name: /ceilingInput/ }),
    ).toHaveValue(75);
  });

  it('hides clearing a known-reset quota mark from readers', async () => {
    runners[0] = {
      ...runners[0]!,
      canManage: false,
      canClearQuota: false,
      unavailableModels: [
        {
          tool: 'claude',
          model: '',
          scope: 'tool',
          reason: 'toolQuota',
          window: '5h',
          resetsAt: new Date(Date.now() + 3_600_000).toISOString(),
          at: new Date().toISOString(),
          reported: [],
        },
      ],
    };
    renderPage(<RuntimesPage />);
    const readerSheet = await openSheet();
    expect(
      within(readerSheet).getByText('runtimes.quota.automatic'),
    ).toBeInTheDocument();
    expect(
      within(readerSheet).queryByRole('button', {
        name: 'runtimes.quota.clear',
      }),
    ).not.toBeInTheDocument();
  });

  it('shows near-limit usage without disabling a signed-in tool, and hides clearing from readers', async () => {
    runners[0] = {
      ...runners[0]!,
      canManage: false,
      canClearQuota: false,
      quotaUsage: [
        {
          tool: 'claude',
          scope: 'tool',
          target: '',
          window: '5h',
          usedPercent: 93,
          resetsAt: null,
          observedAt: new Date().toISOString(),
        },
      ],
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    expect(
      within(sheet).getByText(/usedPercent\(percent=93\)/u),
    ).toBeInTheDocument();
    expect(within(sheet).getByText('runtimes.quota.near')).toBeInTheDocument();
    expect(
      within(sheet).queryByRole('button', { name: 'runtimes.quota.clear' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the add action in the header while there is no runtime', async () => {
    api.routes['settings/agents/runners'] = () => [];
    renderPage(<RuntimesPage />);
    expect(await screen.findByText('runtimes.emptyTitle')).toBeInTheDocument();
    const adds = screen.getAllByRole('button', { name: 'runtimes.add' });
    expect(adds).toHaveLength(1);
    expect(adds[0]!.closest('[data-slot="empty"]')).toBeNull();
  });

  it('lists each runtime as one overview row, without switches', async () => {
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    within(row).getByText('Mac Studio');
    within(row).getByText('darwin · arm64');
    // Never the host name.
    expect(within(row).queryByText(/r1\.local/u)).toBeNull();
    within(row).getByText(/^runtimes\.activity\.online\(active=1,slots=2,/u);
    within(row).getByText('runtimes.trust.ownerOnly');
    // The version column says only whether it is the latest; the version itself is on hover.
    expect(within(row).getByText('runtimes.upgrade.latest')).toHaveAttribute(
      'title',
      'runtimes.upgrade.installed(version=0.1.0)',
    );
    expect(within(row).queryByText('0.1.0')).toBeNull();
    expect(within(row).queryByRole('switch')).toBeNull();
    const claude = within(row)
      .getByText('tools.claude')
      .closest('[data-state]');
    expect(claude).toHaveAttribute('data-state', 'signedIn');
    const codex = within(row).getByText('tools.codex').closest('[data-state]');
    expect(codex).toHaveAttribute('data-state', 'signedOut');
    // No paths or versions of the tools on the list.
    expect(within(row).queryByText('/usr/bin/claude')).toBeNull();
    expect(within(row).queryByText('2.1.0')).toBeNull();
    expect(
      screen.getByText('runtimes.revokedList(count=1)'),
    ).toBeInTheDocument();
  });

  it('shows online concurrency even when full, and how long a runtime has been offline', async () => {
    runners = [
      runner('r1', { activeRuns: 1, slots: 1 }),
      runner('r4', { status: 'offline' }),
    ];
    renderPage(<RuntimesPage />);
    const busy = await screen.findByTestId('runner-r1');
    within(busy).getByText(/^runtimes\.activity\.online\(active=1,slots=1,/u);
    within(screen.getByTestId('runner-r4')).getByText(
      /^runtimes\.activity\.offline\(/u,
    );
  });

  it('marks a runner a newer version is served for, with the command that updates it', async () => {
    runners[0] = { ...runners[0]!, updateVersion: '0.2.0' };
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    // A user's press, not a bare click event: it lets React finish wiring a trigger that has just appeared.
    await userEvent.click(within(row).getByText('runtimes.upgrade.badge'));
    expect(
      await screen.findByText('nocobase-runner update'),
    ).toBeInTheDocument();
    // The mark does not open the runtime.
    expect(screen.queryByTestId('runner-sheet')).toBeNull();
  });

  it('shows no version state for a runner that reported no version', async () => {
    runners[0] = { ...runners[0]!, version: '' };
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    within(row).getByText('—');
    expect(within(row).queryByText('runtimes.upgrade.latest')).toBeNull();
    expect(within(row).queryByText('runtimes.upgrade.badge')).toBeNull();
  });

  describe('quota in the list', () => {
    const soon = () => new Date(Date.now() + 3_600_000).toISOString();
    const usage = (
      tool: 'claude' | 'codex' | 'opencode' | 'antigravity',
      window: string,
      usedPercent: number,
      extra: { target?: string; resetsAt?: string | null } = {},
    ) => ({
      tool,
      scope: extra.target ? ('provider' as const) : ('tool' as const),
      target: extra.target ?? '',
      window,
      usedPercent,
      resetsAt: extra.resetsAt === undefined ? soon() : extra.resetsAt,
      observedAt: new Date().toISOString(),
    });
    const mark = (
      tool: 'claude' | 'opencode',
      model: string,
      resetsAt: string | null,
    ) => ({
      tool,
      model,
      scope: model ? ('provider' as const) : ('tool' as const),
      reason: 'toolQuota' as const,
      window: '5h',
      resetsAt,
      at: new Date().toISOString(),
      reported: [],
    });
    const tools = [
      { kind: 'claude' as const, authenticated: true },
      { kind: 'codex' as const, authenticated: true },
      { kind: 'opencode' as const, authenticated: true },
      { kind: 'gemini' as const, authenticated: true },
    ];

    it('shows the Antigravity ceiling on the affected group only', async () => {
      runners[0] = {
        ...runners[0]!,
        tools: [{ kind: 'antigravity', authenticated: true }],
        enabledTools: ['antigravity'],
        quotaLimits: { antigravity: 80 },
        quotaUsage: [
          usage('antigravity', 'five_hour', 82, { target: 'gemini' }),
          usage('antigravity', 'seven_day', 40, { target: '3p' }),
        ],
      };
      renderPage(<RuntimesPage />);
      expect(
        await screen.findByTestId('tool-quota-antigravity'),
      ).toHaveAccessibleName(/Gemini.*82|Claude .*GPT.*40/u);
      const sheet = await openSheet();
      const group = within(sheet).getByText('Gemini').closest('tr')!;
      expect(group).toHaveTextContent('runtimes.quota.ceilingReached');
      expect(
        within(sheet).getByText('Claude / GPT').closest('tr'),
      ).not.toHaveTextContent('runtimes.quota.ceilingReached');
      expect(
        within(sheet).getAllByText('runtimes.quota.ceilingReached'),
      ).toHaveLength(1);
    });

    it('shows the highest share used beside each enabled tool, as the sheet shows it, and nothing without quota data', async () => {
      runners[0] = {
        ...runners[0]!,
        tools,
        enabledTools: ['claude', 'codex', 'opencode'],
        quotaUsage: [
          usage('claude', 'five_hour', 63),
          usage('claude', 'seven_day', 41),
          // A window whose reset has passed no longer counts.
          usage('claude', 'seven_day_opus', 99, {
            resetsAt: new Date(Date.now() - 60_000).toISOString(),
          }),
          usage('codex', '5h', 93),
          usage('opencode', 'credits', 20, { target: 'openrouter' }),
          // A tool turned off shows no quota.
          usage('gemini' as 'codex', '5h', 50),
        ],
      };
      renderPage(<RuntimesPage />);
      const row = await screen.findByTestId('runner-r1');
      const claude = within(row).getByTestId('tool-quota-claude');
      expect(claude).toHaveTextContent('runtimes.quota.percent(percent=63)');
      expect(claude.firstElementChild).not.toHaveAttribute('data-level');
      const codex = within(row).getByTestId('tool-quota-codex');
      expect(codex).toHaveTextContent('runtimes.quota.percent(percent=93)');
      expect(codex.firstElementChild).toHaveAttribute('data-level', 'warn');
      expect(within(row).getByTestId('tool-quota-opencode')).toHaveTextContent(
        'runtimes.quota.percent(percent=20)',
      );
      expect(within(row).queryByTestId('tool-quota-gemini')).toBeNull();
      // The sheet shows the same windows with the same values.
      const sheet = await openSheet();
      const sheetClaude = within(sheet).getByTestId('runner-tool-claude');
      within(sheetClaude).getByText(/usedPercent\(percent=63\)/u);
      within(sheetClaude).getByText(/usedPercent\(percent=41\)/u);
      expect(
        within(sheetClaude).queryByText(/usedPercent\(percent=99\)/u),
      ).toBeNull();
    });

    it('lists each window on hover', async () => {
      runners[0] = {
        ...runners[0]!,
        quotaUsage: [
          usage('claude', 'five_hour', 63, { resetsAt: null }),
          usage('claude', 'seven_day', 41, { resetsAt: null }),
        ],
      };
      renderPage(<RuntimesPage />);
      const row = await screen.findByTestId('runner-r1');
      const claude = within(row).getByTestId('tool-quota-claude');
      await userEvent.hover(claude);
      const tooltip = await screen.findByText(
        // The window is named in the reader's language.
        'format.hours(count=5) · runtimes.quota.usedPercent(percent=63)',
      );
      expect(tooltip.parentElement).toHaveTextContent(
        'format.days(count=7) · runtimes.quota.usedPercent(percent=41)',
      );
    });

    it('marks usage at the pause threshold', async () => {
      runners[0] = {
        ...runners[0]!,
        quotaLimits: { claude: 60 },
        quotaUsage: [usage('claude', 'five_hour', 63)],
      };
      renderPage(<RuntimesPage />);
      const claude = within(await screen.findByTestId('runner-r1')).getByTestId(
        'tool-quota-claude',
      );
      expect(claude.firstElementChild).toHaveAttribute('data-level', 'warn');
    });

    it('says when a tool is out of quota and when it resets, and sums up providers, leaving clearing to the sheet', async () => {
      const resetsAt = soon();
      runners[0] = {
        ...runners[0]!,
        tools,
        enabledTools: ['claude', 'opencode'],
        canClearQuota: true,
        unavailableModels: [
          mark('claude', '', resetsAt),
          mark('opencode', 'openrouter', null),
          mark('opencode', 'anthropic', resetsAt),
          // Another kind of mark is not quota.
          {
            tool: 'claude',
            model: 'claude-x',
            at: new Date().toISOString(),
            reported: [],
          },
        ],
        quotaUsage: [usage('claude', 'five_hour', 100)],
      };
      renderPage(<RuntimesPage />);
      const row = await screen.findByTestId('runner-r1');
      const claude = within(row).getByTestId('tool-quota-claude');
      expect(claude).toHaveTextContent(
        /^runtimes\.quota\.reached · runtimes\.quota\.shortReset\(time=/u,
      );
      expect(within(row).getByTestId('tool-quota-opencode')).toHaveTextContent(
        'runtimes.quota.providers(count=2)',
      );
      expect(
        within(row).queryByRole('button', { name: 'runtimes.quota.clear' }),
      ).toBeNull();
      const sheet = await openSheet();
      expect(
        within(within(sheet).getByTestId('runner-tool-claude')).getByRole(
          'button',
          { name: 'runtimes.quota.clear' },
        ),
      ).toBeInTheDocument();
    });
  });

  it('opens a runtime’s settings from its row: tools with versions and paths, local policy and recent runs', async () => {
    runners[0] = {
      ...runners[0]!,
      policy: { subjects: ['NP-*'], repos: [] },
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    expect(sheet).toHaveClass('data-[side=right]:sm:max-w-[780px]');
    expect(sheet).not.toHaveClass('data-[side=right]:sm:max-w-sm');
    within(sheet).getByText('runtimes.detail.general');
    expect(within(sheet).getByLabelText('runtimes.edit.name')).toHaveValue(
      'Mac Studio',
    );
    const claude = within(sheet).getByTestId('runner-tool-claude');
    within(claude).getByTitle('/usr/bin/claude');
    // The compact table preserves the installed path in its version tooltip.
    expect(within(claude).getByTitle('/usr/bin/claude')).toHaveTextContent(
      '2.1.0',
    );
    within(claude).getByText('runtimes.tool.signedIn');
    within(sheet).getByText('NP-*');
    within(sheet).getByText('runtimes.policy.nothing');
    within(sheet).getByText('runtimes.policy.any');
    expect(callsTo('GET', 'settings/agents/runners/r1/runs')).toHaveLength(0);
    expect(
      callsTo('GET', 'settings/agents/runners/r1/workspaces'),
    ).toHaveLength(0);
    await userEvent.click(
      within(sheet).getByRole('tab', { name: 'runtimes.quota.runs' }),
    );
    const runs = await within(sheet).findByTestId('runner-runs');
    expect(within(runs).getByRole('link', { name: 'Coder' })).toHaveAttribute(
      'href',
      '/samples/1',
    );
    within(runs).getByText('runs.status.completed');
  });

  it('shows a failed run’s reason and what its tool said as one line, and an OpenCode agent by its name without the tool', async () => {
    const said = 'Reconnect OpenCode Console to continue.';
    api.routes['settings/agents/runners/r1/runs'] = () => ({
      data: [
        {
          id: 'failed',
          title: 'OpenCode · Qwen3.8 Flash (opencode)',
          model: 'opencode/qwen3.8-flash',
          shortName: 'Qwen3.8 Flash (opencode)',
          modelTitle: 'OpenCode · opencode/qwen3.8-flash',
          subjectLabel: 'Fix login',
          path: '/samples/1',
          status: 'failed',
          failureReason: 'toolAuth',
          failureDetail: `${said}\u001b[0m\n${'x'.repeat(3000)}`,
          startedAt: null,
          finishedAt: null,
          createdAt: '2026-10-01T08:00:00Z',
        },
        {
          id: 'done',
          title: 'Coder',
          subjectLabel: 'Other',
          path: '/samples/2',
          status: 'completed',
          startedAt: null,
          finishedAt: null,
          createdAt: '2026-10-01T08:00:00Z',
        },
      ],
      meta: { nextCursor: null, total: 2 },
    });
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await userEvent.click(
      within(sheet).getByRole('tab', { name: 'runtimes.quota.runs' }),
    );
    const table = await within(sheet).findByTestId('runner-runs');
    const details = within(table).getAllByTestId('runner-run-failure-detail');
    expect(details).toHaveLength(1);
    // One line: the reason, then what the tool said; the rest stays in the runner's log.
    expect(details[0]!.textContent).toBe(`failures.toolAuth · ${said}`);
    const agentCell = within(table).getByTitle(
      'OpenCode · opencode/qwen3.8-flash',
    );
    expect(agentCell.textContent).toBe('Qwen3.8 Flash (opencode)');
    expect(within(table).getByTitle('Coder').textContent).toBe('Coder');
  });

  it.each([false, true])(
    'uses the native conversation entry (full page: %s) and leaves other conversations unlinked',
    async (fullPage) => {
      api.routes['settings/agents/runners/r1/runs'] = () => ({
        data: [
          {
            id: 'mine',
            title: 'Coder',
            subjectLabel: 'Conversation: Release plan',
            path: '?chat=mine',
            status: 'completed',
            startedAt: null,
            finishedAt: null,
            createdAt: '2026-10-01T08:00:00Z',
          },
          {
            id: 'other',
            title: 'Coder',
            subjectLabel: "Someone else's conversation",
            path: null,
            status: 'completed',
            startedAt: null,
            finishedAt: null,
            createdAt: '2026-10-01T08:00:00Z',
          },
        ],
        meta: { nextCursor: null, total: 1 },
      });
      function Host() {
        const panel = useChatPanel();
        return (
          <ChatPanelScope
            value={{
              ...panel,
              conversationPath: fullPage ? (id) => `/sessions/${id}` : null,
            }}
          >
            <RuntimesPage />
          </ChatPanelScope>
        );
      }
      renderPage(<Host />);
      const sheet = await openSheet();
      await userEvent.click(
        within(sheet).getByRole('tab', { name: 'runtimes.quota.runs' }),
      );
      const table = await within(sheet).findByTestId('runner-runs');
      expect(
        within(table).getByRole('link', { name: 'Conversation: Release plan' }),
      ).toHaveAttribute(
        'href',
        fullPage ? '/sessions/mine' : '/config?chat=mine',
      );
      expect(
        within(table).getByText("Someone else's conversation").closest('a'),
      ).toBeNull();
      await userEvent.click(
        within(table).getByRole('link', { name: 'Conversation: Release plan' }),
      );
      await waitFor(() =>
        expect(screen.queryByTestId('runner-sheet')).toBeNull(),
      );
    },
  );

  it('pages twenty runs with an exact count, retries without losing the page, and returns to cached pages', async () => {
    runners[0] = { ...runners[0]!, recentRunsCount: 41 };
    const row = (id: string) => ({
      id,
      title: id,
      subjectLabel: id,
      status: 'completed',
      startedAt: null,
      finishedAt: null,
      createdAt: '2026-10-01T08:00:00.000Z',
      path: null,
    });
    let fail = true;
    api.routes['settings/agents/runners/r1/runs'] = ({ query }) => {
      if (!query.cursor)
        return {
          data: Array.from({ length: 20 }, (_, i) => row(`first-${i}`)),
          meta: { nextCursor: 'second', total: 41 },
        };
      if (fail) throw new FakeApiError(500);
      return query.cursor === 'second'
        ? {
            data: Array.from({ length: 20 }, (_, i) => row(`second-${i}`)),
            meta: { nextCursor: 'last', total: 41 },
          }
        : { data: [row('last-run')], meta: { nextCursor: null, total: 41 } };
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    const tab = within(sheet).getByRole('tab', { name: 'runtimes.quota.runs' });
    expect(tab).toHaveTextContent('41');
    await userEvent.click(tab);
    const table = await within(sheet).findByTestId('runner-runs');
    const previous = within(table).getByRole('button', {
      name: 'runtimes.detail.runsPrevious',
    });
    const next = within(table).getByRole('button', {
      name: 'runtimes.detail.runsNext',
    });
    expect(previous).toBeDisabled();
    expect(next.closest('nav')?.parentElement?.closest('.border')).toBeNull();
    expect(next.closest('nav')?.parentElement).toHaveClass('mt-3');
    expect(next).toHaveClass('h-7');
    expect(
      within(table).getByText('runtimes.detail.runsTotal(count=41)'),
    ).toBeInTheDocument();
    expect(
      within(table).getByText('runtimes.detail.runsPage(page=1,pageCount=3)'),
    ).toBeInTheDocument();
    expect(within(table).getAllByRole('row')).toHaveLength(21);
    expect(callsTo('GET', 'settings/agents/runners/r1/runs')).toHaveLength(1);
    await userEvent.click(next);
    await within(table).findByRole('alert');
    expect(
      within(table).getByText('first-0', { selector: 'td:first-child' }),
    ).toBeInTheDocument();
    fail = false;
    await userEvent.click(next);
    await within(table).findByText('second-0', { selector: 'td:first-child' });
    expect(within(table).queryByText('first-0')).toBeNull();
    expect(within(table).getAllByRole('row')).toHaveLength(21);
    expect(
      within(table).getByText('runtimes.detail.runsPage(page=2,pageCount=3)'),
    ).toBeInTheDocument();
    await userEvent.click(previous);
    await within(table).findByText('first-0', { selector: 'td:first-child' });
    const before = callsTo('GET', 'settings/agents/runners/r1/runs').length;
    await userEvent.click(next);
    await within(table).findByText('second-0', { selector: 'td:first-child' });
    expect(callsTo('GET', 'settings/agents/runners/r1/runs')).toHaveLength(
      before,
    );
    await userEvent.click(next);
    await within(table).findByText('last-run', { selector: 'td:first-child' });
    expect(within(table).getAllByRole('row')).toHaveLength(2);
    expect(next).toBeDisabled();
    expect(
      within(table).getByText('runtimes.detail.runsPage(page=3,pageCount=3)'),
    ).toBeInTheDocument();
    expect(
      callsTo('GET', 'settings/agents/runners/r1/runs').at(-1)?.query.cursor,
    ).toBe('last');
  });

  it('shows zero total and disables both directions for an empty history', async () => {
    api.routes['settings/agents/runners/r1/runs'] = () => ({
      data: [],
      meta: { total: 0, nextCursor: null },
    });
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await userEvent.click(
      within(sheet).getByRole('tab', { name: 'runtimes.quota.runs' }),
    );
    const history = await within(sheet).findByTestId('runner-runs');
    expect(
      within(history).getByText('runtimes.detail.runsEmpty'),
    ).toBeInTheDocument();
    expect(
      within(history).getByText('runtimes.detail.runsTotal(count=0)'),
    ).toBeInTheDocument();
    expect(
      within(history).getByText('runtimes.detail.runsPage(page=1,pageCount=1)'),
    ).toBeInTheDocument();
    for (const button of within(history).getAllByRole('button'))
      expect(button).toBeDisabled();
  });

  it('shows dates outside today in the browser timezone, including the created-time fallback', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 29, 0, 5));
    try {
      api.routes['settings/agents/runners/r1/runs'] = () => ({
        data: [
          {
            id: 'today',
            title: 'Today',
            status: 'completed',
            startedAt: new Date(2026, 9, 29, 0, 2).toISOString(),
            createdAt: new Date(2026, 9, 28, 23, 58).toISOString(),
          },
          {
            id: 'yesterday',
            title: 'Yesterday',
            status: 'completed',
            startedAt: new Date(2026, 9, 28, 23, 2).toISOString(),
            createdAt: new Date(2026, 9, 28, 23, 2).toISOString(),
          },
          {
            id: 'fallback',
            title: 'No start',
            status: 'completed',
            startedAt: null,
            createdAt: new Date(2026, 9, 28, 22, 2).toISOString(),
          },
        ],
        meta: { nextCursor: null, total: 1 },
      });
      renderPage(<RuntimesPage />);
      const sheet = await openSheet();
      await userEvent.click(
        within(sheet).getByRole('tab', { name: 'runtimes.quota.runs' }),
      );
      const table = await within(sheet).findByTestId('runner-runs');
      expect(within(table).getByText('00:02')).toBeInTheDocument();
      expect(within(table).getByText('Oct 28 23:02')).toHaveClass(
        'whitespace-nowrap',
      );
      expect(within(table).getByText('Oct 28 22:02')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens the same settings from the row’s Edit item', async () => {
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    await userEvent.click(
      within(row).getByRole('button', {
        name: 'runtimes.actionsFor(name=Mac Studio)',
      }),
    );
    fireEvent.click(await screen.findByText('runtimes.edit.button'));
    expect(await screen.findByTestId('runner-sheet')).toBeInTheDocument();
  });

  it('says why a runtime that needs an upgrade takes no work, and how to update it', async () => {
    runners = [
      runner('r3', {
        name: 'Old laptop',
        status: 'upgrade_required',
        version: '0.0.9',
        product: 'nocobase-runner',
        protocolVersion: 2,
        updateVersion: '0.2.0',
      }),
    ];
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r3');
    expect(
      within(row).getByText('runtimes.status.upgrade_required'),
    ).toBeInTheDocument();
    const sheet = await openSheet('r3');
    const notice = within(sheet)
      .getByText('runtimes.upgradeRequired.title')
      .closest<HTMLElement>('[role="status"]')!;
    expect(
      within(notice).getByText(
        /^runtimes\.upgradeRequired\.older\(version=0\.0\.9,protocol=2,required=3–4/u,
      ),
    ).toBeInTheDocument();
    expect(
      within(notice).getByText(
        /^runtimes\.upgradeRequired\.latest\(.*latest=0\.2\.0/u,
      ),
    ).toBeInTheDocument();
    expect(
      within(notice).getByText('nocobase-runner update'),
    ).toBeInTheDocument();
  });

  it('says to install a runner again that does not report how it was installed', async () => {
    runners = [
      runner('r5', {
        name: 'Older laptop',
        status: 'upgrade_required',
        version: '0.0.8',
        product: null,
        protocolVersion: 2,
        updateVersion: null,
      }),
    ];
    renderPage(<RuntimesPage />);
    const sheet = await openSheet('r5');
    expect(
      within(sheet).getByText(/^runtimes\.upgradeRequired\.reinstall/u),
    ).toBeInTheDocument();
    expect(within(sheet).queryByText(/runner update$/u)).toBeNull();
  });

  it('shows each tool’s runs against its own limit beside the tool', async () => {
    runners = [
      runner('r1', {
        slots: 3,
        activeRuns: 3,
        toolSlots: { claude: 2, codex: 5 },
        reportedSlots: 3,
        toolLoad: {
          claude: { slots: 2, free: 0 },
          codex: { slots: 3, free: 2 },
        },
        activeByTool: { claude: 2, codex: 1 },
        enabledTools: ['claude', 'codex'],
        tools: [
          { kind: 'claude', authenticated: true },
          { kind: 'codex', authenticated: true },
        ],
      }),
      runner('r3', { slots: 2, activeRuns: 1, activeByTool: { codex: 1 } }),
    ];
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    const tools = within(row).getByRole('list', {
      name: 'runtimes.columns.tools',
    });
    const claude = within(tools).getByTestId('tool-concurrency-claude');
    expect(claude).toHaveTextContent(
      'runtimes.toolUsage.short(tool=tools.claude,used=2,limit=2)',
    );
    expect(claude).toHaveAttribute('data-full');
    expect(claude).toHaveAccessibleName(
      'runtimes.toolUsage.hint(tool=tools.claude,used=2,limit=2)',
    );
    // A limit above the runtime's total reads as the total, which is what bounds it.
    const codex = within(tools).getByTestId('tool-concurrency-codex');
    expect(codex).toHaveTextContent(
      'runtimes.toolUsage.short(tool=tools.codex,used=1,limit=3)',
    );
    expect(codex).not.toHaveAttribute('data-full');
    // The status column keeps only the runtime's total.
    expect(within(row).getAllByText(/toolUsage/u)).toHaveLength(2);
    const sheet = await openSheet();
    expect(within(sheet).queryByTestId('tool-concurrency-claude')).toBeNull();
    within(sheet).getByText('tools.claude 2/2');
    // Running tools without a configured limit show none.
    expect(
      within(screen.getByTestId('runner-r3')).queryByTestId(
        /^tool-concurrency-/u,
      ),
    ).toBeNull();
  });

  it('shows a runtime built without limits per tool, as code from before them builds it', async () => {
    const {
      toolSlots: _toolSlots,
      toolLoad: _toolLoad,
      activeByTool: _activeByTool,
      ...older
    } = runner('r1', {
      activeRuns: 1,
      slots: 2,
      canManage: true,
      canRevoke: true,
    });
    runners = [older];
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    within(row).getByText(/^runtimes\.activity\.online\(active=1,slots=2,/u);
    expect(within(row).queryByTestId(/^tool-concurrency-/u)).toBeNull();
    const sheet = await openSheet();
    expect(
      within(sheet).getByLabelText(
        'runtimes.toolSlots.inputLabel(tool=tools.claude)',
      ),
    ).toHaveValue('');
    // What it runs per tool is unknown, not zero.
    expect(
      within(within(sheet).getByTestId('runner-tool-claude'))
        .getAllByRole('cell')
        .at(-1),
    ).toBeInTheDocument();
  });

  it('saves limits per coding tool, and clears them', async () => {
    runners[0] = { ...runners[0]!, toolSlots: { codex: 1 } };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    // One table: each tool's switch, sign-in, limit and runs, in one row.
    const claudeRow = within(sheet).getByTestId('runner-tool-claude');
    within(claudeRow).getByRole('switch');
    within(claudeRow).getByText('runtimes.tool.signedIn');
    const claude = within(claudeRow).getByLabelText(
      'runtimes.toolSlots.inputLabel(tool=tools.claude)',
    );
    const codex = within(sheet).getByLabelText(
      'runtimes.toolSlots.inputLabel(tool=tools.codex)',
    );
    expect(codex).toHaveValue('1');
    // Above the max concurrent runs (2): said, and bounded by them.
    fireEvent.change(claude, { target: { value: '3' } });
    expect(
      within(sheet).getByTestId('tool-slots-over-total'),
    ).toHaveTextContent(
      'runtimes.toolSlots.overTotal(tools=tools.claude,slots=2)',
    );
    fireEvent.change(claude, { target: { value: '0' } });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    expect(
      await within(sheet).findByText('runtimes.toolSlots.invalid'),
    ).toBeInTheDocument();
    expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(0);
    fireEvent.change(claude, { target: { value: '2' } });
    fireEvent.change(codex, { target: { value: '' } });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'settings/agents/runners/r1')[0]?.json).toEqual({
      toolSlots: { claude: 2 },
    });
  });

  it('saves the name and concurrency, and warns before sharing with the team', async () => {
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    fireEvent.change(within(sheet).getByLabelText('runtimes.edit.name'), {
      target: { value: 'Studio' },
    });
    fireEvent.change(within(sheet).getByLabelText('connect.slots'), {
      target: { value: '3' },
    });
    fireEvent.click(
      within(sheet).getByRole('radio', { name: /^runtimes\.trust\.team/u }),
    );
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    const warning = await screen.findByRole('alertdialog');
    expect(
      within(warning).getByText('runtimes.share.description'),
    ).toBeInTheDocument();
    expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(0);
    fireEvent.click(
      within(warning).getByRole('button', { name: 'runtimes.share.confirm' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'settings/agents/runners/r1')[0]?.json).toEqual({
      name: 'Studio',
      slots: 3,
      trust: 'team',
    });
  });

  it('shows PATH recovery in details when every reported tool is missing', async () => {
    runners[0] = {
      ...runners[0]!,
      tools: [{ kind: 'codex', authenticated: false, status: 'notInstalled' }],
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    expect(within(sheet).getByText('runtimes.pathHint')).toBeInTheDocument();
    expect(
      within(sheet).getByText('runtimes.trust.isolationHint'),
    ).toBeInTheDocument();
  });

  it('offers build jobs only when the application gives runners jobs', async () => {
    renderPage(<RuntimesPage />);
    let sheet = await openSheet();
    expect(within(sheet).queryByText('runtimes.jobs.allow')).toBeNull();
    cleanup();

    runners[0] = {
      ...runners[0]!,
      offersJobs: true,
      features: ['input', 'jobs.build', 'jobs.git.check'],
    };
    renderPage(<RuntimesPage />);
    sheet = await openSheet();
    within(sheet).getByText('runtimes.jobs.hint(kinds=build, git.check)');
    const jobs = within(sheet).getByRole('switch', {
      name: 'runtimes.jobs.allow',
    });
    expect(jobs).not.toBeChecked();
    fireEvent.click(jobs);
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'settings/agents/runners/r1')[0]?.json).toEqual({
      acceptJobs: true,
    });
  });

  it('adds a personal runtime with one command and shows it connected', async () => {
    renderRoute(<ConnectPage />, '/runtimes/connect', '/runtimes/connect');
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).queryByRole('radio', { name: 'runtimes.trust.team' }),
    ).toBeNull();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'connect.createCredential' }),
    );
    await within(dialog).findByText('connect.after');
    expect(
      callsTo('POST', 'me/agents/runners/registrationTokens')[0]?.json,
    ).toEqual({
      trust: 'ownerOnly',
      enabledTools: ['codex', 'claude'],
      slots: 3,
    });
    expect(within(dialog).getAllByText(/fgreg_secret/u).length).toBeGreaterThan(
      0,
    );
    // The prompt for an agent comes first, then the steps to take by hand; both carry the same credential, and switching
    // systems does not create another one.
    for (const system of ['macos', 'linux', 'windows']) {
      await userEvent.click(
        within(dialog).getByRole('tab', { name: `connect.system.${system}` }),
      );
      const panel = within(within(dialog).getByRole('tabpanel'));
      const callout = panel
        .getByText('connect.promptTitle')
        .closest('[data-agent-prompt]') as HTMLElement;
      expect(callout).not.toBeNull();
      expect(
        within(callout).getByRole('button', { name: 'connect.promptCopy' }),
      ).toBeInTheDocument();
      expect(
        callout.compareDocumentPosition(panel.getByText('connect.manual')) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      await userEvent.click(
        within(callout).getByRole('button', { name: 'connect.promptShow' }),
      );
      expect(
        within(callout).getByText(/connect\.promptBody/u),
      ).toHaveTextContent('--token fgreg_secret');
      if (system === 'windows')
        expect(
          within(callout).getByText(/connect\.promptWindows/u),
        ).toHaveTextContent(/^connect\.promptWindows/u);
      expect(panel.getByText(/^curl -fsSL/u)).toHaveTextContent(
        '--token fgreg_secret',
      );
      if (system === 'windows')
        expect(panel.getByText('wsl --install')).toBeInTheDocument();
      expect(panel.getByText('connect.nodeRequired')).toBeInTheDocument();
    }
    expect(
      callsTo('POST', 'me/agents/runners/registrationTokens'),
    ).toHaveLength(1);
    runners = [...runners, runner('r3', { name: 'build-box', tools: [] })];
    realtime.publish(RUNNERS_TOPIC, {
      kind: 'runners.changed',
      runnerId: 'r3',
    });
    expect(
      await within(dialog).findByText('connect.connected(name=build-box)'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('runtimes.pathHint')).toBeInTheDocument();
  });

  it('lets a manager of runners add a runtime shared with all users', async () => {
    resetApi(
      {
        'settings/agents/runners': () => runners,
        'POST settings/agents/runners/registrationTokens': () => ({
          id: 't1',
          token: 'fgreg_secret',
          trust: 'team',
          expiresAt: '2026-10-01T09:00:00.000Z',
        }),
      },
      ['agents.runners/manage'],
    );
    renderRoute(<ConnectPage />, '/runtimes/connect', '/runtimes/connect');
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('radio', { name: 'runtimes.trust.team' }),
    );
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'connect.createCredential' }),
    );
    await waitFor(() =>
      expect(
        callsTo('POST', 'settings/agents/runners/registrationTokens')[0]?.json,
      ).toEqual({
        trust: 'team',
        enabledTools: ['codex', 'claude'],
        slots: 3,
      }),
    );
  });

  it('turns a coding tool on or off for a runtime, greying the ones that are off', async () => {
    runners[0] = { ...runners[0]!, enabledTools: ['codex', 'pi'] };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    const claude = within(sheet).getByTestId('runner-tool-claude');
    expect(claude).toHaveAttribute('data-enabled', 'false');
    expect(within(claude).getByText('runtimes.tool.off')).toBeInTheDocument();
    // All supported tools remain selectable, including tools awaiting detection.
    expect(within(sheet).getByTestId('runner-tool-pi')).toHaveTextContent(
      'runtimes.tool.checking',
    );

    fireEvent.click(
      within(claude).getByRole('switch', {
        name: 'runtimes.tool.enableLabel(tool=tools.claude,name=Mac Studio)',
      }),
    );
    // A switch is saved with the form, as the limits are.
    expect(claude).toHaveAttribute('data-enabled', 'true');
    expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(0);
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'settings/agents/runners/r1')[0]?.json).toEqual({
      enabledTools: ['claude', 'codex', 'pi'],
    });
  });

  it('turns one tool off out of every tool', async () => {
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    const codex = within(sheet).getByTestId('runner-tool-codex');
    expect(codex).toHaveAttribute('data-enabled', 'true');
    fireEvent.click(within(codex).getByRole('switch'));
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'settings/agents/runners/r1')[0]?.json).toEqual({
      enabledTools: ['claude', 'opencode', 'pi'],
    });
  });

  it('shows the settings read-only to someone who may not manage the runtime', async () => {
    runners[0] = {
      ...runners[0]!,
      canManage: false,
      canChangeTrust: false,
      canRevoke: false,
    };
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    expect(
      within(row).queryByRole('button', { name: /actionsFor/u }),
    ).toBeNull();
    const sheet = await openSheet();
    within(sheet).getByText('runtimes.detail.readOnly');
    expect(within(sheet).getByLabelText('runtimes.edit.name')).toBeDisabled();
    expect(
      within(sheet).queryByRole('button', { name: 'actions.save' }),
    ).toBeNull();
    const toggle = within(
      within(sheet).getByTestId('runner-tool-claude'),
    ).getByRole('switch');
    expect(toggle).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(toggle);
    expect(callsTo('PATCH', 'settings/agents/runners/r1')).toHaveLength(0);
  });

  it("offers a manager of runtimes only revoking someone else's runtime, not changing it", async () => {
    runners[0] = {
      ...runners[0]!,
      canManage: false,
      canChangeTrust: false,
      canRevoke: true,
    };
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    await userEvent.click(
      within(row).getByRole('button', { name: /actionsFor/u }),
    );
    expect(
      await screen.findByText('runtimes.revoke.confirm'),
    ).toBeInTheDocument();
    expect(screen.queryByText('runtimes.edit.button')).toBeNull();
  });

  it('keeps a dialog open until a form inside reports that its save settled', async () => {
    const user = userEvent.setup();
    renderRoute(
      <RouteDialog title='Edit'>
        <form aria-label='Edit form' />
      </RouteDialog>,
      '/orders/edit',
      '/orders/edit',
    );
    const dialog = await screen.findByRole('dialog', { name: 'Edit' });
    const close = () =>
      within(dialog).getByRole('button', { name: 'common.close' });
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

  /** The connect dialog opened over the page before it, with the browser's Back button. */
  async function openConnect() {
    const browser: { back?: () => void; path?: string } = {};
    function Browser() {
      const navigate = useNavigate();
      const { pathname } = useLocation();
      useEffect(() => {
        browser.back = () => void navigate(-1);
        browser.path = pathname;
      });
      return (
        <button onClick={() => void navigate('/runtimes/connect')}>open</button>
      );
    }
    renderPage(
      <>
        <Browser />
        <Routes>
          <Route path='/runtimes/connect' element={<ConnectPage />} />
          <Route path='*' element={null} />
        </Routes>
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    const dialog = await screen.findByRole('dialog');
    const leave = async (way: string) => {
      if (way === 'Escape') await userEvent.keyboard('{Escape}');
      else if (way === 'Back') await act(async () => browser.back!());
      else
        await userEvent.click(
          within(dialog).getByRole('button', { name: way }),
        );
    };
    return { browser, dialog, leave };
  }

  it.each(['actions.cancel', 'common.close', 'Escape', 'Back'])(
    'asks before %s discards a changed concurrency',
    async (way) => {
      const { browser, dialog, leave } = await openConnect();
      const slots = within(dialog).getByLabelText('connect.slots');
      fireEvent.change(slots, { target: { value: '7' } });
      await leave(way);
      await userEvent.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: 'unsavedChanges.keepEditing',
        }),
      );
      await waitFor(() =>
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
      );
      expect(slots).toHaveValue('7');
      await waitFor(() => expect(browser.path).toBe('/runtimes/connect'));
      await leave(way);
      await userEvent.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: 'unsavedChanges.discard',
        }),
      );
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
    },
  );

  it('closes the connect dialog without asking while nothing changed, or once the command is there', async () => {
    const first = await openConnect();
    await first.leave('actions.cancel');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    cleanup();
    const second = await openConnect();
    fireEvent.change(within(second.dialog).getByLabelText('connect.slots'), {
      target: { value: '7' },
    });
    await second.leave('connect.createCredential');
    await within(second.dialog).findByText('connect.after');
    await second.leave('Escape');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('stays open while the command is generated, and keeps why it failed at the top of the form until the next try', async () => {
    let fail!: () => void;
    const answer = api.routes['POST me/agents/runners/registrationTokens'];
    api.routes['POST me/agents/runners/registrationTokens'] = () =>
      new Promise((_resolve, reject) => {
        fail = () => reject(new FakeApiError(500));
      });
    const { browser, dialog, leave } = await openConnect();
    const slots = within(dialog).getByLabelText('connect.slots');
    fireEvent.change(slots, { target: { value: '7' } });
    await leave('connect.createCredential');
    await waitFor(() => expect(fail).toBeDefined());
    for (const way of ['actions.cancel', 'common.close', 'Escape', 'Back'])
      await leave(way);
    await waitFor(() => expect(browser.path).toBe('/runtimes/connect'));
    expect(dialog).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    await act(async () => fail());
    const alert = await within(dialog).findByRole('alert');
    expect(alert).toHaveTextContent('common.requestFailed');
    expect(slots.closest('form')?.firstElementChild).toContainElement(alert);
    expect(alert).toHaveFocus();
    expect(slots).toHaveValue('7');
    expect(toasts).toHaveLength(0);

    api.routes['POST me/agents/runners/registrationTokens'] = answer!;
    await leave('connect.createCredential');
    await within(dialog).findByText('connect.after');
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('adds a runtime that runs only the coding tools checked, with its concurrency', async () => {
    renderRoute(<ConnectPage />, '/runtimes/connect', '/runtimes/connect');
    const dialog = await screen.findByRole('dialog');
    for (const tool of ['command-code', 'trae'])
      expect(
        within(dialog).getByRole('checkbox', { name: `tools.${tool}` }),
      ).not.toBeChecked();
    for (const tool of ['claude', 'codex'])
      expect(
        within(dialog).getByRole('checkbox', { name: `tools.${tool}` }),
      ).toBeChecked();
    for (const tool of ['claude', 'codex'])
      fireEvent.click(
        within(dialog).getByRole('checkbox', { name: `tools.${tool}` }),
      );
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'connect.createCredential' }),
    );
    expect(
      await within(dialog).findByText('connect.toolsRequired'),
    ).toBeInTheDocument();
    expect(
      callsTo('POST', 'me/agents/runners/registrationTokens'),
    ).toHaveLength(0);

    fireEvent.click(
      within(dialog).getByRole('checkbox', { name: 'tools.codex' }),
    );
    const slots = within(dialog).getByLabelText('connect.slots');
    expect(slots).toHaveValue('3');
    fireEvent.change(slots, { target: { value: '65' } });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'connect.createCredential' }),
    );
    expect(
      await within(dialog).findByText('runtimes.edit.slotsInvalid'),
    ).toBeInTheDocument();
    expect(
      callsTo('POST', 'me/agents/runners/registrationTokens'),
    ).toHaveLength(0);
    fireEvent.change(slots, { target: { value: '3' } });
    // Limits per tool are advanced options, folded away until asked for.
    expect(dialog.querySelector('#ag-add-tool-slots-codex')).toBeNull();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'connect.advanced' }),
    );
    // Only the checked tools take a limit.
    await waitFor(() =>
      expect(dialog.querySelector('#ag-add-tool-slots-codex')).not.toBeNull(),
    );
    expect(dialog.querySelector('#ag-add-tool-slots-claude')).toBeNull();
    fireEvent.change(dialog.querySelector('#ag-add-tool-slots-codex')!, {
      target: { value: '1' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'connect.createCredential' }),
    );
    await within(dialog).findByText('connect.after');
    expect(
      callsTo('POST', 'me/agents/runners/registrationTokens')[0]?.json,
    ).toEqual({
      trust: 'ownerOnly',
      enabledTools: ['codex'],
      slots: 3,
      toolSlots: { codex: 1 },
    });
    expect(
      within(dialog).getByText(
        /connect\.tokenToolSlots\(limits=tools\.codex 1\)/u,
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/connect\.tokenTools\(tools=tools\.codex\)/u),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/connect\.tokenSlots\(slots=3\)/u),
    ).toBeInTheDocument();
  });

  function LocationSearch(): ReactElement {
    return <p data-testid='search'>{useLocation().search}</p>;
  }

  it('keeps the open runtime in the address, so back closes its sheet and the link opens it', async () => {
    renderPage(
      <>
        <RuntimesPage />
        <LocationSearch />
      </>,
    );
    const sheet = await openSheet();
    expect(screen.getByTestId('search')).toHaveTextContent('?runtime=r1');
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('runner-sheet')).toBeNull(),
    );
    expect(screen.getByTestId('search')).toHaveTextContent(/^$/u);
  });

  it('opens the runtime the address names', async () => {
    renderRoute(<RuntimesPage />, '/runtimes', '/runtimes?runtime=r1');
    const sheet = await screen.findByTestId('runner-sheet');
    await within(sheet).findByText('runtimes.detail.general');
    expect(
      within(sheet).getByRole('heading', { name: 'Mac Studio' }),
    ).toBeInTheDocument();
  });

  it('offers detecting tools again only to who manages the runtime’s tools, and says it asked', async () => {
    runners[0] = { ...runners[0]!, status: 'online', canManageTools: false };
    const { unmount } = renderPage(<RuntimesPage />);
    let sheet = await openSheet();
    expect(within(sheet).queryByTestId('runner-redetect')).toBeNull();
    unmount();
    runners[0] = { ...runners[0]!, canManageTools: true };
    renderPage(<RuntimesPage />);
    sheet = await openSheet();
    await userEvent.click(within(sheet).getByTestId('runner-redetect'));
    await waitFor(() =>
      expect(toasts.at(-1)?.title).toBe(
        'runtimes.tool.redetectRequested(name=Mac Studio)',
      ),
    );
    expect(callsTo('PATCH', 'settings/agents/runners/r1').at(-1)?.json).toEqual(
      {
        redetectTools: true,
      },
    );
  });

  it('shows a tool’s concurrency in the sheet header capped at the runtime’s', async () => {
    runners[0] = { ...runners[0]!, slots: 2, toolSlots: { claude: 5 } };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    expect(within(sheet).getByText(/tools\.claude 0\/2/u)).toBeInTheDocument();
  });

  it('asks before closing a runtime whose settings changed', async () => {
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await userEvent.type(
      within(sheet).getByLabelText('runtimes.edit.name'),
      ' 2',
    );
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    await userEvent.click(
      within(confirm).getByRole('button', {
        name: 'unsavedChanges.keepEditing',
      }),
    );
    expect(within(sheet).getByLabelText('runtimes.edit.name')).toHaveValue(
      'Mac Studio 2',
    );
  });

  it('keeps the revoke question open, its buttons held, until the runtime is revoked', async () => {
    let finish!: () => void;
    api.routes['POST settings/agents/runners/r1/revoke'] = () =>
      new Promise((resolve) => {
        finish = () => resolve({ ...runners[0]!, status: 'revoked' });
      });
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    await userEvent.click(
      within(row).getByRole('button', { name: /actionsFor/u }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'runtimes.revoke.confirm' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'runtimes.revoke.confirm' }),
    );
    await waitFor(() =>
      expect(
        within(confirm).getByRole('button', { name: 'actions.cancel' }),
      ).toBeDisabled(),
    );
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    finish();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(toasts.at(-1)?.title).toBe('runtimes.revoke.done(name=Mac Studio)');
  });

  it('searches and filters the runtimes in the browser', async () => {
    runners = [
      runners[0]!,
      runner('r3', {
        name: 'Linux box',
        trust: 'team',
        status: 'offline',
        tools: [{ kind: 'codex', version: '1', authenticated: true }],
      }),
      runners[1]!,
    ];
    renderPage(<RuntimesPage />);
    await screen.findByTestId('runner-r3');
    await userEvent.type(screen.getByTestId('runtimes-search'), 'linux');
    expect(screen.queryByTestId('runner-r1')).toBeNull();
    expect(screen.getByTestId('runner-r3')).toBeInTheDocument();
    await userEvent.clear(screen.getByTestId('runtimes-search'));
    await userEvent.click(screen.getByTestId('runtimes-status-filter'));
    await userEvent.click(
      await screen.findByRole('option', { name: 'runtimes.status.online' }),
    );
    await waitFor(() => expect(screen.queryByTestId('runner-r3')).toBeNull());
    expect(screen.getByTestId('runner-r1')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('runtimes-trust-filter'));
    await userEvent.click(
      await screen.findByRole('option', { name: 'runtimes.trust.team' }),
    );
    expect(await screen.findByText('runtimes.noMatch')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'list.clearFilters' }),
    );
    expect(await screen.findByTestId('runner-r3')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('runtimes-tool-filter'));
    await userEvent.click(
      await screen.findByRole('option', { name: 'tools.claude' }),
    );
    await waitFor(() => expect(screen.queryByTestId('runner-r3')).toBeNull());
  });

  it('keeps an empty list, a failed first load and its retry apart', async () => {
    let answer: () => unknown = () => {
      throw new FakeApiError(500);
    };
    api.routes['settings/agents/runners'] = () => answer();
    renderPage(<RuntimesPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'runtimes.loadFailed',
    );
    expect(screen.queryByText('runtimes.emptyTitle')).toBeNull();
    expect(screen.queryByRole('button', { name: 'runtimes.add' })).toBeNull();

    let finish!: (value: unknown) => void;
    answer = () => new Promise((resolve) => (finish = resolve));
    await userEvent.click(screen.getByRole('button', { name: 'list.retry' }));
    // The failure stays on screen while the retry runs.
    expect(
      await screen.findByRole('button', { name: 'list.retrying' }),
    ).toBeDisabled();
    finish([]);
    expect(await screen.findByText('runtimes.emptyTitle')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByTestId('runtimes-search')).toBeNull();
    expect(
      screen.getAllByRole('button', { name: 'runtimes.add' }),
    ).toHaveLength(1);
  });

  function HistoryButtons(): ReactElement {
    const navigate = useNavigate();
    return (
      <>
        <button type='button' onClick={() => void navigate(-1)}>
          history-back
        </button>
        <button type='button' onClick={() => void navigate(1)}>
          history-forward
        </button>
      </>
    );
  }

  it('closes and reopens a runtime with the browser’s back and forward, and keeps unsaved settings when asked', async () => {
    renderPage(
      <>
        <RuntimesPage />
        <LocationSearch />
        <HistoryButtons />
      </>,
    );
    await openSheet();
    fireEvent.click(screen.getByText('history-back'));
    await waitFor(() =>
      expect(screen.queryByTestId('runner-sheet')).toBeNull(),
    );
    expect(screen.getByTestId('search')).toHaveTextContent(/^$/u);
    fireEvent.click(screen.getByText('history-forward'));
    const sheet = await screen.findByTestId('runner-sheet');
    await within(sheet).findByText('runtimes.detail.general');
    expect(screen.getByTestId('search')).toHaveTextContent('?runtime=r1');
    fireEvent.change(within(sheet).getByLabelText('runtimes.edit.name'), {
      target: { value: 'Studio' },
    });
    fireEvent.click(screen.getByText('history-back'));
    // Asked from the history rather than from inside the sheet, the question is the page's top layer.
    const confirm = await screen.findByRole('alertdialog', { hidden: true });
    fireEvent.click(
      within(confirm).getByRole('button', {
        name: 'unsavedChanges.keepEditing',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(screen.getByTestId('search')).toHaveTextContent('?runtime=r1');
    expect(within(sheet).getByLabelText('runtimes.edit.name')).toHaveValue(
      'Studio',
    );
  });

  it('asks before dropping a tool switch made by who manages only the runtime’s tools', async () => {
    runners[0] = {
      ...runners[0]!,
      canManage: false,
      canManageTools: true,
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    fireEvent.click(
      within(within(sheet).getByTestId('runner-tool-claude')).getByRole(
        'switch',
      ),
    );
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'unsavedChanges.title',
    );
  });

  it('covers the runtime’s sheet with a backdrop while asking before sharing it', async () => {
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    fireEvent.click(
      within(sheet).getByRole('radio', { name: /^runtimes\.trust\.team/u }),
    );
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    await screen.findByRole('alertdialog');
    // The nested question renders its own backdrop above the sheet, so the sheet behind cannot be clicked.
    expect(
      document.querySelectorAll('[data-slot="alert-dialog-overlay"]'),
    ).toHaveLength(1);
  });

  const openRunLink = async (sheet: HTMLElement): Promise<HTMLElement> => {
    await userEvent.click(
      within(sheet).getByRole('tab', { name: 'runtimes.quota.runs' }),
    );
    const runs = await within(sheet).findByTestId('runner-runs');
    return within(runs).getByRole('link', { name: 'Coder' });
  };

  it('opens a run from a runtime without changes in one step', async () => {
    renderRoute(<RuntimesPage />, '/runtimes', '/runtimes?runtime=r1');
    const sheet = await screen.findByTestId('runner-sheet');
    await within(sheet).findByText('runtimes.detail.general');
    fireEvent.click(await openRunLink(sheet));
    expect(await screen.findByText('elsewhere')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/samples/1');
    expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull();
  });

  it('asks before opening a run from a runtime with unsaved settings, and opens it once discarded', async () => {
    renderRoute(<RuntimesPage />, '/runtimes', '/runtimes?runtime=r1');
    const sheet = await screen.findByTestId('runner-sheet');
    await within(sheet).findByText('runtimes.detail.general');
    fireEvent.change(within(sheet).getByLabelText('runtimes.edit.name'), {
      target: { value: 'Studio' },
    });
    const link = await openRunLink(sheet);
    fireEvent.click(link);
    fireEvent.click(
      within(
        await screen.findByRole('alertdialog', { hidden: true }),
      ).getByRole('button', {
        name: 'unsavedChanges.keepEditing',
        hidden: true,
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull(),
    );
    expect(screen.queryByText('elsewhere')).toBeNull();
    expect(screen.getByTestId('runner-sheet')).toBeInTheDocument();
    await userEvent.click(
      within(sheet).getByRole('tab', { name: 'runtimes.quota.overview' }),
    );
    expect(within(sheet).getByLabelText('runtimes.edit.name')).toHaveValue(
      'Studio',
    );
    fireEvent.click(await openRunLink(sheet));
    fireEvent.click(
      within(
        await screen.findByRole('alertdialog', { hidden: true }),
      ).getByRole('button', { name: 'unsavedChanges.discard', hidden: true }),
    );
    expect(await screen.findByText('elsewhere')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/samples/1');
  });

  it('does not ask about input that saves as what the runtime already has, nor right after a save', async () => {
    renderPage(<RuntimesPage />);
    let sheet = await openSheet();
    fireEvent.change(within(sheet).getByLabelText('runtimes.edit.name'), {
      target: { value: ' Mac Studio ' },
    });
    fireEvent.change(within(sheet).getByLabelText('connect.slots'), {
      target: { value: '02' },
    });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('runner-sheet')).toBeNull(),
    );
    expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull();
    // A real change saved, then closed at once, before the runtime is read again.
    api.routes['PATCH settings/agents/runners/r1'] = (request) => ({
      ...runners[0],
      ...(request.json as object),
    });
    api.routes['settings/agents/runners/r1'] = () =>
      new Promise(() => {
        // Never answers again: the sheet relies on what the save returned.
      });
    sheet = await openSheet();
    fireEvent.change(within(sheet).getByLabelText('runtimes.edit.name'), {
      target: { value: 'Studio' },
    });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(toasts.at(-1)?.title).toBe('runtimes.edit.saved(name=Studio)'),
    );
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('runner-sheet')).toBeNull(),
    );
    expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull();
  });

  it('asks before closing a runtime with a pause threshold typed but not applied', async () => {
    runners[0] = { ...runners[0]!, canManage: true };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    fireEvent.change(
      within(sheet).getByRole('spinbutton', {
        name: 'runtimes.quota.ceilingInput(tool=tools.claude)',
      }),
      { target: { value: '80' } },
    );
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    expect(
      await screen.findByRole('alertdialog', { hidden: true }),
    ).toHaveTextContent('unsavedChanges.title');
  });

  it('keeps a second pause threshold typed while the runtime is read again after applying the first', async () => {
    runners[0] = { ...runners[0]!, canManage: true };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    const input = () =>
      within(sheet).getByRole('spinbutton', {
        name: 'runtimes.quota.ceilingInput(tool=tools.claude)',
      });
    // After the apply the runtime is read again, and that read never answers here.
    api.routes['PATCH settings/agents/runners/r1'] = (request) => {
      const patch = (request.json as { quotaLimitsPatch: { claude: number } })
        .quotaLimitsPatch;
      runners[0] = { ...runners[0]!, quotaLimits: { ...patch } };
      api.routes['settings/agents/runners/r1'] = () =>
        new Promise(() => undefined);
      return runners[0];
    };
    fireEvent.change(input(), { target: { value: '80' } });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'runtimes.quota.ceilingSave' }),
    );
    await waitFor(() =>
      expect(toasts.at(-1)?.title).toBe(
        'runtimes.quota.ceilingSaved(tool=tools.claude,value=80)',
      ),
    );
    await waitFor(() => expect(input()).toBeEnabled());
    // Applied and not read back yet: closing now asks nothing.
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('runner-sheet')).toBeNull(),
    );
    expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull();
  });

  it('asks about a pause threshold typed again before the runtime is read back, and keeps it once read', async () => {
    runners[0] = { ...runners[0]!, canManage: true };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    const input = () =>
      within(sheet).getByRole('spinbutton', {
        name: 'runtimes.quota.ceilingInput(tool=tools.claude)',
      });
    let finishRead!: () => void;
    api.routes['PATCH settings/agents/runners/r1'] = (request) => {
      const patch = (request.json as { quotaLimitsPatch: { claude: number } })
        .quotaLimitsPatch;
      runners[0] = { ...runners[0]!, quotaLimits: { ...patch } };
      api.routes['settings/agents/runners/r1'] = () =>
        new Promise((resolve) => {
          finishRead = () => resolve(runners[0]);
        });
      return runners[0];
    };
    fireEvent.change(input(), { target: { value: '80' } });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'runtimes.quota.ceilingSave' }),
    );
    await waitFor(() => expect(input()).toBeEnabled());
    fireEvent.change(input(), { target: { value: '90' } });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    const confirm = await screen.findByRole('alertdialog', { hidden: true });
    fireEvent.click(
      within(confirm).getByRole('button', {
        name: 'unsavedChanges.keepEditing',
        hidden: true,
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull(),
    );
    // The read after the first apply arrives: the second value stays as typed, still unsaved.
    await act(async () => {
      finishRead();
    });
    expect(input()).toHaveValue(90);
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    expect(
      await screen.findByRole('alertdialog', { hidden: true }),
    ).toHaveTextContent('unsavedChanges.title');
  });

  it('shows the revoked runtimes a search matches without saying nothing matches', async () => {
    renderPage(<RuntimesPage />);
    await screen.findByTestId('runner-r1');
    await userEvent.type(screen.getByTestId('runtimes-search'), 'old-box');
    await waitFor(() => expect(screen.queryByTestId('runner-r1')).toBeNull());
    expect(screen.queryByText('runtimes.noMatch')).toBeNull();
    expect(
      screen.getByText('runtimes.revokedList(count=1)'),
    ).toBeInTheDocument();
    await userEvent.clear(screen.getByTestId('runtimes-search'));
    await userEvent.type(screen.getByTestId('runtimes-search'), 'nothing-here');
    expect(await screen.findByText('runtimes.noMatch')).toBeInTheDocument();
  });
});
