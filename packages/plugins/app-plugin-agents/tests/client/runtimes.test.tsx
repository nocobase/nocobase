import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RUNNERS_TOPIC } from '../../shared/realtime.js';
import type { RunnerSummary } from '../../shared/runners.js';
import {
  api,
  callsTo,
  clientMocks,
  FakeApiError,
  realtime,
  resetApi,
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

const { default: RuntimesPage } =
  await import('../../client/pages/runtimes/index.js');
const { default: ConnectPage } =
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
      'agents/runs': () => [],
      'agents/runners': () => runners,
      'agents/runners/r1': () => runners[0],
      'agents/runners/r2': () => runners[1],
      'agents/runners/r1/workspaces': () =>
        workspacePage(runners[0]?.workspaceUsage),
      'agents/runners/r1/runs': () => ({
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
      'PATCH agents/runners/r1': (request) => ({
        ...runners[0],
        ...(request.json as object),
      }),
      'POST agents/runners/registrationTokens': (request) => ({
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
    api.routes[`agents/runners/${id}`] ??= () =>
      runners.find((item) => item.id === id);
    fireEvent.click(await screen.findByTestId(`runner-${id}`));
    const sheet = await screen.findByTestId('runner-sheet');
    await within(sheet).findByText('runtimesPage.sheet.purpose');
    return sheet;
  };

  /** Shows the sheet's coding tools tab. */
  const openTools = async (sheet: HTMLElement): Promise<void> => {
    await userEvent.click(
      within(sheet).getByRole('tab', { name: 'runtimesPage.sheet.tabs.tools' }),
    );
  };

  const openWorkspaces = async (sheet: HTMLElement): Promise<void> => {
    await userEvent.click(
      within(sheet).getByRole('tab', {
        name: 'runtimesPage.sheet.tabs.workspaces',
      }),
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
    await openTools(sheet);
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
    api.routes['agents/runners/r1'] = () =>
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
    api.routes['agents/runners/r1'] = () => runners[0];
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'common.retry' }),
    );
    await within(sheet).findByText('runtimesPage.sheet.purpose');
    expect(callsTo('GET', 'agents/runners/r1')).toHaveLength(2);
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
    api.routes['agents/runners'] = () => [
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
    api.routes['agents/runners/r1'] = () => detail;
    api.routes['agents/runners/r1/workspaces'] = () =>
      workspacePage(detail.workspaceUsage);
    renderPage(<RuntimesPage />);
    await screen.findByTestId('runner-r1');
    expect(callsTo('GET', 'agents/runners/r1')).toHaveLength(0);
    const sheet = await openSheet();
    await openWorkspaces(sheet);
    expect(callsTo('GET', 'agents/runners/r1')).toHaveLength(1);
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
    api.routes['agents/runners/r1/workspaces'] = ({ query }) => {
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
    api.routes['POST agents/runners/r1/quota/clear'] = () => {
      runners[0] = { ...runners[0]!, unavailableModels: [], quotaRevision: 5 };
      return undefined;
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await openTools(sheet);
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
    expect(callsTo('POST', 'agents/runners/r1/quota/clear')).toHaveLength(0);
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
    expect(callsTo('POST', 'agents/runners/r1/quota/clear')).toHaveLength(1);
    expect(confirm).not.toHaveBeenCalled();
    expect(callsTo('POST', 'agents/runners/r1/quota/clear')[0]?.json).toEqual({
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
    api.routes['POST agents/runners/r1/quota/clear'] = () => {
      runners[0] = { ...runners[0]!, unavailableModels: [] };
      return undefined;
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await openTools(sheet);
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
      expect(callsTo('POST', 'agents/runners/r1/quota/clear')).toHaveLength(1),
    );
    expect(callsTo('POST', 'agents/runners/r1/quota/clear')[0]?.json).toEqual({
      tool: 'claude',
      scope: 'model',
      target: 'claude-opus-5-5',
      window: 'seven_day_opus',
    });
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

  it('lists each runtime as one overview row, without switches', async () => {
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    within(row).getByText('Mac Studio');
    within(row).getByText(/^macOS arm64 · runtimesPage\.personal/u);
    // Never the host name.
    expect(within(row).queryByText(/r1\.local/u)).toBeNull();
    within(row).getByText('runtimesPage.state.running(active=1,slots=2)');
    // The version itself, in monospace; no upgrade mark while it is the latest.
    within(row).getByText('0.1.0');
    expect(within(row).queryByText(/runtimesPage\.upgradeTo/u)).toBeNull();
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
      screen.getByText('runtimesPage.revoked(count=1)'),
    ).toBeInTheDocument();
  });

  it('shows online concurrency even when full, and how long a runtime has been offline', async () => {
    runners = [
      runner('r1', { activeRuns: 1, slots: 1 }),
      runner('r4', { status: 'offline' }),
    ];
    renderPage(<RuntimesPage />);
    const busy = await screen.findByTestId('runner-r1');
    within(busy).getByText('runtimesPage.state.running(active=1,slots=1)');
    within(screen.getByTestId('runner-r4')).getByText(
      /^runtimesPage\.state\.offline\(/u,
    );
  });

  it('marks a runner a newer version is served for, with the command that updates it', async () => {
    runners[0] = { ...runners[0]!, updateVersion: '0.2.0' };
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    // A user's press, not a bare click event: it lets React finish wiring a trigger that has just appeared.
    await userEvent.click(
      within(row).getByText('runtimesPage.upgradeTo(version=0.2.0)'),
    );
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
    expect(within(row).queryByText('0.1.0')).toBeNull();
    expect(within(row).queryByText(/runtimesPage\.upgradeTo/u)).toBeNull();
  });

  describe('quota in the list', () => {
    const soon = () => new Date(Date.now() + 3_600_000).toISOString();
    const usage = (
      tool: 'claude' | 'codex' | 'opencode',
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

    it('shows the fullest window of the enabled tools, as the sheet shows it, and nothing without quota data', async () => {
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
      const quota = within(row).getByTestId('runtime-quota');
      within(quota).getByText(
        'runtimesPage.quotaWindow(tool=tools.codex,window=5h)',
      );
      const codex = within(row).getByTestId('tool-quota-codex');
      expect(codex).toHaveTextContent('runtimes.quota.percent(percent=93)');
      expect(codex.firstElementChild).toHaveAttribute('data-level', 'warn');
      expect(within(row).queryByTestId('tool-quota-claude')).toBeNull();
      expect(within(row).queryByTestId('tool-quota-gemini')).toBeNull();
      // The sheet shows every window with the same values.
      const sheet = await openSheet();
      await openTools(sheet);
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
        '5h · runtimes.quota.usedPercent(percent=63)',
      );
      expect(tooltip.parentElement).toHaveTextContent(
        '7d · runtimes.quota.usedPercent(percent=41)',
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
      expect(
        within(row).queryByRole('button', { name: 'runtimes.quota.clear' }),
      ).toBeNull();
      const sheet = await openSheet();
      await openTools(sheet);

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
    expect(sheet).toHaveClass('data-[side=right]:sm:max-w-[640px]');
    expect(sheet).not.toHaveClass('data-[side=right]:sm:max-w-sm');
    within(sheet).getByText('runtimesPage.sheet.purpose');
    expect(within(sheet).getByLabelText('runtimesPage.sheet.name')).toHaveValue(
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
    expect(callsTo('GET', 'agents/runners/r1/runs')).toHaveLength(0);
    expect(callsTo('GET', 'agents/runners/r1/workspaces')).toHaveLength(0);
    await userEvent.click(
      within(sheet).getByRole('tab', { name: 'runtimesPage.sheet.tabs.runs' }),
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
    api.routes['agents/runners/r1/runs'] = () => ({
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
      within(sheet).getByRole('tab', { name: 'runtimesPage.sheet.tabs.runs' }),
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
      api.routes['agents/runners/r1/runs'] = () => ({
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
        within(sheet).getByRole('tab', {
          name: 'runtimesPage.sheet.tabs.runs',
        }),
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
    api.routes['agents/runners/r1/runs'] = ({ query }) => {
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
    const tab = within(sheet).getByRole('tab', {
      name: 'runtimesPage.sheet.tabs.runs',
    });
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
    expect(within(table).getAllByTestId('runner-run')).toHaveLength(20);
    expect(callsTo('GET', 'agents/runners/r1/runs')).toHaveLength(1);
    await userEvent.click(next);
    await within(table).findByRole('alert');
    expect(
      within(table).getByText('first-0', { selector: 'li p' }),
    ).toBeInTheDocument();
    fail = false;
    await userEvent.click(next);
    await within(table).findByText('second-0', { selector: 'li p' });
    expect(within(table).queryByText('first-0')).toBeNull();
    expect(within(table).getAllByTestId('runner-run')).toHaveLength(20);
    expect(
      within(table).getByText('runtimes.detail.runsPage(page=2,pageCount=3)'),
    ).toBeInTheDocument();
    await userEvent.click(previous);
    await within(table).findByText('first-0', { selector: 'li p' });
    const before = callsTo('GET', 'agents/runners/r1/runs').length;
    await userEvent.click(next);
    await within(table).findByText('second-0', { selector: 'li p' });
    expect(callsTo('GET', 'agents/runners/r1/runs')).toHaveLength(before);
    await userEvent.click(next);
    await within(table).findByText('last-run', { selector: 'li p' });
    expect(within(table).getAllByTestId('runner-run')).toHaveLength(1);
    expect(next).toBeDisabled();
    expect(
      within(table).getByText('runtimes.detail.runsPage(page=3,pageCount=3)'),
    ).toBeInTheDocument();
    expect(callsTo('GET', 'agents/runners/r1/runs').at(-1)?.query.cursor).toBe(
      'last',
    );
  });

  it('shows zero total and disables both directions for an empty history', async () => {
    api.routes['agents/runners/r1/runs'] = () => ({
      data: [],
      meta: { total: 0, nextCursor: null },
    });
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await userEvent.click(
      within(sheet).getByRole('tab', { name: 'runtimesPage.sheet.tabs.runs' }),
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
      api.routes['agents/runners/r1/runs'] = () => ({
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
        within(sheet).getByRole('tab', {
          name: 'runtimesPage.sheet.tabs.runs',
        }),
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
    fireEvent.click(await screen.findByText('runtimesPage.menu.open'));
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

  it('shows each tool’s runs against its own limit in the sheet, and only the total in the list', async () => {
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
    ];
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    within(row).getByText('runtimesPage.state.running(active=3,slots=3)');
    expect(within(row).queryByTestId(/^tool-concurrency-/u)).toBeNull();
    const sheet = await openSheet();
    await openTools(sheet);
    const claude = within(sheet).getByTestId('runner-tool-claude');
    expect(
      within(claude).getByLabelText(
        'runtimes.toolSlots.inputLabel(tool=tools.claude)',
      ),
    ).toHaveValue('2');
    expect(within(claude).getAllByRole('cell').at(-1)).toHaveTextContent('2');
    const codex = within(sheet).getByTestId('runner-tool-codex');
    expect(within(codex).getAllByRole('cell').at(-1)).toHaveTextContent('1');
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
    within(row).getByText('runtimesPage.state.running(active=1,slots=2)');
    const sheet = await openSheet();
    await openTools(sheet);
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
    await openTools(sheet);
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
      within(sheet).getByRole('button', { name: 'runtimesPage.sheet.save' }),
    );
    expect(
      await within(sheet).findByText('runtimes.toolSlots.invalid'),
    ).toBeInTheDocument();
    expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(0);
    fireEvent.change(claude, { target: { value: '2' } });
    fireEvent.change(codex, { target: { value: '' } });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'runtimesPage.sheet.save' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/runners/r1')[0]?.json).toEqual({
      toolSlots: { claude: 2 },
    });
  });

  it('saves the name and concurrency, and warns before sharing with the team', async () => {
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    fireEvent.change(within(sheet).getByLabelText('runtimesPage.sheet.name'), {
      target: { value: 'Studio' },
    });
    fireEvent.change(within(sheet).getByLabelText('runtimesPage.sheet.slots'), {
      target: { value: '3' },
    });
    await userEvent.click(
      within(sheet).getByRole('combobox', {
        name: 'runtimesPage.sheet.purpose',
      }),
    );
    await userEvent.click(
      await screen.findByRole('option', {
        name: 'runtimesPage.sheet.purposeTeam',
      }),
    );
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'runtimesPage.sheet.save' }),
    );
    const warning = await screen.findByRole('alertdialog');
    expect(
      within(warning).getByText('runtimes.share.description'),
    ).toBeInTheDocument();
    expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(0);
    fireEvent.click(
      within(warning).getByRole('button', { name: 'runtimes.share.confirm' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/runners/r1')[0]?.json).toEqual({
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
    await openTools(sheet);
    expect(within(sheet).getByText('runtimes.pathHint')).toBeInTheDocument();
  });

  it('offers build jobs only when the application gives runners jobs', async () => {
    renderPage(<RuntimesPage />);
    let sheet = await openSheet();
    expect(within(sheet).queryByText('runtimesPage.sheet.jobs')).toBeNull();
    cleanup();

    runners[0] = {
      ...runners[0]!,
      offersJobs: true,
      features: ['input', 'jobs.build', 'jobs.git.check'],
    };
    renderPage(<RuntimesPage />);
    sheet = await openSheet();
    within(sheet).getByTitle('runtimes.jobs.hint(kinds=build, git.check)');
    const jobs = within(sheet).getByRole('switch', {
      name: 'runtimesPage.sheet.jobs',
    });
    expect(jobs).not.toBeChecked();
    fireEvent.click(jobs);
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'runtimesPage.sheet.save' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/runners/r1')[0]?.json).toEqual({
      acceptJobs: true,
    });
  });

  it('adds a personal runtime in three steps: purpose, install, then the tools it found', async () => {
    api.routes['agents/runners/r3'] = () =>
      runners.find((item) => item.id === 'r3');
    api.routes['PATCH agents/runners/r3'] = (request) => ({
      ...runners.find((item) => item.id === 'r3')!,
      ...(request.json as object),
    });
    renderRoute(<ConnectPage />, '/runtimes/connect', '/runtimes/connect');
    const dialog = await screen.findByRole('dialog');
    // Only someone who manages runtimes may add a team one.
    expect(
      within(dialog).getByRole('radio', {
        name: /runtimesPage\.connect\.team/u,
      }),
    ).toHaveAttribute('aria-disabled', 'true');
    // No coding tool is chosen in advance.
    expect(within(dialog).queryByRole('checkbox')).toBeNull();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'runtimesPage.connect.next' }),
    );
    await within(dialog).findByText('runtimesPage.connect.waiting');
    expect(
      callsTo('POST', 'agents/runners/registrationTokens')[0]?.json,
    ).toEqual({ trust: 'ownerOnly', slots: 3 });
    expect(within(dialog).getByText(/^curl -fsSL/u)).toHaveTextContent(
      '--token fgreg_secret',
    );
    await userEvent.click(
      within(dialog).getByRole('tab', {
        name: 'runtimesPage.connect.system.wsl',
      }),
    );
    expect(within(dialog).getByText('wsl --install')).toBeInTheDocument();
    // Going back and on again keeps the same token.
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'runtimesPage.connect.back' }),
    );
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'runtimesPage.connect.next' }),
    );
    await within(dialog).findByText('runtimesPage.connect.waiting');
    expect(callsTo('POST', 'agents/runners/registrationTokens')).toHaveLength(
      1,
    );
    expect(
      within(dialog).getByRole('button', {
        name: 'runtimesPage.connect.check',
      }),
    ).toBeDisabled();

    runners = [
      ...runners,
      runner('r3', {
        name: 'build-box',
        canManage: true,
        installedTools: ['claude', 'codex'],
        enabledTools: ['codex', 'claude'],
        tools: [
          { kind: 'claude', version: '2.3.1', authenticated: true },
          { kind: 'codex', authenticated: false },
        ],
      }),
    ];
    realtime.publish(RUNNERS_TOPIC, {
      kind: 'runners.changed',
      runnerId: 'r3',
    });
    expect(
      await within(dialog).findByText(
        'runtimesPage.connect.connectedTitle(name=build-box)',
      ),
    ).toBeInTheDocument();
    within(dialog).getByText('runtimesPage.connect.detected(count=2)');
    const codex = within(dialog).getByTestId('connect-tool-codex');
    within(codex).getByText('runtimesPage.connect.signIn(name=build-box)');
    await userEvent.click(
      within(codex).getByRole('button', {
        name: 'runtimesPage.connect.redetect',
      }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/runners/r3')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/runners/r3')[0]?.json).toEqual({
      redetectTools: true,
    });
    // A switch saves at once.
    await userEvent.click(
      within(within(dialog).getByTestId('connect-tool-claude')).getByRole(
        'switch',
      ),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/runners/r3')).toHaveLength(2),
    );
    expect(callsTo('PATCH', 'agents/runners/r3')[1]?.json).toEqual({
      enabledTools: ['codex'],
    });
    expect(within(dialog).queryByTestId('connect-tool-gemini')).toBeNull();
  });

  it('offers every tool to turn on for a runner that does not report its installed tools', async () => {
    api.routes['agents/runners/r3'] = () =>
      runners.find((item) => item.id === 'r3');
    renderRoute(<ConnectPage />, '/runtimes/connect', '/runtimes/connect');
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'runtimesPage.connect.next' }),
    );
    await within(dialog).findByText('runtimesPage.connect.waiting');
    runners = [...runners, runner('r3', { name: 'old-runner' })];
    realtime.publish(RUNNERS_TOPIC, {
      kind: 'runners.changed',
      runnerId: 'r3',
    });
    await within(dialog).findByText('runtimesPage.connect.oldRunner');
    within(dialog).getByTestId('connect-tool-gemini');
    within(dialog).getByTestId('connect-tool-claude');
  });

  it('lets a manager of runners add a runtime shared with all users', async () => {
    resetApi(
      {
        'agents/runners': () => runners,
        'POST agents/runners/registrationTokens': () => ({
          id: 't1',
          token: 'fgreg_secret',
          trust: 'team',
          enabledTools: null,
          slots: 3,
          expiresAt: '2026-10-01T09:00:00.000Z',
        }),
      },
      ['agents.runners/manage'],
    );
    renderRoute(<ConnectPage />, '/runtimes/connect', '/runtimes/connect');
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('radio', {
        name: /runtimesPage\.connect\.team/u,
      }),
    );
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'runtimesPage.connect.next' }),
    );
    await waitFor(() =>
      expect(
        callsTo('POST', 'agents/runners/registrationTokens')[0]?.json,
      ).toEqual({ trust: 'team', slots: 3 }),
    );
  });

  it('checks the concurrency before making a token', async () => {
    renderRoute(<ConnectPage />, '/runtimes/connect', '/runtimes/connect');
    const dialog = await screen.findByRole('dialog');
    const slots = within(dialog).getByLabelText('runtimesPage.connect.slots');
    expect(slots).toHaveValue('3');
    fireEvent.change(slots, { target: { value: '65' } });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'runtimesPage.connect.next' }),
    );
    expect(
      await within(dialog).findByText('runtimes.edit.slotsInvalid'),
    ).toBeInTheDocument();
    expect(callsTo('POST', 'agents/runners/registrationTokens')).toHaveLength(
      0,
    );
    fireEvent.change(slots, { target: { value: '2' } });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'runtimesPage.connect.next' }),
    );
    await waitFor(() =>
      expect(
        callsTo('POST', 'agents/runners/registrationTokens')[0]?.json,
      ).toEqual({ trust: 'ownerOnly', slots: 2 }),
    );
  });

  it('turns a coding tool on or off for a runtime, greying the ones that are off', async () => {
    runners[0] = { ...runners[0]!, enabledTools: ['codex', 'pi'] };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await openTools(sheet);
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
    expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(0);
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'runtimesPage.sheet.save' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/runners/r1')[0]?.json).toEqual({
      enabledTools: ['claude', 'codex', 'pi'],
    });
  });

  it('turns one tool off out of every tool', async () => {
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await openTools(sheet);
    const codex = within(sheet).getByTestId('runner-tool-codex');
    expect(codex).toHaveAttribute('data-enabled', 'true');
    fireEvent.click(within(codex).getByRole('switch'));
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'runtimesPage.sheet.save' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/runners/r1')[0]?.json).toEqual({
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
    expect(within(sheet).queryByRole('textbox')).toBeNull();
    expect(
      within(sheet).queryByRole('button', { name: 'runtimesPage.sheet.save' }),
    ).toBeNull();
    expect(
      within(sheet).queryByRole('button', {
        name: 'runtimesPage.pause.button',
      }),
    ).toBeNull();
    await openTools(sheet);
    const toggle = within(
      within(sheet).getByTestId('runner-tool-claude'),
    ).getByRole('switch');
    expect(toggle).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(toggle);
    expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(0);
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
      await screen.findByText('runtimesPage.menu.revoke'),
    ).toBeInTheDocument();
    expect(screen.queryByText('runtimesPage.menu.pause')).toBeNull();
  });

  it('sums up the runtimes in four cards and warns of an offline one while conversations queue', async () => {
    runners = [
      runner('r1', {
        name: 'build-02',
        trust: 'team',
        slots: 4,
        activeRuns: 3,
      }),
      runner('r3', { name: 'laptop', slots: 2 }),
      runner('r4', { name: 'build-01', trust: 'team', status: 'offline' }),
      runner('r2', { name: 'old-box', status: 'revoked', tools: [] }),
    ];
    api.routes['agents/runs'] = () => [
      { id: 'q1', agentType: 'runner', status: 'queued' },
      { id: 'q2', agentType: 'runner', status: 'queued' },
      { id: 'q3', agentType: 'online', status: 'queued' },
    ];
    renderPage(<RuntimesPage />);
    const online = await screen.findByTestId('runtimes-stat-online');
    expect(online).toHaveTextContent('2 / 3');
    expect(online).toHaveTextContent(
      /runtimesPage\.stats\.offlineOne\(name=build-01,/u,
    );
    const running = screen.getByTestId('runtimes-stat-running');
    expect(running).toHaveTextContent('3');
    expect(running).toHaveTextContent(
      'runtimesPage.stats.runningOn(name=build-02)',
    );
    await waitFor(() =>
      expect(screen.getByTestId('runtimes-stat-queued')).toHaveTextContent('2'),
    );
    const idle = screen.getByTestId('runtimes-stat-idle');
    expect(idle).toHaveTextContent('3');
    expect(idle).toHaveTextContent('runtimesPage.stats.idleHint(slots=6)');
    const alert = await screen.findByTestId('runtimes-offline-alert');
    within(alert).getByText(
      'runtimesPage.offlineAlert.title(name=build-01,count=2)',
    );
    await userEvent.click(
      within(alert).getByRole('button', {
        name: 'runtimesPage.offlineAlert.view(name=build-01)',
      }),
    );
    expect(await screen.findByTestId('runner-sheet')).toBeInTheDocument();
  });

  it('names the coding tool the queue waits for when only an offline runtime has it', async () => {
    runners = [
      runner('r1', {
        name: 'build-02',
        trust: 'team',
        enabledTools: ['claude'],
      }),
      runner('r4', {
        name: 'build-01',
        trust: 'team',
        status: 'offline',
        enabledTools: ['codex'],
      }),
    ];
    api.routes['agents/runs'] = () => [
      { id: 'q1', agentType: 'runner', status: 'queued', tool: 'codex' },
      { id: 'q2', agentType: 'runner', status: 'queued', tool: 'codex' },
    ];
    renderPage(<RuntimesPage />);
    const alert = await screen.findByTestId('runtimes-offline-alert');
    within(alert).getByText(
      'runtimesPage.offlineAlert.toolTitle(name=build-01,tool=tools.codex,count=2)',
    );
    expect(screen.getByTestId('runtimes-stat-queued')).toHaveTextContent(
      'runtimesPage.stats.queuedFor(tool=tools.codex,name=build-01)',
    );
    expect(
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.getAttribute('aria-label')),
    ).toEqual(['build-02', 'build-01']);
  });

  it('says why an offline runtime is offline and offers no pause for it', async () => {
    runners = [runner('r1', { status: 'offline' })];
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    const banner = within(sheet).getByTestId('runner-offline-banner');
    within(banner).getByText('nocobase-runner status');
    expect(
      within(sheet).queryByRole('button', {
        name: 'runtimesPage.pause.button',
      }),
    ).toBeNull();
  });

  it('filters the runtimes by tab and by a search on names and tools', async () => {
    runners = [
      runner('r1', { name: 'build-02', trust: 'team' }),
      runner('r3', {
        name: 'laptop',
        tools: [{ kind: 'gemini', authenticated: true }],
        enabledTools: ['gemini'],
      }),
    ];
    renderPage(<RuntimesPage />);
    await screen.findByTestId('runner-r1');
    expect(screen.getByTestId('runtimes-tab-team')).toHaveTextContent('1');
    await userEvent.click(screen.getByTestId('runtimes-tab-personal'));
    expect(screen.queryByTestId('runner-r1')).toBeNull();
    screen.getByTestId('runner-r3');
    await userEvent.click(screen.getByTestId('runtimes-tab-all'));
    fireEvent.change(screen.getByPlaceholderText('runtimesPage.search'), {
      target: { value: 'tools.gem' },
    });
    expect(screen.queryByTestId('runner-r1')).toBeNull();
    screen.getByTestId('runner-r3');
    fireEvent.change(screen.getByPlaceholderText('runtimesPage.search'), {
      target: { value: 'nothing' },
    });
    screen.getByText('runtimesPage.noMatch');
  });

  it('pauses a runtime from its sheet and says so on the list and in the sheet', async () => {
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'runtimesPage.pause.button' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/runners/r1')[0]?.json).toEqual({
      paused: true,
    });
    runners[0] = { ...runners[0]!, paused: true };
    cleanup();
    renderPage(<RuntimesPage />);
    const row = await screen.findByTestId('runner-r1');
    within(row).getByText('runtimesPage.state.pausedRunning(count=1)');
    within(screen.getByTestId('runtime-paused-r1')).getByText(
      'runtimesPage.pausedAlert.title(name=Mac Studio)',
    );
    const paused = await openSheet();
    within(paused).getByTestId('runner-paused-banner');
    await userEvent.click(
      within(paused).getByRole('button', { name: 'runtimesPage.pause.resume' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/runners/r1')).toHaveLength(2),
    );
    expect(callsTo('PATCH', 'agents/runners/r1')[1]?.json).toEqual({
      paused: false,
    });
  });

  it('lists only the tools found on the machine, folding the others away', async () => {
    runners[0] = {
      ...runners[0]!,
      installedTools: ['claude'],
      enabledTools: ['claude'],
    };
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await openTools(sheet);
    within(sheet).getByTestId('runner-tool-claude');
    expect(within(sheet).queryByTestId('runner-tool-gemini')).toBeNull();
    await userEvent.click(
      within(sheet).getByText(/^runtimesPage\.sheet\.undetected\(count=/u),
    );
    await within(sheet).findByTestId('runner-tool-gemini');
  });

  it('revokes a runtime from its sheet after asking', async () => {
    api.routes['POST agents/runners/r1/revoke'] = () => ({
      ...runners[0]!,
      status: 'revoked',
    });
    renderPage(<RuntimesPage />);
    const sheet = await openSheet();
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'runtimesPage.sheet.revoke' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    within(confirm).getByText('runtimes.revoke.title(name=Mac Studio)');
  });
});
