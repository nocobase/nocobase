import {
  apiClientToken,
  ClientApplication,
  ClientApplicationContext,
  createAppClientConfig,
  readStoredLocale,
} from '@nocobase/app-client';
import { defineClientPlugins } from '@nocobase/app-client/plugins';
import {
  defineAppRuntime,
  resolveAppRuntime,
} from '@nocobase/app-client/runtime';
import { I18nProvider } from '@nocobase/i18n/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren, ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import i18n, { useAppLocale, useSyncServerLocale } from '../../client/index.js';

const applications: ClientApplication[] = [];

async function createApplication(baseURL: string): Promise<ClientApplication> {
  const runtime = await resolveAppRuntime(
    defineAppRuntime({
      packageName: '@test/app',
      createAppConfig: createAppClientConfig,
      plugins: defineClientPlugins([i18n()]),
      locales: {
        'en-US': async () => ({ greeting: 'Hello' }),
        'zh-CN': async () => ({ greeting: '你好' }),
      },
    }),
    { rawConfig: { api: { baseURL } } },
  );
  const app = new ClientApplication({
    runtime,
    createRenderConfig: () => ({ routes: null }),
  });
  applications.push(app);
  await app.start();
  return app;
}

function wrapperFor(app: ClientApplication) {
  return function Wrapper({ children }: PropsWithChildren): ReactElement {
    return (
      <ClientApplicationContext.Provider value={app}>
        <I18nProvider runtime={app.runtime.i18n}>{children}</I18nProvider>
      </ClientApplicationContext.Provider>
    );
  };
}

afterEach(async () => {
  for (const app of applications.splice(0)) await app.shutdown();
  localStorage.clear();
  vi.unstubAllGlobals();
  document.getElementById('nocobase-runtime-config')?.remove();
});

