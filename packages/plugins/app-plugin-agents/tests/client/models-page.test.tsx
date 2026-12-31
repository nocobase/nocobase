/**
 * The Models page: the model services in a table, a service per row, several of one provider. Adding one and clicking
 * one open the same dialog: one form (provider type when adding, name, base URL, write-only key, connection test, checked models, on
 * or off) saved at once. A row's menu edits it, turns it on or off or deletes it. The prices are the Usage page's.
 */
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MODEL_PROVIDERS,
  type ModelProviderOption,
  type ModelServiceView,
} from '../../shared/models.js';
import type { AgentView } from '../../shared/agents.js';
import {
  api,
  callsTo,
  clientMocks,
  FakeApiError,
  resetApi,
  toasts,
} from './fake-client.js';
import { agent } from './fixtures.js';
import { renderPage } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { ModelsPage } = await import('../../client/pages/models/index.js');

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
      'POST agents/discoverModels': () => ({
        ok: true,
        items: [
          { id: 'mock-mini', kind: 'chat' },
          { id: 'mock-model', kind: 'chat' },
        ],
      }),
      'POST agents/checkConnection': (request) => {
        const { model, kind } = request.json as { model: string; kind: string };
        // mock-mini is a chat model, whatever it is checked as.
        return model === 'mock-mini' && kind !== 'chat'
          ? { ok: false, message: 'Not an embedding model.', looksLike: 'chat' }
          : { ok: true, message: null };
      },
      'settings/agents/models': () =>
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
      'PUT agents/defaultModels/chat': (request) => ({
        chat: request.json,
        effectiveChat: {
          ...(request.json as object),
          serviceTitle: 'Lab',
          modelLabel: 'lab-model',
        },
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
    ...extra,
  };
}

const servicesList = () =>
  screen.findByRole('table', { name: 'services.list' });

