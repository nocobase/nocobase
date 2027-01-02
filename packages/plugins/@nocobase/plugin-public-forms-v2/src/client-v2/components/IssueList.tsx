/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Alert } from 'antd';
import React from 'react';
import type { AdminFields, Issue, IssueCode } from '../../common/types';
import { useT } from '../locale';
import { fieldTitle } from './describe';

const MESSAGES: Record<IssueCode, string> = {
  COLLECTION_UNAVAILABLE: 'The collection of this form cannot be used any more',
  NO_FORM: 'The form block is missing. Create the form again.',
  NO_SUBMIT: 'The submit button is missing. Add it under "Actions".',
  NO_FIELDS: 'The form has no fields yet. Add them under "Fields".',
  NO_SUB_FIELDS: '"{{field}}" has no fields yet. Add them under "Fields" inside of it.',
  FIELD_UNAVAILABLE: '"{{field}}" was deleted or can no longer be public. Remove it from the form.',
  FIELD_REPEATED: '"{{field}}" is on the form more than once.',
  FIELD_MISSING:
    '"{{field}}" is required by the collection but is not on the form. Submissions without it are rejected.',
  COMPONENT: '"{{field}}" uses a field component that is not available to visitors.',
  TITLE_FIELD: '"{{field}}": the title field of the records cannot be public. Choose another one.',
  SCOPE: '"{{field}}": the data scope and sorting can only use fields of the records themselves and fixed values.',
  QUICK_CREATE: 'Remove "{{field}}" from the form and add it again to clear its previous quick create setting.',
  READ_ONLY:
    '"{{field}}" is read-only or disabled, so visitors cannot fill it in. Give it one fixed value under "Field values", without conditions or variables. Relations, files and sub-forms cannot be read-only.',
  RULES: '"{{field}}": an option or a validation rule cannot be checked by the server.',
  ITEM: '"{{detail}}" cannot be published. Remove it from the form.',
  CODE: 'JavaScript and event flows cannot be published. Remove them.',
  VARIABLE: 'Only the values of published fields can be used as variables: {{detail}}',
  LINKAGE: 'This linkage rule or default value cannot be published: {{detail}}',
  FIXED_VALUE:
    '"{{field}}": the assigned value is filled in by the browser, so a visitor could send another one. For a value that nobody may change, set the display mode of the field to "Disabled" or "Display only".',
  IGNORED: 'This setting has no effect for visitors: {{detail}}',
};

/** Why the form cannot be published, or what visitors will not get. */
export function IssueList({ issues, available }: { issues: Issue[]; available: AdminFields }) {
  const t = useT();
  const textOf = ({ code, field, detail = '' }: Issue) => {
    const title = field ? fieldTitle(available, field, t) : '';
    const text = t(MESSAGES[code], { field: title, detail });
    return field && !MESSAGES[code].includes('{{field}}') ? `${title}: ${text}` : text;
  };
  const list = (level: Issue['level']) => {
    const items = issues.filter((issue) => issue.level === level);
    return items.length ? (
      <Alert
        type={level}
        showIcon
        style={{ marginBottom: 16 }}
        message={level === 'error' ? t('The form cannot be published yet') : t('Please check')}
        description={
          <ul style={{ margin: 0, paddingInlineStart: 16, overflowWrap: 'anywhere' }}>
            {items.map((issue) => (
              <li key={`${issue.code}:${issue.field}:${issue.detail}`}>{textOf(issue)}</li>
            ))}
          </ul>
        }
      />
    ) : null;
  };
  return (
    <div role="status">
      {list('error')}
      {list('warning')}
    </div>
  );
}
