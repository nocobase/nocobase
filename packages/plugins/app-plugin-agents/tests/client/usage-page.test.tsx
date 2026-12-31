/** The Usage page: one toolbar with the grouping as a select, and the daily chart above the table. */
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { UsageReport, UsageRow } from '../../shared/reports.js';
import {
  FakeApiError,
  api,
  callsTo,
  clientMocks,
  resetApi,
} from './fake-client.js';
import { renderRoute } from './render.js';
import { AgentsMountContext, settingsMount } from '../../client/mount.js';

const routeExists = vi.hoisted(() =>
  vi.fn<(routeId: string | undefined) => boolean>(),
);
vi.mock('@nocobase/app-client', async () => ({
  ...(await clientMocks.appClient()),
  useHasRoute: routeExists,
}));
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

// The charts' own module: a test may hold its download back or fail it.
const chartsModule = vi.hoisted(() => ({
  load: vi.fn<() => Promise<void>>(),
}));
vi.mock('../../client/pages/usage/load-charts.js', async (original) => ({
  loadCharts: async () => {
    await chartsModule.load();
    return (
      await original<typeof import('../../client/pages/usage/load-charts.js')>()
    ).loadCharts();
  },
}));

globalThis.ResizeObserver ??= class {
  public observe(): void {}
  public unobserve(): void {}
  public disconnect(): void {}
} as unknown as typeof ResizeObserver;

const { UsagePage } = await import('../../client/pages/usage/index.js');
const { presetRange } = await import('../../client/pages/usage/model.js');

const DAY = '2026-10-01';

function row(key: string, extra: Partial<UsageRow> = {}): UsageRow {
  return {
    key,
    name: key.toUpperCase(),
    runs: 1,
    durationMs: 1000,
    inputTokens: 100,
    outputTokens: 10,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    cost: { USD: 1 },
    pricedRuns: 1,
    ...extra,
  };
}

function report(groupBy: UsageReport['groupBy']): UsageReport {
  return {
    from: DAY,
    to: DAY,
    groupBy,
    rows: [row('a1')],
    totals: row('total'),
    daily: [
      {
        day: DAY,
        inputTokens: 100,
        outputTokens: 10,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        cost: { USD: 1 },
      },
    ],
    unpricedModels: [],
  };
}

const usageCalls = () => callsTo('GET', 'settings/agents/usage');

