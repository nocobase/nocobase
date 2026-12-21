import {
  dataOperations,
  type HookAccess,
  type DataOperation,
} from '../../shared/definition/access.js';
export const operations: ReadonlyMap<string, DataOperation[]> = new Map<
  string,
  DataOperation[]
>([
  ['findOne', ['read']],
  ['findMany', ['read']],
  ['count', ['read']],
  ['exists', ['read']],
  ['createOne', ['create']],
  ['updateMany', ['update']],
  ['deleteMany', ['delete']],
  ['upsertOne', ['create', 'update']],
]);

export function mergeAccess(entries: readonly HookAccess[]): HookAccess[] {
  const grouped = new Map<string, HookAccess>();
  for (const entry of entries) {
    const key = JSON.stringify([
      entry.connection,
      entry.collection,
      !!entry.viaOutbox,
    ]);
    const prior = grouped.get(key);
    grouped.set(
      key,
      prior
        ? {
            ...entry,
            operations: dataOperations.filter(
              (op) =>
                prior.operations.includes(op) || entry.operations.includes(op),
            ),
          }
        : entry,
    );
  }
  return [...grouped.values()];
}
