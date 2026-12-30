import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  // The session as a tiny store, so signing in re-renders the page as the real provider does.
  let session: null | { user: { name: string; email: string } } = null;
  const listeners = new Set<() => void>();
  // The interface language as a tiny store too, so a switch re-renders the page.
  let locale = 'en-US';
  const localeListeners = new Set<() => void>();
  return {
    request: vi.fn(),
    signIn: vi.fn(),
    resendVerification: vi.fn(),
    // The session the server holds after signing in; `refresh` publishes it, as the real provider does.
    serverSession: undefined as
      undefined | null | { user: { name: string; email: string } },
    // What `refresh` publishes instead, when the provider's own read differs from the page's first one.
    publishedSession: undefined as
      undefined | null | { user: { name: string; email: string } },
    pending: false,
    signOut: vi.fn(),
    locale: {
      get: () => locale,
      set: (value: string) => {
        locale = value;
        for (const listener of localeListeners) listener();
      },
      subscribe: (listener: () => void) => {
        localeListeners.add(listener);
        return () => localeListeners.delete(listener);
      },
    },
    preferenceSet: vi.fn(),
    // Translates a key in a language; the key itself unless a test gives the language its own text.
    translate: vi.fn(
      (_language: string, key: string, _values?: Record<string, unknown>) =>
        key,
    ),
    session: {
      get: () => session,
      set: (value: typeof session) => {
        session = value;
        for (const listener of listeners) listener();
      },
      subscribe: (listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    },
  };
});

vi.mock('@nocobase/app-client', async () => {
  const { createContext } =
    await vi.importActual<typeof import('react')>('react');
  const { RequiredMark } = await vi.importActual<
    typeof import('@nocobase/app-client')
  >('@nocobase/app-client');
  return {
    RequiredMark,
    ApiClientError: class ApiClientError extends Error {},
    AppLocalePreferenceContext: createContext(undefined),
    // A new client per render, as signing in replaces it.
    useApiClient: () => ({ request: mocks.request }),
    useToaster: () => ({ show: vi.fn(), close: vi.fn() }),
  };
});

vi.mock('@nocobase/i18n/client', async () => {
  const { useSyncExternalStore } =
    await vi.importActual<typeof import('react')>('react');
  const useCurrent = () =>
    useSyncExternalStore(mocks.locale.subscribe, mocks.locale.get);
  return {
    useTranslation: () => {
      const language = useCurrent();
      return {
        t: (key: string, values?: Record<string, unknown>) =>
          mocks.translate(language, key, values),
        i18n: { language },
      };
    },
    useLocale: () => ({
      locale: useCurrent(),
      locales: [
        { locale: 'en-US', label: 'English' },
        { locale: 'ja-JP', label: '日本語' },
        { locale: 'zh-CN', label: '简体中文' },
      ],
      setLocale: (value: string) => {
        mocks.locale.set(value);
        return Promise.resolve();
      },
    }),
  };
});

vi.mock('@nocobase/app-plugin-authentication/client', async () => {
  const { useSyncExternalStore } =
    await vi.importActual<typeof import('react')>('react');
  return {
    useAuthentication: () => ({
      session: useSyncExternalStore(mocks.session.subscribe, mocks.session.get),
      isPending: mocks.pending,
      client: {
        signOut: mocks.signOut,
        signIn: { email: mocks.signIn },
        getSession: () =>
          Promise.resolve({
            data:
              mocks.serverSession === undefined
                ? mocks.session.get()
                : mocks.serverSession,
          }),
      },
      refresh: () => {
        const published =
          mocks.publishedSession === undefined
            ? mocks.serverSession
            : mocks.publishedSession;
        if (published !== undefined) act(() => mocks.session.set(published));
        return Promise.resolve();
      },
      signedOut: () => act(() => mocks.session.set(null)),
    }),
  };
});

vi.mock('@nocobase/app-plugin-authentication/client/actions', () => ({
  useAuthenticationErrorResolver: () => (error: unknown) => ({
    message: error instanceof Error ? error.message : 'Sign-in failed',
    ...(error instanceof Error && 'verificationEmailSent' in error
      ? { verificationEmailSent: true }
      : {}),
  }),
  useVerificationEmail: () => ({
    isPending: false,
    isSuccess: mocks.resendVerification.mock.calls.length > 0,
    submit: mocks.resendVerification,
  }),
}));

/** Signing in succeeds: the server holds the new account's session, which arrives once the page refreshes it. */
function signInSucceeds(): void {
  mocks.signIn.mockImplementation(({ email }: { email: string }) => {
    mocks.serverSession = { user: { name: 'Nia', email } };
    return Promise.resolve({});
  });
}

