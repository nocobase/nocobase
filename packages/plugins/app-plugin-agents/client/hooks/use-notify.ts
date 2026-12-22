import { errorToastOptions } from '@nocobase/app-client';
import { ApiClientError, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMemo } from 'react';

export interface Notify {
  success(title: string): void;
  /** A failed request, in words: a 403 as "not allowed", a known reason by its translation, else `fallback`. */
  error(error: unknown, fallback?: string): void;
}

/** Toasts through the application's toaster, with one reading of API errors for every page. */
export function useNotify(): Notify {
  const toaster = useToaster();
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return useMemo(
    () => ({
      success: (title) => void toaster.show({ type: 'success', title }),
      error: (error, fallback) =>
        void toaster.show({
          type: 'error',
          ...errorToastOptions(error),
          title: errorText(t, error, fallback ?? t('common.requestFailed')),
        }),
    }),
    [toaster, t],
  );
}

/** The refusals (`metadata.reason`) `errors.details` words; the server's own message is English only. */
export const TRANSLATED_DETAILS: ReadonlySet<string> = new Set([
  'AGENT_EXISTS',
  'AGENT_CHAT_LIMITED',
  'AGENT_MANAGED',
  'CHAT_AGENT_UNAVAILABLE',
  'EFFORT_UNSUPPORTED',
  'MODEL_UNAVAILABLE',
  'NO_CHAT_AGENT',
  'SERVICE_UNAVAILABLE',
]);

export function errorText(
  t: (key: string, options?: Record<string, unknown>) => string,
  error: unknown,
  fallback: string,
): string {
  if (!(error instanceof ApiClientError)) return fallback;
  if (error.status === 403) return t('common.forbidden');
  const detail = (
    error.payload as { error?: { metadata?: { reason?: unknown } } }
  )?.error?.metadata?.reason;
  if (error.reason === 'CONFLICT' && detail === 'boundRunnerIncompatible')
    return t('errors.boundRunnerIncompatible');
  // The team default Agent cannot be deleted or limited to roles until another is chosen.
  if (detail === 'AGENT_TEAM_DEFAULT') return t('errors.AGENT_TEAM_DEFAULT');
  if (typeof detail === 'string' && TRANSLATED_DETAILS.has(detail))
    return t(`errors.details.${detail}`);
  if (error.reason)
    return t(`errors.${error.reason}`, {
      defaultValue: error.message || fallback,
    });
  return error.message || fallback;
}
