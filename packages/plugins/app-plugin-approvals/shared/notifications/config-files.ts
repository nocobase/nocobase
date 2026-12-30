import {
  DEFAULT_TEMPLATE_CHANNEL,
  EVENT_ENABLED_KEY,
  type NoticeConfig,
  type EventOverrides,
} from './templates.js';
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const CHANNEL_NAME = /^(?!channels$|title$|body$)[a-zA-Z][a-zA-Z0-9_.-]*$/;

export const validNoticeEvents = (
  entries: unknown,
): entries is EventOverrides =>
  record(entries) &&
  Object.values(entries).every(
    (rule) =>
      rule === false ||
      (record(rule) &&
        Object.entries(rule).every(([type, channel]) => {
          if (!CHANNEL_NAME.test(type)) return false;
          if (type === EVENT_ENABLED_KEY) return channel === false;
          if (type === DEFAULT_TEMPLATE_CHANNEL) {
            return (
              record(channel) &&
              Object.entries(channel).every(
                ([part, value]) =>
                  (part === 'title' || part === 'body') &&
                  typeof value === 'string' &&
                  Boolean(value.trim()),
              )
            );
          }
          return (
            typeof channel === 'boolean' ||
            (record(channel) &&
              Object.entries(channel).every(([part, value]) =>
                part === 'enabled'
                  ? typeof value === 'boolean'
                  : (part === 'title' || part === 'body') &&
                    typeof value === 'string' &&
                    Boolean(value.trim()),
              ))
          );
        })),
  );

const validChannelList = (channels: unknown): channels is string[] =>
  Array.isArray(channels) &&
  channels.length > 0 &&
  channels.every(
    (type): type is string =>
      typeof type === 'string' &&
      type !== DEFAULT_TEMPLATE_CHANNEL &&
      type !== EVENT_ENABLED_KEY &&
      CHANNEL_NAME.test(type),
  ) &&
  new Set(channels).size === channels.length;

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
    Object.keys(value).some(
      (key) =>
        key !== '$schema' &&
        key !== 'enabled' &&
        key !== 'channels' &&
        key !== 'events',
    ) ||
    (value['enabled'] !== undefined && typeof value['enabled'] !== 'boolean') ||
    (value['channels'] !== undefined && !validChannelList(value['channels'])) ||
    (value['events'] !== undefined && !validNoticeEvents(value['events']))
  )
    return undefined;
  return value;
}
