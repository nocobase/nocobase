/** How a run's reason, result summary and duration read on the page. */
import type { OccurrenceView } from '../../lib/api.js';
import { formatDuration } from '../../lib/format.js';

type Translate = (key: string, options?: Record<string, unknown>) => string;

/**
 * The reason in the reader's language with its code after it, or the reason as the server wrote it (already redacted
 * and shortened) when it is not a code the page knows.
 */
export function reasonText(
  t: Translate,
  reason: string | undefined,
): string | undefined {
  if (!reason) return undefined;
  const text = t(`reason.${reason}`, { defaultValue: '' });
  return text ? `${text} (${reason})` : reason;
}

/** A result summary as one line of JSON, for a table cell. */
export function summaryPreview(
  summary: Readonly<Record<string, unknown>> | undefined,
): string | undefined {
  if (!summary || Object.keys(summary).length === 0) return undefined;
  return JSON.stringify(summary);
}

/** A result summary as indented JSON, for the run drawer and its copy button. */
export function summaryJson(
  summary: Readonly<Record<string, unknown>> | undefined,
): string | undefined {
  if (!summary || Object.keys(summary).length === 0) return undefined;
  return JSON.stringify(summary, null, 2);
}

/** A run's duration: recorded, or counted up to now while it runs. */
export function durationOf(
  occurrence: OccurrenceView,
  now: number,
  locale: string,
): string | undefined {
  if (occurrence.durationMs !== undefined)
    return formatDuration(occurrence.durationMs, locale);
  if (occurrence.status === 'running')
    return formatDuration(now - Date.parse(occurrence.startedAt), locale);
  return undefined;
}
