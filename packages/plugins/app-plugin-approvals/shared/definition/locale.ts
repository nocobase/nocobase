/**
 * A locale file's texts by their dotted keys: `{ "node": { "mgr": "…" } }` and `{ "node.mgr": "…" }` both give
 * `node.mgr`, as the checks accept either (flow-json.md section 4, check 8); a flat key wins over a nested one.
 */
export function flattenMessages(messages: object): Record<string, string> {
  const flat: Record<string, string> = {};
  const nested: Record<string, string> = {};
  const walk = (value: unknown, prefix: string): void => {
    if (typeof value === 'string') nested[prefix] = value;
    else if (value && typeof value === 'object' && !Array.isArray(value))
      for (const [key, child] of Object.entries(value))
        walk(child, `${prefix}.${key}`);
  };
  for (const [key, value] of Object.entries(messages))
    if (typeof value === 'string') flat[key] = value;
    else walk(value, key);
  return { ...nested, ...flat };
}
