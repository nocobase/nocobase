import type { LocaleLoaders } from '@nocobase/i18n';

// Other languages fall back to the application's default and then to English.
const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
};

export default locales;
