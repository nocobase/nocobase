import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { AUTHORIZATION_NAMESPACE } from '../../shared.js';

/** What a read gave: its answer or its error, and a way to read again. */
export interface Loaded<T> {
  readonly data: T | undefined;
  readonly error: unknown;
  readonly retry: () => void;
}

/**
 * Reads once for each `load` the caller memoizes, and again when asked to. An answer or an error belongs to the read
 * that gave it: once `load` changes, such as for another object, neither shows until the new read answers, so an old
 * error never stays on screen and a slow answer never replaces a newer one. Without `load` nothing is read.
 */
export function useLoad<T>(load: (() => Promise<T>) | undefined): Loaded<T> {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    readonly load: () => Promise<T>;
    readonly attempt: number;
    readonly data?: T;
    readonly error?: unknown;
  }>();
  useEffect(() => {
    if (!load) return;
    let active = true;
    load().then(
      (data) => {
        if (active) setState({ load, attempt, data });
      },
      (error: unknown) => {
        if (active) setState({ load, attempt, error: error ?? new Error() });
      },
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const current =
    state && state.load === load && state.attempt === attempt
      ? state
      : undefined;
  return { data: current?.data, error: current?.error, retry };
}

/** The operator names of the filter editor, for a scope's conditions in one line. */
export function useOperatorNames(): Readonly<Record<string, string>> {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  return useMemo(
    () => ({
      $empty: t('settings.permissionFilter.operators.$empty'),
      $notEmpty: t('settings.permissionFilter.operators.$notEmpty'),
      $includes: t('settings.permissionFilter.operators.$includes'),
    }),
    [t],
  );
}
