/**
 * The Agent page: agents filtered by state (enabled by default, disabled shown alongside once toggled on), an
 * enabled or disabled one edited (`agent-dialog.tsx`), only readable for who does not manage agents; one or several
 * models added by ticking them in the add-machine-agents dialog, each with what it is good at (`add-machine/`).
 */
import {
  act,
  fireEvent,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { QueryClient } from '@tanstack/react-query';

import { agentsKeys } from '../../client/api/keys.js';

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

let agents: AgentView[] = [];
let availableGroups: AvailableModelGroup[] = [];
let availableRows: Record<string, AvailableModel[]> = {};

async function chooseTemplate(container: HTMLElement, template: string) {
  const user = userEvent.setup();
  await user.click(
    within(container).getByRole('button', { name: 'goodAtTemplates.fill' }),
  );
  await user.click(
    await screen.findByRole('menuitem', {
      name: `goodAtTemplates.${template}`,
    }),
  );
}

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
  });

  it('lists the enabled agents, and the disabled ones under Disabled', async () => {
    renderPage(<AgentsPage />);
    const rows = await screen.findAllByTestId(/^agent-(sonnet|kimi|old)$/u);
    expect(rows.map((row) => row.dataset.state)).toEqual([
      'enabled',
      'unreported',
    ]);
    expect(screen.queryByTestId('agent-old')).not.toBeInTheDocument();
    // Who may chat with each: everyone until limited to roles.
    expect(
      within(screen.getByTestId('agent-sonnet')).getByTestId(
        'agent-chat-roles-cell',
      ),
    ).toHaveTextContent('agents.chatRoles.everyone');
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
    fireEvent.click(await screen.findByTestId('agent-edit-sonnet'));
    const dialog = await screen.findByTestId('agent-dialog');
    fireEvent.change(within(dialog).getByTestId('agent-good-at'), {
      target: { value: 'Updated description' },
    });
    fireEvent.click(within(dialog).getByTestId('agent-dialog-save'));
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
    fireEvent.click(screen.getByTestId('agent-edit-kimi'));
    const dialog = await screen.findByTestId('agent-dialog');
    expect(within(dialog).getByTestId('agent-dialog-model').textContent).toBe(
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
    fireEvent.click(await screen.findByTestId('agent-edit-sonnet'));
    const dialog = await screen.findByTestId('agent-dialog');
    expect(within(dialog).getByTestId('agent-dialog-model').textContent).toBe(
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
      fireEvent.click(await screen.findByTestId('agent-edit-sonnet'));
      const saved = {
        ...agents[0]!,
        description: 'Saved immediately',
        revision: 2,
      };
      api.routes['PATCH agents/sonnet'] = () => saved;
      let finishRefresh!: (value: AgentView[]) => void;
      api.routes.agents = () =>
        new Promise<AgentView[]>((resolve) => {
          finishRefresh = resolve;
        });
      fireEvent.change(screen.getByTestId('agent-good-at'), {
        target: { value: saved.description },
      });
      fireEvent.click(screen.getByTestId('agent-dialog-save'));
      await waitFor(() =>
        expect(screen.queryByTestId('agent-good-at')).not.toBeInTheDocument(),
      );
      expect(client.isFetching({ queryKey: agentsKeys.agents })).toBe(1);
      fireEvent.click(screen.getByTestId('agent-edit-sonnet'));
      expect(await screen.findByTestId('agent-good-at')).toHaveValue(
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
      fireEvent.click(screen.getByTestId('agent-dialog-save'));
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
      fireEvent.click(await screen.findByTestId('agent-edit-sonnet'));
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
      api.routes.agents = () =>
        new Promise<AgentView[]>((resolve) => {
          finishStale = resolve;
        });
      void client.invalidateQueries({ queryKey: agentsKeys.agents });
      // The runner agents' list only; the model API agents are read apart (`include=online`).
      await waitFor(() =>
        expect(
          callsTo('GET', 'agents').filter((call) => !call.query?.include),
        ).toHaveLength(2),
      );
      const resolveStale = finishStale;
      const saved = { ...agents[0]!, description: draft, revision: 2 };
      api.routes['PATCH agents/sonnet'] = () => saved;
      fireEvent.click(screen.getByTestId('agent-dialog-save'));
      await waitFor(() =>
        expect(screen.queryByTestId('agent-good-at')).not.toBeInTheDocument(),
      );
      await act(async () => {
        resolveStale(stale);
      });
      fireEvent.click(screen.getByTestId('agent-edit-sonnet'));
      expect(await screen.findByTestId('agent-good-at')).toHaveValue(draft);
      await act(async () => {
        finishStale([saved]);
      });
    } finally {
      page.unmount();
      client.clear();
    }
  });

  it('adds one ticked model from the add-machine dialog, starting from the suggestion', async () => {
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    // The claude group has one model, at or under the default-expand threshold, so it opens without a click.
    fireEvent.click(
      await within(drawer).findByTestId(
        'available-model-select-claude-claude-opus-5-5',
      ),
    );
    const goodAt = await within(drawer).findByTestId(
      'available-model-good-at-claude-claude-opus-5-5',
    );
    expect(goodAt).toHaveValue('modelSuggestions.design');
    fireEvent.click(
      within(drawer).getByTestId('available-models-confirm-submit'),
    );
    await waitFor(() =>
      expect(
        callsTo('POST', 'agents/runnerAgents').map((call) => call.json),
      ).toEqual([
        {
          tool: 'claude',
          model: 'claude-opus-5-5',
          description: 'modelSuggestions.design',
        },
      ]),
    );
  });

  it('prefills an out-of-catalog model and replaces or undoes its draft without saving', async () => {
    availableRows.claude = [
      {
        ...availableRows.claude![0]!,
        model: 'claude-haiku-5-5',
        suggestion: null,
      },
    ];
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    fireEvent.click(
      await within(drawer).findByTestId(
        'available-model-select-claude-claude-haiku-5-5',
      ),
    );
    const input = await within(drawer).findByTestId(
      'available-model-good-at-claude-claude-haiku-5-5',
    );
    expect(input).toHaveValue('modelSuggestions.small');
    await chooseTemplate(drawer, 'routine');
    expect(input).toHaveValue('modelSuggestions.routine');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(callsTo('POST', 'agents/runnerAgents')).toHaveLength(0);
    fireEvent.click(
      within(drawer).getByRole('button', { name: 'goodAtTemplates.undo' }),
    );
    expect(input).toHaveValue('modelSuggestions.small');
    await chooseTemplate(drawer, 'review');
    expect(input).toHaveValue('modelSuggestions.review');
    fireEvent.change(input, { target: { value: 'Edited template' } });
    fireEvent.click(
      within(drawer).getByTestId('available-models-confirm-submit'),
    );
    await waitFor(() =>
      expect(callsTo('POST', 'agents/runnerAgents')[0]?.json).toMatchObject({
        model: 'claude-haiku-5-5',
        description: 'Edited template',
      }),
    );
  });

  it('restores the exact pre-replacement text and keeps only one undo step while editing', async () => {
    const original = '  Original description\n原文  ';
    agents[0] = { ...agents[0]!, description: original };
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agent-edit-sonnet'));
    const dialog = await screen.findByTestId('agent-dialog');
    const input = within(dialog).getByTestId('agent-good-at');
    expect(input).toHaveValue(original);
    await chooseTemplate(dialog, 'large');
    expect(input).toHaveValue('modelSuggestions.large');
    fireEvent.change(input, { target: { value: 'Edited after selection' } });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'goodAtTemplates.undo' }),
    );
    expect(input).toHaveValue(original);
    expect(callsTo('PATCH', 'agents/sonnet')).toHaveLength(0);
    await chooseTemplate(dialog, 'routine');
    await chooseTemplate(dialog, 'large');
    expect(input).toHaveValue('modelSuggestions.large');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'goodAtTemplates.undo' }),
    );
    expect(input).toHaveValue('modelSuggestions.routine');
    expect(
      within(dialog).queryByRole('button', { name: 'goodAtTemplates.undo' }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByTestId('agent-dialog-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/sonnet')[0]?.json).toMatchObject({
        description: 'modelSuggestions.routine',
      }),
    );
  });

  it('keeps an existing empty description empty and lets a template fill it immediately', async () => {
    agents[0] = { ...agents[0]!, description: null };
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agent-edit-sonnet'));
    const dialog = await screen.findByTestId('agent-dialog');
    expect(within(dialog).getByTestId('agent-good-at')).toHaveValue('');
    await chooseTemplate(dialog, 'explanation');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(within(dialog).getByTestId('agent-good-at')).toHaveValue(
      'modelSuggestions.explanation',
    );
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'goodAtTemplates.undo' }),
    );
    expect(within(dialog).getByTestId('agent-good-at')).toHaveValue('');
  });

  it('fills and undoes a template using the keyboard without opening another dialog', async () => {
    const user = userEvent.setup();
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agent-edit-sonnet'));
    const dialog = await screen.findByTestId('agent-dialog');
    const trigger = within(dialog).getByRole('button', {
      name: 'goodAtTemplates.fill',
    });
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('menuitem', { name: 'goodAtTemplates.design' });
    await user.keyboard('{Enter}');
    expect(within(dialog).getByTestId('agent-good-at')).toHaveValue(
      'modelSuggestions.design',
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    const undo = within(dialog).getByRole('button', {
      name: 'goodAtTemplates.undo',
    });
    undo.focus();
    await user.keyboard('{Enter}');
    expect(within(dialog).getByTestId('agent-good-at')).toHaveValue(
      'Small changes',
    );
    expect(trigger).toHaveFocus();
  });

  it('shows a group’s setup guidance even when it already has a model with an agent', async () => {
    availableGroups = [
      {
        tool: 'goose',
        modelCount: 1,
        runnerCount: 1,
        status: 'needsSetup',
        statusDetail: 'No provider configured; run `goose configure`.',
        recommendedCount: 0,
      },
    ];
    availableRows.goose = [
      {
        tool: 'goose',
        model: 'already-added',
        agentId: 'goose-already-added',
        status: 'enabled',
        recommended: false,
        suggestion: null,
        availability: 'needsSetup',
        runners: { ready: 0, total: 1, names: [] },
      },
    ];
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    fireEvent.click(
      within(drawer).getByTestId('available-models-filter-needsSetup'),
    );
    expect(
      within(drawer).getByTestId('available-models-filter-available'),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(drawer).getByTestId('available-models-filter-needsSetup'),
    ).toHaveAttribute('aria-pressed', 'true');
    // One model is at or under the default-expand threshold, so the group opens without a click.
    expect(
      await within(drawer).findByText('goose configure', { selector: 'code' }),
    ).toBeInTheDocument();
    expect(
      await within(drawer).findByTestId('available-model-goose-already-added'),
    ).toBeInTheDocument();
  });

  it('uses catalog names and secondary ids without repeating a matching group status', async () => {
    availableRows.claude![0] = {
      ...availableRows.claude![0]!,
      displayModel: 'claude-opus-5-5',
    };
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const row = await screen.findByTestId(
      'available-model-claude-claude-opus-5-5',
    );
    expect(within(row).getByText('Claude · Opus 5.5')).toBeInTheDocument();
    expect(within(row).getByText('claude-opus-5-5')).toBeInTheDocument();
    expect(
      within(row).queryByText('agents.available.status.available'),
    ).toBeNull();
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

  it('filters mixed model states and counts through single, multiple, all and within-group searches', async () => {
    const base = availableRows.claude![0]!;
    availableRows.claude = [
      ...Array.from({ length: 11 }, (_, index) => ({
        ...base,
        model: 'online-' + index,
      })),
      {
        ...base,
        model: 'historical-model',
        agentId: 'historical-agent',
        status: 'enabled',
        availability: 'failed',
        runners: { ready: 0, total: 1, names: [] },
      },
    ];
    availableGroups[0] = { ...availableGroups[0]!, modelCount: 12 };
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    const group = () =>
      within(drawer).getByTestId('available-models-group-claude');
    const count = async (n: number): Promise<void> => {
      await waitFor(() =>
        expect(group()).toHaveTextContent('count=' + n + ','),
      );
    };
    const filter = (name: string): void =>
      fireEvent.click(
        within(drawer).getByTestId('available-models-filter-' + name),
      );
    // A ready sibling must not hide the historical model when only failure is selected.
    filter('failed');
    filter('available');
    const historical = await within(drawer).findByTestId(
      'available-model-claude-historical-model',
    );
    await count(1);
    expect(
      within(historical).getByText('agents.available.status.failed'),
    ).toBeInTheDocument();
    expect(
      within(drawer).queryByTestId('available-model-claude-online-0'),
    ).toBeNull();
    filter('available');
    await count(12);
    // The bigger group collapses by default; expand it to verify both actual rows and their different badges.
    if (group().getAttribute('aria-expanded') === 'false')
      fireEvent.click(group());
    await within(drawer).findByTestId('available-model-claude-online-0');
    await within(drawer).findByTestId(
      'available-model-claude-historical-model',
    );
    expect(
      within(drawer).getAllByTestId(/^available-model-claude-/u),
    ).toHaveLength(12);
    const search = () =>
      within(drawer).getByTestId('available-models-group-search-claude');
    fireEvent.change(search(), { target: { value: 'historical' } });
    await count(1);
    await waitFor(() =>
      expect(
        within(drawer).getAllByTestId(/^available-model-claude-/u),
      ).toHaveLength(1),
    );
    fireEvent.change(search(), { target: { value: 'online' } });
    await count(11);
    await waitFor(() =>
      expect(
        within(drawer).queryByTestId('available-model-claude-historical-model'),
      ).toBeNull(),
    );
    fireEvent.change(search(), { target: { value: '' } });
    await count(12);
    // Clear both choices: this means no status restriction, not an empty result.
    filter('available');
    filter('failed');
    await count(12);
    await within(drawer).findByTestId(
      'available-model-claude-historical-model',
    );
    fireEvent.change(search(), { target: { value: 'historical' } });
    await count(1);
    await waitFor(() =>
      expect(
        within(drawer).getAllByTestId(/^available-model-claude-/u),
      ).toHaveLength(1),
    );
    filter('available');
    await count(0);
    expect(search()).toHaveValue('historical');
    expect(
      within(drawer).getByText('agents.available.noModels'),
    ).toBeInTheDocument();
  });

  it('retains no-model setup guidance with no status filter and avoids a row request', async () => {
    availableGroups = [
      {
        tool: 'goose',
        modelCount: 0,
        runnerCount: 1,
        status: 'needsSetup',
        statusDetail: 'Configure a provider.',
        recommendedCount: 0,
      },
    ];
    availableRows = {};
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    fireEvent.click(
      within(drawer).getByTestId('available-models-filter-available'),
    );
    await within(drawer).findByTestId('available-models-group-goose');
    expect(
      await within(drawer).findByText('goose configure', { selector: 'code' }),
    ).toBeInTheDocument();
    expect(
      callsTo('GET', 'agents/availableModels').filter(
        (call) => call.query?.tool === 'goose',
      ),
    ).toHaveLength(0);
  });

  it('keeps merged status pagination complete when one status runs out of pages sooner', async () => {
    const base = availableRows.claude![0]!;
    availableRows.claude = [
      ...Array.from({ length: 51 }, (_, index) => ({
        ...base,
        model: 'online-' + index,
      })),
      { ...base, model: 'historical-model', availability: 'failed' },
    ];
    availableGroups[0] = { ...availableGroups[0]!, modelCount: 52 };
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    fireEvent.click(
      within(drawer).getByTestId('available-models-filter-failed'),
    );
    const group = await within(drawer).findByTestId(
      'available-models-group-claude',
    );
    await waitFor(() => expect(group).toHaveTextContent('count=52,'));
    fireEvent.click(group);
    const more = await within(drawer).findByRole('button', {
      name: 'agents.loadMore',
    });
    fireEvent.click(more);
    await waitFor(() =>
      expect(
        within(drawer).queryByRole('button', { name: 'agents.loadMore' }),
      ).toBeNull(),
    );
    const queries = callsTo('GET', 'agents/availableModels').filter(
      (call) => call.query?.tool === 'claude',
    );
    expect(
      queries.some(
        (call) => call.query?.page === 2 && call.query.status === 'available',
      ),
    ).toBe(true);
    expect(
      queries.some(
        (call) => call.query?.page === 2 && call.query.status === 'failed',
      ),
    ).toBe(true);
    expect(group).toHaveTextContent('count=52,');
  });

  it('selects several models across the group, edits one good-at under its row, and adds them at once', async () => {
    availableGroups = [
      {
        tool: 'claude',
        modelCount: 2,
        runnerCount: 1,
        status: 'available',
        recommendedCount: 0,
      },
    ];
    availableRows.claude = [
      ...availableRows.claude!,
      {
        tool: 'claude',
        model: 'unknown-model',
        agentId: null,
        status: null,
        recommended: false,
        suggestion: null,
        availability: 'available',
        runners: { ready: 1, total: 1, names: ['runner-1'] },
      },
    ];
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    const opus = await within(drawer).findByTestId(
      'available-model-claude-claude-opus-5-5',
    );
    fireEvent.click(within(opus).getByRole('checkbox'));
    const fable = await within(drawer).findByTestId(
      'available-model-claude-unknown-model',
    );
    fireEvent.click(within(fable).getByRole('checkbox'));
    // Unknown families stay empty until the admin writes a description or chooses a template.
    const fableGoodAt = await within(drawer).findByTestId(
      'available-model-good-at-claude-unknown-model',
    );
    expect(fableGoodAt).toHaveValue('');
    expect(fableGoodAt).toHaveAttribute('aria-invalid', 'true');
    expect(
      within(drawer).getByText('agents.enable.goodAtRequired'),
    ).toBeVisible();
    expect(
      within(drawer).getByTestId('available-models-confirm-submit'),
    ).toBeDisabled();
    fireEvent.change(fableGoodAt, { target: { value: '   ' } });
    expect(
      within(drawer).getByTestId('available-models-confirm-submit'),
    ).toBeDisabled();
    fireEvent.change(fableGoodAt, { target: { value: 'Fable good at' } });
    expect(
      within(drawer).getByTestId('available-models-confirm-submit'),
    ).toBeEnabled();
    fireEvent.click(
      within(drawer).getByTestId('available-models-confirm-submit'),
    );
    await waitFor(() =>
      expect(callsTo('POST', 'agents/runnerAgents')).toHaveLength(2),
    );
    const bodies = callsTo('POST', 'agents/runnerAgents').map(
      (call) => call.json as { model: string; description: string },
    );
    expect(new Set(bodies.map((body) => body.model))).toEqual(
      new Set(['claude-opus-5-5', 'unknown-model']),
    );
    expect(
      bodies.find((body) => body.model === 'unknown-model')?.description,
    ).toBe('Fable good at');
  });

  it('keeps a failed row’s typed text and real error on screen instead of closing when every add fails', async () => {
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    fireEvent.click(
      await within(drawer).findByTestId(
        'available-model-select-claude-claude-opus-5-5',
      ),
    );
    api.routes['POST agents/runnerAgents'] = () => {
      throw new FakeApiError(409, 'AGENT_NAME_TAKEN');
    };
    fireEvent.click(
      within(drawer).getByTestId('available-models-confirm-submit'),
    );
    // The drawer stays open at the confirm step, with the typed text and the real reason still showing, instead of
    // being discarded by a close that assumed the failure meant the agent already existed.
    await waitFor(() =>
      expect(
        screen.getByTestId('available-model-error-claude-claude-opus-5-5'),
      ).toHaveTextContent('errors.AGENT_NAME_TAKEN'),
    );
    expect(
      await within(drawer).findByTestId(
        'available-model-good-at-claude-claude-opus-5-5',
      ),
    ).toHaveValue('modelSuggestions.design');
    expect(screen.queryByTestId('available-models-drawer')).toBeInTheDocument();
  });

  it('owns a delayed submission, blocks dismissal and preserves failed drafts until retry succeeds', async () => {
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    fireEvent.click(
      await within(drawer).findByTestId(
        'available-model-select-claude-claude-opus-5-5',
      ),
    );
    const input = within(drawer).getByTestId(
      'available-model-good-at-claude-claude-opus-5-5',
    );
    fireEvent.change(input, {
      target: { value: 'Preserved custom description' },
    });
    let reject!: (reason: unknown) => void;
    api.routes['POST agents/runnerAgents'] = () =>
      new Promise((_resolve, fail) => {
        reject = fail;
      });
    const submit = within(drawer).getByTestId(
      'available-models-confirm-submit',
    );
    fireEvent.click(submit);
    fireEvent.click(submit);
    await waitFor(() =>
      expect(callsTo('POST', 'agents/runnerAgents')).toHaveLength(1),
    );
    expect(submit).toBeDisabled();
    fireEvent.keyDown(drawer, { key: 'Escape' });
    expect(drawer).toBeInTheDocument();
    expect(drawer).toHaveAttribute('aria-busy', 'true');
    expect(
      within(drawer).queryByRole('button', { name: 'actions.close' }),
    ).not.toBeInTheDocument();
    await act(async () => {
      reject(new FakeApiError(409, 'AGENT_NAME_TAKEN'));
    });
    await waitFor(() => expect(submit).toBeEnabled());
    expect(
      within(drawer).getByTestId(
        'available-model-good-at-claude-claude-opus-5-5',
      ),
    ).toHaveValue('Preserved custom description');
    expect(
      within(drawer).getByTestId(
        'available-model-error-claude-claude-opus-5-5',
      ),
    ).toHaveTextContent('errors.AGENT_NAME_TAKEN');
    api.routes['POST agents/runnerAgents'] = () => {
      agents.push(agent('created', { name: 'Added from retry' }));
      return { id: 'created' };
    };
    fireEvent.click(
      within(drawer).getByTestId('available-models-confirm-submit'),
    );
    await waitFor(() =>
      expect(
        screen.queryByTestId('available-models-drawer'),
      ).not.toBeInTheDocument(),
    );
    expect(await screen.findByTestId('agent-created')).toHaveTextContent(
      'Added from retry',
    );
    expect(callsTo('POST', 'agents/runnerAgents')).toHaveLength(2);
    fireEvent.click(screen.getByTestId('agents-available-open'));
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    expect(
      await screen.findByTestId('available-models-confirm-submit'),
    ).toBeDisabled();
  });

  it('discards cancelled selections and drafts when closing and entering the flow again', async () => {
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    fireEvent.click(
      await within(drawer).findByTestId(
        'available-model-select-claude-claude-opus-5-5',
      ),
    );
    fireEvent.change(
      within(drawer).getByTestId(
        'available-model-good-at-claude-claude-opus-5-5',
      ),
      { target: { value: 'Cancelled draft' } },
    );
    fireEvent.click(
      within(drawer).getByRole('button', { name: 'actions.cancel' }),
    );
    await waitFor(() =>
      expect(
        screen.queryByTestId('available-models-drawer'),
      ).not.toBeInTheDocument(),
    );
    fireEvent.click(screen.getByTestId('agents-available-open'));
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const reopened = await screen.findByTestId('available-models-drawer');
    expect(
      within(reopened).getByTestId('available-models-confirm-submit'),
    ).toBeDisabled();
    fireEvent.click(
      await within(reopened).findByTestId(
        'available-model-select-claude-claude-opus-5-5',
      ),
    );
    expect(
      within(reopened).getByTestId(
        'available-model-good-at-claude-claude-opus-5-5',
      ),
    ).toHaveValue('modelSuggestions.design');
    expect(callsTo('POST', 'agents/runnerAgents')).toHaveLength(0);
  });

  it('drops only the models that were added after a partial failure, keeping the failed one selected with its own error', async () => {
    availableGroups = [
      {
        tool: 'claude',
        modelCount: 2,
        runnerCount: 1,
        status: 'available',
        recommendedCount: 0,
      },
    ];
    availableRows.claude = [
      ...availableRows.claude!,
      {
        tool: 'claude',
        model: 'claude-fable-5-1',
        agentId: null,
        status: null,
        recommended: false,
        suggestion: null,
        availability: 'available',
        runners: { ready: 1, total: 1, names: ['runner-1'] },
      },
    ];
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    const opus = await within(drawer).findByTestId(
      'available-model-claude-claude-opus-5-5',
    );
    fireEvent.click(within(opus).getByRole('checkbox'));
    const fable = await within(drawer).findByTestId(
      'available-model-claude-claude-fable-5-1',
    );
    fireEvent.click(within(fable).getByRole('checkbox'));
    const fableGoodAt = await within(drawer).findByTestId(
      'available-model-good-at-claude-claude-fable-5-1',
    );
    fireEvent.change(fableGoodAt, { target: { value: 'Fable good at' } });
    // Opus succeeds; Fable fails with a real, specific reason.
    api.routes['POST agents/runnerAgents'] = (request) => {
      const body = request.json as { model: string; description: string };
      if (body.model === 'claude-fable-5-1')
        throw new FakeApiError(400, 'GOOD_AT_REQUIRED');
      return {
        id: `claude-${body.model}`,
        name: `Created · ${body.model}`,
        status: 'enabled',
        description: body.description,
      };
    };
    fireEvent.click(
      within(drawer).getByTestId('available-models-confirm-submit'),
    );
    // Opus is unticked (it succeeded); Fable stays ticked, with its typed text and its own real error.
    await waitFor(() =>
      expect(
        screen.queryByTestId('available-model-good-at-claude-claude-opus-5-5'),
      ).not.toBeInTheDocument(),
    );
    expect(
      within(drawer).getByTestId(
        'available-model-good-at-claude-claude-fable-5-1',
      ),
    ).toHaveValue('Fable good at');
    expect(
      within(drawer).getByTestId(
        'available-model-error-claude-claude-fable-5-1',
      ),
    ).toHaveTextContent('errors.GOOD_AT_REQUIRED');
    // Retrying submits only what remains (Fable), and it now succeeds.
    api.routes['POST agents/runnerAgents'] = (request) => {
      const body = request.json as { model: string; description: string };
      return {
        id: `claude-${body.model}`,
        name: `Created · ${body.model}`,
        status: 'enabled',
        description: body.description,
      };
    };
    fireEvent.click(
      within(drawer).getByTestId('available-models-confirm-submit'),
    );
    await waitFor(() =>
      expect(
        screen.queryByTestId('available-models-drawer'),
      ).not.toBeInTheDocument(),
    );
    const bodies = callsTo('POST', 'agents/runnerAgents').map(
      (call) => (call.json as { model: string }).model,
    );
    expect(bodies.filter((model) => model === 'claude-fable-5-1')).toHaveLength(
      2,
    );
    expect(bodies.filter((model) => model === 'claude-opus-5-5')).toHaveLength(
      1,
    );
  });

  it('keeps the typed good-at text when a row is unticked and ticked again', async () => {
    availableGroups = [
      {
        tool: 'claude',
        modelCount: 2,
        runnerCount: 1,
        status: 'available',
        recommendedCount: 0,
      },
    ];
    availableRows.claude = [
      ...availableRows.claude!,
      {
        tool: 'claude',
        model: 'claude-fable-5-1',
        agentId: null,
        status: null,
        recommended: false,
        suggestion: null,
        availability: 'available',
        runners: { ready: 1, total: 1, names: ['runner-1'] },
      },
    ];
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    // "Add agent" asks which kind first.
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const drawer = await screen.findByTestId('available-models-drawer');
    const opus = await within(drawer).findByTestId(
      'available-model-claude-claude-opus-5-5',
    );
    fireEvent.click(within(opus).getByRole('checkbox'));
    const fable = await within(drawer).findByTestId(
      'available-model-claude-claude-fable-5-1',
    );
    fireEvent.click(within(fable).getByRole('checkbox'));
    const fableGoodAt = await within(drawer).findByTestId(
      'available-model-good-at-claude-claude-fable-5-1',
    );
    fireEvent.change(fableGoodAt, { target: { value: 'Draft text' } });
    fireEvent.click(within(fable).getByRole('checkbox'));
    expect(
      within(drawer).queryByTestId(
        'available-model-good-at-claude-claude-fable-5-1',
      ),
    ).not.toBeInTheDocument();
    expect(within(opus).getByRole('checkbox')).toBeChecked();
    fireEvent.click(within(fable).getByRole('checkbox'));
    expect(
      await within(drawer).findByTestId(
        'available-model-good-at-claude-claude-fable-5-1',
      ),
    ).toHaveValue('Draft text');
  });

  it('sums up the agents that cannot chat now, and opens an agent on machines on its own page', async () => {
    agents[0] = { ...agents[0]!, unusable: 'noRunner' };
    renderPage(<AgentsPage />);
    const summary = await screen.findByTestId('agents-unusable-summary');
    expect(summary).toHaveTextContent('agents.why.summary');
    expect(summary).toHaveTextContent('agents.why.noRunner');
    expect(screen.getByTestId(`agent-page-${agents[0]!.id}`)).toHaveAttribute(
      'href',
      expect.stringContaining(agents[0]!.id),
    );
  });

  it('invites adding agents on machines when there are none yet', async () => {
    agents = [];
    renderPage(<AgentsPage />);
    const empty = await screen.findByTestId('agents-runner-empty');
    expect(empty).toHaveTextContent('agents.runnerEmpty.title');
    fireEvent.click(within(empty).getByText('agents.runnerEmpty.add'));
    expect(
      await screen.findByTestId('available-models-drawer'),
    ).toBeInTheDocument();
  });

  it('says how to connect a runtime instead of listing tools when none is online', async () => {
    api.routes['agents/runners'] = () => [];
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-available-open'));
    fireEvent.click(await screen.findByTestId('agents-add-machine'));
    const dialog = await screen.findByTestId('available-models-drawer');
    expect(
      await within(dialog).findByTestId('available-models-no-runtime'),
    ).toHaveTextContent('agents.available.noRuntimeTitle');
    expect(
      within(dialog).getByText('agents.available.connectRuntime').closest('a'),
    ).toHaveAttribute('href', expect.stringContaining('runtimes/connect'));
    expect(
      within(dialog).getByTestId('available-models-confirm-submit'),
    ).toBeDisabled();
  });

  it('offers no change to who does not manage agents', async () => {
    agents = agents.map((each) => ({ ...each, canEdit: false }));
    renderPage(<AgentsPage />);
    await screen.findByTestId('agent-sonnet');
    expect(screen.queryByTestId('agent-edit-sonnet')).not.toBeInTheDocument();
    expect(screen.queryByTestId('agent-edit-kimi')).not.toBeInTheDocument();
  });

  it('shows a reader an agent’s settings, business actions, default skills and runs without a way to change them', async () => {
    agents = agents.map((each) => ({
      ...each,
      canEdit: false,
      actions: ['crm.deals/comment'],
    }));
    api.routes['agents/actions'] = () => [
      {
        key: 'crm.deals/comment',
        group: 'crm.deals',
        title: { key: 'Comment on deals', ns: 'crm' },
      },
      { key: 'crm.deals/delete', group: 'crm.deals' },
    ];
    api.routes['agents/skillAttachments/global/default'] = () => ({
      skillIds: ['s1'],
    });
    api.routes['agents/skills'] = () => [
      { id: 's1', name: 'reviewing', description: 'Review changes.' },
      { id: 's2', name: 'unused', description: 'Not a default.' },
    ];
    api.routes['agents/runs'] = () => [];
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agent-view-sonnet'));
    const sheet = await screen.findByTestId('agent-dialog');
    expect(
      await within(sheet).findByTestId('agent-summary'),
    ).toBeInTheDocument();
    expect(within(sheet).queryByTestId('agent-dialog-save')).toBeNull();
    const user = userEvent.setup();
    await user.click(within(sheet).getByTestId('agent-tab-actions'));
    const actions = await within(sheet).findByTestId('agent-actions');
    expect(within(actions).getByText('Comment on deals')).toBeInTheDocument();
    expect(within(actions).queryByText('crm.deals/delete')).toBeNull();
    await user.click(within(sheet).getByTestId('agent-tab-skills'));
    const skills = await within(sheet).findByTestId('agent-skills');
    expect(within(skills).getByText('reviewing')).toBeInTheDocument();
    expect(within(skills).queryByText('unused')).toBeNull();
    await user.click(within(sheet).getByTestId('agent-tab-runs'));
    expect(await within(sheet).findByText('runs.empty')).toBeInTheDocument();
    expect(callsTo('GET', 'agents/runs')[0]?.query).toMatchObject({
      agentId: 'sonnet',
    });
  });
});
