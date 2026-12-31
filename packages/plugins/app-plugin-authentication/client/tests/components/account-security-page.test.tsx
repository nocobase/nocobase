import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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
/** What the server says about password sign-in; `undefined` until it has answered. */
const capability = vi.hoisted(() => ({
  current: undefined as { passwordSignInAvailable: boolean } | undefined,
}));
/** What the page under test answers a navigation, such as the browser's Back button. */
const navigation = vi.hoisted(() => ({
  guard: (): boolean | Promise<boolean> => true,
}));
const toast = vi.hoisted(() => vi.fn(() => 'toast'));
/** What the application's plugins registered for `clientAuthenticatorTypesToken`: here one type. */
const authenticatorTypes = vi.hoisted(() => ({
  get: (type: string) =>
    type === 'acme'
      ? {
          type,
          icon: ({ className }: { readonly className?: string }) => (
            <svg data-testid='acme-icon' className={className} />
          ),
        }
      : undefined,
}));
// What `useAuthentication()` answers on this page, from a context a test renders.
const authentication = vi.hoisted(() => ({
  context: undefined as unknown as import('react').Context<unknown>,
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
vi.mock('@nocobase/app-client', async (importOriginal) => ({
  // The dialogs this page opens register with the Back gesture; outside a router the hook does nothing.
  useOverlayBackDismiss: (
    await importOriginal<typeof import('@nocobase/app-client')>()
  ).useOverlayBackDismiss,
  RequiredMark: (await importOriginal<typeof import('@nocobase/app-client')>())
    .RequiredMark,
  useNavigationGuard: (guard: (attempt: object) => boolean) => {
    navigation.guard = () => guard({});
  },
  useToaster: () => ({ show: toast }),
  useService: () => authenticatorTypes,
}));
vi.mock('../../auth-provider.js', async () => {
  const { useContext } = await import('react');
  return { useAuthentication: () => useContext(authentication.context) };
});
vi.mock('../../password-reset-capability.js', () => ({
  usePasswordResetCapability: () => ({ data: capability.current }),
}));
vi.mock('../../settings/data.js', () => ({
  useAuthenticationProviders: () => providers.current,
}));

const { ProfilePanel, PasswordPanel, DevicesPanel, LinkedAccountsPanel } =
  await import('../../pages/account-security-page-content.js');
const { useList, useAccountSecurity, unwrap } =
  await import('../../pages/use-account-security.js');
const { createContext } = await import('react');
authentication.context = createContext<unknown>(undefined);
// The shared page frame, marked so a test can tell it from a hand-written one with the same markup.
vi.mock('../../components/page-container.js', async (importOriginal) => {
  const { PageContainer } =
    await importOriginal<typeof import('../../components/page-container.js')>();
  return {
    PageContainer: (props: Parameters<typeof PageContainer>[0]) => (
      <PageContainer data-testid='shared-page-container' {...props} />
    ),
  };
});
vi.mock('../../components/page-header.js', async (importOriginal) => {
  const { PageHeader } =
    await importOriginal<typeof import('../../components/page-header.js')>();
  return {
    PageHeader: (props: Parameters<typeof PageHeader>[0]) => (
      <div data-testid='shared-page-header'>
        <PageHeader {...props} />
      </div>
    ),
  };
});
// The page itself, with stand-ins for its panels: only its frame and their order are under test here.
vi.mock('../../pages/account-security-page-parts.js', () => ({
  useAccountSecurity: () => ({
    client: {},
    sessions: {},
    accounts: {},
    user: { name: 'Ada', email: 'ada@example.com' },
    currentToken: undefined,
    syncing: false,
    credential: undefined,
    profileChanged: () => Promise.resolve(),
    passwordChanged: () => undefined,
  }),
  ProfilePanel: ({ name }: { readonly name: string }) => <p>{name}</p>,
  PasswordPanel: () => <p data-testid='section'>Password</p>,
  DevicesPanel: () => <p data-testid='section'>Devices</p>,
  LinkedAccountsPanel: () => <p data-testid='section'>Linked accounts</p>,
  AuthenticatorSecurityPanels: () => (
    <p data-testid='section'>Two-factor authentication</p>
  ),
}));
const { default: AccountSecurityPage } =
  await import('../../pages/account-security-page.js');

/** Answers each read with the next result: an array, or `fail` for a rejected read. */
function reads<TItem>(
  ...results: readonly (readonly TItem[] | 'fail')[]
): () => Promise<readonly TItem[]> {
  let index = 0;
  return () => {
    const result = results[Math.min(index++, results.length - 1)];
    return result === 'fail'
      ? Promise.reject(new Error('503'))
      : Promise.resolve(result!);
  };
}

/** Confirms the open alert dialog with its button named `name`. */
function confirm(name: string): void {
  const dialog = screen.getByRole('alertdialog');
  fireEvent.click(
    Array.from(dialog.querySelectorAll('button')).find(
      (button) => button.textContent === name,
    )!,
  );
}

function list<TItem>(overrides: Partial<ListQuery<TItem>>): ListQuery<TItem> {
  return { failed: false, loading: false, reload: vi.fn(), ...overrides };
}

/** Every way to close the open dialog without saving. */
const CLOSINGS: readonly (readonly [string, () => void])[] = [
  [
    'Cancel',
    () => fireEvent.click(screen.getByRole('button', { name: 'Cancel' })),
  ],
  ['×', () => fireEvent.click(screen.getByRole('button', { name: /close/iu }))],
  ['Escape', () => fireEvent.keyDown(document.body, { key: 'Escape' })],
  [
    'the backdrop',
    () => {
      const backdrop = document.querySelector('[data-slot=dialog-overlay]')!;
      fireEvent.pointerDown(backdrop);
      fireEvent.mouseDown(backdrop);
      fireEvent.click(backdrop);
    },
  ],
];

/** Whether `first` stands before `second` on the page. */
const isBefore = (first: Element, second: Element): boolean =>
  Boolean(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
  );

const ok = <TData,>(data: TData) => Promise.resolve({ data, error: null });

describe('the frame of the Account and security page', () => {
  it('has the shared page header and container of the other settings pages', () => {
    render(<AccountSecurityPage />);
    const [heading, ...others] = screen.getAllByRole('heading', { level: 1 });
    expect(others).toEqual([]);
    expect(heading).toHaveTextContent('Account & security');
    const container = screen.getByTestId('shared-page-container');
    expect(heading?.closest('[data-testid="shared-page-header"]')).toBe(
      screen.getByTestId('shared-page-header'),
    );
    expect(container).toContainElement(
      screen.getByTestId('shared-page-header'),
    );
    expect(container).toContainElement(screen.getByText('Ada'));
    expect(container).toContainElement(screen.getByText('ada@example.com'));
  });

  it('shows the ways to sign in before the devices, a list that can be long', () => {
    render(<AccountSecurityPage />);
    expect(
      screen.getAllByTestId('section').map((section) => section.textContent),
    ).toEqual([
      'Password',
      'Linked accounts',
      'Two-factor authentication',
      'Devices',
    ]);
  });
});

describe('the profile section', () => {
  function renderProfile(updateUser: () => Promise<unknown>) {
    const onChanged = vi.fn(() => Promise.resolve());
    render(
      <ProfilePanel
        client={{ updateUser } as unknown as AuthClient}
        name='Ada'
        onChanged={onChanged}
      />,
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Change display name' }),
    );
    return {
      onChanged,
      input: screen.getByLabelText('Display name*'),
      save: screen.getByRole('button', { name: 'Save' }),
    };
  }

  it('saves the trimmed display name and reads the session again', async () => {
    const updateUser = vi.fn(() => ok({ status: true }));
    const { input, save, onChanged } = renderProfile(updateUser);
    expect(input).toHaveValue('Ada');
    expect(save).toBeDisabled();
    fireEvent.change(input, { target: { value: '   ' } });
    expect(save).toBeDisabled();
    fireEvent.change(input, { target: { value: ' Ada Lovelace ' } });
    fireEvent.click(save);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(updateUser).toHaveBeenCalledExactlyOnceWith({
      name: 'Ada Lovelace',
    });
    expect(onChanged).toHaveBeenCalledOnce();
    expect(toast).toHaveBeenCalledWith({
      type: 'success',
      title: 'Display name changed',
    });
  });

  it('neither leaves nor asks on browser Back while the name is being saved, and asks once that failed', async () => {
    let answer: (value: unknown) => void = () => undefined;
    const { input, save } = renderProfile(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    fireEvent.change(input, { target: { value: 'Ada Lovelace' } });
    fireEvent.click(save);
    expect(navigation.guard()).toBe(false);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    answer({ data: null, error: { status: 500 } });
    await screen.findByRole('alert');
    act(() => void navigation.guard());
    expect(await screen.findByRole('alertdialog')).toBeVisible();
  });

  it('keeps what was typed when the change is refused', async () => {
    const { input, save, onChanged } = renderProfile(() =>
      Promise.resolve({ data: null, error: { status: 500 } }),
    );
    fireEvent.change(input, { target: { value: 'Ada Lovelace' } });
    fireEvent.click(save);
    const alert = await screen.findByRole('alert');
    expect(isBefore(alert, input)).toBe(true);
    expect(input).toHaveValue('Ada Lovelace');
    expect(onChanged).not.toHaveBeenCalled();
  });

  it.each(CLOSINGS)(
    'asks before %s drops a changed name, and not when nothing changed',
    async (_way, closeDialog) => {
      const { input } = renderProfile(vi.fn());
      fireEvent.change(input, { target: { value: 'Ada Lovelace' } });
      closeDialog();
      expect(await screen.findByRole('alertdialog')).toBeVisible();
      confirm('Keep editing');
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      expect(input).toHaveValue('Ada Lovelace');
      fireEvent.change(input, { target: { value: 'Ada' } });
      closeDialog();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(screen.queryByRole('alertdialog')).toBeNull();
    },
  );
});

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

  /** Opens the dialog and fills it in; `save` submits it. */
  function openFilled(changePassword: () => Promise<unknown>) {
    const onChanged = vi.fn();
    render(
      <PasswordPanel
        client={{ changePassword } as unknown as AuthClient}
        hasPassword
        onChanged={onChanged}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    const current = screen.getByLabelText('Current password*');
    const next = screen.getByLabelText('New password*');
    const repeat = screen.getByLabelText('Confirm new password*');
    fireEvent.change(current, { target: { value: 'old-secret' } });
    for (const field of [next, repeat])
      fireEvent.change(field, { target: { value: 'new-secret-123' } });
    return {
      onChanged,
      current,
      next,
      repeat,
      save: () => fireEvent.submit(next.closest('form')!),
    };
  }

  it('stays open until the change is answered, sends it once and closes without asking', async () => {
    let answer: (value: unknown) => void = () => undefined;
    const changePassword = vi.fn(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    const { save, onChanged } = openFilled(changePassword);
    save();
    save();
    expect(changePassword).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await act(() => Promise.resolve());
    expect(navigation.guard()).toBe(false);
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    answer({ data: { token: 'renewed' }, error: null });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(onChanged).toHaveBeenCalledWith('renewed');
  });

  it('tells a refused password beside its field, and any other failure above the fields', async () => {
    const refusals = [
      { status: 400, code: 'INVALID_PASSWORD' },
      { status: 400, code: 'PASSWORD_TOO_SHORT' },
      { status: 500 },
    ];
    const { save, current, next } = openFilled(() =>
      Promise.resolve({ data: null, error: refusals.shift() }),
    );
    save();
    await waitFor(() =>
      expect(current).toHaveAccessibleDescription(enUS.errors.INVALID_PASSWORD),
    );
    fireEvent.change(current, { target: { value: 'old-secret-2' } });
    expect(screen.queryByRole('alert')).toBeNull();
    save();
    await waitFor(() =>
      expect(next).toHaveAccessibleDescription(enUS.errors.PASSWORD_TOO_SHORT),
    );
    save();
    const alert = await screen.findByText(enUS.errors.generic);
    expect(isBefore(alert, current)).toBe(true);
    expect(current).toHaveValue('old-secret-2');
    expect(next).toHaveValue('new-secret-123');
  });

  it.each(['New password*', 'Confirm new password*'])(
    'stops saying the new passwords differ once %s is changed',
    (label) => {
      const changePassword = vi.fn();
      const { save, repeat } = openFilled(changePassword);
      fireEvent.change(repeat, { target: { value: 'new-secret-124' } });
      save();
      expect(repeat).toHaveAccessibleDescription(
        enUS.account.password.mismatch,
      );
      expect(changePassword).not.toHaveBeenCalled();
      fireEvent.change(screen.getByLabelText(label), {
        target: { value: 'new-secret-12' },
      });
      expect(screen.queryByRole('alert')).toBeNull();
      expect(repeat).not.toHaveAttribute('aria-invalid');
    },
  );

  it('offers no signing out of other devices when there are none, and keeps this session', async () => {
    const changePassword = vi.fn(() => ok({ token: null }));
    const { rerender } = render(
      <PasswordPanel
        client={{ changePassword } as unknown as AuthClient}
        hasPassword
        otherDevices={0}
        onChanged={() => undefined}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(screen.queryByRole('checkbox')).toBeNull();
    // The dialog scrolls within a short screen instead of running off it.
    expect(screen.getByRole('dialog')).toHaveClass(
      'max-h-[calc(100dvh-2rem)]',
      'overflow-y-auto',
    );
    fireEvent.change(screen.getByLabelText('Current password*'), {
      target: { value: 'old-secret' },
    });
    for (const label of ['New password*', 'Confirm new password*'])
      fireEvent.change(screen.getByLabelText(label), {
        target: { value: 'new-secret-123' },
      });
    fireEvent.submit(screen.getByLabelText('New password*').closest('form')!);
    await act(() => Promise.resolve());
    expect(changePassword).toHaveBeenCalledWith(
      expect.objectContaining({ revokeOtherSessions: false }),
    );
    rerender(
      <PasswordPanel
        client={{ changePassword } as unknown as AuthClient}
        hasPassword
        otherDevices={2}
        onChanged={() => undefined}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(screen.getByText('Sign out of other devices (2)')).toBeVisible();
  });

  it.each(CLOSINGS)(
    'asks before %s drops what was typed, and closes an untouched dialog at once',
    async (_way, closeDialog) => {
      render(
        <PasswordPanel
          client={client}
          hasPassword
          onChanged={() => undefined}
        />,
      );
      const opener = screen.getByRole('button', { name: 'Change password' });
      fireEvent.click(opener);
      closeDialog();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      fireEvent.click(opener);
      const current = screen.getByLabelText('Current password*');
      fireEvent.change(current, { target: { value: 'old-secret' } });
      closeDialog();
      expect(await screen.findByRole('alertdialog')).toBeVisible();
      confirm('Keep editing');
      expect(current).toHaveValue('old-secret');
    },
  );

  it('opens empty again after what was typed is discarded', async () => {
    render(
      <PasswordPanel client={client} hasPassword onChanged={() => undefined} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    fireEvent.change(screen.getByLabelText('Current password*'), {
      target: { value: 'old-secret' },
    });
    fireEvent.change(screen.getByLabelText('New password*'), {
      target: { value: 'one' },
    });
    fireEvent.change(screen.getByLabelText('Confirm new password*'), {
      target: { value: 'two' },
    });
    fireEvent.submit(screen.getByLabelText('New password*').closest('form')!);
    expect(
      screen.getByLabelText('Confirm new password*'),
    ).toHaveAccessibleDescription('The new passwords do not match.');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await screen.findByRole('alertdialog');
    confirm('Discard changes');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(screen.getByLabelText('Current password*')).toHaveValue('');
    expect(screen.getByLabelText('New password*')).toHaveValue('');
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

  it('stops acting on the old list when reading it again fails after signing out the others, until Retry reads it', async () => {
    const revokeOtherSessions = vi.fn(() => ok({ status: true }));
    const load = reads<DeviceSession>(sessions, 'fail', [sessions[0]!]);
    function Devices() {
      return (
        <DevicesPanel
          client={{ revokeOtherSessions } as unknown as AuthClient}
          currentToken='current'
          sessions={useList(load)}
        />
      );
    }
    render(<Devices />);
    await screen.findByText('2 devices');
    fireEvent.click(
      screen.getByRole('button', { name: 'Sign out of all other devices' }),
    );
    await screen.findByRole('alertdialog');
    confirm('Sign out of all other devices');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load your devices.',
    );
    // The other device is still listed from the old read, but cannot be acted on.
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Sign out of all other devices' }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Retry/u }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull(),
    );
    expect(screen.getAllByTestId('device-session')).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('asks to sign in again, without a Retry, when the server wants a recent sign-in to list the devices', async () => {
    function Devices() {
      return (
        <DevicesPanel
          client={{} as AuthClient}
          currentToken='current'
          sessions={useList(() =>
            unwrap(
              Promise.resolve({
                data: null,
                error: { code: 'SESSION_NOT_FRESH', status: 403 },
              }),
            ),
          )}
        />
      );
    }
    render(<Devices />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      enUS.errors.SESSION_NOT_FRESH,
    );
    expect(screen.queryByRole('button', { name: /Retry/u })).toBeNull();
  });

  it('reads the list again for another person, without showing the previous one meanwhile', async () => {
    const answers: Record<string, (items: DeviceSession[]) => void> = {};
    const load = vi.fn(
      (person: string) =>
        new Promise<readonly DeviceSession[]>((resolve) => {
          answers[person] = resolve;
        }),
    );
    function Devices({ person }: { readonly person: string }) {
      const query = useList(() => load(person), 'client', person);
      return <output>{query.items?.map((item) => item.id).join(',')}</output>;
    }
    const { rerender } = render(<Devices person='ada' />);
    await act(async () => answers.ada!([sessions[0]!]));
    expect(screen.getByRole('status')).toHaveTextContent('1');
    rerender(<Devices person='grace' />);
    expect(load).toHaveBeenLastCalledWith('grace');
    expect(screen.getByRole('status')).toHaveTextContent('');
    await act(async () => answers.grace!([sessions[1]!]));
    expect(screen.getByRole('status')).toHaveTextContent('2');
  });

  /**
   * Renders the page's password and devices sections over a stand-in for `AuthenticationProvider`: `adoptSession`
   * keeps the renewed token as pending and reads the session through `read`, as the provider does.
   */
  function renderPasswordChange(read: () => 'ok' | 'fail') {
    const state: {
      session: {
        user: { id: string; email: string };
        session: { id: string; token: string };
      };
      pendingSessionToken?: string;
    } = {
      session: {
        user: { id: 'ada', email: 'ada@example.com' },
        session: { id: 's1', token: 'current' },
      },
    };
    let listed: DeviceSession[] = sessions;
    const client = {
      listSessions: vi.fn(() => ok(listed)),
      listAccounts: vi.fn(() =>
        ok([{ id: 'a0', providerId: 'credential', accountId: 'ada' }]),
      ),
      revokeSession: vi.fn(() => ok({ status: true })),
      changePassword: vi.fn(() => {
        // The server replaces this device's session and signs out the other browser; a command-line sign-in stays.
        listed = [
          { id: 'cli', token: 'cli', updatedAt: '2026-12-02T00:00:00Z' },
          { id: '3', token: 'renewed', updatedAt: '2026-12-02T00:00:00Z' },
        ];
        return ok({ token: 'renewed' });
      }),
    };
    const view: { rerender?: () => void } = {};
    const sync = async (): Promise<void> => {
      if (read() === 'fail') {
        view.rerender?.();
        throw new Error('503');
      }
      state.session = {
        ...state.session,
        session: { id: 's2', token: 'renewed' },
      };
      state.pendingSessionToken = undefined;
      view.rerender?.();
    };
    const refresh = vi.fn(sync);
    const adoptSession = vi.fn(async (token: string) => {
      state.pendingSessionToken = token;
      await sync();
    });
    function Page() {
      const page = useAccountSecurity();
      return (
        <>
          <PasswordPanel
            client={page.client}
            hasPassword={Boolean(page.credential)}
            otherDevices={1}
            onChanged={page.passwordChanged}
          />
          <DevicesPanel
            client={page.client}
            currentToken={page.currentToken}
            syncing={page.syncing}
            sessions={page.sessions}
          />
        </>
      );
    }
    function Host({ page = true }: { readonly page?: boolean }) {
      return (
        <authentication.context.Provider
          value={{
            client,
            session: state.session,
            pendingSessionToken: state.pendingSessionToken,
            refresh,
            adoptSession,
          }}
        >
          {page ? <Page /> : null}
        </authentication.context.Provider>
      );
    }
    const tree = render(<Host />);
    view.rerender = () => tree.rerender(<Host />);
    return {
      client,
      adoptSession,
      refresh,
      sync: () => act(sync),
      leave: () => tree.rerender(<Host page={false} />),
      comeBack: () => tree.rerender(<Host />),
    };
  }

  async function changePassword(): Promise<void> {
    await screen.findByText('2 devices');
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    fireEvent.change(screen.getByLabelText('Current password*'), {
      target: { value: 'old-secret' },
    });
    for (const label of ['New password*', 'Confirm new password*'])
      fireEvent.change(screen.getByLabelText(label), {
        target: { value: 'new-secret-123' },
      });
    fireEvent.submit(screen.getByLabelText('New password*').closest('form')!);
  }

  /** The listed devices, in the order the page shows them. */
  const rows = () => screen.getAllByTestId('device-session');

  it('takes the new session after a password change that signs out the other devices', async () => {
    const page = renderPasswordChange(() => 'ok');
    await changePassword();
    await waitFor(() =>
      expect(page.client.listSessions).toHaveBeenCalledTimes(2),
    );
    await screen.findByText('This device');
    expect(page.adoptSession).toHaveBeenCalledWith('renewed');
    // This device is the renewed session, listed first and marked current; the command-line sign-in can be signed out.
    expect(rows()[0]).toHaveTextContent('This device');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeEnabled();
  });

  it('still knows this device when the new session cannot be read yet, also after leaving and coming back', async () => {
    let answer: 'ok' | 'fail' = 'fail';
    const page = renderPasswordChange(() => answer);
    await changePassword();
    await waitFor(() =>
      expect(page.client.listSessions).toHaveBeenCalledTimes(2),
    );
    await screen.findByText('This device');
    // The session read failed: the renewed token stands for this device, and signing out a single device waits for
    // the session to be read, so it can never be this one.
    expect(rows()[0]).toHaveTextContent('This device');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeDisabled();

    page.leave();
    page.comeBack();
    await waitFor(() =>
      expect(page.client.listSessions).toHaveBeenCalledTimes(3),
    );
    await screen.findByText('This device');
    expect(rows()[0]).toHaveTextContent('This device');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeDisabled();

    // Once the provider reads the new session, the page acts on the list again.
    answer = 'ok';
    await page.sync();
    expect(rows()[0]).toHaveTextContent('This device');
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeEnabled();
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
  beforeEach(() => {
    capability.current = { passwordSignInAvailable: true };
  });

  const github = { type: 'social', id: 'github', name: 'GitHub' };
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

  it('shows a provider under its sign-in page name, with its own icon or a key', async () => {
    providers.current = {
      ...loaded,
      data: [
        {
          id: 'acme-cn',
          name: 'Acme',
          label: '艾克米',
          authenticatorType: 'acme',
        },
        // Its type registers nothing in the browser.
        {
          id: 'corp',
          name: 'Contoso',
          label: 'Contoso',
          authenticatorType: 'oidc',
        },
        // Configured by the application's code.
        github,
        {
          id: 'acme-id',
          name: 'Acme ID',
          label: 'Acme ID',
          authenticatorType: 'acme-id',
        },
      ],
    };
    render(
      <LinkedAccountsPanel
        client={{} as AuthClient}
        accounts={list({
          items: [
            credential,
            { id: 'a2', providerId: 'acme-cn', accountId: 'ada' },
          ],
        })}
      />,
    );
    const acme = screen.getByTestId('linked-account-acme-cn');
    expect(acme).toHaveTextContent('艾克米');
    expect(acme).not.toHaveTextContent('Acme');
    expect(within(acme).getByTestId('acme-icon')).toHaveClass('size-4');
    expect(acme.querySelectorAll('svg')).toHaveLength(1);
    for (const [id, name, plain] of [
      ['corp', 'Contoso', false],
      ['github', 'GitHub', false],
      ['acme-id', 'Acme ID', true],
    ] as const) {
      const row = screen.getByTestId(`linked-account-${id}`);
      expect(row).toHaveTextContent(name);
      expect(row.querySelectorAll('svg')).toHaveLength(1);
      expect(
        row.querySelector('svg')?.classList.contains('lucide-key-round'),
      ).toBe(plain);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Unlink' }));
    expect(await screen.findByText('Unlink 艾克米?')).toBeInTheDocument();
  });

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
    // A failed earlier link left its error on the page's address.
    window.history.replaceState(
      null,
      '',
      '/me/security?tab=1&error=account_already_linked_to_different_user',
    );
    render(
      <LinkedAccountsPanel
        client={{ linkSocial } as unknown as AuthClient}
        accounts={list({ items: [credential] })}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Link' }));
    await act(() => Promise.resolve());
    // The page leaves for the provider itself, once, and comes back without the old error.
    expect(linkSocial).toHaveBeenCalledWith({
      provider: 'github',
      callbackURL: `${window.location.origin}/me/security?tab=1`,
      disableRedirect: true,
    });
    expect(screen.getByRole('button', { name: 'Link' })).toBeEnabled();
  });

  it('stops acting on the old list when reading it again fails after unlinking, until Retry reads it', async () => {
    providers.current = loaded;
    const unlinkAccount = vi.fn(() => ok({ status: true }));
    const load = reads<LinkedAccount>([credential, linked], 'fail', [
      credential,
    ]);
    function Linked() {
      return (
        <LinkedAccountsPanel
          client={{ unlinkAccount } as unknown as AuthClient}
          accounts={useList(load)}
        />
      );
    }
    render(<Linked />);
    fireEvent.click(await screen.findByRole('button', { name: 'Unlink' }));
    await screen.findByRole('alertdialog');
    confirm('Unlink');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load your linked accounts.',
    );
    expect(unlinkAccount).toHaveBeenCalledTimes(1);
    // The unlinked account still shows from the old read, but cannot be unlinked again.
    expect(screen.getByRole('button', { name: 'Unlink' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Retry/u }));
    expect(await screen.findByText('Not linked')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Link' })).toBeEnabled();
  });

  it('counts a password as a way to sign in only while the server has it on', () => {
    providers.current = loaded;
    const panel = () => (
      <LinkedAccountsPanel
        client={{} as AuthClient}
        accounts={list({ items: [credential, linked] })}
      />
    );
    capability.current = undefined;
    const { rerender } = render(panel());
    const unlink = screen.getByRole('button', { name: 'Unlink' });
    expect(unlink).toBeDisabled();
    capability.current = { passwordSignInAvailable: false };
    rerender(panel());
    expect(unlink).toBeDisabled();
    capability.current = { passwordSignInAvailable: true };
    rerender(panel());
    expect(unlink).toBeEnabled();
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
