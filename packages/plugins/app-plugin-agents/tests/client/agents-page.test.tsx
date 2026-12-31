/**
 * The Agent page: agents filtered by state (enabled by default, disabled shown alongside once toggled on), an
 * enabled or disabled one edited (`detail/agent-detail.tsx`), only readable for who does not manage agents; Chat Agents
 * and Coding Agents added by checking models in one drawer (`add-agent.tsx`).
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { vi } from 'vitest';

import { agentsKeys } from '../../client/api/keys.js';

import type { RunnerSummary } from '../../shared/runners.js';
import type {
  AgentView,
  AvailableModel,
  AvailableModelGroup,
} from '../../shared/agents.js';
import {
  api,
  callsTo,
  clientMocks,
  FakeApiError,
  granted,
  resetApi,
  toasts,
} from './fake-client.js';
import { agent, runner } from './fixtures.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);
// The role editor's System settings rows the Agent's editor arranges its settings by; none unless a test sets them.
const settingsMenu = vi.hoisted(() => ({
  slots: undefined as
    | readonly {
        readonly id: string;
        readonly label: string;
        readonly parentPath?: readonly string[];
        readonly resources: readonly string[];
      }[]
    | undefined,
  /** The settings resources the editor last asked to place. */
  resources: undefined as
    | readonly {
        readonly id: string;
        readonly actions: readonly string[];
        readonly pages?: readonly string[];
      }[]
    | undefined,
}));
vi.mock(
  '@nocobase/app-plugin-authorization/client/settings',
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import('@nocobase/app-plugin-authorization/client/settings')
      >();
    return {
      ...actual,
      loadSettingsMenuSlots: async () => ({
        ...(await actual.loadSettingsMenuSlots()),
        useSettingsMenuSlots: (resources: typeof settingsMenu.resources) => {
          settingsMenu.resources = resources;
          return settingsMenu.slots;
        },
      }),
    };
  },
);

const { NavigationGuardProvider, PageBreadcrumbProvider } =
  await import('@nocobase/app-client');
const { AgentsPage } = await import('../../client/pages/agents/index.js');
const { AgentDetailPage } =
  await import('../../client/pages/agents/detail/index.js');
const { useNotify } = await import('../../client/hooks/use-notify.js');

