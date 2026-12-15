import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { callsTo, clientMocks, resetApi } from './fake-client.js';

vi.mock('@nocobase/app-client', async () => ({
  ...(await clientMocks.appClient()),
  useClientApplication: () => ({ runtime: { basename: '/main' } }),
}));
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());

const { CliUserMenuItem, CliUserMenuOverlay } =
  await import('../../client/launchers/cli-user-menu-item.js');
const { setCliDialogOpen } =
  await import('../../client/shell/cli-entry-store.js');
const { agentsQueryClient } = await import('../../client/query.js');

afterEach(() => {
  setCliDialogOpen(false);
  cleanup();
  agentsQueryClient().clear();
});

function renderEntry(closeMenu = vi.fn()) {
  return {
    closeMenu,
    ...render(
      <>
        <CliUserMenuItem closeMenu={closeMenu} />
        <CliUserMenuOverlay />
      </>,
    ),
  };
}

describe('Use <App> in agent menu item and onboarding dialog', () => {
  it('hides the entry when the caller is not allowed or when unavailable to non-managers', async () => {
    resetApi({
      'agents/cli/info': () => ({
        allowed: false,
        available: true,
        source: 'tarball',
        bin: 'acme-crm',
        displayName: 'Acme CRM',
        envPrefix: 'ACME_CRM',
        version: '1.0.0',
        hasSkills: true,
        canManage: false,
      }),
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
        allowed: true,
        available: false,
        source: null,
        bin: 'acme-crm',
        displayName: 'Acme CRM',
        envPrefix: 'ACME_CRM',
        version: null,
        hasSkills: true,
        canManage: false,
      }),
    });
    renderEntry();
    await waitFor(() =>
      expect(callsTo('GET', 'agents/cli/info')).toHaveLength(1),
    );
    expect(screen.queryByTestId('agents-use-in-agent-menu-item')).toBeNull();
  });

  it('mints a download token on open and displays branded prompt and manual steps', async () => {
    let mintedCount = 0;
    resetApi({
      'agents/cli/info': () => ({
        allowed: true,
        available: true,
        source: 'tarball',
        bin: 'acme-crm',
        displayName: 'Acme CRM',
        envPrefix: 'ACME_CRM',
        version: '1.2.0',
        hasSkills: true,
        canManage: false,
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

    const { closeMenu } = renderEntry();
    const trigger = await screen.findByTestId('agents-use-in-agent-menu-item');
    expect(trigger.textContent).toContain('Acme CRM');
    // Token is minted only when the dialog opens, not on menu render.
    expect(callsTo('POST', 'agents/dist/downloadTokens')).toHaveLength(0);

    fireEvent.click(trigger);
    expect(closeMenu).toHaveBeenCalledTimes(1);

    await waitFor(() =>
      expect(callsTo('POST', 'agents/dist/downloadTokens')).toHaveLength(1),
    );
    expect(await screen.findByText(/fgdl_token_1/u)).toBeTruthy();
    expect(
      screen.getByText(/cli\.promptSkillStep\(bin=acme-crm\)/u),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'cli.tabs.manual' }));
    expect(await screen.findByText(/ACME_CRM_API_KEY/u)).toBeTruthy();
    expect(screen.getByText(/acme-crm login --server/u)).toBeTruthy();
    expect(screen.getByText(/acme-crm skills install/u)).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /cli\.regenerateToken/u }),
    );
    await waitFor(() =>
      expect(callsTo('POST', 'agents/dist/downloadTokens')).toHaveLength(2),
    );
    expect(await screen.findByText(/fgdl_token_2/u)).toBeTruthy();
  });

  it('shows build instructions to managers when no CLI artifact is available yet', async () => {
    resetApi({
      'agents/cli/info': () => ({
        allowed: true,
        available: false,
        source: null,
        bin: 'acme-crm',
        displayName: 'Acme CRM',
        envPrefix: 'ACME_CRM',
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
