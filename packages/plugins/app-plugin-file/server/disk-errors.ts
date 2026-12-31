import type { DriveText } from '@nocobase/app-server/drive';
import { ApiError } from '@nocobase/app-server/router';

import { DOMAIN } from './namespace.js';
import type { RequestText } from './request-text.js';

export interface FieldErrorOptions {
  readonly reason?: string;
  /** What the form shows under the field. */
  readonly text?: DriveText;
  readonly params?: Readonly<Record<string, string | number>>;
  readonly translate?: RequestText;
}

/** Refuses one field of a disk, naming it by its path. Never put the value in the description. */
export function invalidField(
  field: string,
  description: string,
  {
    reason = 'DISK_SETTING_INVALID',
    text,
    params,
    translate,
  }: FieldErrorOptions = {},
): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason,
    domain: DOMAIN,
    message: description,
    fieldViolations: [{ field, description }],
    ...(text &&
      translate?.locale && {
        localizedMessage: {
          locale: translate.locale,
          message: translate(text, params),
        },
      }),
  });
}
