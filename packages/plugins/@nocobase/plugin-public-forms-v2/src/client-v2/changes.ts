/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { flattenFields } from '../common/fields';
import type { AdminForm, FormDefinition, FormField } from '../common/types';
import type { Translate } from './locale';

/** Definitions come back from JSON columns, which do not keep the order of keys. */
const isSame = (a: unknown, b: unknown): boolean => {
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const [left, right] = [a as Record<string, unknown>, b as Record<string, unknown>];
    return [...new Set([...Object.keys(left), ...Object.keys(right)])].every((key) => isSame(left[key], right[key]));
  }
  return a === b;
};

export type Change = { type: 'added' | 'changed' | 'removed'; text: string };

const FIELD_PARTS: [keyof FormField, string][] = [
  ['label', 'Label'],
  ['required', 'Required'],
  ['rules', 'Validation'],
  ['options', 'Options'],
  ['relation', 'Selectable records'],
  ['file', 'File limits'],
  ['readOnly', 'Display mode'],
  ['value', 'Fixed value'],
];

/** What a publication would change for visitors. */
export function describeChanges(
  { published, draft, dirty }: Pick<AdminForm, 'published' | 'draft' | 'dirty'>,
  t: Translate,
) {
  const changes: Change[] = [];
  if (!published || !draft) {
    return changes;
  }
  const [old, now] = [flattenFields(published.fields), flattenFields(draft.fields)];
  const before = new Map(old.map(({ path, field }) => [path, field]));
  const names = new Set(now.map(({ path }) => path));
  const titleOf = ({ field, parent }: (typeof now)[number]) =>
    parent ? `${parent.label} / ${field.label}` : field.label;
  for (const item of now) {
    const { path, field } = item;
    const previous = before.get(path);
    if (!previous) {
      changes.push({ type: 'added', text: titleOf(item) });
      continue;
    }
    const parts = FIELD_PARTS.filter(([key]) => !isSame(previous[key], field[key])).map(([, title]) => t(title));
    if (previous.kind !== field.kind) {
      parts.push(t('Component'));
    } else if (previous.nested?.maxRows !== field.nested?.maxRows) {
      parts.push(t('Number of rows'));
    }
    if (parts.length) {
      changes.push({ type: 'changed', text: `${titleOf(item)} (${parts.join(', ')})` });
    }
  }
  for (const item of old) {
    if (!names.has(item.path)) {
      changes.push({ type: 'removed', text: titleOf(item) });
    }
  }
  const order = (definition: FormDefinition, other: { has(name: string): boolean }) =>
    flattenFields(definition.fields)
      .map(({ path }) => path)
      .filter((path) => other.has(path));
  const parts: [boolean, string][] = [
    [!isSame(order(published, names), order(draft, before)), 'Order of fields'],
    [published.title !== draft.title || published.description !== draft.description, 'Title and description'],
    [!isSame(published.workflows, draft.workflows), 'Workflows'],
  ];
  for (const [isChanged, title] of parts) {
    if (isChanged) {
      changes.push({ type: 'changed', text: t(title) });
    }
  }
  if (dirty && !changes.length) {
    changes.push({ type: 'changed', text: t('Layout, texts, default values or linkage rules') });
  }
  return changes;
}
