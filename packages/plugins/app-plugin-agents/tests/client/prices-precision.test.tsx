/** Price editing through the real client runtime and an in-memory API, without a browser or database. */
import { apiClientToken } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { agentsKeys } from '../../client/api/keys.js';
import agents from '../../client/plugin.js';
import { PricesPanel } from '../../client/pages/usage/prices/index.js';
import type {
  ModelPrice,
  PricesAnswer,
  PricesInput,
} from '../../shared/reports.js';

const label = 'Team · tiny-chat';
const editName = `Edit the price of ${label}`;
const inputName = 'Input / 1M';
const outputName = 'Output / 1M';

function price(extra: Partial<ModelPrice> = {}): ModelPrice {
  return {
    id: 'p1',
    tool: 'online',
    modelService: 'team',
    model: 'tiny-chat',
    inputPerM: 1e-7,
    outputPerM: 0.123456789,
    cacheReadPerM: 0.01,
    cacheWritePerM: 0.02,
    currency: 'USD',
    note: 'Keep this note',
    updatedAt: '2026-10-01T00:00:00.000Z',
    ...extra,
  };
}

async function setup(items: ModelPrice[] = [], canManage = true) {
  let stored: PricesAnswer = {
    items,
    subscriptions: ['claude'],
    seen: [],
    online: [
      {
        modelService: 'team',
        serviceTitle: 'Team',
        serviceStatus: 'enabled',
        model: 'tiny-chat',
        kind: 'chat',
      },
    ],
    revision: 'r0',
  };
  const requests: ApiCall[] = [];
  const writes: PricesInput[] = [];
  const fetch = answerApi((call) => {
    requests.push(call);
    if (call.path === 'authorization/permissions')
      return {
        data: {
          unrestricted: false,
          permissions: [
            {
              resource: { type: 'settings', id: 'agents.prices' },
              actions: canManage ? ['read', 'manage'] : ['read'],
            },
          ],
        },
      };
    if (call.path === 'agents/prices') {
      if (call.method === 'PUT') {
        const body = call.json as PricesInput;
        writes.push(body);
        stored = {
          ...stored,
          items: body.prices.map((item, index) => ({
            ...price(),
            ...item,
            id: `p${index + 1}`,
            modelService: item.modelService ?? null,
            updatedAt: new Date(
              Date.UTC(2026, 9, 1, 0, 0, writes.length),
            ).toISOString(),
          })),
          subscriptions: [...body.subscriptions],
          revision: `r${writes.length}`,
        };
      }
      return { data: stored };
    }
    return new Response(null, { status: 404 });
  });
  let queryClient!: QueryClient;
  const mount = () => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    return renderWithApp(
      <QueryClientProvider client={queryClient}>
        <PricesPanel />
      </QueryClientProvider>,
      {
        namespace: '@nocobase/app-plugin-agents',
        plugins: [agents()],
        fetch,
        services: (app) => {
          app.container.singleton(
            authorizationClientToken,
            (resolver) =>
              new AuthorizationClient(resolver.resolve(apiClientToken)),
          );
        },
      },
    );
  };
  let view = await mount();
  return {
    writes,
    requests,
    queryClient: () => queryClient,
    stored: () => stored,
    async reload() {
      view.unmount();
      view = await mount();
    },
  };
}

beforeEach(() => window.localStorage.clear());

/** Opens the price dialog of the tiny-chat model. */
async function openDialog() {
  await userEvent.click(await screen.findByRole('button', { name: editName }));
  return screen.findByRole('dialog');
}

const field = (dialog: HTMLElement, name: string) =>
  within(dialog).getByRole('textbox', { name });

