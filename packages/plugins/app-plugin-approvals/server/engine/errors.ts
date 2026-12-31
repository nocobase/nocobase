import { LifecycleError } from '@nocobase/lifecycle';

import { ApprovalFlowsError } from '../errors.js';

export function fail(
  code: ConstructorParameters<typeof ApprovalFlowsError>[0],
  message: string,
  details: Record<string, unknown> = {},
): never {
  throw new ApprovalFlowsError(code, message, details);
}

/** The lifecycle errors an operation may meet, as this plugin's reasons (api.md section 1). */
const LIFECYCLE_REASONS: Readonly<
  Partial<
    Record<
      LifecycleError['code'],
      ConstructorParameters<typeof ApprovalFlowsError>[0]
    >
  >
> = {
  CONFLICT: 'DOCUMENT_CHANGED',
  INVALID_STATE: 'INVALID_DOCUMENT_STATE',
  REQUEST_REUSED: 'REQUEST_ID_REUSED',
  RECORD_NOT_FOUND: 'DOCUMENT_NOT_FOUND',
};

export function translate(error: unknown): never {
  if (error instanceof LifecycleError) {
    const reason = LIFECYCLE_REASONS[error.code];
    if (reason)
      fail(
        reason,
        reason === 'DOCUMENT_CHANGED'
          ? 'The document changed; refresh it.'
          : error.message,
      );
  }
  throw error;
}

export function reused(): never {
  fail(
    'REQUEST_ID_REUSED',
    'This request cannot be confirmed. Check your documents before trying again.',
  );
}
