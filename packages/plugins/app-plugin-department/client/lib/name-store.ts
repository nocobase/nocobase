import { useApiClient } from '@nocobase/app-client';
import { useContext, useEffect, useMemo, useSyncExternalStore } from 'react';

import { useDepartmentApi, type DepartmentApi } from './api.js';
import { WorkspaceContext } from './workspace.js';

export interface Named {
  readonly id: string;
  readonly name: string;
  /** A person's username, which tells people of the same name apart. */
  readonly username?: string;
}

/** Names by ID of one directory, as its pages learned them. */
export class NameStore {
  private readonly names = new Map<string, Named>();
  private readonly pending = new Set<string>();
  private readonly listeners = new Set<() => void>();
  private version = 0;

  /** What is already known for `id`, without reading it. */
  get(id: string): Named | undefined {
    return this.names.get(id);
  }

  remember(entries: Iterable<Named>): void {
    let changed = false;
    for (const { id, name, username: given } of entries) {
      const known = this.names.get(id);
      // An entry that leaves the username out does not forget the one already known.
      const username = given || known?.username;
      if (name && (known?.name !== name || known.username !== username)) {
        this.names.set(id, { id, name, username });
        changed = true;
      }
    }
    if (!changed) return;
    this.version += 1;
    for (const listener of this.listeners) listener();
  }

  /** Reads the names not known yet, each once; an ID that cannot be read keeps showing in place of its name. */
  async resolve(
    ids: readonly string[],
    read: (id: string) => Promise<Named | undefined>,
  ): Promise<void> {
    const missing = ids.filter(
      (id) => !this.names.has(id) && !this.pending.has(id),
    );
    for (const id of missing) this.pending.add(id);
    const found = await Promise.all(
      missing.map((id) =>
        read(id)
          .catch(() => undefined)
          .finally(() => this.pending.delete(id)),
      ),
    );
    this.remember(found.filter((entry) => entry !== undefined));
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly snapshot = (): number => this.version;
}

/** One store per directory: the workspace's `api`, or the application's API client. */
export function createNameStores(): () => NameStore {
  const stores = new WeakMap<object, NameStore>();
  return function useNameStore() {
    const supplied = useContext(WorkspaceContext)?.api;
    const client = useApiClient();
    const source = supplied ?? client;
    let store = stores.get(source);
    if (!store) stores.set(source, (store = new NameStore()));
    return store;
  };
}

/** The names of `ids`, filled in as `read` answers; an ID shows until its name arrives. */
export function useNames(
  store: NameStore,
  ids: readonly string[],
  read: (api: DepartmentApi, id: string) => Promise<Named | undefined>,
): Readonly<Record<string, Named>> {
  const api = useDepartmentApi();
  const version = useSyncExternalStore(
    store.subscribe,
    store.snapshot,
    store.snapshot,
  );
  const key = ids.join(',');
  useEffect(() => {
    if (key) void store.resolve(key.split(','), (id) => read(api, id));
  }, [api, key, read, store]);
  return useMemo(
    () =>
      Object.fromEntries(
        (key ? key.split(',') : []).map((id) => [
          id,
          store.get(id) ?? { id, name: id },
        ]),
      ),
    // `version` changes whenever a name arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, store, version],
  );
}
