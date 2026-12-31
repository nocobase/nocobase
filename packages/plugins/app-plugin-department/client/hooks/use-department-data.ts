import { useCallback, useEffect, useState } from 'react';

import { useDepartmentDirectory } from '../lib/directory-context.js';
import type {
  DepartmentOption,
  DepartmentTreeView,
  MyDepartment,
} from '../lib/directory.js';

export interface AsyncData<T> {
  readonly data: T | undefined;
  readonly loading: boolean;
  readonly failed: boolean;
  readonly reload: () => void;
}

/**
 * Loads once per `key` while `enabled`, exposing a retry. Data belongs to the key it was loaded for: after the key
 * changes, nothing from the previous key is returned, so a list never offers items another source answered with. A
 * retry of the same key keeps showing its last answer until the new one arrives.
 */
export function useAsyncData<T>(
  load: () => Promise<T>,
  key: string,
  enabled = true,
): AsyncData<T> {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    readonly key?: string;
    readonly attempt?: number;
    readonly data?: T;
    readonly failed: boolean;
  }>({ failed: false });
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    load().then(
      (data) => {
        if (active) setState({ key, attempt, data, failed: false });
      },
      () => {
        if (active)
          setState((previous) => ({
            key,
            attempt,
            data: previous.key === key ? previous.data : undefined,
            failed: true,
          }));
      },
    );
    return () => {
      active = false;
    };
    // `load` is recreated on every render; `key` and `attempt` name what it loads.
  }, [key, attempt, enabled]); // oxlint-disable-line react-hooks/exhaustive-deps
  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const sameKey = state.key === key;
  const settled = sameKey && state.attempt === attempt;
  return {
    data: sameKey ? state.data : undefined,
    loading: enabled && !settled,
    failed: settled && state.failed,
    reload,
  };
}

/** The departments a business source offers the signed-in person, with their ancestors. */
export function useDepartmentOptions(
  source: string,
  enabled = true,
): AsyncData<readonly DepartmentOption[]> {
  const directory = useDepartmentDirectory();
  return useAsyncData(() => directory.options(source), source, enabled);
}

/** The directory tree with head counts, for the people picker. */
export function useDepartmentTree(
  enabled = true,
): AsyncData<DepartmentTreeView> {
  const directory = useDepartmentDirectory();
  return useAsyncData(() => directory.tree(), 'tree', enabled);
}

export interface MyDepartmentsResult {
  /** The signed-in person's current departments, the primary one first; empty until loaded. */
  readonly data: readonly MyDepartment[];
  readonly loading: boolean;
}

/** The signed-in person's own current departments, the primary one first. */
export function useMyDepartments(): MyDepartmentsResult {
  const directory = useDepartmentDirectory();
  const result = useAsyncData(() => directory.myDepartments(), 'me');
  return { data: result.data ?? [], loading: result.loading };
}