describe('application locale requests', () => {
  it('synchronizes the application choice at startup and persists switches in its own scope', async () => {
    const config = document.createElement('script');
    config.id = 'nocobase-runtime-config';
    config.type = 'application/json';
    config.textContent = JSON.stringify({
      version: 1,
      config: { app: { basePath: '/apps/crm' } },
    });
    document.body.append(config);
    localStorage.setItem('nocobase.locale', 'en-US');
    localStorage.setItem('nocobase.locale:/apps/crm/', 'zh-CN');
    localStorage.setItem('nocobase.locale:/studio/', 'zh-CN');
    const fetchSpy = vi.fn<typeof fetch>().mockImplementation((_url, init) => {
      const { locale } = JSON.parse(String(init?.body)) as { locale: string };
      return Promise.resolve(
        Response.json({
          data: { locale, requestedLocale: locale, fallback: false },
        }),
      );
    });
    vi.stubGlobal('fetch', fetchSpy);
    const app = await createApplication('/apps/crm/api');
    const hook = renderHook(
      () => {
        useSyncServerLocale();
        return useAppLocale();
      },
      { wrapper: wrapperFor(app) },
    );

    await waitFor(() => expect(fetchSpy).toHaveBeenCalledOnce());
    expect(hook.result.current.locale).toBe('zh-CN');
    expect(fetchSpy.mock.calls[0]?.[1]?.body).toBe(
      JSON.stringify({ locale: 'zh-CN' }),
    );
    await act(async () => {
      await hook.result.current.setLocale('en-US');
    });
    expect(localStorage.getItem('nocobase.locale:/apps/crm/')).toBe('en-US');
    expect(localStorage.getItem('nocobase.locale:/studio/')).toBe('zh-CN');
    expect(localStorage.getItem('nocobase.locale')).toBe('en-US');
    expect(
      fetchSpy.mock.calls.map(([url, init]) => [String(url), init?.body]),
    ).toEqual([
      ['/apps/crm/api/i18n/locale', JSON.stringify({ locale: 'zh-CN' })],
      ['/apps/crm/api/i18n/locale', JSON.stringify({ locale: 'en-US' })],
    ]);
  });

  it('orders rapid switches after startup so the last choice owns the session', async () => {
    const config = document.createElement('script');
    config.id = 'nocobase-runtime-config';
    config.type = 'application/json';
    config.textContent = JSON.stringify({
      version: 1,
      config: { app: { basePath: '/' } },
    });
    document.body.append(config);
    let sessionLocale = '';
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockImplementation(async (_url, init) => {
        const { locale } = JSON.parse(String(init?.body)) as { locale: string };
        await new Promise((done) =>
          setTimeout(done, locale === 'zh-CN' ? 15 : 0),
        );
        sessionLocale = locale;
        return Response.json({
          data: { locale, requestedLocale: locale, fallback: false },
        });
      }),
    );
    const app = await createApplication('/ordered/api');
    const hook = renderHook(
      () => {
        useSyncServerLocale();
        return useAppLocale();
      },
      { wrapper: wrapperFor(app) },
    );
    const other = renderHook(() => useAppLocale(), {
      wrapper: wrapperFor(app),
    });
    await act(async () => {
      await Promise.all([
        hook.result.current.setLocale('zh-CN'),
        other.result.current.setLocale('en-US'),
      ]);
    });
    expect(sessionLocale).toBe('en-US');
    expect(hook.result.current.locale).toBe('en-US');
    expect(readStoredLocale()).toBe('en-US');
    expect(hook.result.current.switching).toBe(false);
    expect(other.result.current.switching).toBe(false);
  });

  it('shares a switch under way with every control and keeps the language when the server cannot be told', async () => {
    let release!: (response: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockImplementation(
        () =>
          new Promise<Response>((done) => {
            release = done;
          }),
      ),
    );
    const app = await createApplication('/shared/api');
    const page = renderHook(() => useAppLocale(), {
      wrapper: wrapperFor(app),
    });
    const menu = renderHook(() => useAppLocale(), {
      wrapper: wrapperFor(app),
    });
    let switching!: Promise<unknown>;
    act(() => {
      switching = page.result.current.setLocale('zh-CN');
    });
    const failed = switching.catch((error: unknown) => error);
    await waitFor(() => expect(menu.result.current.switching).toBe(true));
    await act(async () => {
      release(Response.json({ error: 'unavailable' }, { status: 503 }));
      await failed;
    });
    expect(await failed).toBeInstanceOf(Error);
    expect(page.result.current.locale).toBe('en-US');
    expect(readStoredLocale()).not.toBe('zh-CN');
    expect(page.result.current.switching).toBe(false);
    expect(menu.result.current.switching).toBe(false);
  });

  it('keeps locale switches scoped to each application and its configured API', async () => {
    const response = {
      locale: 'zh-CN',
      requestedLocale: 'zh-CN',
      fallback: false,
    };
    const fetchSpy = vi
      .fn<typeof fetch>()
      .mockImplementation(() =>
        Promise.resolve(Response.json({ data: response })),
      );
    vi.stubGlobal('fetch', fetchSpy);
    const first = await createApplication('/first/custom-api');
    const second = await createApplication('https://api.example.com/second');
    const firstRequest = vi.spyOn(
      first.services.resolve(apiClientToken),
      'request',
    );
    const secondRequest = vi.spyOn(
      second.services.resolve(apiClientToken),
      'request',
    );
    const firstHook = renderHook(() => useAppLocale(), {
      wrapper: wrapperFor(first),
    });
    const secondHook = renderHook(() => useAppLocale(), {
      wrapper: wrapperFor(second),
    });

    await act(async () => {
      await expect(
        firstHook.result.current.setLocale('zh-CN'),
      ).resolves.toEqual(response);
    });
    expect(firstRequest).toHaveBeenCalledOnce();
    expect(secondRequest).not.toHaveBeenCalled();
    expect(firstHook.result.current.locale).toBe('zh-CN');
    expect(secondHook.result.current.locale).toBe('en-US');

    await act(async () => {
      await secondHook.result.current.setLocale('zh-CN');
    });
    expect(secondRequest).toHaveBeenCalledOnce();
    expect(fetchSpy.mock.calls.map(([url]) => String(url))).toEqual([
      '/first/custom-api/i18n/locale',
      'https://api.example.com/second/i18n/locale',
    ]);
  });

  it('synchronizes startup locale with the client in the current application context', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockImplementation(() =>
        Promise.resolve(
          Response.json({
            data: {
              locale: 'en-US',
              requestedLocale: 'en-US',
              fallback: false,
            },
          }),
        ),
      ),
    );
    const first = await createApplication('/first/api');
    const second = await createApplication('/second/api');
    const firstRequest = vi.spyOn(
      first.services.resolve(apiClientToken),
      'request',
    );
    const secondRequest = vi.spyOn(
      second.services.resolve(apiClientToken),
      'request',
    );
    let current = first;
    const wrapper = ({ children }: PropsWithChildren): ReactElement => (
      <ClientApplicationContext.Provider value={current}>
        <I18nProvider runtime={first.runtime.i18n}>{children}</I18nProvider>
      </ClientApplicationContext.Provider>
    );
    const { rerender } = renderHook(() => useSyncServerLocale(), { wrapper });
    await waitFor(() => expect(firstRequest).toHaveBeenCalledOnce());
    expect(secondRequest).not.toHaveBeenCalled();
    rerender();
    expect(firstRequest).toHaveBeenCalledOnce();
    current = second;
    rerender();
    await waitFor(() => expect(secondRequest).toHaveBeenCalledOnce());
    expect(secondRequest).toHaveBeenCalledWith({
      path: 'i18n/locale',
      method: 'PUT',
      json: { locale: 'en-US' },
    });
  });

  it('skips startup synchronization when the application tree has no i18n provider', async () => {
    const app = await createApplication('/main/api');
    const request = vi.spyOn(app.services.resolve(apiClientToken), 'request');
    const wrapper = ({ children }: PropsWithChildren): ReactElement => (
      <ClientApplicationContext.Provider value={app}>
        {children}
      </ClientApplicationContext.Provider>
    );
    renderHook(() => useSyncServerLocale(), { wrapper });
    expect(request).not.toHaveBeenCalled();
  });
});
