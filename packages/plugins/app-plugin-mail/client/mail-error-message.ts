import { ApiClientError } from '@nocobase/app-client';

/**
 * Text to show a user for a failed Mail call: the translation the server attached to its error, or `fallback`. An
 * error Mail throws in the browser carries its own, already translated, message. A server's `message` is developer text
 * and is never shown, nor is a `TypeError`'s: the browser's own words for a request or a download that failed.
 */
export function mailErrorMessage(cause: unknown, fallback: string): string {
  if (cause instanceof ApiClientError) {
    const localized = readLocalizedMessage(cause.payload);
    return localized?.trim() ? localized : fallback;
  }
  return cause instanceof Error &&
    !(cause instanceof TypeError) &&
    cause.message.trim()
    ? cause.message
    : fallback;
}

function readLocalizedMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const error = (payload as { readonly error?: unknown }).error;
  if (!error || typeof error !== 'object') return undefined;
  const localized = (error as { readonly localizedMessage?: unknown })
    .localizedMessage;
  if (!localized || typeof localized !== 'object') return undefined;
  const message = (localized as { readonly message?: unknown }).message;
  return typeof message === 'string' ? message : undefined;
}
