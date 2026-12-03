/**
 * The Agent page, read-only (`docs/agents-config.md`): agents filtered by state (enabled by default, disabled shown
 * alongside once toggled on), type and search, each marked with where it is defined; one opened read-only with
 * "Copy configuration" (`agent-dialog.tsx`); the configuration's problems above the list, an example when nothing is
 * configured, "Export as configuration" for who manages agents (`config-panel.tsx`) and the models runtimes report,
 * each copied as configuration (`reported-models.tsx`).
 */
import {
  fireEvent,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { vi } from 'vitest';

import type {
  AgentView,
  AvailableModel,
  AvailableModelGroup,
} from '../../shared/agents.js';
import {
  callsTo,
  clientMocks,
  granted,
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

const { default: AgentsPage } =
  await import('../../client/pages/agents/index.js');
const { useNotify } = await import('../../client/hooks/use-notify.js');

const writeText = vi.fn(async (_text: string) => undefined);
beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });
});
afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard');
});

let agents: AgentView[] = [];
let availableGroups: AvailableModelGroup[] = [];
let availableRows: Record<string, AvailableModel[]> = {};

let configProblems: { path: string; message: string; level: string }[] = [];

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
    configProblems = [];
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
      agents: () => agents,
      'agents/configStatus': () => ({
        problems: configProblems,
        agentsConfigured: true,
        servicesConfigured: true,
        legacyDatabase: true,
      }),
      'agents/configExport': () => ({
        yaml: 'agents:\n  agents:\n    sonnet:\n      coding: { tool: claude, model: claude-sonnet-5 }\n',
      }),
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
          return { data, meta: { total: data.length, page: 1, pageSize: 18 } };
        }
        const rows = matchingRows(tool);
        const page = Number(request.query.page ?? 1);
        const pageSize = Number(request.query.pageSize ?? 50);
        return {
          data: rows.slice((page - 1) * pageSize, page * pageSize),
          meta: { total: rows.length, page, pageSize },
        };
      },
    });
  });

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
    expect(screen.queryByTestId('agents-team-default')).toBeNull();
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
      ...overrides,
    });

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
    fireEvent.change(screen.getByTestId('agents-search'), {
      target: { value: 'quick' },
    });
    await waitFor(() =>
      expect(screen.queryByTestId('agent-sonnet')).not.toBeInTheDocument(),
    );
    expect(screen.getByTestId('agent-flash')).toBeInTheDocument();
  });

  it('marks where each agent is defined, and offers no way to add, change or delete one', async () => {
    agents = [
      { ...agents[0]!, definedBy: 'config' },
      { ...agents[1]!, definedBy: 'database' },
      agents[2]!,
    ];
    granted.add('agents.agents/manage');
    renderPage(<AgentsPage />);
    const sonnet = await screen.findByTestId('agent-sonnet');
    expect(within(sonnet).getByTestId('agent-defined-by')).toHaveTextContent(
      'agents.config.fromConfig',
    );
    expect(
      within(screen.getByTestId('agent-kimi')).getByTestId('agent-defined-by'),
    ).toHaveTextContent('agents.config.fromDatabase');
    expect(screen.getByTestId('agent-view-sonnet')).toBeInTheDocument();
    expect(screen.queryByTestId('agent-edit-sonnet')).toBeNull();
    expect(screen.queryByTestId('agents-available-open')).toBeNull();
  });

  it('opens an agent read-only and copies it as configuration', async () => {
    agents[0] = {
      ...agents[0]!,
      definedBy: 'config',
      configKey: 'reviewer',
      nameText: {
        key: 'Reviewer',
        ns: '',
        values: { 'en-US': 'Reviewer', 'zh-CN': '评审' },
      },
      toolPolicy: { permissionMode: 'plan' },
      chatRoles: ['dev'],
    };
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agent-view-sonnet'));
    const sheet = await screen.findByTestId('agent-dialog');
    expect(within(sheet).getByTestId('agent-summary')).toHaveTextContent(
      'agents.config.readOnlyHint',
    );
    expect(within(sheet).getByTestId('agent-good-at')).toBeDisabled();
    expect(within(sheet).getByTestId('agent-name')).toBeDisabled();
    expect(within(sheet).getByTestId('agent-dialog-model').textContent).toBe(
      'claude-sonnet-5',
    );
    expect(within(sheet).getByTestId('agent-permission-plan')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(sheet).queryByTestId('agent-dialog-save')).toBeNull();
    expect(within(sheet).queryByTestId('agent-delete')).toBeNull();
    fireEvent.click(within(sheet).getByTestId('agent-copy-config'));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]![0]).toBe(
      [
        'reviewer:',
        '  coding: { tool: "claude", model: "claude-sonnet-5" }',
        '  name:',
        '    en-US: "Reviewer"',
        '    zh-CN: "评审"',
        '  description: "Small changes"',
        '  effort: medium',
        '  permissionMode: plan',
        '  chatRoles: ["dev"]',
        '  enabled: true',
        '',
      ].join('\n'),
    );
    await waitFor(() =>
      expect(toasts.at(-1)).toMatchObject({ type: 'success' }),
    );
  });

  it('says an earlier version’s agent is only read until it is exported', async () => {
    agents = [...agents, chatAgent('flash', { definedBy: 'database' })];
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agent-view-flash'));
    const sheet = await screen.findByTestId('agent-dialog');
    expect(within(sheet).getByTestId('agent-summary')).toHaveTextContent(
      'agents.config.legacyHint',
    );
    expect(within(sheet).getByTestId('agent-dialog-source')).toHaveTextContent(
      'DeepSeek',
    );
    expect(within(sheet).getByTestId('agent-web-search')).toHaveAttribute(
      'data-disabled',
    );
    expect(within(sheet).queryByTestId('agent-permission-plan')).toBeNull();
  });

  it('shows the configuration’s problems above the list', async () => {
    configProblems = [
      {
        path: 'agents.agents.daily.chat.service',
        message: 'Unknown model service "nope"',
        level: 'warning',
      },
    ];
    renderPage(<AgentsPage />);
    const banner = await screen.findByTestId('agents-config-problems');
    expect(banner).toHaveTextContent('agents.config.problemsTitle');
    expect(banner).toHaveTextContent('agents.agents.daily.chat.service');
    expect(banner).toHaveTextContent('Unknown model service "nope"');
  });

  it('offers an example configuration when there is no agent at all', async () => {
    agents = [];
    renderPage(<AgentsPage />);
    const empty = await screen.findByTestId('agents-empty');
    expect(empty).toHaveTextContent('agents.config.emptyTitle');
    expect(empty).toHaveTextContent('modelServices:');
    expect(empty).toHaveTextContent('defaultAgent: daily');
  });

  it('exports the agents in use as configuration, for who manages agents only', async () => {
    const { unmount } = renderPage(<AgentsPage />);
    await screen.findByTestId('agent-sonnet');
    expect(screen.queryByTestId('agents-config-export')).toBeNull();
    unmount();
    granted.add('agents.agents/manage');
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-config-export'));
    const yaml = await screen.findByTestId('agents-config-yaml');
    expect(yaml).toHaveTextContent('coding: { tool: claude');
    expect(callsTo('GET', 'agents/configExport')).toHaveLength(1);
  });

  it('lists the models runtimes report, each without an agent copied as configuration', async () => {
    availableRows.claude = [
      ...availableRows.claude!,
      {
        ...availableRows.claude![0]!,
        model: 'claude-sonnet-5',
        agentId: 'sonnet',
      },
    ];
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-reported-open'));
    const sheet = await screen.findByTestId('reported-models');
    expect(
      await within(sheet).findByTestId('reported-group-claude'),
    ).toHaveTextContent('agents.reported.runners');
    expect(
      within(sheet).getByTestId('reported-model-claude-claude-sonnet-5'),
    ).toHaveTextContent('agents.reported.declared');
    fireEvent.click(
      within(sheet).getByTestId('reported-model-copy-claude-claude-opus-5-5'),
    );
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]![0]).toBe(
      [
        'claude-claude-opus-5-5:',
        '  coding: { tool: "claude", model: "claude-opus-5-5" }',
        '  description: "Designs, architecture, hard investigations and reviews of important changes."',
        '',
      ].join('\n'),
    );
  });
});
