import {
  AppLocalePreferenceContext,
  writeStoredLocale,
  resolveAppBase,
  useApiClient,
  type AppLocalePreference,
  type ApiClient,
} from '@nocobase/app-client';
import { useOptionalI18nRuntime, useTranslation } from '@nocobase/i18n/client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import { USER_LOCALE_PREFERENCE_KEY } from '../shared/preference-keys.js';
import { USERS_NAMESPACE } from './namespace.js';
import { useUserPreferenceStore } from './preferences.js';

function guestLocaleKey(): string {
  return `nocobase.guest-locale:${resolveAppBase()}`;
}

function guestLocale(): string | undefined {
  try {
    return localStorage.getItem(guestLocaleKey()) ?? undefined;
  } catch {
    return undefined;
  }
}

/** Counts changes another tab makes to the visitor's language while nobody is signed in. */
function useGuestLocaleChanges(enabled: boolean): number {
  const [changes, setChanges] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const receive = (event: StorageEvent) => {
      if (event.key === guestLocaleKey() || event.key === null)
        setChanges((count) => count + 1);
    };
    window.addEventListener('storage', receive);
    return () => window.removeEventListener('storage', receive);
  }, [enabled]);
  return changes;
}

class LocaleWork {
  private tail: Promise<unknown> = Promise.resolve();
  /** The language last sent for an identity, so following a choice that was already sent sends nothing again. */
  private sent?: { readonly identity: string | null; readonly locale: string };
  public constructor(private readonly api: ApiClient) {}
  public async synchronize(
    locale: string,
    identity: string | null,
  ): ReturnType<AppLocalePreference['set']> {
    this.sent = undefined;
    const { data } = await this.api.request<{
      data: Awaited<ReturnType<AppLocalePreference['set']>>;
    }>({
      path: 'i18n/locale',
      method: 'PUT',
      json: { locale },
    });
    this.sent = { identity, locale };
    return data;
  }
  /** Sends `locale` unless it is what was last sent for this identity. */
  public async follow(locale: string, identity: string | null): Promise<void> {
    if (this.sent?.identity === identity && this.sent.locale === locale) return;
    await this.synchronize(locale, identity);
  }
  public enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.tail.then(operation);
    this.tail = result.catch(() => undefined);
    return result;
  }
}
// Authorization can remount extension providers when a session changes. Keep
// the queue on the application API client so old locale loads finish first.
const localeWork = new WeakMap<ApiClient, LocaleWork>();
function getLocaleWork(api: ApiClient): LocaleWork {
  let work = localeWork.get(api);
  if (!work) {
    work = new LocaleWork(api);
    localeWork.set(api, work);
  }
  return work;
}

class IdentityScope {
  public active = true;
  public revision = 0;
  public constructor(public readonly identity: string | null) {}
  public activate(): void {
    this.active = true;
  }
  public cancel(): void {
    this.active = false;
  }
  public select(): void {
    ++this.revision;
  }
}

const noSubscription = (): (() => void) => () => undefined;
const noSnapshot = (): number => 0;

