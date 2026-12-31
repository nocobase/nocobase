import {
  isSequential,
  settlementMode,
} from '../../shared/definition/approval-mode.js';
import type { ApproveNode } from '../../shared/definition/types.js';
import type { JsonSchema } from '../../shared/schemas/types.js';
import { OPEN_TASK_STATUSES, type TaskRow } from './rows.js';

export type SeatState =
  'inactive' | 'open' | 'blocked' | 'positive' | 'negative' | 'neutral';
export interface Seat {
  readonly id: string;
  readonly userId: string | null;
  readonly order: number;
  readonly state: SeatState;
}
export type Verdict =
  | { readonly kind: 'continue'; readonly activate?: readonly string[] }
  | { readonly kind: 'pass' }
  | { readonly kind: 'fail'; readonly reason?: string };
export interface NodeCompletionPolicy<S = unknown> {
  readonly name: string;
  readonly settings: JsonSchema;
  evaluate(seats: readonly Seat[], settings: S): Verdict;
}

export function nodePolicy(
  node: Pick<ApproveNode, 'mode' | 'sequential'>,
  policies: readonly ReadonlyMap<string, NodeCompletionPolicy>[],
): { name: string; settings: Record<string, unknown> } {
  const name = settlementMode(node);
  const policy = policies.find((map) => map.has(name))?.get(name);
  const settings: Record<string, unknown> = {
    order: isSequential(node) ? 'sequential' : 'parallel',
  };
  for (const key of Object.keys(policy?.settings.properties ?? {}))
    if (Object.hasOwn(node, key)) settings[key] = Reflect.get(node, key);
  return { name, settings };
}

export function seatsOf(tasks: readonly TaskRow[]): Seat[] {
  const blocked = new Set(
    tasks
      .filter(
        (t) => t.parentTaskId != null && OPEN_TASK_STATUSES.includes(t.status),
      )
      .map((t) => String(t.parentTaskId)),
  );
  return tasks
    .filter(
      (t) =>
        t.kind !== 'cc' &&
        t.completionMode !== 'opinion' &&
        t.status !== 'transferred' &&
        t.status !== 'cancelled',
    )
    .map((t, i) => ({
      id: String(t.id),
      userId: t.assigneeId,
      order: t.seq ?? i + 1,
      state: blocked.has(String(t.id))
        ? 'blocked'
        : t.status === 'waiting'
          ? 'inactive'
          : t.status === 'approved' || t.status === 'done'
            ? 'positive'
            : t.status === 'rejected'
              ? 'negative'
              : OPEN_TASK_STATUSES.includes(t.status)
                ? 'open'
                : 'neutral',
    }));
}

function reduce(
  seats: readonly Seat[],
  every: boolean,
  sequential = false,
): Verdict {
  if (seats.some((s) => s.state === 'negative')) return { kind: 'fail' };
  const busy = seats.some((s) => s.state === 'blocked');
  if (
    !busy &&
    seats.some((s) => s.state === 'positive') &&
    (!every ||
      seats.every((s) => s.state === 'positive' || s.state === 'neutral'))
  )
    return { kind: 'pass' };
  const inactive = seats
    .filter((s) => s.state === 'inactive')
    .sort((a, b) => a.order - b.order);
  const activate = sequential
    ? busy || seats.some((s) => s.state === 'open')
      ? []
      : inactive.slice(0, 1)
    : inactive;
  return { kind: 'continue', activate: activate.map((s) => s.id) };
}
const all: NodeCompletionPolicy<{ order?: string }> = {
  name: 'all',
  settings: {
    type: 'object',
    properties: { order: { enum: ['sequential', 'parallel'] } },
  },
  evaluate: (seats, settings) =>
    reduce(seats, true, settings.order === 'sequential'),
};
const any: NodeCompletionPolicy = {
  name: 'any',
  settings: { type: 'object' },
  evaluate: (seats) => reduce(seats, false),
};
export const corePolicies: readonly NodeCompletionPolicy[] = [any, all];
