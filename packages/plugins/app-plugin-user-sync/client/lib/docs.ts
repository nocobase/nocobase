/** The languages the documentation is translated into; every other one reads English. */
const TRANSLATED = ['zh-CN', 'ja-JP', 'de-DE', 'fr-FR', 'id-ID', 'vi-VN'];

/** The Plugins page of the documentation. */
export function pluginDocsUrl(locale: string): string {
  const path = TRANSLATED.includes(locale) ? `${locale}/` : '';
  return `https://docs.nocobase.com/${path}manual/foundation/plugins/`;
}
