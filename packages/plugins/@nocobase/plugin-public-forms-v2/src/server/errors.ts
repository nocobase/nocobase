/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { ErrorCode, FieldErrorCode } from '../common/types';

const STATUS: Record<ErrorCode, number> = {
  INVALID_REQUEST: 400,
  NOT_FOUND: 404,
  CLOSED: 403,
  SESSION_EXPIRED: 401,
  WRONG_PASSWORD: 403,
  TOO_MANY_REQUESTS: 429,
  FORM_UPDATED: 409,
  INVALID_FIELDS: 400,
  SUBMIT_REJECTED: 400,
  FILE_TOO_LARGE: 400,
  FILE_TYPE_NOT_ALLOWED: 400,
  TOO_MANY_FILES: 400,
  INVALID_DEFINITION: 400,
  DRAFT_CHANGED: 409,
};

/** The only errors whose content reaches the client. Anything else is logged and reported as a generic failure. */
export class PublicFormV2Error extends Error {
  readonly status: number;

  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly fields?: Record<string, FieldErrorCode>,
  ) {
    super(message);
    this.name = 'PublicFormV2Error';
    this.status = STATUS[code];
  }
}
