/**
 * Text that is translated where it is shown: an i18n key in a namespace (a package name, or the application's). The
 * agents plugin shows text the application contributes (a subject's name, a scope's title, a business action's label)
 * without knowing its wording; the contributor names its own key and namespace. An empty `ns` marks plain text that
 * needs no translation, shown as `key`: what the business-action catalog sends for a title a plugin registered as a
 * string.
 */
export interface I18nText {
  readonly key: string;
  readonly ns: string;
  /**
   * Text written per locale (`{ en-US: …, zh-CN: … }`), as the configuration gives an agent's name: shown for the
   * reader's locale, else `en-US`, else `key`. With `values`, `ns` is empty and `key` is the fallback text.
   */
  readonly values?: Readonly<Record<string, string>>;
}
