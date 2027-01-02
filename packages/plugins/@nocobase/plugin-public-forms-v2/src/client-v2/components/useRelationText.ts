/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { fieldAt } from '../../common/fields';
import type { AdminFields, FormField, ScopeCondition, ScopeGroup } from '../../common/types';
import { translateTitle, useT } from '../locale';

const OPERATORS: Record<string, string> = {
  $eq: '{{column}} = {{value}}',
  $ne: '{{column}} ≠ {{value}}',
  $gt: '{{column}} > {{value}}',
  $gte: '{{column}} ≥ {{value}}',
  $lt: '{{column}} < {{value}}',
  $lte: '{{column}} ≤ {{value}}',
  $in: '{{column}} = {{value}}',
  $notIn: '{{column}} ≠ {{value}}',
  $includes: '{{column}} contains {{value}}',
  $notIncludes: '{{column}} does not contain {{value}}',
  $empty: '{{column}} is empty',
  $notEmpty: '{{column}} is not empty',
  $isTruly: '{{column}} is checked',
  $isFalsy: '{{column}} is not checked',
};

/** Says which records of a relation field visitors can look up. */
export function useRelationText(available: AdminFields) {
  const t = useT();
  return (path: string, field: FormField) => {
    const source = fieldAt(available.fields, path)?.field.relation;
    const nameOf = (list: { name: string; title: string }[] | undefined, name = '') =>
      translateTitle(list?.find((item) => item.name === name)?.title ?? name, t);
    const describeCondition = ({ path, operator, value }: ScopeCondition) => {
      const options = source?.scopeFields.find((item) => item.name === path)?.options;
      const text = (Array.isArray(value) ? value : [value])
        .map((item) => translateTitle(options?.find((option) => option.value === item)?.label ?? String(item), t))
        .join(` ${t('or')} `);
      return t(OPERATORS[operator] ?? operator, { column: nameOf(source?.scopeFields, path), value: text });
    };
    const describeGroup = ({ logic, items }: ScopeGroup): string =>
      items
        .map((item) => ('items' in item ? `(${describeGroup(item)})` : describeCondition(item)))
        .join(` ${t(logic === '$or' ? 'or' : 'and')} `);
    const column = nameOf(source?.titleFields, field.relation?.titleField);
    const text = field.relation?.scope
      ? t('Shows only "{{column}}" of the records where {{conditions}}', {
          column,
          conditions: describeGroup(field.relation.scope),
        })
      : t('Shows only "{{column}}" of every record', { column });
    return field.relation?.foreignKey ? t('{{text}}. Records that are already linked are left out.', { text }) : text;
  };
}
