/**
 * The Usage page's Prices tab: the model services' models and the connected coding tools, edited in a draft that one
 * bar saves or undoes, shown to who reads `agents.prices`.
 */
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ModelServiceView } from '../../shared/models.js';
import type { ModelPrice, PricesAnswer } from '../../shared/reports.js';
import { api, callsTo, clientMocks, resetApi } from './fake-client.js';
import { renderRoute } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { default: UsagePage } =
  await import('../../client/pages/usage/index.js');

const ALL = [
  'agents.services/read',
  'agents.services/manage',
  'agents.prices/read',
  'agents.prices/manage',
];

const DAY = '2026-10-01';
const zero = {
  key: 'total',
  name: null,
  runs: 0,
  durationMs: 0,
  inputTokens: 0,
  outputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  reasoningTokens: 0,
  cost: null,
  pricedRuns: 0,
};
const emptyUsage = {
  from: DAY,
  to: DAY,
  groupBy: 'agent',
  rows: [],
  totals: zero,
  daily: [],
  unpricedModels: [],
};

const state = {
  services: [] as ModelServiceView[],
  prices: { items: [], subscriptions: [], seen: [] } as PricesAnswer,
  runners: [] as { id: string; installedTools: string[] }[],
};

function serve(permissions: readonly string[] = ALL): void {
  resetApi(
    {
      'agents/services': () => state.services,
      'agents/models': () =>
        state.services
          .filter((service) => service.enabled)
          .map((service) => ({
            ...service,
            models: service.models.filter(
              (model) => !model.kind || model.kind === 'chat',
            ),
          }))
          .filter((service) => service.models.length > 0),
      'POST agents/services': () => ({ ...state.services[0], name: 'new' }),
      'PATCH agents/services/team': () => state.services[0],
      'POST agents/discoverModels': () => ({
        ok: true,
        items: [
          { id: 'mock-mini', kind: 'chat' },
          { id: 'mock-model', kind: 'chat' },
        ],
      }),
      'POST agents/checkConnection': () => ({ ok: true, message: null }),
      'agents/prices': () => state.prices,
      'agents/usage': () => emptyUsage,
      'agents/usage/models': () => ({ from: DAY, to: DAY, rows: [] }),
      'agents/vocabulary': () => ({ subjects: [], sources: [], scopes: [] }),
      agents: () => [],
      'agents/users': () => [],
      'agents/runners': () => state.runners,
      'PUT agents/prices': () => state.prices,
    },
    permissions,
  );
}

const sent = (method: string, path: string): unknown[] =>
  callsTo(method, path).map((call) => call.json);

function service(extra: Partial<ModelServiceView> = {}): ModelServiceView {
  return {
    name: 'team',
    title: 'Team',
    provider: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:9999/v1',
    apiKeySet: true,
    enabled: true,
    models: [{ value: 'mock-model', label: 'mock-model' }],
    ...extra,
  };
}

function price(extra: Partial<ModelPrice>): ModelPrice {
  return {
    id: 'p1',
    tool: 'online',
    modelService: 'team',
    model: 'mock-model',
    inputPerM: 3,
    outputPerM: 15,
    cacheReadPerM: 0,
    cacheWritePerM: 0,
    currency: 'USD',
    note: null,
    updatedAt: '2026-10-01T00:00:00.000Z',
    ...extra,
  };
}

const renderPrices = () =>
  renderRoute(<UsagePage />, '/usage', '/usage?tab=prices');

const save = () =>
  userEvent.click(
    screen.getByRole('button', { name: 'usagePage.prices.bar.save' }),
  );

