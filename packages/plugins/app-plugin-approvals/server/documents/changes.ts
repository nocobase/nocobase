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
