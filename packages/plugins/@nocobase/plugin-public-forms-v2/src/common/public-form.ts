/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { FormField, PublicField, PublicForm, Snapshot } from './types';

const toPublicField = ({ name, kind, label, relation, nested, file }: FormField): PublicField => ({
  name,
  kind,
  label,
  ...(relation ? { multiple: relation.multiple } : {}),
  ...(nested ? { nested: { multiple: nested.multiple, fields: nested.fields.map(toPublicField) } } : {}),
  ...(file ? { file: { maxCount: file.maxCount, maxSizeMB: file.maxSizeMB, types: file.types } } : {}),
});

/** The part of a published version that visitors receive. */
export function toPublicForm(title: string, { definition, view }: Snapshot, version: number): PublicForm {
  return {
    title,
    version,
    fields: definition.fields.map(toPublicField),
    form: view.form,
    collections: view.collections,
  };
}
