/** Where a test may stop a sync, to let something else happen between two steps. Nothing happens in an application. */
export type Checkpoint =
  | 'start:configRead'
  | 'confirm:configRead'
  | 'confirm:draftRead'
  | 'confirm:registered'
  | 'change:configRead'
  | 'change:draftInvalidated'
  | 'change:draftRead'
  | 'change:saved'
  | 'read:beforeSave'
  | 'read:saved'
  | 'write:beforeUser'
  | 'write:beforeCommit'
  | 'write:beforeDepartments'
  | 'write:departmentsSaved'
  | 'write:beforeFinish'
  | 'items:beforeVersion';

let handler: ((checkpoint: Checkpoint) => Promise<void> | void) | undefined;

export async function checkpoint(name: Checkpoint): Promise<void> {
  if (handler) await handler(name);
}

/** Only for tests. Returns a function that removes the handler. */
export function onCheckpoint(
  next: (checkpoint: Checkpoint) => Promise<void> | void,
): () => void {
  handler = next;
  return () => {
    if (handler === next) handler = undefined;
  };
}
