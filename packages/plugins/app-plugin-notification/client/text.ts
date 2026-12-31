import { ApiClientError } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';

import type { NotificationTemplateText } from '@nocobase/notification/shared';

export const NOTIFICATION_NAMESPACE = '@nocobase/app-plugin-notification';

export type ResolveText = (text: NotificationTemplateText) => string;
export type Translate = (
  key: string,
  options?: Record<string, unknown>,
) => string;

/** The plugin's translations, and registrant text resolved in the interface language. */
export function useNotificationText(): {
  readonly t: Translate;
  readonly text: ResolveText;
  readonly language: string;
} {
  const { t, i18n } = useTranslation(NOTIFICATION_NAMESPACE);
  const translate = t as unknown as Translate;
  const text: ResolveText = (value) =>
    resolveNotificationText(translate, value);
  return { t: translate, text, language: i18n.language };
}

/** Resolve text supplied by a notification registrant in the page language. */
export function resolveNotificationText(
  translate: Translate,
  value: NotificationTemplateText,
): string {
  return typeof value === 'string'
    ? value
    : translate(value.key, { ns: value.ns, defaultValue: value.defaultValue });
}

/** Why a request failed, for the plugin's `errors.*` messages. */
export type RequestFailure =
  'unauthorized' | 'forbidden' | 'notFound' | 'network' | 'failed';

/** What went wrong with a request: a refusal by status, no answer at all (`network`), or anything else (`failed`). */
export function requestFailure(cause: unknown): RequestFailure {
  if (!(cause instanceof ApiClientError)) return 'network';
  if (cause.status === 401) return 'unauthorized';
  if (cause.status === 403) return 'forbidden';
  if (cause.status === 404) return 'notFound';
  return 'failed';
}

/** The server's message for a failed request, in the request's language when it gives one, else `fallback`. */
export function failureMessage(cause: unknown, fallback: string): string {
  if (!(cause instanceof ApiClientError)) return fallback;
  const localized = errorBody(cause)?.localizedMessage;
  const message: unknown =
    localized && typeof localized === 'object'
      ? (localized as { readonly message?: unknown }).message
      : undefined;
  if (typeof message === 'string' && message.trim()) return message;
  return cause.message || fallback;
}

/** The fields a refused request names, such as a required setting left empty. */
export function failedFields(cause: unknown): readonly string[] {
  const violations =
    cause instanceof ApiClientError ? errorBody(cause)?.fieldViolations : [];
  return Array.isArray(violations)
    ? violations.flatMap((item: unknown) => {
        const field: unknown =
          item && typeof item === 'object'
            ? (item as { readonly field?: unknown }).field
            : undefined;
        return typeof field === 'string' ? [field] : [];
      })
    : [];
}

/** A path a refusal of the configuration names, with the reason the server gives, from `error.metadata.paths`. */
export interface RefusedPath {
  readonly path: string;
  readonly message: string;
}

/** The paths a `CONFIG_INVALID` refusal names, such as `mailers.ops.auth` with why it was not accepted. */
export function refusedPaths(cause: unknown): readonly RefusedPath[] {
  if (!(cause instanceof ApiClientError)) return [];
  const metadata: unknown = errorBody(cause)?.metadata;
  const paths: unknown =
    metadata && typeof metadata === 'object'
      ? (metadata as { readonly paths?: unknown }).paths
      : undefined;
  if (!Array.isArray(paths)) return [];
  return paths.flatMap((item: unknown) => {
    if (!item || typeof item !== 'object') return [];
    const { path, message } = item as {
      readonly path?: unknown;
      readonly message?: unknown;
    };
    return typeof path === 'string'
      ? [{ path, message: typeof message === 'string' ? message : '' }]
      : [];
  });
}

function errorBody(
  cause: ApiClientError,
): Readonly<Record<string, unknown>> | undefined {
  const payload = cause.payload;
  const error: unknown =
    payload && typeof payload === 'object'
      ? (payload as { readonly error?: unknown }).error
      : undefined;
  return error && typeof error === 'object'
    ? (error as Readonly<Record<string, unknown>>)
    : undefined;
}

/** A date and time in the interface language. */
export function formatTime(value: string | undefined, locale: string): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(locale || 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'medium',
      });
}

const RELATIVE_UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60 * 1000],
  ['month', 30 * 24 * 60 * 60 * 1000],
  ['day', 24 * 60 * 60 * 1000],
  ['hour', 60 * 60 * 1000],
  ['minute', 60 * 1000],
];

/** How long ago `value` was, such as "10 minutes ago", in the interface language; "now" under a minute. */
export function formatRelativeTime(
  value: string | undefined,
  locale: string,
  now: number = Date.now(),
): string {
  if (!value) return '—';
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return value;
  const format = new Intl.RelativeTimeFormat(locale || 'en-US', {
    numeric: 'auto',
  });
  const elapsed = time - now;
  for (const [unit, size] of RELATIVE_UNITS)
    if (Math.abs(elapsed) >= size)
      return format.format(Math.trunc(elapsed / size), unit);
  return format.format(0, 'second');
}
