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

// The initial read counts as one update. Errors with cached pending events also consume the budget.
const pollDelays = [2000, 4000, 8000, 16000, 30000, 30000, 30000, 30000];

export function eventPollInterval(
  pending: boolean,
  updates: number,
): number | false {
  return pending ? (pollDelays[updates - 1] ?? false) : false;
}
