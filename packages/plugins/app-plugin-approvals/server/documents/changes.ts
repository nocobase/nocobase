import { isDeepStrictEqual } from 'node:util';
import type { JsonObject } from '@nocobase/lifecycle';

/** D22: compare whole top-level fields, including structured values. */
export function fieldChanges(
  before: JsonObject,
  edited: JsonObject,
  after: JsonObject = edited,
): JsonObject {
  return Object.fromEntries(
    Object.entries(after).flatMap(([field, to]) => {
      const from = Object.hasOwn(before, field) ? before[field] : null;
      if (Object.hasOwn(before, field) && isDeepStrictEqual(from, to))
        return [];
      return [
        [
          field,
          {
            from,
            to,
            ...(!isDeepStrictEqual(edited[field], to)
              ? { computed: true }
              : {}),
          },
        ],
      ];
    }),
  );
}

/** Keep each event's delta intact while composing the net change for later hooks. */
export function mergeFieldChanges(
  earlier: JsonObject | undefined,
  later: JsonObject,
): JsonObject {
  if (!earlier) return later;
  const merged = { ...earlier, ...later };
  for (const field of Object.keys(later)) {
    if (!Object.hasOwn(earlier, field)) continue;
    const { from } = earlier[field] as JsonObject;
    const { to } = later[field] as JsonObject;
    if (isDeepStrictEqual(from, to)) delete merged[field];
    else merged[field] = { from, to };
  }
  return merged;
}
