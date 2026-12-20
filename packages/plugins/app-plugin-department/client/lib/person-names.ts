/**
 * Names of people by ID, for the pages and the picker stand-in that only receive IDs from the people picker
 * (`onChange(value: string[])`, the shared component's signature). Names the pages already know are remembered;
 * unknown IDs are read once through the member list's `userId` filter and cached for the session.
 */
import { useEffect, useMemo, useSyncExternalStore } from 'react';

import { useDepartmentApi, type DepartmentApi } from './api.js';

const names = new Map<string, string>();
const pending = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;

function notify(): void {
  version += 1;
  for (const listener of listeners) listener();
}

/** Remembers names the page already has, such as a department's heads or the people a list showed. */
export function rememberPersonNames(
  people: Iterable<{ readonly id: string; readonly name: string }>,
): void {
  let changed = false;
  for (const person of people)
    if (person.name && names.get(person.id) !== person.name) {
      names.set(person.id, person.name);
      changed = true;
    }
  if (changed) notify();
}

/** The name already known for `id`, without reading it; the picker uses it for people it has not listed itself. */
export function knownPersonName(id: string): string | undefined {
  return names.get(id);
}

async function resolve(api: DepartmentApi, ids: readonly string[]) {
  const missing = ids.filter((id) => !names.has(id) && !pending.has(id));
  if (missing.length === 0) return;
  for (const id of missing) pending.add(id);
  await Promise.all(
    missing.map(async (id) => {
      try {
        // 10 is the smallest page size the member list accepts.
        const page = await api.members({ userId: id, page: 1, pageSize: 10 });
        const user = page.data[0]?.user;
        if (user) names.set(user.id, user.name);
      } catch {
        // The ID stays visible in place of the name; the next render may try again.
      } finally {
        pending.delete(id);
      }
    }),
  );
  notify();
}

/** The names of `ids`, filled in as they are read; an ID shows until its name arrives. */
export function usePersonNames(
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
    void resolve(api, key ? key.split(',') : []);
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
