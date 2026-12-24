/**
 * The Usage page's Prices tab: every model service's models (chat, embedding, reranking; turned off and deleted
 * services after the others) and the coding tools, priced in the price dialog by who manages prices and only shown to
 * who reads them.
 */
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ModelServiceView } from '../../shared/models.js';
import type {
  ModelPrice,
  OnlinePricedModel,
  PricesAnswer,
  PricesInput,
} from '../../shared/reports.js';
import {
  FakeApiError,
  api,
  callsTo,
  clientMocks,
  resetApi,
  toasts,
} from './fake-client.js';
import { renderRoute } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { UsagePage } = await import('../../client/pages/usage/index.js');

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
  prices: {
    items: [],
    subscriptions: [],
    seen: [],
    online: [],
    revision: 'r0',
  } as PricesAnswer,
};

function serve(permissions: readonly string[] = ALL): void {
  resetApi(
    {
      'agents/services': () => state.services,
      'settings/agents/models': () =>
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
      'settings/agents/usage': () => emptyUsage,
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
      'PUT agents/prices': (request) => {
        const body = request.json as PricesInput;
        state.prices = {
          ...state.prices,
          items: body.prices.map((item, index) => ({
            ...price({}),
            ...item,
            id: `saved-${index}`,
            modelService: item.modelService ?? null,
          })) as ModelPrice[],
          subscriptions: [...body.subscriptions],
          revision: `${state.prices.revision}+`,
        };
        return state.prices;
      },
    },
    permissions,
  );
}

const sent = (method: string, path: string): PricesInput[] =>
  callsTo(method, path).map((call) => call.json as PricesInput);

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

function online(
  modelService: string,
  model: string,
  extra: Partial<OnlinePricedModel> = {},
): OnlinePricedModel {
  return {
    modelService,
    serviceTitle: modelService === 'team' ? 'Team' : modelService,
    serviceStatus: 'enabled',
    model,
    kind: 'chat',
    ...extra,
  };
}

const renderPrices = () =>
  renderRoute(<UsagePage />, '/usage', '/usage?tab=prices');

/** The price dialog of the row named `row`, opened from its edit button. */
async function editRow(row: string) {
  const found = await screen.findByRole('row', { name: row });
  await userEvent.click(
    within(found).getByRole('button', {
      name: `prices.price.edit(model=${row})`,
    }),
  );
  return screen.findByRole('dialog');
}

