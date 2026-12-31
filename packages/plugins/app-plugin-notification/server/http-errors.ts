import {
  ApiError,
  apiErrorHandler,
  type ApiErrorStatus,
  type ApiFieldViolation,
} from '@nocobase/app-server/router';
import {
  TRANSLATOR_CONTEXT_KEY,
  getRequestLocale,
  type Translator,
} from '@nocobase/i18n/server';
import type { Context, ErrorHandler } from 'hono';

import { NotificationTemplateChannelError } from './templates.js';
import enUS from './locales/en-US.js';
import { NOTIFICATION_NAMESPACE } from '@nocobase/notification';

/** The error domain of every notification route: the plugin's URL namespace. */
export const NOTIFICATION_ERROR_DOMAIN = 'notifications';

export interface NotificationApiErrorOptions {
  readonly status: ApiErrorStatus;
  readonly reason: string;
  /** Key in this plugin's server locale resources, such as `errors.logNotFound`. */
  readonly key: string;
  readonly params?: Readonly<Record<string, unknown>>;
  readonly fieldViolations?: readonly ApiFieldViolation[];
  readonly cause?: unknown;
}

/**
 * Builds an `ApiError` whose developer `message` is the English text of `key` and whose `localizedMessage` is the same
 * text translated into the request's locale, when the i18n middleware resolved one.
 */
export function notificationApiError(
  context: Context,
  options: NotificationApiErrorOptions,
): ApiError {
  const message = englishMessage(options.key, options.params);
  const localizedMessage = localize(context, options.key, options.params);
  return new ApiError({
    status: options.status,
    reason: options.reason,
    domain: NOTIFICATION_ERROR_DOMAIN,
    message,
    ...(localizedMessage ? { localizedMessage } : {}),
    ...(options.fieldViolations?.length
      ? {
          fieldViolations: options.fieldViolations.map((violation) => ({
            ...violation,
            description: localizedMessage?.message ?? message,
          })),
        }
      : {}),
    ...(options.params ? { metadata: options.params } : {}),
    ...(options.cause === undefined ? {} : { cause: options.cause }),
  });
}

export const notificationErrorHandler: ErrorHandler = (error, context) =>
  apiErrorHandler(
    error instanceof NotificationTemplateChannelError
      ? notificationApiError(context, {
          status: 'INVALID_ARGUMENT',
          reason: 'INVALID_TEMPLATE_CHANNEL',
          key: 'errors.preferenceUnknown',
          fieldViolations: [
            { field: 'channelType', description: error.message },
          ],
        })
      : error,
    context,
  );

function localize(
  context: Context,
  key: string,
  params: Readonly<Record<string, unknown>> | undefined,
): { readonly locale: string; readonly message: string } | undefined {
  const locale = getRequestLocale(context);
  // Read rather than `getRequestTranslator()`, which throws without the i18n middleware: an error must still render.
  const translator = context.get(TRANSLATOR_CONTEXT_KEY) as
    Translator | undefined;
  if (!locale || !translator) return undefined;
  return {
    locale,
    message: translator(key, {
      ...params,
      ns: NOTIFICATION_NAMESPACE,
      defaultValue: englishMessage(key, params),
    }),
  };
}

function englishMessage(
  key: string,
  params: Readonly<Record<string, unknown>> | undefined,
): string {
  const template = key
    .split('.')
    .reduce<unknown>(
      (value, segment) =>
        typeof value === 'object' && value !== null
          ? (value as Record<string, unknown>)[segment]
          : undefined,
      enUS,
    );
  if (typeof template !== 'string') return key;
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) => {
    const value = params?.[name];
    if (value === undefined) return match;
    return typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
      ? String(value)
      : JSON.stringify(value);
  });
}

/** The text of `key` with the request's language, for an error's `localizedMessage`; `undefined` without one. */
export function localizedNotificationText(
  context: Context,
  key: string,
  params?: Readonly<Record<string, unknown>>,
): { readonly locale: string; readonly message: string } | undefined {
  return localize(context, key, params);
}

/** The text of `key` in the request's language when the i18n middleware resolved one, else in English. */
export function notificationText(
  context: Context,
  key: string,
  params?: Readonly<Record<string, unknown>>,
): string {
  return localize(context, key, params)?.message ?? englishMessage(key, params);
}

/**
 * Text a channel type or a plugin supplied, in the request's language: a plain string as written, a translation key
 * from its own namespace's server locales, else its default text. Lets the settings page show text from packages that
 * have no client locales, such as channel type names and configuration labels.
 */
export function resolveRequestText(
  context: Context,
  value:
    | string
    | {
        readonly ns: string;
        readonly key: string;
        readonly defaultValue: string;
      },
): string {
  if (typeof value === 'string') return value;
  const translator = context.get(TRANSLATOR_CONTEXT_KEY) as
    Translator | undefined;
  return translator
    ? translator(value.key, { ns: value.ns, defaultValue: value.defaultValue })
    : value.defaultValue;
}