/** Owns identity transitions as well as explicit switches, on one ordered queue. */
export function UserLocaleProvider({
  children,
}: PropsWithChildren): ReactElement | null {
  const auth = useAuthentication();
  const store = useUserPreferenceStore();
  const runtime = useOptionalI18nRuntime();
  const api = useApiClient();
  useSyncExternalStore(
    store?.subscribe ?? noSubscription,
    store?.snapshot ?? noSnapshot,
    noSnapshot,
  );
  // Like AuthenticationGuard: once the identity is known, a session refresh keeps it. The session itself is kept
  // until the refresh answers, so children such as a sign-up form stay mounted and keep their result.
  const [hasResolved, setHasResolved] = useState(false);
  if (!auth.isPending && !hasResolved) setHasResolved(true);
  const settled = !auth.isPending || hasResolved;
  const identity = settled
    ? (auth.session?.session?.id ?? auth.session?.user.id ?? null)
    : 'pending';
  const ready = settled && (!store || store.loaded);
  const value = store?.loaded
    ? store.get(USER_LOCALE_PREFERENCE_KEY)
    : undefined;
  // Until the server answers, the signed-in person's last known choice from this browser's cache.
  const cached = store?.get(USER_LOCALE_PREFERENCE_KEY);
  // A signed-in person's choice arrives from other tabs through the preference store; a visitor's through storage.
  const guestChanges = useGuestLocaleChanges(identity === null);
  const [visibleIdentity, setVisibleIdentity] = useState<
    string | null | undefined
  >();
  const queue = useMemo(() => getLocaleWork(api), [api]);
  const scope = useMemo(() => new IdentityScope(identity), [identity]);
  const enqueue = useMemo(() => queue.enqueue.bind(queue), [queue]);
  useEffect(() => {
    scope.activate();
    return () => {
      scope.cancel();
    };
  }, [scope]);

  const synchronize = useMemo(
    () => (locale: string) => queue.synchronize(locale, identity),
    [queue, identity],
  );

  useEffect(() => {
    // Until the session is known nobody's language applies: leave the stored language and the server alone, and keep
    // the children unmounted.
    if (!runtime || identity === 'pending') return;
    let cancelled = false;
    const revision = scope.revision;
    void enqueue(async () => {
      if (cancelled || !scope.active || revision !== scope.revision) return;
      const supported = (locale: unknown): locale is string =>
        typeof locale === 'string' && runtime.getLocales().includes(locale);
      // While a signed-in person's preferences load, their cached choice, or else the language already showing,
      // rather than the default, so the interface does not flash in another language.
      const raw =
        identity === null
          ? guestLocale()
          : ready
            ? value
            : supported(cached)
              ? cached
              : runtime.getLocale();
      const selected = supported(raw) ? raw : runtime.getDefaultLocale();
      await runtime.changeLanguage(selected);
      if (cancelled || !scope.active || revision !== scope.revision) return;
      writeStoredLocale(runtime.getLocale());
      try {
        // A language just chosen here was already sent; following it sends nothing again.
        await queue.follow(runtime.getLocale(), identity);
      } finally {
        if (!cancelled && scope.active && revision === scope.revision)
          setVisibleIdentity(identity);
      }
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [
    runtime,
    identity,
    ready,
    value,
    cached,
    scope,
    enqueue,
    queue,
    guestChanges,
  ]);

  const preference = useMemo<AppLocalePreference>(
    () => ({
      identity,
      ready,
      value,
      set: (next) => {
        scope.select();
        return enqueue(async () => {
          if (!scope.active || auth.isPending)
            throw new Error('The signed-in account changed.');
          if (!runtime || !runtime.getLocales().includes(next))
            throw new Error('Unsupported locale.');
          // Load the language and save the choice before showing it, so a failure at any step leaves the interface,
          // the control and the saved choice in the language they were in.
          const previous = runtime.getLocale();
          await runtime.ensureLocaleLoaded(next);
          if (!scope.active) throw new Error('The signed-in account changed.');
          const result = await synchronize(next);
          if (!scope.active) throw new Error('The signed-in account changed.');
          if (store) {
            try {
              await store.set(
                USER_LOCALE_PREFERENCE_KEY,
                next,
                () => scope.active,
              );
            } catch (error) {
              if (scope.active)
                await synchronize(previous).catch(() => undefined);
              throw error;
            }
          } else {
            try {
              localStorage.setItem(guestLocaleKey(), next);
            } catch {
              /* Browser storage is optional. */
            }
          }
          if (!scope.active) throw new Error('The signed-in account changed.');
          await runtime.changeLanguage(next);
          writeStoredLocale(runtime.getLocale());
          return result;
        });
      },
    }),
    [
      identity,
      ready,
      value,
      scope,
      enqueue,
      runtime,
      store,
      synchronize,
      auth.isPending,
    ],
  );

  // Hide the previous identity's UI until its language has been replaced, showing that the application is loading.
  if (runtime && visibleIdentity !== identity) return <LocaleLoading />;
  return (
    <AppLocalePreferenceContext.Provider value={preference}>
      {children}
    </AppLocalePreferenceContext.Provider>
  );
}

function LocaleLoading(): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  return (
    <div
      role='progressbar'
      aria-busy='true'
      aria-label={t('listFeedback.loading')}
      className='grid min-h-svh place-items-center bg-background'
    >
      <span className='size-8 animate-spin rounded-full border-2 border-muted border-t-primary motion-reduce:animate-none' />
    </div>
  );
}
