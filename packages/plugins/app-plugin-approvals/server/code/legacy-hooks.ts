import { visitSource } from './syntax.js';

import {
  dataOperations,
  MAIN_CONNECTION,
} from '../../shared/definition/access.js';
import { mergeAccess, operations } from './hook-access.js';
import type { HookSource } from './hook-source.js';

/** Historical files have no checked analysis. Report unresolved database handles conservatively.
 * This projection is only for display, never for authorizing a version. */
export function legacySources(
  files: ReadonlyMap<string, string>,
  events: ReadonlyMap<string, string>,
): Map<string, HookSource> {
  const sources = new Map<string, HookSource>();
  for (const [moment, file] of events) {
    const calls: HookSource['calls'] = [];
    const functions = new Set<string>();
    let setsRefKey = false;

    visitSource(files.get(file)!, (node, parent) => {
      if (
        node.type === 'CallExpression' &&
        node.callee.type === 'MemberExpression' &&
        node.callee.property.type === 'Identifier'
      ) {
        const method = node.callee.property.name;
        const first = node.arguments[0];
        if (method === 'fn' && first?.type === 'StringLiteral')
          functions.add(first.value);
        if (method === 'setRefKey') setsRefKey = true;
        if (method === 'repository' || method === 'outbox') {
          const owner = node.callee.object;
          const connection =
            owner.type === 'CallExpression'
              ? owner.arguments[0]?.type === 'StringLiteral'
                ? owner.arguments[0].value
                : '*'
              : MAIN_CONNECTION;
          const collection =
            first?.type === 'StringLiteral' ? first.value : '*';
          const operation =
            parent?.type === 'MemberExpression' &&
            parent.property.type === 'Identifier'
              ? operations.get(parent.property.name)
              : undefined;
          const loc = node.loc!.start;
          calls.push({
            node: { file, line: loc.line, column: loc.column + 1 },
            access: {
              collection,
              connection,
              operations: operation ?? dataOperations,
              ...(!operation || collection === '*' || connection === '*'
                ? { dynamic: true }
                : {}),
              ...(method === 'outbox' ? { viaOutbox: true } : {}),
            },
          });
        }
      }
    });
    const dataAccess = mergeAccess(calls.map((item) => item.access));
    sources.set(moment, {
      file,
      line: 1,
      calls,
      references: [],
      writeBacks: [],
      effects: {
        dataAccess,
        reads: dataAccess
          .filter((item) => item.operations.includes('read'))
          .map((item) => item.collection),
        writes: dataAccess
          .filter((item) => item.operations.some((op) => op !== 'read'))
          .map((item) => item.collection),
        functions: [...functions],
        setFields: [],
        setsRefKey,
      },
    });
  }
  return sources;
}
