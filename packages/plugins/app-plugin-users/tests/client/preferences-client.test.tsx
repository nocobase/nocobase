import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const server = vi.hoisted(() => ({
  values: {} as Record<string, unknown>,
  writes: [] as [string, unknown][],
  failing: new Set<string>(),
}));

vi.mock('@nocobase/app-client', () => {
  const api = {
    request: vi.fn(
      async (input: { path: string; method?: string; json?: unknown }) => {
        if (!input.method) return { data: { ...server.values } };
        const key = decodeURIComponent(input.path.split('/').at(-1) ?? '');
        const value = (input.json as { value: unknown }).value;
        server.writes.push([key, value]);
        if (server.failing.has(key)) throw new TypeError('Failed to fetch');
        server.values[key] = value;
        return { data: { value } };
      },
    ),
  };
  return { useApiClient: () => api, resolveAppBase: () => '/' };
});

vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({ session: { user: { id: 'ann' } } }),
}));

import {
  UserPreferenceStore,
  UserPreferencesClient,
  useUserPreference,
} from '../../client/preferences.js';

const parseMode = (value: unknown) =>
  value === 'light' || value === 'dark' ? value : undefined;

describe('useUserPreference', () => {
  beforeEach(() => {
    server.values = {};
    server.writes = [];
    server.failing.clear();
    localStorage.clear();
  });

  it('paints from the cache, then takes the server’s value, and writes changes to the server', async () => {
    localStorage.setItem(
      'nocobase:user-preferences:/:ann',
      JSON.stringify({ 'theme.mode': 'light' }),
    );
    server.values['theme.mode'] = 'dark';
    const { result } = renderHook(() =>
      useUserPreference('theme.mode', {
        defaultValue: 'light',
        parse: parseMode,
      }),
    );
    expect(result.current[0]).toBe('light');
    await waitFor(() => expect(result.current[2].loaded).toBe(true));
    expect(result.current[0]).toBe('dark');

    act(() => result.current[1]('light'));
    expect(result.current[0]).toBe('light');
    await waitFor(() =>
      expect(server.writes).toContainEqual(['theme.mode', 'light']),
    );
    expect(
      JSON.parse(
        localStorage.getItem('nocobase:user-preferences:/:ann') ?? '{}',
      ),
    ).toEqual({ 'theme.mode': 'light' });
  });

  it('moves a value kept in the browser to the server once, when the server holds none', async () => {
    localStorage.setItem('old.chime', 'off');
    const legacy = () =>
      localStorage.getItem('old.chime') === 'off' ? false : undefined;
    const { result } = renderHook(() =>
      useUserPreference('inbox.chime', { defaultValue: true, legacy }),
    );
    await waitFor(() => expect(result.current[2].stored).toBe(true));
    expect(result.current[0]).toBe(false);
    expect(server.writes).toEqual([['inbox.chime', false]]);
  });
  it('tries moving a browser value once when the server refuses it, instead of retrying on every render', async () => {
    server.failing.add('inbox.sound');
    const legacy = () => false;
    const { result, rerender } = renderHook(() =>
      useUserPreference('inbox.sound', { defaultValue: true, legacy }),
    );
    await waitFor(() => expect(server.writes).toHaveLength(1));
    await waitFor(() => expect(result.current[0]).toBe(true));
    rerender();
    await act(async () => {
      await new Promise((done) => setTimeout(done, 50));
    });
    expect(server.writes).toEqual([['inbox.sound', false]]);
  });
});

