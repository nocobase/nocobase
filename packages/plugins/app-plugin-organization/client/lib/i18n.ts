import { ApiClientError } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback } from 'react';

import { ORGANIZATION_NAMESPACE } from '../../shared/access.js';

export function useOrganizationTranslation(): ReturnType<
  typeof useTranslation
> {
  return useTranslation(ORGANIZATION_NAMESPACE);
}

/** Error reasons the pages translate (api.md section 5); any other failure reads as a generic one. */
const KNOWN_REASONS = new Set([
  'DEPARTMENT_NOT_FOUND',
  'ROOT_DEPARTMENT_EXISTS',
  'ROOT_DEPARTMENT_LOCKED',
  'DEPARTMENT_NAME_TAKEN',
  'INVALID_PARENT',
  'INVALID_DEPARTMENT_NAME',
  'DEPARTMENT_NOT_EMPTY',
  'HEAD_POSITION_MISSING',
  'MEMBER_POSITION_MISSING',
  'NOT_A_MEMBER',
  'PRIMARY_REQUIRED',
  'VALIDATION_FAILED',
  'USER_NOT_FOUND',
  'ORGANIZATION_BUSY',
  'AUTHORIZATION_DENIED',
]);

/** The server's `reason`, when the failure carries one. */
export function errorReason(error: unknown): string | undefined {
  return error instanceof ApiClientError ? error.reason : undefined;
}

/** Turns a failed request into the translated sentence for its `reason`; the server's `message` is never shown. */
export function useErrorMessage(): (error: unknown) => string {
  const { t } = useOrganizationTranslation();
  return useCallback(
    (error) => {
      const reason = errorReason(error);
      if (reason && KNOWN_REASONS.has(reason)) return t(`errors.${reason}`);
      if (error instanceof ApiClientError && error.status === 403)
        return t('errors.AUTHORIZATION_DENIED');
      return t('errors.generic');
    },
    [t],
  );
}
