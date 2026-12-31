import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  DropdownMenu,
  DropdownMenuContent,
} from '../../client/components/ui/dropdown-menu.js';
import { callsTo, clientMocks, resetApi } from './fake-client.js';

let currentUserId: string | null = 'user-1';

vi.mock('@nocobase/app-client', async () => ({
  ...(await clientMocks.appClient()),
  useClientApplication: () => ({ runtime: { basename: '/main' } }),
}));
vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({
    session: currentUserId ? { user: { id: currentUserId } } : null,
    isPending: false,
  }),
}));
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());

const { CliUserMenuItem, CliUserMenuOverlay } =
  await import('../../client/launchers/cli-user-menu-item.js');
const { offersCli, setCliDialogOpen } =
  await import('../../client/shell/cli-entry-store.js');
const { agentsQueryClient } = await import('../../client/query.js');

afterEach(() => {
  currentUserId = 'user-1';
  setCliDialogOpen(false);
  cleanup();
  agentsQueryClient().clear();
});

const enabledInfo = {
  enabled: true,
  readOnly: false,
  allowed: true,
  available: true,
  source: 'tarball' as const,
  bin: 'acme-crm',
  displayName: 'Acme CRM',
  envPrefix: 'ACME_CRM',
  version: '1.2.0',
  hasSkills: true,
  canManage: false,
  canManageAccess: false,
};

function renderEntry(closeMenu = vi.fn()) {
  return {
    closeMenu,
    ...render(
      <MemoryRouter>
        <DropdownMenu open>
          <DropdownMenuContent>
            <CliUserMenuItem closeMenu={closeMenu} />
          </DropdownMenuContent>
        </DropdownMenu>
        <CliUserMenuOverlay />
      </MemoryRouter>,
    ),
  };
}

