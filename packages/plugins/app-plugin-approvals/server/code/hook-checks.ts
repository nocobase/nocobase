import type { HookPosition } from './hook-source.js';
import { MAIN_CONNECTION } from '../../shared/definition/access.js';
import {
  hookRestriction,
  externalConnection,
  requireHookReceipts,
  hookDataReason,
} from './hook-data.js';
import type {
  ApprovalProblem,
  ApprovalProblemCode,
} from '../../shared/definition/problems.js';
import type { ApprovalModel } from '../../shared/definition/model.js';
import type { FieldPermissions } from '../../shared/definition/types.js';
import type { ApprovalCheckContext } from '../definitions/check.js';
import { flattenMessages } from '../compiler/compile.js';

import type { HookSource } from './hook-source.js';

export function parseNodeHookName(
  name: string,
): { key: string; moment: string } | undefined {
  const match = /^node\.([^.]+)\.([^.]+)$/.exec(name);
  return match ? { key: match[1], moment: match[2] } : undefined;
}

/** Checks literal host calls and returned field names where the moment is known. Dynamic calls are checked at runtime. */
export function inspectHookSource(
  sources: ReadonlyMap<string, HookSource>,
  model: ApprovalModel,
  permissions: FieldPermissions | undefined,
  locales: object,
  context: ApprovalCheckContext,
): ApprovalProblem[] {
  const problems: ApprovalProblem[] = [];
  const messages = flattenMessages(locales);
  const functions =
    context.functions && new Map(context.functions.map((fn) => [fn.name, fn]));
  let canEnqueue: boolean | undefined;
  let event: { moment: string };
  const add = (
    code: ApprovalProblemCode,
    node: HookPosition,
    message: string,
    level: ApprovalProblem['level'] = 'error',
  ) => {
    problems.push({ ...node, level, code, message, params: event });
  };

  for (const [name, entry] of sources) {
    const phase = parseNodeHookName(name);
    const column = phase?.key ?? 'start';
    const before = name === 'beforeStart' || phase?.moment === 'beforeAct';
    event = { moment: name };
    for (const { kind, value, node, enqueue } of entry.references) {
      if (enqueue) {
        canEnqueue ??=
          context.extensions?.some(
            (ext) =>
              typeof ext.runtime.hookAdapter?.().enqueueFunction ===
                'function' || ext.createTestOutbox,
          ) ?? false;
        if (!canEnqueue)
          add(
            'FEATURE_UNAVAILABLE',
            node,
            'Function delivery requires a registered adapter.',
          );
        if (before)
          add('HOOKS_TYPE', node, 'Only post hooks can enqueue functions.');
        if (!value) continue;
      }
      if (kind === 'setFields' && before) {
        const access = permissions?.fields[value];
        const columns = column === 'start' ? ['start', 'resubmit'] : [column];
        if (
          !Object.hasOwn(model.properties, value) ||
          columns.some(
            (key) => access?.[key] === 'edit' || access?.[key] === 'req',
          )
        )
          add(
            'HOOKS_SET_FORBIDDEN',
            node,
            `A hook cannot set "${value}" in "${column}".`,
          );
      }
      if (kind === 'functions' && functions) {
        const fn = functions.get(value);
        if (!fn)
          add(
            'HOOKS_UNKNOWN_FUNCTION',
            node,
            `Approval function "${value}" is not registered.`,
          );
        else {
          const mode = fn.delivery ?? 'sync';
          if (mode !== 'both' && mode !== (enqueue ? 'async' : 'sync'))
            add('HOOKS_TYPE', node, 'Invalid delivery mode for ' + value + '.');
          if (before && !fn.readOnly)
            add(
              'HOOKS_FUNCTION_NOT_READONLY',
              node,
              `Approval function "${value}" is not read-only.`,
            );
          if (fn.deprecated)
            add(
              'HOOKS_FUNCTION_DEPRECATED',
              node,
              `Approval function "${value}" is deprecated.`,
              'warning',
            );
        }
      }
      if (kind === 'messages' && !Object.hasOwn(messages, value))
        add(
          'HOOKS_LOCALE_MISSING',
          node,
          `The default locale has no message "${value}".`,
        );
    }
  }
  return problems;
}

/** A neutral JSON value for the empty-values check. It never calls application functions. */
export function exampleReturn(
  schema: Readonly<Record<string, unknown>> | undefined,
): unknown {
  if (!schema) return null;
  if (Object.hasOwn(schema, 'default')) return schema['default'];
  if (Object.hasOwn(schema, 'const')) return schema['const'];
  if (Array.isArray(schema['enum'])) return schema['enum'][0];
  switch (schema['type']) {
    case 'object':
      return Object.fromEntries(
        Object.entries(
          (schema['properties'] as Record<string, Record<string, unknown>>) ??
            {},
        ).map(([key, value]) => [key, exampleReturn(value)]),
      );
    case 'array':
      return [];
    case 'number':
    case 'integer':
      return 0;
    case 'boolean':
      return false;
    case 'string':
      return '';
    default:
      return null;
  }
}

/** Validate concrete targets once per package. A dynamic name is checked at the host boundary. */
export async function checkHookData(
  sources: ReadonlyMap<string, HookSource>,
  { hookDatabase, extensions }: ApprovalCheckContext,
): Promise<ApprovalProblem[]> {
  const reserved = new Set(
    extensions?.flatMap(({ runtime }) => [...runtime.reservedHookCollections]),
  );
  const connectionAdapter = extensions?.some(
    (ext) => ext.runtime.hookAdapter || ext.createTestOutbox,
  );
  const problems: ApprovalProblem[] = [];
  const checked = new Set<string>();
  const receipts = new Set<string>();
  for (const { calls } of sources.values())
    for (const { access, node } of calls) {
      const { connection, collection, operations, viaOutbox } = access;

      const report = (reason: string) =>
        problems.push({
          level: 'error',
          file: node.file,
          line: node.line,
          code: 'HOOKS_DATA_NOT_ALLOWED',
          message: connection + '.' + collection + ': ' + reason,
        });
      const reason = hookRestriction(collection, reserved);
      if (reason) {
        report(reason);
        continue;
      }
      if (connection !== MAIN_CONNECTION && !connectionAdapter) {
        problems.push({
          level: 'error',
          file: node.file,
          line: node.line,
          code: 'FEATURE_UNAVAILABLE',
          message: `The installed plugins do not provide the external connection "${connection}".`,
        });
        continue;
      }
      if (
        connection !== MAIN_CONNECTION &&
        !viaOutbox &&
        !operations.includes('read')
      ) {
        report('External writes must use the outbox.');
        continue;
      }
      if (!hookDatabase || connection === '*') continue;
      try {
        const db =
          connection === MAIN_CONNECTION
            ? hookDatabase.connection()
            : externalConnection(hookDatabase, connection);
        if (viaOutbox && !receipts.has(connection)) {
          receipts.add(connection);
          await requireHookReceipts(db);
        }
        const key = connection + '.' + collection;
        if (collection !== '*' && !checked.has(key)) {
          checked.add(key);
          if (!(await db.collections.get(collection)))
            report('The collection does not exist.');
        }
      } catch (error) {
        report(hookDataReason(error));
      }
    }
  return problems;
}
