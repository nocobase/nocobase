import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { DatabaseConnection } from '@nocobase/db';
import type { JsonObject } from '@nocobase/lifecycle';
import type { z } from 'zod';
import {
  ACTION_KEY_PATTERN,
  type ActionOption,
  type AvailableAction,
  type ExtensionInput,
} from '../../shared/actions.js';
import { COLLECTIONS } from '../../shared/names.js';
import { chunked } from '../batches.js';
import type { FlowModel } from '../compiler/index.js';
import { ApprovalFlowsError } from '../errors.js';
import { approvalActionsToken } from '../tokens.js';
import { ApprovalNoticeExtensions } from '../notifications/extensions.js';
import type { EngineActor } from './engine.js';
import { activeUserIds } from './people.js';
import type {
  NodeRunRow,
  EventRow,
  RunRow,
  RunStatus,
  TaskRow,
} from './rows.js';

type ActionTask = Pick<
  TaskRow,
  'nodeKey' | 'kind' | 'assigneeId' | 'status' | 'auto'
> & { readonly id: string };
export interface ApprovalActionContext {
  readonly actorId: string;
  readonly document: {
    readonly id: string;
    readonly runId: string;
    readonly applicantId: string;
    readonly status: RunStatus;
    readonly approvalKey: string;
  };
  readonly node: { readonly key: string; readonly type: 'approve' | 'handle' };
  readonly task?: ActionTask;
  readonly tasks: readonly ActionTask[];
  readonly participants: ReadonlySet<string>;
  readonly events: readonly {
    readonly id: string;
    readonly taskId: string | null;
    readonly actorId: string | null;
    readonly data: Readonly<Record<string, unknown>>;
  }[];
}
interface ActionEffect {
  /** Public timeline fields. The engine supplies key, actor, task and time. */
  readonly data: JsonObject;
  readonly notify?: {
    readonly event: string;
    readonly userIds: readonly string[];
    readonly comment?: string;
  };
}
export interface ApprovalAction<T> extends ActionOption {
  /** Share the switch of another registered action. */
  readonly switchKey?: string;
  readonly target: 'task' | 'document';
  readonly roles: readonly ('applicant' | 'assignee' | 'cc' | 'admin')[];
  readonly statuses: readonly RunStatus[];
  readonly schema: z.ZodType<T>;
  readonly bumpRevision: boolean;
  available?(
    context: ApprovalActionContext,
  ): boolean | NonNullable<AvailableAction['choices']>;
  execute(
    context: ApprovalActionContext,
    input: T,
  ): ActionEffect | Promise<ActionEffect>;
}
type Registered = ApprovalAction<unknown>;
export class ApprovalActions {
  readonly entries: Map<string, Registered> = new Map();
  constructor(
    readonly notices: ApprovalNoticeExtensions = new ApprovalNoticeExtensions(),
  ) {}
  options(): ActionOption[] {
    return [...this.entries.values()]
      .filter((a) => !a.switchKey)
      .map(({ key, label, nodes }) => ({ key, label, nodes }));
  }
}
export function registerApprovalAction<T>(
  app: AppPluginApplication,
  action: ApprovalAction<T>,
): () => void {
  const { entries } = app.container.resolve(approvalActionsToken);
  if (
    !new RegExp(ACTION_KEY_PATTERN).test(action.key) ||
    action.key.length > 128 ||
    entries.has(action.key)
  )
    throw new Error('Invalid or duplicate approval action: ' + action.key);
  if (action.switchKey) {
    const owner = entries.get(action.switchKey);
    if (
      !owner ||
      owner.switchKey ||
      action.nodes.some((type) => !owner.nodes.includes(type))
    )
      throw new Error(
        'Unknown or incompatible approval action switch: ' + action.switchKey,
      );
  }
  entries.set(action.key, action);
  return () => {
    if (entries.get(action.key) === action) entries.delete(action.key);
  };
}

export interface ActionMatch {
  readonly context: ApprovalActionContext;
  readonly view: AvailableAction;
}

