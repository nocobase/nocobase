import { parseDateOnly } from '#lib/date-only';

/** A due date in the reader's language, from its 'yyyy-MM-dd' value; local midnight, so no time zone moves it. */
export function formatDueDate(value: string, locale: string): string {
  const date = parseDateOnly(value);
  return date
    ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date)
    : value;
}
