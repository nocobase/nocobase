import {
  defineAppConfig,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { AppI18nConfig } from '@nocobase/app-server/i18n';

const i18n: AppConfigFactory<AppI18nConfig> = defineAppConfig({
  defaults: { defaultLocale: 'en-US' },
  writable: ['defaultLocale'],
  apply: 'live',
  liveMode: 'subscribe',
  validate({ defaultLocale }, context) {
    try {
      if (
        typeof defaultLocale === 'string' &&
        Intl.getCanonicalLocales(defaultLocale).length === 1
      )
        return;
    } catch {
      // Invalid language tags throw a RangeError.
    }
    context.error(
      'defaultLocale',
      'Use a valid locale such as en-US or zh-CN.',
    );
  },
  fields: {
    defaultLocale: {
      description:
        'Locale used when the user has no saved language preference.',
      examples: ['en-US', 'zh-CN'],
    },
  },
  env: {
    APP_DEFAULT_LOCALE: envString('defaultLocale', {
      description: 'The language the application starts in, such as zh-CN.',
    }),
  },
});

export default i18n;