describe('Agent management › Usage', () => {
  beforeEach(() => {
    routeExists.mockReset().mockReturnValue(false);
    chartsModule.load.mockReset().mockResolvedValue(undefined);
    resetApi({
      'settings/agents/usage': (request) =>
        report(request.query.groupBy as UsageReport['groupBy']),
      'settings/agents/models': () => [],
      'settings/agents/usage/groups': () => [{ id: 'p1', name: 'Project one' }],
      'settings/agents/usage/models': () => ({
        from: DAY,
        to: DAY,
        rows: [],
        daily: [],
        legacyChat: [],
      }),
      'agents/vocabulary': () => ({ subjects: [], sources: [], scopes: [] }),
      'settings/agents/agentNames': () => [
        {
          id: 'a1',
          name: 'A1',
          nameText: null,
          type: 'coding',
          deleted: false,
          hasPage: true,
        },
      ],
      'settings/agents': () => [],
      'agents/users': () => [],
    });
  });

  it.each([false, true])(
    'only links settings usage to a registered Agents page (%s)',
    async (registered) => {
      routeExists.mockImplementation(
        (id) => registered && id === '@nocobase/app-plugin-agents:agents',
      );
      renderRoute(
        <AgentsMountContext.Provider value={settingsMount('/settings/agents')}>
          <UsagePage />
        </AgentsMountContext.Provider>,
        '/settings/usage',
        '/settings/usage',
      );
      expect(
        await screen.findByRole('cell', { name: /^A1/u }),
      ).toBeInTheDocument();
      expect(routeExists).toHaveBeenCalledWith(
        '@nocobase/app-plugin-agents:agents',
      );
      const link = screen.queryByRole('link', { name: 'A1' });
      if (registered) expect(link).toHaveAttribute('href', '/settings/agents');
      else expect(link).toBeNull();
    },
  );

  it('sums by agent by default, with the day by agent for the chart', async () => {
    renderRoute(<UsagePage />, '/usage', '/usage');
    expect(await screen.findByText('usage.chart.title')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'A1' })).toBeVisible();
    expect(usageCalls()).toHaveLength(1);
    expect(callsTo('GET', 'agents/users')).toHaveLength(0);
    expect(callsTo('GET', 'settings/agents/usage/groups')).toHaveLength(1);
    expect(usageCalls()[0]?.query).toMatchObject({
      groupBy: 'agent',
      series: true,
    });
    expect(
      screen.getByRole('combobox', { name: 'usage.groupBy' }),
    ).toHaveTextContent('usage.groupByValue(group=usage.groups.agent)');
    expect(
      screen.queryByRole('tab', { name: 'usage.groups.model' }),
    ).toBeNull();
  });

  it('shows the figures while the charts download, and downloads them again on retry', async () => {
    let fail!: (error: Error) => void;
    chartsModule.load.mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        fail = reject;
      }),
    );
    renderRoute(<UsagePage />, '/usage', '/usage');
    expect(await screen.findByTestId('usage-kpi-cost')).toHaveTextContent('$1');
    expect(screen.getByRole('cell', { name: /^A1/u })).toBeVisible();
    expect(
      screen.getByRole('status', { name: 'common.loading' }),
    ).toBeInTheDocument();
    fail(new TypeError('Failed to fetch dynamically imported module'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'usage.chart.loadFailed',
    );
    expect(screen.getByTestId('usage-kpi-cost')).toHaveTextContent('$1');
    await userEvent.click(screen.getByRole('button', { name: 'common.retry' }));
    await waitFor(() =>
      expect(document.querySelector('[data-slot="chart"]')).not.toBeNull(),
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reads the report again on Refresh', async () => {
    renderRoute(<UsagePage />, '/usage', '/usage');
    expect(await screen.findByRole('link', { name: 'A1' })).toBeVisible();
    const before = usageCalls().length;
    await userEvent.click(
      screen.getByRole('button', { name: 'common.refresh' }),
    );
    await waitFor(() => expect(usageCalls().length).toBeGreaterThan(before));
  });

  it('picks the range from a calendar with presets, keeping it in the URL', async () => {
    renderRoute(
      <UsagePage />,
      '/usage',
      '/usage?from=2026-09-06&to=2026-10-05',
    );
    const trigger = await screen.findByRole('button', {
      name: 'usage.filters.range',
    });
    expect(trigger).toHaveTextContent('Sep 6, 2026 – Oct 5');
    expect(document.querySelector('input[type="date"]')).toBeNull();
    await userEvent.click(trigger);
    expect(await screen.findByRole('grid')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'usage.presets.last7' }),
    );
    const week = presetRange('last7');
    await waitFor(() => {
      expect(usageCalls().at(-1)?.query).toMatchObject(week);
      expect(
        callsTo('GET', 'settings/agents/usage/groups').at(-1)?.query,
      ).toMatchObject(week);
    });
    expect(usageCalls()).toHaveLength(2);
    expect(callsTo('GET', 'settings/agents/usage/groups')).toHaveLength(2);
    expect(screen.queryByRole('grid')).toBeNull();
  });

  it('takes a range from two days picked in either order', async () => {
    renderRoute(
      <UsagePage />,
      '/usage',
      '/usage?from=2026-09-06&to=2026-10-05',
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'usage.filters.range' }),
    );
    await screen.findByRole('grid');
    const day = (label: string) =>
      document.querySelector<HTMLElement>(`[data-day="${label}"]`)!;
    await userEvent.click(day('10/3/2026'));
    expect(screen.getByRole('grid')).toBeInTheDocument();
    await userEvent.click(day('10/1/2026'));
    await waitFor(() =>
      expect(usageCalls().at(-1)?.query).toMatchObject({
        from: '2026-10-01',
        to: '2026-10-03',
      }),
    );
  });

  it('shows "—" for a duration with none', async () => {
    resetApi({
      'settings/agents/usage': () => ({
        ...report('agent'),
        totals: row('total', { durationMs: 0 }),
      }),
      'settings/agents/models': () => [],
      'settings/agents/usage/groups': () => [{ id: 'p1', name: 'Project one' }],
      'settings/agents/usage/models': () => ({
        from: DAY,
        to: DAY,
        rows: [],
        daily: [],
        legacyChat: [],
      }),
      'agents/vocabulary': () => ({ subjects: [], sources: [], scopes: [] }),
      'settings/agents': () => [],
      'agents/users': () => [],
    });
    renderRoute(<UsagePage />, '/usage', '/usage');
    const total = await screen.findByText('usage.total');
    const cells = total.closest('tr')!.querySelectorAll('td');
    expect(cells[2]).toHaveTextContent('—');
  });

  it('shows the Chat conversations recorded before the upgrade apart from the application’s other model use', async () => {
    const modelUse = (source: string, cost: number | null) => ({
      purpose: source.startsWith('agents.online')
        ? ('text' as const)
        : ('embedding' as const),
      source,
      modelService: 'local',
      model: 'chat',
      calls: 1,
      units: 1,
      inputTokens: 120,
      outputTokens: 48,
      cost: cost === null ? null : { USD: cost },
    });
    api.routes['settings/agents/usage'] = () => ({
      ...report('agent'),
      rows: [],
      daily: [],
      totals: row('total', { runs: 0, cost: null, pricedRuns: 0 }),
    });
    api.routes['settings/agents/usage/models'] = () => ({
      from: DAY,
      to: DAY,
      rows: [
        modelUse('knowledge.indexing', 2),
        modelUse('custom.caller', null),
      ],
      daily: [
        {
          day: DAY,
          calls: 2,
          inputTokens: 240,
          outputTokens: 96,
          cost: { USD: 2 },
        },
      ],
      legacyChat: [
        modelUse('agents.online:ticket-helper', 180),
        modelUse('agents.online', 30),
      ],
    });
    renderRoute(<UsagePage />, '/usage', '/usage');
    const legacy = await screen.findByRole('region', {
      name: 'usage.legacyChat.title',
    });
    expect(
      within(legacy).getByRole('row', { name: /ticket-helper/u }),
    ).toHaveTextContent('usage.legacyChat.origins.scope');
    expect(
      within(legacy).getByRole('row', { name: /usage\.total/u }),
    ).toHaveTextContent('$210');
    const other = screen.getByRole('region', { name: 'usage.otherUse.title' });
    expect(
      within(other).getByRole('row', { name: /knowledge\.indexing/u }),
    ).toHaveTextContent('usage.otherUse.sources.knowledgeIndexing');
    expect(
      within(other).getByRole('row', { name: /usage\.total/u }),
    ).toHaveTextContent('$2');
    // An unpriced model is said; only who may set prices is offered the way to them.
    expect(
      within(other).getByText('usage.otherUse.unpricedNote'),
    ).toBeVisible();
    expect(
      within(other).queryByRole('button', { name: 'usage.setPrices' }),
    ).toBeNull();
    // No usage in the default range: said in place of a table of zeros, with the range still there to change and the
    // other model use in the key figures.
    expect(screen.getByText('usage.emptyHint')).toBeVisible();
    expect(
      screen.queryByRole('columnheader', { name: 'usage.columns.runs' }),
    ).toBeNull();
    expect(
      screen.getByRole('combobox', { name: 'usage.filters.agentType' }),
    ).toBeVisible();
    expect(screen.getByTestId('usage-kpi-other')).toHaveTextContent('$2');
  });

  it('says when the other model use failed to load and reads it again on retry', async () => {
    let fail = true;
    api.routes['settings/agents/usage/models'] = () => {
      if (fail) throw new FakeApiError(500);
      return { from: DAY, to: DAY, rows: [], daily: [], legacyChat: [] };
    };
    renderRoute(<UsagePage />, '/usage', '/usage');
    expect(await screen.findByText('usage.otherUse.loadFailed')).toBeVisible();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'common.retry' }));
    await waitFor(() =>
      expect(screen.queryByText('usage.otherUse.loadFailed')).toBeNull(),
    );
  });

  it('keeps a failed first read apart from no usage, and clears filters nothing matches', async () => {
    let fail = true;
    api.routes['settings/agents/usage'] = () => {
      if (fail) throw new FakeApiError(503);
      return {
        ...report('agent'),
        rows: [],
        totals: { ...row('total'), runs: 0 },
      };
    };
    renderRoute(<UsagePage />, '/usage', '/usage?person=u9');
    expect(await screen.findByText('usage.loadFailed')).toBeVisible();
    expect(screen.queryByText('usage.empty')).toBeNull();
    expect(screen.queryByTestId('usage-kpi-runs')).toBeNull();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'list.retry' }));
    expect(await screen.findByText('usage.noMatch')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'usage.filters.reset' }),
    ).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'list.clearFilters' }),
    );
    expect(await screen.findByText('usage.empty')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'list.clearFilters' }),
    ).toBeNull();
  });

  it('filters by agent type, marks agents Chat, Coding or deleted, and resets the filters', async () => {
    api.routes['settings/agents/agentNames'] = () => [
      {
        id: 'a1',
        name: 'Helper',
        nameText: null,
        type: 'chat',
        deleted: false,
        hasPage: true,
      },
      {
        id: 'a2',
        name: 'Coder',
        nameText: null,
        type: 'coding',
        deleted: true,
        hasPage: true,
      },
    ];
    api.routes['settings/agents/usage'] = () => ({
      ...report('agent'),
      rows: [row('a2', { name: 'Coder' })],
    });
    routeExists.mockReturnValue(true);
    renderRoute(
      <AgentsMountContext.Provider value={settingsMount('/settings/agents')}>
        <UsagePage />
      </AgentsMountContext.Provider>,
      '/settings/usage',
      '/settings/usage',
    );
    const cell = await screen.findByRole('cell', { name: /Coder/u });
    // A removed agent has no page to go to.
    expect(within(cell).queryByRole('link')).toBeNull();
    expect(cell).toHaveTextContent('agents.kinds.badgeCoding');
    expect(cell).toHaveTextContent('usage.agentDeleted');
    // Applications without groups get no group filter.
    expect(
      screen.queryByRole('combobox', { name: 'usage.groups.group' }),
    ).not.toBeNull();
    await userEvent.click(
      screen.getByRole('combobox', { name: 'usage.filters.agentType' }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'agents.kinds.chat' }),
    );
    await waitFor(() =>
      expect(usageCalls().at(-1)?.query).toMatchObject({ agentType: 'online' }),
    );
    await userEvent.click(
      screen.getByRole('combobox', { name: 'usage.filters.agent' }),
    );
    // Only the Chat Agents are offered once Chat is chosen.
    expect(
      await screen.findByRole('option', { name: /Helper/u }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Coder/u })).toBeNull();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(
      screen.getByRole('button', { name: 'usage.filters.reset' }),
    );
    await waitFor(() =>
      expect(usageCalls().at(-1)?.query).not.toHaveProperty('agentType'),
    );
    expect(
      screen.queryByRole('button', { name: 'usage.filters.reset' }),
    ).toBeNull();
  });

  it('names the Chat usage of a model with no agent of its own, offers it as a filter and links nowhere', async () => {
    api.routes['settings/agents/agentNames'] = () => [
      {
        id: 'chat-x',
        name: 'Team · gpt-5',
        nameText: null,
        type: 'chat',
        deleted: false,
        hasPage: false,
      },
    ];
    api.routes['settings/agents/usage'] = () => ({
      ...report('agent'),
      rows: [row('chat-x', { name: 'Team · gpt-5' })],
    });
    routeExists.mockReturnValue(true);
    renderRoute(
      <AgentsMountContext.Provider value={settingsMount('/settings/agents')}>
        <UsagePage />
      </AgentsMountContext.Provider>,
      '/settings/usage',
      '/settings/usage',
    );
    const cell = await screen.findByRole('cell', { name: /Team · gpt-5/u });
    expect(cell).toHaveTextContent('agents.kinds.badgeChat');
    expect(within(cell).queryByRole('link')).toBeNull();
    await userEvent.click(
      screen.getByRole('combobox', { name: 'usage.filters.agent' }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: /Team · gpt-5/u }),
    );
    await waitFor(() =>
      expect(usageCalls().at(-1)?.query).toMatchObject({ agentId: 'chat-x' }),
    );
  });

  it('names and offers a Chat model first used since the page opened once the report is refreshed', async () => {
    const appOwned = {
      id: 'chat-x',
      name: 'Team · gpt-5',
      nameText: null,
      type: 'chat',
      deleted: false,
      hasPage: false,
    };
    let used = false;
    api.routes['settings/agents/agentNames'] = () => (used ? [appOwned] : []);
    api.routes['settings/agents/usage'] = () => ({
      ...report('agent'),
      rows: used ? [row('chat-x', { name: 'Team · gpt-5' })] : [row('a1')],
    });
    renderRoute(<UsagePage />, '/usage', '/usage');
    await screen.findByRole('cell', { name: /^A1/u });
    used = true;
    await userEvent.click(
      screen.getByRole('button', { name: 'common.refresh' }),
    );
    const cell = await screen.findByRole('cell', { name: /Team · gpt-5/u });
    await waitFor(() =>
      expect(cell).toHaveTextContent('agents.kinds.badgeChat'),
    );
    await userEvent.click(
      screen.getByRole('combobox', { name: 'usage.filters.agent' }),
    );
    expect(
      await screen.findByRole('option', { name: /Team · gpt-5/u }),
    ).toBeInTheDocument();
  });

  it('exports only the report of the filters on screen, once it has loaded', async () => {
    let answer!: (report: UsageReport) => void;
    api.routes['settings/agents/usage'] = (request) =>
      request.query.agentType === 'runner'
        ? new Promise<UsageReport>((resolve) => {
            answer = resolve;
          })
        : report('agent');
    renderRoute(<UsagePage />, '/usage', '/usage');
    await screen.findByRole('link', { name: 'A1' });
    const exporter = screen.getByRole('button', { name: 'usage.export.label' });
    expect(exporter).toBeEnabled();
    await userEvent.click(
      screen.getByRole('combobox', { name: 'usage.filters.agentType' }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'agents.kinds.coding' }),
    );
    // The earlier report stays on screen while the new one loads, but cannot be downloaded as the new one.
    await waitFor(() => expect(exporter).toBeDisabled());
    answer({ ...report('agent'), rows: [] });
    await waitFor(() => expect(exporter).toBeEnabled());
  });

  it('says a refresh failed while it keeps the figures last loaded, and reads them again on retry', async () => {
    let fail = false;
    api.routes['settings/agents/usage'] = (request) => {
      if (fail) throw new FakeApiError(503);
      return report(request.query.groupBy as UsageReport['groupBy']);
    };
    api.routes['settings/agents/usage/models'] = () => {
      if (fail) throw new FakeApiError(503);
      return {
        from: DAY,
        to: DAY,
        rows: [
          {
            purpose: 'embedding',
            source: 'knowledge.indexing',
            modelService: 'local',
            model: 'embed',
            calls: 1,
            units: 1,
            inputTokens: 10,
            outputTokens: 0,
            cost: null,
          },
        ],
        daily: [],
        legacyChat: [],
      };
    };
    renderRoute(<UsagePage />, '/usage', '/usage');
    await screen.findByRole('region', { name: 'usage.otherUse.title' });
    fail = true;
    await userEvent.click(
      screen.getByRole('button', { name: 'common.refresh' }),
    );
    expect(await screen.findByText('usage.refreshFailed')).toBeVisible();
    expect(screen.getByText('usage.otherUse.refreshFailed')).toBeVisible();
    // The figures last loaded stay, said to be older, and none of them can be exported as current.
    expect(screen.getByRole('link', { name: 'A1' })).toBeVisible();
    expect(
      screen.getByRole('region', { name: 'usage.otherUse.title' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'usage.export.label' }),
    ).toBeDisabled();
    fail = false;
    for (const retry of screen.getAllByRole('button', { name: 'common.retry' }))
      await userEvent.click(retry);
    await waitFor(() => {
      expect(screen.queryByText('usage.refreshFailed')).toBeNull();
      expect(screen.queryByText('usage.otherUse.refreshFailed')).toBeNull();
    });
  });

  it('offers no group filter where the application has no groups', async () => {
    api.routes['settings/agents/usage/groups'] = () => [];
    renderRoute(<UsagePage />, '/usage', '/usage');
    await screen.findByRole('link', { name: 'A1' });
    expect(
      screen.queryByRole('combobox', { name: 'usage.groups.group' }),
    ).toBeNull();
  });

  it('shows the key figures of the range and names a model with its source', async () => {
    api.routes['settings/agents/usage'] = () => ({
      ...report('model'),
      rows: [
        row('online|team|gpt-5', { name: 'gpt-5 · Team' }),
        row('claude||claude-opus-5', { name: null }),
      ],
      totals: row('total', {
        runs: 4,
        pricedRuns: 3,
        inputTokens: 60,
        cacheReadTokens: 40,
        cacheWriteTokens: 0,
        outputTokens: 0,
      }),
    });
    renderRoute(<UsagePage />, '/usage', '/usage?groupBy=model');
    expect(
      await screen.findByRole('cell', { name: 'gpt-5 · Team' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('cell', { name: 'claude-opus-5 · tools.claude' }),
    ).toBeInTheDocument();
    const figures = screen.getByRole('group', { name: 'usage.kpi.label' });
    expect(within(figures).getByTestId('usage-kpi-cost')).toHaveTextContent(
      '$1.00',
    );
    expect(figures).toHaveTextContent('usage.kpi.coverage(priced=3,total=4)');
    expect(figures).toHaveTextContent('usage.kpi.cacheHit(rate=40%)');
  });

  it('exports the report as CSV', async () => {
    const files: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      files.push(blob);
      return 'blob:usage';
    });
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    renderRoute(<UsagePage />, '/usage', '/usage');
    await screen.findByRole('link', { name: 'A1' });
    await userEvent.click(
      screen.getByRole('button', { name: 'usage.export.label' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'usage.export.csv' }),
    );
    expect(click).toHaveBeenCalledOnce();
    expect((await files[0]!.text()).split('\r\n')[1]).toBe(
      'A1,1,1000,100,10,0,0,0,1',
    );
    click.mockRestore();
  });

  it('names the agent types Chat and Coding, as the Agent list does', async () => {
    api.routes['settings/agents/usage'] = () => ({
      ...report('type'),
      rows: [row('online', { name: null }), row('runner', { name: null })],
    });
    renderRoute(<UsagePage />, '/usage', '/usage?groupBy=type');
    expect(
      await screen.findByRole('cell', { name: 'agents.kinds.badgeChat' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('cell', { name: 'agents.kinds.badgeCoding' }),
    ).toBeInTheDocument();
  });

  it('changes the grouping from the select, keeping it in the URL', async () => {
    renderRoute(<UsagePage />, '/usage', '/usage');
    await userEvent.click(
      await screen.findByRole('combobox', { name: 'usage.groupBy' }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'usage.groups.person' }),
    );
    await waitFor(() =>
      expect(usageCalls().at(-1)?.query).toMatchObject({ groupBy: 'person' }),
    );
    // Only agents and models are stacked; the other groupings chart the day's total.
    expect(usageCalls().at(-1)?.query).not.toHaveProperty('series');
  });
});
