/**
 * The signed-in person's preferences in the browser: `/api/users/me/preferences` with a local cache.
 *
 * The server is the source of truth, so a choice follows the person to every browser. The cache in `localStorage`
 * exists only so the first frame paints with the last known values instead of the defaults; once the server answers,
 * its values replace the cache. A value a page kept in `localStorage` before preferences existed can be handed to
 * `useUserPreference` as `legacy`: if the server holds nothing for the key, writing it there is tried once.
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
 * One person's preferences: the cached values at once, the server's once loaded. A write shows at once and is sent to
 * the server; only values the server has confirmed reach the cache, so another tab of the same person, which follows
 * the cache through the `storage` event while anything here is subscribed, never sees an unsaved value. A failed
 * write is reported to `onError` and rejected; when nothing newer was chosen, the key shows its last saved value again
 * and is read back from the server when it can be reached.
 */
export class UserPreferenceStore {
  /** What the server has confirmed, or the cache holds until it answers. */
  private saved: Record<string, unknown>;
  /** The latest choice per key that the server has not confirmed yet. */
  private readonly pending = new Map<string, unknown>();
  private serverKeys = new Set<string>();
  private loading: Promise<void> | null = null;
  private loadedFlag = false;
  private readonly listeners = new Set<() => void>();
  private version = 0;
  private readonly writes = new Map<string, number>();
  /** Keys whose `legacy` value was already offered to the server, which happens at most once per store. */
  private readonly legacyTried = new Set<string>();
  private writeQueue: Promise<void> = Promise.resolve();

  public constructor(
    private readonly client: UserPreferencesClient,
    public readonly userId: string,
    private readonly onError: (error: unknown) => void = () => undefined,
  ) {
    this.saved = readCache(userId);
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

  /** Takes the saved values another tab of this person wrote, without sending anything to the server. */
  private readonly receive = (event: StorageEvent): void => {
    if (event.key !== cacheKey(this.userId) || event.newValue === null) return;
    const values = parseCache(event.newValue);
    if (JSON.stringify(values) === JSON.stringify(this.saved)) return;
    this.saved = values;
    for (const key of Object.keys(values)) this.serverKeys.add(key);
    this.changed();
  };

  public get(key: string): unknown {
    return this.pending.has(key) ? this.pending.get(key) : this.saved[key];
  }

  /** Whether the server holds a value for the key, or one is being saved; false until loaded. */
  public stored(key: string): boolean {
    return this.serverKeys.has(key) || this.pending.has(key);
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
          // A key written since the read started keeps what its write settled.
          const merged: Record<string, unknown> = { ...values };
          for (const [key, version] of this.writes) {
            if (revision.get(key) === version) continue;
            if (Object.hasOwn(this.saved, key)) merged[key] = this.saved[key];
            else delete merged[key];
          }
          this.saved = merged;
          this.serverKeys = new Set(Object.keys(merged));
          this.loadedFlag = true;
          writeCache(this.userId, this.saved);
          this.changed();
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
    this.writes.set(key, revision);
    this.pending.set(key, value);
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
        // Nothing newer was chosen: show the last saved value again, so an unreachable server leaves no unsaved value.
        this.pending.delete(key);
        this.changed();
        if (active()) await this.load();
      }
      throw error;
    }
    this.saved = { ...this.saved, [key]: value };
    this.serverKeys.add(key);
    if (this.writes.get(key) === revision) this.pending.delete(key);
    writeCache(this.userId, this.saved);
    this.changed();
  }

  /**
   * Claims the one attempt to move a key's `legacy` value to the server: true the first time for each key, false after.
   * A failed move is not repeated, so a server that refuses it or cannot be reached does not see the same write again
   * every time the key's saved state flips back.
   */
  public claimLegacy(key: string): boolean {
    if (this.legacyTried.has(key)) return false;
    this.legacyTried.add(key);
    return true;
  }

  private changed(): void {
    this.version += 1;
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
   * the server holds nothing for the key and this returns a value, it is written to the server; a failed write is not
   * tried again while the page stays open.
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
    if (previous !== undefined && store.claimLegacy(key))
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
