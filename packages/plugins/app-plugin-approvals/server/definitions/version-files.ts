import { createHash } from 'node:crypto';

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

type EnvFields = Readonly<Record<string, readonly string[] | undefined>>;

/** Each environment field as `<owner>\0<field>`, `start` or a node key as the owner; empty values left out. */
function envEntries(env: StoredEnv | null | undefined): Map<string, string[]> {
  const entries = new Map<string, string[]>();
  const add = (owner: string, fields: EnvFields | undefined): void => {
    for (const [field, value] of Object.entries(fields ?? {}))
      if (value !== undefined) entries.set(`${owner}\0${field}`, [...value]);
  };
  add('start', env?.start);
  for (const [key, node] of Object.entries(env?.nodes ?? {}))
    add(`node:${key}`, node);
  return entries;
}

function fromEntries(entries: ReadonlyMap<string, readonly string[]>): {
  start?: Record<string, string[]>;
  nodes?: Record<string, Record<string, string[]>>;
} {
  const env: {
    start?: Record<string, string[]>;
    nodes?: Record<string, Record<string, string[]>>;
  } = {};
  for (const [entry, value] of [...entries].sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  )) {
    const [owner = '', field = ''] = entry.split('\0');
    if (owner === 'start') (env.start ??= {})[field] = [...value];
    else ((env.nodes ??= {})[owner.slice(5)] ??= {})[field] = [...value];
  }
  return env;
}

const sameList = (a: readonly string[] = [], b: readonly string[] = []) =>
  a.length === b.length && a.every((value, index) => value === b[index]);

/** Environment values without the empty ones, in a stable order: what a version stores. */
export function normalizeEnv(env: StoredEnv | null | undefined): StoredEnv {
  const entries = envEntries(env);
  for (const [entry, value] of entries)
    if (value.length === 0) entries.delete(entry);
  return {
    ...fromEntries(entries),
    ...(env?.scopes && Object.keys(env.scopes).length
      ? { scopes: env.scopes }
      : {}),
  };
}

/** The environment fields that differ, for a diff: `{ node, field, before, after }`, `start` as the node. */
export function envDifferences(
  before: StoredEnv | null | undefined,
  after: StoredEnv | null | undefined,
): { node: string; field: string; before: string[]; after: string[] }[] {
  const a = envEntries(normalizeEnv(before));
  const b = envEntries(normalizeEnv(after));
  const differences: {
    node: string;
    field: string;
    before: string[];
    after: string[];
  }[] = [];
  for (const entry of [...new Set([...a.keys(), ...b.keys()])].sort()) {
    if (sameList(a.get(entry), b.get(entry))) continue;
    const [owner = '', field = ''] = entry.split('\0');
    differences.push({
      node: owner === 'start' ? 'start' : owner.slice(5),
      field,
      before: a.get(entry) ?? [],
      after: b.get(entry) ?? [],
    });
  }
  for (const node of new Set([
    ...Object.keys(before?.scopes ?? {}),
    ...Object.keys(after?.scopes ?? {}),
  ])) {
    const previous = (before?.scopes?.[node] ?? []).map((condition) =>
      JSON.stringify(condition),
    );
    const next = (after?.scopes?.[node] ?? []).map((condition) =>
      JSON.stringify(condition),
    );
    if (!sameList(previous, next))
      differences.push({ node, field: 'scope', before: previous, after: next });
  }
  return differences;
}
