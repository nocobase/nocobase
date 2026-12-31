import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import configExample from '../client/index.js';
import enUS from '../client/locales/en-US.js';
import ExampleSettingsPage from '../client/pages/settings-page.js';

const item = (field: string, value: unknown) => ({
  path: `example.${field}`,
  value,
  source: 'store',
  editable: true,
  actions: ['set', 'reset'],
});

const settings = {
  revision: 'rev-1-abcdef',
  storeEnabled: true,
  storeName: 'database',
  canManage: true,
  items: [
    item('timeoutMs', 5000),
    item('enabled', true),
    item('pageSize', 25),
    item('apiSecret', '[redacted]'),
    item('defaultProvider', 'primary'),
  ],
  providers: [
    {
      name: 'primary',
      path: 'example.providers.primary',
      variant: 'http',
      inDeployment: false,
      stored: true,
      protected: false,
      editable: true,
      deletable: true,
      hasSecret: true,
    },
  ],
  runtime: {
    enabled: true,
    pageSize: 25,
    timeoutMs: 5000,
    defaultProvider: 'primary',
    hasApiSecret: true,
    activeProviders: ['primary'],
  },
};

interface Sent {
  readonly method: string;
  readonly path: string;
  readonly json?: unknown;
}

/** Renders the page over an API that answers every write with `written`, and returns the writes it received. */
async function renderPage({
  read = () => settings,
  written = { ...settings, revision: 'rev-2-abcdef' },
}: {
  readonly read?: () => object;
  readonly written?: object;
} = {}): Promise<Sent[]> {
  const sent: Sent[] = [];
  await renderWithApp(<ExampleSettingsPage />, {
    plugins: [configExample()],
    locale: 'en-US',
    fetch: answerApi(({ method, path, json }) => {
      if (method === 'GET' && path === 'example/settings')
        return { data: read() };
      if (!path.startsWith('example/'))
        return new Response(null, { status: 404 });
      sent.push({ method, path, json });
      return { data: written };
    }),
  });
  return sent;
}

const button = (name: string) => screen.getByRole('button', { name });
const pageSize = () =>
  screen.findByRole('spinbutton', { name: enUS.server.pageSizeLabel });

