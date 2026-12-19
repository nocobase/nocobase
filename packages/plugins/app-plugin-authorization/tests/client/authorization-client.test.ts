// @vitest-environment jsdom
import {
  type AuthorizationCheck,
  authorizationClientToken as clientToken,
} from '@nocobase/app-plugin-authorization/client';
import {
  apiClientToken,
  ClientApplicationContext,
  realtimeClientToken,
  type ApiClient,
  type ClientApplication,
  type RealtimeClient,
} from '@nocobase/app-client';
import { renderHook } from '@testing-library/react';
import { createElement, type PropsWithChildren } from 'react';
import { authenticationPermissionCheckToken } from '@nocobase/app-plugin-authentication/client';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it, vi } from 'vitest';

import plugin from '../../client/plugin.js';
import reactProviders from '../../client/react-providers.js';
import { AuthorizationServiceProvider } from '../../client/service-provider.js';
import { AuthorizationClient } from '../../client/authorization-client.js';
import { useAuthorizationClient } from '../../client/use-authorization-client.js';
import { authorizationClientToken } from '../../client/tokens.js';

describe('@nocobase/app-plugin-authorization client', () => {
  it('contributes its provider and the Roles and permissions pages, which an application may leave out', () => {
    const names = (registration: ReturnType<typeof plugin>) =>
      registration.routes.flatMap((contribution) =>
        contribution.routes.map((route) => route.name),
      );
    expect(names(plugin())).toEqual(['permissionManagement']);
    expect(plugin({ routes: false }).routes).toEqual([]);
    const authorizationProvider = {
      name: 'authorization',
      after: ['@nocobase/app-plugin-authentication:authentication'],
      component: expect.any(Function),
    };
    // Stored links to Data rules leave a kind whose rule plugin is gone, only while the pages are registered.
    expect(reactProviders).toMatchObject([
      authorizationProvider,
      {
        name: 'rule-address-fallback',
        after: ['@nocobase/app-plugin-authorization:authorization'],
        component: expect.any(Function),
      },
    ]);
    expect(
      plugin({ routes: false }).reactProviders.map(({ name }) => name),
    ).toEqual(['authorization']);
  });

  it('registers one injectable Authorization Client that preserves domain actions and resource ids without falling back to page grants', async () => {
    const container = new ServiceContainer();
    const request = vi.fn().mockResolvedValue({
      data: {
        permissions: [
          {
            resource: { type: 'hub.app', id: '*' },
            actions: ['upload-release'],
          },
          { resource: { type: 'report', id: 'one' }, actions: ['read'] },
          { resource: { type: 'page', id: 'hub' }, actions: ['access'] },
          { resource: { type: 'page', id: 'hub.app' }, actions: ['access'] },
          {
            resource: { type: 'settings', id: 'authorization.permission-sets' },
            actions: ['read'],
          },
        ],
      },
    });
    const realtime = {
      connected: false,
      active: false,
      ready: false,
      state: 'idle',
      onReady: vi.fn(() => vi.fn()),
      onStateChange: vi.fn(() => vi.fn()),
      watch: vi.fn(() => ({
        state: 'pending' as const,
        error: undefined,
        retry: vi.fn(),
        close: vi.fn(),
      })),
      subscribe: vi.fn(() => vi.fn()),
      onOpen: vi.fn(() => vi.fn()),
      onError: vi.fn(() => vi.fn()),
      reconnect: vi.fn(),
      close: vi.fn(),
    } satisfies RealtimeClient;
    container.instance(apiClientToken, { request } as unknown as ApiClient);
    container.instance(realtimeClientToken, realtime);
    const provider = new AuthorizationServiceProvider({
      container,
    } as never);

    provider.register();
    expect(
      container.resolveIfCreated(authorizationClientToken),
    ).toBeUndefined();
    await provider.boot();
    expect(container.resolve(authorizationClientToken)).toBeInstanceOf(
      AuthorizationClient,
    );
    expect(realtime.watch).toHaveBeenCalledTimes(2);
    expect(realtime.onOpen).not.toHaveBeenCalled();
    await provider.boot();
    expect(realtime.watch).toHaveBeenCalledTimes(2);
    for (const [, options] of realtime.watch.mock.calls as unknown as [
      string,
      { onReady: () => void },
    ][])
      options.onReady();

    const can = (check: AuthorizationCheck) =>
      container.resolve(clientToken).can(check);
    for (const [check, expected] of [
      [
        { resource: { type: 'hub.app', id: '*' }, action: 'upload-release' },
        true,
      ],
      [
        { resource: { type: 'hub.app', id: '*' }, action: 'manage-api-keys' },
        false,
      ],
      [{ resource: { type: 'report', id: 'one' }, action: 'read' }, true],
      [{ resource: { type: 'report', id: 'two' }, action: 'read' }, false],
      [{ resource: { type: 'report', id: '' }, action: 'read' }, false],
      [{ resource: { type: 'page', id: 'hub' }, action: 'access' }, true],
      [
        {
          resource: { type: 'settings', id: 'authorization.permission-sets' },
          action: 'read',
        },
        true,
      ],
    ] as const)
      expect(await can(check)).toBe(expected);
    // The authentication plugin's pages ask through the same snapshot.
    const authenticationCheck = container.resolve(
      authenticationPermissionCheckToken,
    );
    expect(
      await authenticationCheck({
        resource: { type: 'report', id: 'one' },
        action: 'read',
      }),
    ).toBe(true);
    expect(
      await authenticationCheck({
        resource: { type: 'user', id: '*' },
        action: 'read',
      }),
    ).toBe(false);
    await provider.shutdown();
  });

  it('waits for both acknowledgements, recovers after reconnect, and falls back on refusal', async () => {
    const container = new ServiceContainer();
    const request = vi.fn().mockResolvedValue({ data: { permissions: [] } });
    const watches: {
      onReady: () => void;
      onEvent: () => void;
      onError: () => void;
      onStateChange: (state: string) => void;
    }[] = [];
    const close = vi.fn();
    container.instance(apiClientToken, { request } as unknown as ApiClient);
    container.instance(realtimeClientToken, {
      watch: (_topic: string, options: (typeof watches)[number]) => {
        watches.push(options);
        return { close };
      },
    } as unknown as RealtimeClient);
    const provider = new AuthorizationServiceProvider({ container } as never);
    provider.register();
    await provider.boot();
    const authz = container.resolve(authorizationClientToken);
    const first = authz.snapshot();
    watches[0]!.onReady();
    await Promise.resolve();
    expect(request).not.toHaveBeenCalled();
    watches[1]!.onReady();
    await first;
    expect(request).toHaveBeenCalledOnce();
    watches.forEach((watch) => watch.onStateChange('pending'));
    const reconnecting = authz.snapshot();
    await Promise.resolve();
    expect(request).toHaveBeenCalledOnce();
    watches[0]!.onReady();
    expect(authz.revision()).toBe(0);
    watches[1]!.onReady();
    await reconnecting;
    await authz.snapshot();
    expect(authz.revision()).toBe(1);
    expect(request).toHaveBeenCalledTimes(2);
    const slow = Promise.withResolvers<{ data: { permissions: [] } }>();
    request.mockReturnValueOnce(slow.promise);
    watches[0]!.onEvent();
    const old = authz.snapshot();
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(3));
    watches[1]!.onEvent();
    const tail = authz.snapshot();
    await Promise.resolve();
    expect(request).toHaveBeenCalledTimes(3);
    slow.resolve({ data: { permissions: [] } });
    await Promise.all([old, tail]);
    expect(request).toHaveBeenCalledTimes(4);
    await provider.shutdown();
    expect(close).toHaveBeenCalledTimes(2);
    await provider.boot();
    authz.invalidate();
    const offline = authz.snapshot();
    watches[2]!.onError();
    await offline;
    expect(request).toHaveBeenCalledTimes(5);
    await provider.shutdown();
  });

  it('reads the first permissions over HTTP within a second while the connection never opens, and revalidates once it does', async () => {
    vi.useFakeTimers();
    try {
      const container = new ServiceContainer();
      const request = vi.fn().mockResolvedValue({ data: { permissions: [] } });
      const watches: { onReady: () => void }[] = [];
      container.instance(apiClientToken, { request } as unknown as ApiClient);
      container.instance(realtimeClientToken, {
        state: 'connecting',
        onStateChange: () => () => {},
        watch: (_topic: string, options: (typeof watches)[number]) => {
          watches.push(options);
          return { close: vi.fn() };
        },
      } as unknown as RealtimeClient);
      const provider = new AuthorizationServiceProvider({ container } as never);
      provider.register();
      await provider.boot();
      const authz = container.resolve(authorizationClientToken);
      const first = authz.snapshot();
      await vi.advanceTimersByTimeAsync(1000);
      await first;
      expect(request).toHaveBeenCalledOnce();
      // A role change made while offline reaches the page once both topics acknowledge.
      watches.forEach((watch) => watch.onReady());
      expect(authz.revision()).toBe(1);
      await authz.snapshot();
      expect(request).toHaveBeenCalledTimes(2);
      await provider.shutdown();
    } finally {
      vi.useRealTimers();
    }
  });

  it('resolves the client from the current application without module-level state', () => {
    const application = () => {
      const api = { request: vi.fn() };
      const authorization = new AuthorizationClient(api as never);
      const services = new ServiceContainer();
      services.instance(apiClientToken, api as never);
      services.instance(authorizationClientToken, authorization);
      return {
        app: { services } as unknown as ClientApplication,
        authorization,
      };
    };
    const first = application();
    const second = application();
    let app = first.app;
    const { result, rerender } = renderHook(() => useAuthorizationClient(), {
      wrapper: ({ children }: PropsWithChildren) =>
        createElement(
          ClientApplicationContext.Provider,
          { value: app },
          children,
        ),
    });
    expect(result.current).toBe(first.authorization);
    app = second.app;
    rerender();
    expect(result.current).toBe(second.authorization);
  });
});

