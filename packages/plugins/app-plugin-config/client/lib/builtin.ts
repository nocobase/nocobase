/**
 * What this plugin registers itself (`builtin`): the page's categories, the category, title and description of the
 * open-source sections, translated titles for common settings, titles for the variants of the built-in named entry
 * groups, and the `client` section's own panel. A plugin or the application overrides any of it through
 * `configFormRegistryToken`; a section nobody registers is still listed, under Extensions, by its key.
 */
import type {
  ConfigCategoryRegistration,
  ConfigFieldRegistration,
  ConfigFormComponentLoader,
  ConfigFormRegistry,
  ConfigFormText,
  ConfigSectionComponentProps,
  ConfigSectionRegistration,
  ConfigVariantRegistration,
} from '@nocobase/app-client/config';

import { CONFIG_NAMESPACE } from './namespace.js';

const text = (key: string): ConfigFormText => ({ ns: CONFIG_NAMESPACE, key });

export const EXTENSIONS_CATEGORY = 'extensions';
export const BOOTSTRAP_CATEGORY = 'bootstrap';

const CATEGORIES: readonly ConfigCategoryRegistration[] = [
  { id: 'app', title: text('categories.app'), order: 10 },
  { id: 'business', title: text('categories.business'), order: 20 },
  { id: 'security', title: text('categories.security'), order: 30 },
  { id: 'runtime', title: text('categories.runtime'), order: 40 },
  { id: EXTENSIONS_CATEGORY, title: text('categories.extensions'), order: 50 },
  {
    id: BOOTSTRAP_CATEGORY,
    title: text('categories.bootstrap'),
    order: 60,
    collapsible: true,
  },
];

/** Sections by category, in their order in the list. */
const SECTIONS: Readonly<Record<string, readonly string[]>> = {
  app: ['client', 'app', 'i18n', 'spa'],
  business: ['mail', 'drive', 'mailers', 'notification', 'agents', 'push'],
  security: ['auth', 'session', 'users', 'authorization', 'sso', 'platform'],
  runtime: [
    'api',
    'logging',
    'audit',
    'jobs',
    'caching',
    'concurrency',
    'queue',
    'messageBroker',
    'scheduler',
    'realtime',
    'backup',
  ],
  bootstrap: ['database', 'server', 'secrets', 'config', 'snowflake'],
};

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

const field = (
  key: string,
  options?: readonly string[],
): ConfigFieldRegistration => ({
  title: text(`catalog.${key}.title`),
  description: text(`catalog.${key}.description`),
  ...(options ? { options } : {}),
});

/** The title of a named entry group, registered at the group's path within its section. */
const group = (key: string): ConfigFieldRegistration => ({
  title: text(`entryGroups.${key}`),
});

/** Titles of common settings and of named entry groups, by section and the path within it. */
const FIELDS: Readonly<
  Record<string, Readonly<Record<string, ConfigFieldRegistration>>>