/** Match only the locked run. A task target always belongs to this actor, including for administrators. */
export async function matchActions(
  registry: ApprovalActions | undefined,
  db: DatabaseConnection,
  run: RunRow,
  model: FlowModel,
  actor: EngineActor,
  tasks: readonly TaskRow[],
  input?: ExtensionInput,
): Promise<ActionMatch[]> {
  const node = run.currentNodeKey
    ? model.places.get(run.currentNodeKey)?.node
    : undefined;
  if (!registry?.entries.size || !run.latest || !node) return [];
  const candidates =
    node.type === 'plugin' && node.container
      ? (
          await db.repository<NodeRunRow>(COLLECTIONS.nodeRuns).findMany({
            filter: { runId: run.id, status: 'active' },
            sort: (s) => s.field('id').asc(),
          })
        ).flatMap((row) => {
          const place = model.places.get(row.nodeKey);
          return place?.container && place.parent?.node === node.key
            ? [place.node]
            : [];
        })
      : [node];
  const enabled = candidates.flatMap((step) => {
    if (
      (step.type !== 'approve' && step.type !== 'handle') ||
      !step.actions.extensions
    )
      return [];
    return [...registry.entries.values()]
      .filter(
        (a) =>
          (!input || input.key === a.key) &&
          a.nodes.includes(step.type) &&
          a.statuses.includes(run.status) &&
          registry.entries.has(a.switchKey ?? a.key) &&
          step.actions.extensions?.[a.switchKey ?? a.key] === true,
      )
      .map((action) => ({ action, node: { key: step.key, type: step.type } }));
  });
  if (!enabled.length) return [];
  const mine = tasks.filter((t) => t.assigneeId === actor.id);
  const allowed = enabled.filter(({ action: a }) =>
    a.roles.some((role) => {
      switch (role) {
        case 'admin':
          return actor.admin;
        case 'applicant':
          return actor.id === run.initiatorId;
        case 'cc':
          return mine.some((t) => t.kind === 'cc');
        case 'assignee':
          return mine.some((t) => t.kind !== 'cc');
      }
    }),
  );
  if (input && !allowed.length)
    throw new ApprovalFlowsError(
      'PERMISSION_DENIED',
      'You cannot perform this action.',
    );
  if (!allowed.length) return [];
  const participants = new Set<string>();
  for (const ids of chunked([
    ...new Set([
      run.initiatorId,
      ...tasks.flatMap((t) => (t.assigneeId ? [t.assigneeId] : [])),
    ]),
  ]))
    for (const id of await activeUserIds(ids, db)) participants.add(id);
  const rows = await db.repository<EventRow>(COLLECTIONS.events).findMany({
    filter: { runId: run.id, action: 'extension' },
    sort: (s) => s.field('id').asc(),
  });
  const base: Omit<ApprovalActionContext, 'node'> = {
    actorId: actor.id,
    document: {
      id: String(run.documentId),
      runId: String(run.id),
      applicantId: run.initiatorId,
      status: run.status,
      approvalKey: run.approvalKey,
    },
    participants,
    tasks: tasks.map(({ id, nodeKey, kind, status, auto, assigneeId }) => ({
      id: String(id),
      nodeKey,
      kind,
      status,
      auto,
      assigneeId,
    })),
    events: rows.map(({ id, actorId, taskId, data }) => ({
      id: String(id),
      actorId,
      taskId: taskId === null ? null : String(taskId),
      data: JSON.parse(data) as JsonObject,
    })),
  };
  const matches: ActionMatch[] = [];
  for (const { action, node } of allowed) {
    if (
      action.target !== 'task' &&
      matches.some((m) => m.view.key === action.key)
    )
      continue;
    const targets =
      action.target === 'task'
        ? base.tasks.filter(
            (t) =>
              t.nodeKey === node.key &&
              t.status === 'pending' &&
              t.assigneeId === actor.id,
          )
        : [undefined];
    for (const task of targets) {
      if (input && input.taskId !== task?.id) continue;
      const context = { ...base, node, ...(task ? { task } : {}) };
      const choices = action.available?.(context) ?? true;
      if (choices === false || (choices !== true && !choices.length)) continue;
      matches.push({
        context,
        view: {
          key: action.key,
          ...(task ? { taskId: task.id } : {}),
          ...(choices === true ? {} : { choices }),
        },
      });
    }
  }
  return matches;
}
