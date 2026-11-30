/** The Usage page: one toolbar with the grouping as a select, and the daily chart above the table. */
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { UsageReport, UsageRow } from '../../shared/reports.js';
import { callsTo, clientMocks, resetApi } from './fake-client.js';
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

globalThis.ResizeObserver ??= class {
  public observe(): void {}
  public unobserve(): void {}
  public disconnect(): void {}
} as unknown as typeof ResizeObserver;

const { default: UsagePage } =
  await import('../../client/pages/usage/index.js');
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

// The report reads; the previous period's totals (`series: false`) are read beside them for the summary.
const usageCalls = () =>
  callsTo('GET', 'agents/usage').filter(
    (call) => call.query?.series !== false && call.query?.series !== 'false',
  );

describe('Agent management › Usage', () => {
  beforeEach(() => {
    routeExists.mockReset().mockReturnValue(false);
    resetApi({
      'agents/usage': (request) =>
        report(request.query.groupBy as UsageReport['groupBy']),
      'agents/models': () => [],
      'agents/usage/groups': () => [{ id: 'p1', name: 'Project one' }],
      'agents/usage/models': () => ({ from: DAY, to: DAY, rows: [] }),
      'agents/vocabulary': () => ({ subjects: [], sources: [], scopes: [] }),
      agents: () => [],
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
        await screen.findByRole('cell', { name: 'A1' }),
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
    expect(callsTo('GET', 'agents/usage/groups')).toHaveLength(1);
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
      expect(callsTo('GET', 'agents/usage/groups').at(-1)?.query).toMatchObject(
        week,
      );
    });
    expect(usageCalls()).toHaveLength(2);
    expect(callsTo('GET', 'agents/usage/groups')).toHaveLength(2);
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
      'agents/usage': () => ({
        ...report('agent'),
        totals: row('total', { durationMs: 0 }),
      }),
      'agents/models': () => [],
      'agents/usage/groups': () => [{ id: 'p1', name: 'Project one' }],
      'agents/usage/models': () => ({ from: DAY, to: DAY, rows: [] }),
      'agents/vocabulary': () => ({ subjects: [], sources: [], scopes: [] }),
      agents: () => [],
      'agents/users': () => [],
    });
    renderRoute(<UsagePage />, '/usage', '/usage');
    const total = await screen.findByText('usage.total');
    const cells = total.closest('tr')!.querySelectorAll('td');
    expect(cells[2]).toHaveTextContent('—');
  });

  it('says the period had no run and offers the last 90 days', async () => {
    resetApi({
      'agents/usage': () => ({ ...report('agent'), rows: [], daily: [] }),
      'agents/models': () => [],
      'agents/usage/groups': () => [],
      'agents/usage/models': () => ({ from: DAY, to: DAY, rows: [] }),
      'agents/vocabulary': () => ({ subjects: [], sources: [], scopes: [] }),
      agents: () => [],
      'agents/users': () => [],
    });
    renderRoute(
      <UsagePage />,
      '/usage',
      '/usage?from=2026-09-01&to=2026-09-30',
    );
    const empty = await screen.findByTestId('usage-empty');
    expect(empty).toHaveTextContent('usage.emptyState.title');
    fireEvent.click(within(empty).getByText('usage.emptyState.wider'));
    await waitFor(() =>
      expect(usageCalls().at(-1)?.query).toMatchObject({
        from: '2026-07-03',
        to: '2026-09-30',
      }),
    );
  });

  it('shows online agent sources and their costs even without runs', async () => {
    resetApi({
      'agents/usage': () => ({
        ...report('agent'),
        rows: [],
        daily: [],
      }),
      'agents/models': () => [{ name: 'local' }],
      'agents/usage/groups': () => [{ id: 'p1', name: 'Project one' }],
      'agents/usage/models': () => ({
        from: DAY,
        to: DAY,
        rows: [
          {
            purpose: 'text',
            source: 'agents.online:ticket-helper',
            modelService: 'local',
            model: 'chat',
            calls: 1,
            units: 1,
            inputTokens: 120,
            outputTokens: 48,
            cost: { USD: 180 },
          },
          {
            purpose: 'text',
            source: 'agents.online:docs-helper',
            modelService: 'local',
            model: 'chat',
            calls: 1,
            units: 1,
            inputTokens: 20,
            outputTokens: 8,
            cost: { USD: 30 },
          },
        ],
      }),
      'agents/vocabulary': () => ({ subjects: [], sources: [], scopes: [] }),
      agents: () => [],
      'agents/users': () => [],
    });
    renderRoute(<UsagePage />, '/usage', '/usage');
    expect(
      await screen.findByRole('row', { name: /agents\.online:ticket-helper/u }),
    ).toHaveTextContent('$180');
    expect(
      screen.getByRole('row', { name: /agents\.online:docs-helper/u }),
    ).toHaveTextContent('$30');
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
