import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

import {
  isAlias,
  isMap,
  isNode,
  isScalar,
  isSeq,
  parseDocument,
  type YAMLMap,
  type Document,
  type Node,
} from 'yaml';

import { ConfigError } from './errors.js';
import type { ConfigChange } from './types.js';

export type ConfigEditErrorReason =
  | 'invalid-yaml'
  | 'not-a-mapping'
  | 'invalid-path'
  | 'not-a-map'
  | 'not-a-leaf';

export class ConfigEditError extends ConfigError {
  override readonly name: string = 'ConfigEditError';

  constructor(
    readonly reason: ConfigEditErrorReason,
    message: string,
    readonly path?: string,
  ) {
    super(message);
  }
}

export function isConfigPath(path: string): boolean {
  const segments = path.split('.');
  return (
    segments.length <= 16 &&
    segments.every(
      (segment) =>
        /^[A-Za-z0-9_-]+$/u.test(segment) &&
        !['__proto__', 'prototype', 'constructor'].includes(segment),
    )
  );
}

export function configTextRevision(text: string): string {
  return createHash('sha256').update(text).digest('hex').slice(0, 16);
}

export interface ConfigEditResult {
  readonly text: string;
  readonly revision: string;
  readonly changed: readonly string[];
  readonly created: readonly string[];
  readonly unchanged: readonly string[];
  readonly missing: readonly string[];
}

/** Apply a batch to a private YAML document. Report each requested path once, relative to the original text. */
export function applyConfigChanges(
  text: string,
  changes: readonly ConfigChange[],
  { entry = false }: { readonly entry?: boolean } = {},
): ConfigEditResult {
  const document: Document = parseDocument(text);
  if (document.errors.length > 0) throw invalidYaml();

  if (
    document.contents === null ||
    (isScalar(document.contents) &&
      document.contents.value === null &&
      document.contents.source === '')
  ) {
    const empty = document.contents;
    document.contents = document.createNode({});
    if (empty?.comment) document.contents.comment = empty.comment;
  }
  if (!isMap(document.contents)) {
    throw new ConfigEditError(
      'not-a-mapping',
      'The YAML root must be a mapping.',
    );
  }
  const root = document.contents;
  const original = documentValue(document);
  const requested = new Map<string, ConfigChange['op']>();

  for (const change of changes) {
    if (!isConfigPath(change.path)) {
      throw new ConfigEditError(
        'invalid-path',
        'Invalid configuration path.',
        change.path,
      );
    }
    requested.set(change.path, change.op);
    const parts = change.path.split('.');
    const key = parts.pop()!;
    let parent: YAMLMap | undefined = root;
    for (const [index, part] of parts.entries()) {
      const node: unknown = parent.get(part, true);
      if (isMap(node)) {
        parent = node;
      } else if (
        !parent.has(part) ||
        (change.op === 'set' && isScalar(node) && node.value === null)
      ) {
        if (change.op === 'unset') {
          parent = undefined;
          break;
        }
        const child = document.createNode({});
        if (isScalar(node)) {
          // Keep the original value comments above the new children.
          child.commentBefore =
            [node.commentBefore, node.comment].filter(Boolean).join('\n') ||
            undefined;
          child.spaceBefore = node.spaceBefore;
          child.anchor = node.anchor;
        }
        parent.set(part, child);
        parent = child;
      } else {
        throw new ConfigEditError(
          'not-a-map',
          `${parts.slice(0, index + 1).join('.')} is ${isSeq(node) ? 'a list' : 'a value'}, so the path ${change.path} cannot pass through it. Edit it in the file.`,
          change.path,
        );
      }
    }
    if (!parent) continue;

    const current: unknown = parent.get(key, true);
    const currentValue = isNode(current)
      ? nodeValue(current, document)
      : current;
    if (change.op === 'unset') {
      if (!entry && currentValue instanceof Map) {
        throw new ConfigEditError(
          'not-a-leaf',
          `${change.path} is a mapping. Use --entry to remove it.`,
          change.path,
        );
      }
      parent.delete(key);
      continue;
    }

    const replacement = document.createNode(change.value);
    if (isDeepStrictEqual(currentValue, nodeValue(replacement, document)))
      continue;
    if (isScalar(current) && isScalar(replacement)) {
      // Reuse the node for its inline comment, anchor and scalar style. A tag or format can change how a new value parses.
      if (!Object.is(current.value, replacement.value)) {
        current.tag = replacement.tag;
        current.format = undefined;
        current.value = replacement.value;
      }
    } else {
      if (isNode(current)) {
        replacement.commentBefore = current.commentBefore;
        replacement.comment = current.comment;
        replacement.spaceBefore = current.spaceBefore;
        if (!isAlias(current) && !isAlias(replacement))
          replacement.anchor = current.anchor;
      }
      parent.set(key, replacement);
    }
  }

  const final = documentValue(document);
  const changed: string[] = [];
  const created: string[] = [];
  const unchanged: string[] = [];
  const missing: string[] = [];
  for (const [path, op] of requested) {
    const before = valueAt(original, path);
    const after = valueAt(final, path);
    if (before === undefined && after === undefined && op === 'unset') {
      missing.push(path);
    } else if (isDeepStrictEqual(before, after)) {
      unchanged.push(path);
    } else {
      changed.push(path);
      if (before === undefined && after !== undefined) created.push(path);
    }
  }

  const updated = changed.length === 0 ? text : document.toString();
  return {
    text: updated,
    revision: configTextRevision(updated),
    changed,
    created,
    unchanged,
    missing,
  };
}

function valueAt(root: unknown, path: string): unknown {
  let value = root;
  for (const part of path.split('.')) {
    if (!(value instanceof Map)) return undefined;
    value = (value as ReadonlyMap<unknown, unknown>).get(part);
  }
  return value;
}

function documentValue(document: Document): unknown {
  try {
    return document.toJS({ mapAsMap: true }) as unknown;
  } catch {
    throw invalidYaml();
  }
}

function nodeValue(node: Node, document: Document): unknown {
  try {
    return node.toJS(document, { mapAsMap: true }) as unknown;
  } catch {
    throw invalidYaml();
  }
}

function invalidYaml(): ConfigEditError {
  // Parser diagnostics can include source lines containing secrets.
  return new ConfigEditError(
    'invalid-yaml',
    'The configuration file is not valid YAML.',
  );
}