describe('preference failures and other tabs', () => {
  it('puts back the previous value when the server cannot be reached', async () => {
    const client = new UserPreferencesClient({} as never);
    vi.spyOn(client, 'set').mockRejectedValue(new TypeError('Failed to fetch'));
    vi.spyOn(client, 'list').mockRejectedValue(
      new TypeError('Failed to fetch'),
    );
    const store = new UserPreferenceStore(client, 'offline');
    await expect(store.set('theme.mode', 'dark')).rejects.toThrow(
      'Failed to fetch',
    );
    expect(store.get('theme.mode')).toBeUndefined();
    expect(store.stored('theme.mode')).toBe(false);
    expect(
      JSON.parse(
        localStorage.getItem('nocobase:user-preferences:/:offline') ?? '{}',
      ),
    ).toEqual({});
  });
  it('returns to the last saved value after several unsaved choices fail', async () => {
    localStorage.setItem(
      'nocobase:user-preferences:/:offline-twice',
      JSON.stringify({ 'theme.mode': 'light' }),
    );
    const client = new UserPreferencesClient({} as never);
    vi.spyOn(client, 'set').mockRejectedValue(new TypeError('Failed to fetch'));
    vi.spyOn(client, 'list').mockRejectedValue(
      new TypeError('Failed to fetch'),
    );
    const store = new UserPreferenceStore(client, 'offline-twice');
    const dark = store.set('theme.mode', 'dark').catch(() => undefined);
    const system = store.set('theme.mode', 'system').catch(() => undefined);
    expect(store.get('theme.mode')).toBe('system');
    await Promise.all([dark, system]);
    expect(store.get('theme.mode')).toBe('light');
    expect(
      JSON.parse(
        localStorage.getItem('nocobase:user-preferences:/:offline-twice')!,
      ),
    ).toEqual({ 'theme.mode': 'light' });
  });
  it('publishes a choice to other tabs only once the server has saved it', async () => {
    const client = new UserPreferencesClient({} as never);
    let answer!: { resolve: () => void; reject: (error: Error) => void };
    vi.spyOn(client, 'set').mockImplementation(
      () =>
        new Promise<void>((resolve, reject) => {
          answer = { resolve, reject };
        }),
    );
    const store = new UserPreferenceStore(client, 'publish');
    const cache = () =>
      JSON.parse(
        localStorage.getItem('nocobase:user-preferences:/:publish') ?? '{}',
      ) as Record<string, unknown>;
    const failed = store.set('i18n.locale', 'zh-CN').catch(() => undefined);
    await waitFor(() => expect(answer).toBeDefined());
    expect(store.get('i18n.locale')).toBe('zh-CN');
    expect(cache()).toEqual({});
    answer.reject(new TypeError('Failed to fetch'));
    await failed;
    expect(cache()).toEqual({});
    const saved = store.set('i18n.locale', 'zh-CN');
    await waitFor(() => expect(client.set).toHaveBeenCalledTimes(2));
    expect(cache()).toEqual({});
    answer.resolve();
    await saved;
    expect(cache()).toEqual({ 'i18n.locale': 'zh-CN' });
  });
  it('takes the values another tab of the same person wrote', () => {
    const store = new UserPreferenceStore(
      new UserPreferencesClient({} as never),
      'tabs',
    );
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'nocobase:user-preferences:/:someone-else',
        newValue: JSON.stringify({ 'theme.mode': 'light' }),
      }),
    );
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'nocobase:user-preferences:/:tabs',
        newValue: JSON.stringify({ 'theme.mode': 'dark' }),
      }),
    );
    expect(store.get('theme.mode')).toBe('dark');
    expect(listener).toHaveBeenCalledOnce();
    unsubscribe();
  });
});

describe('preference request ordering', () => {
  it('does not let an old load replace a selection made while it was pending', async () => {
    let resolve!: (value: Record<string, unknown>) => void;
    const client = new UserPreferencesClient({} as never);
    vi.spyOn(client, 'list').mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    vi.spyOn(client, 'set').mockResolvedValue();
    const store = new UserPreferenceStore(client, 'race');
    const loading = store.load();
    await store.set('i18n.locale', 'zh-CN');
    resolve({ 'i18n.locale': 'en-US' });
    await loading;
    expect(store.get('i18n.locale')).toBe('zh-CN');
  });
  it('waits for a write already pending before starting a new load', async () => {
    const client = new UserPreferencesClient({} as never);
    let release!: () => void;
    let saved = 'en-US';
    vi.spyOn(client, 'set').mockImplementation(async () => {
      await new Promise<void>((done) => {
        release = done;
      });
      saved = 'zh-CN';
    });
    const read = vi
      .spyOn(client, 'list')
      .mockImplementation(async () => ({ 'i18n.locale': saved }));
    const store = new UserPreferenceStore(client, 'pending-write');
    const writing = store.set('i18n.locale', 'zh-CN');
    const loading = store.load();
    await waitFor(() => expect(release).toBeDefined());
    expect(read).not.toHaveBeenCalled();
    release();
    await writing;
    await loading;
    expect(store.get('i18n.locale')).toBe('zh-CN');
  });
  it('serializes writes and refuses a queued write after its identity expires', async () => {
    const client = new UserPreferencesClient({} as never);
    let release!: () => void;
    const writes = vi
      .spyOn(client, 'set')
      .mockImplementationOnce(
        () =>
          new Promise<void>((done) => {
            release = done;
          }),
      )
      .mockResolvedValue(undefined);
    const store = new UserPreferenceStore(client, 'race-identity');
    let active = true;
    const first = store.set('i18n.locale', 'zh-CN');
    const second = store.set('i18n.locale', 'en-US', () => active);
    const rejected = second.catch((error: unknown) => error);
    await waitFor(() => expect(writes).toHaveBeenCalledOnce());
    active = false;
    release();
    await first;
    expect(await rejected).toMatchObject({
      message: 'The signed-in account changed.',
    });
    expect(writes).toHaveBeenCalledOnce();
  });
});
