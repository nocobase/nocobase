/**
 * The Agent page: one list of online agents and agents on machines, by tab and search, with the team default; an
 * agent's own page (`agent-page.tsx`) edits an online agent's model, instructions and permissions or an agent on
 * machines' description, readable only for who does not manage agents; a new online agent (`new-agent.tsx`); one or
 * several models added as agents on machines through the available models drawer's two-step select-then-confirm flow
 * (`available-models-drawer.tsx`), reached from "Add agent".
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
import { renderPage, renderRoute } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { default: AgentsPage } =
  await import('../../client/pages/agents/index.js');
const { default: AgentPage } =
  await import('../../client/pages/agents/agent-page.js');
const { default: NewAgentPage } =
  await import('../../client/pages/agents/new-agent.js');
const { useNotify } = await import('../../client/hooks/use-notify.js');

let agents: AgentView[] = [];
let availableGroups: AvailableModelGroup[] = [];
let availableRows: Record<string, AvailableModel[]> = {};

const MANAGE = ['agents.agents/read', 'agents.agents/manage'];

/** Opens the available models drawer the way a manager adds an agent on machines. */
async function openDrawer(): Promise<HTMLElement> {
  fireEvent.click(await screen.findByTestId('agents-add'));
  fireEvent.click(await screen.findByTestId('agents-add-runner'));
  fireEvent.click(screen.getByTestId('agents-add-continue'));
  return screen.findByTestId('available-models-drawer');
}

/** An agent's own page, as the route under the list opens it. */
function renderAgent(id: string) {
  return renderRoute(
    <AgentPage />,
    '/agents/:agentId',
    `/agents/${encodeURIComponent(id)}`,
  );
}

const writer = online('writer', {
  name: 'Copywriter',
  description: 'Drafts announcements',
  instructions: 'Write plainly.',
});

