import { useApiClient } from '@nocobase/app-client';
import { createContext, useContext, useMemo, type Context } from 'react';

import {
  createHttpDirectoryClient,
  NAMES_BATCH_LIMIT,
  type DepartmentDirectoryClient,
  type DepartmentNameView,
} from './directory.js';

/** The directory a `DepartmentDirectoryProvider` supplies to the components below it. */
export const DirectoryContext: Context<DepartmentDirectoryClient | null> =
  createContext<DepartmentDirectoryClient | null>(null);

/** The directory the department components read: the nearest provider's, or the application's HTTP API. */
export function useDepartmentDirectory(): DepartmentDirectoryClient {
  const supplied = useContext(DirectoryContext);
  const api = useApiClient();
  return useMemo(
    () => supplied ?? createHttpDirectoryClient(api),
    [supplied, api],
  );
}

export interface DepartmentNameLoader {
  load(id: string): Promise<DepartmentNameView | undefined>;
}

const loaders = new WeakMap<object, DepartmentNameLoader>();

interface Deferred {
  readonly promise: Promise<DepartmentNameView | undefined>;
  resolve(view: DepartmentNameView | undefined): void;
  reject(error: unknown): void;
}

function defer(): Deferred {
  let resolve!: Deferred['resolve'];
  let reject!: Deferred['reject'];
  const promise = new Promise<DepartmentNameView | undefined>(
    (onResolve, onReject) => {
      resolve = onResolve;
      reject = onReject;
    },
  );
  return { promise, resolve, reject };
}

/**
 * Collects the ids every `DepartmentName` asks for in one render and fetches them together, at most
 * `NAMES_BATCH_LIMIT` per request, so a list of names costs one request rather than one per row. Only requests in
 * flight are shared: once an answer arrives it is forgotten, so a name mounted later reads the department's current
 * name and state, such as a rename or a deletion.
 */
export function nameLoaderFor(
  key: object,
  client: DepartmentDirectoryClient,
): DepartmentNameLoader {
  const existing = loaders.get(key);
  if (existing) return existing;
  // Lookups that have not been answered yet, by id.
  const inFlight = new Map<string, Promise<DepartmentNameView | undefined>>();
  let pending = new Map<string, Deferred>();
  const settle = (id: string, batch: ReadonlyMap<string, Deferred>) => {
    if (inFlight.get(id) === batch.get(id)?.promise) inFlight.delete(id);
  };
  const flush = () => {
    const batch = pending;
    pending = new Map();
    const ids = [...batch.keys()];
    for (let start = 0; start < ids.length; start += NAMES_BATCH_LIMIT) {
      const chunk = ids.slice(start, start + NAMES_BATCH_LIMIT);
      client.names(chunk).then(
        (views) => {
          const byId = new Map(views.map((view) => [view.id, view]));
          for (const id of chunk) {
            settle(id, batch);
            batch.get(id)?.resolve(byId.get(id));
          }
        },
        (error: unknown) => {
          for (const id of chunk) {
            settle(id, batch);
            batch.get(id)?.reject(error);
          }
        },
      );
    }
  };
  const loader: DepartmentNameLoader = {
    load(id) {
      const asked = inFlight.get(id);
      if (asked) return asked;
      const deferred = defer();
      if (pending.size === 0) queueMicrotask(flush);
      pending.set(id, deferred);
      inFlight.set(id, deferred.promise);
      return deferred.promise;
    },
  };
  loaders.set(key, loader);
  return loader;
}

/** The batching name loader of the directory in use, shared by every `DepartmentName` under it. */
export function useDepartmentNameLoader(): DepartmentNameLoader {
  const supplied = useContext(DirectoryContext);
  const api = useApiClient();
  const client = useDepartmentDirectory();
  return nameLoaderFor(supplied ?? api, client);
}
