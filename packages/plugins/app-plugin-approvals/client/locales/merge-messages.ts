/** Some of a resource's texts, at any depth: a language translates part of a section and keeps the rest of its base. */
export type PartialMessages<T> = {
  readonly [K in keyof T]?: T[K] extends string
    ? string
    : T[K] extends object
      ? PartialMessages<T[K]>
      : T[K];
};

/** The base texts with the translated ones put over them, section by section. */
export function mergeMessages<T>(base: T, translated: PartialMessages<T>): T {
  const merged: Record<string, unknown> = { ...(base as object) };
  for (const [key, value] of Object.entries(translated)) {
    const current = merged[key];
    merged[key] =
      value &&
      typeof value === 'object' &&
      current &&
      typeof current === 'object'
        ? mergeMessages(current, value)
        : value;
  }
  return merged as T;
}
