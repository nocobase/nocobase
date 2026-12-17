import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { McpSettingsView } from '../../shared/mcp.js';
import { clientMocks, resetApi } from './fake-client.js';
import { renderPage } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({
    session: { user: { id: 'user-1' } },
    isPending: false,
  }),
}));

const { McpSettingsContent } =
  await import('../../client/pages/mcp/settings.js');
const { agentsQueryClient } = await import('../../client/query.js');

afterEach(() => {
  cleanup();
  agentsQueryClient().clear();
});

const settings: McpSettingsView = {
  enabled: true,
  readOnly: false,
  excludedModules: [],
  endpoint: '/main/api/mcp',
  revision: 'r1',
  storeEnabled: true,
  canManage: true,
  modules: [
    {
      module: 'mail',
      name: 'Mail',
      description: 'List the messages; Send a message',
      category: 'business',
      open: true,
      actions: [
        {
          actionId: 'mail:message:list',
          summary: 'List the messages',
          method: 'GET',
          readOnly: true,
          destructive: false,
        },
        {
          actionId: 'mail:message:send',
          summary: 'Send a message',
          description: 'Queues the message for delivery.',
          method: 'POST',
          readOnly: false,
          destructive: false,
        },
      ],
    },
    {
      module: 'user',
      name: 'Users',
      description: 'Get a user',
      category: 'system',
      open: true,
      actions: [
        {
          actionId: 'user:get',
          summary: 'Get a user',
          method: 'GET',
          readOnly: true,
          destructive: false,
        },
      ],
    },
  ],
};

const Layout = ({ children }: { readonly children: ReactNode }) => (
  <>{children}</>
);

async function renderSettings() {
  resetApi({
    'agents/mcp/settings': () => settings,
    'agents/mcp/info': () => ({
      appName: 'Acme',
      enabled: true,
      readOnly: false,
      endpoint: settings.endpoint,
      canUse: true,
      canManage: true,
    }),
  });
  renderPage(<McpSettingsContent layout={Layout} />);
  return screen.findByTestId('agents-mcp-modules');
}

describe('MCP Server settings', () => {
  it('lists modules without hints or descriptions and explains each action on hover', async () => {
    const user = userEvent.setup();
    const card = await renderSettings();
    const business = within(card).getByTestId('agents-mcp-group-business');
    expect(
      within(business).getByRole('button', { expanded: true }),
    ).toHaveTextContent(
      /^mcp\.modules\.businessmcp\.modules\.groupOpen\(open=1,total=1\)$/u,
    );
    const mail = within(card).getByTestId('agents-mcp-module-mail');
    expect(mail).not.toHaveTextContent('List the messages; Send a message');
    expect(mail).toHaveTextContent('mcp.modules.actionCount(count=2)');

    await user.click(
      within(mail).getByRole('button', { name: 'mcp.modules.viewActions' }),
    );
    expect(mail).not.toHaveTextContent('actionsPreview');
    for (const [actionId, lines] of [
      ['mail:message:list', ['List the messages']],
      [
        'mail:message:send',
        ['Send a message', 'Queues the message for delivery.'],
      ],
    ] as const) {
      await user.hover(screen.getByTestId(`agents-mcp-action-${actionId}`));
      const tooltip = await screen.findByTestId('agents-mcp-action-tooltip');
      for (const line of lines) expect(tooltip).toHaveTextContent(line);
      await user.unhover(screen.getByTestId(`agents-mcp-action-${actionId}`));
      await waitFor(() =>
        expect(screen.queryByTestId('agents-mcp-action-tooltip')).toBeNull(),
      );
    }
  });
});

describe('MCP setup guide', () => {
  it('offers Claude Code, Cursor, Codex, OpenCode and a generic prompt, each copyable', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    await renderSettings();
    await user.click(
      screen.getByRole('button', { name: /mcp\.endpoint\.guide/u }),
    );
    const dialog = await screen.findByTestId('agents-mcp-dialog');
    const tabs = within(dialog).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'mcp.dialog.tabs.claudeCode',
      'mcp.dialog.tabs.cursor',
      'mcp.dialog.tabs.codex',
      'mcp.dialog.tabs.opencode',
      'mcp.dialog.tabs.prompt',
    ]);
    const url = `${window.location.origin}/main/api/mcp`;
    const expected = {
      claudeCode: ['claude mcp add --transport http nocobase-app', url],
      cursor: ['"mcpServers"', `"url": "${url}"`],
      codex: [
        `codex mcp add nocobase-app --url ${url}`,
        '[mcp_servers.nocobase-app]',
        'bearer_token_env_var = "NOCOBASE_API_KEY"',
      ],
      opencode: [
        '"type": "remote"',
        '"oauth": false',
        '"Authorization": "Bearer {env:NOCOBASE_API_KEY}"',
      ],
      prompt: [
        `mcp.dialog.snippets.prompt(name=nocobase-app,url=${url},key=<YOUR_API_KEY>,env=NOCOBASE_API_KEY)`,
      ],
    };
    for (const [name, parts] of Object.entries(expected)) {
      await user.click(within(dialog).getByTestId(`agents-mcp-tab-${name}`));
      const snippet = within(dialog).getByTestId(`agents-mcp-snippet-${name}`);
      for (const part of parts) expect(snippet.textContent).toContain(part);
      writeText.mockClear();
      await user.click(within(dialog).getByTestId(`agents-mcp-copy-${name}`));
      await waitFor(() =>
        expect(writeText).toHaveBeenCalledWith(snippet.textContent),
      );
    }
    expect(dialog).not.toHaveTextContent(/Claude Desktop|claudeDesktop/u);
  });
});
