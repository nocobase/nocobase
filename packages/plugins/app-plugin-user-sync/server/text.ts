import {
  ApiError,
  type ApiErrorStatus,
  type ApiFieldViolation,
} from '@nocobase/app-server/router';
import {
  getRequestLocale,
  TRANSLATOR_CONTEXT_KEY,
  type Translator,
} from '@nocobase/i18n/server';
import type { Context } from 'hono';

import enUS from './locales/en-US.js';
import type { UserSyncText } from './source-types.js';

export const NAMESPACE = '@nocobase/app-plugin-user-sync';

/** The longest text shown: a source plugin may answer with anything. */
const TEXT_LIMIT = 500;

type TextParams = Readonly<Record<string, string | number>>;

/** Turns a text into the language of one request. */
export interface RequestText {
  readonly locale?: string;
  (value: UserSyncText | string, params?: TextParams): string;
}

/** A text of this plugin's server locales, with its English default. */
export function serverText(key: string): UserSyncText {
  const value = key
    .split('.')
    .reduce<unknown>(
      (level, segment) =>
        typeof level === 'object' && level !== null
          ? Reflect.get(level, segment)
          : undefined,
      enUS,
    );
  return {
    ns: NAMESPACE,
    key,
    defaultValue: typeof value === 'string' ? value : key,
  };
}

export function requestText(context: Context): RequestText {
  const translator = context.get(TRANSLATOR_CONTEXT_KEY) as
    Translator | undefined;
  const locale = translator ? getRequestLocale(context) : undefined;
  return Object.assign(
    (value: UserSyncText | string, params?: TextParams): string =>
      typeof value === 'string'
        ? value
        : translator
          ? translator(value.key, {
              ...params,
              ns: value.ns,
              defaultValue: value.defaultValue,
            })
          : english(value, params),
    locale ? { locale } : {},
  );
}

export function english(
  value: UserSyncText | string,
  params?: TextParams,
): string {
  return typeof value === 'string'
    ? value
    : value.defaultValue.replace(/\{\{\s*(\w+)\s*\}\}/gu, (match, name) =>
        String(params?.[name as string] ?? match),
      );
}

export interface UserSyncErrorOptions {
  readonly status: ApiErrorStatus;
  readonly reason: string;
  /** A key of the server locales, or a text of a source plugin, translated or shown as it is. */
  readonly text: string | UserSyncText | { readonly literal: string };
  readonly params?: TextParams;
  readonly metadata?: Readonly<Record<string, unknown>>;
  readonly fieldViolations?: readonly ApiFieldViolation[];
}

/** An error in the `userSync` domain with its text in English and in the language of the request. */
export function userSyncError(
  text: RequestText,
  options: UserSyncErrorOptions,
): ApiError {
  const { status, reason, params, metadata, fieldViolations } = options;
  const value =
    typeof options.text === 'string'
      ? serverText(options.text)
      : 'literal' in options.text
        ? options.text.literal
        : options.text;
  return new ApiError({
    status,
    reason,
    domain: 'userSync',
    message: english(value, params).slice(0, TEXT_LIMIT),
    ...(text.locale
      ? {
          localizedMessage: {
            locale: text.locale,
            message: text(value, params).slice(0, TEXT_LIMIT),
          },
        }
      : {}),
    ...(metadata ? { metadata } : {}),
    ...(fieldViolations ? { fieldViolations } : {}),
  });
}

/** A setting that breaks a rule. `path` names the field, such as `connection.baseUrl`, so the form can mark it. */
export function invalidSetting(
  text: RequestText,
  path: string,
  value: string | UserSyncText,
  params?: TextParams,
): ApiError {
  return userSyncError(text, {
    status: 'INVALID_ARGUMENT',
    reason: 'USER_SYNC_SOURCE_INVALID',
    text: value,
    params,
    metadata: { path },
  });
}
