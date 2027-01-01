import { z } from 'zod';
import type { ApprovalPeopleDirectory } from './people.js';
import {
  isPeopleField,
  type EnvLists,
  type PeopleField,
  type UserScopeCondition,
} from '../../shared/user-scope.js';
import { placedNodes } from '../../shared/definition/node-paths.js';
import type { Flow } from '../../shared/definition/types.js';

export interface AssigneeResolver<T = unknown> {
  readonly key: string;
  readonly positions?: readonly Position[];
  readonly fields?: import('../../shared/schemas/flow.js').DefinitionFields;
  readonly unavailable?: (
    context: import('../definitions/check.js').ApprovalCheckContext,
  ) =>
    | Pick<
        import('../../shared/definition/problems.js').ApprovalProblem,
        'code' | 'message'
      >
    | undefined;
  readonly params: z.ZodType<T>;
  resolve(
    params: T,
    context: {
      people: ApprovalPeopleDirectory;
      /** Reuse this connection for any additional reads inside a transaction. */
      db?: import('@nocobase/db').DatabaseConnection;
      nodeKey: string;
      initiatorId: string;
    },
  ): Promise<readonly string[]>;
}

export function environmentLists(
  extensions: readonly import('../spi.js').ApprovalCheckExtension[] | undefined,
): EnvLists {
  const lists = extensions?.flatMap(({ runtime }) => runtime.envLists) ?? [];
  const seen = new Set<string>();
  for (const { owner, name } of lists) {
    const key = owner + '.' + name;
    if (
      !/^[a-z][a-zA-Z0-9_]*$/.test(name) ||
      isPeopleField(name) ||
      ['users', 'scope', 'constructor'].includes(name) ||
      seen.has(key)
    )
      throw new Error('Invalid approval environment list: ' + key);
    seen.add(key);
  }
  for (const { runtime } of extensions ?? [])
    for (const { type, envUsers } of runtime.nodeTypes.values())
      if (envUsers) lists.push({ owner: type, name: 'users', ...envUsers });
  return lists;
}

export const applicant: AssigneeResolver = {
  key: 'applicant',
  positions: ['assignee', 'cc'],
  params: z.undefined(),
  resolve: async (_, { initiatorId }) => [initiatorId],
};

type Position = 'cc' | 'assignee' | 'initiator';
export interface ApprovalSelection {
  condition: UserScopeCondition;
  path: string;
  position: Position;
  /** `start` or the key of the node. */
  key: string;
  /** The people of the step itself, which an environment can replace; absent for the lists of an extension. */
  field?: PeopleField;
}
export function* selections(
  flow: Flow,
  extensions?: readonly import('../spi.js').ApprovalCheckExtension[],
): Generator<ApprovalSelection> {
  for (const { runtime } of extensions ?? [])
    for (const collect of runtime.selectionCollectors) yield* collect(flow);
  for (const [i, condition] of (flow.start?.initiators ?? []).entries())
    yield {
      condition,
      path: '/start/initiators/' + i,
      position: 'initiator',
      key: 'start',
      field: 'initiators',
    };
  for (const { node, pointer } of placedNodes(flow.nodes)) {
    if (node.type === 'cc') {
      for (const [i, condition] of node.to.entries())
        yield {
          condition,
          path: pointer + '/to/' + i,
          position: 'cc',
          key: node.key,
          field: 'to',
        };
    } else if (node.type === 'approve' || node.type === 'handle')
      for (const [i, condition] of [node.assignee].flat().entries())
        yield {
          condition,
          path:
            pointer +
            '/assignee' +
            (Array.isArray(node.assignee) ? '/' + i : ''),
          position: 'assignee',
          key: node.key,
          field: 'assignee',
        };
  }
}

// Standalone file checks and isolated package tests have no users service.
export const offlineUserParams: z.ZodType<{ userIds: string[] }> =
  z.strictObject({
    userIds: z.array(z.string().min(1)).min(1).max(500),
  });
export const offlineRoleParams: z.ZodType<{
  scope: string;
  roles: string[];
  multiple?: boolean | undefined;
}> = z
  .strictObject({
    scope: z.string().min(1),
    roles: z.array(z.string().min(1)).min(1).max(100),
    multiple: z.boolean().optional(),
  })
  .refine((params) => params.multiple !== false || params.roles.length === 1, {
    path: ['roles'],
  });