describe('price precision', () => {
  it.each(
    [1e-7, 0.123456789, 0, 0.123456].flatMap((value) =>
      (['input', 'output'] as const).map((untouched) => ({ value, untouched })),
    ),
  )(
    'preserves $untouched = $value when only the other price changes after reload',
    async ({ value, untouched }) => {
      const other = price({
        id: 'other',
        modelService: 'other',
        model: 'other',
      });
      const env = await setup([other]);
      const first =
        untouched === 'input'
          ? { inputPerM: value, outputPerM: 0.25 }
          : { inputPerM: 0.25, outputPerM: value };
      const text = (amount: number) =>
        amount === 1e-7 ? '0.0000001' : String(amount);
      let dialog = await openDialog();
      await userEvent.type(field(dialog, inputName), text(first.inputPerM));
      await userEvent.type(field(dialog, outputName), text(first.outputPerM));
      await userEvent.click(
        within(dialog).getByRole('button', { name: 'Save' }),
      );
      await waitFor(() => expect(env.writes).toHaveLength(1));
      expect(env.writes[0]?.prices).toContainEqual(
        expect.objectContaining(first),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

      // A fresh client and query cache model a reload from the saved API answer.
      await env.reload();
      dialog = await openDialog();
      expect(field(dialog, inputName)).toHaveValue(String(first.inputPerM));
      expect(field(dialog, outputName)).toHaveValue(String(first.outputPerM));
      const edited = field(
        dialog,
        untouched === 'input' ? outputName : inputName,
      );
      await userEvent.clear(edited);
      await userEvent.type(edited, '0.5{Enter}');
      await waitFor(() => expect(env.writes).toHaveLength(2));
      const expected =
        untouched === 'input'
          ? { inputPerM: value, outputPerM: 0.5 }
          : { inputPerM: 0.5, outputPerM: value };
      expect(env.writes[1]?.prices).toContainEqual(
        expect.objectContaining(expected),
      );
      expect(env.writes[1]?.revision).toBe('r1');
      expect(
        env.writes[1]?.prices.find((item) => item.modelService === 'other'),
      ).toMatchObject({
        inputPerM: other.inputPerM,
        outputPerM: other.outputPerM,
        cacheReadPerM: other.cacheReadPerM,
        cacheWritePerM: other.cacheWritePerM,
        note: other.note,
      });
      expect(env.writes[1]?.subscriptions).toEqual(['claude']);
    },
  );

  it('discards an unsaved edit on cancel and shows the precise saved amounts again', async () => {
    const saved = price();
    const env = await setup([saved]);
    let dialog = await openDialog();
    expect(field(dialog, inputName)).toHaveValue('1e-7');
    await userEvent.clear(field(dialog, inputName));
    await userEvent.type(field(dialog, inputName), '9');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(env.writes).toEqual([]);
    dialog = await openDialog();
    expect(field(dialog, inputName)).toHaveValue('1e-7');
    expect(field(dialog, outputName)).toHaveValue('0.123456789');
    expect(field(dialog, 'Note')).toHaveValue('Keep this note');
    expect(env.stored().items).toEqual([saved]);
  });

  it.each(['-1', 'Infinity', 'NaN', '1e309'])(
    'refuses %s on either side, including Enter',
    async (invalid) => {
      const env = await setup([price()]);
      const dialog = await openDialog();
      for (const name of [inputName, outputName]) {
        const box = field(dialog, name);
        const previous = (box as HTMLInputElement).value;
        await userEvent.clear(box);
        await userEvent.type(box, `${invalid}{Enter}`);
        expect(box).toHaveAttribute('aria-invalid', 'true');
        expect(
          within(dialog).getByText('Prices are numbers of 0 or more.'),
        ).toBeVisible();
        expect(env.writes).toEqual([]);
        await userEvent.clear(box);
        await userEvent.type(box, previous);
      }
    },
  );

  it('keeps zero valid and refreshes the usage the prices cost', async () => {
    const env = await setup();
    const usage = agentsKeys.usage({ from: '2026-10-01', to: '2026-10-01' });
    env.queryClient().setQueryData(usage, { rows: [] });
    const dialog = await openDialog();
    await userEvent.type(field(dialog, inputName), '0');
    await userEvent.type(field(dialog, outputName), '0{Enter}');
    await waitFor(() => expect(env.writes).toHaveLength(1));
    expect(env.writes[0]?.prices).toEqual([
      expect.objectContaining({
        inputPerM: 0,
        outputPerM: 0,
        cacheReadPerM: 0,
        cacheWritePerM: 0,
      }),
    ]);
    // The reports' costs come from the prices, so the cached report is read again.
    await waitFor(() =>
      expect(env.queryClient().getQueryState(usage)?.isInvalidated).toBe(true),
    );
  });

  it('shows the saved amounts in their currency and offers no editing without manage permission', async () => {
    const env = await setup([price()], false);
    const row = await screen.findByRole('row', { name: label });
    expect(within(row).queryAllByRole('textbox')).toEqual([]);
    expect(within(row).queryAllByRole('button')).toEqual([]);
    expect(within(row).getByText('$0', { exact: true })).toBeVisible();
    expect(within(row).getByText('$0.123457', { exact: true })).toBeVisible();
    expect(env.writes).toEqual([]);
  });
});
