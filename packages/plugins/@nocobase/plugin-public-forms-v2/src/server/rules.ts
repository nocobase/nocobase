/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Collection, JoiValidationError } from '@nocobase/database';
import type { FieldRules } from '../common/types';

/** Checks a value exactly like a rule of the collection, by handing the rules to the same function. */
export function followsRules(rules: FieldRules, value: unknown) {
  const fields = new Map([['value', { name: 'value', options: { validation: rules } }]]);
  try {
    Collection.prototype.validate.call({ name: 'form', fields }, { values: { value }, operation: 'create' });
    return true;
  } catch (error) {
    if (error instanceof JoiValidationError) {
      return false;
    }
    throw error;
  }
}

/** Whether the rules can be evaluated at all. A mistake such as an invalid pattern would reject every submission. */
export function isUsable(rules: FieldRules) {
  try {
    followsRules(rules, 'sample');
    return true;
  } catch {
    return false;
  }
}