const { default: AcceptInvitationPage } =
  await import('../../client/pages/accept-invitation-page.js');
const { default: EjectedAcceptInvitationPage } =
  await import('../fixtures/ejected-invite/accept-invitation-page.js');

beforeEach(() => {
  signInSucceeds();
});

afterEach(() => {
  cleanup();
  mocks.signIn.mockReset();
  mocks.signOut.mockReset();
  mocks.serverSession = undefined;
  mocks.publishedSession = undefined;
  mocks.pending = false;
  window.sessionStorage.clear();
  mocks.session.set(null);
  mocks.request.mockReset();
  mocks.preferenceSet.mockReset();
  mocks.translate.mockReset();
  mocks.translate.mockImplementation((_language, key) => key);
  act(() => mocks.locale.set('en-US'));
});

// A required field's label ends with its red mark, which is hidden from assistive technology.
const NAME_LABEL = /^accept\.name\*?$/u;
const PASSWORD_LABEL = /^accept\.password\*?$/u;

function lookupAndAccept(locale: string | null) {
  mocks.request.mockImplementation(({ path }: { path: string }) =>
    Promise.resolve({
      data: path.endsWith('/lookup')
        ? {
            email: 'kei@example.com',
            inviterName: 'Ann',
            summary: [],
            expiresAt: '2099-01-01T00:00:00Z',
            locale,
          }
        : { email: 'kei@example.com', existingAccount: false },
    }),
  );
}

it("opens in the invitation's language and keeps the language on screen as the new account's", async () => {
  const { AppLocalePreferenceContext } = await import('@nocobase/app-client');
  mocks.preferenceSet.mockImplementation((value: string) => {
    mocks.locale.set(value);
    return Promise.resolve({
      locale: value,
      requestedLocale: value,
      fallback: false,
    });
  });
  lookupAndAccept('ja-JP');
  render(
    <AppLocalePreferenceContext.Provider
      value={{
        identity: null,
        ready: true,
        value: undefined,
        set: mocks.preferenceSet,
      }}
    >
      <MemoryRouter initialEntries={['/invite/token-ja']}>
        <Routes>
          <Route path='/invite/:token' element={<AcceptInvitationPage />} />
          <Route path='/' element={<div>Joined</div>} />
        </Routes>
      </MemoryRouter>
    </AppLocalePreferenceContext.Provider>,
  );
  const select = await screen.findByRole('combobox', {
    name: 'accept.language',
  });
  await vi.waitFor(() =>
    expect((select as HTMLSelectElement).value).toBe('ja-JP'),
  );
  expect(mocks.preferenceSet).toHaveBeenCalledExactlyOnceWith('ja-JP');
  // A choice on the page is kept and not switched back.
  fireEvent.change(select, { target: { value: 'zh-CN' } });
  await vi.waitFor(() =>
    expect((select as HTMLSelectElement).value).toBe('zh-CN'),
  );
  expect(mocks.preferenceSet).toHaveBeenCalledTimes(2);
  fireEvent.change(screen.getByLabelText(NAME_LABEL), {
    target: { value: 'Kei' },
  });
  fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
    target: { value: 'kei-password' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  await screen.findByText('Joined');
  expect(mocks.request).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'users/invitations/accept',
      json: expect.objectContaining({ token: 'token-ja', locale: 'zh-CN' }),
    }),
  );
  expect(mocks.preferenceSet).toHaveBeenCalledTimes(2);
});

