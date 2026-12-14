/**
 * What the page knows about configuration paths beyond what `GET /api/config` returns: the group each top-level
 * section is shown in, a translated title and description for common paths, and the values a known enumeration accepts.
 * Everything else is shown under its path, in the "Other" group, with a control chosen by its type, so a setting of a
 * new or third-party plugin is never left out.
 */
import type { ConfigItem } from './api.js';

export const CONFIG_GROUPS = [
  'general',
  'apiLogging',
  'authMessages',
  'cluster',
  'other',
  'bootstrap',
] as const;

export type ConfigGroup = (typeof CONFIG_GROUPS)[number];

const SECTION_GROUPS: Readonly<Record<string, ConfigGroup>> = {
  app: 'general',
  i18n: 'general',
  client: 'general',
  spa: 'general',
  api: 'apiLogging',
  logging: 'apiLogging',
  audit: 'apiLogging',
  auth: 'authMessages',
  session: 'authMessages',
  users: 'authMessages',
  mailers: 'authMessages',
  notification: 'authMessages',
  push: 'authMessages',
  mail: 'authMessages',
  concurrency: 'cluster',
  jobs: 'cluster',
  queue: 'cluster',
  messageBroker: 'cluster',
  caching: 'cluster',
  realtime: 'cluster',
  scheduler: 'cluster',
  server: 'bootstrap',
  database: 'bootstrap',
  secrets: 'bootstrap',
  // Read at startup; the server marks them so, except to a caller who may not change anything.
  config: 'bootstrap',
  snowflake: 'bootstrap',
};

/** The group of an item: a setting loaded at startup is always shown with the startup settings. */
export function groupOf(
  item: Pick<ConfigItem, 'path' | 'readonlyReason'>,
): ConfigGroup {
  if (item.readonlyReason === 'bootstrap') return 'bootstrap';
  return SECTION_GROUPS[item.path.split('.')[0] ?? ''] ?? 'other';
}

const LOCALES = [
  'en-US',
  'zh-CN',
  'zh-TW',
  'ja-JP',
  'es-ES',
  'pt-BR',
  'fr-FR',
  'de-DE',
  'vi-VN',
  'id-ID',
  'ko-KR',
  'ru-RU',
];

interface CatalogEntry {
  /** The key under `catalog.` in the locale resources, holding `title` and `description`. */
  readonly key: string;
  readonly options?: readonly string[];
}

/** Common paths, by their full path. */
export const CONFIG_CATALOG: Readonly<Record<string, CatalogEntry>> = {
  'app.publicOrigin': { key: 'publicOrigin' },
  'i18n.defaultLocale': { key: 'defaultLocale', options: LOCALES },
  'client.app.title': { key: 'appTitle' },
  'client.app.defaultColorScheme': {
    key: 'defaultColorScheme',
    options: ['light', 'dark', 'system'],
  },
  'client.app.defaultTheme': { key: 'defaultTheme' },
  'client.app.logo.light': { key: 'appLogoLight' },
  'client.app.logo.dark': { key: 'appLogoDark' },
  'client.app.logo.mark': { key: 'appLogoMark' },
  'client.app.logo.markDark': { key: 'appLogoMarkDark' },
  'client.app.favicon': { key: 'appFavicon' },
  'client.app.watermark': { key: 'appWatermark' },
  'client.systemSettings.entry': {
    key: 'systemSettingsEntry',
    options: ['sidebar', 'header', 'none'],
  },
  'client.personalSettings.openMode': {
    key: 'personalSettingsOpenMode',
    options: ['page', 'dialog'],
  },
  'client.layout.sidebarFooter.title': { key: 'sidebarFooterTitle' },
  'client.layout.sidebarFooter.subtitle': { key: 'sidebarFooterSubtitle' },
  'client.layout.sidebarFooter.href': { key: 'sidebarFooterHref' },
  'client.layout.settingsMenuStyle': {
    key: 'settingsMenuStyle',
    options: ['collapsible', 'grouped', 'submenu'],
  },
  'client.layout.sidebarVariant': {
    key: 'sidebarVariant',
    options: ['sidebar', 'floating', 'inset'],
  },
  'api.bodyLimit': { key: 'apiBodyLimit' },
  'api.timeout': { key: 'apiTimeout' },
  'api.rateLimit.max': { key: 'apiRateLimitMax' },
  'logging.level': {
    key: 'loggingLevel',
    options: ['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent'],
  },
  'logging.console.pretty': { key: 'loggingPretty' },
  'audit.enabled': { key: 'auditEnabled' },
  'auth.emailAndPassword.enabled': { key: 'emailAndPassword' },
  'auth.passwordReset.enabled': { key: 'passwordReset' },
  'concurrency.default': { key: 'concurrencyDefault' },
  'jobs.default': { key: 'jobsDefault' },
  'queue.default': { key: 'queueDefault' },
  'config.sync.pollIntervalMs': { key: 'configPollInterval' },
  'server.port': { key: 'serverPort' },
  'database.connections.main.dialect': { key: 'databaseDialect' },
};

/** Where `<section>.default` names one of the section's configurations. */
const NAMED_CONFIGURATIONS: Readonly<Record<string, string>> = {
  concurrency: 'backends',
  jobs: 'backends',
  queue: 'backends',
  messageBroker: 'backends',
  caching: 'providers',
  drive: 'disks',
  session: 'stores',
  mailers: '',
};

/**
 * The values a select offers for an item, or `undefined` for free input. `<section>.default` offers the
 * configurations the list shows under that section, such as `concurrency.backends.memory`. The current and pending
 * values are always offered, so a select never hides the value in use.
 */
export function optionsOf(
  item: ConfigItem,
  items: readonly ConfigItem[],
): readonly string[] | undefined {
  if (item.type !== 'string' || item.secret) return undefined;
  const declared =
    Array.isArray(item.enum) &&
    item.enum.length > 0 &&
    item.enum.every((entry): entry is string => typeof entry === 'string')
      ? item.enum
      : undefined;
  let options = declared ?? CONFIG_CATALOG[item.path]?.options;
  const [section, leaf, ...rest] = item.path.split('.');
  const container =
    section === undefined ? undefined : NAMED_CONFIGURATIONS[section];
  if (
    !options &&
    leaf === 'default' &&
    rest.length === 0 &&
    container !== undefined
  ) {
    const prefix = container ? `${section}.${container}.` : `${section}.`;
    const names = new Set<string>();
    for (const other of items) {
      if (!other.path.startsWith(prefix)) continue;
      const name = other.path.slice(prefix.length).split('.')[0];
      if (name && name !== 'default') names.add(name);
    }
    if (names.size) options = [...names];
  }
  if (!options) return undefined;
  const all = new Set(options);
  for (const value of [item.value, item.pendingValue, item.baseValue])
    if (typeof value === 'string' && value !== '' && value !== '[redacted]')
      all.add(value);
  return [...all];
}

export function catalogKey(path: string): string | undefined {
  return CONFIG_CATALOG[path]?.key;
}
