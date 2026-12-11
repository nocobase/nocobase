import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import enUS from '../../locales/en-US.js';
import type { AuthClient } from '../../auth-client.js';
import type {
  DeviceSession,
  LinkedAccount,
  ListQuery,
} from '../../pages/use-account-security.js';

const providers = vi.hoisted(() => ({
  current: {} as Record<string, unknown>,
}));

/** The English resources with interpolation and `_other` plurals, as the plugin's `t` resolves them. */
function translate(key: string, values: Record<string, unknown> = {}): string {
  const lookup = (path: string): unknown =>
    path
      .split('.')
      .reduce<unknown>(
        (node, part) => (node as Record<string, unknown> | undefined)?.[part],
        enUS,
      );
  const found = lookup(key) ?? lookup(`${key}_other`);
  const text = typeof found === 'string' ? found : key;
  return text.replace(/\{\{(\w+)\}\}/gu, (_match, name: string) =>
    String(values[name]),
  );
}

vi.mock('@nocobase/i18n/client', () => ({
  useTranslation: () => ({ t: translate }),
  useLocale: () => ({ locale: 'en-US' }),
}));
vi.mock('@nocobase/app-client', () => ({
  useToaster: () => ({ show: () => 'toast' }),
  useClientApplication: () => ({
    config: {
      public: {
        has: () => true,
        get: () => true,
      },
    },
  }),
}));
vi.mock('../../settings/data.js', () => ({
  useAuthenticationProviders: () => providers.current,
}));

const { PasswordPanel, DevicesPanel, LinkedAccountsPanel } =
  await import('../../pages/account-security-page-content.js');

function list<TItem>(overrides: Partial<ListQuery<TItem>>): ListQuery<TItem> {
  return { failed: false, loading: false, reload: vi.fn(), ...overrides };
}

const ok = <TData,>(data: TData) => Promise.resolve({ data, error: null });

describe('the password section', () => {
  const client = {} as AuthClient;

  it('offers to change the password only once the person is known to have one', () => {
    const { rerender } = render(
      <PasswordPanel
        client={client}
        hasPassword={undefined}
        accounts={list<LinkedAccount>({ loading: true })}
        onChanged={() => undefined}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'Change password' }),
    ).toBeNull();
    rerender(
      <PasswordPanel
        client={client}
        hasPassword={false}
        onChanged={() => undefined}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'Change password' }),
    ).toBeNull();
    expect(screen.getByText(enUS.account.password.none)).toBeInTheDocument();
  });

  it('opens empty again after the dialog is cancelled', () => {
    render(
      <PasswordPanel client={client} hasPassword onChanged={() => undefined} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    fireEvent.change(screen.getByLabelText('Current password'), {
      target: { value: 'old-secret' },
    });
    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'one' },
    });
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'two' },
    });
    fireEvent.submit(screen.getByLabelText('New password').closest('form')!);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'The new passwords do not match.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(screen.getByLabelText('Current password')).toHaveValue('');
    expect(screen.getByLabelText('New password')).toHaveValue('');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('the devices section', () => {
  const sessions: DeviceSession[] = [
    { id: '1', token: 'current', updatedAt: '2026-12-01T00:00:00Z' },
    { id: '2', token: 'other', updatedAt: '2026-12-01T00:00:00Z' },
  ];

  it('waits on Retry while a failed list is read again', () => {
    render(
      <DevicesPanel
        client={{} as AuthClient}
        currentToken='current'
        sessions={list<DeviceSession>({ failed: true, loading: true })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not load your devices.',
    );
    expect(screen.getByRole('button', { name: /Retry/u })).toBeDisabled();
  });

  it('asks before signing out of the other devices', async () => {
    const revokeOtherSessions = vi.fn(() => ok({ status: true }));
    render(
      <DevicesPanel
        client={{ revokeOtherSessions } as unknown as AuthClient}
        currentToken='current'
        sessions={list({ items: sessions })}
      />,
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Sign out of all other devices' }),
    );
    expect(
      await screen.findByText('Sign out of all other devices?'),
    ).toBeInTheDocument();
    expect(revokeOtherSessions).not.toHaveBeenCalled();
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(
      Array.from(dialog.querySelectorAll('button')).find(
        (button) => button.textContent === 'Sign out of all other devices',
      )!,
    );
    await act(() => Promise.resolve());
    expect(revokeOtherSessions).toHaveBeenCalledTimes(1);
  });
});

describe('the linked accounts section', () => {
  const github = { id: 'github', name: 'GitHub' };
  const linked: LinkedAccount = {
    id: 'a1',
    providerId: 'github',
    accountId: 'octocat',
  };
  const credential: LinkedAccount = {
    id: 'a0',
    providerId: 'credential',
    accountId: 'u1',
  };
  const loaded = {
    data: [github],
    isPending: false,
    isFetching: false,
    refetch: vi.fn(),
  };

  it('never shows a provider as not linked while the accounts load or after they fail', () => {
    providers.current = loaded;
    const { rerender } = render(
      <LinkedAccountsPanel
        client={{} as AuthClient}
        accounts={list<LinkedAccount>({ loading: true })}
      />,
    );
    expect(screen.queryByText('Not linked')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Link' })).toBeNull();
    const reload = vi.fn();
    rerender(
      <LinkedAccountsPanel
        client={{} as AuthClient}
        accounts={list<LinkedAccount>({ failed: true, reload })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not load your linked accounts.',
    );
    expect(screen.queryByText('Not linked')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Retry/u }));
    expect(reload).toHaveBeenCalled();
  });

  it('says so when the providers cannot be read, instead of hiding the section', () => {
    const refetch = vi.fn();
    providers.current = {
      error: new Error('down'),
      isPending: false,
      isFetching: false,
      refetch,
    };
    render(
      <LinkedAccountsPanel
        client={{} as AuthClient}
        accounts={list({ items: [credential] })}
      />,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/u }));
    expect(refetch).toHaveBeenCalled();
  });

  it('lets the buttons be used again when linking returns no address', async () => {
    providers.current = loaded;
    const linkSocial = vi.fn(() => ok({}));
    render(
      <LinkedAccountsPanel
        client={{ linkSocial } as unknown as AuthClient}
        accounts={list({ items: [credential] })}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Link' }));
    await act(() => Promise.resolve());
    expect(linkSocial).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Link' })).toBeEnabled();
  });

  it('asks before unlinking an account', async () => {
    providers.current = loaded;
    const unlinkAccount = vi.fn(() => ok({ status: true }));
    render(
      <LinkedAccountsPanel
        client={{ unlinkAccount } as unknown as AuthClient}
        accounts={list({ items: [credential, linked] })}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Unlink' }));
    expect(await screen.findByText('Unlink GitHub?')).toBeInTheDocument();
    expect(unlinkAccount).not.toHaveBeenCalled();
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(
      Array.from(dialog.querySelectorAll('button')).find(
        (button) => button.textContent === 'Unlink',
      )!,
    );
    await act(() => Promise.resolve());
    expect(unlinkAccount).toHaveBeenCalledWith({ accountId: 'a1' });
  });
});