> = {
  app: { publicOrigin: field('publicOrigin') },
  i18n: { defaultLocale: field('defaultLocale', LOCALES) },
  client: {
    'app.title': field('appTitle'),
    'app.defaultColorScheme': field('defaultColorScheme'),
    'app.defaultTheme': field('defaultTheme'),
    'app.logo.light': field('appLogoLight'),
    'app.logo.dark': field('appLogoDark'),
    'app.logo.mark': field('appLogoMark'),
    'app.logo.markDark': field('appLogoMarkDark'),
    'app.favicon': field('appFavicon'),
    'app.watermark': field('appWatermark'),
    'systemSettings.entry': field('systemSettingsEntry'),
    'personalSettings.openMode': field('personalSettingsOpenMode'),
    'layout.sidebarFooter.title': field('sidebarFooterTitle'),
    'layout.sidebarFooter.subtitle': field('sidebarFooterSubtitle'),
    'layout.sidebarFooter.href': field('sidebarFooterHref'),
    'layout.settingsMenuStyle': field('settingsMenuStyle'),
    'layout.sidebarVariant': field('sidebarVariant'),
  },
  api: {
    bodyLimit: field('apiBodyLimit'),
    timeout: field('apiTimeout'),
    'rateLimit.max': field('apiRateLimitMax'),
  },
  logging: {
    level: field('loggingLevel', [
      'trace',
      'debug',
      'info',
      'warn',
      'error',
      'fatal',
      'silent',
    ]),
    'console.pretty': field('loggingPretty'),
  },
  audit: { enabled: field('auditEnabled') },
  auth: {
    'emailAndPassword.enabled': field('emailAndPassword'),
    'passwordReset.enabled': field('passwordReset'),
  },
  mail: { providers: group('mailProviders') },
  mailers: { default: field('mailersDefault') },
  notification: { channels: group('notificationChannels') },
  drive: { default: field('driveDefault'), disks: group('driveDisks') },
  session: { stores: group('sessionStores') },
  concurrency: {
    default: field('concurrencyDefault'),
    backends: group('concurrencyBackends'),
  },
  jobs: { default: field('jobsDefault'), backends: group('jobsBackends') },
  queue: { default: field('queueDefault'), backends: group('queueBackends') },
  messageBroker: { backends: group('messageBrokerBackends') },
  caching: { providers: group('cachingProviders') },
  config: { 'sync.pollIntervalMs': field('configPollInterval') },
  server: { port: field('serverPort') },
  database: {
    'connections.main.dialect': field('databaseDialect'),
    connections: group('databaseConnections'),
  },
};

/** Sections with a panel of their own, loaded only when the section is opened. */
const PANELS: Readonly<
  Record<string, ConfigFormComponentLoader<ConfigSectionComponentProps>>
> = {
  client: () => import('../pages/config/client-section.js'),
};

/** Product names stay as they are; a generic kind is translated. */
const VARIANTS: Readonly<
  Record<string, Readonly<Record<string, ConfigFormText>>>
> = {
  'mail.providers': {
    gmail: 'Gmail',
    microsoft: 'Microsoft 365',
    'imap-smtp': 'IMAP / SMTP',
  },
  mailers: { smtp: 'SMTP', resend: 'Resend' },
  'notification.channels': {
    email: text('variants.email'),
    smtp: 'SMTP',
    resend: 'Resend',
    sms: text('variants.sms'),
    'feishu-webhook': 'Feishu webhook',
    'dingtalk-webhook': 'DingTalk webhook',
    'wecom-webhook': 'WeCom webhook',
  },
  'drive.disks': {
    fs: text('variants.fs'),
    s3: 'S3',
    oss: 'Alibaba Cloud OSS',
  },
};

/** Registers the built-in categories, sections and variant titles; returns a function that removes them all. */
export function registerBuiltinForms(registry: ConfigFormRegistry): () => void {
  const removals: (() => void)[] = [];
  for (const category of CATEGORIES)
    removals.push(
      registry.categories.register({ ...category, source: 'builtin' }),
    );
  for (const [category, sections] of Object.entries(SECTIONS))
    sections.forEach((section, index) => {
      const registration: ConfigSectionRegistration = {
        section,
        category,
        order: (index + 1) * 10,
        title: text(`sections.${section}.title`),
        description: text(`sections.${section}.description`),
        ...(FIELDS[section] ? { fields: FIELDS[section] } : {}),
        ...(PANELS[section] ? { lazy: PANELS[section] } : {}),
        source: 'builtin',
      };
      removals.push(registry.sections.register(registration));
    });
  for (const [path, variants] of Object.entries(VARIANTS))
    for (const [variant, title] of Object.entries(variants)) {
      const registration: ConfigVariantRegistration = {
        path,
        variant,
        title,
        source: 'builtin',
      };
      removals.push(registry.variants.register(registration));
    }
  return () => removals.forEach((remove) => remove());
}
