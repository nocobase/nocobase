/**
 * Names of departments by ID, for the department picker stand-in, which receives only IDs (the shared
 * `DepartmentSelect` signature). The pages remember the tree they loaded; an unknown ID is read once.
 */
import { useEffect, useMemo, useSyncExternalStore } from 'react';

import { useDepartmentApi, type DepartmentApi } from './api.js';

const names = new Map<string, string>();
const pending = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;

export function rememberDepartmentNames(
  departments: Iterable<{ readonly id: string; readonly name: string }>,
): void {
  let changed = false;
  for (const department of departments)
    if (names.get(department.id) !== department.name) {
      names.set(department.id, department.name);
      changed = true;
    }
  if (changed) {
    version += 1;
    for (const listener of listeners) listener();
  }
}

async function resolve(api: DepartmentApi, ids: readonly string[]) {
  const missing = ids.filter((id) => !names.has(id) && !pending.has(id));
  for (const id of missing) pending.add(id);
  const found = await Promise.all(
    missing.map(async (id) => {
      try {
        const department = await api.department(id);
        return [{ id, name: department.name }];
      } catch {
        return [];
      } finally {
        pending.delete(id);
      }
    }),
  );
  rememberDepartmentNames(found.flat());
}

/** The names of `ids`, filled in as they are read; an ID shows until its name arrives. */
export function useDepartmentNames(
  ids: readonly string[],
): Readonly<Record<string, string>> {
  const api = useDepartmentApi();
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => version,
    () => version,
  );
  const key = ids.join(',');
  useEffect(() => {
    if (key) void resolve(api, key.split(','));
  }, [api, key]);
  return useMemo(
    () =>
      Object.fromEntries(
        (key ? key.split(',') : []).map((id) => [id, names.get(id) ?? id]),
      ),
    // `current` changes whenever a name arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, current],
  );
}
