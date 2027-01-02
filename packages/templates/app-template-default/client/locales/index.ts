import type { LocaleLoaders } from '@nocobase/i18n';

// One dynamic import per locale, so the browser downloads only the language it is showing.
const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
  'ja-JP': () => import('./ja-JP.js'),
  'ru-RU': () => import('./ru-RU.js'),
};

export default locales;
