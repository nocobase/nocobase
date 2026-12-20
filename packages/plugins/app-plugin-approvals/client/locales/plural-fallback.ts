/**
 * English wording standing in for a language with a `many` plural form (Spanish, French, Portuguese): every
 * `_other` text is also its `_many` text, so the language's own plural rules find a form.
 */
export function withManyForms<T>(resource: T): T {
  if (typeof resource !== 'object' || resource === null) return resource;
  const copy: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(resource)) {
    copy[key] = withManyForms(value);
    if (key.endsWith('_other') && typeof value === 'string') {
      const many = `${key.slice(0, -'_other'.length)}_many`;
      if (!(many in resource)) copy[many] = value;
    }
  }
  return copy as T;
}