it('keeps a signed-in person in their own language', async () => {
  mocks.session.set({ user: { name: 'Kei', email: 'kei@example.com' } });
  lookupAndAccept('ja-JP');
  render(
    <MemoryRouter initialEntries={['/invite/token-ja']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole('button', { name: 'accept.join' });
  expect(mocks.locale.get()).toBe('en-US');
});

it('requires the wrong signed-in account to sign out without consuming the invitation', async () => {
  mocks.session.set({ user: { name: 'Other', email: 'other@example.com' } });
  mocks.request.mockResolvedValue({
    data: {
      email: 'nia@example.com',
      inviterName: 'Ann',
      summary: [],
      expiresAt: '2099-01-01T00:00:00Z',
    },
  });
  render(
    <MemoryRouter initialEntries={['/invite/token-1']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole('button', { name: 'accept.signOut' });
  expect(screen.queryByRole('button', { name: 'accept.join' })).toBeNull();
  expect(
    mocks.request.mock.calls.every(([request]) =>
      request.path.endsWith('/lookup'),
    ),
  ).toBe(true);
});

it('sends an existing account to sign-in with a return path to the pending invitation', async () => {
  const { ApiClientError } = await import('@nocobase/app-client');
  const error = Object.assign(
    new ApiClientError('Sign in', {
      status: 400,
      method: 'POST',
      url: '/api/users/invitations/accept',
      reason: 'INVITATION_SIGN_IN_REQUIRED',
    }),
    { reason: 'INVITATION_SIGN_IN_REQUIRED' },
  );
  mocks.request.mockImplementation(({ path }: { path: string }) =>
    path.endsWith('/lookup')
      ? Promise.resolve({
          data: {
            email: 'nia@example.com',
            inviterName: 'Ann',
            summary: [],
            expiresAt: '2099-01-01T00:00:00Z',
          },
        })
      : Promise.reject(error),
  );
  render(
    <MemoryRouter initialEntries={['/invite/token-1']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
    target: { value: 'Nia' },
  });
  fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
    target: { value: 'secret-password' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  await screen.findByText('accept.existingAccount');
  const link = await screen.findByRole('button', { name: 'accept.goToLogin' });
  expect(link.getAttribute('href')).toBe('/login?redirect=%2Finvite%2Ftoken-1');
  expect(link.className).toContain('bg-primary');
  expect(screen.queryByText('accept.alreadyHaveAccount')).toBeNull();
});

it('shows sign-in as a secondary link after the registration action and keeps its return path', async () => {
  mocks.request.mockResolvedValue({
    data: {
      email: 'nia@example.com',
      inviterName: 'Ann',
      summary: [],
      expiresAt: '2099-01-01T00:00:00Z',
    },
  });
  render(
    <MemoryRouter initialEntries={['/invite/token-1']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
      </Routes>
    </MemoryRouter>,
  );
  const link = await screen.findByRole('button', {
    name: 'accept.alreadyHaveAccount',
  });
  const submit = screen.getByRole('button', { name: 'accept.submit' });
  expect(
    submit.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(link.getAttribute('href')).toBe('/login?redirect=%2Finvite%2Ftoken-1');
  expect(link.className).toContain('hover:underline');
  expect(link.className).not.toContain('bg-primary');
  expect(submit.className).toContain('bg-primary');
  expect(screen.queryByText('accept.goToLogin')).toBeNull();
});

it('allows registration from an invitation link without requesting email', async () => {
  mocks.request.mockImplementation(({ path }: { path: string }) =>
    Promise.resolve({
      data: path.endsWith('/lookup')
        ? {
            email: 'manual@example.com',
            inviterName: 'Admin',
            summary: [],
            expiresAt: '2099-01-01T00:00:00.000Z',
          }
        : { email: 'manual@example.com', existingAccount: false },
    }),
  );
  render(
    <MemoryRouter initialEntries={['/invite/manual-token']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
        <Route path='/' element={<div>Joined</div>} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
    target: { value: 'Recipient' },
  });
  fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
    target: { value: 'manual-password' },
  });
  expect(
    screen.queryByRole('button', { name: 'accept.verifyEmail' }),
  ).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  await screen.findByText('Joined');
  expect(mocks.request).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'users/invitations/accept',
      json: expect.objectContaining({ token: 'manual-token' }),
    }),
  );
});

it.each(['', '  nia.admin  '])(
  'submits an optional username: %s',
  async (username) => {
    mocks.request.mockImplementation(({ path }: { path: string }) =>
      Promise.resolve({
        data: path.endsWith('/lookup')
          ? {
              email: 'nia@example.com',
              inviterName: 'Ann',
              summary: [],
              expiresAt: '2099-01-01T00:00:00Z',
            }
          : { email: 'nia@example.com', existingAccount: false },
      }),
    );
    render(
      <MemoryRouter initialEntries={['/invite/token-1']}>
        <Routes>
          <Route path='/invite/:token' element={<AcceptInvitationPage />} />
          <Route path='/' element={<div>Joined</div>} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
      target: { value: 'Nia' },
    });
    fireEvent.change(screen.getByLabelText('accept.username'), {
      target: { value: username },
    });
    fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
      target: { value: 'secret-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
    await screen.findByText('Joined');
    const input = mocks.request.mock.calls.find(([request]) =>
      request.path.endsWith('/accept'),
    )?.[0].json;
    expect(input).toEqual({
      token: 'token-1',
      name: 'Nia',
      password: 'secret-password',
      ...(username ? { username: 'nia.admin' } : {}),
      locale: 'en-US',
    });
  },
);

it('marks name and password as required and shows every problem in the language on screen', async () => {
  const { ApiClientError } = await import('@nocobase/app-client');
  const refusal = (reason: string, status: number) =>
    Object.assign(
      new ApiClientError(reason, {
        status,
        method: 'POST',
        url: '/api/users/invitations/accept',
        reason,
      }),
      { reason },
    );
  mocks.translate.mockImplementation((language, key, values) =>
    [language === 'zh-CN' ? 'zh' : '', key, values ? values.min : '']
      .filter(Boolean)
      .join(':'),
  );
  const accept = vi
    .fn()
    .mockRejectedValueOnce(refusal('USER_IDENTITY_CONFLICT', 409))
    .mockRejectedValueOnce(refusal('INVITATION_EXPIRED', 410));
  mocks.request.mockImplementation(({ path }: { path: string }) =>
    path.endsWith('/lookup')
      ? Promise.resolve({
          data: {
            email: 'nia@example.com',
            inviterName: 'Ann',
            summary: [],
            expiresAt: '2099-01-01T00:00:00Z',
          },
        })
      : accept(),
  );
  render(
    <MemoryRouter initialEntries={['/invite/token-1']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
      </Routes>
    </MemoryRouter>,
  );
  const name = await screen.findByLabelText(NAME_LABEL);
  const username = screen.getByLabelText('accept.username');
  const password = screen.getByLabelText(PASSWORD_LABEL);
  for (const field of [name, password]) {
    expect(field).toHaveAttribute('aria-required', 'true');
    const mark = field.parentElement?.querySelector('label span');
    expect(mark?.textContent).toBe('*');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveClass('text-destructive');
  }
  for (const label of ['accept.email', 'accept.username'])
    expect(screen.getByLabelText(label)).not.toHaveAttribute('aria-required');
  const switchTo = (language: string) => act(() => mocks.locale.set(language));
  const submit = () =>
    fireEvent.click(screen.getByRole('button', { name: /accept\.submit$/u }));

  // A problem found before sending follows a language switch.
  submit();
  expect((await screen.findByRole('alert')).textContent).toBe(
    'accept.nameRequired',
  );
  switchTo('zh-CN');
  expect(screen.getByRole('alert').textContent).toBe('zh:accept.nameRequired');

  // So does one with values.
  fireEvent.change(name, { target: { value: 'Nia' } });
  fireEvent.change(password, { target: { value: 'short' } });
  submit();
  expect(screen.getByRole('alert').textContent).toBe(
    'zh:accept.passwordTooShort:8',
  );
  switchTo('en-US');
  expect(screen.getByRole('alert').textContent).toBe(
    'accept.passwordTooShort:8',
  );

  // And so do the server's refusals, under the username and above the button.
  fireEvent.change(username, { target: { value: 'taken' } });
  fireEvent.change(password, { target: { value: 'secret-password' } });
  submit();
  await vi.waitFor(() =>
    expect(screen.getByRole('alert').textContent).toBe(
      'accept.errors.usernameConflict',
    ),
  );
  switchTo('zh-CN');
  expect(screen.getByRole('alert').textContent).toBe(
    'zh:accept.errors.usernameConflict',
  );
  fireEvent.change(username, { target: { value: '' } });
  submit();
  await vi.waitFor(() =>
    expect(screen.getByRole('alert').textContent).toBe(
      'zh:accept.errors.expired',
    ),
  );
  switchTo('en-US');
  expect(screen.getByRole('alert').textContent).toBe('accept.errors.expired');
});

it('shows identity conflicts under username and keeps every value for retry', async () => {
  const { ApiClientError } = await import('@nocobase/app-client');
  const conflict = Object.assign(
    new ApiClientError('Conflict', {
      status: 409,
      method: 'POST',
      url: '/api/users/invitations/accept',
      reason: 'USER_IDENTITY_CONFLICT',
    }),
    { reason: 'USER_IDENTITY_CONFLICT' },
  );
  mocks.request.mockImplementation(({ path }: { path: string }) =>
    path.endsWith('/lookup')
      ? Promise.resolve({
          data: {
            email: 'nia@example.com',
            inviterName: 'Ann',
            summary: [],
            expiresAt: '2099-01-01T00:00:00Z',
          },
        })
      : Promise.reject(conflict),
  );
  render(
    <MemoryRouter initialEntries={['/invite/token-1']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
        <Route path='/' element={<div>Joined</div>} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
    target: { value: 'Nia' },
  });
  fireEvent.change(screen.getByLabelText('accept.username'), {
    target: { value: 'taken' },
  });
  fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
    target: { value: 'secret-password' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  const error = await screen.findByRole('alert');
  expect(error.textContent).toBe('accept.errors.usernameConflict');
  expect(
    screen.getByLabelText('accept.username').getAttribute('aria-describedby'),
  ).toContain(error.id);
  expect((screen.getByLabelText(NAME_LABEL) as HTMLInputElement).value).toBe(
    'Nia',
  );
  expect(
    (screen.getByLabelText('accept.username') as HTMLInputElement).value,
  ).toBe('taken');
  expect(
    (screen.getByLabelText(PASSWORD_LABEL) as HTMLInputElement).value,
  ).toBe('secret-password');
  fireEvent.change(screen.getByLabelText('accept.username'), {
    target: { value: 'available' },
  });
  expect(screen.queryByRole('alert')).toBeNull();
  mocks.request.mockResolvedValue({
    data: { email: 'nia@example.com', existingAccount: false },
  });
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  await screen.findByText('Joined');
  expect(mocks.request).toHaveBeenLastCalledWith(
    expect.objectContaining({
      json: expect.objectContaining({
        username: 'available',
        password: 'secret-password',
        name: 'Nia',
      }),
    }),
  );
});

it('checks the username rule before sending and shows the server refusing a username under it', async () => {
  const { ApiClientError } = await import('@nocobase/app-client');
  const invalid = Object.assign(
    new ApiClientError('Invalid', {
      status: 400,
      method: 'POST',
      url: '/api/users/invitations/accept',
      reason: 'INVALID_USERNAME',
    }),
    { reason: 'INVALID_USERNAME' },
  );
  mocks.request.mockImplementation(({ path }: { path: string }) =>
    path.endsWith('/lookup')
      ? Promise.resolve({
          data: {
            email: 'nia@example.com',
            inviterName: 'Ann',
            summary: [],
            expiresAt: '2099-01-01T00:00:00Z',
          },
        })
      : Promise.reject(invalid),
  );
  render(
    <MemoryRouter initialEntries={['/invite/token-1']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
    target: { value: 'Nia' },
  });
  const username = screen.getByLabelText('accept.username');
  expect(username.getAttribute('aria-describedby')).toBe(
    'invite-username-hint',
  );
  fireEvent.change(username, { target: { value: 'zhang-san' } });
  fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
    target: { value: 'secret-password' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  const error = await screen.findByRole('alert');
  expect(error.textContent).toBe('management.errors.usernameCharacters');
  expect(username.getAttribute('aria-describedby')).toContain(error.id);
  expect(mocks.request).toHaveBeenCalledTimes(1);
  // A username the form accepts but the server's rules refuse is marked on the same field.
  fireEvent.change(username, { target: { value: 'zhang_san' } });
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  await vi.waitFor(() =>
    expect(screen.getByRole('alert').textContent).toBe(
      'management.errors.invalidUsername',
    ),
  );
  expect(mocks.request).toHaveBeenCalledTimes(2);
  expect((username as HTMLInputElement).value).toBe('zhang_san');
});

function renderInvitation(accept: () => Promise<unknown>) {
  mocks.request.mockImplementation(({ path }: { path: string }) =>
    path.endsWith('/lookup')
      ? Promise.resolve({
          data: {
            email: 'nia@example.com',
            inviterName: 'Ann',
            summary: [],
            expiresAt: '2099-01-01T00:00:00Z',
          },
        })
      : accept(),
  );
  render(
    <MemoryRouter initialEntries={['/invite/token-1']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
        <Route path='/' element={<div>Joined</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

const acceptCalls = () =>
  mocks.request.mock.calls.filter(([call]) =>
    (call as { path: string }).path.endsWith('/accept'),
  ) as unknown as [{ json: Record<string, unknown> }][];

async function fillInvitation(name: string) {
  fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
    target: { value: name },
  });
  fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
    target: { value: 'secret-password' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
}

it('locks the details of the request whose result was lost and retries only that one', async () => {
  let attempt = 0;
  renderInvitation(() => {
    attempt += 1;
    return attempt === 1
      ? Promise.reject(new TypeError('Failed to fetch'))
      : Promise.resolve({
          data: { email: 'nia@example.com', existingAccount: false },
        });
  });
  await fillInvitation('Nia');
  expect((await screen.findByRole('alert')).textContent).toContain(
    'accept.outcomeUnknown',
  );
  // The details stay as they were sent until the first request's result is known.
  for (const label of [NAME_LABEL, 'accept.username', PASSWORD_LABEL])
    expect(screen.getByLabelText(label)).toHaveProperty('readOnly', true);
  fireEvent.click(screen.getByRole('button', { name: 'management.retry' }));
  await screen.findByText('Joined');
  expect(acceptCalls()).toHaveLength(2);
  expect(acceptCalls()[1][0].json).toEqual(acceptCalls()[0][0].json);
  expect(acceptCalls()[1][0].json).toMatchObject({ name: 'Nia' });
});

it('unlocks the details when the retry is refused, with the refusal under the username it was sent with', async () => {
  const { ApiClientError } = await import('@nocobase/app-client');
  const invalid = Object.assign(
    new ApiClientError('Invalid', {
      status: 400,
      method: 'POST',
      url: '/api/users/invitations/accept',
      reason: 'INVALID_USERNAME',
    }),
    { reason: 'INVALID_USERNAME', status: 400 },
  );
  let attempt = 0;
  renderInvitation(() => {
    attempt += 1;
    return Promise.reject(
      attempt === 1 ? new TypeError('Failed to fetch') : invalid,
    );
  });
  fireEvent.change(await screen.findByLabelText('accept.username'), {
    target: { value: 'zhang_san' },
  });
  await fillInvitation('Nia');
  fireEvent.click(
    await screen.findByRole('button', { name: 'management.retry' }),
  );
  await vi.waitFor(() =>
    expect(screen.getByRole('alert').textContent).toBe(
      'management.errors.invalidUsername',
    ),
  );
  const username = screen.getByLabelText('accept.username') as HTMLInputElement;
  expect(username.value).toBe('zhang_san');
  expect(username.readOnly).toBe(false);
  expect(acceptCalls()).toHaveLength(2);
});

it('sends the new account to sign in when the retry finds the lost request already accepted the invitation', async () => {
  const { ApiClientError } = await import('@nocobase/app-client');
  const accepted = Object.assign(
    new ApiClientError('Accepted', {
      status: 409,
      method: 'POST',
      url: '/api/users/invitations/accept',
      reason: 'INVITATION_ACCEPTED',
    }),
    { reason: 'INVITATION_ACCEPTED', status: 409 },
  );
  let attempt = 0;
  renderInvitation(() => {
    attempt += 1;
    return Promise.reject(
      attempt === 1 ? new TypeError('Failed to fetch') : accepted,
    );
  });
  await fillInvitation('Nia');
  fireEvent.click(
    await screen.findByRole('button', { name: 'management.retry' }),
  );
  // The account the lost request created signs in on the sign-in page, not automatically.
  expect(await screen.findByText('accept.accountCreated')).toBeTruthy();
  expect(
    screen
      .getByRole('button', { name: 'accept.goToLogin' })
      .getAttribute('href'),
  ).toBe('/login');
  expect(mocks.session.get()).toBeNull();
  expect(screen.queryByText('Joined')).toBeNull();
  expect(acceptCalls()).toHaveLength(2);
});

it('hides account fields for the signed-in invited account', async () => {
  mocks.session.set({ user: { name: 'Nia', email: 'nia@example.com' } });
  mocks.request.mockResolvedValue({
    data: {
      email: 'nia@example.com',
      inviterName: 'Ann',
      summary: [],
      expiresAt: '2099-01-01T00:00:00Z',
    },
  });
  render(
    <MemoryRouter initialEntries={['/invite/token-1']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole('button', { name: 'accept.join' });
  expect(screen.queryByLabelText('accept.username')).toBeNull();
  expect(screen.queryByLabelText(NAME_LABEL)).toBeNull();
  expect(screen.queryByLabelText(PASSWORD_LABEL)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'accept.join' }));
  await act(async () => {});
  expect(mocks.request).toHaveBeenLastCalledWith(
    expect.objectContaining({
      json: { token: 'token-1', name: 'Nia', password: '' },
    }),
  );
});

it('accepts from an ejected copy with its own layout', async () => {
  lookupAndAccept(null);
  render(
    <MemoryRouter initialEntries={['/invite/token-1']}>
      <Routes>
        <Route
          path='/invite/:token'
          element={<EjectedAcceptInvitationPage />}
        />
        <Route path='/' element={<div>Joined</div>} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
    target: { value: 'Kei' },
  });
  fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
    target: { value: 'kei-password' },
  });
  expect(screen.getByText('Acme terms apply.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  await screen.findByText('Joined');
  expect(mocks.request).toHaveBeenCalledWith(
    expect.objectContaining({
      path: 'users/invitations/accept',
      json: expect.objectContaining({ token: 'token-1', name: 'Kei' }),
    }),
  );
});

it('keeps the form with the reason and a sign-in link when the new account cannot sign in', async () => {
  mocks.signIn.mockRejectedValue(new Error('Too many attempts'));
  mocks.request.mockImplementation(({ path }: { path: string }) =>
    Promise.resolve({
      data: path.endsWith('/lookup')
        ? {
            email: 'kei@example.com',
            inviterName: 'Ann',
            summary: [],
            expiresAt: '2099-01-01T00:00:00Z',
            locale: null,
            passwordPolicy: { minLength: 10, maxLength: 64 },
          }
        : { email: 'kei@example.com', existingAccount: false },
    }),
  );
  render(
    <MemoryRouter initialEntries={['/invite/token-fail']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
        <Route path='/' element={<div>Joined</div>} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
    target: { value: 'Kei' },
  });
  const password = screen.getByLabelText(PASSWORD_LABEL);
  // The password rules come from the server rather than a fixed 8.
  expect(password).toHaveAttribute('maxLength', '64');
  fireEvent.change(password, { target: { value: 'nine-char' } });
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  expect((await screen.findByRole('alert')).textContent).toBe(
    'accept.passwordTooShort',
  );
  fireEvent.change(password, { target: { value: 'kei-password' } });
  const form = password.closest('form')!;
  // A second Enter before the first request answers sends nothing more.
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(
    await screen.findByText('accept.signInFailed Too many attempts'),
  ).toBeInTheDocument();
  expect(
    mocks.request.mock.calls.filter(
      ([options]) =>
        (options as { path: string }).path === 'users/invitations/accept',
    ),
  ).toHaveLength(1);
  // The form stays, nothing is remembered as joined, and sign-in is offered.
  expect(screen.queryByText('Joined')).toBeNull();
  expect(screen.getByRole('button', { name: 'accept.submit' })).toBeDisabled();
  expect(screen.getByText('accept.goToLogin').closest('a')).toHaveAttribute(
    'href',
    '/login',
  );
  expect(
    window.sessionStorage.getItem('nocobase:invitation-joined'),
  ).toBeNull();
});

it('starts over with its own lookup when the link changes', async () => {
  mocks.request.mockImplementation(
    ({ path, json }: { path: string; json: { token: string } }) =>
      path.endsWith('/lookup')
        ? json.token === 'token-a'
          ? Promise.resolve({
              data: {
                email: 'a@example.com',
                inviterName: 'Ann',
                summary: ['Alpha', 'Beta'],
                expiresAt: '2099-01-01T00:00:00Z',
                locale: null,
              },
            })
          : new Promise(() => undefined)
        : Promise.reject(new Error('unexpected')),
  );
  const router = await import('react-router');
  function GoToB() {
    const navigate = router.useNavigate();
    return (
      <button type='button' onClick={() => void navigate('/invite/token-b')}>
        next link
      </button>
    );
  }
  render(
    <MemoryRouter initialEntries={['/invite/token-a']}>
      <GoToB />
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
    target: { value: 'Typed for A' },
  });
  // The summary joins its items with the language's own separator.
  expect(screen.getByText('accept.summary')).toBeInTheDocument();
  expect(mocks.translate).toHaveBeenCalledWith(
    'en-US',
    'accept.summary',
    expect.objectContaining({
      items: 'Alpha' + 'accept.summarySeparator' + 'Beta',
    }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'next link' }));
  // The other link loads its own invitation instead of showing the first one's form.
  expect(await screen.findByText('accept.loading')).toBeInTheDocument();
  expect(screen.queryByDisplayValue('Typed for A')).toBeNull();
});

it('says where the verification email went, and sends it again, when the new account has to verify its address', async () => {
  mocks.signIn.mockRejectedValue(
    Object.assign(new Error('Verify'), { verificationEmailSent: true }),
  );
  lookupAndAccept(null);
  render(
    <MemoryRouter initialEntries={['/invite/token-verify']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
    target: { value: 'Kei' },
  });
  fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
    target: { value: 'kei-password' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  expect(await screen.findByText('accept.verifyEmail')).toBeInTheDocument();
  expect(screen.queryByText(/accept.signInFailed/u)).toBeNull();
  expect(screen.getByText('accept.goToLogin').closest('a')).toHaveAttribute(
    'href',
    '/login',
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'accept.resendVerification' }),
  );
  const [invited] = mocks.signIn.mock.calls[0] as [{ email: string }];
  expect(mocks.resendVerification).toHaveBeenCalledExactlyOnceWith({
    email: invited.email,
  });
});

it('stays on the form when signing in leaves no session, and goes in only with the invited account', async () => {
  // Signing in answers, but no session comes back for the new account.
  mocks.signIn.mockImplementation(() => {
    mocks.serverSession = null;
    return Promise.resolve({});
  });
  lookupAndAccept(null);
  render(
    <MemoryRouter initialEntries={['/invite/token-empty']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
        <Route path='/' element={<div>Joined</div>} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
    target: { value: 'Kei' },
  });
  fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
    target: { value: 'kei-password' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
  expect(await screen.findByText(/^accept\.signInFailed/u)).toBeInTheDocument();
  expect(screen.queryByText('accept.submitting')).toBeNull();
  expect(screen.queryByText('Joined')).toBeNull();
  expect(screen.getByText('accept.goToLogin').closest('a')).toHaveAttribute(
    'href',
    '/login',
  );
  expect(
    window.sessionStorage.getItem('nocobase:invitation-joined'),
  ).toBeNull();
});

it.each([
  { published: 'no session', session: null, joins: false },
  {
    published: 'another account',
    session: { user: { name: 'Lee', email: 'lee@example.com' } },
    joins: false,
  },
  {
    published: 'the invited account',
    session: { user: { name: 'Kei', email: 'KEI@example.com' } },
    joins: true,
  },
])(
  'decides on the session published after signing in when it is $published',
  async ({ session, joins }) => {
    // The first read confirms the invited account; the provider's own read then publishes what this case names.
    mocks.publishedSession = session;
    lookupAndAccept(null);
    render(
      <MemoryRouter initialEntries={['/invite/token-published']}>
        <Routes>
          <Route path='/invite/:token' element={<AcceptInvitationPage />} />
          <Route path='/' element={<div>Joined</div>} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.change(await screen.findByLabelText(NAME_LABEL), {
      target: { value: 'Kei' },
    });
    fireEvent.change(screen.getByLabelText(PASSWORD_LABEL), {
      target: { value: 'kei-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'accept.submit' }));
    if (joins) {
      expect(await screen.findByText('Joined')).toBeInTheDocument();
    } else {
      expect(
        await screen.findByText(/^accept\.signInFailed/u),
      ).toBeInTheDocument();
      expect(screen.queryByText('Joined')).toBeNull();
      expect(screen.queryByText('accept.submitting')).toBeNull();
      expect(
        screen.getByRole('button', { name: 'accept.submit' }),
      ).toBeDisabled();
      if (session) {
        // The guest sign-in page would send another account's session home, so it is signed out first, on request.
        expect(
          screen.getByRole('button', { name: 'accept.signOutAndSignIn' }),
        ).toBeEnabled();
        expect(screen.queryByText('accept.goToLogin')).toBeNull();
        expect(mocks.signOut).not.toHaveBeenCalled();
      } else {
        expect(
          screen.getByText('accept.goToLogin').closest('a'),
        ).toHaveAttribute('href', '/login');
      }
    }
    // The page forgets the link in an effect after the render that shows the outcome.
    await vi.waitFor(() =>
      expect(
        window.sessionStorage.getItem('nocobase:invitation-joined'),
      ).toBeNull(),
    );
  },
);

it('forgets a link remembered as joined when it is reopened without a session, and shows the invitation again', async () => {
  // Left behind by a page reloaded while its account was signing in.
  window.sessionStorage.setItem(
    'nocobase:invitation-joined',
    JSON.stringify({ token: 'token-stale', email: 'kei@example.com' }),
  );
  mocks.pending = true;
  lookupAndAccept(null);
  const view = render(
    <MemoryRouter initialEntries={['/invite/token-stale']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
        <Route path='/' element={<div>Joined</div>} />
      </Routes>
    </MemoryRouter>,
  );
  // While the session is still loading, the page waits for it.
  expect(
    mocks.request.mock.calls.some(([options]) =>
      (options as { path: string }).path.endsWith('/lookup'),
    ),
  ).toBe(false);
  mocks.pending = false;
  view.rerender(
    <MemoryRouter initialEntries={['/invite/token-stale']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
        <Route path='/' element={<div>Joined</div>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByLabelText(NAME_LABEL)).toBeInTheDocument();
  expect(
    window.sessionStorage.getItem('nocobase:invitation-joined'),
  ).toBeNull();
});

it('says signing in failed when the page comes back with another account after accepting', async () => {
  // Publishing another account's session remounted the page; the link was remembered for the invited address.
  window.sessionStorage.setItem(
    'nocobase:invitation-joined',
    JSON.stringify({ token: 'token-other', email: 'kei@example.com' }),
  );
  act(() =>
    mocks.session.set({ user: { name: 'Lee', email: 'lee@example.com' } }),
  );
  const { ApiClientError } = await import('@nocobase/app-client');
  mocks.request.mockRejectedValue(
    Object.assign(new ApiClientError(''), { reason: 'INVITATION_ACCEPTED' }),
  );
  render(
    <MemoryRouter initialEntries={['/invite/token-other']}>
      <Routes>
        <Route path='/invite/:token' element={<AcceptInvitationPage />} />
        <Route path='/' element={<div>Joined</div>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByText('accept.signInFailed')).toBeInTheDocument();
  expect(screen.queryByText('accept.errors.accepted')).toBeNull();
  expect(screen.queryByText('Joined')).toBeNull();
  expect(
    screen.getByRole('button', { name: 'accept.signOutAndSignIn' }),
  ).toBeEnabled();
  expect(screen.queryByText('accept.goToLogin')).toBeNull();
  expect(
    window.sessionStorage.getItem('nocobase:invitation-joined'),
  ).toBeNull();
});
