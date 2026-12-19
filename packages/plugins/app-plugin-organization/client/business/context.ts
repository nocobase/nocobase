import {
  useApiClient,
  useClientApplication,
  type ApiClient,
} from '@nocobase/app-client';
import { authorizationClientToken } from '@nocobase/app-plugin-authorization/client';
import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { DepartmentStore } from './store.js';

interface Registration {
  readonly generation: number;
  readonly store: DepartmentStore;
  readonly stop: () => void;
}

const stores = new WeakMap<ApiClient, Registration>();
const noop = () => {};

/**
 * The authorization client's revision changes on sign-in, sign-out, a switch of account and every permission change
 * the server announces, so it separates caches by session, credential and permissions.
 */
function useAuthorizationGeneration(): number {
  const { services } = useClientApplication();
  const client = services.has(authorizationClientToken)
    ? services.resolve(authorizationClientToken)
    : undefined;
  const subscribe = useCallback(
    (listener: () => void) => client?.onInvalidated(listener) ?? noop,
    [client],
  );
  const get = useCallback(() => client?.revision() ?? 0, [client]);
  return useSyncExternalStore(subscribe, get, get);
}

function storeFor(api: ApiClient, generation: number): DepartmentStore {
  const current = stores.get(api);
  // A late render from the previous generation must not replace the current store.
  if (current && current.generation >= generation) return current.store;
  current?.stop();
  const store = new DepartmentStore(api);
  const revalidate = () => {
    if (document.visibilityState !== 'hidden') store.revalidate();
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('focus', revalidate);
    document.addEventListener('visibilitychange', revalidate);
  }
  stores.set(api, {
    generation,
    store,
    stop: () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', revalidate);
        document.removeEventListener('visibilitychange', revalidate);
      }
      store.dispose();
    },
  });
  return store;
}

/** The store shared by every business component of this application, session and permission revision. */
export function useDepartmentStore(): DepartmentStore {
  const api = useApiClient();
  const generation = useAuthorizationGeneration();
  return useMemo(() => storeFor(api, generation), [api, generation]);
}
