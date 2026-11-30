/**
 * The 1-based line of SKILL.md a front matter problem is about: the field's own line, or the line that closes the
 * front matter when the field is missing (where it should be added).
 */
export function problemLine(content: string, field: string): number {
  const lines = content.split('\n');
  if (lines[0]?.trim() !== '---') return 1;
  const end = lines.findIndex(
    (line, index) => index > 0 && line.trim() === '---',
  );
  const last = end === -1 ? lines.length - 1 : end;
  const key = field.split('.')[0] ?? field;
  const found = lines.findIndex(
    (line, index) =>
      index > 0 && index < last && line.trimStart().startsWith(`${key}:`),
  );
  return (found === -1 ? last : found) + 1;
}
