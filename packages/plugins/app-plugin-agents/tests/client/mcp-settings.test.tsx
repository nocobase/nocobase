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
const { offersMcp } = await import('../../client/shell/mcp-entry-store.js');
const { mcpClientSnippet } =
  await import('../../client/launchers/mcp-snippets.js');
const { default: mcpEnUS } = await import('../../client/locales/mcp.en-US.js');
const { default: mcpZhCN } = await import('../../client/locales/mcp.zh-CN.js');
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
      module: 'inbox',
      name: 'Inbox',
      description: 'List the messages in the inbox',
      category: 'business',
      open: true,
      actions: [
        {
          actionId: 'inbox:messages:list',
          summary: 'List the messages in the inbox',
          method: 'GET',
          readOnly: true,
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

async function renderSettings(overrides: Partial<McpSettingsView> = {}) {
  resetApi({
    'agents/mcp/settings': () => ({ ...settings, ...overrides }),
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

describe('MCP access settings', () => {
  it('requires Use MCP for the account menu even when the caller can manage settings', () => {
    const info = {
      appName: 'Acme',
      endpoint: settings.endpoint,
      readOnly: false,
      enabled: true,
      canUse: true,
      canManage: false,
    };
    expect(offersMcp(info)).toBe(true);
    expect(offersMcp({ ...info, canUse: false, canManage: true })).toBe(false);
    expect(offersMcp({ ...info, enabled: false })).toBe(false);
    expect(offersMcp({ ...info, enabled: false, canManage: true })).toBe(true);
  });

  it('lists modules without hints or descriptions and explains each action on hover', async () => {
    const user = userEvent.setup();
    const card = await renderSettings();
    const business = within(card).getByTestId('agents-mcp-group-business');
    expect(
      within(business).getByRole('button', { expanded: true }),
    ).toHaveTextContent(
      /^mcp\.modules\.businessmcp\.modules\.groupOpen\(open=2,total=2\)$/u,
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

  it('opens both groups at once and checks a group without folding it', async () => {
    const user = userEvent.setup();
    const card = await renderSettings();
    expect(within(card).queryByTestId('agents-mcp-select-all')).toBeNull();
    expect(within(card).queryByTestId('agents-mcp-clear-system')).toBeNull();
    const business = within(card).getByTestId('agents-mcp-group-business');
    const system = within(card).getByTestId('agents-mcp-group-system');
    const trigger = (group: HTMLElement) =>
      within(group).getByRole('button', { name: /groupOpen/u });
    expect(trigger(business)).toHaveAttribute('aria-expanded', 'true');
    expect(trigger(system)).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger(system));
    expect(trigger(business)).toHaveAttribute('aria-expanded', 'true');
    expect(trigger(system)).toHaveAttribute('aria-expanded', 'true');
    expect(within(system).getByTestId('agents-mcp-module-user')).toBeVisible();

    const groupBox = within(business).getByTestId(
      'agents-mcp-group-business-checkbox',
    );
    expect(groupBox).toHaveAttribute('aria-checked', 'true');
    await user.click(
      within(business).getByRole('checkbox', { name: /^Inbox/u }),
    );
    expect(groupBox).toHaveAttribute('aria-checked', 'mixed');
    expect(trigger(business)).toHaveTextContent('groupOpen(open=1,total=2)');
    await user.click(groupBox);
    expect(groupBox).toHaveAttribute('aria-checked', 'true');
    await user.click(groupBox);
    expect(groupBox).toHaveAttribute('aria-checked', 'false');
    for (const name of [/^Mail/u, /^Inbox/u])
      expect(within(business).getByRole('checkbox', { name })).toHaveAttribute(
        'aria-checked',
        'false',
      );
    // Checking and unchecking the group left both groups open.
    expect(trigger(business)).toHaveAttribute('aria-expanded', 'true');
    expect(trigger(system)).toHaveAttribute('aria-expanded', 'true');
    expect(within(card).getByTestId('agents-mcp-open-count')).toHaveTextContent(
      'mcp.modules.open(open=1,total=3)',
    );
  });

  it('opens the groups a search matches and locks their group checkboxes meanwhile', async () => {
    const user = userEvent.setup();
    const card = await renderSettings();
    // Leave one business module unchecked, so clearing the search cannot pass by checking everything.
    await user.click(
      within(within(card).getByTestId('agents-mcp-group-business')).getByRole(
        'checkbox',
        { name: /^Inbox/u },
      ),
    );
    const openCount = within(card).getByTestId(
      'agents-mcp-open-count',
    ).textContent;
    await user.type(
      within(card).getByTestId('agents-mcp-module-search'),
      'user',
    );
    expect(within(card).queryByTestId('agents-mcp-group-business')).toBeNull();
    const system = within(card).getByTestId('agents-mcp-group-system');
    expect(
      within(system).getByRole('button', { name: /groupOpen/u }),
    ).toHaveAttribute('aria-expanded', 'true');
    expect(within(system).getByTestId('agents-mcp-module-user')).toBeVisible();
    expect(
      within(system).getByTestId('agents-mcp-group-system-checkbox'),
    ).toHaveAttribute('aria-disabled', 'true');
    // One click empties the search and lists every module again, leaving which ones are checked as they were.
    await user.click(
      within(card).getByRole('button', { name: 'mcp.modules.clearSearch' }),
    );
    expect(within(card).getByTestId('agents-mcp-module-search')).toHaveValue(
      '',
    );
    expect(
      within(card).queryByRole('button', { name: 'mcp.modules.clearSearch' }),
    ).toBeNull();
    expect(within(card).getByTestId('agents-mcp-group-business')).toBeVisible();
    expect(within(system).getByTestId('agents-mcp-module-user')).toBeVisible();
    expect(
      within(card).getByTestId('agents-mcp-group-system-checkbox'),
    ).not.toHaveAttribute('aria-disabled');
    const business = within(card).getByTestId('agents-mcp-group-business');
    expect(
      within(business).getByTestId('agents-mcp-group-business-checkbox'),
    ).toHaveAttribute('aria-checked', 'mixed');
    // The search folded the business group; unfolding it shows each module as it was.
    const businessTrigger = within(business).getByRole('button', {
      name: /groupOpen/u,
    });
    expect(businessTrigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(businessTrigger);
    expect(
      within(business).getByRole('checkbox', { name: /^Inbox/u }),
    ).toHaveAttribute('aria-checked', 'false');
    expect(
      within(business).getByRole('checkbox', { name: /^Mail/u }),
    ).toHaveAttribute('aria-checked', 'true');
    for (const box of within(system).getAllByRole('checkbox'))
      expect(box).toHaveAttribute('aria-checked', 'true');
    expect(within(card).getByTestId('agents-mcp-open-count')).toHaveTextContent(
      openCount!,
    );
  });

  it('offers to clear a search that matches no module, and hides the search while no module offers actions', async () => {
    const user = userEvent.setup();
    const card = await renderSettings();
    await user.type(
      within(card).getByTestId('agents-mcp-module-search'),
      'zzz',
    );
    expect(within(card).getByText('mcp.modules.noMatch')).toBeVisible();
    await user.click(
      within(card).getByRole('button', { name: 'list.clearFilters' }),
    );
    expect(within(card).getByTestId('agents-mcp-group-business')).toBeVisible();
    cleanup();
    agentsQueryClient().clear();
    const empty = await renderSettings({ modules: [] });
    expect(within(empty).getByText('mcp.modules.empty')).toBeVisible();
    expect(within(empty).queryByTestId('agents-mcp-module-search')).toBeNull();
  });

  it('lets a member who may only read fold and unfold the groups, but not check anything', async () => {
    const user = userEvent.setup();
    const card = await renderSettings({ canManage: false });
    const system = within(card).getByTestId('agents-mcp-group-system');
    for (const box of within(card).getAllByRole('checkbox'))
      expect(box).toHaveAttribute('aria-disabled', 'true');
    const trigger = within(system).getByRole('button', {
      name: /groupOpen/u,
    });
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(within(system).getByTestId('agents-mcp-module-user')).toBeVisible();
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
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
        `mcp.dialog.snippets.prompt(name=nocobase-app,url=${url},key=<YOUR_API_KEY>)`,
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

  it('has the generic prompt configure a placeholder and leave the key to the person', () => {
    const url = 'https://acme.example/main/api/mcp';
    for (const [locale, wording] of [
      [
        mcpEnUS,
        [
          'your user-level configuration file',
          'never to a file in a shared project',
          'Tell me the full path of the file you changed',
          'Never ask me for the API key',
          'Wait until I tell you I have filled it in',
        ],
      ],
      [
        mcpZhCN,
        [
          '用户级配置文件',
          '不要写进共享项目',
          '告诉我你修改的配置文件的完整路径',
          '不要在聊天中向我索要 API Key',
          '等我告诉你已经填好后',
        ],
      ],
    ] as const) {
      const prompt = mcpClientSnippet('prompt', url, (key, values = {}) =>
        Object.entries(values).reduce(
          (text, [name, value]) => text.replaceAll(`{{${name}}}`, value),
          (locale.mcp.dialog.snippets as Record<string, string>)[key] ?? key,
        ),
      );
      expect(prompt).toContain(url);
      expect(prompt).toContain('Authorization: Bearer <YOUR_API_KEY>');
      expect(prompt).not.toMatch(/\{\{/u);
      for (const part of wording) expect(prompt).toContain(part);
      // The person replaces the placeholder before the agent connects.
      expect(prompt.indexOf('<YOUR_API_KEY>')).toBeLessThan(
        prompt.indexOf('list_modules'),
      );
    }
  });
});
