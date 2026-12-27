import { ApiError, type ApiErrorStatus } from '@nocobase/app-server/router';
import {
  getRequestLocale,
  TRANSLATOR_CONTEXT_KEY,
  type Translator,
} from '@nocobase/i18n/server';
import type { Context } from 'hono';

import enUS from '../locales/en-US.js';
import type { SignInMethodText } from '../shared/settings.js';

const NAMESPACE = '@nocobase/app-plugin-authentication';

type TextParams = Readonly<Record<string, string | number>>;

/** Turns a text into the language of one request. */
export interface RequestText {
  readonly locale?: string;
  (value: SignInMethodText | string, params?: TextParams): string;
}

/** A text of this plugin's server locales, such as `authenticators.types.oidc`, with its English default. */
export function serverText(key: string): SignInMethodText {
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

/** The texts of a request: translated when the application's i18n middleware resolved a language, else in English. */
export function requestText(context: Context): RequestText {
  const translator = context.get(TRANSLATOR_CONTEXT_KEY) as
    Translator | undefined;
  const locale = translator ? getRequestLocale(context) : undefined;
  return Object.assign(
    (value: SignInMethodText | string, params?: TextParams): string =>
      typeof value === 'string'
        ? value
        : translator
          ? translator(value.key, {
              ...params,
              ns: value.ns,
              defaultValue: value.defaultValue,
            })
          : englishText(value, params),
    locale ? { locale } : {},
  );
}

function englishText(value: SignInMethodText, params?: TextParams): string {
  return value.defaultValue.replace(
    /\{\{\s*(\w+)\s*\}\}/gu,
    (match, name: string) => String(params?.[name] ?? match),
  );
}

/** An error whose text is the server locale key `authenticators.errors.<key>`, in English and the request's language. */
export function authenticatorError(
  text: RequestText,
  options: {
    readonly status: ApiErrorStatus;
    readonly reason: string;
    readonly key: string;
    readonly params?: TextParams;
    readonly metadata?: Readonly<Record<string, unknown>>;
    readonly cause?: unknown;
  },
): ApiError {
  const { status, reason, key, params, metadata, cause } = options;
  const value = serverText(`authenticators.errors.${key}`);
  return new ApiError({
    status,
    reason,
    domain: 'authentication',
    message: englishText(value, params),
    ...(text.locale
      ? {
          localizedMessage: {
            locale: text.locale,
            message: text(value, params),
          },
        }
      : {}),
    ...(metadata ? { metadata } : {}),
    ...(cause === undefined ? {} : { cause }),
  });
}

/** Refuses a change after which nobody could sign in any more. */
export function lastSignInMethodError(
  text: RequestText = (value, params) =>
    typeof value === 'string' ? value : englishText(value, params),
): ApiError {
  return authenticatorError(text, {
    status: 'FAILED_PRECONDITION',
    reason: 'AUTHENTICATION_LAST_SIGN_IN_METHOD',
    key: 'lastSignInMethod',
  });
}
