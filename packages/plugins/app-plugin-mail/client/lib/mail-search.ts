/** Whether a list item matches the search: every word typed appears in one of its texts, ignoring case. */
export function matchesMailSearch(
  query: string,
  ...texts: readonly (string | undefined)[]
): boolean {
  const words = query.trim().toLowerCase().split(/\s+/u).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = texts.filter(Boolean).join(' ').toLowerCase();
  return words.every((word) => haystack.includes(word));
}
