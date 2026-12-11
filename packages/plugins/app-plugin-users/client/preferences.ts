/**
 * The signed-in person's preferences in the browser: `/api/users/me/preferences` with a local cache.
 *
 * The server is the source of truth, so a choice follows the person to every browser. The cache in `localStorage`
 * exists only so the first frame paints with the last known values instead of the defaults; once the server answers,
 * its values replace the cache. A value a page kept in `localStorage` before preferences existed can be handed to
 * `useUserPreference` as `legacy`: if the server holds nothing for the key, it is written there once.
 */
import {
  resolveAppBase,
  useApiClient,
  type ApiClient,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';

export type UserPreferenceValues = Readonly<Record<string, unknown>>;

const PATH = 'users/me/preferences';
const CACHE_PREFIX = 'nocobase:user-preferences:';

/** The HTTP API of the signed-in person's preferences; responses are unwrapped from `{ data }`. */
export class UserPreferencesClient {
  public constructor(
    private readonly api: ApiClient,
    private readonly userId?: string,
  ) {}

  public async list(): Promise<UserPreferenceValues> {
    const { data } = await this.api.request<{
      readonly data: UserPreferenceValues;
    }>({
      path: PATH,
      ...(this.userId ? { query: { expectedUserId: this.userId } } : {}),
    });
    return data;
  }

  public async set(key: string, value: unknown): Promise<void> {
    await this.api.request({
      path: `${PATH}/${encodeURIComponent(key)}`,
      method: 'PUT',
      json: { value, ...(this.userId ? { expectedUserId: this.userId } : {}) },
    });
  }

  public async setMany(values: UserPreferenceValues): Promise<void> {
    await this.api.request({ path: PATH, method: 'PATCH', json: values });
  }

  public async remove(key: string): Promise<void> {
    await this.api.request({
      path: `${PATH}/${encodeURIComponent(key)}`,
      method: 'DELETE',
    });
  }
}

function cacheKey(userId: string): string {
  return `${CACHE_PREFIX}${resolveAppBase()}:${userId}`;
}

function parseCache(text: string | null | undefined): Record<string, unknown> {
  try {
    const value: unknown = text ? JSON.parse(text) : {};
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? { ...(value as Record<string, unknown>) }
      : {};
  } catch {
    return {};
  }
}

function readCache(userId: string): Record<string, unknown> {
  try {
    return parseCache(globalThis.localStorage?.getItem(cacheKey(userId)));
  } catch {
    return {};
  }
}

function writeCache(userId: string, values: UserPreferenceValues): void {
  try {
    globalThis.localStorage?.setItem(cacheKey(userId), JSON.stringify(values));
  } catch {
    // Storage refused (private mode): the server still keeps the values.
  }
}

/**
 * One person's preferences: the cached values at once, the server's once loaded. Writes apply locally at once and
 * are sent to the server; a failed write is reported to `onError`, rolled back when still current (then read back from
 * the server when it can be reached), and rejected. Another tab of the same person writes the same cache, so its
 * changes arrive through the `storage` event while anything here is subscribed.
 */
export class UserPreferenceStore {
  private values: Record<string, unknown>;
  private serverKeys = new Set<string>();
  private loading: Promise<void> | null = null;
  private loadedFlag = false;
  private readonly listeners = new Set<() => void>();
  private version = 0;
  private readonly writes = new Map<string, number>();
  private writeQueue: Promise<void> = Promise.resolve();

  public constructor(
    private readonly client: UserPreferencesClient,
    public readonly userId: string,
    private readonly onError: (error: unknown) => void = () => undefined,
  ) {
    this.values = readCache(userId);
  }

  public get loaded(): boolean {
    return this.loadedFlag;
  }

  /** A number that changes with every change, for `useSyncExternalStore`. */
  public snapshot = (): number => this.version;

  public subscribe = (listener: () => void): (() => void) => {
    if (this.listeners.size === 0)
      globalThis.addEventListener?.('storage', this.receive);
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0)
        globalThis.removeEventListener?.('storage', this.receive);
    };
  };

  /** Takes the values another tab of this person wrote, without sending anything to the server. */
  private readonly receive = (event: StorageEvent): void => {
    if (event.key !== cacheKey(this.userId) || event.newValue === null) return;
    const values = parseCache(event.newValue);
    if (JSON.stringify(values) === JSON.stringify(this.values)) return;
    this.values = values;
    for (const key of Object.keys(values)) this.serverKeys.add(key);
    this.version += 1;
    for (const listener of this.listeners) listener();
  };

  public get(key: string): unknown {
    return this.values[key];
  }

  /** Whether the server holds a value for the key; false until loaded. */
  public stored(key: string): boolean {
    return this.serverKeys.has(key);
  }

  /** Reads the server's values once; later calls wait for the same read. */
  public load(): Promise<void> {
    const revision = new Map(this.writes);
    this.loading ??= this.writeQueue
      .then(() => this.client.list())
      .then(
        (values) => {
          // An answer that is not an object of values is no answer: keep the cache, and read again next time.
          if (
            typeof values !== 'object' ||
            values === null ||
            Array.isArray(values)
          ) {
            this.loading = null;
            return;
          }
          const merged = { ...values };
          for (const [key, version] of this.writes) {
            if (revision.get(key) !== version) merged[key] = this.values[key];
          }
          this.replace(merged);
        },
        (error: unknown) => {
          // Keep the cache; the next mount tries again.
          this.loading = null;
          this.onError(error);
        },
      );
    return this.loading;
  }

  public async set(
    key: string,
    value: unknown,
    active: () => boolean = () => true,
  ): Promise<void> {
    const revision = (this.writes.get(key) ?? 0) + 1;
    const previous = {
      present: Object.hasOwn(this.values, key),
      value: this.values[key],
      stored: this.serverKeys.has(key),
    };
    this.writes.set(key, revision);
    this.values = { ...this.values, [key]: value };
    this.serverKeys.add(key);
    this.changed();
    try {
      const write = this.writeQueue.then(() => {
        if (!active()) throw new Error('The signed-in account changed.');
        return this.client.set(key, value);
      });
      this.writeQueue = write.catch(() => undefined);
      await write;
    } catch (error) {
      this.onError(error);
      this.loading = null;
      if (this.writes.get(key) === revision) {
        // Nothing newer was chosen: put back what was there, so an unreachable server leaves no unsaved value behind.
        const values = { ...this.values };
        if (previous.present) values[key] = previous.value;
        else delete values[key];
        this.values = values;
        if (!previous.stored) this.serverKeys.delete(key);
        this.changed();
        if (active()) await this.load();
      }
      throw error;
    }
  }

  private replace(values: UserPreferenceValues): void {
    this.values = { ...values };
    this.serverKeys = new Set(Object.keys(values));
    this.loadedFlag = true;
    this.changed();
  }

  private changed(): void {
    this.version += 1;
    writeCache(this.userId, this.values);
    for (const listener of this.listeners) listener();
  }
}

