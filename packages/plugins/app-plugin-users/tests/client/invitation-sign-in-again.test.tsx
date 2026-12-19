import {
  GuestAuthentication,
  AuthenticationProvider,
} from '@nocobase/app-plugin-authentication/client';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';

// The real authentication provider and guest guard, over a client whose server session a test controls.
const server = vi.hoisted(() => ({
  session: null as null | {
    user: { id: string; email: string; name: string };
    session: { id: string };
  },
  signOut: vi.fn(),
}));
const client = vi.hoisted(() => ({
  getSession: () => Promise.resolve({ data: server.session, error: null }),
  signOut: () => server.signOut(),
}));

vi.mock('@nocobase/app-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nocobase/app-client')>()),
  useService: () => client,
  useClientApplication: () => ({
    services: { has: () => false, resolveIfCreated: () => undefined },
  }),
}));

vi.mock('@nocobase/i18n/client', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const { InvitationSignInAgain } =
  await import('../../client/pages/invitation/invitation-components.js');

afterEach(() => {
  cleanup();
  server.session = null;
  server.signOut.mockReset();
});

function renderAt() {
  return render(
    <AuthenticationProvider>
      <MemoryRouter initialEntries={['/invite/token-1']}>
        <Routes>
          <Route path='/invite/:token' element={<InvitationSignInAgain />} />
          <Route
            path='/login'
            element={
              <GuestAuthentication>
                <form aria-label='Sign in' />
              </GuestAuthentication>
            }
          />
          <Route path='/' element={<div>Home of the signed-in account</div>} />
        </Routes>
      </MemoryRouter>
    </AuthenticationProvider>,
  );
}

it('goes straight to the sign-in form when no account is signed in', async () => {
  renderAt();
  fireEvent.click(await screen.findByText('accept.goToLogin'));
  expect(
    await screen.findByRole('form', { name: 'Sign in' }),
  ).toBeInTheDocument();
  expect(server.signOut).not.toHaveBeenCalled();
});

it('signs another account out on request and then shows the sign-in form instead of its home', async () => {
  server.session = {
    user: { id: 'lee', email: 'lee@example.com', name: 'Lee' },
    session: { id: 'session-lee' },
  };
  server.signOut.mockImplementation(() => {
    server.session = null;
    return Promise.resolve({ data: { success: true }, error: null });
  });
  renderAt();
  const button = await screen.findByRole('button', {
    name: 'accept.signOutAndSignIn',
  });
  expect(screen.queryByText('accept.goToLogin')).toBeNull();
  fireEvent.click(button);
  expect(
    await screen.findByRole('form', { name: 'Sign in' }),
  ).toBeInTheDocument();
  expect(screen.queryByText('Home of the signed-in account')).toBeNull();
  expect(server.signOut).toHaveBeenCalledOnce();
});

it('stays with a retry when signing out fails or leaves the session, and signs in once a retry clears it', async () => {
  server.session = {
    user: { id: 'lee', email: 'lee@example.com', name: 'Lee' },
    session: { id: 'session-lee' },
  };
  // Refused first, then answered while the server still holds the session, then signed out.
  server.signOut
    .mockResolvedValueOnce({ data: null, error: { status: 500 } })
    .mockResolvedValueOnce({ data: { success: true }, error: null })
    .mockImplementationOnce(() => {
      server.session = null;
      return Promise.resolve({ data: { success: true }, error: null });
    });
  renderAt();
  const button = await screen.findByRole('button', {
    name: 'accept.signOutAndSignIn',
  });
  for (const attempt of [1, 2]) {
    fireEvent.click(button);
    expect(await screen.findByText('accept.signOutFailed')).toBeInTheDocument();
    await waitFor(() => expect(button).toBeEnabled());
    expect(server.signOut).toHaveBeenCalledTimes(attempt);
    expect(screen.queryByRole('form', { name: 'Sign in' })).toBeNull();
  }
  fireEvent.click(button);
  expect(
    await screen.findByRole('form', { name: 'Sign in' }),
  ).toBeInTheDocument();
});
