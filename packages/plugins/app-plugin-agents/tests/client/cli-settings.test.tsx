import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CliSettingsView } from '../../shared/cli-access.js';
import { callsTo, clientMocks, FakeApiError, resetApi } from './fake-client.js';
import { renderPage } from './render.js';

vi.mock('@nocobase/app-client', async () => ({
  ...(await clientMocks.appClient()),
  useClientApplication: () => ({ runtime: { basename: '/main' } }),
}));
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({
    session: { user: { id: 'user-1' } },
    isPending: false,
  }),
}));

const { CliSettingsContent } =
  await import('../../client/pages/cli/settings.js');
const { agentsQueryClient } = await import('../../client/query.js');

afterEach(() => {
  cleanup();
  agentsQueryClient().clear();
});

const baseSettings: CliSettingsView = {
  enabled: true,
  readOnly: false,
  bin: 'nb-pro',
  configuredBin: '',
  defaultBin: 'nb-pro',
  product: 'nb-pro',
  displayName: 'NocoBase',
  configuredDisplayName: '',
  defaultDisplayName: 'NocoBase',
  envPrefix: 'NB_PRO',
  binEditable: true,
  excludedModules: [],
  installScriptPath: '/main/api/agents/dist/installScript',
  available: true,
  source: 'tarball',
  version: '3.0.0',
  hasSkills: true,
  revision: 'r1',
  storeEnabled: true,
  canManage: true,
  modules: [
    {
      module: 'mail',
      name: 'Mail',
      description: 'List messages; Send message',
      category: 'business',
      open: true,
      commands: [
        {
          commandId: 'mail:message:list',
          command: 'mail message list',
          summary: 'List messages',
          method: 'GET',
          readOnly: true,
          destructive: false,
        },
        {
          commandId: 'mail:message:send',
          command: 'mail message send',
          summary: 'Send a message',
          method: 'POST',
          readOnly: false,
          destructive: false,
        },
      ],
    },
    {
      module: 'inbox',
      name: 'Inbox',
      description: 'List inbox messages',
      category: 'business',
      open: true,
      commands: [
        {
          commandId: 'inbox:messages:list',
          command: 'inbox messages list',
          summary: 'List inbox messages',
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
      commands: [
        {
          commandId: 'user:get',
          command: 'user get',
          summary: 'Get a user',
          method: 'GET',
          readOnly: true,
          destructive: false,
        },
      ],
    },
  ],
};

const Layout = ({
  status,
  children,
}: {
  readonly status?: ReactNode;
  readonly children: ReactNode;
}) => (
  <div>
    <div data-testid='layout-status'>{status}</div>
    {children}
  </div>
);

async function renderSettings(
  overrides: Partial<CliSettingsView> = {},
  extraRoutes: Record<string, (req: { json?: unknown }) => unknown> = {},
) {
  const current = { ...baseSettings, ...overrides };
  resetApi({
    'agents/cli/settings': () => current,
    'agents/cli/info': () => ({
      enabled: current.enabled,
      readOnly: current.readOnly,
      allowed: true,
      available: current.available,
      source: current.source,
      bin: current.bin,
      displayName: current.displayName,
      envPrefix: current.envPrefix,
      version: current.version,
      hasSkills: current.hasSkills,
      canManage: current.canManage,
      canManageAccess: current.canManage,
    }),
    'POST agents/dist/downloadTokens': () => ({
      token: 'fgdl_guide_token',
      expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      maxDownloads: 3,
    }),
    ...extraRoutes,
  });
  renderPage(<CliSettingsContent layout={Layout} />);
  return screen.findByTestId('agents-cli-modules');
}

describe('CLI access settings', () => {
  it('expands a module to show live commands with active bin and read-only strike-through', async () => {
    const user = userEvent.setup();
    const card = await renderSettings();

    const mail = within(card).getByTestId('agents-cli-module-mail');
    expect(mail).toHaveTextContent('cliSettings.modules.commandCount(count=2)');

    await user.click(
      within(mail).getByRole('button', {
        name: 'cliSettings.modules.viewCommands',
      }),
    );
    const listRow = screen.getByTestId('agents-cli-command-mail:message:list');
    const sendRow = screen.getByTestId('agents-cli-command-mail:message:send');
    expect(listRow).toHaveTextContent('nb-pro mail message list');
    expect(listRow).toHaveTextContent('List messages');
    expect(listRow).toHaveTextContent('cliSettings.modules.read');
    expect(sendRow).toHaveTextContent('nb-pro mail message send');
    expect(sendRow).toHaveTextContent('cliSettings.modules.write');
    expect(sendRow).not.toHaveAttribute('data-blocked');

    // Changing the command name updates the command preview and envPrefix live, and shows rename warning.
    const binInput = screen.getByTestId('agents-cli-bin');
    await user.clear(binInput);
    await user.type(binInput, 'acme-crm');
    expect(screen.getByTestId('agents-cli-env-preview')).toHaveTextContent(
      'cliSettings.brand.envPrefixHint(prefix=ACME_CRM)',
    );
    expect(screen.getByTestId('agents-cli-rename-warning')).toHaveTextContent(
      'cliSettings.brand.renameWarning(from=nb-pro,to=acme-crm)',
    );
    expect(listRow).toHaveTextContent('acme-crm mail message list');

    // Turning on read-only mode marks write commands blocked and updates command count.
    await user.click(screen.getByTestId('agents-cli-read-only'));
    expect(screen.getByTestId('agents-cli-read-only-banner')).toBeVisible();
    expect(mail).toHaveTextContent('cliSettings.modules.commandCount(count=1)');
    expect(sendRow).toHaveAttribute('data-blocked', 'true');
  });

  it('validates reserved or malformed bin names and blocks saving until fixed', async () => {
    const user = userEvent.setup();
    await renderSettings();

    const binInput = screen.getByTestId('agents-cli-bin');
    await user.clear(binInput);
    await user.type(binInput, 'main');
    expect(screen.getByTestId('agents-cli-bin-error')).toHaveTextContent(
      'cliSettings.brand.binReservedError(bin=main)',
    );
    expect(screen.getByTestId('agents-cli-save')).toBeDisabled();

    await user.clear(binInput);
    await user.type(binInput, 'Bad_Bin!');
    expect(screen.getByTestId('agents-cli-bin-error')).toHaveTextContent(
      'cliSettings.brand.binFormatError',
    );
    expect(screen.getByTestId('agents-cli-save')).toBeDisabled();

    await user.clear(binInput);
    await user.type(binInput, 'acme-cli');
    expect(screen.queryByTestId('agents-cli-bin-error')).toBeNull();
    expect(screen.getByTestId('agents-cli-save')).toBeEnabled();
  });

  it('saves updated settings and refetches on CONFIG_REVISION_CONFLICT', async () => {
    const user = userEvent.setup();
    let conflictOnce = true;
    let savedPatch: unknown;
    await renderSettings(
      {},
      {
        'PATCH agents/cli/settings': (req) => {
          savedPatch = req.json;
          if (conflictOnce) {
            conflictOnce = false;
            throw new FakeApiError(409, 'CONFIG_REVISION_CONFLICT');
          }
          return {
            settings: {
              ...baseSettings,
              revision: 'r2',
              bin: 'acme-crm',
              configuredBin: 'acme-crm',
              displayName: 'Acme CRM',
              configuredDisplayName: 'Acme CRM',
              envPrefix: 'ACME_CRM',
              excludedModules: ['inbox'],
            },
          };
        },
      },
    );

    const binInput = screen.getByTestId('agents-cli-bin');
    await user.clear(binInput);
    await user.type(binInput, 'acme-crm');
    await user.type(screen.getByTestId('agents-cli-display-name'), 'Acme CRM');
    await user.click(
      within(screen.getByTestId('agents-cli-group-business')).getByRole(
        'checkbox',
        { name: /^Inbox/u },
      ),
    );

    await user.click(screen.getByTestId('agents-cli-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/cli/settings')).toHaveLength(1),
    );
    expect(savedPatch).toEqual({
      revision: 'r1',
      enabled: true,
      readOnly: false,
      bin: 'acme-crm',
      displayName: 'Acme CRM',
      excludedModules: ['inbox'],
    });
    // Conflict triggered a refetch.
    await waitFor(() =>
      expect(
        callsTo('GET', 'agents/cli/settings').length,
      ).toBeGreaterThanOrEqual(2),
    );

    // Retry save succeeds cleanly.
    await user.click(screen.getByTestId('agents-cli-save'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/cli/settings')).toHaveLength(2),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('agents-cli-save-bar')).toBeNull(),
    );
  });

  it('supports search by command name, tri-state group checkboxes, and read-only/npm states', async () => {
    const user = userEvent.setup();
    const card = await renderSettings({
      binEditable: false,
      source: 'npm',
    });

    expect(screen.getByTestId('agents-cli-bin')).toBeDisabled();

    // Search by command text matches the right module and locks group checkbox while searching.
    await user.type(
      within(card).getByTestId('agents-cli-module-search'),
      'user get',
    );
    expect(within(card).queryByTestId('agents-cli-group-business')).toBeNull();
    const system = within(card).getByTestId('agents-cli-group-system');
    expect(
      within(system).getByTestId('agents-cli-group-system-checkbox'),
    ).toHaveAttribute('aria-disabled', 'true');
    await user.click(
      within(card).getByRole('button', {
        name: 'cliSettings.modules.clearSearch',
      }),
    );

    // Tri-state group toggle works without collapsing groups (re-open business after search folded it).
    const business = within(card).getByTestId('agents-cli-group-business');
    await user.click(
      within(business).getByRole('button', { name: /groupOpen/u }),
    );
    const groupBox = within(business).getByTestId(
      'agents-cli-group-business-checkbox',
    );
    await user.click(
      within(business).getByRole('checkbox', { name: /^Inbox/u }),
    );
    expect(groupBox).toHaveAttribute('aria-checked', 'mixed');
    await user.click(groupBox);
    expect(groupBox).toHaveAttribute('aria-checked', 'true');

    // Open setup guide dialog from settings page.
    await user.click(screen.getByTestId('agents-cli-guide'));
    expect(await screen.findByTestId('agents-cli-dialog')).toBeVisible();
  });

  it('locks controls for view-only users while letting them inspect commands', async () => {
    const user = userEvent.setup();
    const card = await renderSettings({ canManage: false });
    expect(screen.getByTestId('agents-cli-read-only-access')).toBeVisible();
    expect(screen.getByTestId('agents-cli-bin')).toBeDisabled();
    expect(screen.getByTestId('agents-cli-display-name')).toBeDisabled();
    for (const box of within(card).getAllByRole('checkbox')) {
      expect(box).toHaveAttribute('aria-disabled', 'true');
    }
    const mail = within(card).getByTestId('agents-cli-module-mail');
    await user.click(
      within(mail).getByRole('button', {
        name: 'cliSettings.modules.viewCommands',
      }),
    );
    expect(
      screen.getByTestId('agents-cli-command-mail:message:list'),
    ).toBeVisible();
  });
});