function renderPage(
  element: React.ReactElement,
  client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
) {
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/agents']}>
        <NavigationGuardProvider>
          <PageBreadcrumbProvider>
            <Link to='/agents' data-testid='breadcrumb-agents'>
              Agents
            </Link>
            <Routes>
              <Route path='/agents' element={element}>
                <Route path=':agentId' element={<AgentDetailPage />} />
              </Route>
            </Routes>
          </PageBreadcrumbProvider>
        </NavigationGuardProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

let agents: AgentView[] = [];
let availableGroups: AvailableModelGroup[] = [];
let availableRows: Record<string, AvailableModel[]> = {};

describe('the Agent page', () => {
  it('错误提示保留真实 API 请求 ID，本地错误不带请求 ID', async () => {
    const { ApiClientError } = await vi.importActual<
      typeof import('@nocobase/app-client')
    >('@nocobase/app-client');
    const { result } = renderHook(() => useNotify());
    result.current.error(
      new ApiClientError('Request failed', {
        status: 500,
        method: 'POST',
        url: '/api/agents/runnerAgents',
        requestId: 'request-fixture',
      }),
    );
    expect(toasts.at(-1)).toMatchObject({
      type: 'error',
      requestId: 'request-fixture',
    });
    result.current.error(new Error('Local failure'));
    expect(toasts.at(-1)).toMatchObject({ type: 'error' });
    expect(toasts.at(-1)).not.toHaveProperty('requestId');
  });
  beforeEach(() => {
    settingsMenu.slots = undefined;
    settingsMenu.resources = undefined;
    agents = [
      agent('sonnet', {
        name: 'Claude · Sonnet 5',
        description: 'Small changes',
        effort: 'medium',
      }),
      agent('kimi', {
        name: 'OpenCode · Kimi K2',
        tool: 'opencode',
        model: 'moonshotai/kimi-k2',
        description: 'Pages and styles',
        reported: false,
        unusable: 'unreported',
        runners: { team: 0, personal: 0, mine: 0, names: [] },
      }),
      agent('old', { name: 'Old Codex', status: 'disabled', reported: false }),
    ];
    availableGroups = [
      {
        tool: 'claude',
        modelCount: 1,
        runnerCount: 1,
        status: 'available',
        recommendedCount: 0,
      },
    ];
    availableRows = {
      claude: [
        {
          tool: 'claude',
          model: 'claude-opus-5-5',
          agentId: null,
          status: null,
          recommended: false,
          suggestion: {
            en: 'Designs, architecture, hard investigations and reviews of important changes.',
            zh: '方案、架构、疑难排查、重要改动的评审。',
          },
          availability: 'available',
          runners: { ready: 1, total: 1, names: ['runner-1'] },
        },
      ],
    };
    resetApi({
      'settings/agents': () => agents,
      'settings/agents/sonnet': () =>
        agents.find((item) => item.id === 'sonnet'),
      'settings/agents/kimi': () => agents.find((item) => item.id === 'kimi'),
      'settings/agents/old': () => agents.find((item) => item.id === 'old'),
      'settings/agents/flash': () => agents.find((item) => item.id === 'flash'),
      'agents/availableModels': (request) => {
        const tool = request.query.tool as string | undefined;
        const status = request.query.status;
        const q = String(request.query.q ?? '').toLowerCase();
        const matchingRows = (tool: string): AvailableModel[] =>
          (availableRows[tool] ?? []).filter(
            (row) =>
              (!status || row.availability === status) &&
              (!q ||
                tool.includes(q) ||
                row.model.toLowerCase().includes(q) ||
                row.displayModel?.toLowerCase().includes(q)),
          );
        if (!tool) {
          const data = availableGroups
            .map((group) => ({
              ...group,
              modelCount: matchingRows(group.tool).length,
            }))
            .filter(
              (group) =>
                group.modelCount > 0 ||
                ((!status || group.status === status) &&
                  (!q || group.tool.includes(q))),
            );
          return {
            data,
            meta: { total: data.length, page: 1, pageSize: 18 },
          };
        }
        const rows = matchingRows(tool);
        const page = Number(request.query.page ?? 1);
        const pageSize = Number(request.query.pageSize ?? 50);
        return {
          data: rows.slice((page - 1) * pageSize, page * pageSize),
          meta: { total: rows.length, page, pageSize },
        };
      },
      'PATCH agents/sonnet': (request) => ({
        ...agents[0],
        ...(request.json as object),
      }),
      'POST agents/runnerAgents': (request) => {
        const body = request.json as {
          tool: string;
          model: string;
          description: string;
        };
        return {
          id: `${body.tool}-${body.model}`,
          name: `Created · ${body.model}`,
          status: 'enabled',
          description: body.description,
        };
      },
    });
    granted.add('agents.agents/manage');
  });

  async function openMenu(id: string) {
    await userEvent.click(await screen.findByTestId(`agent-actions-${id}`));
    return screen.findByRole('menu');
  }

  async function editAgent(id: string) {
    const menu = await openMenu(id);
    await userEvent.click(
      within(menu).getByRole('menuitem', { name: 'actions.edit' }),
    );
  }

  it('lists the enabled agents, and the disabled ones under Disabled', async () => {
    renderPage(<AgentsPage />);
    const rows = await screen.findAllByTestId(/^agent-(sonnet|kimi|old)$/u);
    expect(rows.map((row) => row.dataset.state)).toEqual([
      'enabled',
      'unreported',
    ]);
    expect(screen.queryByTestId('agent-old')).not.toBeInTheDocument();
    // Each row says its kind and where it answers from; who may chat is in its settings, not a column.
    expect(screen.getByTestId('agent-sonnet')).toHaveAttribute(
      'data-kind',
      'coding',
    );
    expect(
      within(screen.getByTestId('agent-sonnet')).getByTestId('agent-source'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('agent-chat-roles-cell')).toBeNull();
    // The team default Agent sits above the list, one row high.
    expect(screen.getByTestId('agents-team-default')).toBeInTheDocument();
    // What an agent is good at is edited in its settings only: the list has no column for it.
    expect(
      screen.queryByRole('columnheader', { name: 'agents.columns.goodAt' }),
    ).toBeNull();
    expect(screen.getByTestId('agent-sonnet')).not.toHaveTextContent(
      'Small changes',
    );
    fireEvent.click(screen.getByTestId('agents-filter-disabled'));
    await waitFor(() =>
      expect(screen.getByTestId('agent-old')).toBeInTheDocument(),
    );
    expect(screen.queryByTestId('agent-sonnet')).not.toBeInTheDocument();
    expect(screen.getByTestId('agent-old')).toHaveAttribute(
      'data-state',
      'disabled',
    );
  });

  it('edits an enabled agent', async () => {
    renderPage(<AgentsPage />);
    await editAgent('sonnet');
    const dialog = await screen.findByTestId('agent-detail-page');
    fireEvent.change(within(dialog).getByTestId('agent-good-at'), {
      target: { value: 'Updated description' },
    });
    fireEvent.click(within(dialog).getByTestId('agent-detail-save'));
    await waitFor(() =>
      expect(
        callsTo('PATCH', 'agents/sonnet').map((call) => call.json),
      ).toEqual([
        expect.objectContaining({ description: 'Updated description' }),
      ]),
    );
  });

  it('shows every agent’s whole model id below its name and in its dialog, a Claude catalog model included', async () => {
    renderPage(<AgentsPage />);
    const row = await screen.findByTestId('agent-kimi');
    expect(within(row).getByTestId('agent-model').textContent).toBe(
      'moonshotai/kimi-k2',
    );
    expect(
      within(await screen.findByTestId('agent-sonnet')).getByTestId(
        'agent-model',
      ).textContent,
    ).toBe('claude-sonnet-5');
    await editAgent('kimi');
    const dialog = await screen.findByTestId('agent-detail-page');
    expect(within(dialog).getByTestId('agent-detail-model').textContent).toBe(
      'moonshotai/kimi-k2',
    );
  });

  it('shows the whole id of a model the catalog does not know, whatever the agent is called', async () => {
    agents = agents.map((item) =>
      item.id === 'kimi' ? { ...item, name: 'OpenCode · Kimi K2' } : item,
    );
    renderPage(<AgentsPage />);
    const row = await screen.findByTestId('agent-kimi');
    expect(row).toHaveTextContent('OpenCode · Kimi K2');
    expect(within(row).getByTestId('agent-model').textContent).toBe(
      'moonshotai/kimi-k2',
    );
  });

  it('shows a Claude agent’s whole model id when editing it', async () => {
    renderPage(<AgentsPage />);
    await editAgent('sonnet');
    const dialog = await screen.findByTestId('agent-detail-page');
    expect(within(dialog).getByTestId('agent-detail-model').textContent).toBe(
      'claude-sonnet-5',
    );
  });

  it('shows each agent by its saved name with its whole model id below', async () => {
    const qwen = (id: string, name: string, model: string) => ({
      ...agents[1]!,
      id,
      name,
      model,
      modelEntries: [{ tool: 'opencode' as const, model, effort: null }],
    });
    agents = [
      ...agents,
      qwen('lan', 'OpenCode · Qwen3.8 Flash', 'example-provider/qwen3.8-flash'),
      qwen(
        'console',
        'OpenCode · Qwen3.8 Flash (opencode)',
        'opencode/qwen3.8-flash',
      ),
    ];
    renderPage(<AgentsPage />);
    const lan = await screen.findByTestId('agent-lan');
    expect(lan).toHaveTextContent('OpenCode · Qwen3.8 Flash');
    expect(lan).not.toHaveTextContent('Flash (');
    expect(within(lan).getByTestId('agent-model').textContent).toBe(
      'example-provider/qwen3.8-flash',
    );
    expect(screen.getByTestId('agent-console')).toHaveTextContent(
      'OpenCode · Qwen3.8 Flash (opencode)',
    );
  });

  it('reopens the saved description and revision before the list refresh completes', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const page = renderPage(<AgentsPage />, client);
    try {
      await editAgent('sonnet');
      const saved = {
        ...agents[0]!,
        description: 'Saved immediately',
        revision: 2,
      };
      api.routes['PATCH agents/sonnet'] = () => saved;
      let finishRefresh!: (value: AgentView[]) => void;
      api.routes['settings/agents'] = () =>
        new Promise<AgentView[]>((resolve) => {
          finishRefresh = resolve;
        });
      fireEvent.change(screen.getByTestId('agent-good-at'), {
        target: { value: saved.description },
      });
      fireEvent.click(screen.getByTestId('agent-detail-save'));
      await waitFor(() =>
        expect(
          screen.queryByTestId('agent-detail-save-bar'),
        ).not.toBeInTheDocument(),
      );
      expect(client.isFetching({ queryKey: agentsKeys.agents })).toBe(1);
      expect(screen.getByTestId('agent-good-at')).toHaveValue(
        saved.description,
      );
      expect(
        client.getQueryData<AgentView[]>(agentsKeys.agents)?.[0],
      ).toMatchObject({
        description: saved.description,
        revision: 2,
        runners: agents[0]!.runners,
      });
      fireEvent.change(screen.getByTestId('agent-good-at'), {
        target: { value: 'Unsaved next draft' },
      });
      await act(async () => {
        finishRefresh([saved, ...agents.slice(1)]);
      });
      expect(screen.getByTestId('agent-good-at')).toHaveValue(
        'Unsaved next draft',
      );
      fireEvent.click(screen.getByTestId('agent-detail-save'));
      await waitFor(() =>
        expect(callsTo('PATCH', 'agents/sonnet')[1]?.json).toMatchObject({
          description: 'Unsaved next draft',
          expectedRevision: 2,
        }),
      );
    } finally {
      page.unmount();
      client.clear();
    }
  });

  it('cancels a stale list read before caching the save without resetting an open draft', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const page = renderPage(<AgentsPage />, client);
    try {
      await editAgent('sonnet');
      const draft = 'Draft kept across background changes';
      fireEvent.change(screen.getByTestId('agent-good-at'), {
        target: { value: draft },
      });
      await act(async () => {
        client.setQueryData(agentsKeys.agents, [
          { ...agents[0]!, description: 'Background update' },
        ]);
      });
      expect(screen.getByTestId('agent-good-at')).toHaveValue(draft);
      const stale = agents;
      let finishStale!: (value: AgentView[]) => void;
      api.routes['settings/agents'] = () =>
        new Promise<AgentView[]>((resolve) => {
          finishStale = resolve;
        });
      void client.invalidateQueries({ queryKey: agentsKeys.agents });
      await waitFor(() =>
        expect(callsTo('GET', 'settings/agents')).toHaveLength(2),
      );
      const resolveStale = finishStale;
      const saved = { ...agents[0]!, description: draft, revision: 2 };
      api.routes['PATCH agents/sonnet'] = () => saved;
      fireEvent.click(screen.getByTestId('agent-detail-save'));
      await waitFor(() =>
        expect(
          screen.queryByTestId('agent-detail-save-bar'),
        ).not.toBeInTheDocument(),
      );
      await act(async () => {
        resolveStale(stale);
      });
      expect(screen.getByTestId('agent-good-at')).toHaveValue(draft);
      await act(async () => {
        finishStale([saved]);
      });
    } finally {
      page.unmount();
      client.clear();
    }
  });

  it('marks an enabled historical agent with no fitting runtime as currently unavailable', async () => {
    agents[0] = {
      ...agents[0]!,
      unusable: 'noRunner',
      runners: { team: 0, personal: 0, mine: 0, names: [] },
    };
    renderPage(<AgentsPage />);
    const row = await screen.findByTestId('agent-sonnet');
    expect(within(row).getByText('agents.state.enabled')).toBeInTheDocument();
    expect(within(row).getByText('agents.unavailableNow')).toBeVisible();
    // Why, in the tooltip, not a native title: keyboard focus shows it, as a tap does on a phone.
    const tag = within(row).getByTestId('agent-unavailable-sonnet');
    expect(row.querySelector('[title="agents.where.noneOnline"]')).toBeNull();
    await userEvent.tab();
    while (document.activeElement !== tag) await userEvent.tab();
    expect(
      await screen.findByTestId('agent-unavailable-reason'),
    ).toHaveTextContent('agents.enable.noRunnerNow');
  });

  it('says in the Source column and the tooltip why a Chat Agent cannot answer', async () => {
    agents[0] = {
      ...agents[0]!,
      source: 'service',
      tool: null,
      chat: {
        modelService: 'acme',
        model: 'fast',
        effort: null,
        webSearch: true,
      },
      serviceTitle: 'Acme AI',
      serviceProblem: 'off',
      unusable: 'serviceUnavailable',
    };
    renderPage(<AgentsPage />);
    const row = await screen.findByTestId('agent-sonnet');
    expect(within(row).getByTestId('agent-source')).toHaveTextContent(
      'agents.source.serviceOff(service=Acme AI)',
    );
    await userEvent.click(within(row).getByTestId('agent-unavailable-sonnet'));
    expect(
      await screen.findByTestId('agent-unavailable-reason'),
    ).toHaveTextContent('agents.unusable.serviceOff(service=Acme AI)');
  });

  it('tells no agent, no match, only disabled agents and a failed first load apart', async () => {
    const saved = agents;
    let fail = true;
    const list = api.routes['settings/agents'];
    api.routes['settings/agents'] = (request) => {
      if (fail) throw new FakeApiError(503);
      return list!(request);
    };
    agents = [];
    renderPage(<AgentsPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'agents.loadFailed',
    );
    expect(screen.queryByText('agents.emptyTitle')).toBeNull();
    expect(screen.queryByTestId('agents-available-open')).toBeNull();
    expect(screen.queryByTestId('agents-search')).toBeNull();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'list.retry' }));
    expect(await screen.findByText('agents.emptyTitle')).toBeVisible();
    expect(screen.queryByTestId('agents-search')).toBeNull();
    expect(screen.getAllByTestId('agents-available-open')).toHaveLength(1);

    cleanup();
    agents = saved.map((each) => ({ ...each, status: 'enabled' }));
    renderPage(<AgentsPage />);
    await userEvent.type(await screen.findByTestId('agents-search'), 'zzz');
    expect(screen.getByText('agents.noMatch')).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', { name: 'list.clearFilters' }),
    );
    expect(screen.getByTestId(`agent-${saved[0]!.id}`)).toBeVisible();

    cleanup();
    agents = saved.map((each) => ({ ...each, status: 'disabled' }));
    renderPage(<AgentsPage />);
    expect(await screen.findByText('agents.noneEnabled')).toBeVisible();
    expect(screen.queryByText('agents.emptyTitle')).toBeNull();
    expect(screen.getByTestId('agents-filter-disabled')).toBeVisible();
  });

  it('offers no change to who does not manage agents', async () => {
    granted.delete('agents.agents/manage');
    agents = agents.map((each) => ({ ...each, canEdit: false }));
    renderPage(<AgentsPage />);
    await screen.findByTestId('agent-view-sonnet');
    expect(
      screen.queryByTestId('agent-actions-sonnet'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('agents-available-open'),
    ).not.toBeInTheDocument();
  });

  it('shows a reader an agent’s settings on one page without a way to change them', async () => {
    agents = agents.map((each) => ({ ...each, canEdit: false }));
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agent-view-sonnet'));
    const sheet = await screen.findByTestId('agent-detail-page');
    expect(
      await within(sheet).findByTestId('agent-summary'),
    ).toBeInTheDocument();
    expect(within(sheet).queryByTestId('agent-detail-save')).toBeNull();
    // Settings only: no business actions, skills or runs pages.
    expect(within(sheet).queryByTestId('agent-tab-actions')).toBeNull();
    expect(within(sheet).queryByTestId('agent-tab-runs')).toBeNull();
    expect(within(sheet).getByTestId('agent-good-at')).toBeDisabled();
    expect(within(sheet).getByTestId('agent-name')).toBeDisabled();
  });

  const chatAgent = (id: string, overrides: Partial<AgentView> = {}) =>
    agent(id, {
      name: `DeepSeek · ${id}`,
      source: 'service',
      tool: null,
      model: id,
      modelEntries: [],
      chat: {
        modelService: 'deepseek',
        model: id,
        effort: 'low',
        webSearch: true,
      },
      effort: 'low',
      efforts: ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'],
      runners: { team: 0, personal: 0, mine: 0, names: [] },
      serviceTitle: 'DeepSeek',
      canDelete: true,
      ...overrides,
    });
  const deepseek = {
    name: 'deepseek',
    title: 'DeepSeek',
    provider: 'deepseek',
    baseUrl: null,
    apiKeySet: true,
    enabled: true,
    models: [
      { value: 'flash', label: 'flash', kind: 'chat', dimensions: null },
      { value: 'reasoner', label: 'reasoner', kind: 'chat', dimensions: null },
      { value: 'embed', label: 'embed', kind: 'embedding', dimensions: null },
    ],
  };

  it('lists Chat Agents and Coding Agents together, filtered by type and search', async () => {
    agents = [...agents, chatAgent('flash', { description: 'Quick answers' })];
    renderPage(<AgentsPage />);
    const row = await screen.findByTestId('agent-flash');
    expect(row).toHaveAttribute('data-kind', 'chat');
    expect(within(row).getByTestId('agent-source')).toHaveTextContent(
      'DeepSeek',
    );
    expect(within(row).getByTestId('agent-model')).toHaveTextContent('flash');
    fireEvent.click(screen.getByTestId('agents-kind-chat'));
    await waitFor(() =>
      expect(screen.queryByTestId('agent-sonnet')).not.toBeInTheDocument(),
    );
    expect(screen.getByTestId('agent-flash')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('agents-kind-coding'));
    await waitFor(() =>
      expect(screen.queryByTestId('agent-flash')).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId('agents-kind-all'));
    // The search matches what the list shows: a name, a model id or a source, not the hidden good-at text.
    fireEvent.change(screen.getByTestId('agents-search'), {
      target: { value: 'quick' },
    });
    await waitFor(() =>
      expect(screen.queryByTestId('agent-flash')).not.toBeInTheDocument(),
    );
    fireEvent.change(screen.getByTestId('agents-search'), {
      target: { value: 'deepseek' },
    });
    await waitFor(() =>
      expect(screen.queryByTestId('agent-sonnet')).not.toBeInTheDocument(),
    );
    expect(screen.getByTestId('agent-flash')).toBeInTheDocument();
  });

  it('edits a Chat Agent on one settings page with read-only source and web search', async () => {
    agents = [...agents, chatAgent('flash')];
    api.routes['agents/chatRoles'] = () => [];
    api.routes['PATCH agents/flash'] = () => chatAgent('flash');
    renderPage(<AgentsPage />);
    await editAgent('flash');
    const sheet = await screen.findByTestId('agent-detail-page');
    expect(within(sheet).getByTestId('agent-detail-source')).toHaveTextContent(
      'DeepSeek',
    );
    expect(within(sheet).queryByTestId('agent-tab-actions')).toBeNull();
    expect(within(sheet).queryByTestId('agent-permission-plan')).toBeNull();
    expect(within(sheet).getByText('agents.menu.statusHint')).toBeVisible();
    expect(
      within(sheet).queryByRole('button', { name: 'agents.settings.delete' }),
    ).toBeNull();
    fireEvent.click(within(sheet).getByTestId('agent-web-search'));
    fireEvent.click(within(sheet).getByTestId('agent-detail-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/flash').map((call) => call.json)).toEqual(
        [
          expect.objectContaining({
            webSearch: false,
            effort: 'low',
            chatRoles: null,
            expectedRevision: 1,
          }),
        ],
      ),
    );
  });

  it.each(['sonnet', 'flash'])(
    'changes %s status in the row menu using the current revision',
    async (id) => {
      agents = [...agents, chatAgent('flash')];
      api.routes[`PATCH agents/${id}`] = (request) => {
        const { enabled, expectedRevision } = request.json as {
          enabled: boolean;
          expectedRevision: number;
        };
        const current = agents.find((item) => item.id === id)!;
        expect(expectedRevision).toBe(current.revision);
        const saved: AgentView = {
          ...current,
          status: enabled ? 'enabled' : 'disabled',
          revision: current.revision + 1,
        };
        agents = agents.map((item) => (item.id === id ? saved : item));
        return saved;
      };
      renderPage(<AgentsPage />);
      let menu = await openMenu(id);
      if (id === 'sonnet') {
        expect(
          within(menu).queryByRole('menuitem', {
            name: 'agents.settings.delete',
          }),
        ).toBeNull();
      }
      await userEvent.click(
        within(menu).getByRole('menuitem', { name: 'agents.menu.disable' }),
      );
      await waitFor(() =>
        expect(screen.queryByTestId(`agent-${id}`)).toBeNull(),
      );
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(toasts.at(-1)?.title).toContain('agents.menu.disabled');
      fireEvent.click(screen.getByTestId('agents-filter-disabled'));
      menu = await openMenu(id);
      await userEvent.click(
        within(menu).getByRole('menuitem', { name: 'agents.menu.enable' }),
      );
      await waitFor(() =>
        expect(screen.queryByTestId(`agent-${id}`)).toBeNull(),
      );
      expect(toasts.at(-1)?.title).toContain('agents.menu.enabled');
      fireEvent.click(screen.getByTestId('agents-filter-enabled'));
      expect(await screen.findByTestId(`agent-${id}`)).toHaveAttribute(
        'data-state',
        'enabled',
      );
    },
  );

  it('deletes a Chat Agent only after confirmation and makes its model selectable again', async () => {
    agents = [...agents, chatAgent('flash')];
    granted.add('agents.services/read');
    api.routes['agents/services'] = () => [deepseek];
    api.routes['DELETE agents/flash'] = () => {
      agents = agents.filter((item) => item.id !== 'flash');
      return undefined;
    };
    renderPage(<AgentsPage />);
    const confirmDelete = async () => {
      const menu = await openMenu('flash');
      await userEvent.click(
        within(menu).getByRole('menuitem', { name: 'agents.settings.delete' }),
      );
      return screen.findByRole('alertdialog');
    };
    let confirmation = await confirmDelete();
    await userEvent.click(
      within(confirmation).getByRole('button', { name: 'actions.cancel' }),
    );
    expect(callsTo('DELETE', 'agents/flash')).toHaveLength(0);
    confirmation = await confirmDelete();
    await userEvent.click(
      within(confirmation).getByRole('button', {
        name: 'agents.settings.delete',
      }),
    );
    await waitFor(() => expect(screen.queryByTestId('agent-flash')).toBeNull());
    expect(callsTo('DELETE', 'agents/flash')).toHaveLength(1);
    const drawer = await openAdd();
    const model = await within(drawer).findByTestId('add-agent-model-flash');
    expect(within(model).getByRole('checkbox')).toBeEnabled();
    expect(within(model).getByRole('checkbox')).not.toBeChecked();
  });

  it('sets a Coding Agent’s permission level', async () => {
    api.routes['agents/chatRoles'] = () => [];
    api.routes['PATCH agents/sonnet'] = () => agents[0];
    renderPage(<AgentsPage />);
    await editAgent('sonnet');
    const sheet = await screen.findByTestId('agent-detail-page');
    expect(within(sheet).queryByTestId('agent-web-search')).toBeNull();
    fireEvent.click(within(sheet).getByTestId('agent-permission-plan'));
    fireEvent.click(within(sheet).getByTestId('agent-detail-save'));
    await waitFor(() =>
      expect(
        callsTo('PATCH', 'agents/sonnet').map((call) => call.json),
      ).toEqual([expect.objectContaining({ permissionMode: 'plan' })]),
    );
  });
  /** "Add agent", on the type given. */
  async function openAdd(kind: 'chat' | 'coding' = 'chat') {
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    const sheet = await screen.findByTestId('add-agent');
    if (kind === 'coding')
      fireEvent.click(within(sheet).getByTestId('agents-add-coding'));
    return sheet;
  }
  const sectionOpen = (sheet: HTMLElement, testId: string) =>
    within(sheet).getByTestId(testId).hasAttribute('data-open');

  it('adds Chat Agents by checking models across a service, turning the models on in the service', async () => {
    agents = [...agents, chatAgent('flash')];
    api.routes['agents/services'] = () => [deepseek];
    api.routes['POST agents/discoverModels'] = () => ({
      ok: true,
      items: [
        { id: 'flash', kind: 'chat' },
        { id: 'v4-pro', kind: 'chat' },
        { id: 'embed-2', kind: 'embedding' },
      ],
    });
    api.routes['PATCH agents/services/deepseek'] = () => deepseek;
    api.routes['POST agents/chatAgents'] = (request) =>
      (request.json as { agents: { model: string }[] }).agents.map((item) =>
        chatAgent(item.model),
      );
    granted.add('agents.services/read');
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    // The first source with models to add starts open; embedding models are not offered, and an added model stays in
    // its source, checked and locked, naming its agent.
    const source = await within(sheet).findByTestId(
      'add-agent-source-deepseek',
    );
    await within(source).findByTestId('add-agent-model-v4-pro');
    expect(sectionOpen(sheet, 'add-agent-source-deepseek')).toBe(true);
    expect(within(source).queryByTestId('add-agent-model-flash')).toBeNull();
    expect(within(source).queryByTestId('add-agent-model-embed')).toBeNull();
    expect(within(source).queryByTestId('add-agent-model-embed-2')).toBeNull();
    const added = within(source).getByTestId('add-agent-added-flash');
    expect(added).toHaveTextContent('agents.add.addedAs DeepSeek · flash');
    expect(within(added).getByRole('checkbox')).toBeChecked();
    expect(within(added).getByRole('checkbox')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(
      within(source).getByTestId('add-agent-source-deepseek-header'),
    ).toHaveTextContent(
      'agents.add.addedCount(count=1) / agents.add.total(count=3)',
    );
    expect(within(sheet).getByTestId('add-agent-submit')).toBeDisabled();
    fireEvent.click(
      within(within(source).getByTestId('add-agent-model-reasoner')).getByRole(
        'checkbox',
      ),
    );
    fireEvent.click(
      within(within(source).getByTestId('add-agent-model-v4-pro')).getByRole(
        'checkbox',
      ),
    );
    expect(
      within(source).getByTestId('add-agent-source-deepseek-header'),
    ).toHaveTextContent('agents.add.chosen(count=2)');
    // The defaults appear once a model is checked.
    expect(within(sheet).getByTestId('add-agent-defaults')).toBeInTheDocument();
    fireEvent.click(within(sheet).getByTestId('add-agent-submit'));
    await waitFor(() =>
      expect(callsTo('POST', 'agents/chatAgents')).toHaveLength(1),
    );
    expect(
      callsTo('PATCH', 'agents/services/deepseek').map((call) => call.json),
    ).toEqual([
      {
        // Only what is new: the server adds it to what the service offers then.
        addModels: [
          { value: 'v4-pro', label: 'v4-pro', kind: 'chat', dimensions: null },
        ],
      },
    ]);
    expect(callsTo('POST', 'agents/chatAgents')[0]!.json).toEqual({
      modelService: 'deepseek',
      agents: ['reasoner', 'v4-pro'].map((model) => ({
        model,
        description: null,
        effort: null,
        chatRoles: null,
        enabled: true,
      })),
    });
    await waitFor(() =>
      expect(screen.queryByTestId('add-agent')).not.toBeInTheDocument(),
    );
    expect(toasts.at(-1)).toMatchObject({
      type: 'success',
      title: 'agents.add.done(count=2)',
    });
  });

  it('enables a disabled Chat Agent with its settings kept while adding a new one', async () => {
    agents = [
      ...agents,
      chatAgent('flash'),
      chatAgent('reasoner', {
        status: 'disabled',
        description: 'Long answers',
        revision: 4,
      }),
    ];
    const service = {
      ...deepseek,
      models: [
        ...deepseek.models,
        { value: 'v4', label: 'v4', kind: 'chat', dimensions: null },
      ],
    };
    api.routes['agents/services'] = () => [service];
    api.routes['PATCH agents/reasoner'] = () =>
      chatAgent('reasoner', { revision: 5 });
    api.routes['POST agents/chatAgents'] = (request) =>
      (request.json as { agents: { model: string }[] }).agents.map((item) =>
        chatAgent(item.model),
      );
    granted.add('agents.services/read');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    const source = await within(sheet).findByTestId(
      'add-agent-source-deepseek',
    );
    // The enabled agent's model stays locked; the disabled one's can be checked, unchecked at first.
    const disabled = await within(source).findByTestId(
      'add-agent-disabled-reasoner',
    );
    expect(disabled).toHaveTextContent(
      'agents.add.existingAgent DeepSeek · reasoneragents.add.existingDisabled',
    );
    expect(disabled).toHaveTextContent('agents.add.disabledTag');
    expect(within(disabled).getByRole('checkbox')).not.toBeChecked();
    expect(
      within(source).getByTestId('add-agent-source-deepseek-header'),
    ).toHaveTextContent(
      'agents.add.addedCountDisabled(count=2,disabled=1) / agents.add.total(count=3)',
    );
    expect(
      within(source).getByTestId('add-agent-source-deepseek-header'),
    ).not.toHaveTextContent('agents.add.allAdded');
    // Selecting every addable model includes the disabled one.
    fireEvent.click(
      within(source).getByTestId('add-agent-select-all-deepseek'),
    );
    expect(within(disabled).getByRole('checkbox')).toBeChecked();
    expect(disabled).toHaveTextContent(
      'agents.add.willEnable DeepSeek · reasoneragents.add.keepSettings',
    );
    expect(within(sheet).getByTestId('add-agent-submit')).toHaveTextContent(
      'agents.add.submitMixed(create=1,enable=1)',
    );
    expect(sheet).toHaveTextContent(
      'agents.add.selectedMixed(count=2,create=1,enable=1)',
    );
    fireEvent.click(within(sheet).getByTestId('add-agent-submit'));
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        type: 'success',
        title: 'agents.add.doneMixed(create=1,enable=1)',
      }),
    );
    // The disabled agent is enabled as it was, not created again; only the new model becomes an agent.
    expect(
      callsTo('PATCH', 'agents/reasoner').map((call) => call.json),
    ).toEqual([{ enabled: true, expectedRevision: 4 }]);
    expect(callsTo('POST', 'agents/chatAgents')[0]!.json).toMatchObject({
      modelService: 'deepseek',
      agents: [expect.objectContaining({ model: 'v4' })],
    });
    expect(callsTo('PATCH', 'agents/services/deepseek')).toHaveLength(0);
  });

  it('enables a disabled Coding Agent instead of adding another, and counts only enabled ones as all added', async () => {
    agents = [
      ...agents,
      agent('opus', {
        name: 'Claude Code · Opus 5.5',
        model: 'claude-opus-5-5',
        status: 'disabled',
        description: 'My own words',
        revision: 7,
      }),
    ];
    availableRows.claude![0] = {
      ...availableRows.claude![0]!,
      agentId: 'opus',
      status: 'disabled',
    };
    api.routes['PATCH agents/opus'] = () =>
      agent('opus', { status: 'enabled', revision: 8 });
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    const source = await within(sheet).findByTestId('add-agent-source-claude');
    const row = await within(source).findByTestId('add-agent-disabled-opus');
    // A source whose only model has a disabled agent still has a model to add: it opens, not marked all added.
    expect(sectionOpen(sheet, 'add-agent-source-claude')).toBe(true);
    expect(
      within(source).getByTestId('add-agent-source-claude-header'),
    ).not.toHaveTextContent('agents.add.allAdded');
    fireEvent.click(within(row).getByRole('checkbox'));
    expect(within(sheet).getByTestId('add-agent-submit')).toHaveTextContent(
      'agents.add.submitEnable(count=1)',
    );
    expect(sheet).toHaveTextContent(
      'agents.add.selectedEnable(count=1,enable=1)',
    );
    fireEvent.click(within(sheet).getByTestId('add-agent-submit'));
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        type: 'success',
        title: 'agents.add.doneEnable(count=1)',
      }),
    );
    expect(callsTo('PATCH', 'agents/opus').map((call) => call.json)).toEqual([
      { enabled: true, expectedRevision: 7 },
    ]);
    expect(callsTo('POST', 'agents/runnerAgents')).toHaveLength(0);
  });

  it('leaves a checked disabled Coding Agent disabled when its only runtime goes away before adding', async () => {
    agents = [
      ...agents,
      agent('opus', {
        name: 'Claude Code · Opus 5.5',
        model: 'claude-opus-5-5',
        status: 'disabled',
        revision: 7,
      }),
    ];
    availableRows.claude![0] = {
      ...availableRows.claude![0]!,
      agentId: 'opus',
      status: 'disabled',
    };
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    const source = await within(sheet).findByTestId('add-agent-source-claude');
    const row = await within(source).findByTestId('add-agent-disabled-opus');
    fireEvent.click(within(row).getByRole('checkbox'));
    expect(within(sheet).getByTestId('add-agent-submit')).toHaveTextContent(
      'agents.add.submitEnable(count=1)',
    );
    // The drawer stays open while the only runtime offering the model is revoked.
    availableRows.claude![0] = {
      ...availableRows.claude![0]!,
      availability: 'unavailable',
      runners: { ready: 0, total: 0, names: [] },
    };
    fireEvent.click(within(sheet).getByTestId('add-agent-submit'));
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        type: 'error',
        title: expect.stringContaining('agents.add.notOfferedNow'),
      }),
    );
    expect(callsTo('PATCH', 'agents/opus')).toHaveLength(0);
    // The row is read again: no longer checkable, and nothing is left to add.
    await waitFor(() =>
      expect(
        within(within(sheet).getByTestId('add-agent-disabled-opus')).getByRole(
          'checkbox',
        ),
      ).toHaveAttribute('aria-disabled', 'true'),
    );
    expect(within(sheet).getByTestId('add-agent-submit')).toBeDisabled();
  });

  it('keeps a disabled Coding Agent whose model no runtime offers now out of reach, while another model of the tool is online', async () => {
    agents = [
      ...agents,
      agent('offline', {
        name: 'Claude Code · Offline',
        model: 'claude-offline',
        status: 'disabled',
        revision: 3,
      }),
    ];
    availableRows.claude!.push({
      ...availableRows.claude![0]!,
      model: 'claude-offline',
      agentId: 'offline',
      status: 'disabled',
      availability: 'failed',
      runners: { ready: 0, total: 1, names: [] },
    });
    availableGroups[0] = { ...availableGroups[0]!, modelCount: 2 };
    api.routes['agents/chatRoles'] = () => [];
    api.routes['POST agents/runnerAgents'] = () => agent('opus-new');
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    const source = await within(sheet).findByTestId('add-agent-source-claude');
    const offline = await within(source).findByTestId(
      'add-agent-disabled-offline',
    );
    // Listed with its agent, marked unavailable now, but cannot be checked.
    expect(offline).toHaveTextContent('agents.unavailableNow');
    expect(within(offline).getByRole('checkbox')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    // It is neither counted as addable nor taken by Select all addable, and the tool is not all added.
    expect(within(sheet).getByTestId('add-agent-search')).toHaveAttribute(
      'placeholder',
      'agents.add.search(count=1)',
    );
    expect(
      within(source).getByTestId('add-agent-source-claude-header'),
    ).not.toHaveTextContent('agents.add.allAdded');
    fireEvent.click(
      within(
        within(source).getByTestId('add-agent-model-claude-opus-5-5'),
      ).getByRole('checkbox'),
    );
    expect(within(sheet).getByTestId('add-agent-submit')).toHaveTextContent(
      'agents.add.submitCount(count=1)',
    );
    fireEvent.click(within(sheet).getByTestId('add-agent-submit'));
    await waitFor(() =>
      expect(callsTo('POST', 'agents/runnerAgents')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/offline')).toHaveLength(0);
  });

  it('opens a disabled agent from a source that cannot be used now', async () => {
    agents = [...agents, chatAgent('flash', { status: 'disabled' })];
    api.routes['agents/services'] = () => [{ ...deepseek, apiKeySet: false }];
    api.routes['agents/chatRoles'] = () => [];
    granted.add('agents.services/read');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    fireEvent.click(
      await within(sheet).findByTestId('add-agent-source-deepseek-header'),
    );
    const row = await within(sheet).findByTestId('add-agent-disabled-flash');
    expect(within(row).getByRole('checkbox')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    fireEvent.click(
      within(row).getByRole('button', { name: 'DeepSeek · flash' }),
    );
    expect(await screen.findByTestId('agent-detail-page')).toHaveTextContent(
      'DeepSeek · flash',
    );
  });

  it('adds Coding Agents with the suggested good-at, or none, at the model default effort', async () => {
    availableRows.claude!.push({
      ...availableRows.claude![0]!,
      model: 'claude-next-preview',
      suggestion: null,
    });
    availableGroups[0] = { ...availableGroups[0]!, modelCount: 2 };
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    const source = await within(sheet).findByTestId('add-agent-source-claude');
    const opus = await within(source).findByTestId(
      'add-agent-model-claude-opus-5-5',
    );
    expect(opus).toHaveTextContent(
      'agents.add.goodAt(text=modelSuggestions.design)',
    );
    const preview = within(source).getByTestId(
      'add-agent-model-claude-next-preview',
    );
    expect(preview).not.toHaveTextContent('agents.add.goodAt');
    fireEvent.click(within(source).getByTestId('add-agent-select-all-claude'));
    fireEvent.click(within(sheet).getByTestId('add-agent-submit'));
    await waitFor(() =>
      expect(callsTo('POST', 'agents/runnerAgents')).toHaveLength(2),
    );
    expect(
      callsTo('POST', 'agents/runnerAgents').map((call) => call.json),
    ).toEqual([
      {
        tool: 'claude',
        model: 'claude-opus-5-5',
        description: 'modelSuggestions.design',
        effort: null,
      },
      {
        tool: 'claude',
        model: 'claude-next-preview',
        description: null,
        effort: null,
      },
    ]);
  });

  it('keeps one section open, opens every match while searching, and shows six models before more', async () => {
    availableRows.claude = Array.from({ length: 8 }, (_, index) => ({
      ...availableRows.claude![0]!,
      model: `claude-model-${index + 1}`,
      suggestion: null,
    }));
    availableGroups = [
      { ...availableGroups[0]!, modelCount: 8 },
      {
        tool: 'codex',
        modelCount: 1,
        runnerCount: 2,
        status: 'available',
        recommendedCount: 0,
      },
    ];
    availableRows.codex = [
      {
        ...availableRows.claude[0]!,
        tool: 'codex',
        model: 'gpt-6-luna-model-9',
      },
    ];
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    const claude = await within(sheet).findByTestId('add-agent-source-claude');
    await within(claude).findByTestId('add-agent-model-claude-model-6');
    expect(
      within(claude).queryByTestId('add-agent-model-claude-model-7'),
    ).toBeNull();
    fireEvent.click(within(claude).getByTestId('add-agent-more-claude'));
    expect(
      within(claude).getByTestId('add-agent-model-claude-model-8'),
    ).toBeInTheDocument();
    // Opening another source closes the first.
    fireEvent.click(within(sheet).getByTestId('add-agent-source-codex-header'));
    expect(sectionOpen(sheet, 'add-agent-source-codex')).toBe(true);
    expect(sectionOpen(sheet, 'add-agent-source-claude')).toBe(false);
    // A search opens every source with a match and hides the others.
    fireEvent.change(within(sheet).getByTestId('add-agent-search'), {
      target: { value: 'model' },
    });
    expect(sectionOpen(sheet, 'add-agent-source-claude')).toBe(true);
    expect(sectionOpen(sheet, 'add-agent-source-codex')).toBe(true);
    fireEvent.change(within(sheet).getByTestId('add-agent-search'), {
      target: { value: 'luna' },
    });
    expect(within(sheet).queryByTestId('add-agent-source-claude')).toBeNull();
    // Clearing it goes back to the default.
    fireEvent.change(within(sheet).getByTestId('add-agent-search'), {
      target: { value: '' },
    });
    expect(sectionOpen(sheet, 'add-agent-source-claude')).toBe(true);
    expect(sectionOpen(sheet, 'add-agent-source-codex')).toBe(false);
  });

  it('keeps a tool that needs sign-in and a service without a key in their own sections, fixing the key in place', async () => {
    // As the server answers: a tool that is not signed in counts no models, so they come from the runtime's report.
    availableGroups.push({
      tool: 'gemini',
      modelCount: 0,
      runnerCount: 1,
      status: 'needsSetup',
      recommendedCount: 0,
    });
    // The runtime list carries no models; the runtime's own report does.
    const reported = runner('r1', {
      name: 'dev-2',
      tools: [{ kind: 'gemini', version: '1.4.0', authenticated: false }],
    });
    api.routes['settings/agents/runners'] = () => [reported];
    api.routes['settings/agents/runners/r1'] = () => ({
      ...reported,
      tools: [
        {
          kind: 'gemini',
          version: '1.4.0',
          authenticated: false,
          status: 'needsLogin',
          statusReason: 'notLoggedIn',
          models: [{ id: 'gemini-3-pro', name: 'Gemini 3 Pro' }],
        },
      ],
    });
    let keyWorks = false;
    api.routes['agents/services'] = () => [
      { ...deepseek, apiKeySet: keyWorks },
    ];
    api.routes['POST agents/discoverModels'] = () =>
      keyWorks
        ? { ok: true, items: [{ id: 'reasoner', kind: 'chat' }] }
        : { ok: false, message: '401 Unauthorized', reason: 'auth' };
    api.routes['PATCH agents/services/deepseek'] = () => deepseek;
    granted.add('agents.services/read');
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    let sheet = await openAdd('coding');
    // Listed after the tools with models to add, in its own order, closed, with its status in the header.
    const gemini = await within(sheet).findByTestId('add-agent-source-gemini');
    expect(sectionOpen(sheet, 'add-agent-source-gemini')).toBe(false);
    expect(
      within(gemini).getByTestId('add-agent-source-gemini-header'),
    ).toHaveTextContent('agents.add.runtime.signIn');
    fireEvent.click(
      within(sheet).getByTestId('add-agent-source-gemini-header'),
    );
    expect(
      within(gemini).getByTestId('add-agent-fix-gemini'),
    ).toHaveTextContent('agents.add.why.signIn');
    // Its models are listed but cannot be checked.
    expect(
      within(
        within(gemini).getByTestId('add-agent-model-gemini-3-pro'),
      ).getByRole('checkbox'),
    ).toHaveAttribute('aria-disabled', 'true');

    fireEvent.click(within(sheet).getByTestId('agents-add-chat'));
    sheet = screen.getByTestId('add-agent');
    const service = await within(sheet).findByTestId(
      'add-agent-source-deepseek',
    );
    // With nothing to add anywhere, the form that adds a service opens instead.
    expect(sectionOpen(sheet, 'add-agent-source-deepseek')).toBe(false);
    fireEvent.click(
      within(sheet).getByTestId('add-agent-source-deepseek-header'),
    );
    expect(
      within(service).getByTestId('add-agent-fix-deepseek'),
    ).toHaveTextContent('agents.add.why.keyMissing');
    expect(
      within(within(service).getByTestId('add-agent-model-reasoner')).getByRole(
        'checkbox',
      ),
    ).toHaveAttribute('aria-disabled', 'true');
    fireEvent.change(within(sheet).getByTestId('add-agent-fix-key-deepseek'), {
      target: { value: 'sk-wrong' },
    });
    fireEvent.click(within(sheet).getByTestId('add-agent-fix-save-deepseek'));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent(
      '401 Unauthorized',
    );
    expect(callsTo('PATCH', 'agents/services/deepseek')).toHaveLength(0);
    keyWorks = true;
    fireEvent.click(within(sheet).getByTestId('add-agent-fix-save-deepseek'));
    await waitFor(() =>
      expect(
        callsTo('PATCH', 'agents/services/deepseek').map((call) => call.json),
      ).toEqual([{ apiKey: 'sk-wrong' }]),
    );
    // Fixed, it stays open and its models can be checked.
    await waitFor(() =>
      expect(
        within(
          within(service).getByTestId('add-agent-model-reasoner'),
        ).getByRole('checkbox'),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    );
    expect(sectionOpen(sheet, 'add-agent-source-deepseek')).toBe(true);
    expect(within(service).queryByTestId('add-agent-fix-deepseek')).toBeNull();
  });

  it('marks a service without models as connected, not all added, with adding by id open', async () => {
    api.routes['agents/services'] = () => [{ ...deepseek, models: [] }];
    api.routes['POST agents/discoverModels'] = () => ({ ok: true, items: [] });
    granted.add('agents.services/read');
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    const header = await within(sheet).findByTestId(
      'add-agent-source-deepseek-header',
    );
    expect(header).toHaveTextContent('agents.add.connected');
    expect(header).not.toHaveTextContent('agents.add.allAdded');
    const source = within(sheet).getByTestId('add-agent-source-deepseek');
    expect(source).toHaveTextContent('agents.add.noModels');
    // Typing an id is the only way here, so its input is open already.
    expect(
      within(source).getByTestId('add-agent-by-id-input-deepseek'),
    ).toBeInTheDocument();
  });

  it('adds a chat model by its id, turning it on in the service only once checked and added', async () => {
    agents = [...agents, chatAgent('flash')];
    api.routes['agents/services'] = () => [
      deepseek,
      { ...deepseek, name: 'moonshot', title: 'Moonshot', models: [] },
    ];
    api.routes['POST agents/discoverModels'] = () => ({
      ok: true,
      items: [{ id: 'flash', kind: 'chat' }],
    });
    api.routes['PATCH agents/services/deepseek'] = () => deepseek;
    api.routes['POST agents/chatAgents'] = (request) =>
      (request.json as { agents: { model: string }[] }).agents.map((item) =>
        chatAgent(item.model),
      );
    granted.add('agents.services/read');
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    // Searching unmounts the section, so it is looked up again each time.
    await within(sheet).findByTestId('add-agent-model-reasoner');
    const source = () => within(sheet).getByTestId('add-agent-source-deepseek');
    fireEvent.click(within(source()).getByTestId('add-agent-by-id-deepseek'));
    const note = () =>
      within(source()).getByTestId('add-agent-by-id-note-deepseek');
    const typeId = (value: string) => {
      fireEvent.change(
        within(source()).getByTestId('add-agent-by-id-input-deepseek'),
        { target: { value } },
      );
      fireEvent.submit(
        within(source()).getByTestId('add-agent-by-id-form-deepseek'),
      );
    };
    typeId('  ');
    expect(note()).toHaveTextContent('agents.add.byId.empty');
    // A model with an enabled agent is named, not added twice; a listed one is checked where it is.
    typeId('flash');
    expect(note()).toHaveTextContent(
      'agents.add.byId.added(title=DeepSeek,agent=DeepSeek · flash)',
    );
    typeId('reasoner');
    expect(note()).toHaveTextContent('agents.add.byId.listed(title=DeepSeek)');
    expect(
      within(
        within(source()).getByTestId('add-agent-model-reasoner'),
      ).getByRole('checkbox'),
    ).toBeChecked();
    // Ids are case-sensitive: "Reasoner" is another model, listed checked and marked as added by id.
    typeId('Reasoner');
    const typed = within(source()).getByTestId('add-agent-model-Reasoner');
    expect(typed).toHaveTextContent('agents.add.byId.tag');
    expect(within(typed).getByRole('checkbox')).toBeChecked();
    expect(within(sheet).getByTestId('add-agent-hint')).toHaveTextContent(
      'agents.add.selected(count=2)agents.add.byId.count(n=1)',
    );
    // Removed, it is gone and unchecked; a search that matches nothing adds the query to a service of choice.
    fireEvent.click(within(source()).getByTestId('add-agent-remove-Reasoner'));
    expect(
      within(source()).queryByTestId('add-agent-model-Reasoner'),
    ).toBeNull();
    fireEvent.change(within(sheet).getByTestId('add-agent-search'), {
      target: { value: 'r2-preview' },
    });
    const noMatch = within(sheet).getByTestId('add-agent-no-match');
    expect(
      within(noMatch).getByTestId('add-agent-no-match-moonshot'),
    ).toBeInTheDocument();
    fireEvent.click(within(noMatch).getByTestId('add-agent-no-match-deepseek'));
    expect(within(sheet).getByTestId('add-agent-search')).toHaveValue('');
    expect(sectionOpen(sheet, 'add-agent-source-deepseek')).toBe(true);
    expect(
      within(
        within(source()).getByTestId('add-agent-model-r2-preview'),
      ).getByRole('checkbox'),
    ).toBeChecked();
    // Another id, left unchecked, does not join the service.
    fireEvent.click(within(source()).getByTestId('add-agent-by-id-deepseek'));
    typeId('unused');
    fireEvent.click(
      within(within(source()).getByTestId('add-agent-model-unused')).getByRole(
        'checkbox',
      ),
    );
    fireEvent.click(within(sheet).getByTestId('add-agent-submit'));
    await waitFor(() =>
      expect(callsTo('POST', 'agents/chatAgents')).toHaveLength(1),
    );
    expect(
      callsTo('PATCH', 'agents/services/deepseek').map((call) => call.json),
    ).toEqual([
      {
        addModels: [
          {
            value: 'r2-preview',
            label: 'r2-preview',
            kind: 'chat',
            dimensions: null,
          },
        ],
      },
    ]);
    expect(
      (
        callsTo('POST', 'agents/chatAgents')[0]!.json as {
          agents: { model: string }[];
        }
      ).agents.map((item) => item.model),
    ).toEqual(['reasoner', 'r2-preview']);
  });

  it('opens a source whose models arrive after the search was typed', async () => {
    let answer: (value: unknown) => void = () => {};
    api.routes['agents/services'] = () => [
      {
        ...deepseek,
        models: deepseek.models.filter((m) => m.value === 'embed'),
      },
    ];
    api.routes['POST agents/discoverModels'] = () =>
      new Promise((resolve) => {
        answer = resolve;
      });
    granted.add('agents.services/read');
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    await within(sheet).findByTestId('add-agent-source-deepseek');
    fireEvent.change(within(sheet).getByTestId('add-agent-search'), {
      target: { value: 'v4' },
    });
    expect(within(sheet).queryByTestId('add-agent-source-deepseek')).toBeNull();
    await waitFor(() =>
      expect(callsTo('POST', 'agents/discoverModels')).toHaveLength(1),
    );
    answer({ ok: true, items: [{ id: 'v4-pro', kind: 'chat' }] });
    await within(sheet).findByTestId('add-agent-model-v4-pro');
    expect(sectionOpen(sheet, 'add-agent-source-deepseek')).toBe(true);
  });

  it('adds the first model service in place, saving nothing when the key fails', async () => {
    let services: (typeof deepseek)[] = [];
    let keyWorks = false;
    api.routes['agents/services'] = () => services;
    api.routes['agents/modelProviders'] = () => [
      {
        name: 'deepseek',
        title: 'DeepSeek',
        defaultBaseUrl: 'https://api.deepseek.com',
        keyRequired: true,
        kinds: ['chat'],
      },
    ];
    api.routes['POST agents/discoverModels'] = () =>
      keyWorks
        ? { ok: true, items: [{ id: 'deepseek-v4-pro', kind: 'chat' }] }
        : { ok: false, message: '401 Unauthorized', reason: 'auth' };
    api.routes['POST agents/services'] = () => {
      services = [{ ...deepseek, models: [] }];
      return services[0];
    };
    granted.add('agents.services/read');
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    const form = await within(sheet).findByTestId('add-agent-service-form');
    expect(sectionOpen(sheet, 'add-agent-add-source')).toBe(true);
    fireEvent.change(within(form).getByTestId('add-agent-service-key'), {
      target: { value: 'sk-wrong' },
    });
    fireEvent.click(within(form).getByTestId('add-agent-service-connect'));
    expect(
      await within(form).findByTestId('add-agent-service-error'),
    ).toHaveTextContent('401 Unauthorized');
    expect(within(form).getByTestId('add-agent-service-key')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(callsTo('POST', 'agents/services')).toHaveLength(0);
    keyWorks = true;
    fireEvent.click(within(form).getByTestId('add-agent-service-connect'));
    const source = await within(sheet).findByTestId(
      'add-agent-source-deepseek',
    );
    await within(source).findByTestId('add-agent-model-deepseek-v4-pro');
    expect(source).toHaveTextContent('agents.add.new');
    expect(callsTo('POST', 'agents/services')[0]!.json).toMatchObject({
      provider: 'deepseek',
      apiKey: 'sk-wrong',
      models: [],
    });
  });

  it('says the provider could not be reached and what to check, without blaming the API key', async () => {
    let answer: object = {
      ok: false,
      message: 'fetch failed (ETIMEDOUT)',
      reason: 'network',
    };
    api.routes['agents/services'] = () => [];
    api.routes['agents/modelProviders'] = () => [
      {
        name: 'deepseek',
        title: 'DeepSeek',
        defaultBaseUrl: 'https://api.deepseek.com',
        keyRequired: true,
        kinds: ['chat'],
      },
    ];
    api.routes['POST agents/discoverModels'] = () => answer;
    granted.add('agents.services/read');
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    const form = await within(sheet).findByTestId('add-agent-service-form');
    const key = within(form).getByTestId('add-agent-service-key');
    fireEvent.change(key, { target: { value: 'sk-key' } });
    fireEvent.click(within(form).getByTestId('add-agent-service-connect'));
    const alert = await within(form).findByRole('alert');
    expect(alert).toHaveTextContent('agents.add.unreachable.hint');
    expect(key).not.toHaveAttribute('aria-invalid', 'true');
    // Connecting through a model id would not reach it either, so it is not offered.
    expect(within(form).queryByTestId('add-agent-service-model-id')).toBeNull();
    // An answer that names neither the key nor the network leaves the key alone too.
    answer = { ok: false, message: 'Overloaded' };
    fireEvent.click(within(form).getByTestId('add-agent-service-connect'));
    expect(
      await within(form).findByTestId('add-agent-service-error'),
    ).toHaveTextContent('Overloaded');
    expect(key).not.toHaveAttribute('aria-invalid', 'true');
    expect(callsTo('POST', 'agents/services')).toHaveLength(0);
  });

  it('shows only the latest attempt when the address changes after a model id was refused the key', async () => {
    let listing: object = { ok: false, message: 'Listing unsupported' };
    api.routes['agents/services'] = () => [];
    api.routes['agents/modelProviders'] = () => [
      {
        name: 'private',
        title: 'Private',
        defaultBaseUrl: null,
        keyRequired: true,
        kinds: ['chat'],
      },
    ];
    api.routes['POST agents/discoverModels'] = () => listing;
    api.routes['POST agents/checkConnection'] = () => ({
      ok: false,
      message: '401 Unauthorized',
      reason: 'auth',
    });
    granted.add('agents.services/read');
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    const form = await within(sheet).findByTestId('add-agent-service-form');
    const key = within(form).getByTestId('add-agent-service-key');
    const url = await within(form).findByRole('textbox', {
      name: /serviceForm\.baseUrl/u,
    });
    const connect = within(form).getByTestId('add-agent-service-connect');
    const modelId = () =>
      within(form).getByTestId('add-agent-service-model-id');
    const refuseById = async () => {
      fireEvent.click(
        within(form).getByTestId('add-agent-service-connect-by-id'),
      );
      await within(form).findByTestId('add-agent-service-by-id-error');
      expect(key).toHaveAttribute('aria-invalid', 'true');
    };
    fireEvent.change(key, { target: { value: 'sk-key' } });
    fireEvent.change(url, { target: { value: 'https://old.example.com' } });
    fireEvent.click(connect);
    await within(form).findByTestId('add-agent-service-error');
    fireEvent.change(modelId(), { target: { value: 'private-chat' } });
    await refuseById();
    // The refusal was about the old address.
    fireEvent.change(url, { target: { value: 'https://new.example.com' } });
    expect(key).not.toHaveAttribute('aria-invalid', 'true');
    expect(within(form).queryByRole('alert')).toBeNull();
    expect(modelId()).toHaveValue('private-chat');
    // Without touching the address, fetching the list again replaces the refusal too.
    await refuseById();
    listing = { ok: false, message: 'fetch failed', reason: 'network' };
    fireEvent.click(connect);
    await within(form).findByTestId('add-agent-service-unreachable');
    expect(key).not.toHaveAttribute('aria-invalid', 'true');
    expect(
      within(form).queryByTestId('add-agent-service-by-id-error'),
    ).toBeNull();
    expect(modelId()).toHaveValue('private-chat');
    // And the other way round: a refused key replaces the network failure.
    await refuseById();
    expect(
      within(form).queryByTestId('add-agent-service-unreachable'),
    ).toBeNull();
  });

  it('connects a service that lists no models through a model id, saving nothing when the model does not answer', async () => {
    let services: (typeof deepseek)[] = [];
    let keyWorks = false;
    api.routes['agents/services'] = () => services;
    api.routes['agents/modelProviders'] = () => [
      {
        name: 'deepseek',
        title: 'DeepSeek',
        defaultBaseUrl: 'https://api.deepseek.com',
        keyRequired: true,
        kinds: ['chat'],
      },
    ];
    // The provider has no model list at all; its chat endpoint answers only with the right key.
    api.routes['POST agents/discoverModels'] = () => ({
      ok: false,
      message: 'The provider answered HTTP 404.',
      failure: { reason: 'httpStatus', status: 404 },
    });
    api.routes['POST agents/checkConnection'] = () =>
      keyWorks
        ? { ok: true, message: null }
        : { ok: false, message: '401 Unauthorized', reason: 'auth' };
    api.routes['POST agents/services'] = () => {
      services = [{ ...deepseek, models: [] }];
      return services[0];
    };
    granted.add('agents.services/read');
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    const form = await within(sheet).findByTestId('add-agent-service-form');
    fireEvent.change(within(form).getByTestId('add-agent-service-key'), {
      target: { value: 'sk-key' },
    });
    fireEvent.click(within(form).getByTestId('add-agent-service-connect'));
    expect(
      await within(form).findByTestId('add-agent-service-error'),
    ).toHaveTextContent('modelChecks.httpStatus(');
    fireEvent.change(within(form).getByTestId('add-agent-service-model-id'), {
      target: { value: 'private-chat' },
    });
    fireEvent.click(
      within(form).getByTestId('add-agent-service-connect-by-id'),
    );
    expect(
      await within(form).findByTestId('add-agent-service-by-id-error'),
    ).toHaveTextContent('401 Unauthorized');
    expect(callsTo('POST', 'agents/services')).toHaveLength(0);
    keyWorks = true;
    fireEvent.click(
      within(form).getByTestId('add-agent-service-connect-by-id'),
    );
    const source = await within(sheet).findByTestId(
      'add-agent-source-deepseek',
    );
    const row = await within(source).findByTestId(
      'add-agent-model-private-chat',
    );
    expect(within(row).getByRole('checkbox')).toBeChecked();
    expect(row).toHaveTextContent('agents.add.byId.tag');
    expect(callsTo('POST', 'agents/checkConnection')[0]!.json).toMatchObject({
      provider: 'deepseek',
      apiKey: 'sk-key',
      model: 'private-chat',
      kind: 'chat',
    });
    // Saved with no models: the checked id joins the service only when its agent is added.
    expect(callsTo('POST', 'agents/services')[0]!.json).toMatchObject({
      models: [],
    });
    expect(within(sheet).getByTestId('add-agent-submit')).toHaveTextContent(
      'agents.add.submitCount(count=1)',
    );
  });

  it('adds from the model catalog for who cannot read model services, without their management actions', async () => {
    api.routes['agents/services'] = () => {
      throw new FakeApiError(403, 'FORBIDDEN');
    };
    api.routes['settings/agents/models'] = () => [
      {
        name: 'deepseek',
        title: 'DeepSeek',
        provider: 'deepseek',
        models: [
          {
            value: 'reasoner',
            label: 'reasoner',
            kind: 'chat',
            dimensions: null,
          },
        ],
      },
    ];
    api.routes['POST agents/chatAgents'] = () => [chatAgent('reasoner')];
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    const source = await within(sheet).findByTestId(
      'add-agent-source-deepseek',
    );
    await within(source).findByTestId('add-agent-model-reasoner');
    expect(callsTo('GET', 'agents/services')).toHaveLength(0);
    // Testing the connection and the Model services page need rights this person lacks.
    expect(within(source).queryByTestId('add-agent-test-deepseek')).toBeNull();
    expect(within(source).queryByText('agents.add.editService')).toBeNull();
    // Adding a service or a model by its id changes model services, which this person may not.
    expect(within(sheet).queryByTestId('add-agent-add-source')).toBeNull();
    expect(within(source).queryByTestId('add-agent-by-id-deepseek')).toBeNull();
    fireEvent.change(within(sheet).getByTestId('add-agent-search'), {
      target: { value: 'r2-preview' },
    });
    expect(within(sheet).getByTestId('add-agent-no-match')).toHaveTextContent(
      'agents.add.noMatchAsk(query=r2-preview)',
    );
    fireEvent.change(within(sheet).getByTestId('add-agent-search'), {
      target: { value: '' },
    });
    fireEvent.click(
      within(within(sheet).getByTestId('add-agent-model-reasoner')).getByRole(
        'checkbox',
      ),
    );
    fireEvent.click(within(sheet).getByTestId('add-agent-submit'));
    await waitFor(() =>
      expect(callsTo('POST', 'agents/chatAgents')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/services/deepseek')).toHaveLength(0);
  });

  it('keeps the add-service form reachable when the services cannot be read', async () => {
    granted.add('agents.services/read');
    api.routes['agents/services'] = () => {
      throw new FakeApiError(500, 'BOOM');
    };
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    expect(
      await within(sheet).findByText('agents.loadFailed'),
    ).toBeInTheDocument();
    expect(
      within(sheet).getByTestId('add-agent-add-source'),
    ).toBeInTheDocument();
  });

  it('searches and adds a Coding Agent from past a tool’s first page of models', async () => {
    availableRows.claude = Array.from({ length: 201 }, (_, index) => ({
      ...availableRows.claude![0]!,
      model: index === 200 ? 'claude-deep-page' : `claude-model-${index + 1}`,
      suggestion: null,
    }));
    availableRows.claude[150] = {
      ...availableRows.claude[150]!,
      agentId: 'sonnet',
      status: 'enabled',
    };
    availableGroups[0] = { ...availableGroups[0]!, modelCount: 201 };
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    await within(sheet).findByTestId('add-agent-source-claude');
    // Read page by page: the first holds 200 models.
    await waitFor(() =>
      expect(
        callsTo('GET', 'agents/availableModels').filter(
          (call) => call.query.tool === 'claude',
        ),
      ).toHaveLength(2),
    );
    // A search finds added models too.
    fireEvent.change(within(sheet).getByTestId('add-agent-search'), {
      target: { value: 'model-151' },
    });
    expect(
      await within(sheet).findByTestId('add-agent-added-sonnet'),
    ).toBeInTheDocument();
    fireEvent.change(within(sheet).getByTestId('add-agent-search'), {
      target: { value: 'deep-page' },
    });
    fireEvent.click(
      within(
        await within(sheet).findByTestId('add-agent-model-claude-deep-page'),
      ).getByRole('checkbox'),
    );
    fireEvent.click(within(sheet).getByTestId('add-agent-submit'));
    await waitFor(() =>
      expect(
        callsTo('POST', 'agents/runnerAgents').map((call) => call.json),
      ).toEqual([
        expect.objectContaining({ tool: 'claude', model: 'claude-deep-page' }),
      ]),
    );
  });

  it('asks the runtimes that report a tool to detect it again, and opens it once it is ready', async () => {
    let signedIn = false;
    availableGroups.push({
      tool: 'gemini',
      modelCount: 1,
      runnerCount: 1,
      status: 'needsSetup',
      statusReason: 'notLoggedIn',
      recommendedCount: 0,
    });
    availableRows.gemini = [
      {
        ...availableRows.claude![0]!,
        tool: 'gemini',
        model: 'gemini-3-pro',
        suggestion: null,
        availability: 'needsSetup',
      },
    ];
    const dev = runner('r1', {
      name: 'dev-2',
      canManage: true,
      canManageTools: true,
      tools: [{ kind: 'gemini', version: '1.4.0', authenticated: false }],
    });
    api.routes['settings/agents/runners'] = () => [dev];
    api.routes['PATCH settings/agents/runners/r1'] = () => {
      signedIn = true;
      return dev;
    };
    api.routes['settings/agents/runners/r1'] = () =>
      signedIn
        ? {
            ...dev,
            tools: [
              {
                kind: 'gemini',
                version: '1.4.0',
                authenticated: true,
                status: 'ready',
              },
            ],
          }
        : dev;
    const routes = api.routes['agents/availableModels']!;
    api.routes['agents/availableModels'] = (request) => {
      if (signedIn) {
        availableGroups[1] = { ...availableGroups[1]!, status: 'available' };
        availableRows.gemini = [
          { ...availableRows.gemini![0]!, availability: 'available' },
        ];
      }
      return routes(request);
    };
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    fireEvent.click(
      await within(sheet).findByTestId('add-agent-source-gemini-header'),
    );
    const fix = within(sheet).getByTestId('add-agent-fix-gemini');
    expect(fix.querySelector('[data-problem="signIn"]')).not.toBeNull();
    // The sign-in command says which machine to run it on.
    await waitFor(() =>
      expect(fix).toHaveTextContent('agents.add.runtime.runOn(name=dev-2)'),
    );
    fireEvent.click(await within(fix).findByTestId('add-agent-recheck-gemini'));
    await waitFor(() =>
      expect(
        callsTo('PATCH', 'settings/agents/runners/r1').map((call) => call.json),
      ).toEqual([{ redetectTools: true }]),
    );
    await waitFor(() =>
      expect(sectionOpen(sheet, 'add-agent-source-gemini')).toBe(true),
    );
    expect(
      within(
        within(sheet).getByTestId('add-agent-model-gemini-3-pro'),
      ).getByRole('checkbox'),
    ).not.toHaveAttribute('aria-disabled', 'true');
    // An available tool offers detecting it again in its toolbar too.
    expect(
      await within(
        within(sheet).getByTestId('add-agent-source-gemini'),
      ).findByTestId('add-agent-recheck-gemini'),
    ).toBeInTheDocument();
  });

  it('tells each tool a new runtime found apart: sign-in, too old, or failed detection', async () => {
    const fresh = runner('r9', {
      name: 'zhou-mbp',
      canManage: true,
      tools: [
        {
          kind: 'claude',
          version: '2.3.1',
          authenticated: false,
          status: 'needsLogin',
          statusReason: 'notLoggedIn',
        },
        {
          kind: 'codex',
          version: '0.20.0',
          authenticated: true,
          status: 'needsLogin',
          statusReason: 'versionTooOld',
        },
        {
          kind: 'gemini',
          version: '1.4.0',
          authenticated: false,
          status: 'failed',
          statusReason: 'timeout',
          statusDetail: 'Handshake timed out after 30 s',
        },
      ],
    });
    let registered = false;
    availableGroups = [];
    availableRows = {};
    granted.add('agents.runners/manage');
    api.routes['settings/agents/runners'] = () => (registered ? [fresh] : []);
    api.routes['settings/agents/runners/r9'] = () => fresh;
    api.routes['POST settings/agents/runners/registrationTokens'] = (
      request,
    ) => {
      registered = true;
      return {
        id: 't1',
        token: 'fgreg_secret',
        trust: 'ownerOnly',
        enabledTools: (request.json as { enabledTools: unknown }).enabledTools,
        slots: 3,
        toolSlots: null,
        expiresAt: '2026-10-01T09:00:00.000Z',
      };
    };
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    const form = await within(sheet).findByTestId('add-agent-runtime-form');
    fireEvent.click(
      within(form).getByRole('button', {
        name: /^agents\.add\.runtime\.moreTools\(count=\d+\)$/u,
      }),
    );
    fireEvent.click(within(form).getByTestId('add-agent-tool-gemini'));
    fireEvent.click(within(form).getByTestId('add-agent-runtime-generate'));
    const result = await within(form).findByTestId(
      'add-agent-runtime-result',
      {},
      { timeout: 8000 },
    );
    const row = (tool: string) =>
      within(result).getByTestId(`add-agent-found-${tool}`);
    expect(row('claude')).toHaveAttribute('data-problem', 'signIn');
    expect(row('claude')).toHaveTextContent('claude');
    expect(row('codex')).toHaveAttribute('data-problem', 'tooOld');
    expect(row('codex')).toHaveTextContent('agents.available.upgradeAdvice');
    expect(row('codex')).not.toHaveTextContent('agents.add.runtime.runOn');
    expect(row('gemini')).toHaveAttribute('data-problem', 'failed');
    expect(row('gemini')).toHaveTextContent('Handshake timed out after 30 s');
    expect(row('gemini')).toHaveTextContent('agents.available.status.failed');
    expect(
      within(result).getByTestId('add-agent-runtime-go'),
    ).toHaveTextContent('agents.add.runtime.later');
  });

  /** Generates the install command in the drawer and lets runtime `r9` connect with `tools`, as `tools()` answers. */
  async function connectRuntime(
    tools: () => RunnerSummary['tools'],
    chosen: readonly string[] = [],
  ) {
    let registered = false;
    availableGroups = [];
    availableRows = {};
    granted.add('agents.runners/manage');
    const reported = () =>
      runner('r9', {
        name: 'zhou-mbp',
        canManage: true,
        canManageTools: true,
        tools: tools(),
      });
    api.routes['settings/agents/runners'] = () =>
      registered ? [reported()] : [];
    api.routes['settings/agents/runners/r9'] = () => reported();
    api.routes['POST settings/agents/runners/registrationTokens'] = (
      request,
    ) => {
      registered = true;
      return {
        id: 't1',
        token: 'fgreg_secret',
        trust: 'ownerOnly',
        enabledTools: (request.json as { enabledTools: unknown }).enabledTools,
        slots: 3,
        toolSlots: null,
        expiresAt: '2026-10-01T09:00:00.000Z',
      };
    };
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    const form = await within(sheet).findByTestId('add-agent-runtime-form');
    for (const tool of chosen)
      fireEvent.click(within(form).getByTestId(`add-agent-tool-${tool}`));
    fireEvent.click(within(form).getByTestId('add-agent-runtime-generate'));
    return { sheet, form };
  }

  it('sums up a runtime whose only tool is too old as needing a fix, not a sign-in', async () => {
    const { sheet, form } = await connectRuntime(
      () => [
        {
          kind: 'codex',
          version: '0.20.0',
          authenticated: true,
          status: 'needsLogin',
          statusReason: 'versionTooOld',
        },
      ],
      ['claude'],
    );
    const result = await within(form).findByTestId(
      'add-agent-runtime-result',
      {},
      { timeout: 8000 },
    );
    expect(result).toHaveTextContent('agents.add.runtime.fixHint');
    expect(result).not.toHaveTextContent('agents.add.runtime.loginHint');
    availableGroups = [
      {
        tool: 'codex',
        modelCount: 0,
        runnerCount: 1,
        status: 'needsSetup',
        statusReason: 'versionTooOld',
        recommendedCount: 0,
      },
    ];
    fireEvent.click(within(result).getByTestId('add-agent-runtime-go'));
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({
        title: 'agents.add.runtime.joinedNoneFix(name=zhou-mbp,needs=Codex)',
      }),
    );
    // "Later" opens the tool's own section, its fix on top.
    await waitFor(() =>
      expect(sectionOpen(sheet, 'add-agent-source-codex')).toBe(true),
    );
    expect(within(sheet).getByTestId('add-agent-fix-codex')).toHaveTextContent(
      'agents.add.why.tooOld',
    );
  });

  it('detects again on a runtime that found none of the chosen tools until one appears with models', async () => {
    let installed = false;
    const { form } = await connectRuntime(() =>
      installed
        ? [
            {
              kind: 'claude',
              version: '2.3.1',
              authenticated: true,
              status: 'ready',
              models: [{ id: 'claude-opus-5-5' }],
            },
          ]
        : [{ kind: 'claude', authenticated: false, status: 'notInstalled' }],
    );
    api.routes['PATCH settings/agents/runners/r9'] = () => {
      installed = true;
      return runner('r9');
    };
    const none = await within(form).findByTestId(
      'add-agent-runtime-none',
      {},
      { timeout: 8000 },
    );
    fireEvent.click(await within(none).findByTestId('add-agent-recheck-codex'));
    await waitFor(() =>
      expect(
        callsTo('PATCH', 'settings/agents/runners/r9').map((call) => call.json),
      ).toEqual([{ redetectTools: true }]),
    );
    const result = await within(form).findByTestId(
      'add-agent-runtime-result',
      {},
      { timeout: 8000 },
    );
    expect(
      within(result).getByTestId('add-agent-found-claude'),
    ).toHaveTextContent('agents.add.runtime.newTool(count=1)');
  });

  it('names only the machines that need signing in when another has the same tool too old', async () => {
    availableGroups.push({
      tool: 'codex',
      modelCount: 1,
      runnerCount: 2,
      status: 'needsSetup',
      statusReason: 'notLoggedIn',
      recommendedCount: 0,
    });
    availableRows.codex = [
      {
        ...availableRows.claude![0]!,
        tool: 'codex',
        model: 'gpt-6-luna',
        suggestion: null,
        availability: 'needsSetup',
      },
    ];
    const listed = [
      { kind: 'codex' as const, version: '0.98.0', authenticated: false },
    ];
    const alpha = runner('ra', { name: 'alpha', tools: listed });
    const beta = runner('rb', { name: 'beta', tools: listed });
    api.routes['settings/agents/runners'] = () => [alpha, beta];
    api.routes['settings/agents/runners/ra'] = () => ({
      ...alpha,
      tools: [
        { ...listed[0]!, status: 'needsLogin', statusReason: 'notLoggedIn' },
      ],
    });
    api.routes['settings/agents/runners/rb'] = () => ({
      ...beta,
      tools: [
        {
          ...listed[0]!,
          version: '0.20.0',
          authenticated: true,
          status: 'needsLogin',
          statusReason: 'versionTooOld',
        },
      ],
    });
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    fireEvent.click(
      await within(sheet).findByTestId('add-agent-source-codex-header'),
    );
    const fix = within(sheet).getByTestId('add-agent-fix-codex');
    await waitFor(() =>
      expect(fix).toHaveTextContent('agents.add.runtime.runOn(name=alpha)'),
    );
    expect(fix).not.toHaveTextContent('beta');
  });

  it('opens an added agent’s settings from its model in the source', async () => {
    availableRows.claude!.push({
      ...availableRows.claude![0]!,
      model: 'claude-sonnet-5',
      agentId: 'sonnet',
      status: 'enabled',
      recommended: true,
    });
    api.routes['agents/chatRoles'] = () => [];
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    const row = await within(sheet).findByTestId('add-agent-added-sonnet');
    expect(row).toHaveTextContent('agents.add.autoAdded');
    expect(row).toHaveTextContent('agents.add.addedTag');
    fireEvent.click(
      within(row).getByRole('button', { name: 'Claude · Sonnet 5' }),
    );
    expect(await screen.findByTestId('agent-detail-page')).toHaveTextContent(
      'Claude · Sonnet 5',
    );
  });

  it('saves a Coding Agent with what it is good at cleared, still enabled', async () => {
    api.routes['agents/chatRoles'] = () => [];
    renderPage(<AgentsPage />);
    await editAgent('sonnet');
    const sheet = await screen.findByTestId('agent-detail-page');
    fireEvent.change(within(sheet).getByTestId('agent-good-at'), {
      target: { value: '' },
    });
    fireEvent.click(within(sheet).getByTestId('agent-detail-save'));
    await waitFor(() =>
      expect(
        callsTo('PATCH', 'agents/sonnet').map((call) => call.json),
      ).toEqual([
        expect.objectContaining({ description: null, enabled: true }),
      ]),
    );
  });

  it('sets and clears the team default Agent from the bar above the list, marking its row', async () => {
    let defaultAgentId: string | null = 'sonnet';
    api.routes['settings/agents/chatSettings'] = () => ({ defaultAgentId });
    api.routes['PATCH agents/chatSettings'] = (request) => {
      defaultAgentId = (request.json as { defaultAgentId: string | null })
        .defaultAgentId;
      return { defaultAgentId };
    };
    agents = [
      ...agents,
      chatAgent('flash'),
      chatAgent('limited', { chatRoles: ['admin'] }),
    ];
    renderPage(<AgentsPage />);
    const row = await screen.findByTestId('agent-sonnet');
    expect(
      await within(row).findByTestId('agent-team-default'),
    ).toHaveTextContent('agents.teamDefault.badge');
    await userEvent.click(screen.getByTestId('agents-team-default-select'));
    const listbox = await screen.findByRole('listbox');
    // Only enabled agents every member may chat with: not the disabled one, nor the one limited to roles.
    expect(
      within(listbox)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      'agents.teamDefault.none',
      'Claude · Sonnet 5',
      'OpenCode · Kimi K2',
      'DeepSeek · flash',
    ]);
    await userEvent.click(
      within(listbox).getByRole('option', { name: 'DeepSeek · flash' }),
    );
    await waitFor(() =>
      expect(
        callsTo('PATCH', 'agents/chatSettings').map((call) => call.json),
      ).toEqual([{ defaultAgentId: 'flash' }]),
    );
    expect(toasts.at(-1)?.title).toBe('agents.teamDefault.saved');
    await waitFor(() =>
      expect(
        within(screen.getByTestId('agent-flash')).getByTestId(
          'agent-team-default',
        ),
      ).toBeInTheDocument(),
    );
    expect(
      within(screen.getByTestId('agent-sonnet')).queryByTestId(
        'agent-team-default',
      ),
    ).toBeNull();
    await userEvent.click(screen.getByTestId('agents-team-default-select'));
    await userEvent.click(
      await screen.findByRole('option', { name: 'agents.teamDefault.none' }),
    );
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/chatSettings').at(-1)?.json).toEqual({
        defaultAgentId: null,
      }),
    );
  });

  it('shows the team default Agent to who only reads agents, unchangeable', async () => {
    granted.delete('agents.agents/manage');
    api.routes['settings/agents/chatSettings'] = () => ({
      defaultAgentId: 'sonnet',
    });
    renderPage(<AgentsPage />);
    const select = await screen.findByTestId('agents-team-default-select');
    expect(select).toHaveTextContent('Claude · Sonnet 5');
    expect(select).toBeDisabled();
  });

  it('keeps portal grants while replacing operations with safe reads and shows human-only actions disabled in place', async () => {
    api.routes['agents/actions'] = () => [
      { key: 'deals/view', group: 'deals', surface: 'app' },
      { key: 'site/view', group: 'site', surface: 'portal.site' },
      {
        key: 'system/manage',
        group: 'system',
        surface: 'settings',
        grantable: false,
        reason: { key: 'Only people manage the system' },
      },
      { key: 'logs/read', group: 'logs', surface: 'settings' },
      { key: 'logs/manage', group: 'logs', surface: 'settings' },
    ];
    api.routes['agents/chatRoles'] = () => [];
    renderPage(<AgentsPage />);
    await editAgent('sonnet');
    const form = within(await screen.findByTestId('agent-detail-page'));
    await userEvent.click(form.getByTestId('agent-tab-permissions'));
    const matrix = within(await form.findByTestId('agent-action-matrix'));
    expect(
      matrix.getByRole('tab', { name: 'settings.permissionEditor.objectsTab' }),
    ).toBeVisible();
    await userEvent.click(
      matrix.getByRole('tab', { name: 'actionEditor.portals' }),
    );
    await userEvent.click(
      await matrix.findByRole('checkbox', { name: 'view' }),
    );
    await userEvent.click(
      matrix.getByRole('tab', {
        name: 'settings.permissionEditor.settingsTab',
      }),
    );
    // Configurable rows come before all-human-only rows.
    const settingHeadings = matrix
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent);
    expect(settingHeadings).toEqual(['logs', 'system']);
    expect(matrix.getByRole('checkbox', { name: 'read' })).not.toBeChecked();
    const manageBoxes = matrix.getAllByRole('checkbox', { name: 'manage' });
    expect(manageBoxes).toHaveLength(2);
    expect(manageBoxes[0]).not.toHaveAttribute('aria-disabled', 'true');
    expect(manageBoxes[1]).toHaveAttribute('aria-disabled', 'true');
    const humanOnlyTag = matrix.getByRole('button', {
      name: 'settings.permissionEditor.humanOnly',
    });
    expect(humanOnlyTag.textContent).toBe('');
    await userEvent.click(humanOnlyTag);
    const tooltip = await screen.findByText('Only people manage the system', {
      selector: '[data-slot="tooltip-content"] *',
    });
    expect(tooltip.closest('[data-slot="tooltip-content"]')).toBeVisible();
    await userEvent.click(manageBoxes[0]!);
    // Apply opsReadOnly preset from KeyQuickBar template menu.
    await userEvent.click(
      matrix.getByRole('combobox', {
        name: 'settings.keyPermissions.template',
      }),
    );
    await userEvent.click(
      await screen.findByRole('option', {
        name: 'actionEditor.templates.opsReadOnly',
      }),
    );
    expect(manageBoxes[0]).not.toBeChecked();
    expect(manageBoxes[1]).not.toBeChecked();
    expect(matrix.getByRole('checkbox', { name: 'read' })).toBeChecked();
    await userEvent.click(form.getByTestId('agent-detail-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/sonnet')[0]?.json).toMatchObject({
        actions: ['site/view', 'logs/read'],
      }),
    );
  });

  it('lists System settings in the settings menu’s order and under its parents, found by them, the rest after', async () => {
    api.routes['agents/actions'] = () => [
      { key: 'logs/read', group: 'logs', surface: 'settings' },
      {
        key: 'system/manage',
        group: 'system',
        surface: 'settings',
        grantable: false,
        reason: { key: 'Only people manage the system' },
      },
      { key: 'models/view', group: 'models', surface: 'settings' },
      {
        key: 'skills/view',
        group: 'skills',
        surface: 'settings',
        pages: ['settings.skills'],
      },
      { key: 'users/view', group: 'users', surface: 'settings' },
    ];
    api.routes['agents/chatRoles'] = () => [];
    settingsMenu.slots = [
      { id: 'admin:users', label: 'Users', resources: ['users'] },
      {
        id: 'admin:roles',
        label: 'Roles',
        parentPath: ['Roles & permissions'],
        resources: ['system'],
      },
      {
        id: 'admin:models',
        label: 'Model services',
        parentPath: ['AI'],
        resources: ['models'],
      },
      {
        id: 'admin:skills',
        label: 'Skills',
        parentPath: ['AI'],
        resources: ['skills'],
      },
    ];
    renderPage(<AgentsPage />);
    await editAgent('sonnet');
    const form = within(await screen.findByTestId('agent-detail-page'));
    await userEvent.click(form.getByTestId('agent-tab-permissions'));
    const matrix = within(await form.findByTestId('agent-action-matrix'));
    await userEvent.click(
      matrix.getByRole('tab', {
        name: 'settings.permissionEditor.settingsTab',
      }),
    );
    const rows = () =>
      matrix
        .getAllByRole('heading', { level: 3 })
        .map((heading) => [
          heading.previousElementSibling?.textContent ?? null,
          heading.textContent,
        ]);
    // A row the menu has keeps its place even with nothing an agent may set; a group no row sets follows.
    expect(rows()).toEqual([
      [null, 'Users'],
      ['Roles & permissions', 'Roles'],
      ['AI', 'Model services'],
      ['AI', 'Skills'],
      [null, 'logs'],
    ]);
    expect(matrix.getByRole('checkbox', { name: 'manage' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    // Every settings action the agent catalog lists is placed, with the pages that use it, whatever the person may grant.
    expect(settingsMenu.resources).toEqual([
      { id: 'logs', actions: ['read'] },
      { id: 'system', actions: ['manage'] },
      { id: 'models', actions: ['view'] },
      { id: 'skills', actions: ['view'], pages: ['settings.skills'] },
      { id: 'users', actions: ['view'] },
    ]);
    await userEvent.type(matrix.getAllByRole('textbox').at(-1)!, 'AI');
    expect(rows()).toEqual([
      ['AI', 'Model services'],
      ['AI', 'Skills'],
    ]);
    await userEvent.click(
      matrix.getAllByRole('checkbox', { name: 'view' })[0]!,
    );
    await userEvent.click(form.getByTestId('agent-detail-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/sonnet')[0]?.json).toMatchObject({
        actions: ['models/view'],
      }),
    );
  });

  it('switches between caller_business and custom scopes and hides empty portals tab', async () => {
    api.routes['agents/actions'] = () => [
      { key: 'deals/view', group: 'deals', surface: 'app' },
      { key: 'logs/read', group: 'logs', surface: 'settings' },
    ];
    api.routes['agents/chatRoles'] = () => [];
    renderPage(<AgentsPage />);
    await editAgent('sonnet');
    const page = within(await screen.findByTestId('agent-detail-page'));
    await userEvent.click(page.getByTestId('agent-tab-permissions'));
    const matrix = within(await page.findByTestId('agent-action-matrix'));
    // No portal actions in catalog -> no Multi-portal tab rendered.
    expect(
      matrix.queryByRole('tab', { name: 'actionEditor.portals' }),
    ).toBeNull();
    // Switch to caller_business -> hides custom matrix and saves actionScope.
    await userEvent.click(page.getByTestId('agent-scope-caller-business'));
    expect(page.queryByTestId('agent-action-matrix')).toBeNull();
    await userEvent.click(page.getByTestId('agent-detail-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/sonnet')[0]?.json).toMatchObject({
        actionScope: 'caller_business',
      }),
    );
  });

  it('prunes stale or non-grantable action keys on edit while keeping valid portal grants and the baseline expectedRevision across background refreshes', async () => {
    const initial = agent('sonnet', {
      name: 'Claude · Sonnet 5',
      revision: 2,
      actions: ['legacy.ext/run', 'system/manage', 'site/view'],
    });
    const remote = agent('sonnet', {
      name: 'Updated remotely',
      revision: 3,
      actions: ['legacy.ext/run', 'system/manage', 'site/view'],
    });
    agents = [initial];
    let currentDetail = initial;
    api.routes['settings/agents/sonnet'] = () => currentDetail;
    api.routes['agents/actions'] = () => [
      { key: 'deals/view', group: 'deals', surface: 'app' },
      { key: 'site/view', group: 'site', surface: 'portal.site' },
      {
        key: 'system/manage',
        group: 'system',
        surface: 'settings',
        grantable: false,
      },
    ];
    api.routes['agents/chatRoles'] = () => [];
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    renderPage(<AgentsPage />, client);
    await editAgent('sonnet');
    const page = within(await screen.findByTestId('agent-detail-page'));
    await userEvent.click(page.getByTestId('agent-tab-permissions'));
    const matrix = within(await page.findByTestId('agent-action-matrix'));
    await userEvent.click(matrix.getByRole('checkbox', { name: 'view' }));

    // A background detail refetch with a newer revision arrives while the user has unsaved edits.
    currentDetail = remote;
    await client.invalidateQueries();
    await waitFor(() =>
      expect(
        page.getByRole('heading', { level: 1, name: 'Updated remotely' }),
      ).toBeVisible(),
    );

    await userEvent.click(page.getByTestId('agent-detail-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/sonnet')[0]?.json).toMatchObject({
        expectedRevision: 2,
        actions: ['site/view', 'deals/view'],
      }),
    );
  });

  it('allows checking grantable actions independently when a resource has a human-only view or risky read-* action, and ignores stale non-grantable keys for risky warnings', async () => {
    agents = [
      agent('sonnet', {
        name: 'Claude · Sonnet 5',
        actionScope: 'caller_business',
        actions: ['vault/view'],
      }),
    ];
    api.routes['agents/actions'] = () => [
      {
        key: 'vault/view',
        group: 'vault',
        surface: 'settings',
        grantable: false,
        reason: { key: 'Only people inspect vault' },
      },
      { key: 'vault/rotate', group: 'vault', surface: 'settings' },
      {
        key: 'apps/read-secrets',
        group: 'apps',
        surface: 'app',
        risk: 'high',
      },
      { key: 'apps/read-status', group: 'apps', surface: 'app' },
    ];
    api.routes['agents/chatRoles'] = () => [];
    renderPage(<AgentsPage />);
    await editAgent('sonnet');
    const page = within(await screen.findByTestId('agent-detail-page'));
    await userEvent.click(page.getByTestId('agent-tab-permissions'));

    // Switching caller_business -> custom with only a stale non-grantable settings key does not warn as risky.
    await userEvent.click(page.getByTestId('agent-scope-custom'));
    expect(page.getByTestId('agent-detail-save-bar')).toHaveTextContent(
      'agents.detail.unsaved',
    );
    expect(page.getByTestId('agent-detail-save-bar')).not.toHaveTextContent(
      'agents.detail.unsavedRisky',
    );

    const matrix = within(await page.findByTestId('agent-action-matrix'));
    // Checking apps/read-status is not blocked by the high-risk apps/read-secrets action in the same group.
    await userEvent.click(
      matrix.getByRole('checkbox', { name: 'read-status' }),
    );
    expect(matrix.getByRole('checkbox', { name: 'read-status' })).toBeChecked();
    expect(
      matrix.getByRole('checkbox', { name: 'read-secrets' }),
    ).not.toBeChecked();

    // Checking vault/rotate is not blocked by the human-only vault/view action in the same group.
    await userEvent.click(
      matrix.getByRole('tab', {
        name: 'settings.permissionEditor.settingsTab',
      }),
    );
    await userEvent.click(matrix.getByRole('checkbox', { name: 'rotate' }));
    expect(matrix.getByRole('checkbox', { name: 'rotate' })).toBeChecked();
    await userEvent.click(page.getByTestId('agent-detail-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/sonnet')[0]?.json).toMatchObject({
        actionScope: 'custom',
        actions: ['apps/read-status', 'vault/rotate'],
      }),
    );
  });

  it('opens an agent’s settings by clicking its row, asks before leaving with changes, and supports discarding changes', async () => {
    api.routes['agents/chatRoles'] = () => [];
    api.routes['agents/actions'] = () => [
      { key: 'deals/view', group: 'deals', surface: 'app' },
      { key: 'deals/delete', group: 'deals', surface: 'app', risk: 'high' },
    ];
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByText('Claude · Sonnet 5'));
    const sheet = await screen.findByTestId('agent-detail-page');
    expect(within(sheet).queryByTestId('agent-detail-save-bar')).toBeNull();
    fireEvent.change(within(sheet).getByTestId('agent-good-at'), {
      target: { value: 'Something else' },
    });
    expect(
      within(sheet).getByTestId('agent-detail-save-bar'),
    ).toHaveTextContent('agents.detail.unsaved');
    fireEvent.click(screen.getByTestId('breadcrumb-agents'));
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', {
        name: 'unsavedChanges.keepEditing',
      }),
    );
    expect(within(sheet).getByTestId('agent-good-at')).toHaveValue(
      'Something else',
    );
    // Adding a high-risk permission switches the sticky save bar to the risky notice once confirmed.
    await userEvent.click(within(sheet).getByTestId('agent-tab-permissions'));
    const matrix = within(
      await within(sheet).findByTestId('agent-action-matrix'),
    );
    await userEvent.click(matrix.getByRole('checkbox', { name: /delete/i }));
    const riskyConfirm = await screen.findByRole('alertdialog');
    await userEvent.click(
      within(riskyConfirm).getByRole('button', {
        name: 'settings.permissionEditor.confirmRiskyAction',
      }),
    );
    expect(
      within(sheet).getByTestId('agent-detail-save-bar'),
    ).toHaveTextContent('agents.detail.unsavedRisky');
    // Discard restores the saved draft and hides the save bar.
    await userEvent.click(within(sheet).getByTestId('agent-detail-discard'));
    expect(within(sheet).queryByTestId('agent-detail-save-bar')).toBeNull();
    await userEvent.click(within(sheet).getByTestId('agent-tab-basic'));
    expect(within(sheet).getByTestId('agent-good-at')).toHaveValue(
      'Small changes',
    );
  });

  it('offers the model default once when the model lists the provider default too', async () => {
    agents = [
      ...agents,
      chatAgent('flash', {
        effort: 'provider-default',
        efforts: ['provider-default', 'none', 'low'],
      }),
    ];
    api.routes['agents/chatRoles'] = () => [];
    renderPage(<AgentsPage />);
    expect(await screen.findByTestId('agent-flash')).toHaveTextContent(
      'agents.effortModelDefault',
    );
    await editAgent('flash');
    const sheet = await screen.findByTestId('agent-detail-page');
    await userEvent.click(
      within(sheet).getByRole('combobox', { name: 'agents.columns.effort' }),
    );
    expect(
      (await screen.findAllByRole('option')).map((item) => item.textContent),
    ).toEqual([
      'agents.effortModelDefault',
      'agents.effort.none',
      'agents.effort.low',
    ]);
  });

  it('refuses to save an agent whose name was cleared', async () => {
    api.routes['agents/chatRoles'] = () => [];
    renderPage(<AgentsPage />);
    await editAgent('sonnet');
    const sheet = await screen.findByTestId('agent-detail-page');
    fireEvent.change(within(sheet).getByTestId('agent-name'), {
      target: { value: '  ' },
    });
    // The page words the problem itself; the browser's own message would come first and in the browser's language.
    expect(
      (within(sheet).getByTestId('agent-name') as HTMLInputElement).form,
    ).toHaveProperty('noValidate', true);
    fireEvent.click(within(sheet).getByTestId('agent-detail-save'));
    expect(
      await within(sheet).findByText('agents.settings.nameRequired'),
    ).toBeInTheDocument();
    expect(within(sheet).getByTestId('agent-name')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(callsTo('PATCH', 'agents/sonnet')).toHaveLength(0);
  });

  it('tests a Chat Agent’s connection only for who manages model services, in words on failure', async () => {
    agents = [...agents, chatAgent('flash')];
    api.routes['agents/chatRoles'] = () => [];
    api.routes['POST agents/checkConnection'] = () => {
      throw new FakeApiError(403);
    };
    const { unmount } = renderPage(<AgentsPage />);
    await editAgent('flash');
    let sheet = await screen.findByTestId('agent-detail-page');
    expect(within(sheet).queryByTestId('agent-test-connection')).toBeNull();
    unmount();
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    await editAgent('flash');
    sheet = await screen.findByTestId('agent-detail-page');
    fireEvent.click(within(sheet).getByTestId('agent-test-connection'));
    expect(
      await within(sheet).findByText(
        'agents.source.testFailed(message=common.forbidden)',
      ),
    ).toBeInTheDocument();
  });

  it('holds back web search for a Chat Agent whose model cannot search', async () => {
    agents = [...agents, chatAgent('flash')];
    api.routes['agents/chatRoles'] = () => [];
    api.routes['settings/agents/models'] = () => [
      {
        ...deepseek,
        models: [
          {
            value: 'flash',
            label: 'flash',
            kind: 'chat',
            dimensions: null,
            capabilities: { webSearch: false },
          },
        ],
      },
    ];
    renderPage(<AgentsPage />);
    await editAgent('flash');
    const sheet = await screen.findByTestId('agent-detail-page');
    await waitFor(() =>
      expect(within(sheet).getByTestId('agent-web-search')).toHaveAttribute(
        'aria-disabled',
        'true',
      ),
    );
    expect(
      within(sheet).getByTestId('agent-web-search-hint'),
    ).toHaveTextContent('agents.settings.webSearchUnsupported');
    // Saving another change saves web search off, as the switch shows it, not the stored "on".
    api.routes['PATCH agents/flash'] = () => chatAgent('flash');
    fireEvent.change(within(sheet).getByTestId('agent-good-at'), {
      target: { value: 'Quick answers' },
    });
    fireEvent.click(within(sheet).getByTestId('agent-detail-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/flash')[0]?.json).toEqual(
        expect.objectContaining({
          description: 'Quick answers',
          webSearch: false,
        }),
      ),
    );
  });

  it('enables a disabled Chat Agent without changing its service for who cannot manage model services', async () => {
    agents = [
      ...agents,
      chatAgent('gone', { status: 'disabled', revision: 2 }),
      chatAgent('reasoner', { status: 'disabled', revision: 4 }),
    ];
    granted.add('agents.services/read');
    api.routes['agents/services'] = () => [deepseek];
    api.routes['PATCH agents/reasoner'] = () =>
      chatAgent('reasoner', { revision: 5 });
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    const source = await within(sheet).findByTestId(
      'add-agent-source-deepseek',
    );
    fireEvent.click(
      within(
        await within(source).findByTestId('add-agent-disabled-gone'),
      ).getByRole('checkbox'),
    );
    fireEvent.click(
      within(
        await within(source).findByTestId('add-agent-disabled-reasoner'),
      ).getByRole('checkbox'),
    );
    fireEvent.click(within(sheet).getByTestId('add-agent-submit'));
    await waitFor(() =>
      expect(toasts.at(-1)?.title).toContain(
        'agents.add.serviceManageRequired',
      ),
    );
    // The model the service still offers is enabled; the gone one is not offered again without the permission.
    expect(callsTo('PATCH', 'agents/services/deepseek')).toHaveLength(0);
    expect(
      callsTo('PATCH', 'agents/reasoner').map((call) => call.json),
    ).toEqual([{ enabled: true, expectedRevision: 4 }]);
    expect(callsTo('PATCH', 'agents/gone')).toHaveLength(0);
  });

  it('offers detecting tools again only on runtimes whose tools the person manages', async () => {
    availableGroups.push({
      tool: 'gemini',
      modelCount: 1,
      runnerCount: 1,
      status: 'needsSetup',
      statusReason: 'notLoggedIn',
      recommendedCount: 0,
    });
    availableRows.gemini = [
      {
        ...availableRows.claude![0]!,
        tool: 'gemini',
        model: 'gemini-3-pro',
        suggestion: null,
        availability: 'needsSetup',
      },
    ];
    api.routes['settings/agents/runners'] = () => [
      runner('r1', {
        name: 'dev-2',
        canManage: true,
        canManageTools: false,
        tools: [{ kind: 'gemini', version: '1.4.0', authenticated: false }],
      }),
    ];
    renderPage(<AgentsPage />);
    const sheet = await openAdd('coding');
    await within(sheet).findByTestId('add-agent-source-gemini');
    expect(within(sheet).queryByTestId('add-agent-recheck-gemini')).toBeNull();
  });

  it('asks before closing Add agent with checked models, and keeps them on Keep editing', async () => {
    api.routes['agents/services'] = () => [deepseek];
    granted.add('agents.services/read');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    const source = await within(sheet).findByTestId(
      'add-agent-source-deepseek',
    );
    const model = await within(source).findByTestId('add-agent-model-reasoner');
    fireEvent.click(within(model).getByRole('checkbox'));
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', {
        name: 'unsavedChanges.keepEditing',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(within(model).getByRole('checkbox')).toBeChecked();
    fireEvent.keyDown(document.activeElement ?? sheet, { key: 'Escape' });
    fireEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'unsavedChanges.discard',
      }),
    );
    await waitFor(() => expect(screen.queryByTestId('add-agent')).toBeNull());
  });

  it('asks before closing Add agent with a typed service key', async () => {
    api.routes['agents/services'] = () => [];
    api.routes['agents/modelProviders'] = () => [
      {
        name: 'deepseek',
        title: 'DeepSeek',
        defaultBaseUrl: 'https://api.deepseek.com',
        keyRequired: true,
        kinds: ['chat'],
      },
    ];
    granted.add('agents.services/read');
    granted.add('agents.services/manage');
    renderPage(<AgentsPage />);
    const sheet = await openAdd();
    const form = await within(sheet).findByTestId('add-agent-service-form');
    fireEvent.change(within(form).getByTestId('add-agent-service-key'), {
      target: { value: 'sk-typed' },
    });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'actions.cancel' }),
    );
    fireEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'unsavedChanges.keepEditing',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(within(form).getByTestId('add-agent-service-key')).toHaveValue(
      'sk-typed',
    );
  });

  it('says the team default could not be read and offers retrying, instead of showing None', async () => {
    let fail = true;
    api.routes['settings/agents/chatSettings'] = () => {
      if (fail) throw new FakeApiError(500);
      return { defaultAgentId: 'sonnet' };
    };
    renderPage(<AgentsPage />);
    const error = await screen.findByTestId('agents-team-default-error');
    expect(error).toHaveTextContent('agents.teamDefault.loadFailed');
    expect(screen.queryByTestId('agents-team-default-select')).toBeNull();
    fail = false;
    fireEvent.click(
      within(error).getByRole('button', { name: 'common.retry' }),
    );
    expect(
      await screen.findByTestId('agents-team-default-select'),
    ).toHaveTextContent('Claude · Sonnet 5');
  });

  it('says in words that the team default must be changed before it is deleted', async () => {
    agents = [...agents, chatAgent('flash')];
    api.routes['settings/agents/chatSettings'] = () => ({
      defaultAgentId: 'flash',
    });
    api.routes['DELETE agents/flash'] = () => {
      throw new FakeApiError(400, 'INVALID_REQUEST', {
        error: { metadata: { reason: 'AGENT_TEAM_DEFAULT' } },
      });
    };
    renderPage(<AgentsPage />);
    const menu = await openMenu('flash');
    await userEvent.click(
      within(menu).getByRole('menuitem', { name: 'agents.settings.delete' }),
    );
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'agents.settings.delete',
      }),
    );
    await waitFor(() =>
      expect(toasts.at(-1)?.title).toBe('errors.AGENT_TEAM_DEFAULT'),
    );
    expect(screen.getByTestId('agent-flash')).toBeInTheDocument();
  });
});
