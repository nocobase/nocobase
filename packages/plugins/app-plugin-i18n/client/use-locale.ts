import {
  useOptionalI18nRuntime,
  useLocale as useRuntimeLocale,
  type Locale,
  type LocaleDefinition,
} from '@nocobase/i18n/client';
import {
  AppLocalePreferenceContext,
  readStoredLocale,
  useApiClient,
  writeStoredLocale,
  type ApiClient,
} from '@nocobase/app-client';
import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import type { ServerLocaleResult } from '../locale-result.js';

/** Path under the application's API root, which is where the server is told which language to answer in. */
const LOCALE_PATH = 'i18n/locale';

export interface UseAppLocaleResult {
  readonly locale: Locale;
  readonly locales: readonly LocaleDefinition[];
  readonly setLocale: (locale: Locale) => Promise<ServerLocaleResult>;
  readonly switching: boolean;
  readonly error: Error | undefined;
}

/**
 * Tells the server which language to answer in.
 *
 * Uses the caller's application client so its API configuration and request hooks apply.
 */
export async function notifyServerLocale(
  api: ApiClient,
  locale: Locale,
): Promise<ServerLocaleResult> {
  const response = await api.request<{ readonly data: ServerLocaleResult }>({
    path: LOCALE_PATH,
    method: 'PUT',
    json: { locale },
  });
  return response.data;
}

/**
 * The current language and a way to change it.
 *
 * Loads the language and tells the server before switching the interface and persisting the choice, so a failure at
 * any step rejects with the interface still in the language it was in. A server fallback is a successful result the
 * control can explain. `switching` is shared by every control of the application, so none starts a second change while
 * one is under way.
 */
export function useAppLocale(): UseAppLocaleResult {
  const api = useApiClient();
  const runtime = useOptionalI18nRuntime();
  const { locale, locales, setLocale, switching, error } = useRuntimeLocale();
  const [syncError, setSyncError] = useState<Error>();

  const preference = useContext(AppLocalePreferenceContext);
  const coordinator = getCoordinator(api);
  const syncing = useSyncExternalStore(
    coordinator.subscribe,
    () => coordinator.pending > 0,
    () => false,
  );
  const attempts = useRef(0);

  const changeLocale = useCallback(
    async (next: Locale): Promise<ServerLocaleResult> => {
      setSyncError(undefined);
      ++coordinator.revision;
      const attempt = ++attempts.current;
      coordinator.track(1);
      try {
        if (preference) return await preference.set(next);
        return await enqueue(coordinator, async () => {
          const selected = runtime?.resolveLocale(next) ?? next;
          await runtime?.ensureLocaleLoaded(selected);
          const result = await notifyServerLocale(api, selected);
          await setLocale(selected);
          writeStoredLocale(runtime?.getLocale() ?? selected);
          return result;
        });
      } catch (cause) {
        if (attempt === attempts.current)
          setSyncError(
            cause instanceof Error ? cause : new Error(String(cause)),
          );
        throw cause;
      } finally {
        coordinator.track(-1);
      }
    },
    [api, runtime, setLocale, preference, coordinator],
  );

  return {
    locale,
    locales,
    setLocale: changeLocale,
    switching: switching || syncing,
    error: syncError ?? error,
  };
}

/**
 * Tells the server which language this browser is using, once, at startup.
 *
 * Storage and the server's session drift apart routinely — a different browser, an expired session, a switch made in
 * another tab — and this is what brings them back together.
 */
export function useSyncServerLocale(): void {
  const api = useApiClient();
  const runtime = useOptionalI18nRuntime();
  const preference = useContext(AppLocalePreferenceContext);
  const coordinator = getCoordinator(api);
  const integrated = preference !== undefined;

  useEffect(() => {
    if (!runtime || integrated) return;
    let cancelled = false;
    const revision = coordinator.revision;
    const synchronization = enqueue(coordinator, async () => {
      if (cancelled || revision !== coordinator.revision) return;
      await notifyServerLocale(api, runtime.getLocale());
    });
    synchronization.catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [api, runtime, coordinator, integrated]);

  // A switch made in another tab of this application reaches this one through storage; that tab told the server.
  // With an identity integration, the person's preferences carry the switch instead.
  useEffect(() => {
    if (!runtime || integrated) return;
    const receive = () => {
      const stored = readStoredLocale();
      if (
        stored &&
        runtime.getLocales().includes(stored) &&
        stored !== runtime.getLocale()
      )
        void runtime.changeLanguage(stored).catch(() => undefined);
    };
    window.addEventListener('storage', receive);
    return () => window.removeEventListener('storage', receive);
  }, [runtime, integrated]);
}

interface LocaleCoordinator {
  revision: number;
  queue: Promise<unknown>;
  /** Switches under way, from any control of the application. */
  pending: number;
  readonly track: (delta: number) => void;
  readonly subscribe: (listener: () => void) => () => void;
}
const coordinators = new WeakMap<ApiClient, LocaleCoordinator>();
function getCoordinator(api: ApiClient): LocaleCoordinator {
  let state = coordinators.get(api);
  if (!state) {
    const listeners = new Set<() => void>();
    const created: LocaleCoordinator = {
      revision: 0,
      queue: Promise.resolve(),
      pending: 0,
      track: (delta) => {
        created.pending += delta;
        for (const listener of listeners) listener();
      },
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    state = created;
    coordinators.set(api, state);
  }
  return state;
}
function enqueue<T>(
  state: LocaleCoordinator,
  operation: () => Promise<T>,
): Promise<T> {
  const result = state.queue.then(operation);
  state.queue = result.catch(() => undefined);
  return result;
}
