import type { EnvLists } from '../../shared/user-scope.js';
import type { DatabaseConnection } from '@nocobase/db';
import type { ApprovalDelivery } from '../../shared/management-views.js';
import { COLLECTIONS } from '../../shared/names.js';
import type { StoredEnv } from '../compiler/model.js';
import { envHash, storedVersionEnv, TEST_FILE, versionEnv } from './env.js';
import { canonical } from '../../shared/definition/canonical.js';
import type { ImportOptions, ImportResult, VersionRow } from './service.js';
import { fileHash } from './version-files.js';

interface DeliveryRow extends Omit<ApprovalDelivery, 'id' | 'createdAt'> {
  id: string | number;
  key: string;
  createdAt: Date | string;
  applied: boolean;
  hash: string | null;
  envHash: string | null;
  sections: string | null;
}

// Compare independent settings separately so a Git change next to a retained online edit is not flagged.
function sections(
  files: Record<string, string>,
  env: StoredEnv,
): Map<string, string> {
  const result = new Map<string, string>();
  for (const [path, text] of Object.entries(files)) {
    if (TEST_FILE.test(path)) continue;
    if (path === 'approval.json' || path === 'flow.json') {
      // A disabled current version or a candidate can be unfinished in the editor.
      let entries: Record<string, unknown>;
      try {
        entries = (JSON.parse(text) as Record<string, unknown> | null) ?? {};
      } catch {
        result.set(path, fileHash(text));
        continue;
      }
      for (const [field, value] of Object.entries(entries)) {
        const label = path + '#' + field;
        if (field === 'settings' && value && typeof value === 'object') {
          for (const [name, setting] of Object.entries(value))
            result.set(label + '.' + name, fileHash(JSON.stringify(setting)));
        } else if (field === 'nodes' && Array.isArray(value)) {
          const nodes = value as { key?: string }[];
          result.set(
            label,
            fileHash(JSON.stringify(nodes.map((node) => node?.key))),
          );
          for (const node of nodes)
            result.set(label + '.' + node?.key, fileHash(JSON.stringify(node)));
        } else result.set(label, fileHash(JSON.stringify(value)));
      }
    } else result.set(path, fileHash(text));
  }
  const people = (value: unknown) => fileHash(JSON.stringify(canonical(value)));
  if (env.start) result.set('env#start', people(env.start));
  for (const [key, node] of Object.entries(env.nodes ?? {}))
    result.set('env#nodes.' + key, people(node));
  for (const [key, scope] of Object.entries(env.scopes ?? {}))
    result.set('env#scopes.' + key, fileHash(JSON.stringify(scope)));
  return result;
}

/** Deliveries recorded before `scopes` was retired list a step's conditions apart from its other people. */
const currentPath = (path: string): string =>
  path.startsWith('env#scopes.')
    ? path === 'env#scopes.start'
      ? 'env#start'
      : 'env#nodes.' + path.slice('env#scopes.'.length)
    : path;

export function revertedPaths(
  base: DeliveryRow | undefined,
  current: VersionRow,
  files: Record<string, string>,
  env: StoredEnv,
  envLists: EnvLists,
): string[] {
  const original = new Map<string, string>(
    JSON.parse(base?.sections ?? '[]') as [string, string][],
  );
  const stored = sections(current.files, storedVersionEnv(current, envLists));
  const online = sections(current.files, versionEnv(current, envLists));
  const incoming = sections(files, env);
  const edited = [...new Set([...original.keys(), ...stored.keys()])]
    .filter((path) => stored.get(path) !== original.get(path))
    .map(currentPath);
  return [...new Set(edited)].filter(
    (path) => online.get(path) !== incoming.get(path),
  );
}

// The highest imported version ever made current remains the comparison point across rollbacks.
export async function appliedDelivery(
  db: DatabaseConnection,
  key: string,
): Promise<DeliveryRow | undefined> {
  const [row] = await db
    .repository<DeliveryRow>(COLLECTIONS.deliveries)
    .findMany({
      filter: { key, applied: true },
      sort: (s) => s.field('versionNo').desc(),
      limit: 1,
    });
  return row;
}

export async function recordDelivery(
  tx: DatabaseConnection,
  options: ImportOptions,
  result: ImportResult,
  now: Date,
  envLists: EnvLists,
  created?: VersionRow,
  repeatedStartup = false,
): Promise<ImportResult> {
  const deliveries = tx.repository<DeliveryRow>(COLLECTIONS.deliveries);
  if (repeatedStartup && result.skipReason && !result.activated) {
    const [last] = await deliveries.findMany({
      filter: { key: result.key },
      sort: (s) => s.field('id').desc(),
      select: (s) => s.fields('channel', 'outcome', 'versionNo'),
      limit: 1,
    });
    if (
      last?.channel === 'startup' &&
      last.outcome === result.skipReason &&
      last.versionNo === (result.versionNo ?? null)
    )
      return result;
  }
  const reference = options.origin?.commit ?? options.origin?.file;
  const { record } = await deliveries.createOne({
    values: {
      key: result.key,
      channel: options.startup
        ? 'startup'
        : options.origin?.cli
          ? 'push'
          : options.source === 'package'
            ? 'zip'
            : 'directory',
      reference: typeof reference === 'string' ? reference.slice(0, 255) : null,
      outcome: result.activated
        ? 'activated'
        : (result.skipReason ??
          (result.status === 'invalid' ? 'invalid' : 'created')),
      versionNo: result.versionNo ?? null,
      createdAt: now,
      applied: Boolean(
        created && (created.parentId === null || result.activated),
      ),
    },
  });
  // Oracle cannot return long text in the insert.
  if (created)
    await deliveries.updateMany({
      filter: { id: record.id },
      values: deliveryBaseline(created, envLists),
    });
  return result;
}

/** Activation accepts the candidate as reviewed, including edits and people added since import. */
export function deliveryBaseline(
  version: VersionRow,
  envLists: EnvLists,
): {
  hash: string;
  envHash: string;
  sections: string;
} {
  const env = storedVersionEnv(version, envLists);
  return {
    hash: version.hash,
    envHash: envHash(env),
    sections: JSON.stringify([...sections(version.files, env)]),
  };
}

export async function listDeliveries(
  db: DatabaseConnection,
  key: string,
  page: number,
  pageSize: number,
): Promise<{
  data: ApprovalDelivery[];
  meta: { total: number; page: number; pageSize: number };
}> {
  const repository = db.repository<DeliveryRow>(COLLECTIONS.deliveries);
  const rows = await repository.findMany({
    filter: { key },
    select: (s) =>
      s.fields(
        'id',
        'createdAt',
        'versionNo',
        'reference',
        'outcome',
        'channel',
      ),
    sort: (s) => s.field('id').desc(),
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  return {
    data: rows.map(
      ({ id, createdAt, versionNo, reference, outcome, channel }) => ({
        id: String(id),
        createdAt: new Date(createdAt).toISOString(),
        versionNo,
        reference,
        outcome,
        channel,
      }),
    ),
    meta: {
      page,
      pageSize,
      total: await repository.count({ filter: { key } }),
    },
  };
}
