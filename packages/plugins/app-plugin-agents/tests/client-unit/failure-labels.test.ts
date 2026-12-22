/** Every reason a run fails or a request is refused with has wording in each locale, so nobody sees a raw key. */
import { FAILURE_REASONS } from '@nocobase/agent-protocol';
import { ApiClientError } from '@nocobase/app-client';
import { createTestI18nRuntime } from '@nocobase/i18n/testing';
import { describe, expect, it } from 'vitest';

import {
  errorText,
  failureReason,
  ModelAnswerError,
  modelFailureText,
  TRANSLATED_DETAILS,
} from '../../client/hooks/use-notify.js';
import locales from '../../client/locales/index.js';
import { MODEL_CHECK_REASONS } from '../../shared/models.js';

type Messages = Record<string, unknown>;

describe('failure wording', () => {
  it.each(Object.entries(locales))(
    'names every reason in %s',
    async (_locale, load) => {
      const { default: resource } = (await load()) as unknown as {
        default: {
          failures: Messages;
          errors: { details: Messages };
          modelChecks: Messages;
        };
      };
      const missing = (group: Messages, keys: Iterable<string>) =>
        [...keys].filter((key) => typeof group[key] !== 'string');

      expect(missing(resource.failures, FAILURE_REASONS)).toEqual([]);
      expect(missing(resource.errors.details, TRANSLATED_DETAILS)).toEqual([]);
      expect(missing(resource.modelChecks, MODEL_CHECK_REASONS)).toEqual([]);
    },
  );

  it.each([
    [
      'ja-JP',
      /リクエスト/u,
      'プロバイダーが HTTP 502 を返しました',
      '有効なチャットモデルが設定されていません。',
    ],
    [
      'ko-KR',
      /요청/u,
      '제공업체가 HTTP 502 응답을 반환했습니다',
      '활성화된 채팅 모델이 설정되어 있지 않습니다.',
    ],
    [
      'ru-RU',
      /запрос/u,
      'провайдер вернул HTTP 502',
      'Нет настроенных и включённых моделей для чата.',
    ],
  ] as const)(
    'keeps the server’s English out of %s, and the provider’s words as they are',
    async (locale, requestFailed, httpStatus, noChatModel) => {
      const namespace = '@nocobase/app-plugin-agents';
      const runtime = await createTestI18nRuntime({
        locale,
        namespaces: { [namespace]: locales },
      });
      const fixed = runtime.getFixedT(namespace, locale);
      // The test runtime throws for a key without a translation; the application answers its default.
      const t = (key: string, options?: Record<string, unknown>): string =>
        key === 'errors.INVALID_REQUEST'
          ? String(options?.defaultValue)
          : fixed(key, options);
      const refused = (reason?: string, metadata: object = {}) =>
        new ApiClientError('Select a valid agentId.', {
          status: 400,
          ...(reason ? { reason } : {}),
          payload: { error: { metadata } },
        });
      const fallback = t('common.requestFailed');
      expect(fallback).toMatch(requestFailed);
      expect(errorText(t, refused('INVALID_REQUEST'), fallback)).toBe(fallback);
      expect(errorText(t, refused(), fallback)).toBe(fallback);
      expect(
        errorText(
          t,
          refused('INVALID_REQUEST', { reason: 'NO_CHAT_MODEL' }),
          fallback,
        ),
      ).toBe(noChatModel);

      const answer = {
        message: 'The provider answered HTTP 502.',
        failure: { reason: 'httpStatus', status: 502 },
      } as const;
      expect(modelFailureText(t, answer)).toBe(httpStatus);
      // Read inside another sentence, so a reason never ends with its own full stop.
      expect(
        failureReason(
          t,
          new ModelAnswerError({ message: 'Incorrect API key.' }),
        ),
      ).toBe('Incorrect API key');
      expect(failureReason(t, refused())).not.toMatch(/[.。]$/u);
      expect(modelFailureText(t, { message: null })).toBe(
        t('modelChecks.unexpected'),
      );
    },
  );
});