describe('Agent management › Usage › Prices', () => {
  beforeEach(() => {
    state.services = [];
    state.prices = {
      items: [],
      subscriptions: [],
      seen: [],
      online: [],
      revision: 'r0',
    };
    serve();
  });

  it('shows the prices in a tab of the usage page', async () => {
    renderRoute(<UsagePage />, '/usage', '/usage');
    expect(screen.queryByTestId('usage-prices')).toBeNull();
    await userEvent.click(
      await screen.findByRole('tab', { name: 'usage.tabs.prices' }),
    );
    const panel = await screen.findByTestId('usage-prices');
    expect(
      await within(panel).findByRole('list', { name: 'prices.section.runner' }),
    ).toBeInTheDocument();
    // No model service yet: the section says so rather than showing an empty table.
    expect(within(panel).getByText('prices.section.noOnline')).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('prices every model of every service, turned off and deleted ones last, an embedding model by its input', async () => {
    state.prices = {
      ...state.prices,
      online: [
        online('team', 'mock-model'),
        online('team', 'embed', { kind: 'embedding' }),
        online('off', 'chat-2', { serviceStatus: 'disabled' }),
        online('gone', 'rerank', {
          serviceTitle: null,
          serviceStatus: 'deleted',
          kind: 'rerank',
        }),
      ],
    };
    renderPrices();
    const services = await screen.findByRole('list', {
      name: 'prices.section.online',
    });
    expect(
      within(services)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining('Team'),
      expect.stringContaining('off'),
      expect.stringContaining('gone'),
    ]);
    expect(within(services).getByText('prices.service.deleted')).toBeVisible();
    expect(within(services).getByText('prices.section.inactive')).toBeVisible();

    const dialog = await editRow('Team · embed');
    // An embedding model costs by its input alone.
    expect(within(dialog).getAllByRole('textbox')).toHaveLength(2);
    await userEvent.type(
      within(dialog).getByRole('textbox', { name: 'prices.price.input' }),
      '0.02',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() => expect(sent('PUT', 'agents/prices')).toHaveLength(1));
    expect(sent('PUT', 'agents/prices')[0]).toEqual({
      revision: 'r0',
      subscriptions: [],
      prices: [
        {
          tool: 'online',
          modelService: 'team',
          model: 'embed',
          inputPerM: 0.02,
          outputPerM: 0,
          cacheReadPerM: 0,
          cacheWritePerM: 0,
          currency: 'USD',
          note: null,
        },
      ],
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('checks every amount where it is typed and prices the cache as the input until it is changed', async () => {
    state.prices = { ...state.prices, online: [online('team', 'mock-model')] };
    renderPrices();
    const dialog = await editRow('Team · mock-model');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
    expect(within(dialog).getAllByText('prices.price.required')).toHaveLength(
      4,
    );
    const field = (name: string) =>
      within(dialog).getByRole('textbox', { name });
    for (const amount of ['input', 'output', 'cacheRead', 'cacheWrite'])
      expect(
        within(dialog).getByLabelText(`prices.price.${amount}*`),
      ).toBeRequired();
    await userEvent.type(field('prices.price.input'), '2');
    expect(field('prices.price.cacheRead')).toHaveValue('2');
    expect(field('prices.price.cacheWrite')).toHaveValue('2');
    await userEvent.type(field('prices.price.output'), '-1');
    expect(field('prices.price.output')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(within(dialog).getByText('prices.price.invalid')).toBeVisible();
    await userEvent.clear(field('prices.price.output'));
    await userEvent.type(field('prices.price.output'), '8');
    await userEvent.clear(field('prices.price.cacheRead'));
    await userEvent.type(field('prices.price.cacheRead'), '0.2');
    await userEvent.type(field('prices.price.note'), 'Contract price');
    expect(sent('PUT', 'agents/prices')).toEqual([]);
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(sent('PUT', 'agents/prices')[0]?.prices).toEqual([
        expect.objectContaining({
          inputPerM: 2,
          outputPerM: 8,
          cacheReadPerM: 0.2,
          cacheWritePerM: 2,
          note: 'Contract price',
        }),
      ]),
    );
    expect(toasts.at(-1)).toMatchObject({
      type: 'success',
      title: 'prices.price.saved(model=mock-model)',
    });
  });

  it('removes a price only once its removal is confirmed', async () => {
    state.prices = {
      ...state.prices,
      items: [price({})],
      online: [online('team', 'mock-model')],
    };
    renderPrices();
    const row = await screen.findByRole('row', { name: 'Team · mock-model' });
    expect(row).toHaveTextContent('$3');
    expect(row).toHaveTextContent('$15');
    const dialog = await editRow('Team · mock-model');
    expect(
      within(dialog).getByRole('textbox', { name: 'prices.price.input' }),
    ).toHaveValue('3');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'prices.price.unprice' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'actions.cancel' }),
    );
    expect(sent('PUT', 'agents/prices')).toEqual([]);
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'prices.price.unprice' }),
    );
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'prices.price.unprice',
      }),
    );
    await waitFor(() =>
      expect(sent('PUT', 'agents/prices')).toEqual([
        { prices: [], subscriptions: [], revision: 'r0' },
      ]),
    );
  });

  it('never saves a draft over a change someone else made to the same price', async () => {
    state.prices = {
      ...state.prices,
      items: [price({ note: 'Old note' })],
      online: [online('team', 'mock-model')],
    };
    // Someone saves a new note for the price while the dialog is open: the first save is refused.
    let refused = false;
    api.routes['PUT agents/prices'] = () => {
      if (!refused) {
        refused = true;
        state.prices = {
          ...state.prices,
          items: [
            price({
              note: 'Their note',
              updatedAt: '2026-10-02T00:00:00.000Z',
            }),
          ],
          revision: 'r1',
        };
        throw new FakeApiError(409, 'REVISION_CONFLICT');
      }
      return state.prices;
    };
    renderPrices();
    const dialog = await editRow('Team · mock-model');
    const input = within(dialog).getByRole('textbox', {
      name: 'prices.price.input',
    });
    await userEvent.clear(input);
    await userEvent.type(input, '4');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
    // The latest table is read, and the draft started from the older price: it cannot be saved as it is.
    expect(
      await within(dialog).findByText('prices.price.changedTitle'),
    ).toBeVisible();
    expect(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    ).toBeDisabled();
    expect(
      within(dialog).getByRole('button', { name: 'prices.price.unprice' }),
    ).toBeDisabled();
    expect(sent('PUT', 'agents/prices')).toHaveLength(1);
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'prices.price.reload' }),
    );
    expect(
      within(dialog).getByRole('textbox', { name: 'prices.price.note' }),
    ).toHaveValue('Their note');
    await userEvent.clear(input);
    await userEvent.type(input, '4');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() => expect(sent('PUT', 'agents/prices')).toHaveLength(2));
    expect(sent('PUT', 'agents/prices')[1]).toMatchObject({
      revision: 'r1',
      prices: [expect.objectContaining({ inputPerM: 4, note: 'Their note' })],
    });
  });

  it('says another person changed the prices meanwhile and reads them again', async () => {
    state.prices = { ...state.prices, online: [online('team', 'mock-model')] };
    api.routes['PUT agents/prices'] = () => {
      throw new FakeApiError(409, 'REVISION_CONFLICT');
    };
    renderPrices();
    await screen.findByRole('row', { name: 'Team · mock-model' });
    const reads = callsTo('GET', 'agents/prices').length;
    const dialog = await editRow('Team · mock-model');
    for (const name of ['prices.price.input', 'prices.price.output'])
      await userEvent.type(within(dialog).getByRole('textbox', { name }), '1');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        type: 'error',
        title: 'prices.price.conflict',
      }),
    );
    // The dialog stays open with what was typed, and the latest prices are read.
    expect(screen.getByRole('dialog')).toBeVisible();
    await waitFor(() =>
      expect(callsTo('GET', 'agents/prices').length).toBeGreaterThan(reads),
    );
  });

  it('prices a coding tool’s models by its rules, removes a rule after a confirmation and bills it by subscription', async () => {
    state.prices = {
      ...state.prices,
      items: [
        price({
          id: 'r1',
          tool: 'claude',
          modelService: null,
          model: 'claude-*',
        }),
      ],
      seen: [{ tool: 'claude', model: 'claude-opus-5' }],
    };
    renderPrices();
    const tools = await screen.findByRole('list', {
      name: 'prices.section.runner',
    });
    await userEvent.click(
      within(tools).getByRole('button', { name: /tools\.claude/u }),
    );
    const row = await screen.findByRole('row', { name: 'claude-opus-5' });
    expect(
      within(row).getByText('prices.price.via(pattern=claude-*)'),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: /prices\.tool\.rules/u }),
    );
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'prices.price.remove(model=claude-*)',
      }),
    );
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'prices.price.unprice',
      }),
    );
    await waitFor(() =>
      expect(sent('PUT', 'agents/prices')[0]?.prices).toEqual([]),
    );
    await userEvent.click(
      screen.getByRole('switch', { name: 'prices.tool.subscription' }),
    );
    // The second change is made from the table the first one saved.
    await waitFor(() =>
      expect(sent('PUT', 'agents/prices')[1]).toEqual({
        prices: [],
        subscriptions: ['claude'],
        revision: 'r0+',
      }),
    );
  });

  it('marks the model and every price of a new rule as required, and no optional field', async () => {
    renderPrices();
    const tools = await screen.findByRole('list', {
      name: 'prices.section.runner',
    });
    await userEvent.click(
      within(tools).getByRole('button', { name: /tools\.claude/u }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: /prices\.tool\.rules/u }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'prices.tool.addRule' }),
    );
    const dialog = await screen.findByRole('dialog');
    for (const label of [
      'prices.tool.ruleModel*',
      'prices.price.input*',
      'prices.price.output*',
      'prices.price.cacheRead*',
      'prices.price.cacheWrite*',
    ])
      expect(within(dialog).getByLabelText(label)).toBeRequired();
    for (const label of ['prices.price.currency', 'prices.price.note'])
      expect(within(dialog).getByLabelText(label)).toBeInTheDocument();
  });

  it('shows the prices without any control to who only reads them', async () => {
    state.prices = {
      ...state.prices,
      items: [price({})],
      online: [online('team', 'mock-model')],
      seen: [{ tool: 'claude', model: 'claude-opus-5' }],
    };
    serve(['agents.prices/read']);
    renderPrices();
    const row = await screen.findByRole('row', { name: 'Team · mock-model' });
    expect(row).toHaveTextContent('$3');
    expect(within(row).queryByRole('button')).toBeNull();
    const tools = screen.getByRole('list', { name: 'prices.section.runner' });
    await userEvent.click(
      within(tools).getByRole('button', { name: /tools\.claude/u }),
    );
    await screen.findByRole('row', { name: 'claude-opus-5' });
    expect(screen.queryByRole('switch')).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: /prices\.tool\.rules/u }),
    );
    expect(await screen.findByText('prices.price.readOnly')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'prices.tool.addRule' }),
    ).toBeNull();
  });

  it('offers no prices for who does not read them', async () => {
    serve(['agents.services/read']);
    renderPrices();
    expect(screen.queryByRole('tab', { name: 'usage.tabs.prices' })).toBeNull();
    expect(screen.queryByTestId('usage-prices')).toBeNull();
    await waitFor(() =>
      expect(api.calls.some((call) => call.path === 'agents/prices')).toBe(
        false,
      ),
    );
  });
});
