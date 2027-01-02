/**
 * The engine's rows (`docs/approval/spec/data-model.md` section 5) and the states they take (`engine.md` section 7).
 * Ids are bigint columns some dialects return as numbers and others as strings: the engine compares them as strings.
 */
import type { JsonObject } from '@nocobase/lifecycle';

import type { RevisionCause } from '../../shared/views.js';

export type RunStatus =
  'running' | 'approved' | 'rejected' | 'returned' | 'withdrawn' | 'terminated';

export interface RunRow {
  readonly id: string | number;
  readonly approvalKey: string;
  readonly versionId: string | number;
  readonly documentId: string | number;
  /** The document's lifecycle version when the run started. */
  readonly recordVersion: number;
  readonly seq: number;
  readonly latest: boolean;
  readonly initiatorId: string;
  readonly status: RunStatus;
  /** Why a `returned` run went back to its applicant; null before, and on runs returned before it was recorded. */
  readonly revisionCause: RevisionCause | null;
  /** The keys from the top of the flow down to the current node: `[branch, branchKey, node]` inside a branch. */
  readonly cursor: readonly string[];
  readonly currentNodeKey: string | null;
  /** Its document's number, kept here for lists and searches. */
  readonly documentNo?: string | null;
  readonly title: string;
  readonly localizedTitles?: Readonly<Record<string, string>> | null;
  readonly initialData: string;
  readonly params: JsonObject;
  readonly revision: number;
  readonly startedAt: Date | string;
  readonly endedAt: Date | string | null;
}

export type NodeType = string;
export type NodeRunStatus = 'active' | 'completed' | 'cancelled';

export interface NodeRunRow {
  readonly id: string | number;
  readonly runId: string | number;
  readonly nodeKey: string;
  readonly ext?:
    | (JsonObject & {
        containerRunId?: string;
        values?: JsonObject;
        /** The names in `values` that conditions read as numbers (`NodeResult.numbers`). */
        numbers?: string[];
        cause?: JsonObject;
        missingAtEntry?: boolean;
      })
    | null;
  readonly nodeType: NodeType;
  readonly attempt: number;
  readonly status: NodeRunStatus;
  /** Built-in result, selected branch or plugin outcome. */
  readonly outcome: string | null;
  readonly auto: string | null;
  readonly startedAt: Date | string;
  readonly endedAt: Date | string | null;
}

export type TaskKind = 'main' | 'addsign' | 'cc';
export type TaskStatus =
  | 'waiting'
  | 'pending'
  | 'unassigned'
  | 'approved'
  | 'rejected'
  | 'returned'
  | 'done'
  | 'transferred'
  | 'cancelled'
  | 'unread'
  | 'read'
  /** A status an extension's task action closes a task with (`TaskActionHandler.hookActions`). */
  | (string & {});
/** `applicant`, `empty`, or the key of an extension's automatic decision. */
export type AutoReason = 'applicant' | 'empty' | (string & {});

/** Tasks that still wait for someone. */
export const OPEN_TASK_STATUSES: readonly TaskStatus[] = [
  'waiting',
  'pending',
  'unassigned',
];

export interface TaskRow {
  readonly id: string | number;
  readonly runId: string | number;
  readonly nodeRunId: string | number;
  readonly approvalKey: string;
  readonly nodeKey: string;
  readonly kind: TaskKind;
  readonly assigneeId: string | null;
  readonly seat?: import('../spi.js').SeatMetadata | null;
  readonly workStartedAt?: Date | string | null;
  readonly status: TaskStatus;
  readonly auto: AutoReason | null;
  readonly seq: number | null;
  readonly parentTaskId: string | number | null;
  readonly completionMode: 'decision' | 'opinion' | null;
  readonly fromTaskId: string | number | null;
  readonly comment: string | null;
  readonly actedAt: Date | string | null;
  readonly createdAt: Date | string;
  readonly updatedAt: Date | string;
}

/** Participants can see these events and those made visible by an installed extension. */
export const PARTICIPANT_EVENTS = [
  'submit',
  'resubmit',
  'withdraw',
  'cancel',
  'approve',
  'reject',
  'done',
  'return',
  'auto_approve',
  'empty_to_admin',
  'transfer',
  'branch',
  'cc',
  'read',
  'unread',
  'extension',
  'comment',
  'terminate',
] as const;

export type EventAction =
  | (typeof PARTICIPANT_EVENTS)[number]
  | 'hook_write'
  | 'hook_outbox'
  | 'hook_outbox_retry'
  | (string & {});

export interface EventRow {
  readonly id: string | number;
  readonly runId: string | number;
  readonly nodeKey: string | null;
  readonly taskId: string | number | null;
  readonly actorId: string | null;
  readonly automated: boolean;
  readonly action: EventAction;
  readonly data: string;
  readonly at: Date | string;
}

export interface RequestRow {
  readonly id: string | number;
  readonly runId: string | number;
  readonly requestId: string;
  readonly operation: string;
  readonly response: JsonObject;
  readonly createdAt: Date | string;
}

/** The same id, whatever type the dialect returned it as. */
export function sameId(
  a: string | number | null | undefined,
  b: string | number | null | undefined,
): boolean {
  return (
    a !== null &&
    a !== undefined &&
    b !== null &&
    b !== undefined &&
    String(a) === String(b)
  );
}
