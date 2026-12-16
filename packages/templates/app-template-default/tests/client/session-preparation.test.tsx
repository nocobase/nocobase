import {
  apiClientToken,
  ClientApplicationContext,
  NavigationGuardProvider,
  realtimeClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import {
  AuthenticationProvider,
  authenticationClientToken,
  useAuthentication,
} from '@nocobase/app-plugin-authentication/client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import { reactProviders } from '@nocobase/app-plugin-authorization/client/react-providers';
import { ServiceContainer } from '@nocobase/service-provider';
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { MemoryRouter, Outlet } from 'react-router';
import type { RealtimeConnectionState } from '@nocobase/realtime/client';
import { afterEach, expect, it, vi } from 'vitest';
import { AppRouter } from '../../client/routing/app-router.js';
import { NetworkStatusBar } from '../../client/components/network-status-bar.js';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '../../client/components/ui/dialog.js';
import enUS from '../../client/locales/en-US.js';

const AuthorizationProvider = reactProviders[0].component;
// Both layouts place the network notice above their page, as the real ones do below the header.
vi.mock('../../client/layouts/app-layout.js', () => ({
  AppLayout: () => (
    <>
      <NetworkStatusBar />
      <Outlet />
    </>
  ),
}));
vi.mock('../../client/routing/standalone-page-layout.js', () => ({
  StandalonePageLayout: () => (
    <>
      <NetworkStatusBar />
      <Outlet />
    </>
  ),
}));
const runtime = await createTestI18nRuntime({
  application: { namespace: 'test', resources: enUS },
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function setup() {
  const allowed = {
    data: {
      unrestricted: false,
      permissions: [
        { resource: { type: 'page', id: 'probe' }, actions: ['access'] },
      ],
    },
  };
  const request = vi.fn().mockResolvedValue(allowed);
  const authz = new AuthorizationClient({ request } as never);
  const services = new ServiceContainer();
  const stateListeners = new Set<(state: RealtimeConnectionState) => void>();
  const realtime = {
    active: true,
    // A blocked or slow connection never opens unless a test says so.
    state: 'connecting' as RealtimeConnectionState,
    reconnect: vi.fn(),
    onStateChange: (listener: (state: RealtimeConnectionState) => void) => {
      stateListeners.add(listener);
      return () => {
        stateListeners.delete(listener);
      };
    },
  };
  const signOut = vi.fn().mockResolvedValue({ error: { message: 'Offline' } });
  let session: unknown = { user: { id: 'user' }, session: { id: 'session' } };
  const getSession = vi.fn(async () => ({ data: session }));
  services.instance(authenticationClientToken, {
    getSession,
    signOut,
  } as never);
  services.instance(realtimeClientToken, realtime as never);
  // Signing out first removes this browser's push device, which has none here.
  services.instance(apiClientToken, { request: vi.fn() } as never);
  services.instance(authorizationClientToken, authz);
  const mounted = vi.fn();
  const cleaned = vi.fn();
  const accepted = vi.fn();
  const old = Promise.withResolvers<void>();
  function Page() {
    const [privateFilter, setPrivateFilter] = useState('');
    useEffect(() => {
      let active = true;
      mounted();
      void old.promise.then(() => {
        if (active) accepted();
      });
      return () => {
        active = false;
        cleaned();
      };
    }, []);
    return (
      <Dialog open>
        <DialogContent>
          <DialogTitle>Protected dialog</DialogTitle>
          <DialogDescription>Protected content</DialogDescription>
          <input
            aria-label='Private filter'
            value={privateFilter}
            onChange={(event) => setPrivateFilter(event.target.value)}
          />
        </DialogContent>
      </Dialog>
    );
  }
  let refresh!: () => Promise<void>;
  function Capture() {
    refresh = useAuthentication().refresh;
    return null;
  }
  const route = {
    id: 'probe',
    name: 'probe',
    path: '/',
    auth: 'required',
    authz: { resource: { type: 'page', id: 'probe' }, action: 'access' },
    packageName: 'test',
    source: 'application',
    componentLoader: async () => ({ default: Page }),
  } as const;
  render(
    <TestI18nProvider runtime={runtime}>
      <ClientApplicationContext.Provider
        value={{ services } as unknown as ClientApplication}
      >
        <AuthenticationProvider>
          <Capture />
          <AuthorizationProvider>
            <MemoryRouter>
              <NavigationGuardProvider>
                <AppRouter
                  clientRoutes={[
                    route,
                    {
                      id: 'login',
                      name: 'login',
                      path: '/login',
                      auth: 'guest',
                      authz: 'skip',
                      source: 'application',
                      packageName: 'test',
                      componentLoader: async () => ({
                        default: () => <p>Login route</p>,
                      }),
                    },
                  ]}
                />
              </NavigationGuardProvider>
            </MemoryRouter>
          </AuthorizationProvider>
        </AuthenticationProvider>
      </ClientApplicationContext.Provider>
    </TestI18nProvider>,
  );
  await act(async () => {});
  return {
    allowed,
    request,
    authz,
    realtime,
    signOut,
    getSession,
    mounted,
    cleaned,
    accepted,
    old,
    connection: async (state: RealtimeConnectionState) => {
      await act(async () => {
        realtime.state = state;
        for (const listener of [...stateListeners]) listener(state);
      });
    },
    // What a permission notification or a recovered connection does.
    invalidate: async () => {
      await act(async () => authz.invalidate());
    },
    logout: async () => {
      session = null;
      await act(async () => refresh());
    },
    switchUser: async () => {
      session = { user: { id: 'other' }, session: { id: 'other-session' } };
      await act(async () => refresh());
    },
  };
}

it('mounts pages at once while the connection never opens and preserves runtime fail-closed portal cleanup', async () => {
  const probe = await setup();
  await screen.findByText('Protected dialog');
  expect(probe.mounted).toHaveBeenCalledOnce();
  expect(probe.request).toHaveBeenCalledOnce();
  expect(probe.realtime.reconnect).toHaveBeenCalledOnce();
  const next = Promise.withResolvers<typeof probe.allowed>();
  probe.request.mockReturnValueOnce(next.promise);
  await probe.invalidate();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(probe.cleaned).toHaveBeenCalledOnce();
  await act(async () => probe.old.resolve());
  expect(probe.accepted).not.toHaveBeenCalled();
  await act(async () =>
    next.resolve({ data: { unrestricted: false, permissions: [] } }),
  );
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(await screen.findByText('Access denied')).toBeVisible();
});

it('clears mounted private list memory when the signed-in identity changes', async () => {
  const probe = await setup();
  const filter = await screen.findByRole('textbox', { name: 'Private filter' });
  fireEvent.change(filter, { target: { value: 'private condition' } });
  expect(filter).toHaveValue('private condition');
  await probe.switchUser();
  expect(probe.realtime.reconnect).toHaveBeenCalledTimes(2);
  expect(
    await screen.findByRole('textbox', { name: 'Private filter' }),
  ).toHaveValue('');
});

// The probe page's modal dialog hides the rest of the page from the accessibility tree.
const hidden = { hidden: true } as const;

it('shows a lasting connection problem without blocking the page, retries, and hides once connected', async () => {
  const probe = await setup();
  await probe.connection('open');
  await screen.findByText('Protected dialog');
  vi.useFakeTimers();
  await probe.connection('reconnecting');
  await act(async () => vi.advanceTimersByTime(2999));
  expect(screen.queryByRole('status', hidden)).toBeNull();
  await act(async () => vi.advanceTimersByTime(1));
  expect(screen.getByRole('status', hidden)).toHaveTextContent(
    'The network connection is unstable',
  );
  expect(screen.getByText('Protected dialog')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Retry now', ...hidden }));
  expect(probe.realtime.reconnect).toHaveBeenCalledTimes(2);
  // Retrying keeps the notice until the connection actually opens.
  await probe.connection('connecting');
  expect(screen.getByRole('status', hidden)).toBeInTheDocument();
  await probe.connection('open');
  expect(screen.queryByRole('status', hidden)).toBeNull();
  // A brief drop that recovers within the delay never shows.
  await probe.connection('reconnecting');
  await act(async () => vi.advanceTimersByTime(2000));
  await probe.connection('open');
  await act(async () => vi.advanceTimersByTime(5000));
  expect(screen.queryByRole('status', hidden)).toBeNull();
});

it('folds a message that does not fit on one line and unfolds it on request', async () => {
  // jsdom lays nothing out: report the message as wider than its line, as on a narrow phone.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly callback: () => void) {}
      observe(): void {
        this.callback();
      }
      disconnect(): void {}
    },
  );
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(200);
  const probe = await setup();
  await probe.connection('open');
  await screen.findByText('Protected dialog');
  vi.useFakeTimers();
  await probe.connection('reconnecting');
  await act(async () => vi.advanceTimersByTime(3000));
  const message = screen.getByText(/The network connection is unstable/, {
    ignore: '[role=status]',
  });
  expect(message).toHaveClass('max-md:truncate');
  const toggle = screen.getByRole('button', {
    name: 'Show the full notice',
    ...hidden,
  });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  expect(message).not.toHaveClass('max-md:truncate');
  expect(
    screen.getByRole('button', { name: 'Show less', ...hidden }),
  ).toHaveAttribute('aria-expanded', 'true');
  // A tap on the message folds it again, and Retry now stays beside it throughout.
  fireEvent.click(message);
  expect(message).toHaveClass('max-md:truncate');
  expect(
    screen.getByRole('button', { name: 'Retry now', ...hidden }),
  ).toBeInTheDocument();
});

it('tells an offline user to check the network until the device is back online', async () => {
  const probe = await setup();
  await probe.connection('open');
  await screen.findByText('Protected dialog');
  vi.useFakeTimers();
  const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  await act(async () => window.dispatchEvent(new Event('offline')));
  await act(async () => vi.advanceTimersByTime(3000));
  expect(screen.getByRole('status', hidden)).toHaveTextContent(
    "You're offline. Check your network connection.",
  );
  expect(
    screen.queryByRole('button', { name: 'Retry now', ...hidden }),
  ).toBeNull();
  onLine.mockReturnValue(true);
  await act(async () => window.dispatchEvent(new Event('online')));
  expect(screen.queryByRole('status', hidden)).toBeNull();
});

it('shows no network notice on guest pages outside the signed-in region', async () => {
  const probe = await setup();
  await screen.findByText('Protected dialog');
  await probe.logout();
  expect(await screen.findByText('Login route')).toBeVisible();
  vi.useFakeTimers();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  await act(async () => window.dispatchEvent(new Event('offline')));
  await act(async () => vi.advanceTimersByTime(5000));
  expect(screen.queryByRole('status')).toBeNull();
});
