import {
  ClientApplicationContext,
  realtimeClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import { ServiceContainer } from '@nocobase/service-provider';
import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  AuthenticationProvider,
  useAuthentication,
  type AuthenticationContextValue,
} from '../../auth-provider.js';
import { authenticationClientToken } from '../../tokens.js';

afterEach(() => vi.useRealTimers());

async function setup(
  active: boolean | 'uncreated' | 'absent' = true,
  initial: unknown = { user: { id: 'alice' }, session: { id: 'session-1' } },
) {
  let session: unknown = initial;
  const getSession = vi.fn(async () => ({ data: session }));
  const listeners = new Set<() => void>();
  const realtime = {
    active,
    reconnect: vi.fn(),
    onOpen: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  const services = new ServiceContainer();
  services.instance(authenticationClientToken, { getSession } as never);
  const createRealtime = vi.fn(() => realtime as never);
  if (active === 'uncreated')
    services.singleton(realtimeClientToken, createRealtime);
  else if (active !== 'absent')
    services.instance(realtimeClientToken, realtime as never);
  let auth!: AuthenticationContextValue;
  function Capture() {
    auth = useAuthentication();
    return <span>{auth.isPending ? 'querying' : auth.preparation}</span>;
  }
  const tree = render(
    <ClientApplicationContext.Provider
      value={{ services } as unknown as ClientApplication}
    >
      <AuthenticationProvider>
        <Capture />
      </AuthenticationProvider>
    </ClientApplicationContext.Provider>,
  );
  await act(async () => {});
  return {
    ...tree,
    realtime,
    listeners,
    getSession,
    createRealtime,
    auth: () => auth,
    change: async (next: unknown) => {
      session = next;
      await act(async () => auth.refresh());
    },
  };
}

it('enters at once on cookie startup and reconnects as the session in the background', async () => {
  vi.useFakeTimers();
  const probe = await setup();
  // The realtime connection never opens here: signed-in pages must not wait for it.
  expect(screen.getByText('ready')).toBeInTheDocument();
  expect(probe.realtime.reconnect).toHaveBeenCalledOnce();
  await act(async () => vi.advanceTimersByTime(30_000));
  expect(probe.auth().preparation).toBe('ready');
  // Refreshing the same session does not drop a working connection.
  await act(async () => probe.auth().refresh());
  expect(probe.realtime.reconnect).toHaveBeenCalledOnce();
  expect(probe.listeners.size).toBe(0);
});

it('reconnects on logout, a new session of the same user and an account switch', async () => {
  const probe = await setup();
  await probe.change(null);
  expect(probe.realtime.reconnect).toHaveBeenCalledTimes(2);
  expect(probe.auth().preparation).toBe('ready');
  await probe.change({ user: { id: 'alice' }, session: { id: 'session-2' } });
  expect(probe.realtime.reconnect).toHaveBeenCalledTimes(3);
  await probe.change({ user: { id: 'bob' }, session: { id: 'session-3' } });
  expect(probe.realtime.reconnect).toHaveBeenCalledTimes(4);
  expect(probe.auth().preparation).toBe('ready');
});

it('reconnects exactly once when the same user directly gets a new session', async () => {
  const probe = await setup();
  expect(probe.realtime.reconnect).toHaveBeenCalledOnce();
  // No sign-out in between: only the session ID tells the old connection's identity apart.
  await probe.change({ user: { id: 'alice' }, session: { id: 'session-2' } });
  expect(probe.realtime.reconnect).toHaveBeenCalledTimes(2);
  await act(async () => probe.auth().refresh());
  expect(probe.realtime.reconnect).toHaveBeenCalledTimes(2);
  expect(probe.auth().preparation).toBe('ready');
});

it('reconnects at once when asked to retry', async () => {
  const probe = await setup();
  act(() => probe.auth().retryPreparation());
  expect(probe.realtime.reconnect).toHaveBeenCalledTimes(2);
  expect(probe.auth().preparation).toBe('ready');
});

it.each(['uncreated', 'absent'] as const)(
  'does not create a connection that does not exist yet (%s)',
  async (active) => {
    const probe = await setup(active);
    expect(probe.auth().preparation).toBe('ready');
    act(() => probe.auth().retryPreparation());
    expect(probe.realtime.reconnect).not.toHaveBeenCalled();
    expect(probe.createRealtime).not.toHaveBeenCalled();
  },
);

it('does not reconnect a guest whose startup finds no session', async () => {
  const probe = await setup(true, null);
  expect(probe.auth().session).toBeNull();
  expect(probe.realtime.reconnect).not.toHaveBeenCalled();
});

it('ignores a session response superseded by a newer refresh', async () => {
  const probe = await setup(false);
  const old = Promise.withResolvers<{ data: unknown }>();
  probe.getSession.mockReturnValueOnce(old.promise);
  let previous!: Promise<void>;
  act(() => {
    previous = probe.auth().refresh();
  });
  await probe.change({ user: { id: 'bob' }, session: { id: 'session-2' } });
  await act(async () => {
    old.resolve({
      data: { user: { id: 'alice' }, session: { id: 'session-1' } },
    });
    await previous;
  });
  expect(probe.auth().session?.user.id).toBe('bob');
});
