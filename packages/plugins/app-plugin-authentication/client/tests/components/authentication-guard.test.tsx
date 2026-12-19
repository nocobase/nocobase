import { act, render, screen } from '@testing-library/react';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from 'react-router';
import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  AuthenticationProvider,
  GuestAuthentication,
  RequiredAuthentication,
  useAuthentication,
} from '../../auth-provider.js';

const useService = vi.hoisted(() => vi.fn());
const services = vi.hoisted(() => ({
  has: vi.fn(() => false),
  resolveIfCreated: vi.fn(),
}));
vi.mock('@nocobase/app-client', () => ({
  useService,
  useClientApplication: () => ({ services }),
  realtimeClientToken: 'realtime',
}));

function Device() {
  const [params] = useSearchParams();
  return <div>Device {params.get('user_code')}</div>;
}

function Location() {
  const { pathname, search, hash } = useLocation();
  return <output aria-label='Location'>{pathname + search + hash}</output>;
}

describe('AuthenticationGuard', () => {
  it.each([
    {
      session: null,
      from: '/private',
      expected: 'Login',
      location: '/login?redirect=%2Fprivate',
    },
    { session: null, from: '/', expected: 'Login', location: '/login' },
    {
      session: null,
      from: '/private?x=1#c',
      expected: 'Login',
      location: '/login?redirect=%2Fprivate%3Fx%3D1%23c',
    },
    {
      session: null,
      from: '/private?x=1#c',
      expected: 'Login',
      location: '/login?redirect=%2Fprivate%3Fx%3D1%23c',
      basename: '/main',
    },
    {
      session: { user: { id: 'user' }, session: { id: 'session' } },
      from: '/login?redirect=%2Fprivate%3Fx%3D1%23c',
      expected: 'Private',
      location: '/private?x=1#c',
      basename: '/main',
    },
    {
      session: { user: { id: 'user' }, session: { id: 'session' } },
      from: '/login',
      expected: 'Home',
    },
    {
      session: { user: { id: 'user' }, session: { id: 'session' } },
      from: '/login?redirect=%2Fdevice%3Fuser_code%3DWDJB-MJHT',
      expected: 'Device WDJB-MJHT',
    },
    {
      session: { user: { id: 'user' }, session: { id: 'session' } },
      from: '/login?redirect=%2F%2Fevil.example.com',
      expected: 'Home',
    },
    {
      session: { user: { id: 'user' }, session: { id: 'session' } },
      from: '/login?redirect=https%3A%2F%2Fevil.example',
      expected: 'Home',
    },
    {
      session: { user: { id: 'user' }, session: { id: 'session' } },
      from: '/login?redirect=%2F%5Cevil.example',
      expected: 'Home',
    },
    // URL parsing drops the tab and reads `//evil.example`; the router would throw navigating there.
    {
      session: { user: { id: 'user' }, session: { id: 'session' } },
      from: '/login?redirect=%2F%09%2Fevil.example',
      expected: 'Home',
      location: '/',
    },
    {
      session: { user: { id: 'user' }, session: { id: 'session' } },
      from: '/login?redirect=%2Fprivate%0A',
      expected: 'Home',
      location: '/',
    },
    // The home page keeps its search and hash on the way to sign-in.
    {
      session: null,
      from: '/?tab=2#top',
      expected: 'Login',
      location: '/login?redirect=%2F%3Ftab%3D2%23top',
    },
  ])(
    'redirects from $from according to the session',
    async ({ session, from, expected, location, basename = '' }) => {
      useService.mockReturnValue({
        getSession: vi.fn().mockResolvedValue({ data: session }),
      });
      render(
        <MemoryRouter
          basename={basename || '/'}
          initialEntries={[basename + from]}
        >
          <AuthenticationProvider>
            <Location />
            <Routes>
              <Route
                path='/private'
                element={
                  <RequiredAuthentication>Private</RequiredAuthentication>
                }
              />
              <Route
                path='/login'
                element={<GuestAuthentication>Login</GuestAuthentication>}
              />
              <Route
                path='/'
                element={<RequiredAuthentication>Home</RequiredAuthentication>}
              />
              <Route path='/device' element={<Device />} />
            </Routes>
          </AuthenticationProvider>
        </MemoryRouter>,
      );
      expect(await screen.findByText(expected)).toBeInTheDocument();
      if (location)
        expect(screen.getByLabelText('Location')).toHaveTextContent(location);
    },
  );

  it('does not create a realtime connection without active subscriptions', async () => {
    const reconnect = vi.fn();
    let session: unknown = null;
    const getSession = vi.fn(async () => ({ data: session }));
    useService.mockReturnValue({ getSession });
    services.has.mockReturnValue(true);
    services.resolveIfCreated.mockReturnValue({ reconnect, active: false });
    const captured: { refresh?: () => Promise<void> } = {};
    function Capture() {
      const { refresh } = useAuthentication();
      useEffect(() => {
        captured.refresh = refresh;
      });
      return <div>Ready</div>;
    }
    const refresh = () => captured.refresh!();
    render(
      <MemoryRouter>
        <AuthenticationProvider>
          <Capture />
        </AuthenticationProvider>
      </MemoryRouter>,
    );
    await screen.findByText('Ready');
    await act(async () => refresh());
    expect(reconnect).not.toHaveBeenCalled();
    session = { user: { id: 'user' }, session: { id: 'session' } };
    await act(async () => refresh());
    expect(reconnect).not.toHaveBeenCalled();
    await act(async () => refresh());
    expect(reconnect).not.toHaveBeenCalled();
    // Without realtime, or before anything connected, there is nothing to connect again.
    services.has.mockReturnValue(false);
    session = null;
    await act(async () => refresh());
    expect(reconnect).not.toHaveBeenCalled();
  });

  it('keeps the session and the page when a session read fails, and only signs out when the server says so', async () => {
    const signedIn = { user: { id: 'user' }, session: { id: 'session' } };
    const getSession = vi.fn().mockResolvedValue({ data: signedIn });
    useService.mockReturnValue({ getSession });
    const captured: {
      refresh?: () => Promise<void>;
      session?: unknown;
    } = {};
    function Capture() {
      const { refresh, session } = useAuthentication();
      useEffect(() => {
        captured.refresh = refresh;
        captured.session = session;
      });
      return null;
    }
    const mounted = vi.fn();
    function Form() {
      // Counts mounts: a page unmounted during a refresh would lose its dialogs and forms.
      useEffect(() => mounted(), []);
      return <div>Private</div>;
    }
    render(
      <MemoryRouter initialEntries={['/private']}>
        <AuthenticationProvider>
          <Capture />
          <Location />
          <Routes>
            <Route
              path='/private'
              element={
                <RequiredAuthentication>
                  <Form />
                </RequiredAuthentication>
              }
            />
            <Route path='/login' element={<div>Login</div>} />
          </Routes>
        </AuthenticationProvider>
      </MemoryRouter>,
    );
    await screen.findByText('Private');

    // A 503, a 429 and a request that never got an answer reject and keep the person signed in.
    getSession.mockResolvedValueOnce({
      data: null,
      error: { status: 503, statusText: 'Service Unavailable' },
    });
    await act(async () => {
      await expect(captured.refresh!()).rejects.toMatchObject({ status: 503 });
    });
    getSession.mockResolvedValueOnce({ data: null, error: { status: 429 } });
    await act(async () => {
      await expect(captured.refresh!()).rejects.toMatchObject({ status: 429 });
    });
    getSession.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await act(async () => {
      await expect(captured.refresh!()).rejects.toBeInstanceOf(TypeError);
    });
    expect(captured.session).toEqual(signedIn);
    expect(screen.getByText('Private')).toBeInTheDocument();

    // A background refresh of a known session leaves the page mounted while it reads.
    let answer!: (value: unknown) => void;
    getSession.mockReturnValueOnce(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    let pending!: Promise<void>;
    act(() => {
      pending = captured.refresh!();
    });
    expect(screen.getByText('Private')).toBeInTheDocument();
    await act(async () => {
      answer({ data: signedIn });
      await pending;
    });
    expect(mounted).toHaveBeenCalledTimes(1);

    // Better Auth answers a signed-out read with no session and no error.
    getSession.mockResolvedValueOnce({ data: null });
    await act(async () => captured.refresh!());
    expect(await screen.findByText('Login')).toBeInTheDocument();
  });

  it('reads a session issued by a password change until it can, then reconnects as it', async () => {
    const reconnect = vi.fn();
    services.has.mockReturnValue(true);
    services.resolveIfCreated.mockReturnValue({ reconnect, active: true });
    const replaced = {
      user: { id: 'user' },
      session: { id: 'old', token: 'old' },
    };
    const renewed = {
      user: { id: 'user' },
      session: { id: 'new', token: 'new' },
    };
    const getSession = vi.fn().mockResolvedValue({ data: replaced });
    useService.mockReturnValue({ getSession });
    const captured: {
      value?: ReturnType<typeof useAuthentication>;
    } = {};
    function Capture() {
      const value = useAuthentication();
      useEffect(() => {
        captured.value = value;
      });
      return <div>Ready</div>;
    }
    render(
      <MemoryRouter>
        <AuthenticationProvider>
          <Capture />
        </AuthenticationProvider>
      </MemoryRouter>,
    );
    await screen.findByText('Ready');
    await act(async () => undefined);
    reconnect.mockClear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      // The server is briefly unavailable: the replaced session stays, with the issued token pending.
      getSession.mockResolvedValue({ data: null, error: { status: 503 } });
      await act(async () => {
        await expect(captured.value!.adoptSession('new')).rejects.toMatchObject(
          { status: 503 },
        );
      });
      expect(captured.value!.session).toEqual(replaced);
      expect(captured.value!.pendingSessionToken).toBe('new');
      await act(() => vi.advanceTimersByTimeAsync(1000));
      expect(getSession).toHaveBeenCalledTimes(3);
      expect(captured.value!.pendingSessionToken).toBe('new');

      // The next read succeeds: the session is the renewed one and realtime follows it.
      getSession.mockResolvedValue({ data: renewed });
      await act(() => vi.advanceTimersByTimeAsync(2000));
      expect(captured.value!.session).toEqual(renewed);
      expect(captured.value!.pendingSessionToken).toBeUndefined();
      expect(reconnect).toHaveBeenCalledTimes(1);
      const reads = getSession.mock.calls.length;
      await act(() => vi.advanceTimersByTimeAsync(60_000));
      expect(getSession).toHaveBeenCalledTimes(reads);
    } finally {
      vi.useRealTimers();
      services.has.mockReturnValue(false);
    }
  });

  it('leaves a protected page once a sign-out is confirmed, whatever a session read answers', async () => {
    const signedIn = { user: { id: 'user' }, session: { id: 'session' } };
    const getSession = vi.fn().mockResolvedValue({ data: signedIn });
    useService.mockReturnValue({ getSession });
    const captured: { value?: ReturnType<typeof useAuthentication> } = {};
    function Capture() {
      const value = useAuthentication();
      useEffect(() => {
        captured.value = value;
      });
      return null;
    }
    render(
      <MemoryRouter initialEntries={['/private']}>
        <AuthenticationProvider>
          <Capture />
          <Routes>
            <Route
              path='/private'
              element={<RequiredAuthentication>Private</RequiredAuthentication>}
            />
            <Route path='/login' element={<div>Login</div>} />
          </Routes>
        </AuthenticationProvider>
      </MemoryRouter>,
    );
    await screen.findByText('Private');
    // A read started before the sign-out answers with the old session afterwards; it changes nothing.
    let answer!: (value: unknown) => void;
    getSession.mockReturnValueOnce(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    let earlier!: Promise<void>;
    act(() => {
      earlier = captured.value!.refresh();
    });
    act(() => captured.value!.signedOut());
    expect(await screen.findByText('Login')).toBeInTheDocument();
    await act(async () => {
      answer({ data: signedIn });
      await earlier;
    });
    expect(captured.value!.session).toBeNull();
    expect(screen.getByText('Login')).toBeInTheDocument();
  });

  it('catches a session read that fails on mount', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      useService.mockReturnValue({
        getSession: vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
      });
      render(
        <MemoryRouter initialEntries={['/private']}>
          <AuthenticationProvider>
            <Routes>
              <Route
                path='/private'
                element={
                  <RequiredAuthentication>Private</RequiredAuthentication>
                }
              />
              <Route path='/login' element={<div>Login</div>} />
            </Routes>
          </AuthenticationProvider>
        </MemoryRouter>,
      );
      expect(await screen.findByText('Login')).toBeInTheDocument();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });
});
