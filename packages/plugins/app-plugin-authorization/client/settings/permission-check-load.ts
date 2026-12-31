import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import type {
  AuthorizationDecision,
  AuthorizationSubject,
} from '../authorization-client.js';
import type { useAuthorizationClient } from '../use-authorization-client.js';
import {
  decisionKey,
  type AuthorizationCheckInput,
} from './permission-check-model.js';

/** What a read gave: its answer or its error, and a way to read again. */
export interface Loaded<T> {
  readonly data: T | undefined;
  readonly error: unknown;
  readonly loading: boolean;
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
        if (active)
          setState((previous) => ({
            load,
            attempt,
            data: previous?.load === load ? previous.data : undefined,
            error: error ?? new Error(),
          }));
      },
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  // Keep previous data for the same `load` while a retry is in flight so refreshing does not unmount the page body.
  const sameLoad = state && state.load === load ? state : undefined;
  const current =
    sameLoad && sameLoad.attempt === attempt ? sameLoad : undefined;
  return {
    data: sameLoad?.data,
    error: current?.error,
    loading: Boolean(load) && current === undefined,
    retry,
  };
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

/** The inspector decides at most this many checks a request. */
const BATCH = 100;

/** Decides every check, a batch per request, the batches at once. */
export async function decideAll(
  authz: ReturnType<typeof useAuthorizationClient>,
  subject: AuthorizationSubject,
  checks: readonly AuthorizationCheckInput[],
): Promise<ReadonlyMap<string, AuthorizationDecision>> {
  const batches: AuthorizationCheckInput[][] = [];
  for (let start = 0; start < checks.length; start += BATCH)
    batches.push(checks.slice(start, start + BATCH));
  const answers = await Promise.all(
    batches.map((batch) => authz.inspectBatch(subject, batch)),
  );
  const found = new Map<string, AuthorizationDecision>();
  for (const list of answers)
    for (const inspection of list)
      found.set(
        decisionKey(inspection.resource, inspection.action),
        inspection.decision,
      );
  return found;
}
