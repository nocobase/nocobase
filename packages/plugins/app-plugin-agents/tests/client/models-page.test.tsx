/**
 * The Models page, read-only (`docs/agents-config.md`): the model services in a table, a service per row, several of
 * one provider, each marked with where it is defined. Clicking one opens it read-only; who manages services tests it
 * there, fetches the provider's models, ticks the ones to offer and copies the service as configuration. Nothing adds,
 * changes, turns off or deletes a service. The prices are the Usage page's.
 */
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ModelServiceView } from '../../shared/models.js';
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

const writeText = vi.fn(async (_text: string) => undefined);

const servicesList = () =>
  screen.findByRole('table', { name: 'services.list' });

describe('Agent management › Models', () => {
  beforeEach(() => {
    state.services = [];
    serve();
    writeText.mockClear();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('lists every service, several of one provider, with its provider type, host and status', async () => {
    state.services = [
      service({ source: 'config' }),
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
    expect(rows[2]).toHaveTextContent('agents.config.fromConfig');
    expect(rows[1]).toHaveTextContent('agents.config.fromDatabase');
  });

  it('opens a service read-only: tests it and each model, and copies the models ticked as configuration', async () => {
    state.services = [service({ source: 'config' })];
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.readOnly.view(title=Team)',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByTestId('service-read-only')).toHaveTextContent(
      'services.readOnly.config',
    );
    expect(
      within(dialog).getByLabelText('services.service.name'),
    ).toBeDisabled();
    expect(
      within(dialog).getByLabelText('services.connection.baseUrl'),
    ).toBeDisabled();
    expect(
      within(dialog).getByLabelText('services.connection.apiKey'),
    ).toHaveValue('agents.source.keySet');
    expect(
      within(dialog).queryByRole('button', { name: 'actions.save' }),
    ).toBeNull();
    // The provider's models are fetched with the service's own key.
    await waitFor(() =>
      expect(sent('POST', 'agents/discoverModels')).toEqual([
        {
          service: 'team',
          provider: 'openai-compatible',
          baseUrl: 'http://127.0.0.1:9999/v1',
        },
      ]),
    );
    const mini = await within(dialog).findByRole('listitem', {
      name: 'mock-mini',
    });
    // Not offered yet, its kind is already a choice, and it is tested as that kind.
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
    // Ticking it changes nothing on the server: it goes into the snippet.
    await userEvent.click(within(mini).getByRole('checkbox'));
    await userEvent.click(within(dialog).getByTestId('service-copy-config'));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]![0]).toBe(
      [
        'team:',
        '  provider: "openai-compatible"',
        '  title: "Team"',
        '  baseUrl: "http://127.0.0.1:9999/v1"',
        '  apiKeyEnv: TEAM_API_KEY',
        '  models:',
        '    - { value: "mock-model" }',
        '    - { value: "mock-mini", kind: embedding }',
        '',
      ].join('\n'),
    );
    expect(
      callsTo('PATCH', 'agents/services/team').concat(
        callsTo('POST', 'agents/services'),
      ),
    ).toEqual([]);
  });

  it('notes an OpenCode base URL, whose session header is sent automatically', async () => {
    state.services = [service({ baseUrl: 'https://opencode.ai/zen/go/v1' })];
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.readOnly.view(title=Team)',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('services.connection.openCodeHint'),
    ).toBeInTheDocument();
    expect(within(dialog).queryAllByTestId('ag-service-header')).toEqual([]);
  });

  it('says an earlier version’s service is only read until it is exported', async () => {
    state.services = [service()];
    renderPage(<ModelsPage />);
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'services.readOnly.view(title=Team)',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByTestId('service-read-only')).toHaveTextContent(
      'services.readOnly.legacy',
    );
  });

  it('says where services are defined, with no way to add, change or delete one', async () => {
    renderPage(<ModelsPage />);
    expect(await screen.findByText('services.empty.title')).toBeInTheDocument();
    expect(screen.getByText('services.readOnly.empty')).toBeInTheDocument();
    expect(screen.getByTestId('services-read-only')).toHaveTextContent(
      'services.readOnly.page',
    );
    expect(screen.queryByRole('button', { name: 'services.add.open' })).toBe(
      null,
    );
  });

  it('shows a reader the service without tests or fetching', async () => {
    state.services = [service()];
    serve(['agents.services/read']);
    renderPage(<ModelsPage />);
    await servicesList();
    expect(screen.queryByRole('button', { name: /actions/u })).toBeNull();
    await userEvent.click(
      screen.getByRole('button', {
        name: 'services.readOnly.view(title=Team)',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).queryByRole('button', {
        name: 'services.connection.test',
      }),
    ).toBeNull();
    expect(
      within(dialog).queryByRole('button', { name: 'services.models.fetch' }),
    ).toBeNull();
    expect(sent('POST', 'agents/discoverModels')).toEqual([]);
    expect(within(dialog).getByRole('checkbox')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});
