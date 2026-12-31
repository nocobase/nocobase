import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

import { canonical } from '../../shared/definition/canonical.js';
import type { EnvFields, UserScopeCondition } from '../../shared/user-scope.js';

import type { StoredEnv } from '../compiler/model.js';

import type { ApprovalNodeWrite } from '../../shared/management-views.js';

export interface FileMetaEntry {
  readonly nodes?: Readonly<Record<string, ApprovalNodeWrite>>;
  readonly updatedById: string;
  readonly viaAgent: boolean;
  readonly at: string;
}

/** A path, or `env` for the people, to who changed it last. */
export type FileMeta = Readonly<Record<string, FileMetaEntry>>;

/** The text of a file as hashed for `baseHash` and the file list. */
export function fileHash(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

/** The changes that turn `base` into `files`. */
export function fileChanges(
  base: Readonly<Record<string, string>>,
  files: Readonly<Record<string, string>>,
): Record<string, string | null> {
  const changes: Record<string, string | null> = {};
  for (const path of new Set([...Object.keys(base), ...Object.keys(files)])) {
    const before = base[path];
    const after = files[path];
    if (before === after) continue;
    changes[path] = after ?? null;
  }
  return changes;
}

type EnvValue = readonly string[] | readonly UserScopeCondition[];

/** Each environment field as `<owner>\0<field>`, `start` or a node key as the owner. */
function envEntries(env: StoredEnv | null | undefined): Map<string, EnvValue> {
  const entries = new Map<string, EnvValue>();
  const add = (owner: string, fields: EnvFields | undefined): void => {
    for (const [field, value] of Object.entries(fields ?? {}))
      if (value?.length) entries.set(`${owner}\0${field}`, value);
  };
  add('start', env?.start);
  for (const [key, node] of Object.entries(env?.nodes ?? {}))
    add(`node:${key}`, node);
  return entries;
}

/** Environment values without the empty ones, in a stable order: what a version stores. */
export function normalizeEnv(env: StoredEnv | null | undefined): StoredEnv {
  const start: Record<string, EnvValue> = {};
  const nodes: Record<string, Record<string, EnvValue>> = {};
  for (const [entry, value] of [...envEntries(env)].sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  )) {
    const [owner = '', field = ''] = entry.split('\0');
    if (owner === 'start') start[field] = [...value] as EnvValue;
    else (nodes[owner.slice(5)] ??= {})[field] = [...value] as EnvValue;
  }
  return {
    ...(Object.keys(start).length ? { start } : {}),
    ...(Object.keys(nodes).length ? { nodes } : {}),
  };
}

/** A user id as it is, a condition as canonical JSON, so both compare as text. */
const valueText = (value: EnvValue | undefined): string[] =>
  (value ?? []).map((item) =>
    typeof item === 'string' ? item : JSON.stringify(canonical(item)),
  );

/** The environment fields that differ, for a diff: `{ node, field, before, after }`, `start` as the node. */
export function envDifferences(
  before: StoredEnv | null | undefined,
  after: StoredEnv | null | undefined,
): { node: string; field: string; before: string[]; after: string[] }[] {
  const a = envEntries(before);
  const b = envEntries(after);
  return [...new Set([...a.keys(), ...b.keys()])].sort().flatMap((entry) => {
    const from = valueText(a.get(entry));
    const to = valueText(b.get(entry));
    if (isDeepStrictEqual(from, to)) return [];
    const [owner = '', field = ''] = entry.split('\0');
    return [
      {
        node: owner === 'start' ? 'start' : owner.slice(5),
        field,
        before: from,
        after: to,
      },
    ];
  });
}
