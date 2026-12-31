const placeholder = /\{\{\s*([\w.-]+)\s*\}\}|\{\{|\}\}/gu;
export function findUnknownPlaceholders(
  source: string,
  allowed: readonly string[],
): string[] {
  const invalid = new Set<string>();
  for (const [token, name] of source.matchAll(placeholder))
    if (!name || !allowed.includes(name)) invalid.add(name ?? token);
  return [...invalid];
}
/** Whether `source` uses the variable `name`, with or without spaces inside its braces. */
export function hasPlaceholder(source: string, name: string): boolean {
  for (const match of source.matchAll(placeholder))
    if (match[1] === name) return true;
  return false;
}
export function renderTemplateText(
  source: string,
  values: Readonly<Record<string, unknown>>,
  options?: { targetUrl?: string },
): string {
  const data = {
    ...values,
    ...(options?.targetUrl ? { targetUrl: options.targetUrl } : {}),
  };
  if (!data.targetUrl)
    source = source.replace(
      /(?:\r?\n)*^[ \t]*\{\{\s*targetUrl\s*\}\}[ \t]*$/gmu,
      '',
    );
  return source.replace(placeholder, (_, key: string) => {
    if (!key) return '';
    let value: unknown = values;
    if (Object.hasOwn(data, key)) value = Reflect.get(data, key);
    else
      for (const part of key.split('.'))
        value =
          value && typeof value === 'object' && Object.hasOwn(value, part)
            ? Reflect.get(value, part)
            : undefined;
    return typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      typeof value === 'bigint'
      ? String(value)
      : '';
  });
}