describe('permission snapshot lifecycle', () => {
  const resource = { type: 'page', id: 'users' };
  const granted = {
    data: { permissions: [{ resource, actions: ['access'] }] },
  };
  const denied = { data: { permissions: [] } };

  it('honors a disabled surface even for an unrestricted session', async () => {
    const request = vi.fn().mockResolvedValue({
      data: {
        unrestricted: true,
        permissions: [],
        denied: [{ resource, actions: ['access'] }],
      },
    });
    const client = new AuthorizationClient({ request } as never);
    expect(await client.can({ resource, action: 'access' })).toBe(false);
    expect(await client.can('unrestricted')).toBe(true);
  });

  it('passes an unrestricted requirement only for an unrestricted snapshot', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(granted)
      .mockResolvedValueOnce({ data: { unrestricted: true, permissions: [] } });
    const client = new AuthorizationClient({ request } as never);
    expect(await client.can('unrestricted')).toBe(false);
    client.invalidate();
    expect(await client.can('unrestricted')).toBe(true);
  });

  it('refetches permissions across admin, operator, and admin sessions and notifies subscribers of each invalidation', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(granted)
      .mockResolvedValueOnce(denied)
      .mockResolvedValueOnce(granted);
    const client = new AuthorizationClient({ request } as never);
    const listener = vi.fn();
    const unsubscribe = client.onInvalidated(listener);
    expect(await client.can({ resource, action: 'access' })).toBe(true);
    expect(await client.can({ resource, action: 'access' })).toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
    client.invalidate();
    expect(listener).toHaveBeenCalledOnce();
    unsubscribe();
    expect(await client.can({ resource, action: 'access' })).toBe(false);
    client.invalidate();
    expect(await client.can({ resource, action: 'access' })).toBe(true);
    expect(request).toHaveBeenCalledTimes(3);
    expect(client.revision()).toBe(2);
  });

  it.each(['resolve', 'reject'] as const)(
    'ignores an obsolete request that finishes with %s',
    async (outcome) => {
      const old = Promise.withResolvers<typeof granted>();
      const request = vi
        .fn()
        .mockReturnValueOnce(old.promise)
        .mockResolvedValueOnce(denied);
      const client = new AuthorizationClient({ request } as never);
      const oldCheck = client.can({ resource, action: 'access' });
      await vi.waitFor(() => expect(request).toHaveBeenCalledOnce());
      client.resetSession();
      const nextCheck = client.can({ resource, action: 'access' });
      expect(await nextCheck).toBe(false);
      if (outcome === 'resolve') old.resolve(granted);
      else old.reject(new Error('Previous session expired'));
      expect(await nextCheck).toBe(false);
      expect(await oldCheck).toBe(false);
      expect(await client.can({ resource, action: 'access' })).toBe(false);
      expect(request).toHaveBeenCalledTimes(2);
    },
  );

  it('collapses queued obsolete permission reads into one trailing snapshot', async () => {
    const blocked = Promise.withResolvers<typeof granted>();
    const request = vi
      .fn()
      .mockReturnValueOnce(blocked.promise)
      .mockResolvedValue(denied);
    const client = new AuthorizationClient({ request } as never);
    const first = client.snapshot();
    await vi.waitFor(() => expect(request).toHaveBeenCalledOnce());
    client.invalidate();
    const second = client.snapshot();
    client.invalidate();
    const third = client.snapshot();
    blocked.resolve(granted);
    const values = await Promise.all([first, second, third]);
    expect(request).toHaveBeenCalledTimes(2);
    expect(values).toEqual([denied.data, denied.data, denied.data]);
  });

  it('calls the /api/authorization endpoints and unwraps lists', async () => {
    const request = vi.fn().mockResolvedValue({
      data: [{ id: 'sales', title: 'Sales' }],
      meta: { page: 2, pageSize: 20, total: 21 },
    });
    const client = new AuthorizationClient({ request } as never);

    await expect(
      client.listSubjects('sharingRules', 'department', {
        search: 'sa',
        page: 2,
        pageSize: 20,
      }),
    ).resolves.toEqual({ items: [{ id: 'sales', title: 'Sales' }], total: 21 });
    await client.getEffective({ type: 'user', id: 'alice' });
    await client.updatePermissionSet('a/b', { key: 'a/b', grants: [] });
    await client.inspect({
      subject: { type: 'user', id: 'alice' },
      resource: { type: 'page', id: 'orders' },
      action: 'access',
    });
    await client.inspectBatch({ type: 'user', id: 'alice' }, []);
    await client.inspectConfigured({ type: 'user', id: 'alice' });

    expect(request.mock.calls.map(([options]: [unknown]) => options)).toEqual([
      {
        path: 'authorization/sharingRules/subjects/department',
        query: { page: 2, pageSize: 20, q: 'sa' },
      },
      {
        path: 'authorization/permissionSets',
        query: { subjectType: 'user', subjectId: 'alice' },
      },
      {
        path: 'authorization/permissionSets/a%2Fb',
        method: 'PATCH',
        json: { key: 'a/b', grants: [] },
      },
      expect.objectContaining({
        path: 'authorization/inspector/decide',
        method: 'POST',
      }),
      expect.objectContaining({
        path: 'authorization/inspector/batchDecide',
        method: 'POST',
      }),
      {
        path: 'authorization/inspector/configuredAccess',
        query: { subjectType: 'user', subjectId: 'alice' },
      },
    ]);
  });

  it('allows retry after the current request fails', async () => {
    const request = vi
      .fn()
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(granted);
    const client = new AuthorizationClient({ request } as never);
    await expect(client.can({ resource, action: 'access' })).rejects.toThrow(
      'Offline',
    );
    expect(await client.can({ resource, action: 'access' })).toBe(true);
  });
});
