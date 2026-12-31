import { errorToastOptions } from '@nocobase/app-client';
import { ApiClientError, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMemo } from 'react';

import { MODEL_CHECK_REASONS, type ModelCheck } from '../../shared/models.js';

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

/** The refusals (`metadata.reason`) `errors.details` words. */
export const TRANSLATED_DETAILS: ReadonlySet<string> = new Set([
  'AGENT_EXISTS',
  'AGENT_CHAT_LIMITED',
  'AGENT_MANAGED',
  'CHAT_AGENT_UNAVAILABLE',
  'EFFORT_UNSUPPORTED',
  'MODEL_KEY_REQUIRED',
  'MODEL_UNAVAILABLE',
  'NO_CHAT_AGENT',
  'NO_CHAT_MODEL',
  'SERVICE_UNAVAILABLE',
  'SKILL_ARCHIVE_INVALID',
  'SKILL_FILE_MISSING',
  'SKILL_TOO_LARGE',
  'SKILL_TOO_MANY_FILES',
  'tooLarge',
]);

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** Why a connection test or a model list failed, as the API answers it. */
type FailedAnswer = Pick<ModelCheck, 'message' | 'failure' | 'reason'>;

/** A connection test or a model list that failed, thrown so a mutation or a query reports it. */
export class ModelAnswerError extends Error {
  public override readonly name: string = 'ModelAnswerError';

  public constructor(public readonly answer: FailedAnswer) {
    super(answer.message ?? '');
  }
}

/** Without its full stop: it is read inside another sentence. */
const inline = (text: string): string =>
  text.trim().replace(/(?<![.。])[.。]$/u, '');

/**
 * Why a connection test or a model list failed, to go inside a sentence: a reason the server names in the reader's
 * language, else what the provider said, as it said it.
 */
export function modelFailureText(t: Translate, answer: FailedAnswer): string {
  const { failure } = answer;
  if (failure)
    return t(
      `modelChecks.${MODEL_CHECK_REASONS.includes(failure.reason) ? failure.reason : 'unexpected'}`,
      { ...failure },
    );
  return inline(answer.message ?? '') || t('modelChecks.unexpected');
}

/** `errorText` of a failure to go inside a sentence. */
export function failureReason(t: Translate, error: unknown): string {
  return error instanceof ModelAnswerError
    ? modelFailureText(t, error.answer)
    : inline(errorText(t, error, t('common.requestFailed')));
}

/**
 * A failed request in words: a known reason by its translation, else `fallback`. The server's message is never shown:
 * it is English whatever the reader's language.
 */

export function errorText(
  t: Translate,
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
  return error.reason
    ? t(`errors.${error.reason}`, { defaultValue: fallback })
    : fallback;
}
