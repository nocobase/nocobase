/** One CSV cell. A leading `=`, `+`, `-` or `@` is quoted so a spreadsheet does not run it as a formula. */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/u.test(value) ? `'${value}` : value;
  return /[",\n\r]/u.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(
  header: readonly string[],
  rows: readonly (readonly string[])[],
): string {
  // The byte order mark lets spreadsheet programs read the file as UTF-8.
  return `\uFEFF${[header, ...rows]
    .map((row) => row.map(cell).join(','))
    .join('\r\n')}\r\n`;
}
