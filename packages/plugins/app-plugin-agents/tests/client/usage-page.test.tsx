/**
 * The Usage page: the quick ranges and filters in the URL, the tiles with the change against the previous period, the
 * unpriced alert, the breakdown by agent, member or model whose rows open, the empty state and the export menu.
 */
import { screen, waitFor, within } from '@testing-library/react';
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
const { presetRange, usagePresetRange } =
  await import('../../client/pages/usage/model.js');

const DAY = '2026-10-01';

function row(key: string, extra: Partial<UsageRow> = {}): UsageRow {
  return {
    key,
    name: key.toUpperCase(),
    runs: 4,
    durationMs: 60_000,
    inputTokens: 100,
    outputTokens: 10,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    cost: { USD: 2 },
    pricedRuns: 4,
    failedRuns: 1,
    ...extra,
  };
}

const state = {
  report: (groupBy: UsageReport['groupBy'], from: string): UsageReport => ({
    from,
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
        cost: { USD: 2 },
        runs: 4,
      },
    ],
    unpricedModels: [],
  }),
};

const usageCalls = () => callsTo('GET', 'agents/usage');
const mainCalls = () =>
  usageCalls().filter(
    (call) =>
      call.query.groupBy !== 'type' &&
      !(call.query.groupBy === 'model' && call.query.include === undefined),
  );

function serve(permissions: readonly string[] = []): void {
  resetApi(
    {
      'agents/usage': (request) =>
        state.report(
          request.query.groupBy as UsageReport['groupBy'],
          String(request.query.from),
        ),
      'agents/models': () => [],
      'agents/usage/groups': () => [{ id: 'p1', name: 'Project one' }],
      'agents/usage/models': () => ({ from: DAY, to: DAY, rows: [] }),
      'agents/vocabulary': () => ({ subjects: [], sources: [], scopes: [] }),
      'agents/agentNames': () => [{ id: 'a1', name: 'Agent one' }],
      agents: () => [],
      'agents/users': () => [{ id: 'u1', name: 'Member one' }],
      'agents/prices': () => ({ items: [], subscriptions: [], seen: [] }),
      'agents/runners': () => [],
    },
    permissions,
  );
}