describe('Agent management › Models', () => {
  beforeEach(() => {
    state.services = [];
    serve();
  });

  it('lists every service, several of one provider, with its provider type, host and status', async () => {
    state.services = [
      service(),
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
    expect(rows[0]).toHaveTextContent('services.status.off');
    expect(rows[1]).toHaveTextContent('DeepSeek');
    expect(rows[1]).toHaveTextContent('10.0.0.2:8000');
    expect(rows[1]).toHaveTextContent('services.status.noKey');
    expect(rows[2]).toHaveTextContent('127.0.0.1:9999');
    expect(rows[2]).toHaveTextContent('services.status.on');
  });

  it('adds a service in one dialog: provider type, name, key, base URL and models', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    await servicesList();
    await userEvent.click(
      screen.getByRole('button', { name: 'services.add.open' }),
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(
      within(dialog).getByRole('combobox', { name: 'services.add.provider' }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'OpenAI-compatible' }),
    );
    expect(
      within(dialog).getByLabelText(/^services\.service\.name/u),
    ).toHaveValue('OpenAI-compatible');
    const key = within(dialog).getByLabelText('services.connection.apiKey');
    expect(key).toHaveAttribute('type', 'password');
    expect(key).toHaveAttribute(
      'placeholder',
      'services.connection.keyPlaceholder',
    );
    await userEvent.type(key, 'mock-key');
    await userEvent.type(
      within(dialog).getByLabelText(/^services\.connection\.baseUrl/u),
      'http://127.0.0.1:9998/v1',
    );
    await userEvent.type(
      within(dialog).getByLabelText('services.models.addPlaceholder'),
      'mock-model{Enter}',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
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
          ],
          enabled: true,
        },
      ]),
    );
  });

  it('lets a listed model take another kind before it is checked, and tests each model as its kind', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.service.edit(title=Team)',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    const mini = await within(dialog).findByRole('listitem', {
      name: 'mock-mini',
    });
    // Not checked yet, its kind is already a choice.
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
        name: 'services.models.test(model=mock-mini)',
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
    // The checked model is tested as its own kind.
    const own = within(dialog).getByRole('listitem', { name: 'mock-model' });
    await userEvent.click(
      within(own).getByRole('button', {
        name: 'services.models.test(model=mock-model)',
      }),
    );
    expect(
      await within(own).findByText(
        'services.models.testOk(kind=services.models.kindNouns.chat)',
      ),
    ).toBeInTheDocument();
    // Checking it keeps the kind chosen.
    await userEvent.click(within(mini).getByRole('checkbox'));
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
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

  it('edits a service in one dialog and keeps its key when the key field is left empty', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.service.edit(title=Team)',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByLabelText('services.add.provider')).toBeNull();
    expect(
      within(dialog).getByLabelText('services.connection.apiKey'),
    ).toHaveAttribute('placeholder', 'common.secretKept');
    await waitFor(() =>
      expect(sent('POST', 'agents/discoverModels')).toEqual([
        {
          service: 'team',
          provider: 'openai-compatible',
          baseUrl: 'http://127.0.0.1:9999/v1',
        },
      ]),
    );

    const name = within(dialog).getByLabelText(/^services\.service\.name/u);
    await userEvent.clear(name);
    await userEvent.type(name, 'Team EU');
    const models = await within(dialog).findByRole('list', {
      name: 'services.models.title',
    });
    const off = await within(models).findByRole('listitem', {
      name: 'mock-mini',
    });
    // Every model says its kind, which can be changed: a listed one the kind discovery guessed.
    expect(
      within(off).getByRole('combobox', {
        name: 'services.models.kind(model=mock-mini)',
      }),
    ).toHaveTextContent('services.models.kinds.chat');
    await userEvent.click(within(off).getByRole('checkbox'));
    expect(sent('PATCH', 'agents/services/team')).toEqual([]);
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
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
            {
              value: 'mock-mini',
              label: 'mock-mini',
              kind: 'chat',
              dimensions: null,
            },
          ],
          enabled: true,
        },
      ]),
    );
  });

  it('notes an OpenCode base URL, whose session header is sent automatically', async () => {
    state.services = [service({ baseUrl: 'https://opencode.ai/zen/go/v1' })];
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.service.edit(title=Team)',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('services.connection.openCodeHint'),
    ).toBeInTheDocument();
    // Nothing on the form sets the session header up: the server sends it.
    expect(within(dialog).queryAllByTestId('ag-service-header')).toEqual([]);
    expect(
      within(dialog).queryByRole('button', {
        name: 'services.connection.addHeader',
      }),
    ).toBeNull();
  });

  it('replaces the key with what is typed', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.service.actions(title=Team)',
      }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'actions.edit' }),
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(
      within(dialog).getByLabelText('services.connection.apiKey'),
      'new-key',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(sent('PATCH', 'agents/services/team')[0]).toEqual(
        expect.objectContaining({ apiKey: 'new-key' }),
      ),
    );
  });

  it('turns a service off from its menu', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.service.actions(title=Team)',
      }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'services.service.turnOff' }),
    );
    await waitFor(() =>
      expect(sent('PATCH', 'agents/services/team')).toEqual([
        { enabled: false },
      ]),
    );
  });

  it('keeps the add action in the header while there is no service', async () => {
    renderPage(<ModelsPage />);
    expect(await screen.findByText('services.empty.title')).toBeInTheDocument();
    const adds = screen.getAllByRole('button', { name: 'services.add.open' });
    expect(adds).toHaveLength(1);
    expect(adds[0]!.closest('[data-slot="empty"]')).toBeNull();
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
    await userEvent.click(
      screen.getByRole('button', { name: 'services.service.edit(title=Team)' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByLabelText(/^services\.service\.name/u),
    ).toBeDisabled();
    expect(
      within(dialog).queryByRole('button', { name: 'actions.save' }),
    ).toBeNull();
  });
  const editTeam = async () => {
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.service.edit(title=Team)',
      }),
    );
    return screen.findByRole('dialog');
  };

  it('edits a service of a provider another plugin registers once the server lists it', async () => {
    let listProviders!: (providers: ModelProviderOption[]) => void;
    api.routes['agents/modelProviders'] = () =>
      new Promise<ModelProviderOption[]>((resolve) => {
        listProviders = resolve;
      });
    state.services = [service({ provider: 'acme' as never })];
    renderPage(<ModelsPage />);
    const dialog = await editTeam();
    const testButton = within(dialog).getByRole('button', {
      name: 'services.connection.test',
    });
    expect(testButton).toBeDisabled();
    listProviders([
      ...MODEL_PROVIDERS,
      {
        name: 'acme' as never,
        title: 'Acme',
        defaultBaseUrl: null,
        keyRequired: true,
        kinds: ['chat'],
      },
    ]);
    await waitFor(() => expect(testButton).toBeEnabled());
    const name = within(dialog).getByLabelText(/^services\.service\.name/u);
    await userEvent.type(name, ' 2');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(sent('PATCH', 'agents/services/team')).toHaveLength(1),
    );
  });

  it('drops the fetched models and test results when the connection changes', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    const dialog = await editTeam();
    const models = await within(dialog).findByRole('list', {
      name: 'services.models.title',
    });
    await within(models).findByRole('listitem', { name: 'mock-mini' });
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'services.connection.test' }),
    );
    expect(
      await within(dialog).findByText(
        'services.connection.testOk(model=mock-model)',
      ),
    ).toBeInTheDocument();
    const url = within(dialog).getByLabelText(
      /^services\.connection\.baseUrl/u,
    );
    await userEvent.type(url, '2');
    expect(
      within(dialog).queryByRole('listitem', { name: 'mock-mini' }),
    ).toBeNull();
    expect(
      within(dialog).queryByText(
        'services.connection.testOk(model=mock-model)',
      ),
    ).toBeNull();
    // Fetching again asks over the new connection.
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'services.models.fetch' }),
    );
    await waitFor(() =>
      expect(sent('POST', 'agents/discoverModels').at(-1)).toEqual(
        expect.objectContaining({ baseUrl: 'http://127.0.0.1:9999/v12' }),
      ),
    );
  });

  it('holds back the connection checks while the base URL is not an address', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    const dialog = await editTeam();
    const url = within(dialog).getByLabelText(
      /^services\.connection\.baseUrl/u,
    );
    await userEvent.clear(url);
    await userEvent.type(url, 'not a url');
    expect(url).toHaveAttribute('aria-invalid', 'true');
    expect(
      within(dialog).getByText('services.connection.baseUrlInvalid'),
    ).toBeInTheDocument();
    for (const name of [
      'services.connection.test',
      'services.models.fetch',
      'services.models.test(model=mock-model)',
      'actions.save',
    ])
      expect(within(dialog).getByRole('button', { name })).toBeDisabled();
  });

  it('fetches over the connection typed in this opening, not one typed in an earlier opening', async () => {
    state.services = [service()];
    api.routes['POST agents/discoverModels'] = (request) => {
      const { baseUrl } = request.json as { baseUrl: string | null };
      return {
        ok: true,
        items: [{ id: `from-${(baseUrl ?? '').slice(-3)}`, kind: 'chat' }],
      };
    };
    renderPage(<ModelsPage />);
    let dialog = await editTeam();
    let url = within(dialog).getByLabelText(/^services\.connection\.baseUrl/u);
    await userEvent.type(url, 'a');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'services.models.fetch' }),
    );
    expect(
      await within(dialog).findByRole('listitem', { name: 'from-v1a' }),
    ).toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.cancel' }),
    );
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'unsavedChanges.discard',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    dialog = await editTeam();
    url = within(dialog).getByLabelText(/^services\.connection\.baseUrl/u);
    await userEvent.type(url, 'b');
    // The first change of this opening reads nothing from the earlier opening's list.
    expect(
      within(dialog).queryByRole('listitem', { name: 'from-v1a' }),
    ).toBeNull();
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'services.models.fetch' }),
    );
    expect(
      await within(dialog).findByRole('listitem', { name: 'from-v1b' }),
    ).toBeInTheDocument();
  });

  it('drops a connection test that was still running when the connection changed', async () => {
    state.services = [service()];
    let answer!: (value: unknown) => void;
    api.routes['POST agents/checkConnection'] = () =>
      new Promise((resolve) => {
        answer = resolve;
      });
    renderPage(<ModelsPage />);
    const dialog = await editTeam();
    const testButton = within(dialog).getByRole('button', {
      name: /services\.connection\.test/u,
    });
    await userEvent.click(testButton);
    await userEvent.type(
      within(dialog).getByLabelText(/^services\.connection\.baseUrl/u),
      '2',
    );
    answer({ ok: true, message: null });
    // The new connection can be tested again at once, and the old answer never shows as its result.
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', {
          name: 'services.connection.test',
        }),
      ).toBeEnabled(),
    );
    expect(
      within(dialog).queryByText(/services\.connection\.testOk/u),
    ).toBeNull();
  });

  it('holds back a model’s own test while its vector size is out of range', async () => {
    state.services = [
      service({
        provider: 'openai',
        models: [
          {
            value: 'embed',
            label: 'embed',
            kind: 'embedding',
            dimensions: 256,
          },
        ],
      }),
    ];
    renderPage(<ModelsPage />);
    const dialog = await editTeam();
    const size = within(dialog).getByLabelText(
      'services.models.dimensions(model=embed)',
    );
    const modelTest = within(dialog).getByRole('button', {
      name: 'services.models.test(model=embed)',
    });
    expect(modelTest).toBeEnabled();
    await userEvent.clear(size);
    await userEvent.type(size, '99999');
    expect(modelTest).toBeDisabled();
    await userEvent.clear(size);
    await userEvent.type(size, '512');
    expect(modelTest).toBeEnabled();
  });

  it('drops a model test that was still running when the connection changed', async () => {
    state.services = [service()];
    let answer!: (value: unknown) => void;
    api.routes['POST agents/checkConnection'] = () =>
      new Promise((resolve) => {
        answer = resolve;
      });
    renderPage(<ModelsPage />);
    const dialog = await editTeam();
    await userEvent.click(
      within(dialog).getByRole('button', {
        name: 'services.models.test(model=mock-model)',
      }),
    );
    await userEvent.type(
      within(dialog).getByLabelText(/^services\.connection\.baseUrl/u),
      '2',
    );
    answer({ ok: true, message: null });
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', {
          name: 'services.models.test(model=mock-model)',
        }),
      ).toBeEnabled(),
    );
    expect(within(dialog).queryByText(/services\.models\.testOk/u)).toBeNull();
  });

  it('shows and saves the same vector size after a model’s kind changes and changes back', async () => {
    state.services = [
      service({
        provider: 'openai',
        models: [
          {
            value: 'embed',
            label: 'embed',
            kind: 'embedding',
            dimensions: null,
          },
        ],
      }),
    ];
    renderPage(<ModelsPage />);
    const dialog = await editTeam();
    const size = () =>
      within(dialog).getByLabelText('services.models.dimensions(model=embed)');
    await userEvent.type(size(), '768');
    const kind = within(dialog).getByRole('combobox', {
      name: 'services.models.kind(model=embed)',
    });
    await userEvent.click(kind);
    await userEvent.click(
      await screen.findByRole('option', { name: 'services.models.kinds.chat' }),
    );
    await userEvent.click(kind);
    await userEvent.click(
      await screen.findByRole('option', {
        name: 'services.models.kinds.embedding',
      }),
    );
    // A chat model keeps no vector size: the field shows what is saved, nothing.
    expect(size()).toHaveValue(null);
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(sent('PATCH', 'agents/services/team')[0]).toEqual(
        expect.objectContaining({
          models: [expect.objectContaining({ dimensions: null })],
        }),
      ),
    );
  });

  it('keeps a vector size out of range as typed, says why, and holds back saving', async () => {
    state.services = [
      service({
        provider: 'openai',
        models: [
          {
            value: 'embed',
            label: 'embed',
            kind: 'embedding',
            dimensions: 256,
          },
        ],
      }),
    ];
    renderPage(<ModelsPage />);
    const dialog = await editTeam();
    const size = within(dialog).getByLabelText(
      'services.models.dimensions(model=embed)',
    );
    await userEvent.clear(size);
    await userEvent.type(size, '9000');
    expect(size).toHaveValue(9000);
    expect(size).toHaveAttribute('aria-invalid', 'true');
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'services.models.dimensionsInvalid',
    );
    expect(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    ).toBeDisabled();
    await userEvent.clear(size);
    await userEvent.type(size, '1024');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
    await waitFor(() =>
      expect(sent('PATCH', 'agents/services/team')[0]).toEqual(
        expect.objectContaining({
          models: [expect.objectContaining({ dimensions: 1024 })],
        }),
      ),
    );
  });

  it('marks what a new service must have, and tells a failed save above the fields, which keep their input', async () => {
    api.routes['POST agents/services'] = () => {
      throw new Error('Down');
    };
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', { name: 'services.add.open' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    const provider = dialog.getByRole('combobox', {
      name: /services\.add\.provider/u,
    });
    const url = dialog.getByLabelText(/services\.connection\.baseUrl/u);
    expect(provider).toHaveAttribute('aria-required', 'true');
    expect(url).not.toHaveAttribute('aria-required');
    await userEvent.click(provider);
    await userEvent.click(
      await screen.findByRole('option', { name: 'OpenAI-compatible' }),
    );
    // This provider has no address of its own, so one has to be given.
    expect(url).toHaveAttribute('aria-required', 'true');
    expect(
      [
        'services.add.provider',
        'services.service.name',
        'services.connection.baseUrl',
      ].map((label) => dialog.getByText(label).textContent),
    ).toEqual([
      'services.add.provider*',
      'services.service.name*',
      'services.connection.baseUrl*',
    ]);
    const save = dialog.getByRole('button', { name: 'actions.save' });
    expect(save).toBeDisabled();
    await userEvent.type(url, 'http://127.0.0.1:9998/v1');
    await userEvent.click(save);
    const alert = await dialog.findByRole('alert');
    expect(alert).toHaveTextContent('common.requestFailed');
    expect(
      alert.compareDocumentPosition(provider) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(url).toHaveValue('http://127.0.0.1:9998/v1');
  });

  it('asks before closing a service with unsaved changes', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    const dialog = await editTeam();
    await userEvent.type(
      within(dialog).getByLabelText(/^services\.service\.name/u),
      ' EU',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.cancel' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'unsavedChanges.discard' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('searches, filters and pages the services in the browser', async () => {
    state.services = Array.from({ length: 23 }, (_, index) =>
      service({
        name: `svc-${index}`,
        title: `Service ${String(index).padStart(2, '0')}`,
        enabled: index !== 3,
      }),
    );
    renderPage(<ModelsPage />);
    const table = await servicesList();
    expect(within(table).getAllByRole('row')).toHaveLength(21);
    expect(screen.getByText('pagination.total(count=23)')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'pagination.next' }),
    );
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    await userEvent.type(screen.getByTestId('services-search'), 'Service 1');
    expect(within(table).getAllByRole('row').slice(1)).toHaveLength(10);
    await userEvent.clear(screen.getByTestId('services-search'));
    await userEvent.click(screen.getByTestId('services-status-filter'));
    await userEvent.click(
      await screen.findByRole('option', { name: 'services.status.off' }),
    );
    const rows = within(await servicesList())
      .getAllByRole('row')
      .slice(1);
    expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual([
      'Service 03',
    ]);
    await userEvent.type(screen.getByTestId('services-search'), 'nothing');
    expect(await screen.findByText('services.noMatch')).toBeInTheDocument();
    expect(screen.queryByText('services.empty.title')).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'list.clearFilters' }),
    );
    expect(within(await servicesList()).getAllByRole('row')).toHaveLength(21);
  });

  it('keeps a failed first load apart from having no service, and offers to add one only once the list is known', async () => {
    let fail = true;
    state.services = [];
    api.routes['agents/services'] = () => {
      if (fail) throw new FakeApiError(503);
      return state.services;
    };
    renderPage(<ModelsPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'services.loadFailed',
    );
    expect(screen.queryByText('services.empty.title')).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'services.add.open' }),
    ).toBeNull();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'list.retry' }));
    expect(await screen.findByText('services.empty.title')).toBeVisible();
    expect(screen.queryByTestId('services-search')).toBeNull();
    expect(
      screen.getAllByRole('button', { name: 'services.add.open' }),
    ).toHaveLength(1);
  });

  it('keeps the delete question open until the service is deleted', async () => {
    state.services = [service()];
    let finish!: () => void;
    api.routes['DELETE agents/services/team'] = () =>
      new Promise<undefined>((resolve) => {
        finish = () => resolve(undefined);
      });
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.service.actions(title=Team)',
      }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'services.service.delete' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'services.service.delete' }),
    );
    expect(
      within(confirm).getByRole('button', { name: 'actions.cancel' }),
    ).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    state.services = [];
    finish();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  });
});

