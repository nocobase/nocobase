/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { ErrorCode, FieldErrorCode, PublicField } from '../../common/types';
import { ApiError } from '../api';
import type { Translate } from '../locale';

const MESSAGES: Partial<Record<ErrorCode | 'NETWORK', string>> = {
  NOT_FOUND: 'This form no longer exists',
  WRONG_PASSWORD: 'Wrong password',
  TOO_MANY_REQUESTS: 'Too many attempts. Please try again later.',
  INVALID_FIELDS: 'Please check the marked fields.',
  SUBMIT_REJECTED: 'The submission was not accepted. Please check what you entered.',
  DRAFT_CHANGED: 'The configuration has changed in the meantime. Please check it again.',
  NETWORK: 'Something went wrong. Please check your network and try again.',
};

export function errorMessage(error: unknown, t: Translate) {
  const message = error instanceof ApiError ? MESSAGES[error.code] : undefined;
  return t(message ?? 'The operation failed. Please try again.');
}

export function fieldErrorMessage(code: FieldErrorCode, field: PublicField, t: Translate) {
  switch (code) {
    case 'REQUIRED':
      return t('This field is required');
    case 'TOO_LONG':
      return t('The text is too long');
    case 'OPTION_UNAVAILABLE':
      return t('The selected option is no longer available');
    case 'FILE_UNAVAILABLE':
      return t('Please upload the files again');
    case 'TOO_MANY':
      return field.file
        ? t('Upload at most {{count}} files', { count: field.file.maxCount })
        : t(field.nested ? 'There are too many rows' : 'Too many options are selected');
    default:
      return invalidMessage(field, t);
  }
}

export function invalidMessage(field: PublicField, t: Translate) {
  switch (field.kind) {
    case 'email':
      return t('Please enter a valid email address');
    case 'phone':
      return t('Please enter a valid phone number');
    case 'url':
      return t('Please enter an address that starts with http:// or https://');
    case 'integer':
      return t('Please enter a whole number');
    case 'number':
    case 'percent':
      return t('Please enter a number');
    default:
      return t('This value is not valid');
  }
}

export function uploadErrorMessage(error: unknown, name: string, field: PublicField, t: Translate) {
  switch (error instanceof ApiError ? error.code : '') {
    case 'FILE_TOO_LARGE':
      return t('"{{name}}" is too large', { name });
    case 'FILE_TYPE_NOT_ALLOWED':
      return t('"{{name}}" is not one of the allowed file types', { name });
    case 'TOO_MANY_FILES':
      return t('Upload at most {{count}} files', { count: field.file?.maxCount ?? 1 });
    case 'TOO_MANY_REQUESTS':
      return t('Too many files were uploaded. Please try again later.');
    default:
      return t('"{{name}}" could not be uploaded. Please try again.', { name });
  }
}