const stores = new WeakMap<ApiClient, Map<string, UserPreferenceStore>>();

/** The store of whoever is signed in; null while nobody is. One store per person and page, shared by every hook. */
export function useUserPreferenceStore(): UserPreferenceStore | null {
  const api = useApiClient();
  const { session } = useAuthentication();
  const userId = session?.user.id ?? null;
  const sessionId = session?.session?.id ?? '';
  const store = useMemo(() => {
    if (!userId) return null;
    let scoped = stores.get(api);
    if (!scoped) {
      scoped = new Map();
      stores.set(api, scoped);
    }
    const cacheKey = JSON.stringify([userId, sessionId]);
    let existing = scoped.get(cacheKey);
    if (!existing) {
      existing = new UserPreferenceStore(
        new UserPreferencesClient(api, userId),
        userId,
      );
      scoped.set(cacheKey, existing);
    }
    return existing;
  }, [api, userId, sessionId]);
  useEffect(() => {
    void store?.load();
  }, [store]);
  return store;
}

export interface UseUserPreferenceOptions<T> {
  /** What the preference is while nothing is stored, or nobody is signed in. */
  readonly defaultValue: T;
  /** Turns a stored value into `T`; undefined when it is not one (the default then applies). */
  readonly parse?: (value: unknown) => T | undefined;
  /**
   * A value kept before preferences existed, such as one in `localStorage`. Read once the server has answered; when
   * the server holds nothing for the key and this returns a value, it is written to the server.
   */
  readonly legacy?: () => T | undefined;
}

export interface UserPreferenceState {
  /** Whether the server's values have arrived; before that the value is the cache's or the default. */
  readonly loaded: boolean;
  /** Whether the server holds a value for the key. */
  readonly stored: boolean;
}

/** One preference of the signed-in person: its value, a setter, and whether the server has answered. */
export function useUserPreference<T>(
  key: string,
  options: UseUserPreferenceOptions<T>,
): readonly [T, (next: T) => void, UserPreferenceState] {
  const store = useUserPreferenceStore();
  const subscribe = useCallback(
    (listener: () => void) => store?.subscribe(listener) ?? (() => undefined),
    [store],
  );
  useSyncExternalStore(
    subscribe,
    () => store?.snapshot() ?? 0,
    () => 0,
  );
  const { defaultValue, parse, legacy } = options;
  const raw = store?.get(key);
  const parsed =
    raw === undefined ? undefined : parse ? parse(raw) : (raw as T);
  const value = parsed === undefined ? defaultValue : parsed;
  const loaded = store?.loaded ?? false;
  const stored = store?.stored(key) ?? false;

  useEffect(() => {
    if (!store || !loaded || stored || !legacy) return;
    const previous = legacy();
    if (previous !== undefined)
      void store.set(key, previous).catch(() => undefined);
  }, [store, loaded, stored, legacy, key]);

  const set = useCallback(
    (next: T) => {
      void store?.set(key, next).catch(() => undefined);
    },
    [store, key],
  );
  return [value, set, { loaded, stored }];
}
