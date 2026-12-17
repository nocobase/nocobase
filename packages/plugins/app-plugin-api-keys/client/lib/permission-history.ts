/** One line in a permission change snapshot, keyed by resource type+id or object business so React keys never collide. */
export interface PermissionHistoryEntry {
  readonly key: string;
  readonly text: string;
}

export interface DiffPermissionHistoryEntry extends PermissionHistoryEntry {
  readonly kind: 'added' | 'removed' | 'changed' | 'unchanged';
}

function formatScopeValue(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean')
    return String(value);
  if (typeof value !== 'object') return undefined;
  const record = value as Record<string, unknown>;
  if (record.type === 'all') return 'all';
  if (record.type === 'records' && Array.isArray(record.ids))
    return `${record.ids.length} records`;
  if (record.type === 'recordAccess' && typeof record.key === 'string')
    return record.key;
  return JSON.stringify(value);
}

function formatActionEntry(entry: {
  action?: string;
  policy?: { scopes?: Record<string, unknown> };
}): string {
  const action = entry.action ?? '';
  const scopes = entry.policy?.scopes;
  if (!scopes || typeof scopes !== 'object') return action;
  const parts = Object.entries(scopes)
    .map(([scope, raw]) => {
      const formatted = formatScopeValue(raw);
      return formatted ? `${scope}=${formatted}` : undefined;
    })
    .filter((part): part is string => part !== undefined);
  return parts.length ? `${action} (${parts.join(', ')})` : action;
}

/**
 * Turns a stored `KeyPermissions` snapshot into readable, uniquely keyed lines: each grant (including composite record
 * scopes when present) followed by any per-business `objects` record limits.
 */
export function permissionEntries(value: unknown): PermissionHistoryEntry[] {
  if (!value || typeof value !== 'object') return [];
  const snapshot = value as {
    grants?: unknown;
    objects?: unknown;
  };
  const entries: PermissionHistoryEntry[] = [];
  const seen = new Map<string, number>();
  const uniqueKey = (base: string): string => {
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}#${count}`;
  };
  if (Array.isArray(snapshot.grants)) {
    for (const grant of snapshot.grants as {
      resource?: { type?: string; id?: string };
      actions?: {
        action?: string;
        policy?: { scopes?: Record<string, unknown> };
      }[];
    }[]) {
      const type = grant.resource?.type ?? '';
      const id = grant.resource?.id ?? '';
      const actions = (grant.actions ?? []).map(formatActionEntry).join(', ');
      entries.push({
        key: uniqueKey(`grant:${type}:${id}`),
        text: `${id}: ${actions}`,
      });
    }
  }
  if (snapshot.objects && typeof snapshot.objects === 'object') {
    for (const [business, ids] of Object.entries(
      snapshot.objects as Record<string, unknown>,
    )) {
      if (!Array.isArray(ids)) continue;
      const values = ids.map(String);
      const preview =
        values.length <= 3
          ? values.join(', ')
          : `${values.slice(0, 3).join(', ')}, … (${values.length})`;
      entries.push({
        key: uniqueKey(`objects:${business}`),
        text: `${business} [records]: ${preview}`,
      });
    }
  }
  return entries;
}

/**
 * Compares before and after snapshots entry by entry and places changed, added or removed entries first so a folded
 * preview always highlights what actually changed.
 */
export function diffPermissionEntries(
  beforeValue: unknown,
  afterValue: unknown,
): {
  readonly before: readonly DiffPermissionHistoryEntry[];
  readonly after: readonly DiffPermissionHistoryEntry[];
} {
  const beforeList = permissionEntries(beforeValue);
  const afterList = permissionEntries(afterValue);
  const beforeByKey = new Map(beforeList.map((entry) => [entry.key, entry]));
  const afterByKey = new Map(afterList.map((entry) => [entry.key, entry]));

  const beforeTagged: DiffPermissionHistoryEntry[] = beforeList.map((entry) => {
    const counterpart = afterByKey.get(entry.key);
    const kind = !counterpart
      ? 'removed'
      : counterpart.text !== entry.text
        ? 'changed'
        : 'unchanged';
    return { ...entry, kind };
  });
  const afterTagged: DiffPermissionHistoryEntry[] = afterList.map((entry) => {
    const counterpart = beforeByKey.get(entry.key);
    const kind = !counterpart
      ? 'added'
      : counterpart.text !== entry.text
        ? 'changed'
        : 'unchanged';
    return { ...entry, kind };
  });

  const changesFirst = (
    list: readonly DiffPermissionHistoryEntry[],
  ): DiffPermissionHistoryEntry[] => [
    ...list.filter((entry) => entry.kind !== 'unchanged'),
    ...list.filter((entry) => entry.kind === 'unchanged'),
  ];

  return {
    before: changesFirst(beforeTagged),
    after: changesFirst(afterTagged),
  };
}