describe('Agent management › Usage › Prices', () => {
  beforeEach(() => {
    state.services = [];
    state.prices = { items: [], subscriptions: [], seen: [] };
    state.runners = [];
    serve();
  });

  it('opens from its tab, badged with the entries that have no price', async () => {
    state.services = [service()];
    renderRoute(<UsagePage />, '/usage', '/usage');
    expect(await screen.findByTestId('usage-tab-badge')).toHaveTextContent(
      'usagePage.tabBadge(count=1)',
    );
    expect(screen.queryByTestId('usage-prices-section')).toBeNull();
    await userEvent.click(screen.getByTestId('usage-tab-prices'));
    expect(await screen.findByTestId('usage-prices-section')).toBeVisible();
  });

  it('lists unpriced models first and saves typed prices from the bar', async () => {
    state.services = [
      service({
        models: [
          { value: 'priced', label: 'priced' },
          { value: 'mock-model', label: 'mock-model' },
        ],
      }),
      service({ name: 'off', title: 'Off', enabled: false }),
    ];
    state.prices = {
      items: [price({ model: 'priced', inputPerM: 9, cacheReadPerM: 9 })],
      subscriptions: [],
      seen: [],
    };
    renderPrices();
    const first = await screen.findByTestId('price-row-team-mock-model');
    const rows = screen.getAllByTestId(/^price-row-/u);
    expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual([
      'mock-model',
      'priced',
    ]);
    expect(
      within(first).getByText('usagePage.prices.status.unpriced'),
    ).toBeVisible();
    // A cache read price equal to the input price shows empty: "same as input".
    expect(
      within(rows[1]!).getByRole('textbox', {
        name: 'usagePage.prices.amountLabel.cacheRead(model=priced)',
      }),
    ).toHaveValue('');
    expect(screen.queryByTestId('prices-bar')).toBeNull();
    await userEvent.type(
      within(first).getByRole('textbox', {
        name: 'usagePage.prices.amountLabel.input(model=mock-model)',
      }),
      '2',
    );
    await userEvent.type(
      within(first).getByRole('textbox', {
        name: 'usagePage.prices.amountLabel.output(model=mock-model)',
      }),
      '8',
    );
    expect(screen.getByTestId('prices-bar')).toHaveTextContent(
      'usagePage.prices.bar.changed(count=1)',
    );
    await save();
    await waitFor(() =>
      expect(sent('PUT', 'agents/prices')[0]).toEqual({
        subscriptions: [],
        prices: expect.arrayContaining([
          expect.objectContaining({ model: 'priced', inputPerM: 9 }),
          expect.objectContaining({
            tool: 'online',
            modelService: 'team',
            model: 'mock-model',
            inputPerM: 2,
            cacheReadPerM: 2,
            outputPerM: 8,
          }),
        ]),
      }),
    );
  });

  it('undoes the draft without saving', async () => {
    state.services = [service()];
    renderPrices();
    const row = await screen.findByTestId('price-row-team-mock-model');
    await userEvent.type(
      within(row).getByRole('textbox', {
        name: 'usagePage.prices.amountLabel.input(model=mock-model)',
      }),
      '2',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'usagePage.prices.bar.undo' }),
    );
    expect(screen.queryByTestId('prices-bar')).toBeNull();
    expect(
      within(row).getByRole('textbox', {
        name: 'usagePage.prices.amountLabel.input(model=mock-model)',
      }),
    ).toHaveValue('');
    expect(callsTo('PUT', 'agents/prices')).toHaveLength(0);
  });

  it('moves every model service price to the chosen currency', async () => {
    state.services = [service()];
    state.prices = {
      items: [
        price({}),
        price({
          id: 'r1',
          tool: 'claude',
          modelService: null,
          model: 'claude-*',
          currency: 'EUR',
        }),
      ],
      subscriptions: [],
      seen: [],
    };
    renderPrices();
    await screen.findByTestId('price-row-team-mock-model');
    await userEvent.click(
      screen.getByRole('combobox', { name: 'usagePage.prices.currency' }),
    );
    await userEvent.click(await screen.findByRole('option', { name: /CNY/u }));
    await save();
    await waitFor(() =>
      expect(sent('PUT', 'agents/prices')[0]).toMatchObject({
        prices: expect.arrayContaining([
          expect.objectContaining({ tool: 'online', currency: 'CNY' }),
          expect.objectContaining({ tool: 'claude', currency: 'EUR' }),
        ]),
      }),
    );
  });

  it('lists connected coding tools, prices a seen model by its rule, adds a rule and bills by subscription', async () => {
    state.runners = [{ id: 'r', installedTools: ['codex'] }];
    state.prices = {
      items: [
        price({
          id: 'r1',
          tool: 'claude',
          modelService: null,
          model: 'claude-*',
        }),
      ],
      subscriptions: [],
      seen: [{ tool: 'claude', model: 'claude-opus-5' }],
    };
    renderPrices();
    const claude = await screen.findByTestId('price-tool-claude');
    expect(await screen.findByTestId('price-tool-codex')).toBeVisible();
    expect(screen.queryByTestId('price-tool-gemini')).toBeNull();
    expect(
      within(claude).getByText('usagePage.prices.status.priced'),
    ).toBeVisible();
    await userEvent.click(
      within(claude).getByRole('button', { name: /tools\.claude/u }),
    );
    const seen = await within(claude).findByRole('row', {
      name: 'claude-opus-5',
    });
    // The rule's amount is the placeholder of the seen model's own price.
    expect(
      within(seen).getByRole('textbox', {
        name: 'usagePage.prices.amountLabel.input(model=claude-opus-5)',
      }),
    ).toHaveAttribute('placeholder', '3');
    await userEvent.type(
      within(claude).getByRole('textbox', {
        name: 'usagePage.prices.ruleModel',
      }),
      'claude-haiku-*',
    );
    await userEvent.click(
      within(claude).getByRole('button', { name: 'usagePage.prices.addRule' }),
    );
    expect(
      await within(claude).findByRole('row', { name: 'claude-haiku-*' }),
    ).toBeVisible();
    await userEvent.click(
      within(claude).getByRole('button', {
        name: 'usagePage.prices.subscription',
      }),
    );
    expect(
      within(claude).getByText('usagePage.prices.status.subscription'),
    ).toBeVisible();
    await save();
    await waitFor(() =>
      expect(sent('PUT', 'agents/prices')[0]).toMatchObject({
        subscriptions: ['claude'],
        prices: expect.arrayContaining([
          expect.objectContaining({ tool: 'claude', model: 'claude-*' }),
          expect.objectContaining({
            tool: 'claude',
            modelService: null,
            model: 'claude-haiku-*',
          }),
        ]),
      }),
    );
  });

  it('keeps a price whose service no longer offers the model, and removes a rule only on save', async () => {
    state.services = [
      service({
        models: [{ value: 'embedding', label: 'Embedding', kind: 'embedding' }],
      }),
    ];
    state.prices = {
      items: [
        price({}),
        price({
          id: 'r1',
          tool: 'claude',
          modelService: null,
          model: 'claude-*',
        }),
      ],
      subscriptions: [],
      seen: [],
    };
    renderPrices();
    expect(
      await screen.findByTestId('price-row-team-mock-model'),
    ).toBeVisible();
    const claude = await screen.findByTestId('price-tool-claude');
    await userEvent.click(
      within(claude).getByRole('button', { name: /tools\.claude/u }),
    );
    await userEvent.click(
      await within(claude).findByRole('button', {
        name: 'usagePage.prices.removeRule(model=claude-*)',
      }),
    );
    expect(callsTo('PUT', 'agents/prices')).toHaveLength(0);
    await save();
    await waitFor(() =>
      expect(sent('PUT', 'agents/prices')[0]).toEqual({
        subscriptions: [],
        prices: [
          expect.objectContaining({
            tool: 'online',
            modelService: 'team',
            model: 'mock-model',
          }),
        ],
      }),
    );
  });

  it('shows prices read-only without manage', async () => {
    serve(['agents.prices/read']);
    state.services = [service()];
    state.prices = { items: [price({})], subscriptions: [], seen: [] };
    renderPrices();
    const row = await screen.findByTestId('price-row-team-mock-model');
    expect(within(row).queryAllByRole('textbox')).toEqual([]);
    expect(within(row).getByText('15')).toBeVisible();
  });

  it('offers no prices for who does not read them', async () => {
    serve(['agents.services/read']);
    renderPrices();
    expect(
      await screen.findByRole('heading', { name: 'usage.title' }),
    ).toBeVisible();
    expect(screen.queryByTestId('usage-tab-prices')).toBeNull();
    expect(screen.queryByTestId('usage-prices')).toBeNull();
    await waitFor(() =>
      expect(api.calls.some((call) => call.path === 'agents/prices')).toBe(
        false,
      ),
    );
  });
});
