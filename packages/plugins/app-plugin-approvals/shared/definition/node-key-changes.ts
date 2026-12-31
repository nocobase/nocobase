import { canonical } from './canonical.js';
import { placedNodes } from './node-paths.js';
import {
  RESERVED_NODE_KEYS,
  type FlowNode,
  type Flow,
  type FieldPermissions,
} from './types.js';
/** A key-only edit in place is a rename. Use only unambiguous matches to carry field permissions across key changes. */
export function nodeKeyChanges(
  before: Flow | undefined,
  after: Flow,
): {
  renamed: Map<string, string>;
  ambiguous: boolean;
} {
  const old = [
    ...placedNodes(Array.isArray(before?.nodes) ? before.nodes : []),
  ];
  const next = [...placedNodes(after.nodes)];
  const oldKeys = new Set(old.map(({ node }) => node.key));
  const nextKeys = new Set(next.map(({ node }) => node.key));
  const shape = (node: FlowNode) =>
    JSON.stringify(
      canonical({ ...node, key: undefined, notifications: undefined }),
    );
  const removed = old.filter(({ node }) => !nextKeys.has(node.key));
  const added = next.filter(({ node }) => !oldKeys.has(node.key));
  const renamed = new Map<string, string>();
  if (!removed.length) return { renamed, ambiguous: false };
  if (nextKeys.size !== next.length) return { renamed, ambiguous: true };
  const candidates = added.map(({ node, pointer }) => ({
    node,
    pointer,
    shape: shape(node),
  }));
  const sources = removed.map(({ node, pointer }) => ({
    node,
    pointer,
    shape: shape(node),
  }));
  for (const source of sources) {
    const matches = candidates.filter(
      (candidate) => candidate.shape === source.shape,
    );
    const target = matches[0];
    if (
      matches.length === 1 &&
      target?.pointer === source.pointer &&
      sources.filter((other) => other.shape === source.shape).length === 1 &&
      !RESERVED_NODE_KEYS.some(
        (key) => key === target.node.key || key === source.node.key,
      )
    )
      renamed.set(source.node.key, target.node.key);
  }
  return {
    renamed,
    ambiguous: removed.length > renamed.size && added.length > renamed.size,
  };
}

/** Preserve hidden and missing cells on a key rename before the designer initializes genuinely new columns. */
export function renamePermissionColumns(
  permissions: FieldPermissions,
  renames: ReadonlyMap<string, string>,
): FieldPermissions {
  if (!renames.size) return permissions;
  const fields = Object.fromEntries(
    Object.entries(permissions.fields).map(([name, row]) => {
      const next = { ...row };
      for (const [key, newKey] of renames) {
        next[newKey] = row[key] ?? 'hide';
        delete next[key];
      }
      return [name, next];
    }),
  );
  return { ...permissions, fields };
}
