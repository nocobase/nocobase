import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';

import type { ConfigItemView } from '../pages/settings/api.js';
import { CONFIG_NAMESPACE } from './namespace.js';

export type Translate = ReturnType<typeof useTranslation>['t'];

export function useConfigTranslation(): ReturnType<typeof useTranslation> {
  return useTranslation(CONFIG_NAMESPACE);
}

/**
 * The value a store write replaces, which an editor starts from: while an environment variable hides the store, the
 * stored value (or, with none stored, the value without the store); otherwise the value after a restart while one is
 * waiting, else the running one.
 */
export function currentValue(item: ConfigItemView): unknown {
  if (item.shadowedBy !== undefined)
    return item.storeValue !== undefined ? item.storeValue : item.baseValue;
  return item.pendingValue !== undefined ? item.pendingValue : item.value;
}

export interface Loaded<T> {
  readonly data: T | undefined;
  readonly error: unknown;
  readonly reload: () => void;
}

/** Loads with `load` on mount and on `reload`; a reload keeps the previous answer on screen until the new one arrives. */
export function useLoad<T>(load: () => Promise<T>): Loaded<T> {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{
    readonly tick: number;
    readonly data?: T;
    readonly error?: unknown;
  }>({ tick: -1 });
  const fetchLatest = useEffectEvent(() => load());
  useEffect(() => {
    let active = true;
    fetchLatest().then(
      (data) => {
        if (active) setState({ tick, data });
      },
      (error: unknown) => {
        if (active)
          setState((previous) => ({
            tick,
            data: previous.data,
            error: error ?? new Error('Request failed.'),
          }));
      },
    );
    return () => {
      active = false;
    };
  }, [tick]);
  const reload = useCallback(() => setTick((value) => value + 1), []);
  return {
    data: state.data,
    error: state.tick === tick ? state.error : undefined,
    reload,
  };
}