describe('Agent management › Usage', () => {
  beforeEach(() => {
    routeExists.mockReset().mockReturnValue(false);
    state.report = (groupBy, from) => ({
      from,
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
          cost: { USD: 2 },
          runs: 4,
        },
      ],
      unpricedModels: [],
    });
    serve();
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
      const table = await screen.findByTestId('usage-row-a1');
      const link = within(table).queryByRole('link', { name: 'Agent one' });
      if (registered)
        expect(link).toHaveAttribute('href', '/settings/agents/a1');
      else expect(link).toBeNull();
    },
  );

  it('asks by agent with failed runs, daily runs and conversations, and fills the tiles', async () => {
    renderRoute(<UsagePage />, '/usage', '/usage');
    expect(await screen.findByTestId('usage-row-a1')).toBeVisible();
    expect(mainCalls()[0]?.query).toMatchObject({
      groupBy: 'agent',
      include: 'failedRuns,dailyRuns,conversations',
    });
    expect(screen.getByTestId('usage-tile-runs')).toHaveTextContent(
      'usagePage.tiles.failed(count=1,value=1,percent=25%)',
    );
    // The previous period is asked for once, ending the day before the range.
    const previous = usageCalls().find(
      (call) => call.query.groupBy === 'type' && call.query.to !== DAY,
    );
    expect(previous).toBeDefined();
    expect(screen.getByTestId('usage-chart')).toHaveTextContent(
      'usagePage.chart.titles.cost',
    );
    expect(
      screen.getByRole('button', { name: 'usagePage.presets.last30' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps a quick range and the breakdown grouping in the URL', async () => {
    renderRoute(<UsagePage />, '/usage', '/usage');
    await screen.findByTestId('usage-row-a1');
    await userEvent.click(
      screen.getByRole('button', { name: 'usagePage.presets.last7' }),
    );
    await waitFor(() =>
      expect(mainCalls().at(-1)?.query).toMatchObject(
        usagePresetRange('last7'),
      ),
    );
    await userEvent.click(
      screen.getByRole('tab', { name: 'usagePage.detail.person' }),
    );
    await waitFor(() =>
      expect(mainCalls().at(-1)?.query).toMatchObject({ groupBy: 'person' }),
    );
  });

  it('opens a row to its figures and narrows the page to it, with a removable filter tag', async () => {
    renderRoute(<UsagePage />, '/usage', '/usage');
    await userEvent.click(await screen.findByTestId('usage-row-a1'));
    expect(await screen.findByText('usagePage.detail.failed')).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', {
        name: 'usagePage.detail.only(name=Agent one)',
      }),
    );
    await waitFor(() =>
      expect(mainCalls().at(-1)?.query).toMatchObject({ agentId: 'a1' }),
    );
    const chip = await screen.findByTestId('usage-chip-agent');
    expect(chip).toHaveTextContent('value=Agent one');
    await userEvent.click(within(chip).getByRole('button'));
    await waitFor(() =>
      expect(mainCalls().at(-1)?.query.agentId).toBeUndefined(),
    );
  });

  it('warns about unpriced models and opens the Prices tab for a reader of prices', async () => {
    serve(['agents.prices/read']);
    state.report = (groupBy, from) => ({
      from,
      to: DAY,
      groupBy,
      rows: [row(groupBy === 'model' ? 'm-x' : 'a1', { cost: null })],
      totals: row('total', { cost: null, pricedRuns: 0 }),
      daily: [],
      unpricedModels: ['m-x'],
    });
    renderRoute(<UsagePage />, '/usage', '/usage');
    const alert = await screen.findByTestId('usage-unpriced');
    expect(alert).toHaveTextContent('usagePage.unpriced.title(count=1)');
    await waitFor(() =>
      expect(alert).toHaveTextContent('usagePage.unpriced.descriptionTokens'),
    );
    await userEvent.click(
      within(alert).getByRole('button', {
        name: 'usagePage.unpriced.setPrices',
      }),
    );
    expect(await screen.findByTestId('usage-prices-section')).toBeVisible();
  });

  it('has no Prices tab and no price link for who may not read prices', async () => {
    renderRoute(<UsagePage />, '/usage', '/usage?tab=prices');
    expect(await screen.findByTestId('usage-row-a1')).toBeVisible();
    expect(screen.queryByTestId('usage-tab-prices')).toBeNull();
    expect(screen.queryByTestId('usage-prices-section')).toBeNull();
  });

  it('shows an empty state with the last 90 days when nothing ran', async () => {
    state.report = (groupBy, from) => ({
      from,
      to: DAY,
      groupBy,
      rows: [],
      totals: row('total', {
        runs: 0,
        cost: null,
        pricedRuns: 0,
        inputTokens: 0,
        outputTokens: 0,
        durationMs: 0,
        failedRuns: 0,
      }),
      daily: [],
      unpricedModels: [],
    });
    renderRoute(<UsagePage />, '/usage', '/usage');
    const empty = await screen.findByTestId('usage-empty');
    await userEvent.click(
      within(empty).getByRole('button', { name: 'usagePage.empty.last90' }),
    );
    await waitFor(() =>
      expect(mainCalls().at(-1)?.query).toMatchObject(presetRange('last90')),
    );
  });

  it('reads the reports again from the refresh button', async () => {
    renderRoute(<UsagePage />, '/usage', '/usage');
    await screen.findByTestId('usage-row-a1');
    const before = usageCalls().length;
    await userEvent.click(
      screen.getByRole('button', { name: 'common.refresh' }),
    );
    await waitFor(() => expect(usageCalls().length).toBeGreaterThan(before));
  });

  it('offers the breakdown and the daily figures as CSV', async () => {
    renderRoute(<UsagePage />, '/usage', '/usage');
    await screen.findByTestId('usage-row-a1');
    await userEvent.click(screen.getByTestId('usage-export'));
    expect(
      await screen.findByRole('menuitem', {
        name: /usagePage\.export\.rows/,
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('menuitem', { name: /usagePage\.export\.daily/ }),
    ).toBeVisible();
  });
});
