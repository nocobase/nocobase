import type { Query } from '@tanstack/react-query';
import type { ApprovalEventView } from '../../shared/views.js';

export interface FieldChange {
  readonly from: unknown;
  readonly to: unknown;
  readonly computed?: boolean;
}

export const asRecord = (
  value: unknown,
): Readonly<Record<string, unknown>> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Readonly<Record<string, unknown>>)
    : undefined;

export function eventChanges(
  event: ApprovalEventView,
): Readonly<Record<string, FieldChange>> {
  const changes = asRecord(event.data['changes']);
  return Object.fromEntries(
    Object.entries(changes ?? {}).flatMap(([field, value]) => {
      const change = asRecord(value);
      return change &&
        Object.hasOwn(change, 'from') &&
        Object.hasOwn(change, 'to')
        ? [
            [
              field,
              {
                from: change['from'],
                to: change['to'],
                computed: change['computed'] === true,
              },
            ],
          ]
        : [];
    }),
  );
}

/** Only filtered changes made by an approver in the returned round belong on the edit form. */
export function returnedChanges(
  events: readonly ApprovalEventView[],
  runId: string | undefined,
): ReadonlySet<string> {
  const fields = new Set<string>();
  for (const event of events) {
    if (event.runId !== runId || !event.taskId) continue;
    for (const [name, change] of Object.entries(eventChanges(event)))
      if (!change.computed) fields.add(name);
  }
  return fields;
}

const pollDelays = [
  2000, 4000, 8000, 16000, 30000, 30000, 30000, 30000,
] as const;

type EventQuery = Pick<Query<ApprovalEventView[]>, 'state'>;
type EventPollInterval = (
  query: EventQuery,
  pending?: (event: ApprovalEventView) => boolean,
) => number | false;

// TanStack counts updates over the query's lifetime. Each new set of pending hooks gets its own schedule.
export function createEventPollInterval(): EventPollInterval {
  let batch: { query: EventQuery; ids: Set<string>; start: number } | undefined;
  return (query, pending) => {
    const { data, dataUpdateCount, errorUpdateCount } = query.state;
    const ids = new Set<string>();
    if (pending && data) {
      for (const event of data) if (pending(event)) ids.add(event.id);
    }
    if (!ids.size) {
      batch = undefined;
      return false;
    }
    const updates = dataUpdateCount + errorUpdateCount;
    if (
      batch?.query === query &&
      batch.ids.size === ids.size &&
      [...batch.ids].every((id) => ids.has(id))
    )
      return pollDelays[updates - batch.start] ?? false;
    batch = { query, ids, start: updates };
    return pollDelays[0];
  };
}