function online(id: string, overrides: Partial<AgentView> = {}): AgentView {
  return agent(id, {
    source: 'online',
    tool: null,
    model: null,
    modelEntries: [],
    efforts: [],
    runners: { team: 0, personal: 0, mine: 0, names: [] },
    online: {
      modelService: 'deepseek',
      model: 'deepseek-v4',
      allowModelSwitch: false,
      thinking: null,
      appData: 'read',
      webSearch: true,
      attachments: true,
      skills: [],
      openers: [],
    },
    ...overrides,
  } as Partial<AgentView>);
}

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
    resetApi(
      {
        agents: () => agents,
        'agents/services': () => [
          {
            name: 'deepseek',
            title: 'DeepSeek',
            enabled: true,
            models: [{ value: 'deepseek-v4', kind: 'chat' }],
          },
        ],
        'agents/defaultModels': () => ({ chat: null, effectiveChat: null }),
        'agents/chatSettings': () => ({ defaultAgentId: null }),
        'agents/roles': () => [],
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
      },
      MANAGE,
    );
  });

  it('lists online agents and agents on machines in one table, by tab and search', async () => {
    agents = [writer, ...agents];
    renderPage(<AgentsPage />);
    const rows = await screen.findAllByTestId(
      /^agent-(writer|sonnet|kimi|old)$/u,
    );
    // Online agents first, then the agents on machines, each by name; disabled ones stay in the list.
    expect(rows.map((row) => row.dataset.testid)).toEqual([
      'agent-writer',
      'agent-sonnet',
      'agent-old',
      'agent-kimi',
    ]);
    expect(
      within(screen.getByTestId('agent-writer')).getByTestId('agent-model'),
    ).toHaveTextContent('DeepSeek / deepseek-v4');
    expect(
      within(screen.getByTestId('agent-kimi')).getByTestId('agent-model'),
    ).toHaveTextContent('OpenCode / moonshotai/kimi-k2');
    // Who may chat with each: everyone until limited to roles.
    expect(screen.getByTestId('agent-sonnet')).toHaveTextContent(
      'agentPage.everyone',
    );
    // An enabled agent that cannot chat now is named above the list.
    expect(screen.getByTestId('agents-unavailable')).toHaveTextContent(
      'OpenCode · Kimi K2',
    );
    fireEvent.click(screen.getByTestId('agents-tab-online'));
    await waitFor(() =>
      expect(screen.queryByTestId('agent-sonnet')).not.toBeInTheDocument(),
    );
    expect(screen.getByTestId('agent-writer')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('agents-tab-disabled'));
    await waitFor(() =>
      expect(screen.getByTestId('agent-old')).toBeInTheDocument(),
    );
    expect(screen.queryByTestId('agent-writer')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('agents-tab-all'));
    fireEvent.change(screen.getByPlaceholderText('agentPage.search'), {
      target: { value: 'kimi' },
    });
    await waitFor(() =>
      expect(screen.queryByTestId('agent-writer')).not.toBeInTheDocument(),
    );
    expect(screen.getByTestId('agent-kimi')).toBeInTheDocument();
    expect(callsTo('GET', 'agents')[0]?.query).toMatchObject({
      include: 'online',
    });
  });

  it('turns an agent off from the list against its revision', async () => {
    renderPage(<AgentsPage />);
    const row = await screen.findByTestId('agent-sonnet');
    fireEvent.click(within(row).getByRole('switch'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/sonnet')[0]?.json).toEqual({
        enabled: false,
        expectedRevision: 1,
      }),
    );
  });

  it('removes an online agent from the list after confirming, but never the team default', async () => {
    agents = [writer, ...agents];
    api.routes['DELETE agents/writer'] = () => undefined;
    const user = userEvent.setup();
    renderPage(<AgentsPage />);
    const row = await screen.findByTestId('agent-writer');
    await user.click(
      within(row).getByRole('button', {
        name: 'agentPage.menu.actions(name=Copywriter)',
      }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'agentPage.menu.remove' }),
    );
    fireEvent.click(await screen.findByTestId('agent-remove-confirm'));
    await waitFor(() =>
      expect(callsTo('DELETE', 'agents/writer')).toHaveLength(1),
    );
    // An agent on machines is never deleted here: its menu has no removal.
    await user.click(
      within(screen.getByTestId('agent-sonnet')).getByRole('button', {
        name: 'agentPage.menu.actions(name=Claude · Sonnet 5)',
      }),
    );
    expect(
      screen.queryByRole('menuitem', { name: 'agentPage.menu.remove' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the team default from being removed', async () => {
    agents = [writer, ...agents];
    api.routes['agents/chatSettings'] = () => ({ defaultAgentId: 'writer' });
    const user = userEvent.setup();
    renderPage(<AgentsPage />);
    const row = await screen.findByTestId('agent-writer');
    await waitFor(() =>
      expect(row).toHaveTextContent('agentPage.tags.default'),
    );
    await user.click(
      within(row).getByRole('button', {
        name: 'agentPage.menu.actions(name=Copywriter)',
      }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'agentPage.menu.remove' }),
    );
    expect(await screen.findByTestId('agent-remove-confirm')).toBeDisabled();
  });

  it('offers no change to who does not manage agents', async () => {
    resetApi(api.routes, ['agents.agents/read']);
    agents = agents.map((each) => ({ ...each, canEdit: false }));
    renderPage(<AgentsPage />);
    const row = await screen.findByTestId('agent-sonnet');
    expect(screen.queryByTestId('agents-add')).not.toBeInTheDocument();
    expect(within(row).getByRole('switch')).toHaveAttribute('data-disabled');
  });

  it('adds an online agent on its own page, starting from the default chat model', async () => {
    api.routes['POST agents'] = (request) => ({
      ...writer,
      id: 'online-9',
      ...(request.json as object),
    });
    renderRoute(<NewAgentPage />, '/agents/new', '/agents/new');
    fireEvent.change(await screen.findByTestId('agent-form-name'), {
      target: { value: 'Copywriter' },
    });
    fireEvent.click(screen.getByTestId('agent-create'));
    // A purpose is needed before it is created.
    expect(callsTo('POST', 'agents')).toHaveLength(0);
    fireEvent.change(screen.getByTestId('agent-form-purpose'), {
      target: { value: 'Drafts announcements' },
    });
    fireEvent.change(screen.getByTestId('agent-form-instructions'), {
      target: { value: '  Write plainly.  ' },
    });
    fireEvent.click(screen.getByTestId('agent-create'));
    await waitFor(() =>
      expect(callsTo('POST', 'agents')[0]?.json).toMatchObject({
        name: 'Copywriter',
        description: 'Drafts announcements',
        instructions: 'Write plainly.',
        chatRoles: null,
        online: { modelService: null, model: null },
      }),
    );
    expect(await screen.findByTestId('location')).toHaveTextContent(
      '/agents/online-9',
    );
  });

  it('chooses how a new agent runs: online on its own page, on machines through the available models', async () => {
    renderPage(<AgentsPage />);
    fireEvent.click(await screen.findByTestId('agents-add'));
    const dialog = await screen.findByTestId('agents-add-dialog');
    expect(
      within(within(dialog).getByTestId('agents-add-online')).getByRole(
        'radio',
      ),
    ).toBeChecked();
    fireEvent.click(within(dialog).getByTestId('agents-add-runner'));
    fireEvent.click(within(dialog).getByTestId('agents-add-continue'));
    expect(
      await screen.findByTestId('available-models-drawer'),
    ).toBeInTheDocument();
  });

  it('edits an online agent’s instructions, model and data access against its revision', async () => {
    agents = [writer, ...agents];
    api.routes['agents/writer'] = () => writer;
    api.routes['PATCH agents/writer'] = (request) => ({
      ...writer,
      revision: 2,
      ...(request.json as object),
    });
    renderAgent('writer');
    const instructions = await screen.findByTestId('agent-form-instructions');
    expect(instructions).toHaveValue('Write plainly.');
    expect(screen.getByTestId('agent-save')).toBeDisabled();
    fireEvent.change(instructions, { target: { value: 'Write briefly.' } });
    fireEvent.click(screen.getByTestId('agent-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/writer')[0]?.json).toEqual({
        expectedRevision: 1,
        instructions: 'Write briefly.',
        chatRoles: null,
        online: expect.objectContaining({
          modelService: 'deepseek',
          model: 'deepseek-v4',
          appData: 'read',
        }),
      }),
    );
  });

  it('tries an online agent’s unsaved instructions without saving them', async () => {
    api.routes['agents/writer'] = () => writer;
    api.routes['POST agents/preview'] = () => ({
      text: 'A short answer.',
      model: 'deepseek-v4',
    });
    renderAgent('writer');
    fireEvent.change(await screen.findByTestId('agent-form-instructions'), {
      target: { value: 'Answer in one line.' },
    });
    const preview = screen.getByTestId('agent-preview');
    fireEvent.change(within(preview).getByTestId('agent-preview-input'), {
      target: { value: 'Hello' },
    });
    fireEvent.keyDown(within(preview).getByTestId('agent-preview-input'), {
      key: 'Enter',
    });
    expect(await within(preview).findByText('A short answer.')).toBeVisible();
    expect(callsTo('POST', 'agents/preview')[0]?.json).toEqual({
      instructions: 'Answer in one line.',
      modelService: 'deepseek',
      model: 'deepseek-v4',
      prompt: 'Hello',
    });
    expect(callsTo('PATCH', 'agents/writer')).toHaveLength(0);
  });

  it('restores the built-in assistant’s settings from its page', async () => {
    const builtin = online('online', { name: 'Assistant' });
    api.routes['agents/online'] = () => builtin;
    api.routes['POST agents/online/reset'] = () => ({
      ...builtin,
      revision: 2,
    });
    const user = userEvent.setup();
    renderAgent('online');
    await user.click(
      await screen.findByRole('button', { name: 'agentPage.detail.more' }),
    );
    // The built-in assistant is restored, never deleted.
    expect(
      screen.queryByRole('menuitem', { name: 'agentPage.menu.remove' }),
    ).not.toBeInTheDocument();
    await user.click(
      await screen.findByRole('menuitem', { name: 'agentPage.detail.reset' }),
    );
    await waitFor(() =>
      expect(callsTo('POST', 'agents/online/reset')[0]?.json).toEqual({
        expectedRevision: 1,
      }),
    );
  });

  it('edits an agent on machines’ description on its page against its revision', async () => {
    api.routes['agents/sonnet'] = () => agents[0];
    renderAgent('sonnet');
    const input = await screen.findByTestId('agent-good-at');
    expect(input).toHaveValue('Small changes');
    expect(screen.getByTestId('agent-dialog-model')).toHaveTextContent(
      'claude-sonnet-5',
    );
    fireEvent.change(input, { target: { value: 'Updated description' } });
    fireEvent.click(screen.getByTestId('agent-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/sonnet')[0]?.json).toMatchObject({
        description: 'Updated description',
        expectedRevision: 1,
      }),
    );
  });

  it('restores the exact pre-replacement text and keeps only one undo step while editing', async () => {
    const original = '  Original description\n原文  ';
    agents[0] = { ...agents[0]!, description: original };
    api.routes['agents/sonnet'] = () => agents[0];
    renderAgent('sonnet');
    const input = await screen.findByTestId('agent-good-at');
    const form = input.closest('section')!.parentElement!;
    expect(input).toHaveValue(original);
    await chooseTemplate(form, 'large');
    expect(input).toHaveValue('modelSuggestions.large');
    fireEvent.change(input, { target: { value: 'Edited after selection' } });
    fireEvent.click(
      within(form).getByRole('button', { name: 'goodAtTemplates.undo' }),
    );
    expect(input).toHaveValue(original);
    await chooseTemplate(form, 'routine');
    await chooseTemplate(form, 'large');
    fireEvent.click(
      within(form).getByRole('button', { name: 'goodAtTemplates.undo' }),
    );
    expect(input).toHaveValue('modelSuggestions.routine');
    expect(
      within(form).queryByRole('button', { name: 'goodAtTemplates.undo' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('agent-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/sonnet')[0]?.json).toMatchObject({
        description: 'modelSuggestions.routine',
      }),
    );
  });

  it('shows a reader an agent’s settings, business actions, default skills and runs without a way to change them', async () => {
    resetApi(api.routes, ['agents.agents/read']);
    const reader = {
      ...agents[0]!,
      canEdit: false,
      actions: ['crm.deals/comment'],
    };
    api.routes['agents/sonnet'] = () => reader;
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
    api.routes['agents/sonnet/conversationSummary'] = () => ({
      conversations30d: 0,
      members30d: 0,
      recent: [],
    });
    renderAgent('sonnet');
    expect(await screen.findByTestId('agent-good-at')).toBeDisabled();
    expect(screen.queryByTestId('agent-save')).toBeNull();
    const actions = await screen.findByTestId('agent-actions');
    expect(within(actions).getByText('Comment on deals')).toBeInTheDocument();
    expect(within(actions).queryByText('crm.deals/delete')).toBeNull();
    const skills = await screen.findByTestId('agent-skills');
    expect(within(skills).getByText('reviewing')).toBeInTheDocument();
    expect(within(skills).queryByText('unused')).toBeNull();
    fireEvent.click(screen.getByTestId('agent-tab-usage'));
    expect(await screen.findByText('runs.empty')).toBeInTheDocument();
    expect(callsTo('GET', 'agents/runs')[0]?.query).toMatchObject({
      agentId: 'sonnet',
    });
  });

  it('adds one model from the available models drawer through the confirm step, starting from the suggestion', async () => {
    renderPage(<AgentsPage />);
    const drawer = await openDrawer();
    // The claude group has one model, at or under the default-expand threshold, so it opens without a click.
    fireEvent.click(
      await within(drawer).findByTestId(
        'available-model-create-claude-claude-opus-5-5',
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
    const drawer = await openDrawer();
    fireEvent.click(
      await within(drawer).findByTestId(
        'available-model-create-claude-claude-haiku-5-5',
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
    const drawer = await openDrawer();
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
    await openDrawer();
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
    // Enabled, and queued until a runtime that has it comes online.
    expect(within(row).getByRole('switch')).toHaveAttribute('data-checked');
    expect(row).toHaveTextContent('agentPage.status.queued');
    expect(screen.getByTestId('agents-unavailable')).toHaveTextContent(
      'agentPage.reasons.noRunner',
    );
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
    const drawer = await openDrawer();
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
    const drawer = await openDrawer();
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
    const drawer = await openDrawer();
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

  it('selects several models across the group, edits one good-at, and adds them at once from the confirm step', async () => {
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
    const drawer = await openDrawer();
    const opus = await within(drawer).findByTestId(
      'available-model-claude-claude-opus-5-5',
    );
    fireEvent.click(within(opus).getByRole('checkbox'));
    const fable = await within(drawer).findByTestId(
      'available-model-claude-unknown-model',
    );
    fireEvent.click(within(fable).getByRole('checkbox'));
    fireEvent.click(
      within(drawer).getByTestId('available-models-add-selected'),
    );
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
    const drawer = await openDrawer();
    fireEvent.click(
      await within(drawer).findByTestId(
        'available-model-create-claude-claude-opus-5-5',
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

  it('owns delayed submissions across both steps, blocks dismissal and preserves failed drafts until retry succeeds', async () => {
    renderPage(<AgentsPage />);
    const drawer = await openDrawer();
    fireEvent.click(
      await within(drawer).findByTestId(
        'available-model-create-claude-claude-opus-5-5',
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
    const form = submit.getAttribute('form')!;
    fireEvent.submit(document.getElementById(form)!);
    fireEvent.submit(document.getElementById(form)!);
    await waitFor(() =>
      expect(callsTo('POST', 'agents/runnerAgents')).toHaveLength(1),
    );
    expect(submit).toBeDisabled();
    const back = within(drawer).getByRole('button', { name: 'actions.back' });
    expect(back).toBeDisabled();
    fireEvent.click(back);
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
    fireEvent.click(back);
    fireEvent.click(
      await within(drawer).findByTestId('available-models-add-selected'),
    );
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
    await openDrawer();
    expect(
      await screen.findByTestId('available-models-add-selected'),
    ).toBeDisabled();
  });

  it('discards cancelled selections and drafts when closing and entering the flow again', async () => {
    renderPage(<AgentsPage />);
    const drawer = await openDrawer();
    fireEvent.click(
      await within(drawer).findByTestId(
        'available-model-create-claude-claude-opus-5-5',
      ),
    );
    fireEvent.change(
      within(drawer).getByTestId(
        'available-model-good-at-claude-claude-opus-5-5',
      ),
      { target: { value: 'Cancelled draft' } },
    );
    fireEvent.click(
      within(drawer).getByRole('button', { name: 'actions.back' }),
    );
    fireEvent.click(
      within(drawer).getAllByRole('button', { name: 'actions.close' }).at(-1)!,
    );
    await waitFor(() =>
      expect(
        screen.queryByTestId('available-models-drawer'),
      ).not.toBeInTheDocument(),
    );
    await openDrawer();
    const reopened = await screen.findByTestId('available-models-drawer');
    expect(
      within(reopened).getByTestId('available-models-add-selected'),
    ).toBeDisabled();
    fireEvent.click(
      await within(reopened).findByTestId(
        'available-model-create-claude-claude-opus-5-5',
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
    const drawer = await openDrawer();
    const opus = await within(drawer).findByTestId(
      'available-model-claude-claude-opus-5-5',
    );
    fireEvent.click(within(opus).getByRole('checkbox'));
    const fable = await within(drawer).findByTestId(
      'available-model-claude-claude-fable-5-1',
    );
    fireEvent.click(within(fable).getByRole('checkbox'));
    fireEvent.click(
      within(drawer).getByTestId('available-models-add-selected'),
    );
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
    // Opus is gone from the confirm step (it succeeded); Fable remains, with its typed text and its own real error.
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

  it('keeps the selection and typed good-at text when going back from the confirm step', async () => {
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
    const drawer = await openDrawer();
    const opus = await within(drawer).findByTestId(
      'available-model-claude-claude-opus-5-5',
    );
    fireEvent.click(within(opus).getByRole('checkbox'));
    const fable = await within(drawer).findByTestId(
      'available-model-claude-claude-fable-5-1',
    );
    fireEvent.click(within(fable).getByRole('checkbox'));
    fireEvent.click(
      within(drawer).getByTestId('available-models-add-selected'),
    );
    const fableGoodAt = await within(drawer).findByTestId(
      'available-model-good-at-claude-claude-fable-5-1',
    );
    fireEvent.change(fableGoodAt, { target: { value: 'Draft text' } });
    fireEvent.click(within(drawer).getByText('actions.back'));
    // Both checkboxes are still checked after going back to the selection step.
    expect(
      within(
        await within(drawer).findByTestId(
          'available-model-claude-claude-opus-5-5',
        ),
      ).getByRole('checkbox'),
    ).toBeChecked();
    expect(
      within(
        await within(drawer).findByTestId(
          'available-model-claude-claude-fable-5-1',
        ),
      ).getByRole('checkbox'),
    ).toBeChecked();
    fireEvent.click(
      within(drawer).getByTestId('available-models-add-selected'),
    );
    expect(
      await within(drawer).findByTestId(
        'available-model-good-at-claude-claude-fable-5-1',
      ),
    ).toHaveValue('Draft text');
  });
});