describe('Use <App> in Agent menu item and onboarding dialog', () => {
  it('offers the account menu entry only when allowed and either enabled+available or enableable', () => {
    expect(offersCli(enabledInfo)).toBe(true);
    expect(
      offersCli({ ...enabledInfo, allowed: false, canManageAccess: true }),
    ).toBe(false);
    expect(offersCli({ ...enabledInfo, enabled: false })).toBe(false);
    expect(
      offersCli({ ...enabledInfo, enabled: false, canManageAccess: true }),
    ).toBe(true);
    expect(offersCli({ ...enabledInfo, available: false })).toBe(false);
    expect(
      offersCli({ ...enabledInfo, available: false, canManage: true }),
    ).toBe(true);
  });

  it('skips querying when signed out and hides when disallowed, disabled, or unavailable to non-managers', async () => {
    currentUserId = null;
    resetApi({
      'agents/cli/info': () => enabledInfo,
    });
    renderEntry();
    expect(callsTo('GET', 'agents/cli/info')).toHaveLength(0);
    expect(screen.queryByTestId('agents-use-in-agent-menu-item')).toBeNull();

    cleanup();
    agentsQueryClient().clear();
    currentUserId = 'user-1';
    resetApi({
      'agents/cli/info': () => ({ ...enabledInfo, allowed: false }),
    });
    renderEntry();
    await waitFor(() =>
      expect(callsTo('GET', 'agents/cli/info')).toHaveLength(1),
    );
    expect(screen.queryByTestId('agents-use-in-agent-menu-item')).toBeNull();

    cleanup();
    agentsQueryClient().clear();
    resetApi({
      'agents/cli/info': () => ({ ...enabledInfo, enabled: false }),
    });
    renderEntry();
    await waitFor(() =>
      expect(callsTo('GET', 'agents/cli/info')).toHaveLength(1),
    );
    expect(screen.queryByTestId('agents-use-in-agent-menu-item')).toBeNull();

    cleanup();
    agentsQueryClient().clear();
    resetApi({
      'agents/cli/info': () => ({
        ...enabledInfo,
        available: false,
        version: null,
      }),
    });
    renderEntry();
    await waitFor(() =>
      expect(callsTo('GET', 'agents/cli/info')).toHaveLength(1),
    );
    expect(screen.queryByTestId('agents-use-in-agent-menu-item')).toBeNull();
  });

  it('mints a download token on open, isolates accounts, and displays prompt, manual, and API key tabs', async () => {
    let mintedCount = 0;
    let allowedForCurrentUser = true;
    resetApi({
      'agents/cli/info': () => ({
        ...enabledInfo,
        readOnly: true,
        allowed: allowedForCurrentUser,
      }),
      'POST agents/dist/downloadTokens': () => {
        mintedCount += 1;
        return {
          token: `fgdl_token_${mintedCount}`,
          expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
          maxDownloads: 3,
        };
      },
    });

    const view = renderEntry();
    const trigger = await screen.findByTestId('agents-use-in-agent-menu-item');
    expect(trigger.textContent).toContain('Acme CRM');
    // Token is minted only when the dialog opens, not on menu render.
    expect(callsTo('POST', 'agents/dist/downloadTokens')).toHaveLength(0);

    fireEvent.click(trigger);
    expect(view.closeMenu).toHaveBeenCalledTimes(1);

    await waitFor(() =>
      expect(callsTo('POST', 'agents/dist/downloadTokens')).toHaveLength(1),
    );
    expect(screen.getByTestId('agents-cli-dialog-read-only')).toHaveTextContent(
      'cli.readOnlyBadge',
    );
    expect(await screen.findByText(/fgdl_token_1/u)).toBeTruthy();
    expect(
      screen.getByText(/3\. cli\.promptSteps\.skills\(bin=acme-crm\)/u),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'cli.tabs.manual' }));
    expect(screen.getByText(/acme-crm login --server/u)).toBeTruthy();
    expect(screen.getByText(/acme-crm skills install/u)).toBeTruthy();
    expect(screen.getByText(/4\. cli\.steps\.verify/u)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'cli.tabs.apiKey' }));
    expect(await screen.findByText(/ACME_CRM_SERVER/u)).toBeTruthy();
    expect(screen.getByText(/ACME_CRM_API_KEY/u)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /cli\.manageKeys/u }),
    ).toHaveAttribute('href', '/me/api-keys');

    fireEvent.click(
      screen.getByRole('button', { name: /cli\.regenerateToken/u }),
    );
    await waitFor(() =>
      expect(callsTo('POST', 'agents/dist/downloadTokens')).toHaveLength(2),
    );
    fireEvent.click(screen.getByRole('tab', { name: 'cli.tabs.agent' }));
    expect(await screen.findByText(/fgdl_token_2/u)).toBeTruthy();

    // Switching to another signed-in user does not reuse the previous user's cli/info cache or token.
    currentUserId = 'user-2';
    allowedForCurrentUser = false;
    view.rerender(
      <MemoryRouter>
        <DropdownMenu open>
          <DropdownMenuContent>
            <CliUserMenuItem closeMenu={view.closeMenu} />
          </DropdownMenuContent>
        </DropdownMenu>
        <CliUserMenuOverlay />
      </MemoryRouter>,
    );
    await waitFor(() =>
      expect(callsTo('GET', 'agents/cli/info')).toHaveLength(2),
    );
    expect(screen.queryByTestId('agents-use-in-agent-menu-item')).toBeNull();
    expect(screen.queryByText(/fgdl_token_2/u)).toBeNull();
  });

  it('lets an access manager enable disabled CLI access directly from the dialog', async () => {
    let enabled = false;
    resetApi({
      'agents/cli/info': () => ({
        ...enabledInfo,
        enabled,
        canManageAccess: true,
      }),
      'PATCH agents/cli/settings': (request) => {
        enabled = Boolean((request.json as { enabled?: boolean }).enabled);
        return {
          settings: {
            enabled,
            readOnly: false,
            bin: 'acme-crm',
            configuredBin: 'acme-crm',
            defaultBin: 'acme-crm',
            product: 'acme-crm',
            displayName: 'Acme CRM',
            configuredDisplayName: '',
            defaultDisplayName: 'Acme CRM',
            envPrefix: 'ACME_CRM',
            binEditable: true,
            excludedModules: [],
            installScriptPath: '/main/api/agents/dist/installScript',
            available: true,
            source: 'tarball',
            version: '1.2.0',
            hasSkills: true,
            revision: 'r2',
            storeEnabled: true,
            canManage: true,
            modules: [],
          },
        };
      },
      'POST agents/dist/downloadTokens': () => ({
        token: 'fgdl_after_enable',
        expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
        maxDownloads: 3,
      }),
    });

    renderEntry();
    fireEvent.click(await screen.findByTestId('agents-use-in-agent-menu-item'));
    expect(
      await screen.findByTestId('agents-cli-dialog-disabled'),
    ).toBeTruthy();
    expect(callsTo('POST', 'agents/dist/downloadTokens')).toHaveLength(0);

    fireEvent.click(screen.getByTestId('agents-cli-enable-now'));
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/cli/settings')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/cli/settings')[0]?.json).toEqual({
      enabled: true,
    });
    expect(await screen.findByText(/fgdl_after_enable/u)).toBeTruthy();
  });

  it('keeps step numbering contiguous when no skills are bundled', async () => {
    resetApi({
      'agents/cli/info': () => ({
        ...enabledInfo,
        hasSkills: false,
      }),
      'POST agents/dist/downloadTokens': () => ({
        token: 'fgdl_no_skills',
        expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
        maxDownloads: 3,
      }),
    });

    renderEntry();
    fireEvent.click(await screen.findByTestId('agents-use-in-agent-menu-item'));
    expect(await screen.findByText(/fgdl_no_skills/u)).toBeTruthy();
    expect(screen.getByText(/3\. cli\.promptSteps\.login/u)).toBeTruthy();
    expect(screen.getByText(/4\. cli\.promptSteps\.verify/u)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'cli.tabs.manual' }));
    expect(await screen.findByText(/3\. cli\.steps\.verify/u)).toBeTruthy();
    expect(screen.queryByText(/cli\.steps\.skills/u)).toBeNull();
  });

  it('shows build instructions to managers when no CLI artifact is available yet', async () => {
    resetApi({
      'agents/cli/info': () => ({
        ...enabledInfo,
        available: false,
        source: null,
        version: null,
        hasSkills: false,
        canManage: true,
      }),
    });

    renderEntry();
    const trigger = await screen.findByTestId('agents-use-in-agent-menu-item');
    fireEvent.click(trigger);

    expect(
      await screen.findByText(/pnpm nocobase cli build --universal/u),
    ).toBeTruthy();
    expect(screen.getByText(/pnpm nocobase cli link/u)).toBeTruthy();
    expect(callsTo('POST', 'agents/dist/downloadTokens')).toHaveLength(0);
  });
});