describe('Agent management › Models › Chat Agents for newly checked models', () => {
  const AGENTS = [...ALL, 'agents.agents/read', 'agents.agents/manage'];
  // Models whose agent the server cannot add when the service is saved.
  let failing: Set<string>;

  /** The agents list answers `agents` (or what `list` returns); saving reports Chat Agents as the server does. */
  function serveAgents(
    agents: readonly AgentView[],
    permissions: readonly string[] = AGENTS,
    list: () => unknown = () => agents,
  ): void {
    serve(permissions);
    failing = new Set();
    api.routes['settings/agents'] = list;
    api.routes['PATCH agents/services/team'] = (request) => {
      const body = request.json as {
        models: { value: string; kind: string }[];
        addChatAgents?: boolean;
      };
      const before = new Set(state.services[0]!.models.map((m) => m.value));
      const fresh = body.models
        .filter((m) => m.kind === 'chat' && !before.has(m.value))
        .map((m) => m.value);
      return {
        ...state.services[0],
        models: body.models,
        ...(body.addChatAgents
          ? {
              chatAgents: {
                status: 'done',
                added: fresh.filter((m) => !failing.has(m)),
                existing: [],
                failed: fresh
                  .filter((m) => failing.has(m))
                  .map((model) => ({
                    model,
                    reason: 'UNEXPECTED',
                    message: 'The agent could not be added. Try again.',
                  })),
              },
            }
          : {}),
      };
    };
  }
  const chatAgent = (model: string, status: AgentView['status'] = 'enabled') =>
    agent(model, {
      source: 'service',
      status,
      chat: { modelService: 'team', model, effort: null, webSearch: true },
    });
  const option = (dialog: HTMLElement) =>
    within(dialog).queryByRole('checkbox', {
      name: /^services\.agents\.option/,
    });

  async function openTeam(): Promise<HTMLElement> {
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.service.edit(title=Team)',
      }),
    );
    return screen.findByRole('dialog');
  }
  async function check(dialog: HTMLElement, id: string): Promise<void> {
    await userEvent.type(
      within(dialog).getByLabelText('services.models.addPlaceholder'),
      `${id}{Enter}`,
    );
  }
  const save = (dialog: HTMLElement) =>
    userEvent.click(
      within(dialog).getByRole('button', { name: 'actions.save' }),
    );
  const saved = () => sent('PATCH', 'agents/services/team');

  beforeEach(() => {
    state.services = [service()];
  });

  it('asks the save to add one for each newly checked chat model without an agent, embedding models aside, and says so', async () => {
    serveAgents([chatAgent('mock-model')]);
    const dialog = await openTeam();
    // The model the service already offers has its agent and is not counted.
    expect(
      await within(dialog).findByText('services.agents.has'),
    ).toBeInTheDocument();
    expect(option(dialog)).toBeNull();
    await check(dialog, 'fresh-a');
    await check(dialog, 'fresh-b');
    await check(dialog, 'text-embed-1');
    expect(option(dialog)).toBeChecked();
    expect(
      within(dialog).getByText('services.agents.option(count=2)'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('fresh-a, fresh-b')).toBeInTheDocument();
    await save(dialog);
    await waitFor(() =>
      expect(saved()).toEqual([
        expect.objectContaining({ addChatAgents: true }),
      ]),
    );
    // The server adds them with the service: the page sends nothing more.
    expect(sent('POST', 'agents/chatAgents')).toEqual([]);
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        type: 'success',
        title: 'services.agents.saved(title=Team,count=2)',
      }),
    );
  });

  it('asks for none once the option is unchecked', async () => {
    serveAgents([]);
    const dialog = await openTeam();
    await check(dialog, 'fresh-a');
    await userEvent.click(option(dialog)!);
    await save(dialog);
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        title: 'services.service.saved(title=Team)',
      }),
    );
    expect(saved()[0]).not.toHaveProperty('addChatAgents');
  });

  it('offers none for a service saved off', async () => {
    serveAgents([]);
    const dialog = await openTeam();
    await check(dialog, 'fresh-a');
    expect(option(dialog)).not.toBeNull();
    await userEvent.click(
      within(dialog).getByRole('switch', { name: 'services.service.enabled' }),
    );
    expect(option(dialog)).toBeNull();
  });

  it('offers none to who manages model services but not agents', async () => {
    serveAgents([], [...ALL, 'agents.agents/read']);
    const dialog = await openTeam();
    await check(dialog, 'fresh-a');
    expect(option(dialog)).toBeNull();
  });

  it('counts no model whose agent is disabled', async () => {
    // The agent outlived its model being unchecked; checking the model again does not count it.
    serveAgents([chatAgent('mock-model'), chatAgent('old', 'disabled')]);
    const dialog = await openTeam();
    await check(dialog, 'old');
    expect(
      await within(dialog).findByText('services.agents.hasOff'),
    ).toBeInTheDocument();
    expect(option(dialog)).toBeNull();
    await save(dialog);
    await waitFor(() => expect(saved()).toHaveLength(1));
    expect(saved()[0]).not.toHaveProperty('addChatAgents');
  });

  it('still asks while the agents are loading', async () => {
    // Saved before a slow agents list answers: the newly checked model is offered and the save asks for it.
    let answer: (agents: AgentView[]) => void = () => undefined;
    serveAgents(
      [],
      AGENTS,
      () => new Promise<AgentView[]>((resolve) => (answer = resolve)),
    );
    const dialog = await openTeam();
    await check(dialog, 'fresh-a');
    expect(option(dialog)).toBeChecked();
    expect(
      within(dialog).getByText('services.agents.checking'),
    ).toBeInTheDocument();
    await save(dialog);
    await waitFor(() =>
      expect(saved()).toEqual([
        expect.objectContaining({ addChatAgents: true }),
      ]),
    );
    answer([]);
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        title: 'services.agents.saved(title=Team,count=1)',
      }),
    );
  });

  it('says when the agents could not be read, and still asks', async () => {
    serveAgents([], AGENTS, () => {
      throw new FakeApiError(500);
    });
    const dialog = await openTeam();
    await check(dialog, 'fresh-a');
    expect(
      await within(dialog).findByText('services.agents.checkFailed'),
    ).toBeInTheDocument();
    expect(option(dialog)).toBeChecked();
    await save(dialog);
    await waitFor(() =>
      expect(saved()).toEqual([
        expect.objectContaining({ addChatAgents: true }),
      ]),
    );
  });

  it('keeps the service saved when an agent cannot be added, and a retry counts one written before its answer was lost', async () => {
    serveAgents([]);
    const dialog = await openTeam();
    await check(dialog, 'fresh-a');
    await check(dialog, 'fresh-b');
    failing.add('fresh-b');
    await save(dialog);
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        type: 'warning',
        duration: 0,
        title: 'services.agents.saved(title=Team,count=1)',
      }),
    );
    const failed = () =>
      toasts.at(-1) as unknown as {
        description: React.ReactElement;
        action: { label: string; onClick: () => void };
      };
    renderPage(<>{failed().description}</>);
    expect(
      screen.getByText(
        'services.agents.failedModel(model=fresh-b,reason=common.requestFailed)',
      ),
    ).toBeInTheDocument();
    expect(failed().action.label).toBe('services.agents.retry');

    // The retry's request fails on the way back: it stays to retry.
    api.routes['POST agents/chatAgents'] = () => {
      throw new FakeApiError(503);
    };
    failed().action.onClick();
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        type: 'warning',
        title: 'services.agents.failed(count=1)',
      }),
    );
    // It had been written: the server refuses a second one, and the retry counts it as added.
    api.routes['POST agents/chatAgents'] = () => {
      throw new FakeApiError(400, 'INVALID_REQUEST', {
        error: { metadata: { reason: 'AGENT_EXISTS' } },
      });
    };
    failed().action.onClick();
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        type: 'success',
        title: 'services.agents.added(count=1)',
      }),
    );
    expect(
      sent('POST', 'agents/chatAgents').map(
        (body) => (body as { agents: { model: string }[] }).agents[0]!.model,
      ),
    ).toEqual(['fresh-b', 'fresh-b']);
  });
});
