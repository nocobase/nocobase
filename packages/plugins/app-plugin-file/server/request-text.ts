import type { DriveText } from '@nocobase/app-server/drive';
import {
  getRequestLocale,
  TRANSLATOR_CONTEXT_KEY,
  type Translator,
} from '@nocobase/i18n/server';
import type { Context } from 'hono';

type TextParams = Readonly<Record<string, string | number>>;

/** Turns a text of a driver or of this plugin's server locales into the language of one request. */
export interface RequestText {
  readonly locale?: string;
  (text: DriveText, params?: TextParams): string;
}

/** The texts in English, for a caller without a request. */
export const englishText: RequestText = (text, params) =>
  typeof text === 'string'
    ? text
    : text.defaultValue.replace(/\{\{(\w+)\}\}/gu, (match, name: string) =>
        String(params?.[name] ?? match),
      );

/** The texts of a request: translated when the application resolved its language, else in English. */
export function requestText(context: Context): RequestText {
  const translator = context.get(TRANSLATOR_CONTEXT_KEY) as
    Translator | undefined;
  if (!translator) return englishText;
  return Object.assign(
    (text: DriveText, params?: TextParams): string =>
      typeof text === 'string'
        ? text
        : translator(text.key, {
            // A hint names the disk with `{{name}}`, which only the form knows; the placeholder stays.
            name: '{{name}}',
            ...params,
            ns: text.ns,
            defaultValue: text.defaultValue,
          }),
    { locale: getRequestLocale(context) },
  );
}
