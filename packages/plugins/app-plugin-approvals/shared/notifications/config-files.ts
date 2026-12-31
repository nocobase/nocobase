import type { NoticeConfig, EventOverrides } from './templates.js';
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export const validNoticeEvents = (
  entries: unknown,
): entries is EventOverrides =>
  record(entries) &&
  Object.values(entries).every(
    (rule) =>
      rule === false ||
      (record(rule) &&
        Object.entries(rule).every(
          ([type, channel]) =>
            /^(?!channels$|title$|body$)[a-zA-Z][a-zA-Z0-9_.-]*$/.test(type) &&
            (typeof channel === 'boolean' ||
              (record(channel) &&
                Object.entries(channel).every(([part, value]) =>
                  part === 'enabled'
                    ? typeof value === 'boolean'
                    : (part === 'title' || part === 'body') &&
                      typeof value === 'string' &&
                      Boolean(value.trim()),
                ))),
        )),
  );

/** A candidate may contain invalid JSON or attribute types. Keep the original file intact for the code editor. */
export function readNoticeConfig(
  text: string | undefined,
): NoticeConfig | undefined {
  if (text === undefined) return {};
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (
    !record(value) ||
    Object.keys(value).some((key) => key !== '$schema' && key !== 'events') ||
    (value['events'] !== undefined && !validNoticeEvents(value['events']))
  )
    return undefined;
  return value;
}
