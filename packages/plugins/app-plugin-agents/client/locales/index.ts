import type { LocaleLoaders } from '@nocobase/i18n';

// One dynamic import per locale, so an application downloads only the language it is showing.
const locales: LocaleLoaders = {
  'en-US': () => import('./en-US.js'),
  'zh-CN': () => import('./zh-CN.js'),
  'zh-TW': () => import('./zh-TW.js'),
  'ja-JP': () => import('./ja-JP.js'),
  'es-ES': () => import('./es-ES.js'),
  'pt-BR': () => import('./pt-BR.js'),
  'fr-FR': () => import('./fr-FR.js'),
  'de-DE': () => import('./de-DE.js'),
  'vi-VN': () => import('./vi-VN.js'),
  'id-ID': () => import('./id-ID.js'),
  'ru-RU': () => import('./ru-RU.js'),
  'ko-KR': () => import('./ko-KR.js'),
};

/**
 * A host that preloads page dictionaries can register these shell strings at startup.
 * The default registration still provides complete dictionaries to existing hosts.
 */
export const startupLocales: LocaleLoaders = {
  ...locales,
  'en-US': () => import('./startup.en-US.js'),
  'zh-CN': () => import('./startup.zh-CN.js'),
};

export default locales;
