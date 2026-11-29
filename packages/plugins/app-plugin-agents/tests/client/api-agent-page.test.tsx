/**
 * The page of an agent answering through a model service: its settings, its conversations and usage over the last 30
 * days with the latest conversations by title, and who changed which of its fields; and adding a model service from the
 * form's model drop-down.
 */
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { api, clientMocks, resetApi } from './fake-client.js';
import { agent } from './fixtures.js';
import { renderRoute } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { default: ApiAgentPage } =
  await import('../../client/pages/agents/api-agent-page.js');

const writer = {
  id: 'w1',
  source: 'online',
  name: 'Writer',
  description: 'Writes replies',
  instructions: null,
  modelService: null,
  model: null,
  capabilities: { webSearch: false, attachments: true, appData: true },
  skillIds: [],
  chatRoles: null,
  builtIn: false,
  status: 'enabled',
  revision: 3,
  canEdit: true,
};

function serve(permissions: readonly string[]): void {
  resetApi(
    {
      agents: (request) =>
        (request.query as { include?: string } | undefined)?.include
          ? [writer]
          : [agent('sonnet', { unusable: 'noRunner', canEdit: true })],
      'agents/services': () => [],
      'agents/skills': () => [],
      'agents/w1/activity': () => ({
        from: '2026-09-02',
        to: '2026-10-01',
        conversations: 136,
        members: 38,
        capped: false,
        inputTokens: 3_000_000,
        outputTokens: 1_200_000,
        cost: { USD: 186.4 },
        recent: [
          {
            id: 'c1',
            title: 'November returns',
            userId: 'u1',
            userName: 'Lin',
            lastMessageAt: '2026-10-01T00:00:00.000Z',
          },
        ],
      }),
      'agents/w1/history': () => [
        {
          id: 'h2',
          agentId: 'w1',
          revision: 3,
          action: 'updated',
          actorUserId: 'u1',
          actorName: 'Lin',
          changes: [{ field: 'name', before: 'Helper', after: 'Writer' }],
          createdAt: '2026-10-01T00:00:00.000Z',
        },
        {
          id: 'h1',
          agentId: 'w1',
          revision: 1,
          action: 'created',
          actorUserId: 'u1',
          actorName: 'Lin',
          changes: [],
          createdAt: '2026-09-30T00:00:00.000Z',
        },
      ],
    },
    permissions,
  );
}

describe('the page of an agent answering through a model service', () => {
  beforeEach(() => serve(['agents.agents/manage', 'agents.services/manage']));

  it('shows its conversations and usage, then who changed which field', async () => {
    renderRoute(<ApiAgentPage />, '/agents/:agentId', '/agents/w1');
    await userEvent.click(await screen.findByTestId('api-agent-tab-activity'));
    const activity = await screen.findByTestId('api-agent-activity');
    expect(within(activity).getByText('136')).toBeInTheDocument();
    expect(within(activity).getByText('38')).toBeInTheDocument();
    expect(within(activity).getByText('4.2M')).toBeInTheDocument();
    expect(within(activity).getByText('$186.40')).toBeInTheDocument();
    expect(within(activity).getByText('November returns')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('api-agent-tab-history'));
    const history = await screen.findByTestId('api-agent-history');
    expect(within(history).getAllByRole('listitem')[0]).toHaveTextContent(
      'agents.api.history.actions.updated',
    );
    expect(history).toHaveTextContent('Helper → Writer');
    expect(
      api.calls.filter((call) => call.path === 'agents/w1/history'),
    ).toHaveLength(1);
  });

  it('opens the add-a-model-service dialog from the model drop-down', async () => {
    renderRoute(<ApiAgentPage />, '/agents/:agentId', '/agents/w1');
    await userEvent.click(
      await screen.findByRole('combobox', { name: /agents\.api\.model/u }),
    );
    await userEvent.click(await screen.findByTestId('api-agent-new-service'));
    expect(
      await screen.findByRole('dialog', { name: 'services.add.title' }),
    ).toBeInTheDocument();
  });

  it('offers no new model service to who does not manage services', async () => {
    serve(['agents.agents/manage']);
    renderRoute(<ApiAgentPage />, '/agents/:agentId', '/agents/w1');
    await userEvent.click(
      await screen.findByRole('combobox', { name: /agents\.api\.model/u }),
    );
    await waitFor(() =>
      expect(screen.getAllByRole('option').length).toBeGreaterThan(0),
    );
    expect(screen.queryByTestId('api-agent-new-service')).toBeNull();
  });

  it('opens an agent on machines on its own page, with why it waits and where it runs', async () => {
    renderRoute(<ApiAgentPage />, '/agents/:agentId', '/agents/sonnet');
    expect(
      await screen.findByTestId('agent-unusable-reason'),
    ).toHaveTextContent('agents.why.noRunner');
    expect(
      screen.getByText('agents.why.fix.runtimes').closest('a'),
    ).toHaveAttribute('href', expect.stringContaining('runtimes'));
    await userEvent.click(
      within(screen.getByTestId('runner-agent-advanced')).getByText(
        'agents.machine.advanced',
      ),
    );
    expect(screen.getByText('agents.machine.whereAny')).toBeInTheDocument();
    expect(screen.getByTestId('agent-good-at')).toBeInTheDocument();
  });
});