describe('the example settings page', () => {
  it('shows the stored values and never the secret', async () => {
    await renderPage();
    expect(await pageSize()).toHaveValue(25);
    expect(
      screen.getByRole('checkbox', { name: enUS.server.enabledLabel }),
    ).toBeChecked();
    expect(screen.getByLabelText(enUS.server.apiSecretLabel)).toHaveValue('');
    expect(screen.getByText('Store: database')).toBeInTheDocument();
    expect(screen.getByText('Rev rev-1-ab')).toBeInTheDocument();
    expect(screen.getByText('5000 ms')).toBeInTheDocument();
  });

  it('is read-only and says why while the configuration store is off', async () => {
    await renderPage({
      read: () => ({ ...settings, storeEnabled: false, storeName: 'none' }),
    });
    expect(await pageSize()).toBeDisabled();
    expect(
      screen.getByText(/Runtime configuration store is disabled \(none\)/u),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(enUS.server.apiSecretLabel)).toBeDisabled();
    expect(button(enUS.server.save)).toBeDisabled();
    expect(button(enUS.server.reset)).toBeDisabled();
    fireEvent.click(screen.getByRole('tab', { name: /Named providers/u }));
    expect(button(enUS.providers.saveProvider)).toBeDisabled();
    expect(button(enUS.providers.delete)).toBeDisabled();
  });

  it('saves the edited values with the revision they were read at', async () => {
    const sent = await renderPage();
    fireEvent.change(await pageSize(), { target: { value: '40' } });
    const secret = screen.getByLabelText(enUS.server.apiSecretLabel);
    fireEvent.change(secret, { target: { value: ' s3cret ' } });
    fireEvent.click(button(enUS.server.save));
    expect(await screen.findByText(enUS.toasts.saved)).toBeInTheDocument();
    expect(sent).toEqual([
      {
        method: 'PATCH',
        path: 'example/settings',
        json: {
          revision: 'rev-1-abcdef',
          enabled: true,
          pageSize: 40,
          defaultProvider: 'primary',
          apiSecret: 's3cret',
        },
      },
    ]);
    expect(secret).toHaveValue('');
    // The answer is what the form shows from then on.
    expect(await pageSize()).toHaveValue(25);
    expect(screen.getByText('Rev rev-2-ab')).toBeInTheDocument();
  });

  it('refuses a page size out of range without sending it', async () => {
    const sent = await renderPage();
    fireEvent.change(await pageSize(), { target: { value: '101' } });
    fireEvent.click(button(enUS.server.save));
    expect(
      await screen.findByText(enUS.toasts.invalidPageSize),
    ).toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  it('clears the stored secret', async () => {
    const sent = await renderPage();
    await pageSize();
    fireEvent.click(button(enUS.server.reset));
    expect(
      await screen.findByText(enUS.toasts.secretCleared),
    ).toBeInTheDocument();
    expect(sent).toEqual([
      {
        method: 'PATCH',
        path: 'example/settings',
        json: { revision: 'rev-1-abcdef', apiSecret: null },
      },
    ]);
  });

  it('saves and deletes a provider, and keeps unsaved provider input across tabs', async () => {
    const sent = await renderPage();
    await pageSize();
    fireEvent.click(screen.getByRole('tab', { name: /Named providers/u }));
    fireEvent.change(screen.getByLabelText(enUS.providers.nameLabel), {
      target: { value: ' backup ' },
    });
    fireEvent.click(screen.getByRole('tab', { name: enUS.page.tabs.basic }));
    fireEvent.click(screen.getByRole('tab', { name: /Named providers/u }));
    fireEvent.click(button(enUS.providers.saveProvider));
    expect(
      await screen.findByText('Provider "backup" saved'),
    ).toBeInTheDocument();
    fireEvent.click(button(enUS.providers.delete));
    expect(
      await screen.findByText('Provider "primary" deleted'),
    ).toBeInTheDocument();
    expect(sent).toEqual([
      {
        method: 'PUT',
        path: 'example/providers/backup',
        json: {
          revision: 'rev-1-abcdef',
          type: 'local',
          enabled: true,
          prefix: 'app_',
        },
      },
      {
        method: 'DELETE',
        path: 'example/providers/primary',
        json: { revision: 'rev-2-abcdef' },
      },
    ]);
  });

  it('previews with the client formatter', async () => {
    const sent = await renderPage({
      written: {
        provider: 'primary',
        totalMatched: 3,
        items: [
          { id: '1', category: 'c', title: 'Alpha', summary: 'First item' },
        ],
      },
    });
    await pageSize();
    fireEvent.keyDown(screen.getByDisplayValue('alpha'), { key: 'Enter' });
    expect(await screen.findByText('First item')).toBeInTheDocument();
    expect(
      screen.getByText('Provider: primary, matched 3, shown 1'),
    ).toBeInTheDocument();
    expect(sent).toEqual([
      { method: 'POST', path: 'example/preview', json: { query: 'alpha' } },
    ]);
  });

  it('says that the settings could not be loaded', async () => {
    const read = vi.fn((): object => {
      throw new Error('offline');
    });
    await renderPage({ read });
    expect(await screen.findByText(enUS.page.loadError)).toBeInTheDocument();
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('reads the settings again on refresh', async () => {
    const read = vi.fn(() => settings);
    await renderPage({ read });
    await pageSize();
    read.mockReturnValue({ ...settings, storeName: 'other' });
    fireEvent.click(button(enUS.page.refresh));
    expect(await screen.findByText('Store: other')).toBeInTheDocument();
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
  });
});
