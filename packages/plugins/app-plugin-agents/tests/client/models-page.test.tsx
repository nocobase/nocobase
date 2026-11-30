/**
 * The Models page: a failure alert for a service its provider refused, the default chat model, then the services in a
 * table with their models, users, last check and switch. A row opens its editor in a side sheet: the key replaced only
 * on request, a connection test that needs no model, the models filtered by kind with their own tests, and models added
 * from the provider's list. "Add service" fetches the provider's models and ticks the common ones.
 */
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ModelServiceView } from '../../shared/models.js';
import { commonModels } from '../../client/online/model.js';
import { callsTo, clientMocks, resetApi } from './fake-client.js';
import { renderPage } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { default: ModelsPage } =
  await import('../../client/pages/models/index.js');

const ALL = [
  'agents.services/read',
  'agents.services/manage',
  'agents.prices/read',
  'agents.prices/manage',
];

const state = { services: [] as ModelServiceView[] };

function serve(permissions: readonly string[] = ALL): void {
  resetApi(
    {
      'agents/services': () => state.services,
      'POST agents/services': () => ({ ...state.services[0], name: 'new' }),
      'PATCH agents/services/team': () => state.services[0],
      'POST agents/discoverModels': (request) =>
        (request.json as { apiKey?: string }).apiKey === 'bad-key'
          ? { ok: false, message: 'Incorrect API key.' }
          : {
              ok: true,
              items: [
                { id: 'mock-mini', kind: 'chat' },
                { id: 'mock-model', kind: 'chat' },
                { id: 'mock-2-preview', kind: 'chat' },
                { id: 'mock-embed', kind: 'embedding' },
              ],
            },
      'POST agents/checkConnection': (request) => {
        const { model, kind } = request.json as { model: string; kind: string };
        // mock-mini is a chat model, whatever it is checked as.
        return model === 'mock-mini' && kind !== 'chat'
          ? { ok: false, message: 'Not an embedding model.', looksLike: 'chat' }
          : { ok: true, message: null };
      },
      'agents/models': () =>
        state.services.map((item) => ({
          name: item.name,
          title: item.title,
          provider: item.provider,
          models: item.models.filter((model) => model.kind === 'chat'),
        })),
      'agents/defaultModels': () => ({
        chat: null,
        effectiveChat: state.services[0]
          ? {
              modelService: state.services[0].name,
              model: state.services[0].models[0]!.value,
              serviceTitle: state.services[0].title,
              modelLabel: state.services[0].models[0]!.label,
            }
          : null,
      }),
      'PATCH agents/defaultModels': (request) => ({
        chat: (request.json as { chat: unknown }).chat,
        effectiveChat: null,
      }),
      'agents/usage': () => ({
        from: '2026-11-01',
        to: '2026-11-30',
        groupBy: 'model',
        rows: [{ key: 'mock-model', cost: { CNY: 12.5 } }],
        totals: {},
        daily: [],
        unpricedModels: [],
      }),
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
    models: [
      {
        value: 'mock-model',
        label: 'mock-model',
        kind: 'chat',
        dimensions: null,
      },
    ],
    lastCheckedAt: null,
    lastCheckError: null,
    ...extra,
  };
}

const servicesList = () =>
  screen.findByRole('table', { name: 'services.list' });

async function openSheet(title = 'Team'): Promise<HTMLElement> {
  await userEvent.click(
    await screen.findByRole('button', {
      name: `services.service.edit(title=${title})`,
    }),
  );
  return screen.findByRole('dialog');
}

describe('Agent management › Models', () => {
  beforeEach(() => {
    state.services = [];
    serve();
  });

  it('lists every service with its host, models, users, last check and switch', async () => {
    const checked = new Date(Date.now() - 5 * 60_000).toISOString();
    state.services = [
      service({ lastCheckedAt: checked }),
      service({
        name: 'lab',
        title: 'Lab',
        provider: 'deepseek',
        baseUrl: 'http://10.0.0.2:8000/v1',
        apiKeySet: false,
      }),
      service({
        name: 'openai',
        title: 'OpenAI',
        provider: 'openai',
        baseUrl: null,
        enabled: false,
        models: [
          {
            value: 'gpt-x',
            label: 'gpt-x',
            kind: 'chat',
            dimensions: null,
          },
          {
            value: 'embed-x',
            label: 'embed-x',
            kind: 'embedding',
            dimensions: null,
          },
        ],
      }),
    ];
    renderPage(<ModelsPage />);
    const table = await servicesList();
    // The first row is the header.
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual([
      'OpenAI',
      'Lab',
      'Team',
    ]);
    expect(rows[0]).toHaveTextContent('api.openai.com');
    expect(rows[0]).toHaveTextContent('gpt-x、embed-x');
    expect(rows[0]).toHaveTextContent('services.models.kinds.chat 1');
    expect(rows[0]).toHaveTextContent('services.models.kinds.embedding 1');
    expect(rows[0]).toHaveTextContent('services.status.off');
    expect(rows[1]).toHaveTextContent('10.0.0.2:8000');
    expect(rows[1]).toHaveTextContent('services.status.noKey');
    expect(rows[2]).toHaveTextContent('127.0.0.1:9999');
    expect(rows[2]).toHaveTextContent('services.status.on');
    expect(rows[2]).toHaveTextContent('services.checkedAgo');
    // The default chat model is Team's: the built-in assistant uses it.
    await waitFor(() =>
      expect(rows[2]).toHaveTextContent('services.usage.builtinAgent'),
    );
    expect(rows[1]).toHaveTextContent('services.unused');
    expect(
      within(rows[0]!).getByRole('switch', {
        name: 'services.service.toggle(title=OpenAI)',
      }),
    ).not.toBeChecked();
    expect(screen.getByText('services.offNote')).toBeInTheDocument();
  });

  it('alerts a service its provider refused, and opens it ready to replace the key', async () => {
    state.services = [
      service({
        lastCheckedAt: new Date().toISOString(),
        lastCheckError: '401 invalid x-api-key',
      }),
    ];
    renderPage(<ModelsPage />);
    const alert = await screen.findByRole('alert', { name: 'Team' });
    expect(alert).toHaveTextContent('services.failure.title(title=Team)');
    expect(alert).toHaveTextContent(
      'services.failure.description(message=401 invalid x-api-key)',
    );
    const [row] = within(await servicesList())
      .getAllByRole('row')
      .slice(1);
    expect(row).toHaveTextContent('services.status.failed');
    await userEvent.click(
      within(alert).getByRole('button', {
        name: 'services.failure.replaceKey',
      }),
    );
    const sheet = await screen.findByRole('dialog');
    expect(
      within(sheet).getByLabelText('services.connection.apiKey'),
    ).toHaveAttribute('type', 'password');
    expect(within(sheet).getAllByRole('alert')[0]).toHaveTextContent(
      'services.connection.lastFailed',
    );
  });

  it('sets the default chat model', async () => {
    state.services = [
      service({
        models: [
          {
            value: 'mock-model',
            label: 'mock-model',
            kind: 'chat',
            dimensions: null,
          },
          {
            value: 'mock-mini',
            label: 'mock-mini',
            kind: 'chat',
            dimensions: null,
          },
        ],
      }),
    ];
    renderPage(<ModelsPage />);
    const select = await screen.findByRole('combobox', {
      name: 'defaultModel.title',
    });
    await waitFor(() => expect(select).toHaveTextContent('Team / mock-model'));
    await userEvent.click(select);
    await userEvent.click(
      await screen.findByRole('option', { name: 'Team / mock-mini' }),
    );
    await waitFor(() =>
      expect(sent('PATCH', 'agents/defaultModels')).toEqual([
        { chat: { modelService: 'team', model: 'mock-mini' } },
      ]),
    );
  });

  it('adds a service: provider card, key, then the fetched models with the common ones ticked', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    await servicesList();
    await userEvent.click(
      screen.getByRole('button', { name: 'services.add.open' }),
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(
      within(dialog).getByRole('radio', { name: 'OpenAI-compatible' }),
    );
    const add = within(dialog).getByRole('button', {
      name: 'services.add.submit',
    });
    expect(add).toBeDisabled();
    await userEvent.type(
      within(dialog).getByLabelText('services.connection.apiKey'),
      'mock-key',
    );
    await userEvent.click(within(dialog).getByText('services.add.advanced'));
    await userEvent.type(
      within(dialog).getByLabelText('services.connection.baseUrl'),
      'http://127.0.0.1:9998/v1',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'services.add.fetch' }),
    );
    expect(
      await within(dialog).findByText('services.add.fetched(count=4)'),
    ).toBeInTheDocument();
    expect(sent('POST', 'agents/discoverModels')).toEqual([
      {
        provider: 'openai-compatible',
        baseUrl: 'http://127.0.0.1:9998/v1',
        apiKey: 'mock-key',
      },
    ]);
    // The newest general chat models and an embedding model start ticked; a preview does not.
    const ticked = (id: string) =>
      within(within(dialog).getByRole('listitem', { name: id })).getByRole(
        'checkbox',
      );
    expect(ticked('mock-model')).toBeChecked();
    expect(ticked('mock-mini')).toBeChecked();
    expect(ticked('mock-embed')).toBeChecked();
    expect(ticked('mock-2-preview')).not.toBeChecked();
    await userEvent.click(ticked('mock-mini'));
    await userEvent.click(
      within(dialog).getByRole('button', {
        name: 'services.add.submitWithModels(count=2)',
      }),
    );
    await waitFor(() =>
      expect(sent('POST', 'agents/services')).toEqual([
        {
          title: 'OpenAI-compatible',
          provider: 'openai-compatible',
          baseUrl: 'http://127.0.0.1:9998/v1',
          apiKey: 'mock-key',
          models: [
            {
              value: 'mock-model',
              label: 'mock-model',
              kind: 'chat',
              dimensions: null,
            },
            {
              value: 'mock-embed',
              label: 'mock-embed',
              kind: 'embedding',
              dimensions: null,
            },
          ],
          enabled: true,
        },
      ]),
    );
  });

  it('tests the saved connection without choosing a model', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    const sheet = await openSheet();
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'services.connection.test' }),
    );
    expect(
      await within(sheet).findByText(/services\.connection\.testOk\(count=4/u),
    ).toBeInTheDocument();
    expect(sent('POST', 'agents/discoverModels').at(-1)).toEqual({
      service: 'team',
      provider: 'openai-compatible',
      baseUrl: 'http://127.0.0.1:9999/v1',
    });
  });

  it('keeps the key unless it is replaced, and saves the sheet at once', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    const sheet = await openSheet();
    expect(
      within(sheet).getByText('services.connection.keySaved'),
    ).toBeInTheDocument();
    const name = within(sheet).getByLabelText('services.service.name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Team EU');
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(sent('PATCH', 'agents/services/team')).toEqual([
        {
          title: 'Team EU',
          baseUrl: 'http://127.0.0.1:9999/v1',
          models: [
            {
              value: 'mock-model',
              label: 'mock-model',
              kind: 'chat',
              dimensions: null,
            },
          ],
          enabled: true,
        },
      ]),
    );
  });

  it('replaces the key with what is typed', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    const sheet = await openSheet();
    await userEvent.click(
      within(sheet).getByRole('button', {
        name: 'services.connection.replace',
      }),
    );
    await userEvent.type(
      within(sheet).getByLabelText('services.connection.apiKey'),
      'new-key',
    );
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(sent('PATCH', 'agents/services/team')[0]).toEqual(
        expect.objectContaining({ apiKey: 'new-key' }),
      ),
    );
  });

  it('adds a model from the provider list, changes its kind and tests each model as its kind', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    const sheet = await openSheet();
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'services.models.add' }),
    );
    const picker = await screen.findByRole('list', {
      name: 'services.models.add',
    });
    const offered = await within(picker).findByRole('listitem', {
      name: 'mock-model',
    });
    expect(within(offered).getByRole('checkbox')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await userEvent.click(
      within(
        within(picker).getByRole('listitem', { name: 'mock-mini' }),
      ).getByRole('checkbox'),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'services.models.confirmAdd' }),
    );
    const mini = await within(sheet).findByRole('listitem', {
      name: 'mock-mini',
    });
    await userEvent.click(
      within(mini).getByRole('combobox', {
        name: 'services.models.kind(model=mock-mini)',
      }),
    );
    await userEvent.click(
      await screen.findByRole('option', {
        name: 'services.models.kinds.embedding',
      }),
    );
    await userEvent.click(
      within(mini).getByRole('button', {
        name: 'services.models.testLabel(model=mock-mini)',
      }),
    );
    expect(
      await within(mini).findByText(
        'services.models.looksLike(notKind=services.models.notKind.embedding,kind=services.models.kindNouns.chat)',
      ),
    ).toBeInTheDocument();
    expect(sent('POST', 'agents/checkConnection').at(-1)).toMatchObject({
      service: 'team',
      model: 'mock-mini',
      kind: 'embedding',
    });
    const own = within(sheet).getByRole('listitem', { name: 'mock-model' });
    await userEvent.click(
      within(own).getByRole('button', {
        name: 'services.models.testLabel(model=mock-model)',
      }),
    );
    expect(
      await within(own).findByText('services.models.available'),
    ).toBeInTheDocument();
    // Filtered by kind, the embedding tab shows the model given that kind.
    await userEvent.click(
      within(sheet).getByRole('tab', {
        name: /services\.models\.kinds\.embedding/u,
      }),
    );
    expect(
      within(sheet).queryByRole('listitem', { name: 'mock-model' }),
    ).toBeNull();
    await userEvent.click(
      within(sheet).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(sent('PATCH', 'agents/services/team').at(-1)).toMatchObject({
        models: [
          expect.objectContaining({ value: 'mock-model', kind: 'chat' }),
          expect.objectContaining({ value: 'mock-mini', kind: 'embedding' }),
        ],
      }),
    );
  });

  it('notes an OpenCode base URL, whose session header is sent automatically', async () => {
    state.services = [service({ baseUrl: 'https://opencode.ai/zen/go/v1' })];
    renderPage(<ModelsPage />);
    const sheet = await openSheet();
    expect(
      within(sheet).getByText('services.connection.openCodeHint'),
    ).toBeInTheDocument();
  });

  it('turns a service off with its switch, and deletes it naming who uses it', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    const [row] = within(await servicesList())
      .getAllByRole('row')
      .slice(1);
    await userEvent.click(
      within(row!).getByRole('switch', {
        name: 'services.service.toggle(title=Team)',
      }),
    );
    await waitFor(() =>
      expect(sent('PATCH', 'agents/services/team')).toEqual([
        { enabled: false },
      ]),
    );
    await waitFor(() =>
      expect(row).toHaveTextContent('services.usage.builtinAgent'),
    );
    await userEvent.click(
      within(row!).getByRole('button', {
        name: 'services.service.actions(title=Team)',
      }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'services.service.delete' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm).toHaveTextContent(
      'services.service.deleteUsed(count=1,names=services.usage.builtinAgent)',
    );
  });

  it('shows the usage of a service with its last 30 days cost', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    const sheet = await openSheet();
    await waitFor(() =>
      expect(
        within(sheet).getByText(/services\.usage\.agents/u),
      ).toHaveTextContent(/services\.usage\.cost/u),
    );
  });

  it('offers the add action only in the empty state while there is no service', async () => {
    renderPage(<ModelsPage />);
    expect(await screen.findByText('services.empty.title')).toBeInTheDocument();
    const adds = screen.getAllByRole('button', { name: 'services.add.open' });
    expect(adds).toHaveLength(1);
    expect(adds[0]!.closest('[data-slot="empty"]')).not.toBeNull();
  });

  it('shows the services alone, unchangeable, to who only reads them', async () => {
    state.services = [service()];
    serve(['agents.services/read']);
    renderPage(<ModelsPage />);
    await servicesList();
    expect(
      screen.queryByRole('button', { name: 'services.add.open' }),
    ).toBeNull();
    expect(
      screen.queryByRole('button', {
        name: 'services.service.actions(title=Team)',
      }),
    ).toBeNull();
    const sheet = await openSheet();
    expect(
      within(sheet).getByLabelText('services.service.name'),
    ).toBeDisabled();
    expect(
      within(sheet).queryByRole('button', { name: 'actions.save' }),
    ).toBeNull();
    expect(
      within(sheet).queryByRole('button', { name: 'services.connection.test' }),
    ).toBeNull();
  });
});

describe('commonModels', () => {
  it('starts with the two newest general chat models and the newest embedding model', () => {
    expect(
      commonModels([
        { id: 'gpt-4o-2024-08-06', kind: 'chat' },
        { id: 'gpt-5-nano', kind: 'chat' },
        { id: 'gpt-5.1', kind: 'chat' },
        { id: 'gpt-5.2', kind: 'chat' },
        { id: 'gpt-5.2-mini', kind: 'chat' },
        { id: 'gpt-5.2-pro', kind: 'chat' },
        { id: 'text-embedding-3-large', kind: 'embedding' },
        { id: 'text-embedding-3-small', kind: 'embedding' },
        { id: 'tts-1', kind: 'chat' },
      ]),
    ).toEqual(['gpt-5.2', 'gpt-5.2-mini', 'text-embedding-3-large']);
  });
});
